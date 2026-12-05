import 'server-only'
import { cache } from 'react'
import { requireMiembroVigente } from '@/lib/miembros/requerir-miembro'
import { ventanaRenovacion, type VentanaRenovacion } from '@/lib/miembros/renovacion'
import { hoyISO } from '@/lib/shared/fecha'
import { createClient } from '@/lib/supabase/server'
import type { PlanRenovable } from '../../_components/renovar-membresia'

export type DatosRenovar = {
  planes: PlanRenovable[]
  planActualId: number | null
  finVigente: string
  hoy: string
  ventana: VentanaRenovacion
}

/**
 * Lo que necesita la ventana de renovar: los planes activos, el plan y el fin
 * de la membresía vigente y si ya se puede renovar (5 días antes).
 * `requireMiembroVigente`: con la membresía vencida el socio no llega aquí,
 * va a `/miembros/inactiva`, que tiene su propio apartado para renovar.
 */
export const cargarRenovar = cache(async (): Promise<DatosRenovar> => {
  const miembro = await requireMiembroVigente()
  const supabase = await createClient()
  const { data: planes } = await supabase
    .from('planes_membresia')
    .select('id, nombre, precio, duracion_meses')
    .eq('activo', true)
    .is('deleted_at', null)
    .order('precio')

  const hoy = hoyISO()
  return {
    planes: (planes ?? []).map((p) => ({
      id: p.id,
      nombre: p.nombre,
      precio: Number(p.precio),
      duracionMeses: p.duracion_meses,
    })),
    planActualId: miembro.membresiaVigente.planId,
    finVigente: miembro.membresiaVigente.fechaFin,
    hoy,
    ventana: ventanaRenovacion(miembro.membresiaVigente.fechaFin, hoy),
  }
})
