import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import {
  COOKIE_SESION_FALLIDA,
  decidirBorrado,
  esCookieDeSesion,
  VIDA_MARCA_S,
} from '@/lib/auth/sesion-proxy'

/**
 * Refresca la sesión de Supabase en cada petición y sincroniza las cookies.
 * Se invoca desde src/middleware.ts. Es necesario para que la autenticación
 * funcione correctamente en Server Components (que no pueden escribir cookies).
 */
export async function updateSession(
  request: NextRequest,
  /**
   * Si llega, la respuesta REESCRIBE a esta dirección (la puerta del panel).
   * Puede ser una función: decide DESPUÉS de saber si hay sesión (la app
   * instalada del panel, `lib/auth/marca-equipo.ts`).
   */
  reescribirA?: URL | ((conSesion: boolean) => URL | undefined),
) {
  const fija = typeof reescribirA === 'function' ? undefined : reescribirA
  // La misma respuesta, sigas o reescribas: las cookies refrescadas viajan igual.
  const responder = () =>
    fija ? NextResponse.rewrite(fija, { request }) : NextResponse.next({ request })
  let supabaseResponse = responder()
  const teniaSesion = request.cookies.getAll().some((c) => esCookieDeSesion(c.name) && Boolean(c.value))
  const marca = request.cookies.get(COOKIE_SESION_FALLIDA)?.value
  /** Lo que se escribe en la respuesta además de la sesión (la marca). */
  let marcaNueva: string | null | undefined
  /** Primer fallo al renovar: se vuelve a pedir la misma página, una vez. */
  let reintentar = false

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = responder()
          // Una renovación que llegó tarde NO borra la sesión del teléfono
          // (`lib/auth/sesion-proxy.ts`): otra petición acaba de renovarla.
          const decision = decidirBorrado({ cookies: cookiesToSet, teniaSesion, marca, ahora: Date.now() })
          if (decision.tipo === 'retener') {
            marcaNueva = decision.marca
            reintentar = decision.primera && request.method === 'GET'
            return
          }
          if (decision.tipo === 'borrar') marcaNueva = null
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // IMPORTANTE: no ejecutes código entre createServerClient y getClaims().
  // Esta llamada refresca el token si ha expirado.
  //
  // `getClaims()` y no `getUser()` (08/11/2026): el proxy solo refresca la
  // sesión, no decide quién entra. `getUser()` es una llamada de red a Auth en
  // CADA petición —también las públicas con cookie— y Auth tiene 10
  // conexiones; `getClaims()` valida la firma del token en local (el proyecto
  // firma con ES256, clave asimétrica). El acceso lo sigue decidiendo
  // `getPerfilActual` con `getUser()`, que sí consulta a Auth: una sesión
  // revocada o un usuario bloqueado no pasa por esto.
  const { data } = await supabase.auth.getClaims()

  // Otra petición acaba de renovar la sesión: el navegador vuelve con las
  // cookies nuevas en vez de ver la pantalla de entrar (`sesion-proxy.ts`).
  if (reintentar && !data?.claims) supabaseResponse = NextResponse.redirect(request.nextUrl, 307)

  // La marca del primer fallo: se pone al retener, y se quita al borrar o
  // cuando la sesión vuelve a funcionar.
  if (marcaNueva === undefined && marca && data?.claims) marcaNueva = null
  if (marcaNueva !== undefined) {
    if (marcaNueva === null) supabaseResponse.cookies.delete(COOKIE_SESION_FALLIDA)
    else
      supabaseResponse.cookies.set(COOKIE_SESION_FALLIDA, marcaNueva, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: VIDA_MARCA_S,
      })
  }

  if (typeof reescribirA === 'function' && !reintentar) {
    const destino = reescribirA(Boolean(data?.claims))
    if (destino) {
      // La misma respuesta, reescrita, con las cookies que ya llevaba.
      const reescrita = NextResponse.rewrite(destino, { request })
      supabaseResponse.cookies.getAll().forEach((cookie) => reescrita.cookies.set(cookie))
      return reescrita
    }
  }

  return supabaseResponse
}
