import { notFound } from 'next/navigation'
import { DirectorioComercios } from '@/components/comercios/directorio-comercios'
import { TopComerciosSocio } from '@/components/comercios/top-comercios'
import { armarTopVentas, type ComercioDelTop } from '@/lib/comercios/top-comercios'
import { obtenerDirectorioMiembros } from '@/lib/publico/datos-publicos'
import portal from '@/app/miembros/(portal)/portal.module.css'

export const metadata = { title: 'Vista previa del directorio del socio · ORUM' }
export const dynamic = 'force-dynamic'

/**
 * El directorio del Portal de Miembros SIN sesión, solo en desarrollo
 * (12/11/2026, para revisar el filtro «Beneficio»). Lee el catálogo real con
 * la clave de servicio, en solo lectura, como el Inicio del socio. Los
 * filtros escriben la URL de ESTA página (`base`).
 *
 * Bajo el banner, «Comercios destacados» con cinco logos reales y ventas
 * inventadas, como en el Inicio (10/12/2026: comprobar su aire y el
 * arrastre). `?top=0` lo quita.
 */
export default async function VistaPreviaDirectorioSocio({
  searchParams,
}: {
  searchParams: Promise<{ top?: string }>
}) {
  if (process.env.NODE_ENV === 'production') notFound()
  const { top } = await searchParams
  const directorio = await obtenerDirectorioMiembros()
  const porId = new Map<number, ComercioDelTop>(directorio.comercios.map((c) => [c.id, c]))
  const ventas = armarTopVentas(
    directorio.comercios.slice(0, 5).map((c, i) => ({ comercio_id: c.id, ventas: 50 - i })),
    porId,
  )
  return (
    <div className={portal.portal} data-theme="light">
      <main className={portal.main}>
        <DirectorioComercios
          base="/dev/directorio-socio"
          directorio={directorio}
          titulo="Tus beneficios"
          bajada="Vista previa con el catálogo real y sin sesión."
          socio
          favoritos={[]}
          ahoraServidor={new Date().toISOString()}
          aviso={top === '0' ? undefined : <TopComerciosSocio key="top" top={{ ventas, calificados: [] }} />}
        />
      </main>
    </div>
  )
}
