import { notFound } from 'next/navigation'
import { leerPaginaVentasHoy } from '@/lib/metricas/ventas-hoy'
import { ShellPreview } from './preview'

export const metadata = {
  title: 'Vista previa del shell · ORUM',
}

/**
 * Vista previa del app shell, solo en desarrollo.
 *
 * El shell real vive en `/OrumAdminLogin`, protegido por sesión de Supabase. Aquí se
 * monta con datos falsos para poder revisar navegación, indicador activo,
 * barra inferior y paleta de comandos sin credenciales.
 */
export default async function DevShellPage({
  searchParams,
}: {
  searchParams: Promise<{ pv?: string; ventas?: string }>
}) {
  if (process.env.NODE_ENV === 'production') {
    notFound()
  }
  const { pv, ventas } = await searchParams

  // `?pv=` es la página de «Ventas de hoy»; `?ventas=0`, el día sin ventas.
  return <ShellPreview paginaVentas={leerPaginaVentasHoy(pv)} sinVentas={ventas === '0'} />
}
