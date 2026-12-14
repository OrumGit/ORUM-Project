/*
  CERRAR SESIÓN CIERRA SOLO ESTE EQUIPO  ·  14/12/2026
  ---------------------------------------------------------------------------
  Sin decir nada, `signOut()` de Supabase es GLOBAL: cierra la cuenta en todos
  los equipos. Cerrar sesión en el ordenador sacaba al socio de la app del
  teléfono (y una caja sacaba a las demás cajas del mismo comercio) en cuanto
  le tocaba renovar el token, hasta una hora después: parecía que la sesión se
  cerraba sola. Un `signOut` nuevo lleva siempre este alcance.
*/
export const SOLO_ESTE_EQUIPO = { scope: 'local' } as const
