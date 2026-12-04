import Link from 'next/link'
import { ArrowRight, Receipt, RefreshCw, UserPlus } from 'lucide-react'
import { Cifra } from '@/components/ui/cifra'
import { TituloSeccion } from '@/components/ui/titulo-seccion'
import styles from '../inicio.module.css'

/*
  LA PORTADA DEL EMPLEADO  ·  04/12/2026
  ---------------------------------------------------------------------------
  «Los empleados únicamente pueden registrar clientes, renovar poniendo el
  número y ver cuántas y cuáles membresías han vendido; la información de los
  miembros es exclusiva del administrador».

  Así que aquí no hay cifras del club ni «Vencen esta semana» (eran nombres
  de socios): el saludo, SUS ventas de hoy y del mes, y sus tres puertas
  —registrar, renovar, mis ventas—. Las mismas piezas y la misma hoja que la
  portada del administrador.

  No consulta nada: los datos llegan de `page.tsx`.
*/

export type VentasEmpleadoPanel = {
  hoy: { vendidas: number; monto: number }
  mes: { vendidas: number; monto: number }
}

const PESOS = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

const PUERTAS = [
  {
    href: '/OrumAdminLogin/miembros/nuevo',
    nombre: 'Registrar miembro',
    nota: 'Cliente nuevo y su membresía',
    icono: UserPlus,
    tono: 'azul',
  },
  {
    href: '/OrumAdminLogin/renovar',
    nombre: 'Renovar membresía',
    nota: 'Con el número del carnet',
    icono: RefreshCw,
    tono: 'verde',
  },
  {
    href: '/OrumAdminLogin/mis-ventas',
    nombre: 'Mis ventas',
    nota: 'Cuántas y cuáles',
    icono: Receipt,
    tono: 'dorado',
  },
] as const

export function InicioEmpleado({
  saludo,
  nombre,
  fecha,
  ventas,
}: {
  saludo: string
  nombre: string | null
  fecha: string
  /** `null` = no se pudieron leer. */
  ventas: VentasEmpleadoPanel | null
}) {
  const numero = (n: number) => n.toLocaleString('es-CO')
  return (
    <div className={styles.inicio}>
      <header className={styles.cabeza}>
        <div className={styles.saludo}>
          <TituloSeccion como="h1" tamano="pagina" texto={nombre ? `${saludo}, ${nombre}` : saludo} />
          <p className={styles.fecha}>
            <span className={styles.fechaDia}>{fecha}</span>. ¿Qué vas a hacer hoy?
          </p>
        </div>
      </header>

      <section aria-label="Qué hacer" className={`${styles.crear} ${styles.crearEmpleado}`}>
        {PUERTAS.map((p) => (
          <Link key={p.href} href={p.href} className={styles.crearBoton}>
            <span className={styles.crearIcono} data-tono={p.tono} aria-hidden="true">
              <p.icono size={19} />
            </span>
            <span className={styles.crearNombre}>{p.nombre}</span>
            <span className={styles.crearNota}>{p.nota}</span>
          </Link>
        ))}
      </section>

      {ventas ? (
        <section aria-label="Lo que has vendido" className={styles.cifras}>
          <article className={styles.cifra}>
            <Cifra size="display" etiqueta="Vendidas hoy" valor={numero(ventas.hoy.vendidas)} />
            <span className={styles.cifraNota}>{PESOS.format(ventas.hoy.monto)}</span>
          </article>
          <article className={styles.cifra}>
            <Cifra size="display" etiqueta="Vendidas este mes" valor={numero(ventas.mes.vendidas)} />
            <span className={styles.cifraNota}>{PESOS.format(ventas.mes.monto)}</span>
            <Link href="/OrumAdminLogin/mis-ventas?periodo=mes" className={styles.enlace}>
              Ver cuáles
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </article>
        </section>
      ) : (
        <p className={styles.vacio}>No pudimos cargar tus ventas. Recarga la página para intentarlo de nuevo.</p>
      )}
    </div>
  )
}
