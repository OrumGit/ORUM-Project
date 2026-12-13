'use server'

import { mensajeDeError } from '@/lib/shared/errores'
import { revalidatePath, updateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { getPerfilActual } from '@/lib/auth/auth'
import { validarValorPromocion } from '@/lib/comercios/promociones'
import { leerDiasDelFormulario } from '@/lib/comercios/dias-promocion'
import {
  diasDeFranjas,
  leerFranjasDelFormulario,
  type FranjasPromocion,
} from '@/lib/comercios/franjas-promocion'
import { leerRestricciones } from '@/lib/comercios/restricciones-promocion'
import { cuentaPrecio } from '@/lib/comercios/monto-fijo'
import { ordenAGuardar } from '@/lib/comercios/importancia'
import { leerPesos } from '@/lib/validacion/reglas'
import type { TipoBeneficioCodigo } from '@/lib/supabase/database.types'

async function exigirSuperAdmin(): Promise<string | null> {
  const actor = await getPerfilActual()
  return actor && actor.activo && actor.rolCodigo === 'super_admin' ? actor.userId : null
}

export type PromocionState = { error?: string; ok?: boolean }

function leerCamposPromocion(formData: FormData):
  | {
      ok: true
      titulo: string
      descripcion: string | null
      tipo_beneficio_id: number
      valor: number | null
      fecha_inicio: string | null
      fecha_fin: string | null
      dias_semana: number[] | null
      restricciones: string | null
      franjas_horarias: FranjasPromocion
      precio_socio: number | null
    }
  | { ok: false; error: string } {
  const titulo = String(formData.get('titulo') ?? '').trim()
  if (!titulo) return { ok: false, error: 'El título de la promoción es obligatorio.' }

  const tipoRaw = String(formData.get('tipo_beneficio_id') ?? '').trim()
  const tipo_beneficio_id = Number(tipoRaw)
  if (!Number.isInteger(tipo_beneficio_id) || tipo_beneficio_id < 1) {
    return { ok: false, error: 'Selecciona un tipo de beneficio.' }
  }

  const valorRaw = String(formData.get('valor') ?? '').trim()
  // «15 %», «$ 20.000»: se acepta como lo escribe la gente.
  let valor = valorRaw ? leerPesos(valorRaw.replace('%', '')) : null
  if (valorRaw && !Number.isFinite(valor)) return { ok: false, error: 'El valor debe ser un número.' }

  // Monto fijo con «El precio final»: el administrador escribe los dos
  // precios y el descuento sale de la resta. Es lo que se guarda en `valor`.
  let precio_socio: number | null = null
  if (formData.get('mostrar_al_socio') === 'precio') {
    const cuenta = cuentaPrecio(
      String(formData.get('precio_normal') ?? ''),
      String(formData.get('precio_socio') ?? ''),
    )
    if (cuenta.tipo === 'vacia') return { ok: false, error: 'Escribe el precio normal y el precio para el socio.' }
    if (cuenta.tipo === 'no_es_menor') {
      return { ok: false, error: 'El precio para el socio tiene que ser menor que el precio normal.' }
    }
    valor = cuenta.descuento
    precio_socio = cuenta.paga
  }

  const restricciones = leerRestricciones(String(formData.get('restricciones') ?? ''))
  if (!restricciones.ok) return { ok: false, error: restricciones.error }

  // «Solo en ciertos horarios»: las franjas, cada una con sus días. Con el
  // interruptor apagado no se manda nada y vale todo el día.
  const franjas = leerFranjasDelFormulario(String(formData.get('franjas_horarias') ?? ''))
  if (!franjas.ok) return { ok: false, error: franjas.error }

  return {
    ok: true,
    titulo,
    descripcion: String(formData.get('descripcion') ?? '').trim() || null,
    tipo_beneficio_id,
    valor,
    fecha_inicio: String(formData.get('fecha_inicio') ?? '').trim() || null,
    fecha_fin: String(formData.get('fecha_fin') ?? '').trim() || null,
    // Nada marcado (o los siete) = vale todos los días: se guarda null. Con
    // franjas, los días son los de las franjas juntas: lo que ya sabía de
    // días (la caja, «Solo martes…») sigue diciendo la verdad.
    dias_semana: franjas.valor
      ? diasDeFranjas(franjas.valor)
      : leerDiasDelFormulario(formData.getAll('dias_semana').map(String)),
    restricciones: restricciones.valor,
    franjas_horarias: franjas.valor,
    precio_socio,
  }
}

/**
 * Las columnas de `promociones` cuya migración se aplica a mano, y qué decir
 * si hace falta una y todavía no existe.
 */
const AVISO_MIGRACION = {
  franjas_horarias:
    'Para guardar horarios en una promoción falta aplicar la migración 20261028120000_promociones_franjas_horarias.sql en Supabase. Sin horarios, la promoción sí se puede guardar.',
  precio_socio:
    'Para enseñar el precio final falta aplicar la migración 20261213120000_promociones_precio_socio.sql en Supabase. Con «El descuento», la promoción sí se puede guardar.',
} as const

type Opcionales = { franjas_horarias?: FranjasPromocion; precio_socio?: number | null }
type ErrorBase = { code?: string; message?: string } | null

/**
 * Escribe la promoción con sus columnas opcionales. Si una no existe aún y la
 * promoción no la usa, se escribe sin ella (como antes); si la usa, se avisa
 * en vez de perder el dato en silencio.
 */
async function escribirConOpcionales(
  escribir: (opcionales: Opcionales) => PromiseLike<{ error: ErrorBase }>,
  campos: Required<Opcionales>,
): Promise<{ error: ErrorBase; aviso?: string }> {
  const van: Opcionales = { franjas_horarias: campos.franjas_horarias, precio_socio: campos.precio_socio }
  for (;;) {
    const { error } = await escribir(van)
    // El error de PostgREST cuando una columna no existe.
    const falta =
      error && (error.code === '42703' || error.code === 'PGRST204')
        ? (Object.keys(van) as (keyof Opcionales)[]).find((c) => error.message?.includes(c))
        : undefined
    if (!falta) return { error }
    if (van[falta]) return { error: null, aviso: AVISO_MIGRACION[falta] }
    delete van[falta]
  }
}

/** El precio final solo existe en un monto fijo. */
function precioSegunTipo(codigo: string, precio: number | null): number | null {
  return codigo === 'monto_fijo' ? precio : null
}

export async function crearPromocion(_prev: PromocionState, formData: FormData): Promise<PromocionState> {
  const actorId = await exigirSuperAdmin()
  if (!actorId) return { error: 'No tienes permiso para realizar esta acción.' }

  const comercioId = Number(formData.get('comercio_id'))
  if (!Number.isInteger(comercioId) || comercioId < 1) return { error: 'Falta el identificador del comercio.' }

  const campos = leerCamposPromocion(formData)
  if (!campos.ok) return { error: campos.error }

  const admin = createAdminClient()

  const { data: tipo } = await admin
    .from('tipos_beneficio')
    .select('id, codigo')
    .eq('id', campos.tipo_beneficio_id)
    .maybeSingle()
  if (!tipo) return { error: 'El tipo de beneficio seleccionado no existe.' }

  const validacion = validarValorPromocion(tipo.codigo as TipoBeneficioCodigo, campos.valor)
  if (!validacion.ok) return { error: validacion.error }

  const fila = {
    comercio_id: comercioId,
    tipo_beneficio_id: campos.tipo_beneficio_id,
    titulo: campos.titulo,
    descripcion: campos.descripcion,
    valor: campos.valor,
    fecha_inicio: campos.fecha_inicio,
    fecha_fin: campos.fecha_fin,
    dias_semana: campos.dias_semana,
    restricciones: campos.restricciones,
    activo: true,
  }
  const { error, aviso } = await escribirConOpcionales(
    (opcionales) =>
      admin
        .from('promociones')
        .insert({
          ...fila,
          updated_by: actorId,
          ...opcionales,
        }),
    {
      franjas_horarias: campos.franjas_horarias,
      precio_socio: precioSegunTipo(tipo.codigo, campos.precio_socio),
    },
  )
  if (aviso) return { error: aviso }
  if (error) return { error: mensajeDeError('No se pudo crear la promoción', error) }

  revalidatePath(`/OrumAdminLogin/comercios/${comercioId}`)

  updateTag('publico')
  return { ok: true }
}

export async function editarPromocion(_prev: PromocionState, formData: FormData): Promise<PromocionState> {
  const actorId = await exigirSuperAdmin()
  if (!actorId) return { error: 'No tienes permiso para realizar esta acción.' }

  const id = Number(formData.get('id'))
  const comercioId = Number(formData.get('comercio_id'))
  if (!Number.isInteger(id) || id < 1) return { error: 'Falta el identificador de la promoción.' }
  if (!Number.isInteger(comercioId) || comercioId < 1) return { error: 'Falta el identificador del comercio.' }

  const campos = leerCamposPromocion(formData)
  if (!campos.ok) return { error: campos.error }

  const admin = createAdminClient()

  const { data: tipo } = await admin
    .from('tipos_beneficio')
    .select('id, codigo')
    .eq('id', campos.tipo_beneficio_id)
    .maybeSingle()
  if (!tipo) return { error: 'El tipo de beneficio seleccionado no existe.' }

  const validacion = validarValorPromocion(tipo.codigo as TipoBeneficioCodigo, campos.valor)
  if (!validacion.ok) return { error: validacion.error }

  const cambios = {
    tipo_beneficio_id: campos.tipo_beneficio_id,
    titulo: campos.titulo,
    descripcion: campos.descripcion,
    valor: campos.valor,
    fecha_inicio: campos.fecha_inicio,
    fecha_fin: campos.fecha_fin,
    dias_semana: campos.dias_semana,
    restricciones: campos.restricciones,
  }
  const { error, aviso } = await escribirConOpcionales(
    (opcionales) =>
      admin
        .from('promociones')
        .update({
          ...cambios,
          updated_by: actorId,
          ...opcionales,
        })
        .eq('id', id)
        .eq('comercio_id', comercioId),
    {
      franjas_horarias: campos.franjas_horarias,
      precio_socio: precioSegunTipo(tipo.codigo, campos.precio_socio),
    },
  )
  if (aviso) return { error: aviso }
  if (error) return { error: mensajeDeError('No se pudieron guardar los cambios', error) }

  revalidatePath(`/OrumAdminLogin/comercios/${comercioId}`)

  updateTag('publico')
  return { ok: true }
}

/**
 * Guarda la IMPORTANCIA de los beneficios de un comercio: `ids`, del principal
 * al último. Solo se escriben las filas que cambian de puesto, para no llenar
 * la bitácora de ediciones que no lo son.
 */
export async function ordenarPromociones(comercioId: number, ids: number[]): Promise<PromocionState> {
  const actorId = await exigirSuperAdmin()
  if (!actorId) return { error: 'No tienes permiso para ordenar los beneficios.' }
  // Los argumentos de una acción llegan del navegador: el tipo no los garantiza.
  if (!Number.isInteger(comercioId) || comercioId < 1 || !Array.isArray(ids)) {
    return { error: 'No se pudo guardar el orden.' }
  }

  const admin = createAdminClient()
  const { data: filas, error: errorLectura } = await admin
    .from('promociones')
    .select('*')
    .eq('comercio_id', comercioId)
    .is('deleted_at', null)
  if (errorLectura) return { error: mensajeDeError('No se pudieron leer los beneficios', errorLectura) }
  if (!filas?.some((p) => 'importancia' in p)) {
    return { error: 'Para ordenar los beneficios falta aplicar la migración 20261213140000_promociones_importancia.sql en Supabase.' }
  }

  const orden = ordenAGuardar(ids, filas)
  if (!orden) return { error: 'Los beneficios cambiaron mientras los ordenabas. Recarga la página e inténtalo de nuevo.' }

  const antes = new Map(filas.map((p) => [p.id, p.importancia ?? null]))
  const resultados = await Promise.all(
    orden.flatMap((id, i) =>
      antes.get(id) === i + 1
        ? []
        : [
            admin
              .from('promociones')
              .update({ updated_by: actorId, importancia: i + 1 })
              .eq('id', id)
              .eq('comercio_id', comercioId),
          ],
    ),
  )
  // Aunque alguna falle, las demás ya cambiaron: la pantalla enseña lo que hay.
  revalidatePath(`/OrumAdminLogin/comercios/${comercioId}`)
  updateTag('publico')

  const fallo = resultados.find((r) => r.error)?.error
  if (fallo) return { error: mensajeDeError('No se pudo guardar el orden', fallo) }
  return { ok: true }
}

/** Activa o desactiva una promoción (`promociones.activo`). */
export async function cambiarEstadoPromocion(formData: FormData): Promise<void> {
  const actorId = await exigirSuperAdmin()
  if (!actorId) redirect('/')

  const id = Number(formData.get('id'))
  const comercioId = Number(formData.get('comercio_id'))
  const activar = String(formData.get('activar') ?? '') === 'true'
  if (!Number.isInteger(id) || id < 1) redirect('/OrumAdminLogin/comercios')
  if (!Number.isInteger(comercioId) || comercioId < 1) redirect('/OrumAdminLogin/comercios')

  const admin = createAdminClient()
  const { error } = await admin.from('promociones').update({ updated_by: actorId, activo: activar }).eq('id', id)

  if (!error) {
    revalidatePath(`/OrumAdminLogin/comercios/${comercioId}`)
    updateTag('publico')
  }
  redirect(`/OrumAdminLogin/comercios/${comercioId}?pestana=promociones`)
}
