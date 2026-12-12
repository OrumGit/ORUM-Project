import { createAdminClient } from '@/lib/supabase/admin'
import {
  construirCorreoInvitacion,
  construirCorreoRecuperacion,
  enviarCorreoConResultado,
} from '@/lib/correo/correo'
import { construirEnlaceActivacion, necesitaActivacion, urlBaseSitio } from './activacion'
import { leerCuentasSinContrasena } from './cuentas-sin-contrasena'

/**
 * Genera el enlace de recuperación y lo envía por correo. Nunca lanza y no
 * distingue resultados HACIA FUERA: si el correo no existe, o su perfil no es
 * del rol esperado o está inactivo, no envía nada. El llamador responde
 * siempre lo mismo (anti-enumeración).
 *
 * Pero HACIA DENTRO cada salida sin envío deja su causa en el registro del
 * servidor (Vercel → Logs), sin el correo. Antes eran returns mudos: no había
 * forma de saber si un miembro no recibió nada porque no existía, porque su
 * perfil estaba inactivo o porque el SMTP falló.
 *
 * El rol se comprueba aquí para que el formulario de un portal no pueda
 * disparar la recuperación de una cuenta de otro (p. ej. staff desde el
 * portal de comercios).
 */
export async function enviarRecuperacion(
  correo: string,
  rol: 'miembro' | 'comercio',
  perfilId?: string,
): Promise<void> {
  try {
    const admin = createAdminClient()

    // Comprueba que el perfil sea del rol esperado y esté activo.
    async function perfilValido(id: string): Promise<boolean> {
      const { data: rolFila } = await admin.from('roles').select('id').eq('codigo', rol).single()
      if (!rolFila) return false
      const { data: perfil } = await admin
        .from('perfiles')
        .select('activo')
        .eq('id', id)
        .eq('rol_id', rolFila.id)
        .maybeSingle()
      return !!perfil?.activo
    }

    // Con perfilId (miembros) se valida ANTES de generar el enlace: no se crea
    // un token de recuperación para una cuenta que no debe recibirlo.
    if (perfilId && !(await perfilValido(perfilId))) {
      console.info(`[recuperacion] ${rol}: perfil inexistente, inactivo o de otro rol; no se envía`)
      return
    }

    const { data, error } = await admin.auth.admin.generateLink({
      type: 'recovery',
      email: correo,
      options: { redirectTo: urlBaseSitio() },
    })
    if (error || !data?.user) {
      // Lo habitual es un correo que no tiene cuenta: no se dice hacia fuera,
      // pero aquí queda la causa.
      console.error(`[recuperacion] ${rol}: no se generó el enlace:`, error?.message ?? 'sin usuario')
      return
    }

    // Sin perfilId (comercios) no existe en el esquema público una búsqueda
    // correo -> perfil: el id solo se conoce al generar el enlace, así que la
    // validación tiene que ir después.
    if (!perfilId && !(await perfilValido(data.user.id))) {
      console.info(`[recuperacion] ${rol}: la cuenta no es de este portal o está inactiva; no se envía`)
      return
    }

    const nombre = await nombreDeLaCuenta(admin, data.user.id, correo)

    // Cuenta que nunca activó (sin confirmar, o confirmada sin contraseña): es
    // una PRIMERA activación aunque llegue por el enlace de recuperación. Se
    // manda el texto de bienvenida y la pantalla dice «Activa tu cuenta», no
    // «Restablece tu contraseña», que confunde a quien nunca tuvo una.
    const sinContrasena = (await leerCuentasSinContrasena(admin, [data.user.id])).has(data.user.id)
    const primeraActivacion = necesitaActivacion(data.user, sinContrasena)
    const urlEnlace = construirEnlaceActivacion(
      urlBaseSitio(),
      rol,
      data.properties.hashed_token,
      data.properties.verification_type,
      primeraActivacion ? 'invitar' : 'recuperar',
    )
    const { asunto, html, texto } = primeraActivacion
      ? construirCorreoInvitacion({ nombre, correo, urlInvitacion: urlEnlace })
      : construirCorreoRecuperacion({ urlRecuperacion: urlEnlace })
    const salio = await enviarCorreoConResultado({ para: correo, nombre, asunto, html, texto })
    if (!salio) {
      // El motivo SMTP exacto ya lo anotó `enviarCorreoConResultado`.
      console.error(`[recuperacion] ${rol}: el enlace se generó pero el correo no salió`)
    }
  } catch (err) {
    console.error('No se pudo procesar la recuperación de contraseña:', err)
  }
}

/** Nombre para saludar: el del miembro o del comercio; si no hay ficha, el correo. */
async function nombreDeLaCuenta(
  admin: ReturnType<typeof createAdminClient>,
  perfilId: string,
  correo: string,
): Promise<string> {
  const { data: miembro } = await admin
    .from('miembros')
    .select('nombres, apellidos')
    .eq('perfil_id', perfilId)
    .is('deleted_at', null)
    .maybeSingle()
  if (miembro) return `${miembro.nombres} ${miembro.apellidos}`.trim()
  const { data: comercio } = await admin
    .from('comercios')
    .select('nombre')
    .eq('perfil_id', perfilId)
    .is('deleted_at', null)
    .maybeSingle()
  return comercio?.nombre || correo
}
