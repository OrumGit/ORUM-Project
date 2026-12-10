'use server'

import { cambiarContrasenaConSesion, type PasswordState } from '@/lib/auth/cambiar-contrasena'
import { requireRolMiembro } from '@/lib/miembros/requerir-miembro'

/**
 * Configuración → «Cambiar contraseña» del socio (10/12/2026). La misma
 * lógica que el panel: pide la actual, gasta el cupo del acceso y rechaza
 * las inseguras (`lib/auth/cambiar-contrasena.ts`).
 */
export async function cambiarMiContrasena(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  await requireRolMiembro()
  return cambiarContrasenaConSesion(formData)
}
