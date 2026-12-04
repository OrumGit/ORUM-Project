import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'

/** Los planes que se pueden vender, como los pide «Renovar membresía». */
export async function planesParaRenovar(): Promise<{ id: number; nombre: string; precio: number }[]> {
  const { data } = await createAdminClient()
    .from('planes_membresia')
    .select('id, nombre, precio')
    .eq('activo', true)
    .is('deleted_at', null)
    .order('nombre')
  return data ?? []
}
