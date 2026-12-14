import 'server-only'

import { createAdminClient } from '@/lib/supabase/admin'
import { obtenerDirectorioMiembros } from '@/lib/publico/datos-publicos'
import { normalizarFranjas } from '@/lib/comercios/franjas-promocion'
import { esPromocionVigente } from '@/lib/comercios/promocion-vigente'
import { ahoraEnBogota } from '@/lib/comercios/horario'
import { sumarDiasISO } from '@/lib/shared/fecha'
import { leerEnPaginas } from '@/lib/shared/leer-en-paginas'
import type { EstadoAvisoEnvio } from '@/lib/supabase/database.types'
import { elegirBeneficio, type Candidato, type EnvioPrevio } from './elegir'
import { armarMensaje, esDeFrecuenciaBaja } from './mensajes'
import { PROMOCIONES_SIN_AVISO } from './mensajes-propios'
import { cantidadEfectiva, rachaSinTocar, type CantidadEfectiva } from './freno'
import { admiteSocio, type ConfigAvisos } from './pregunta'
import { CANTIDAD_POR_DEFECTO, instanteBogota, leerCantidad, REPARTO, repartoDelDia, sortearHoras } from './tramos'
import { enviarAviso, type CargaAviso, type ResultadoEnvio } from './envio'

/*
  LA TAREA DE LOS AVISOS  ·  09/12/2026
  ---------------------------------------------------------------------------
  La dispara Vercel Cron cada 10 minutos (`/api/avisos`). Cada vez:

    1. SORTEA el día de quien aún no lo tiene: los socios con avisos activos,
       al menos un teléfono suscrito y la membresía vigente (y, en piloto,
       solo los de la lista). Con el freno automático, menos o ninguno.
    2. ENVÍA los avisos cuya hora llegó: elige el beneficio en ese minuto,
       arma el texto y lo manda a cada teléfono del socio. Uno que lleva más
       de 40 minutos de retraso (la tarea no corrió) se da por vencido: un
       aviso de almuerzo a las 4:00 p. m. no sirve.

  Dos corridas a la vez no duplican nada: el sorteo choca con la clave
  única (socio, día, puesto) y el envío «reclama» cada aviso pasándolo de
  `programado` a `enviando` en una sola actualización.

  Nada de esto escribe con la sesión de nadie: la clave de servicio.
*/

type Admin = ReturnType<typeof createAdminClient>

/** Socios por petición: con 10 avisos al día, 50 son 500 filas (la base corta en 1000). */
const LOTE = 50
const RETRASO_MAXIMO_MS = 40 * 60_000
const DIAS_DE_HISTORIA = 31

/** De a 50: una lista de ids larga no cabe en la dirección de la petición. */
function lotes<T>(lista: readonly T[]): T[][] {
  const fuera: T[][] = []
  for (let i = 0; i < lista.length; i += LOTE) fuera.push(lista.slice(i, i + LOTE))
  return fuera
}

/** ¿Falta la migración? (la tabla no existe). */
export function faltanTablasAvisos(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false
  return error.code === '42P01' || error.code === 'PGRST205' || /avisos_(envios|suscripciones|preferencias)/.test(error.message ?? '')
}

/* ------------------------------------------------------------- candidatos */

/**
 * Los beneficios que pueden ir en un aviso: los vigentes de los comercios que
 * el administrador dejó a la vista de los socios (el mismo catálogo del
 * Inicio, con sus categorías y el horario de sus sedes), menos los que nunca
 * se anuncian.
 */
export async function leerCandidatos(admin: Admin, hoy: string): Promise<Candidato[]> {
  const catalogo = await obtenerDirectorioMiembros()
  const comercios = new Map(catalogo.comercios.map((c) => [c.id, c]))
  if (comercios.size === 0) return []

  const [{ data: tipos }, { data: promociones, error }] = await Promise.all([
    admin.from('tipos_beneficio').select('id, codigo'),
    admin
      .from('promociones')
      // `*`: trae `franjas_horarias` si la migración está aplicada.
      .select('*')
      .eq('activo', true)
      .is('deleted_at', null)
      .in('comercio_id', Array.from(comercios.keys()))
      .limit(2000),
  ])
  if (error) throw new Error(`No se pudieron leer las promociones: ${error.message}`)
  const codigo = new Map((tipos ?? []).map((t) => [t.id, t.codigo as string]))

  const fuera: Candidato[] = []
  for (const p of promociones ?? []) {
    if (PROMOCIONES_SIN_AVISO.has(p.id)) continue
    if (!esPromocionVigente(p.activo, p.fecha_inicio, p.fecha_fin, hoy)) continue
    const c = comercios.get(p.comercio_id)
    const tipo = codigo.get(p.tipo_beneficio_id)
    if (!c || !tipo) continue
    fuera.push({
      promocionId: p.id,
      comercioId: c.id,
      comercioNombre: c.nombre,
      categorias: c.categorias.map((k) => ({ categoria: k.categoriaNombre, subcategoria: k.subcategoriaNombre })),
      tipoBeneficio: tipo,
      valor: p.valor === null ? null : Number(p.valor),
      precioSocio: p.precio_socio == null ? null : Number(p.precio_socio),
      importancia: p.importancia ?? null,
      tituloBeneficio: p.titulo,
      dias: p.dias_semana ?? null,
      franjas: normalizarFranjas((p as { franjas_horarias?: unknown }).franjas_horarias),
      desde: p.fecha_inicio,
      hasta: p.fecha_fin,
      sedes: c.sedes,
      frecuenciaBaja: esDeFrecuenciaBaja(p.id),
    })
  }
  return fuera
}

/* ------------------------------------------------------------------ socios */

/** Los socios con membresía vigente hoy (de los que se pregunta). */
async function conMembresiaVigente(admin: Admin, ids: number[], hoy: string): Promise<Set<number>> {
  const vigentes = new Set<number>()
  for (const lote of lotes(ids)) {
    const { data } = await admin
      .from('membresias')
      .select('miembro_id')
      .in('miembro_id', lote)
      .eq('estado', 'activa')
      .gte('fecha_fin', hoy)
    for (const m of data ?? []) vigentes.add(m.miembro_id)
  }
  return vigentes
}

type Historial = Map<number, { previos: EnvioPrevio[]; enviados: { enviadoAt: string; tocado: boolean }[] }>

async function leerHistorial(admin: Admin, ids: number[], hoy: string): Promise<Historial> {
  const historial: Historial = new Map(ids.map((id) => [id, { previos: [], enviados: [] }]))
  for (const lote of lotes(ids)) {
    // Entero, por páginas: cuatro socios con 10 al día ya pasan de 1000 filas
    // en un mes, y una lista cortada repetiría beneficios (14/12/2026).
    const filas = await leerEnPaginas((desde, hasta) =>
      admin
        .from('avisos_envios')
        .select('miembro_id, fecha, comercio_id, promocion_id, estado, procesado_at, tocado_at')
        .in('miembro_id', lote)
        .gte('fecha', sumarDiasISO(hoy, -DIAS_DE_HISTORIA))
        .in('estado', ['enviado', 'enviando', 'seco'])
        .order('id')
        .range(desde, hasta),
    )
    for (const e of filas) {
      const h = historial.get(e.miembro_id)
      if (!h) continue
      h.previos.push({ comercioId: e.comercio_id, promocionId: e.promocion_id, fecha: e.fecha })
      if (e.estado === 'enviado' && e.procesado_at) {
        h.enviados.push({ enviadoAt: e.procesado_at, tocado: e.tocado_at !== null })
      }
    }
  }
  return historial
}

/* ------------------------------------------------------------------ sorteo */

export type ResumenSorteo = { socios: number; avisos: number; enPausa: number }

/**
 * Sortea el día de quien aún no lo tiene. `soloMiembro` lo hace para uno (al
 * activar los avisos a media tarde, para que el primero llegue hoy).
 */
export async function sortearDia(
  admin: Admin,
  config: ConfigAvisos,
  ahora: Date,
  soloMiembro?: number,
): Promise<ResumenSorteo> {
  const { fecha: hoy, minutos } = ahoraEnBogota(ahora)
  let consulta = admin.from('avisos_preferencias').select('miembro_id, cantidad, reanudados_at').eq('activos', true)
  if (soloMiembro !== undefined) consulta = consulta.eq('miembro_id', soloMiembro)
  const { data: prefs, error } = await consulta.limit(20000)
  if (error) throw error
  if (!prefs?.length) return { socios: 0, avisos: 0, enPausa: 0 }

  let ids = prefs.map((p) => p.miembro_id)

  // Con algún teléfono suscrito, y que hoy no tengan ya su sorteo.
  const conTelefono = new Set<number>()
  const yaSorteados = new Set<number>()
  const numeros = new Map<number, string>()
  for (const lote of lotes(ids)) {
    const [{ data: subs }, { data: hechos }, { data: miembros }] = await Promise.all([
      admin.from('avisos_suscripciones').select('miembro_id').in('miembro_id', lote),
      admin.from('avisos_envios').select('miembro_id').in('miembro_id', lote).eq('fecha', hoy).not('orden', 'is', null),
      admin.from('miembros').select('id, numero_membresia').in('id', lote).is('deleted_at', null),
    ])
    for (const s of subs ?? []) conTelefono.add(s.miembro_id)
    for (const h of hechos ?? []) yaSorteados.add(h.miembro_id)
    for (const m of miembros ?? []) numeros.set(m.id, m.numero_membresia)
  }
  ids = ids.filter(
    (id) => conTelefono.has(id) && !yaSorteados.has(id) && admiteSocio(config, numeros.get(id) ?? ''),
  )
  if (ids.length === 0) return { socios: 0, avisos: 0, enPausa: 0 }

  const vigentes = await conMembresiaVigente(admin, ids, hoy)
  ids = ids.filter((id) => vigentes.has(id))
  const historial = await leerHistorial(admin, ids, hoy)
  const pref = new Map(prefs.map((p) => [p.miembro_id, p]))

  const filas: {
    miembro_id: number
    fecha: string
    orden: number
    tramo: 'manana' | 'tarde' | 'noche'
    tipo: 'comida' | 'servicio' | 'cualquiera'
    programado_para: string
  }[] = []
  let enPausa = 0
  let socios = 0
  for (const id of ids) {
    const p = pref.get(id)!
    const efectiva: CantidadEfectiva = cantidadEfectiva(
      leerCantidad(p.cantidad) ?? CANTIDAD_POR_DEFECTO,
      rachaSinTocar(historial.get(id)?.enviados ?? [], p.reanudados_at),
    )
    if (efectiva === 'pausa') {
      enPausa++
      continue
    }
    const huecos = sortearHoras(
      repartoDelDia(efectiva, Math.random),
      Math.random,
      REPARTO[efectiva].separacion,
      minutos + 5,
    )
    if (huecos.length > 0) socios++
    for (const h of huecos) {
      filas.push({
        miembro_id: id,
        fecha: hoy,
        orden: h.orden,
        tramo: h.tramo,
        tipo: h.tipo,
        programado_para: instanteBogota(hoy, h.minuto).toISOString(),
      })
    }
  }
  for (const lote of lotes(filas)) {
    const { error: e } = await admin
      .from('avisos_envios')
      .upsert(lote, { onConflict: 'miembro_id,fecha,orden', ignoreDuplicates: true })
    if (e) throw e
  }
  return { socios, avisos: filas.length, enPausa }
}

/* ------------------------------------------------------------------- envío */

export type ResumenEnvio = Partial<Record<EstadoAvisoEnvio, number>>

type Suscripcion = { id: number; miembro_id: number; endpoint: string; p256dh: string; auth: string; fallos: number }

/** Manda un aviso a todos los teléfonos de un socio y limpia los que ya no existen. */
export async function enviarATelefonos(
  admin: Admin,
  subs: readonly Suscripcion[],
  carga: CargaAviso,
): Promise<ResultadoEnvio[]> {
  const resultados = await Promise.all(subs.map((s) => enviarAviso(s, carga)))
  const caducadas = subs.filter((_, i) => resultados[i] === 'caducada').map((s) => s.id)
  const bien = subs.filter((_, i) => resultados[i] === 'ok').map((s) => s.id)
  const mal = subs.filter((_, i) => resultados[i] === 'fallo')
  const ahora = new Date().toISOString()
  await Promise.all([
    caducadas.length ? admin.from('avisos_suscripciones').delete().in('id', caducadas) : null,
    bien.length
      ? admin.from('avisos_suscripciones').update({ fallos: 0, ultimo_envio_at: ahora }).in('id', bien)
      : null,
    ...mal.map((s) => admin.from('avisos_suscripciones').update({ fallos: Math.min(s.fallos + 1, 999) }).eq('id', s.id)),
  ])
  return resultados
}

export function cargaDelAviso(c: Candidato, texto: { titulo: string; cuerpo: string }, clave: string): CargaAviso {
  return { titulo: texto.titulo, cuerpo: texto.cuerpo, url: `/miembros/comercios/${c.comercioId}`, clave }
}

/** Alterna las plantillas: el mismo beneficio otro día puede salir con otra. */
export function varianteDelDia(fecha: string, promocionId: number): number {
  return Number(fecha.replace(/-/g, '')) + promocionId
}

/** Envía los avisos cuya hora llegó. */
export async function enviarPendientes(admin: Admin, config: ConfigAvisos, ahora: Date): Promise<ResumenEnvio> {
  const resumen: ResumenEnvio = {}
  const contar = (e: EstadoAvisoEnvio) => (resumen[e] = (resumen[e] ?? 0) + 1)
  const { fecha: hoy } = ahoraEnBogota(ahora)
  const limite = new Date(ahora.getTime() - RETRASO_MAXIMO_MS).toISOString()

  // Los que se quedaron atrás (la tarea no corrió a tiempo): vencidos.
  const { data: vencidos } = await admin
    .from('avisos_envios')
    .update({ estado: 'vencido', procesado_at: ahora.toISOString() })
    .eq('estado', 'programado')
    .lt('programado_para', limite)
    .select('id')
  if (vencidos?.length) resumen.vencido = vencidos.length

  // Una corrida que se cayó a medias deja avisos en `enviando`: no se reintentan
  // (no se sabe si llegaron), se cierran como fallidos.
  const { data: colgados } = await admin
    .from('avisos_envios')
    .update({ estado: 'fallido' })
    .eq('estado', 'enviando')
    .lt('procesado_at', new Date(ahora.getTime() - 15 * 60_000).toISOString())
    .select('id')
  if (colgados?.length) resumen.fallido = colgados.length

  // Reclamar los que tocan ahora, en UNA actualización.
  const { data: tocan, error } = await admin
    .from('avisos_envios')
    .update({ estado: 'enviando', procesado_at: ahora.toISOString() })
    .eq('estado', 'programado')
    .lte('programado_para', ahora.toISOString())
    .select('id, miembro_id, tramo, tipo, clave, fecha')
  if (error) throw error
  if (!tocan?.length) return resumen

  const ids = Array.from(new Set(tocan.map((t) => t.miembro_id)))
  const [candidatos, vigentes, historial] = await Promise.all([
    leerCandidatos(admin, hoy),
    conMembresiaVigente(admin, ids, hoy),
    leerHistorial(admin, ids, hoy),
  ])
  const favoritos = new Map<number, Set<number>>()
  const telefonos = new Map<number, Suscripcion[]>()
  const activos = new Set<number>()
  const numeros = new Map<number, string>()
  for (const lote of lotes(ids)) {
    const [{ data: favs }, { data: subs }, { data: prefs }, { data: miembros }] = await Promise.all([
      admin.from('favoritos').select('miembro_id, comercio_id').in('miembro_id', lote),
      admin.from('avisos_suscripciones').select('id, miembro_id, endpoint, p256dh, auth, fallos').in('miembro_id', lote),
      admin.from('avisos_preferencias').select('miembro_id').in('miembro_id', lote).eq('activos', true),
      admin.from('miembros').select('id, numero_membresia').in('id', lote).is('deleted_at', null),
    ])
    for (const f of favs ?? []) {
      if (!favoritos.has(f.miembro_id)) favoritos.set(f.miembro_id, new Set())
      favoritos.get(f.miembro_id)!.add(f.comercio_id)
    }
    for (const s of subs ?? []) telefonos.set(s.miembro_id, [...(telefonos.get(s.miembro_id) ?? []), s])
    for (const p of prefs ?? []) activos.add(p.miembro_id)
    for (const m of miembros ?? []) numeros.set(m.id, m.numero_membresia)
  }

  // De a 20 a la vez: cada uno hace varias peticiones (servicio de avisos y base).
  const orden = [...tocan].sort((x, y) => x.miembro_id - y.miembro_id)
  for (let i = 0; i < orden.length; i += 20) {
    await Promise.all(
      orden.slice(i, i + 20).map(async (fila) => {
        const cerrar = async (estado: EstadoAvisoEnvio, extra: Record<string, unknown> = {}) => {
          contar(estado)
          await admin.from('avisos_envios').update({ estado, ...extra }).eq('id', fila.id)
        }
        const id = fila.miembro_id
        if (!activos.has(id) || !vigentes.has(id) || !admiteSocio(config, numeros.get(id) ?? '')) {
          return cerrar('omitido')
        }
        const subs = telefonos.get(id) ?? []
        if (subs.length === 0) return cerrar('sin_destino')

        const h = historial.get(id) ?? { previos: [], enviados: [] }
        const elegido = elegirBeneficio({
          candidatos,
          tipo: fila.tipo,
          tramo: fila.tramo,
          instante: ahora,
          favoritos: favoritos.get(id) ?? new Set(),
          previos: h.previos,
          azar: Math.random,
        })
        if (!elegido) return cerrar('sin_candidato')
        // Para el siguiente aviso de este socio en esta misma corrida.
        h.previos.push({ comercioId: elegido.comercioId, promocionId: elegido.promocionId, fecha: hoy })

        const texto = armarMensaje(elegido, ahora, varianteDelDia(hoy, elegido.promocionId))
        const datos = {
          comercio_id: elegido.comercioId,
          promocion_id: elegido.promocionId,
          titulo: texto.titulo,
          cuerpo: texto.cuerpo,
        }
        if (config.enSeco) return cerrar('seco', datos)

        const resultados = await enviarATelefonos(admin, subs, cargaDelAviso(elegido, texto, fila.clave))
        return cerrar(resultados.includes('ok') ? 'enviado' : 'fallido', datos)
      }),
    )
  }
  return resumen
}
