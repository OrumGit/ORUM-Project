import { Gift } from 'lucide-react'
import { DataList, type Column } from '@/components/ui/data-list'
import { EmptyState } from '@/components/ui/feedback'
import { Section } from '@/components/ui/layout'
import { Paginacion } from '@/components/ui/paginacion'
import { textoComoSeDio, type FilaCortesia } from '@/lib/metricas/cortesias'
import type { Pagina } from '@/lib/shared/paginacion'
import styles from '../metricas.module.css'

/*
  LAS MEMBRESÍAS DE CORTESÍA DE MÉTRICAS  ·  04/12/2026
  ---------------------------------------------------------------------------
  «Ver el número de miembros que se registraron con membresías de cortesía».
  La cifra va arriba, con las demás; esto es la lista: quién, cómo la
  recibió, cuándo se dio, el plan y hasta cuándo vale. Cada fila lleva a la
  ficha del miembro. No consulta nada: los datos llegan de `page.tsx` (y de
  `/dev/panel-movil?f=cortesias-metricas`, con datos falsos).
*/

/* Cuándo se dio una cortesía: es un instante (timestamptz), así que en Bogotá. */
const FECHA_CORTA_BOGOTA = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

/* Hasta cuándo vale: 'YYYY-MM-DD' civil, en UTC (en Bogotá caería un día antes). */
const FECHA_CORTA_CIVIL = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

function fechaCivilCorta(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  return FECHA_CORTA_CIVIL.format(new Date(Date.UTC(a, m - 1, d)))
}

export type FilaCortesiaVista = FilaCortesia & { miembro: string; numero: string | null; plan: string }

/* Cinco columnas, como las compras del miembro: con más se cortan a 1024 px. */
const COL_CORTESIA: ReadonlyArray<Column<FilaCortesiaVista>> = [
  {
    key: 'miembro',
    header: 'Miembro',
    primary: true,
    cell: (r) => (
      <span className={styles.miembro}>
        {r.miembro}
        {r.numero && <span className={styles.nota}>Nº {r.numero}</span>}
      </span>
    ),
  },
  { key: 'como', header: 'Cómo la recibió', cell: (r) => textoComoSeDio(r.tipo) },
  {
    key: 'dada',
    header: 'Se dio el',
    width: '130px',
    cell: (r) => FECHA_CORTA_BOGOTA.format(new Date(r.created_at)),
  },
  { key: 'plan', header: 'Plan', cell: (r) => r.plan },
  { key: 'hasta', header: 'Vale hasta', width: '130px', cell: (r) => fechaCivilCorta(r.fecha_fin) },
]

export function TablaCortesias({
  pagina,
  href,
}: {
  pagina: Pagina<FilaCortesiaVista>
  href: (n: number) => string
}) {
  return (
    <Section title="Membresías de cortesía">
      <p className={styles.sinDatos}>
        Las que se dieron en el periodo, sin cobrar. No suman a las membresías vendidas ni al ingreso.
      </p>
      <DataList
        caption="Membresías de cortesía dadas en el periodo"
        items={pagina.filas}
        columns={COL_CORTESIA}
        getKey={(r) => r.id}
        rowHref={(r) => `/OrumAdminLogin/miembros/${r.miembro_id}`}
        empty={
          <EmptyState
            icon={<Gift size={24} />}
            title="Sin cortesías en el periodo"
            description="No se dio ninguna membresía de cortesía entre las fechas seleccionadas."
          />
        }
      />
      {pagina.total > 0 && (
        <Paginacion {...pagina} nombre={pagina.total === 1 ? 'cortesía' : 'cortesías'} href={href} />
      )}
    </Section>
  )
}
