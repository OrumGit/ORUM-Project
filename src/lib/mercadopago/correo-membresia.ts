// Correo de membresía activa tras un cobro aprobado (alta o renovación).
//
// Se manda UNA vez por membresía: primero se reserva el envío con un UPDATE
// condicionado a que la columna esté vacía. Si otro aviso (webhook o conciliación)
// llegó antes, la reserva no devuelve fila y no se manda nada. Si el envío falla,
// la reserva se libera para que un reintento lo mande.
//
// Nunca lanza: un fallo del correo no debe deshacer ni repetir el cobro, que ya
// está aplicado. Queda en el log.
//
// Solo servidor: escribe con la `service_role` a través de `admin`.

import 'server-only'

import type { createAdminClient } from '@/lib/supabase/admin'
import { enviarCorreoConResultado } from '@/lib/correo/correo'
import { construirCorreoMembresiaActiva } from '@/lib/correo/membresia-activa'
import { urlBaseSitio } from '@/lib/correo/plantilla'

type Admin = ReturnType<typeof createAdminClient>

export type ResultadoCorreoMembresia = 'enviado' | 'ya_enviado' | 'sin_destinatario' | 'fallido'

type MembresiaParaCorreo = {
  tipo: 'nueva' | 'renovada'
  fecha_inicio: string
  fecha_fin: string
  miembros: { nombres: string; numero_membresia: string; perfil_id: string | null } | null
  planes_membresia: { nombre: string } | null
}

export async function enviarCorreoMembresiaActiva(
  admin: Admin,
  membresiaId: number,
): Promise<ResultadoCorreoMembresia> {
  const ahora = new Date().toISOString()
  const { data: reserva, error: errReserva } = await admin
    .from('membresias')
    .update({ correo_membresia_enviado_at: ahora })
    .eq('id', membresiaId)
    .is('correo_membresia_enviado_at', null)
    .select('id')
  if (errReserva) {
    console.error('[correo-membresia] no se pudo reservar el envío', membresiaId, errReserva.message)
    return 'fallido'
  }
  if (!reserva || reserva.length === 0) return 'ya_enviado'

  const liberar = async () => {
    const { error } = await admin
      .from('membresias')
      .update({ correo_membresia_enviado_at: null })
      .eq('id', membresiaId)
    if (error) console.error('[correo-membresia] no se pudo liberar la reserva', membresiaId, error.message)
  }

  try {
    const { data: fila, error } = await admin
      .from('membresias')
      .select(
        'tipo, fecha_inicio, fecha_fin, miembros(nombres, numero_membresia, perfil_id), planes_membresia(nombre)',
      )
      .eq('id', membresiaId)
      .single()
    const membresia = fila as unknown as MembresiaParaCorreo | null
    if (error || !membresia?.miembros) throw new Error(error?.message ?? 'membresia_sin_socio')

    const perfilId = membresia.miembros.perfil_id
    const { data: usuario } = perfilId ? await admin.auth.admin.getUserById(perfilId) : { data: null }
    const correo = usuario?.user?.email
    if (!correo) {
      await liberar()
      return 'sin_destinatario'
    }

    const cuerpo = construirCorreoMembresiaActiva({
      nombre: membresia.miembros.nombres,
      numeroMembresia: membresia.miembros.numero_membresia,
      plan: membresia.planes_membresia?.nombre ?? 'ORUM',
      fechaInicio: membresia.fecha_inicio,
      fechaFin: membresia.fecha_fin,
      esRenovacion: membresia.tipo === 'renovada',
      urlPortal: `${urlBaseSitio()}/miembros/perfil`,
    })

    const salio = await enviarCorreoConResultado({
      para: correo,
      nombre: membresia.miembros.nombres,
      asunto: cuerpo.asunto,
      html: cuerpo.html,
      texto: cuerpo.texto,
    })
    if (!salio) {
      await liberar()
      return 'fallido'
    }
    return 'enviado'
  } catch (err) {
    console.error('[correo-membresia] fallo al preparar o enviar el correo', membresiaId, err)
    await liberar()
    return 'fallido'
  }
}
