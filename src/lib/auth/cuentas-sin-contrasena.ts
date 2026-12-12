import 'server-only'
import type { createAdminClient } from '@/lib/supabase/admin'

type Admin = ReturnType<typeof createAdminClient>

/**
 * De estas cuentas, las que están SIN contraseña (función
 * `cuentas_sin_contrasena`, migración 20261205120000, solo `service_role`).
 *
 * Tolerante: si la función no existe todavía o la base falla, devuelve un
 * conjunto vacío y el panel se comporta como antes. Nunca lanza.
 */
export async function leerCuentasSinContrasena(
  admin: Admin,
  ids: ReadonlyArray<string | null | undefined>,
): Promise<Set<string>> {
  const validos = [...new Set(ids.filter((id): id is string => Boolean(id)))]
  if (validos.length === 0) return new Set()
  const { data, error } = await admin.rpc('cuentas_sin_contrasena', { ids: validos })
  if (error || !Array.isArray(data)) {
    if (error) console.error('[cuentas-sin-contrasena]', error.message)
    return new Set()
  }
  return new Set(data.filter((v): v is string => typeof v === 'string'))
}
