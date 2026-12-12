'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { getPerfilActual } from '@/lib/auth/auth'
import {
  construirEnlaceActivacion,
  HORAS_VIGENCIA_ENLACE,
  necesitaActivacion,
  puedeReenviarActivacion,
  reenvioReciente,
  rolActivacionDe,
  urlBaseSitio,
} from '@/lib/auth/activacion'
import { leerCuentasSinContrasena } from '@/lib/auth/cuentas-sin-contrasena'
import { enviarCorreoInvitacionConResultado } from '@/lib/correo/correo'
import { registrarActividad } from '@/lib/bitacora/bitacora'
import { mensajeDeError } from '@/lib/shared/errores'

export type ReenvioResultado =
  | { ok: true; correo: string; horas: number }
  /** `reciente`: no es un fallo; ya se le mandó uno hace un momento. */
  | { ok: false; error: string; reciente?: boolean }

/*
  Cada fallo se anota en el registro del servidor (Vercel → Logs) con su
  causa, sin el correo: antes no quedaba rastro y no se podía saber por qué
  «no se pudo reenviar».
*/
function fallo(causa: string, error: string, detalle?: unknown): ReenvioResultado {
  console.error(`[reenviar-activacion] ${causa}`, detalle ?? '')
  return { ok: false, error }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type Admin = ReturnType<typeof createAdminClient>
type Destinatario = { nombre: string; entidad: 'miembro' | 'comercio' | 'empleado'; entidadId: number }

/** A quién se escribe y bajo qué entidad queda anotado, según el rol de la cuenta. */
async function buscarDestinatario(
  admin: Admin,
  perfilId: string,
  rolCodigo: string,
): Promise<Destinatario | null> {
  if (rolCodigo === 'miembro') {
    const { data } = await admin
      .from('miembros')
      .select('id, nombres, apellidos')
      .eq('perfil_id', perfilId)
      .is('deleted_at', null)
      .maybeSingle()
    return data
      ? { nombre: `${data.nombres} ${data.apellidos}`.trim(), entidad: 'miembro', entidadId: data.id }
      : null
  }
  if (rolCodigo === 'comercio') {
    const { data } = await admin
      .from('comercios')
      .select('id, nombre')
      .eq('perfil_id', perfilId)
      .is('deleted_at', null)
      .maybeSingle()
    return data ? { nombre: data.nombre, entidad: 'comercio', entidadId: data.id } : null
  }
  const { data } = await admin
    .from('empleados')
    .select('id, nombres, apellidos')
    .eq('perfil_id', perfilId)
    .is('deleted_at', null)
    .maybeSingle()
  return data
    ? { nombre: `${data.nombres} ${data.apellidos}`.trim(), entidad: 'empleado', entidadId: data.id }
    : null
}

/**
 * Reenvía el correo de activación a una cuenta que aún no la ha activado
 * (miembro, comercio o personal del panel): sin confirmar, o confirmada SIN
 * contraseña (canjeó el enlace y se fue antes de guardarla; `necesitaActivacion`). Genera un enlace NUEVO y manda el
 * mismo correo de bienvenida.
 *
 * ⚠️ El enlace nuevo ANULA el reenvío anterior (Supabase guarda UN token de
 * recuperación por cuenta; la invitación original es otro token y sigue
 * valiendo hasta vencer). Hasta el 04/12/2026 este comentario decía lo
 * contrario, y dos reenvíos seguidos dejaban al socio con un primer correo
 * que decía «el enlace ya expiró». Por eso no se genera otro si el último
 * salió hace menos de `ESPERA_ENTRE_REENVIOS_MS` (`reenvioReciente`).
 *
 * Una invitación no se repite: el enlace es de recuperación; la página de
 * activación lo canjea igual y, como la cuenta aún no tiene contraseña, el
 * texto sigue siendo «Activa tu cuenta». Canjearlo confirma el correo.
 *
 * Dice la verdad sobre el envío: `enviarCorreoInvitacion` se traga los
 * fallos, y aquí quien pulsa necesita saber si el correo salió.
 */
export async function reenviarActivacion(perfilId: string): Promise<ReenvioResultado> {
  const actor = await getPerfilActual()
  if (!actor || !actor.activo) {
    return fallo('sin sesión o cuenta inactiva', 'No tienes permiso para realizar esta acción.')
  }
  if (typeof perfilId !== 'string' || !UUID.test(perfilId)) {
    return fallo('identificador inválido', 'Falta el identificador de la cuenta.')
  }

  const admin = createAdminClient()

  const { data: perfil } = await admin
    .from('perfiles')
    .select('activo, rol_id')
    .eq('id', perfilId)
    .maybeSingle()
  if (!perfil) return fallo(`perfil ${perfilId} no encontrado`, 'No se encontró la cuenta.')

  const { data: rol } = await admin.from('roles').select('codigo').eq('id', perfil.rol_id).maybeSingle()
  const rolCodigo = rol?.codigo ?? ''
  const rolEnlace = rolActivacionDe(rolCodigo)

  // Mismo mensaje si no hay permiso y si el rol no existe: no se enseña qué hay.
  if (!rolEnlace || !puedeReenviarActivacion(actor.rolCodigo, rolCodigo)) {
    return fallo(
      `sin permiso (actor ${actor.rolCodigo}, cuenta ${rolCodigo || 'sin rol'})`,
      'No tienes permiso para realizar esta acción.',
    )
  }
  if (!perfil.activo) {
    return fallo(
      `perfil ${perfilId} desactivado`,
      'El acceso de esta cuenta está desactivado. Actívalo antes de reenviar el correo.',
    )
  }

  const { data: authUser, error: errUsuario } = await admin.auth.admin.getUserById(perfilId)
  const usuario = authUser?.user
  if (!usuario?.email) {
    return fallo(`cuenta ${perfilId} sin correo en Auth`, 'La cuenta no tiene un correo registrado.', errUsuario)
  }
  const sinContrasena = (await leerCuentasSinContrasena(admin, [perfilId])).has(perfilId)
  if (!necesitaActivacion(usuario, sinContrasena)) {
    return fallo(`cuenta ${perfilId} ya activada`, 'Esta cuenta ya está activada.')
  }
  if (reenvioReciente(usuario.recovery_sent_at, Date.now())) {
    // No es un fallo: un segundo enlace anularía el que acaba de llegar.
    return {
      ok: false,
      reciente: true,
      error: `Ya le enviamos un enlace a ${usuario.email} hace un momento. Pídele que revise ese correo (también en spam); si en unos minutos no le llega, vuelve a intentarlo.`,
    }
  }

  const destinatario = await buscarDestinatario(admin, perfilId, rolCodigo)
  if (!destinatario) {
    return fallo(`cuenta ${perfilId} (${rolCodigo}) sin ficha`, 'No se encontraron los datos de la cuenta.')
  }

  const { data: enlace, error: errEnlace } = await admin.auth.admin.generateLink({
    type: 'recovery',
    email: usuario.email,
    options: { redirectTo: urlBaseSitio() },
  })
  if (errEnlace || !enlace?.properties) {
    return fallo(
      `no se generó el enlace de ${perfilId}`,
      mensajeDeError('No se pudo generar el enlace de activación', errEnlace),
      errEnlace,
    )
  }

  const salio = await enviarCorreoInvitacionConResultado({
    nombre: destinatario.nombre,
    correo: usuario.email,
    urlInvitacion: construirEnlaceActivacion(
      urlBaseSitio(),
      rolEnlace,
      enlace.properties.hashed_token,
      enlace.properties.verification_type,
    ),
  })
  if (!salio) {
    // El motivo exacto (SMTP) ya lo anotó `enviarCorreoConResultado`.
    return fallo(
      `el correo de ${perfilId} no salió`,
      'Se generó el enlace, pero el correo no salió. Inténtalo de nuevo en unos minutos.',
    )
  }

  await registrarActividad(admin, {
    actorId: actor.userId,
    accion: 'reenvio_activacion',
    entidad: destinatario.entidad,
    entidadId: destinatario.entidadId,
    datosNuevos: { correo: usuario.email },
  })

  return { ok: true, correo: usuario.email, horas: HORAS_VIGENCIA_ENLACE }
}
