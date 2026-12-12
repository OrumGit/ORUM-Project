import { requireRol } from '@/lib/auth/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { cargarVentasMembresias } from '@/lib/metricas/ventas-membresias-datos'
import { hoyISO } from '@/lib/shared/fecha'
import { leerPeriodo } from '@/lib/shared/periodo'
import { leerPagina } from '@/lib/miembros/listado'
import { PageHeader } from '@/components/ui/layout'
import { VentasMembresias } from '../_components/ventas-membresias'

export const metadata = { title: 'Mis ventas · ORUM' }

/*
  MIS VENTAS  ·  el empleado (04/12/2026)
  ---------------------------------------------------------------------------
  «Únicamente van a poder ver cuántas y cuáles membresías han vendido». Las
  MISMAS piezas que el administrador ve de cada empleado en Usuarios
  (periodo, cifras, tabla), con dos diferencias: son SUS ventas —el empleado
  sale de la sesión, nunca de la URL— y la tabla no dice a quién: solo el
  número de la membresía, sin nombre ni enlace a la ficha.

  Solo el empleado: el administrador ve las de todos en Usuarios.
*/
export default async function MisVentasPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string; desde?: string; hasta?: string; p?: string }>
}) {
  const perfil = await requireRol('empleado')
  const consulta = await searchParams

  const { data: empleado } = await createAdminClient()
    .from('empleados')
    .select('id')
    .eq('perfil_id', perfil.userId)
    .is('deleted_at', null)
    .maybeSingle()

  const rango = leerPeriodo(consulta, hoyISO())
  // Sin fila de empleado no hay ventas a su nombre (`vendido_por` la apunta).
  const ventas = empleado ? await cargarVentasMembresias(empleado.id, rango) : []

  return (
    <>
      <PageHeader title="Mis ventas" description="Las membresías que has vendido y renovado." />
      <VentasMembresias
        base="/OrumAdminLogin/mis-ventas"
        titulo="vendidas por ti"
        sinVentasTexto="Todavía no has vendido membresías. Cuando registres o renueves una, aparecerá aquí."
        rango={rango}
        ventas={ventas}
        pagina={leerPagina(consulta.p)}
        conSocio={false}
      />
    </>
  )
}
