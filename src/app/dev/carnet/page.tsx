import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Camera } from 'lucide-react'
import { TituloSeccion } from '@/components/ui/titulo-seccion'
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
*/
export default async function VistaPreviaCarnet({
  searchParams,
}: {
  searchParams: Promise<{ nombre?: string; plan?: string; foto?: string }>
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
        </div>
      </main>
    </div>
  )
}
