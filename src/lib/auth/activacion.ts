export type RolActivacion = 'miembro' | 'comercio' | 'staff'
export type ModoActivacion = 'invitar' | 'recuperar'

/** Base del sitio para los enlaces de correo. En producción es obligatoria. */
export function urlBaseSitio(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL
  if (url) return url
  if (process.env.NODE_ENV === 'production') {
    console.error(
      'NEXT_PUBLIC_SITE_URL no está definida: los enlaces de los correos apuntarán a localhost.',
    )
  }
  return 'http://localhost:3000'
}

/**
 * Enlace que se envía por correo. Apunta directo a nuestra página con el
 * token en la URL — nunca al endpoint /verify de Supabase, que consume el
 * token con solo un GET. Un escaneo automático de enlaces (el propio Gmail,
 * un antivirus corporativo) que visita el enlace sin que la persona lo haya
 * tocado lo dejaría vencido antes de que alguien lo abriera de verdad. El
 * token solo se canjea al enviar el formulario (ver activar-form.tsx), así
 * un GET pasivo no gasta nada.
 */
export function construirEnlaceActivacion(
  urlBase: string,
  rol: RolActivacion,
  tokenHash: string,
  tipo: string,
  modo: ModoActivacion = 'invitar',
): string {
  const base = urlBase.replace(/\/+$/, '')
  const sufijo = modo === 'recuperar' ? '&modo=recuperar' : ''
  const params = new URLSearchParams({ token_hash: tokenHash, type: tipo })
  return `${base}/activar-cuenta?rol=${rol}${sufijo}&${params.toString()}`
}

export function textosActivacion(modo: string | undefined) {
  if (modo === 'recuperar') {
    return {
      subtitulo: 'Restablece tu contraseña',
      etiquetaPassword: 'Elige tu nueva contraseña',
      boton: 'Guardar contraseña',
    }
  }
  return {
    subtitulo: 'Activa tu cuenta',
    etiquetaPassword: 'Elige tu contraseña',
    boton: 'Activar cuenta',
  }
}

export const MENSAJE_ENLACE_INVALIDO = 'Este enlace no es válido o ya venció.'

/*
  CUÁNTO VALE UN ENLACE DE ACTIVACIÓN O RECUPERACIÓN  ·  04/12/2026
  ---------------------------------------------------------------------------
  No lo decide el código: es «Email OTP Expiration» en Supabase
  (Authentication → Sign In / Providers → Email). Valía 3600 s (1 hora) y
  los socios abrían el correo horas después: «el enlace ya expiró». Se subió
  a 86400 s (24 horas, el máximo de Supabase). Este número solo se ENSEÑA
  (en el correo); si cambia allí, cámbialo aquí.

  Y cada enlace nuevo de una cuenta ANULA el anterior del mismo tipo
  (Supabase guarda un solo token de recuperación por cuenta): dos reenvíos
  seguidos dejaban sin valor el primer correo. Por eso `reenvioReciente`.
*/
export const HORAS_VIGENCIA_ENLACE = 24

/** Con esta frase acaba todo correo con enlace de un solo uso. */
export const AVISO_VIGENCIA_ENLACE = `El enlace vence en ${HORAS_VIGENCIA_ENLACE} horas. Si te llega más de un correo de ORUM, usa el más reciente: los anteriores dejan de servir.`

export const MENSAJE_ENLACE_VENCIDO =
  'Este enlace ya venció o ya se usó. Si te llegó más de un correo, prueba con el más reciente.'

/**
 * El enlace ya se canjeó (Supabase responde `otp_expired`). Casi siempre es
 * porque la persona ya activó la cuenta con él: se le manda a iniciar sesión,
 * no a pedir otro, para que no crea que perdió su contraseña.
 */
export const MENSAJE_ENLACE_YA_USADO =
  'Este enlace ya se usó. Si ya elegiste tu contraseña, inicia sesión. Si no la elegiste, pide un enlace nuevo.'

/**
 * El enlace canjeó bien (la cuenta ya quedó confirmada) pero la sesión se
 * perdió antes de guardar la contraseña. El enlace ya no sirve otra vez, así
 * que el camino es pedir uno nuevo: reintentar daría «ya se usó».
 */
export const MENSAJE_SESION_PERDIDA =
  'Tu cuenta quedó confirmada, pero no pudimos guardar la contraseña porque se cerró la sesión. Pide un enlace nuevo para elegirla.'

/** Cuánto se espera antes de generar OTRO enlace para la misma cuenta. */
export const ESPERA_ENTRE_REENVIOS_MS = 2 * 60 * 1000

/**
 * ¿Se generó un enlace para esta cuenta hace un momento? Entonces reenviar
 * anularía el que acaba de llegar (un doble clic, o dos personas a la vez).
 * `recovery_sent_at` lo pone Supabase cada vez que se genera uno.
 */
export function reenvioReciente(
  recoverySentAt: string | null | undefined,
  ahora: number,
  esperaMs: number = ESPERA_ENTRE_REENVIOS_MS,
): boolean {
  if (!recoverySentAt) return false
  const enviado = Date.parse(recoverySentAt)
  if (!Number.isFinite(enviado)) return false
  return ahora - enviado >= 0 && ahora - enviado < esperaMs
}

/**
 * ¿La cuenta sigue sin activarse? Una invitación crea el usuario SIN correo
 * confirmado; se confirma al canjear el enlace. Es la señal que decide si se
 * ofrece «Reenviar correo de activación».
 */
export function cuentaPendienteDeActivar(
  usuario: { email_confirmed_at?: string | null } | null | undefined,
): boolean {
  return Boolean(usuario) && !usuario?.email_confirmed_at
}

/**
 * ¿Se le ofrece «Reenviar correo de activación»? A la cuenta sin confirmar, y
 * TAMBIÉN a la confirmada SIN contraseña (04/12/2026): activar es canjear el
 * enlace —eso confirma el correo— y después guardar la contraseña; quien se
 * va entre los dos queda confirmado, sin contraseña y con el enlace gastado.
 * `sinContrasena` sale de `leerCuentasSinContrasena` (falso si la base aún no
 * tiene la función: entonces se comporta como antes).
 */
export function necesitaActivacion(
  usuario: { email_confirmed_at?: string | null } | null | undefined,
  sinContrasena: boolean,
): boolean {
  if (!usuario) return false
  return cuentaPendienteDeActivar(usuario) || sinContrasena
}

/**
 * Cuando un administrador CAMBIA el correo de una cuenta a mano, ¿se da el
 * correo nuevo por verificado?
 *
 * Solo si la cuenta ya inició sesión alguna vez. Una cuenta que nunca entró
 * está pendiente de activar, y el correo que acaba de escribir el administrador
 * —quizá con un error— nadie lo ha comprobado: marcarlo como confirmado lo
 * esconde (la cuenta deja de verse «pendiente»), no manda ninguna invitación a
 * la dirección buena y no se puede detectar después.
 */
export function confirmarCorreoAlCambiar(
  usuario: { last_sign_in_at?: string | null } | null | undefined,
): boolean {
  return Boolean(usuario?.last_sign_in_at)
}

/** El `rol` que lleva el enlace de activación según el rol de la cuenta (`roles.codigo`). */
export function rolActivacionDe(rolCodigo: string): RolActivacion | null {
  if (rolCodigo === 'miembro') return 'miembro'
  if (rolCodigo === 'comercio') return 'comercio'
  if (rolCodigo === 'empleado' || rolCodigo === 'super_admin') return 'staff'
  return null
}

/**
 * Quién puede reenviar la activación de quién: SOLO el administrador
 * (04/12/2026). El botón vive en la ficha del miembro, del comercio y del
 * usuario, y desde ese día el empleado no abre ninguna: los datos de los
 * miembros son del administrador.
 */
export function puedeReenviarActivacion(rolActor: string, rolCuenta: string): boolean {
  if (rolActor === 'super_admin') return rolActivacionDe(rolCuenta) !== null
  return false
}
