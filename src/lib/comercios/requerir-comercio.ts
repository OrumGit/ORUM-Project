import { redirect } from 'next/navigation'
import { leerPerfilActual, type PerfilActual } from '@/lib/auth/auth'

/**
 * Exige sesión activa con rol `comercio`. La usan el layout de `/comercios` y
 * las server actions del portal (defensa en profundidad, mismo patrón que
 * `requireRolMiembro`).
 */
export async function requireRolComercio(): Promise<PerfilActual> {
  const lectura = await leerPerfilActual()
  // No se pudo COMPROBAR la sesión: error con «Reintentar», no la entrada
  // (10/12/2026, como `requireRolMiembro`).
  if (lectura.tipo === 'fallo') throw new Error('No pudimos comprobar tu sesión. Inténtalo de nuevo.')
  const perfil = lectura.tipo === 'perfil' ? lectura.perfil : null

  if (!perfil || !perfil.activo) {
    redirect('/comercios/login')
  }
  if (perfil.rolCodigo !== 'comercio') {
    redirect('/comercios/login?error=sin_permiso')
  }

  return perfil
}
