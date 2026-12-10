'use server'

import { cambiarContrasenaConSesion, type PasswordState } from '@/lib/auth/cambiar-contrasena'

export type { PasswordState }

/** «Mi contraseña» del panel. La lógica, compartida con el socio, en `lib/auth/cambiar-contrasena.ts`. */
export async function cambiarPassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  return cambiarContrasenaConSesion(formData)
}
