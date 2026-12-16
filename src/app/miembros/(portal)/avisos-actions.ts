'use server'

import { cookies } from 'next/headers'
import { requireMiembroVigente } from '@/lib/miembros/requerir-miembro'
import { createAdminClient } from '@/lib/supabase/admin'
import { ahoraEnBogota } from '@/lib/comercios/horario'
import { sumarDiasISO } from '@/lib/shared/fecha'
import { admiteSocio, leerConfigAvisos } from '@/lib/avisos/pregunta'
import { cantidadEfectiva, rachaSinTocar } from '@/lib/avisos/freno'
import { elegirBeneficio } from '@/lib/avisos/elegir'
import { armarMensaje, AVISO_DE_PRUEBA_SIN_BENEFICIO } from '@/lib/avisos/mensajes'
import {
  CANTIDAD_POR_DEFECTO,
  guardarCantidad,
  leerCantidad,
  tramoDe,
  type CantidadAvisos,
} from '@/lib/avisos/tramos'
import { avisosConfigurados, suscripcionValida } from '@/lib/avisos/envio'
import {
  cargaDelAviso,
  enviarATelefonos,
  faltanTablasAvisos,
  leerCandidatos,
  sortearDia,
  varianteDelDia,
} from '@/lib/avisos/tarea'
import { COOKIE_AVISOS, leerPlataforma, OPCIONES_COOKIE_AVISOS } from '@/lib/avisos/telefono'
import {
  aAvisoBandeja,
  ESTADOS_EN_BANDEJA,
  faltaMigracionBandeja,
  idsParaLimpiar,
  inicioBandeja,
  MAX_BANDEJA,
  type AvisoBandeja,
  type FilaBandeja,
} from '@/lib/avisos/bandeja'

/*
  LOS AVISOS DE BENEFICIOS DEL SOCIO  ·  09/12/2026
  ---------------------------------------------------------------------------
  Las mismas reglas que los favoritos (`actions.ts`): el socio sale SIEMPRE
  de la sesión (`requireMiembroVigente`), nunca de un argumento. Las tablas
  de avisos solo las toca el servidor con la clave de servicio, así que el
  filtro por `miembro_id` de cada consulta ES la política.

  Si el socio no está en el modo de avisos (`AVISOS_MODO` / `AVISOS_PILOTO`)
  todas dicen «no disponible» y no tocan nada.
*/

export type ResultadoAvisos = { ok: true } | { ok: false; error: string }

const NO_DISPONIBLE = 'Los avisos todavía no están disponibles.'
const SIN_MIGRACION = 'Los avisos todavía no están listos. Inténtalo más tarde.'
const FALLO = 'No pudimos guardar el cambio. Inténtalo de nuevo.'

async function socioConAvisos() {
  const miembro = await requireMiembroVigente()
  const config = leerConfigAvisos(process.env)
  if (!admiteSocio(config, miembro.numeroMembresia)) return null
  return { miembro, config, admin: createAdminClient({ tiempoMaximoMs: 10_000 }) }
}

/** `23514`: la base aún no admite esa cantidad (8 y 5: 20261214120000; 10: 20261216120000). */
function error(e: { code?: string; message?: string } | null, accion: string): ResultadoAvisos {
  console.error(`[avisos] ${accion}:`, e?.message ?? e)
  return { ok: false, error: faltanTablasAvisos(e) || e?.code === '23514' ? SIN_MIGRACION : FALLO }
}

/* ---------------------------------------------------------------- estado */

export type EstadoAvisosSocio = {
  activos: boolean
  cantidad: CantidadAvisos
  /** El freno automático los pausó (no abría ninguno). */
  enPausa: boolean
  /** Este teléfono ya está suscrito. */
  suscritoAqui: boolean
  rechazos: number
  ultimoRechazo: string | null
  apagadosAMano: boolean
}

/** Lo que pintan la tarjeta del Inicio y la ventana «Avisos». */
export async function leerEstadoAvisos(endpoint: string | null): Promise<EstadoAvisosSocio | null> {
  const socio = await socioConAvisos()
  if (!socio) return null
  const { admin, miembro } = socio
  const [{ data: pref, error: e1 }, { data: sub }] = await Promise.all([
    admin.from('avisos_preferencias').select('*').eq('miembro_id', miembro.id).maybeSingle(),
    typeof endpoint === 'string' && endpoint.length < 1000
      ? admin.from('avisos_suscripciones').select('id').eq('miembro_id', miembro.id).eq('endpoint', endpoint).maybeSingle()
      : Promise.resolve({ data: null }),
  ])
  if (e1) {
    if (!faltanTablasAvisos(e1)) console.error('[avisos] leer estado:', e1.message)
    return null
  }

  let enPausa = false
  if (pref?.activos) {
    const { data: enviados } = await admin
      .from('avisos_envios')
      .select('procesado_at, tocado_at')
      .eq('miembro_id', miembro.id)
      .eq('estado', 'enviado')
      .gte('fecha', sumarDiasISO(ahoraEnBogota(new Date()).fecha, -31))
      .limit(400)
    const lista = (enviados ?? [])
      .filter((e) => e.procesado_at)
      .map((e) => ({ enviadoAt: e.procesado_at!, tocado: e.tocado_at !== null }))
    enPausa = cantidadEfectiva(leerCantidad(pref.cantidad) ?? CANTIDAD_POR_DEFECTO, rachaSinTocar(lista, pref.reanudados_at)) === 'pausa'
  }

  return {
    activos: pref?.activos ?? false,
    cantidad: leerCantidad(pref?.cantidad) ?? CANTIDAD_POR_DEFECTO,
    enPausa,
    suscritoAqui: Boolean(sub),
    rechazos: pref?.rechazos ?? 0,
    ultimoRechazo: pref?.ultimo_rechazo_at ?? null,
    apagadosAMano: Boolean(pref?.apagados_at) && !pref?.activos,
  }
}

/* ---------------------------------------------------------------- activar */

export type DatosSuscripcion = {
  endpoint: string
  p256dh: string
  auth: string
  plataforma: string
  cantidad: CantidadAvisos
}

/**
 * «Sí, avísame» (o encenderlos en «Avisos»), DESPUÉS de que el teléfono dio
 * el permiso: guarda la suscripción de este teléfono y deja sorteado lo que
 * queda del día, para que el primero llegue hoy.
 */
export async function activarAvisos(datos: DatosSuscripcion): Promise<ResultadoAvisos> {
  const socio = await socioConAvisos()
  if (!socio) return { ok: false, error: NO_DISPONIBLE }
  const { admin, miembro, config } = socio
  if (!datos || !suscripcionValida(datos)) return { ok: false, error: 'Tu teléfono no entregó una suscripción válida.' }
  const cantidad = leerCantidad(datos.cantidad) ?? CANTIDAD_POR_DEFECTO
  const ahora = new Date().toISOString()

  // Por la dirección: si el teléfono era de otro socio (prestado), pasa a este.
  const { data: sub, error: e1 } = await admin
    .from('avisos_suscripciones')
    .upsert(
      {
        miembro_id: miembro.id,
        endpoint: datos.endpoint,
        p256dh: datos.p256dh,
        auth: datos.auth,
        plataforma: leerPlataforma(datos.plataforma),
        fallos: 0,
        updated_at: ahora,
      },
      { onConflict: 'endpoint' },
    )
    .select('clave')
    .single()
  if (e1 || !sub) return error(e1, 'guardar la suscripción')

  const { data: previa } = await admin
    .from('avisos_preferencias')
    .select('activos')
    .eq('miembro_id', miembro.id)
    .maybeSingle()
  const guardarPreferencia = (c: CantidadAvisos) =>
    admin.from('avisos_preferencias').upsert(
      {
        miembro_id: miembro.id,
        activos: true,
        cantidad: guardarCantidad(c),
        apagados_at: null,
        // El freno empieza a contar de nuevo solo si estaban apagados.
        ...(previa?.activos ? {} : { reanudados_at: ahora }),
        updated_at: ahora,
      },
      { onConflict: 'miembro_id' },
    )
  let { error: e2 } = await guardarPreferencia(cantidad)
  // Una cantidad que la base aún no admite no deja a nadie sin avisos:
  // se activan con la de por defecto, que siempre cabe.
  if (e2?.code === '23514' && cantidad !== CANTIDAD_POR_DEFECTO) {
    ;({ error: e2 } = await guardarPreferencia(CANTIDAD_POR_DEFECTO))
  }
  if (e2) return error(e2, 'guardar la preferencia')

  const almacen = await cookies()
  almacen.set(COOKIE_AVISOS, sub.clave, OPCIONES_COOKIE_AVISOS)

  try {
    await sortearDia(admin, config, new Date(), miembro.id)
  } catch (e) {
    // No es grave: la tarea lo sorteará en su próxima corrida.
    console.error('[avisos] sortear al activar:', (e as Error)?.message)
  }
  return { ok: true }
}

/** «Ahora no» en la tarjeta del Inicio. A la segunda, no se vuelve a preguntar. */
export async function decirAhoraNo(): Promise<ResultadoAvisos> {
  const socio = await socioConAvisos()
  if (!socio) return { ok: false, error: NO_DISPONIBLE }
  const { admin, miembro } = socio
  const { data: pref } = await admin
    .from('avisos_preferencias')
    .select('rechazos')
    .eq('miembro_id', miembro.id)
    .maybeSingle()
  const ahora = new Date().toISOString()
  const { error: e } = await admin.from('avisos_preferencias').upsert(
    {
      miembro_id: miembro.id,
      rechazos: Math.min((pref?.rechazos ?? 0) + 1, 99),
      ultimo_rechazo_at: ahora,
      updated_at: ahora,
    },
    { onConflict: 'miembro_id' },
  )
  return e ? error(e, '«Ahora no»') : { ok: true }
}

/**
 * Los apaga: borra los teléfonos del socio y lo que faltaba del día. Con
 * `soloEsteTelefono`, borra solo esa suscripción (el teléfono retiró el
 * permiso, o el socio los apaga aquí y los quiere en otro).
 */
export async function apagarAvisos(): Promise<ResultadoAvisos> {
  const socio = await socioConAvisos()
  if (!socio) return { ok: false, error: NO_DISPONIBLE }
  const { admin, miembro } = socio
  const ahora = new Date().toISOString()
  const [r1, r2, r3] = await Promise.all([
    admin
      .from('avisos_preferencias')
      .upsert({ miembro_id: miembro.id, activos: false, apagados_at: ahora, updated_at: ahora }, { onConflict: 'miembro_id' }),
    admin.from('avisos_suscripciones').delete().eq('miembro_id', miembro.id),
    admin
      .from('avisos_envios')
      .update({ estado: 'omitido', procesado_at: ahora })
      .eq('miembro_id', miembro.id)
      .eq('estado', 'programado'),
  ])
  const e = r1.error ?? r2.error ?? r3.error
  if (e) return error(e, 'apagar')
  ;(await cookies()).delete(COOKIE_AVISOS)
  return { ok: true }
}

/** Hasta 2, 3, 5, 8 o 10 al día. Se aplica desde el próximo sorteo (mañana). */
export async function cambiarCantidadAvisos(cantidad: CantidadAvisos): Promise<ResultadoAvisos> {
  const socio = await socioConAvisos()
  if (!socio) return { ok: false, error: NO_DISPONIBLE }
  const elegida = leerCantidad(cantidad)
  if (elegida === null) return { ok: false, error: FALLO }
  const { admin, miembro } = socio
  const { error: e } = await admin
    .from('avisos_preferencias')
    .update({ cantidad: guardarCantidad(elegida), updated_at: new Date().toISOString() })
    .eq('miembro_id', miembro.id)
  return e ? error(e, 'cambiar la cantidad') : { ok: true }
}

/** Los vuelve a encender tras la pausa del freno automático. */
export async function reanudarAvisos(): Promise<ResultadoAvisos> {
  const socio = await socioConAvisos()
  if (!socio) return { ok: false, error: NO_DISPONIBLE }
  const { admin, miembro, config } = socio
  const ahora = new Date().toISOString()
  const { error: e } = await admin
    .from('avisos_preferencias')
    .update({ reanudados_at: ahora, updated_at: ahora })
    .eq('miembro_id', miembro.id)
  if (e) return error(e, 'reanudar')
  try {
    await sortearDia(admin, config, new Date(), miembro.id)
  } catch {}
  return { ok: true }
}

/* ---------------------------------------------------------------- prueba */

const PRUEBAS_POR_HORA = 3

/**
 * «Enviarme uno de prueba»: un aviso de verdad, ahora, a los teléfonos del
 * propio socio. Para comprobar que llega (y para el equipo, en el piloto).
 * Como mucho 3 por hora.
 */
export async function enviarAvisoDePrueba(): Promise<ResultadoAvisos> {
  const socio = await socioConAvisos()
  if (!socio) return { ok: false, error: NO_DISPONIBLE }
  const { admin, miembro } = socio
  if (!avisosConfigurados()) return { ok: false, error: SIN_MIGRACION }

  const hace1h = new Date(Date.now() - 60 * 60_000).toISOString()
  const [{ count, error: e0 }, { data: subs }] = await Promise.all([
    admin
      .from('avisos_envios')
      .select('id', { count: 'exact', head: true })
      .eq('miembro_id', miembro.id)
      .eq('estado', 'prueba')
      .gte('created_at', hace1h),
    admin.from('avisos_suscripciones').select('id, miembro_id, endpoint, p256dh, auth, fallos').eq('miembro_id', miembro.id),
  ])
  if (e0) return error(e0, 'contar las pruebas')
  if ((count ?? 0) >= PRUEBAS_POR_HORA) {
    return { ok: false, error: 'Ya te enviamos varios de prueba. Espera un rato e inténtalo otra vez.' }
  }
  if (!subs?.length) return { ok: false, error: 'Este teléfono aún no tiene los avisos activados.' }

  const ahora = new Date()
  const { fecha, minutos } = ahoraEnBogota(ahora)
  let elegido = null
  try {
    const candidatos = await leerCandidatos(admin, fecha)
    elegido = elegirBeneficio({
      candidatos,
      tipo: 'cualquiera',
      tramo: tramoDe(minutos) ?? 'tarde',
      instante: ahora,
      favoritos: new Set(),
      previos: [],
      azar: Math.random,
    })
  } catch (e) {
    console.error('[avisos] candidatos de la prueba:', (e as Error)?.message)
  }
  const texto = elegido
    ? armarMensaje(elegido, ahora, varianteDelDia(fecha, elegido.promocionId))
    : AVISO_DE_PRUEBA_SIN_BENEFICIO

  const { data: fila, error: e1 } = await admin
    .from('avisos_envios')
    .insert({
      miembro_id: miembro.id,
      fecha,
      orden: null,
      tramo: tramoDe(minutos) ?? 'tarde',
      tipo: 'cualquiera',
      programado_para: ahora.toISOString(),
      procesado_at: ahora.toISOString(),
      estado: 'prueba',
      comercio_id: elegido?.comercioId ?? null,
      promocion_id: elegido?.promocionId ?? null,
      titulo: texto.titulo,
      cuerpo: texto.cuerpo,
    })
    .select('clave')
    .single()
  if (e1 || !fila) return error(e1, 'anotar la prueba')
  // Sale de verdad también con `AVISOS_EN_SECO`: eso frena la tarea diaria, y
  // aquí decía «enviado» sin haber mandado nada (14/12/2026).
  const carga = elegido
    ? cargaDelAviso(elegido, texto, fila.clave)
    : { ...texto, url: '/miembros', clave: fila.clave }
  const resultados = await enviarATelefonos(admin, subs, carga)
  return resultados.includes('ok')
    ? { ok: true }
    : { ok: false, error: 'No pudimos entregarlo a tu teléfono. Desactiva y vuelve a activar los avisos.' }
}

/* ---------------------------------------------------------------- bandeja */
/*
  La campana (10/12/2026): los avisos que le llegaron al socio, los que no
  ha visto y «Limpiar». Mismas reglas que todo lo de arriba: el socio sale de
  la sesión y cada consulta filtra por SU `miembro_id`. Sin la migración de
  la bandeja (`visto_at`, `oculto_at`) se lee igual y solo «Limpiar» avisa.
*/

const ESTADOS = [...ESTADOS_EN_BANDEJA]
const SIN_MIGRACION_BANDEJA = 'Pronto podrás limpiar tus notificaciones. Inténtalo más tarde.'

export type ResultadoBandeja =
  | { ok: true; avisos: AvisoBandeja[]; sePuedeLimpiar: boolean }
  | { ok: false; error: string }

export async function leerBandeja(): Promise<ResultadoBandeja> {
  const socio = await socioConAvisos()
  if (!socio) return { ok: false, error: NO_DISPONIBLE }
  const { admin, miembro } = socio
  const consulta = () =>
    admin
      .from('avisos_envios')
      .select('*')
      .eq('miembro_id', miembro.id)
      .in('estado', ESTADOS)
      .gte('programado_para', inicioBandeja(new Date()))
      .order('programado_para', { ascending: false })
      .limit(MAX_BANDEJA)

  let sePuedeLimpiar = true
  let { data, error: e } = await consulta().is('oculto_at', null)
  if (e && faltaMigracionBandeja(e)) {
    sePuedeLimpiar = false
    ;({ data, error: e } = await consulta())
  }
  if (e) {
    const r = error(e, 'leer la bandeja')
    return { ok: false, error: r.ok ? FALLO : r.error }
  }
  return { ok: true, avisos: ((data ?? []) as FilaBandeja[]).map(aAvisoBandeja), sePuedeLimpiar }
}

/** Cuántos sin ver: el número de la campana. `null` si no hay avisos para este socio. */
export async function contarAvisosSinVer(): Promise<number | null> {
  const socio = await socioConAvisos()
  if (!socio) return null
  const { admin, miembro } = socio
  const consulta = () =>
    admin
      .from('avisos_envios')
      .select('id', { count: 'exact', head: true })
      .eq('miembro_id', miembro.id)
      .in('estado', ESTADOS)
      .gte('programado_para', inicioBandeja(new Date()))
      .is('tocado_at', null)

  let { count, error: e } = await consulta().is('visto_at', null).is('oculto_at', null)
  if (e && faltaMigracionBandeja(e)) ({ count, error: e } = await consulta())
  if (e) {
    console.error('[avisos] contar sin ver:', e.message)
    return null
  }
  return count ?? 0
}

/** Abrió la campana: lo que había dentro ya está visto. */
export async function marcarBandejaVista(): Promise<void> {
  const socio = await socioConAvisos()
  if (!socio) return
  const { error: e } = await socio.admin
    .from('avisos_envios')
    .update({ visto_at: new Date().toISOString() })
    .eq('miembro_id', socio.miembro.id)
    .in('estado', ESTADOS)
    .is('visto_at', null)
  if (e && !faltaMigracionBandeja(e)) console.error('[avisos] marcar vistos:', e.message)
}

/**
 * Abrió un aviso DESDE LA CAMPANA (15/12/2026): cuenta como tocado, igual
 * que tocar la notificación del teléfono. Sin esto, quien lee sus avisos en
 * la campana parecía no hacerles caso y el freno le bajaba la cantidad.
 */
export async function anotarAvisoAbierto(id: number): Promise<void> {
  if (!Number.isSafeInteger(id) || id <= 0) return
  const socio = await socioConAvisos()
  if (!socio) return
  const { error: e } = await socio.admin
    .from('avisos_envios')
    .update({ tocado_at: new Date().toISOString() })
    .eq('id', id)
    .eq('miembro_id', socio.miembro.id)
    .is('tocado_at', null)
  if (e) console.error('[avisos] anotar abierto:', e.message)
}

/**
 * «Limpiar»: uno, varios o todos (`'todos'`). No se borran: el freno y el
 * «no repetir» los siguen necesitando; solo dejan de verse en la campana.
 */
export async function limpiarAvisos(cuales: number[] | 'todos'): Promise<ResultadoAvisos> {
  const socio = await socioConAvisos()
  if (!socio) return { ok: false, error: NO_DISPONIBLE }
  const ids = cuales === 'todos' ? null : idsParaLimpiar(cuales)
  if (cuales !== 'todos' && !ids) return { ok: false, error: FALLO }

  const ahora = new Date().toISOString()
  let consulta = socio.admin
    .from('avisos_envios')
    .update({ oculto_at: ahora })
    .eq('miembro_id', socio.miembro.id)
    .in('estado', ESTADOS)
    .is('oculto_at', null)
  if (ids) consulta = consulta.in('id', ids)

  const { error: e } = await consulta
  if (!e) return { ok: true }
  if (faltaMigracionBandeja(e)) return { ok: false, error: SIN_MIGRACION_BANDEJA }
  return error(e, 'limpiar la bandeja')
}
