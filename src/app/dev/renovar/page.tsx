import { notFound } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { PieSitio } from '@/components/pie/pie-sitio'
import {
  RenovarEnEspera,
  RenovarMembresia,
  type PlanRenovable,
} from '@/app/miembros/(portal)/_components/renovar-membresia'
import portal from '@/app/miembros/(portal)/portal.module.css'
import { VentanaPrevia } from './ventana'

export const metadata = { title: 'Vista previa de renovar · ORUM' }

/*
  RENOVAR LA MEMBRESÍA SIN SESIÓN, solo en desarrollo (04/12/2026). La
  ventana que abre «Renovar mi membresía» del pie del Portal de Miembros, con
  datos falsos y el pie del portal detrás:

    ?caso=si        ya se puede renovar (faltan 4 días): los planes
    ?caso=espera    aún no (por defecto): solo el aviso de cuándo
    ?caso=vencida   la tarjeta de la membresía vencida (`/miembros/inactiva`)
    ?caso=pie       solo el pie, sin ventana
*/

const PLANES: PlanRenovable[] = [
  { id: 1, nombre: 'Mensual', precio: 30000, duracionMeses: 1 },
  { id: 2, nombre: 'Anual', precio: 120000, duracionMeses: 12 },
]
const HOY = '2027-01-03'

export default async function VistaPreviaRenovar({
  searchParams,
}: {
  searchParams: Promise<{ caso?: string }>
}) {
  if (process.env.NODE_ENV === 'production') notFound()
  const { caso = 'espera' } = await searchParams

  return (
    <div className={portal.portal} data-theme="light">
      <main className={portal.main}>
        {caso === 'vencida' && (
          <div style={{ maxWidth: 480, margin: '48px auto', padding: '0 16px' }}>
            <Card padding="lg" principal>
              <RenovarMembresia
                planes={PLANES}
                planActualId={1}
                finVigente="2026-12-20"
                hoy={HOY}
                variante="tarjeta"
              />
            </Card>
          </div>
        )}
      </main>
      <PieSitio soporte="3001234567" className={portal.pie} instalar puertas={false} renovar />

      {caso === 'si' && (
        <VentanaPrevia grande>
          <RenovarMembresia planes={PLANES} planActualId={1} finVigente="2027-01-07" hoy={HOY} />
        </VentanaPrevia>
      )}
      {caso === 'espera' && (
        <VentanaPrevia grande={false}>
          <RenovarEnEspera abreEl="2027-01-02" finVigente="2027-01-07" hoy="2026-12-04" />
        </VentanaPrevia>
      )}
    </div>
  )
}
