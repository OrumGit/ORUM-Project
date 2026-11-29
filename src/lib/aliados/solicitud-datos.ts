import 'server-only'

import { createAdminClient } from '@/lib/supabase/admin'
import type { SolicitudAliado } from './solicitud-aliado'

/*
  Copia temporal de la solicitud en la tabla `solicitudes_aliado`
  (migración 20261128120000). Envoltura fina: no lanza nunca. Si la tabla no
  existe todavía o la base falla, la solicitud sigue llegando por correo, que es
  el canal que de verdad avisa al equipo; la tabla es una red de seguridad, no
  el canal principal.
*/

/**
 * Guarda la solicitud y devuelve su `id`, o `null` si no se pudo guardar.
 * Se llama ANTES de enviar el correo, para que un fallo del correo no deje la
 * solicitud sin rastro.
 */
export async function guardarSolicitudAliado(datos: SolicitudAliado): Promise<number | null> {
  try {
    const { data, error } = await createAdminClient()
      .from('solicitudes_aliado')
      .insert({
        nombre_comercio: datos.nombreComercio,
        nombre_contacto: datos.nombreContacto,
        cargo: datos.cargo || null,
        telefono: datos.telefono,
        correo: datos.correo,
        ciudad: datos.ciudad,
        direccion: datos.direccion || null,
        categoria: datos.categoria,
        descripcion: datos.descripcion,
        enlace: datos.enlace || null,
      })
      .select('id')
      .single()
    if (error || !data) throw error ?? new Error('respuesta vacía')
    return Number(data.id)
  } catch (err) {
    console.error('[aliados] no se pudo guardar la copia de la solicitud', err)
    return null
  }
}

/** Anota la hora en que salió el correo. Nunca lanza. */
export async function marcarSolicitudEnviada(id: number): Promise<void> {
  try {
    const { error } = await createAdminClient()
      .from('solicitudes_aliado')
      .update({ correo_enviado_at: new Date().toISOString() })
      .eq('id', id)
    if (error) throw error
  } catch (err) {
    console.error('[aliados] no se pudo marcar la solicitud como enviada', err)
  }
}
