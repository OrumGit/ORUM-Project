import { cache } from 'react'
import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { rutaAccesoPanel } from '@/lib/auth/ruta-panel'
import { COOKIE_EQUIPO, esMarcaValida } from '@/lib/auth/marca-equipo'
import { createClient } from '@/lib/supabase/server'
import type { RolCodigo } from '@/lib/supabase/database.types'

/**
 * Información del usuario autenticado y su perfil/rol.
 */
export type PerfilActual = {
  userId: string
  email: string | null
  rolId: number
  rolCodigo: RolCodigo
  rolNombre: string
  activo: boolean
}

/**
 * Devuelve el usuario autenticado junto con su perfil y rol, o `null` si no hay
 * sesión válida (o el perfil está inactivo / no existe).
 *
 * Se apoya en `supabase.auth.getUser()`, que valida el token contra Supabase
 * (no confía solo en la cookie). A propósito NO es `getClaims()`: este es el
 * punto donde se decide el acceso, y `getClaims()` no ve un cierre de sesión
 * ni un bloqueo hasta que el token caduca.
 *
 * Va envuelta en `cache()` de React (08/11/2026): el layout de cada portal y su
 * página piden el perfil en la misma petición, y cada pedido repetía la
 * llamada a Auth y las dos consultas (`perfiles`, `roles`). `cache()` solo
 * deduplica DENTRO de una petición, así que no reutiliza nada entre usuarios
 * ni entre peticiones: la validación sigue haciéndose en cada una.
 */
export const getPerfilActual = cache(async (): Promise<PerfilActual | null> => {
  const lectura = await leerPerfilActual()
  return lectura.tipo === 'perfil' ? lectura.perfil : null
})

/**
 * Como `getPerfilActual`, pero distingue «no hay sesión» de «no se pudo
 * comprobar» (10/12/2026: «si me salgo o pasa un tiempo se cierra la
 * sesión»). Un tropiezo de red o de Auth al volver a abrir la app se leía
 * como «sin sesión» y mandaba al socio a la pantalla de entrar, aunque su
 * sesión siguiera viva. Ahora se reintenta una vez y, si sigue fallando, quien
 * lo pide decide (el Portal de Miembros enseña su pantalla de error, con
 * «Reintentar», en vez de sacarlo).
 */
export type LecturaPerfil =
  | { tipo: 'perfil'; perfil: PerfilActual }
  | { tipo: 'sin-sesion' }
  | { tipo: 'fallo' }

export const leerPerfilActual = cache(async (): Promise<LecturaPerfil> => {
  const primera = await intentarLeerPerfil()
  if (primera.tipo !== 'fallo') return primera
  await new Promise((resolver) => setTimeout(resolver, 300))
  return intentarLeerPerfil()
})

async function intentarLeerPerfil(): Promise<LecturaPerfil> {
  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (!user) return error && esFalloPasajero(error) ? { tipo: 'fallo' } : { tipo: 'sin-sesion' }

  const { data: perfil, error: errorPerfil } = await supabase
    .from('perfiles')
    .select('rol_id, activo')
    .eq('id', user.id)
    .single()

  if (!perfil) return errorPerfil && !errorPerfil.code ? { tipo: 'fallo' } : { tipo: 'sin-sesion' }

  const { data: rol, error: errorRol } = await supabase
    .from('roles')
    .select('codigo, nombre')
    .eq('id', perfil.rol_id)
    .single()

  if (!rol) return errorRol && !errorRol.code ? { tipo: 'fallo' } : { tipo: 'sin-sesion' }

  return {
    tipo: 'perfil',
    perfil: {
      userId: user.id,
      email: user.email ?? null,
      rolId: perfil.rol_id,
      rolCodigo: rol.codigo,
      rolNombre: rol.nombre,
      activo: perfil.activo,
    },
  }
}

/**
 * Red caída, Auth saturado (5xx) o límite de peticiones (429): no es «sin
 * sesión». En las consultas a la base, un error SIN código es la red (un
 * `fetch` que no llegó); uno con código es una respuesta, y se lee como antes.
 */
function esFalloPasajero(error: { name?: string; status?: number }): boolean {
  return error.name === 'AuthRetryableFetchError' || error.status === 429 || (error.status ?? 0) >= 500
}

/**
 * Exige que haya un usuario autenticado, activo y con uno de los roles
 * permitidos. Si no se cumple, «página no encontrada» (11/11/2026): antes
 * redirigía a `/login`, y así cualquiera que escribiera la dirección del panel descubría
 * la puerta del panel, que ahora vive en una dirección secreta
 * (`lib/auth/ruta-panel.ts`). Devuelve el perfil cuando todo está en orden
 * (útil para usarlo en la misma página).
 *
 * Uso típico al inicio de un Server Component:
 *   const perfil = await requireRol('super_admin')
 */
export async function requireRol(
  ...rolesPermitidos: RolCodigo[]
): Promise<PerfilActual> {
  const lectura = await leerPerfilActual()
  // No se pudo COMPROBAR (red, Auth): error con «Reintentar», no un 404 ni
  // la entrada, que se leían como «se cerró la sesión» (10/12/2026).
  if (lectura.tipo === 'fallo') throw new Error('No pudimos comprobar tu sesión. Inténtalo de nuevo.')
  const perfil = lectura.tipo === 'perfil' ? lectura.perfil : null

  if (!perfil) {
    // La sesión parecía válida al `proxy` pero Auth ya no la reconoce (se
    // cerró en otro equipo). En un dispositivo del equipo, a la entrada.
    const marca = (await cookies()).get(COOKIE_EQUIPO)?.value
    if (await esMarcaValida(marca)) redirect(rutaAccesoPanel())
    notFound()
  }

  if (!perfil.activo) {
    notFound()
  }

  if (rolesPermitidos.length > 0 && !rolesPermitidos.includes(perfil.rolCodigo)) {
    // Autenticado pero sin permiso para esta sección: tampoco se le cuenta que existe.
    notFound()
  }

  return perfil
}
