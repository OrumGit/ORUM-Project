/*
  QUE UNA RENOVACIÓN QUE LLEGA TARDE NO CIERRE LA SESIÓN  ·  10/12/2026
  ---------------------------------------------------------------------------
  Reporte del propietario: «en las aplicaciones, aunque haya iniciado, si me
  salgo o pasa un tiempo se cierra la sesión».

  Al volver a abrir la app con el token vencido, llegan VARIAS peticiones a
  la vez (la página y las precargas de sus enlaces) y cada una pasa por el
  `proxy`, que renueva la sesión con la MISMA llave de renovación. Supabase
  la gira: la primera gana y devuelve llaves nuevas; una que llega fuera del
  margen de reutilización recibe «llave ya usada», y `@supabase/ssr` responde
  BORRANDO las cookies de la sesión. Si esa respuesta llega al teléfono
  después de la buena, el teléfono borra la sesión que se acababa de renovar.

  La regla: una respuesta del `proxy` que SOLO borra la sesión no se manda
  la primera vez. Se deja una marca con la hora, y solo si la sesión sigue
  fallando pasado `MARGEN_MS` (ya no es una carrera: la sesión murió de
  verdad, la revocaron o venció) se borra. El cierre de sesión que pide el
  socio no pasa por aquí: lo hace una acción del servidor.

  Y LA PRIMERA VEZ SE VUELVE A PEDIR LA PÁGINA (14/12/2026): retener la
  sesión no bastaba. La petición seguía sin sesión por dentro y el portal
  enseñaba la pantalla de entrar, que para el socio es lo mismo que haberla
  perdido. Ahora esa primera vez se redirige a la MISMA dirección, y el
  teléfono vuelve con las llaves que la otra petición acaba de guardar. Una
  sola vez: con la marca puesta ya no se redirige.
*/

export const COOKIE_SESION_FALLIDA = 'orum_sesion_fallida'

/** Una carrera de renovaciones dura segundos; pasado esto, la sesión murió. */
export const MARGEN_MS = 15_000

/** Cuánto vive la marca: después, el siguiente fallo vuelve a empezar. */
export const VIDA_MARCA_S = 10 * 60

export type CookieAEscribir = { name: string; value: string }

/** ¿Es una cookie de la sesión de Supabase (`sb-<ref>-auth-token`, troceada o no)? */
export function esCookieDeSesion(nombre: string): boolean {
  return /^sb-.+-auth-token(\.\d+)?$/.test(nombre)
}

/** ¿Lo que quiere escribir Supabase es SOLO borrar la sesión? */
export function soloBorraLaSesion(cookies: readonly CookieAEscribir[]): boolean {
  const deSesion = cookies.filter((c) => esCookieDeSesion(c.name))
  return deSesion.length > 0 && deSesion.every((c) => !c.value)
}

export type DecisionBorrado =
  | { tipo: 'escribir' } // no es un borrado de sesión: se escribe tal cual
  | { tipo: 'retener'; marca: string; primera: boolean } // se guarda la sesión y se deja la marca
  | { tipo: 'borrar' } // la sesión murió de verdad: se borra (y la marca)

/**
 * Decide qué hacer con lo que Supabase quiere escribir en el `proxy`.
 * `marca` es el valor de la cookie `COOKIE_SESION_FALLIDA` (la hora del
 * primer fallo, en ms), si la había.
 */
export function decidirBorrado(entrada: {
  cookies: readonly CookieAEscribir[]
  teniaSesion: boolean
  marca: string | undefined
  ahora: number
}): DecisionBorrado {
  if (!entrada.teniaSesion || !soloBorraLaSesion(entrada.cookies)) return { tipo: 'escribir' }
  const desde = Number(entrada.marca)
  const hayMarca = Number.isFinite(desde) && desde > 0 && desde <= entrada.ahora
  if (hayMarca && entrada.ahora - desde >= MARGEN_MS) return { tipo: 'borrar' }
  return { tipo: 'retener', marca: hayMarca ? String(desde) : String(entrada.ahora), primera: !hayMarca }
}
