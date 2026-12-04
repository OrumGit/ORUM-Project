import { createAdminClient } from '@/lib/supabase/admin'
import { resumirRevocacion } from '../miembros/revocacion'

type Admin = ReturnType<typeof createAdminClient>

export type DatosEvento = Record<string, unknown> | null

const ETIQUETAS_CAMPO: Record<string, string> = {
  nombres: 'nombres',
  apellidos: 'apellidos',
  cedula: 'cédula',
  telefono: 'teléfono',
  direccion: 'dirección',
  ciudad_id: 'ciudad',
}

function formatearValor(valor: unknown): string {
  if (valor === null || valor === undefined || valor === '') return '(vacío)'
  return String(valor)
}

/**
 * Arma el texto legible de un evento de bitácora, reutilizado tanto en la
 * ficha del miembro como en el listado global (`/OrumAdminLogin/bitacora`).
 */
export function resumirEventoBitacora(
  accion: string,
  datosAnteriores: DatosEvento,
  datosNuevos: DatosEvento,
): string {
  if (accion === 'alta') {
    const n = datosNuevos ?? {}
    // `cortesia_duracion` («por 2 semanas»): solo si la cortesía no dura lo del plan.
    const por = typeof n.cortesia_duracion === 'string' ? ` ${n.cortesia_duracion}` : ''
    const cobro = n.es_cortesia === true ? `cortesía${por}` : `$${formatearValor(n.precio_pagado)}`
    return `Miembro registrado — plan ${formatearValor(n.plan_nombre)}, ${cobro}`
  }

  if (accion === 'renovacion') {
    const n = datosNuevos ?? {}
    // «Añadir días de cortesía»: no es una renovación, son días detrás del plan.
    if (n.cortesia_tras_plan === true) {
      const por = typeof n.cortesia_duracion === 'string' ? ` ${n.cortesia_duracion}` : ''
      return `Días de cortesía añadidos${por} — plan ${formatearValor(n.plan_nombre)}, desde ${formatearValor(n.fecha_inicio)}`
    }
    const por = typeof n.cortesia_duracion === 'string' ? ` ${n.cortesia_duracion}` : ''
    const cortesia = n.es_cortesia === true ? ` (cortesía${por})` : ''
    return `Membresía renovada${cortesia} — plan ${formatearValor(n.plan_nombre)}, vence ${formatearValor(n.fecha_fin)}`
  }

  if (accion === 'edicion') {
    const antes = datosAnteriores ?? {}
    const despues = datosNuevos ?? {}
    const cambios = Object.keys(despues)
      .filter((campo) => antes[campo] !== despues[campo])
      .map((campo) => ETIQUETAS_CAMPO[campo] ?? campo)
    if (cambios.length === 0) return 'Datos editados (sin cambios detectados)'
    return `Datos editados — ${cambios.join(', ')}`
  }

  if (accion === 'reenvio_activacion') return 'Correo de activación reenviado'

  if (accion === 'revocacion') return resumirRevocacion(datosNuevos?.motivo, datosNuevos?.nota)

  return `Evento: ${accion}`
}

/**
 * Quién del equipo hizo algo, para la portada (04/12/2026: «quiero ver quién
 * del equipo hizo el proceso»). El nombre de su ficha de empleado y, si no
 * la tiene —la cuenta del administrador no la tiene—, el correo de su
 * cuenta. Solo si no hay ninguno de los dos, «Alguien del equipo».
 */
export function quienDelEquipo(nombre: string | null | undefined, correo: string | null | undefined): string {
  return (nombre ?? '').trim() || (correo ?? '').trim() || 'Alguien del equipo'
}

export type AccionBitacora = 'alta' | 'edicion' | 'renovacion' | 'reenvio_activacion' | 'revocacion'

export type RegistrarActividadInput = {
  actorId: string | null
  accion: AccionBitacora
  /** Por defecto `miembro`. Solo ese se muestra en la bitácora del panel. */
  entidad?: 'miembro' | 'comercio' | 'empleado'
  entidadId: number
  datosAnteriores?: DatosEvento
  datosNuevos?: DatosEvento
}

/**
 * Escribe un evento en `bitacora_actividad` para un miembro (`entidad` fijo).
 * Best-effort: si el insert falla, se loguea el error a consola pero nunca se
 * propaga — la auditoría no debe bloquear la operación principal que la
 * dispara (alta/edición/renovación de un miembro).
 */
export async function registrarActividad(admin: Admin, input: RegistrarActividadInput): Promise<void> {
  try {
    const { error } = await admin.from('bitacora_actividad').insert({
      actor_id: input.actorId,
      accion: input.accion,
      entidad: input.entidad ?? 'miembro',
      entidad_id: input.entidadId,
      datos_anteriores: input.datosAnteriores ?? null,
      datos_nuevos: input.datosNuevos ?? null,
    })
    if (error) {
      console.error('No se pudo registrar el evento en bitacora_actividad:', error.message)
    }
  } catch (err) {
    console.error('No se pudo registrar el evento en bitacora_actividad:', err)
  }
}
