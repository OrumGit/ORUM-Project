'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { iniciarRenovacion, type RenovarState } from './renovar-actions'
import styles from './renovar-membresia.module.css'

export type PlanRenovable = { id: number; nombre: string; precio: number }

const ESTADO_INICIAL: RenovarState = {}

const COP = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

/**
 * Renovar desde el portal: el socio elige plan (el mismo o otro) y paga.
 * La ventana (`puedeRenovar`) se decide en el servidor; aquí solo se pinta.
 */
export function RenovarMembresia({
  planes,
  planActualId,
}: {
  planes: PlanRenovable[]
  planActualId: number | null
}) {
  const [estado, enviar, enviando] = useActionState(iniciarRenovacion, ESTADO_INICIAL)

  return (
    <form action={enviar} className={styles.caja} aria-labelledby="titulo-renovar">
      <h2 id="titulo-renovar" className={styles.titulo}>
        Renovar mi membresía
      </h2>
      <p className={styles.ayuda}>Elige el plan. Tu nueva membresía empieza cuando termine la actual.</p>

      <fieldset className={styles.planes} disabled={enviando}>
        <legend className={styles.leyenda}>Plan</legend>
        {planes.map((plan) => (
          <label key={plan.id} className={styles.opcion}>
            <input
              type="radio"
              name="plan_id"
              value={plan.id}
              defaultChecked={plan.id === (planActualId ?? planes[0]?.id)}
              required
            />
            <span className={styles.nombrePlan}>{plan.nombre}</span>
            <span className={styles.precioPlan}>{COP.format(plan.precio)}</span>
          </label>
        ))}
      </fieldset>

      {estado.error ? (
        <p role="alert" className={styles.error}>
          {estado.error}
        </p>
      ) : null}

      <Button type="submit" variant="brand" disabled={enviando}>
        {enviando ? 'Abriendo el pago…' : 'Renovar y pagar'}
      </Button>
    </form>
  )
}

/** Cuando todavía no se puede renovar: dice desde cuándo. */
export function RenovarEnEspera({ abreEl }: { abreEl: string }) {
  const fecha = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
  }).format(new Date(`${abreEl}T00:00:00Z`))

  return (
    <div className={styles.caja}>
      <h2 className={styles.titulo}>Renovar mi membresía</h2>
      <p className={styles.ayuda}>Podrás renovar a partir del {fecha}.</p>
    </div>
  )
}
