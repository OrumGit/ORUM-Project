/*
  LA COOKIE QUE RECUERDA LA SUSCRIPCIÓN DE ESTE TELÉFONO  ·  09/12/2026
  ---------------------------------------------------------------------------
  Al activar los avisos se guarda la `clave` de la suscripción del teléfono
  (un uuid, no el correo ni el socio). Así «Cerrar sesión» borra la
  suscripción de ESE teléfono, aunque cierre sin JavaScript: un teléfono
  prestado no sigue recibiendo los avisos de otro.
*/

export const COOKIE_AVISOS = 'orum_aviso'

export const OPCIONES_COOKIE_AVISOS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  // 400 días, el máximo que admiten los navegadores.
  maxAge: 400 * 24 * 60 * 60,
}

export type PlataformaAvisos = 'ios' | 'android' | 'otro'

export function leerPlataforma(valor: unknown): PlataformaAvisos {
  return valor === 'ios' || valor === 'android' ? valor : 'otro'
}
