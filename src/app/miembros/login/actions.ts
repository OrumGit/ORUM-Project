'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getPerfilActual } from '@/lib/auth/auth'
import { SOLO_ESTE_EQUIPO } from '@/lib/auth/cierre-sesion'
import { ERROR_TURNSTILE, verificarTurnstileDeFormulario } from '@/lib/auth/turnstile-request'
import { cupoDeLogin, ERROR_LIMITE_LOGIN, reiniciarLogin } from '@/lib/auth/limitador'
import { resolverCorreoPorNumeroMembresia } from '@/lib/miembros/auth-miembro'
import { createAdminClient } from '@/lib/supabase/admin'
import { COOKIE_AVISOS } from '@/lib/avisos/telefono'

export type LoginMiembroState = { error?: string }

/**
 * Inicia sesión con número de membresía + contraseña (RF-06). El número se
 * resuelve al correo real por debajo; nunca se pide el correo directamente.
 */
export async function iniciarSesionMiembro(
  _prevState: LoginMiembroState,
  formData: FormData,
): Promise<LoginMiembroState> {
  const numeroMembresia = String(formData.get('numero_membresia') ?? '').trim()
  const password = String(formData.get('password') ?? '')

  if (!numeroMembresia || !password) {
    return { error: 'Ingresa tu número de membresía y tu contraseña.' }
  }

  const captcha = await verificarTurnstileDeFormulario(formData)
  if (!captcha.valido) {
    return { error: ERROR_TURNSTILE }
  }

  // La cuenta se identifica por el número tecleado, antes de resolverlo: así el
  // tope cuenta igual exista o no, y no delata cuáles números son reales.
  if (!(await cupoDeLogin(numeroMembresia))) {
    return { error: ERROR_LIMITE_LOGIN }
  }

  const correo = await resolverCorreoPorNumeroMembresia(numeroMembresia)
  if (!correo) {
    return { error: 'Número de membresía o contraseña incorrectos.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email: correo, password })
  if (error) {
    return { error: 'Número de membresía o contraseña incorrectos.' }
  }
  await reiniciarLogin(numeroMembresia)

  const perfil = await getPerfilActual()
  if (!perfil || !perfil.activo) {
    await supabase.auth.signOut(SOLO_ESTE_EQUIPO)
    return { error: 'Tu cuenta está inactiva. Contacta a soporte.' }
  }

  if (perfil.rolCodigo !== 'miembro') {
    await supabase.auth.signOut(SOLO_ESTE_EQUIPO)
    return { error: 'Este acceso es exclusivo para miembros.' }
  }

  redirect('/miembros')
}

/** Cierra la sesión actual y vuelve al login de miembros. */
export async function cerrarSesionMiembro() {
  await olvidarAvisosDeEsteTelefono()
  const supabase = await createClient()
  await supabase.auth.signOut(SOLO_ESTE_EQUIPO)
  redirect('/miembros/login')
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Al cerrar sesión, este teléfono deja de recibir los avisos de beneficios
 * del socio (un teléfono prestado no sigue avisando a otro). Lo dice la
 * cookie que dejó `activarAvisos`; sin ella, o sin la tabla, no hace nada.
 */
async function olvidarAvisosDeEsteTelefono() {
  try {
    const almacen = await cookies()
    const clave = almacen.get(COOKIE_AVISOS)?.value
    if (!clave) return
    almacen.delete(COOKIE_AVISOS)
    if (!UUID.test(clave)) return
    await createAdminClient({ tiempoMaximoMs: 5_000 }).from('avisos_suscripciones').delete().eq('clave', clave)
  } catch (e) {
    console.error('[avisos] olvidar el teléfono al salir:', (e as Error)?.message)
  }
}
