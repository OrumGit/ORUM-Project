import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Camera } from 'lucide-react'
import { TituloSeccion } from '@/components/ui/titulo-seccion'
import { Card } from '@/components/ui/card'
import {
  RenovarEnEspera,
  RenovarMembresia,
  type PlanRenovable,
} from '@/app/miembros/(portal)/_components/renovar-membresia'
import portal from '@/app/miembros/(portal)/portal.module.css'
import styles from '@/app/miembros/(portal)/perfil/perfil.module.css'
import { Carnet } from '@/app/miembros/(portal)/perfil/_components/carnet'
import {
  BotonAmpliarCarnet,
  CarnetAmpliable,
} from '@/app/miembros/(portal)/perfil/_components/carnet-ampliable'

export const metadata = { title: 'Vista previa del carnet · ORUM' }

/*
  EL CARNET DEL SOCIO SIN SESIÓN, solo en desarrollo (02/12/2026: el nombre
  salía partido sílaba a sílaba, «Ju / an / Se / ba…», en el ordenador). El
  MISMO marcado que `miembros/(portal)/perfil/page.tsx`, con datos falsos:

    ?nombre=…    el nombre a probar (por defecto, el del reporte)
    ?plan=…      el plan
    ?foto=1      con una foto en vez de las iniciales
    ?renovar=…   el apartado de renovar (04/12/2026): `espera` (por
                 defecto: faltan más de 5 días), `si` (ya se puede) y
                 `vencida` (dentro de la tarjeta de membresía vencida)
*/

const PLANES: PlanRenovable[] = [
  { id: 1, nombre: 'Mensual', precio: 30000, duracionMeses: 1 },
  { id: 2, nombre: 'Anual', precio: 120000, duracionMeses: 12 },
]
const HOY = '2027-01-03'
export default async function VistaPreviaCarnet({
  searchParams,
}: {
  searchParams: Promise<{ nombre?: string; plan?: string; foto?: string; renovar?: string }>
}) {
  if (process.env.NODE_ENV === 'production') notFound()
  const p = await searchParams
  const datos = {
    nombre: p.nombre ?? 'Juan Sebastián Veloza',
    plan: p.plan ?? 'Mensual',
    numeroMembresia: '00016449',
    estado: { activa: true, diasRestantes: 30 } as const,
    vigencia: '1 de enero de 2027',
    fotoUrl: p.foto ? '/icons/socio-512.png' : null,
  }
  return (
    <div className={portal.portal} data-theme="light">
      <main className={portal.main}>
        <div className={styles.pantalla}>
          <header className={styles.encabezado}>
            <TituloSeccion como="h1" texto="Mi carnet" tamano="bloque" />
            <p className={styles.lede}>Muestra este código en la caja.</p>
          </header>
          <CarnetAmpliable ampliado={<Carnet {...datos} variante="ampliado" />}>
            <Carnet
              {...datos}
              acciones={
                <>
                  <BotonAmpliarCarnet />
                  <Link href="/dev/carnet" className={styles.cambiarFoto}>
                    <Camera size={13} aria-hidden="true" />
                    {datos.fotoUrl ? 'Cambiar foto' : 'Añadir mi foto'}
                  </Link>
                </>
              }
            />
          </CarnetAmpliable>
          <div id="renovar" className={styles.renovar}>
            {p.renovar === 'si' ? (
              <RenovarMembresia planes={PLANES} planActualId={1} finVigente="2027-01-07" hoy={HOY} />
            ) : p.renovar === 'vencida' ? (
              <div style={{ maxWidth: 480 }}>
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
            ) : (
              <RenovarEnEspera abreEl="2027-01-02" finVigente="2027-01-07" hoy="2026-12-04" />
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
