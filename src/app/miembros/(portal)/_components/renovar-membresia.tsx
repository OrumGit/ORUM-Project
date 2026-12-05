'use client'

import { useActionState, useId } from 'react'
import { AlertCircle, CalendarClock, Check, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { duracionLegible, inicioRenovacion } from '@/lib/miembros/renovacion'
import { iniciarRenovacion, type RenovarState } from './renovar-actions'
import styles from './renovar-membresia.module.css'

/*
  RENOVAR LA MEMBRESÍA DESDE EL PORTAL  ·  rediseño del 04/12/2026
  ---------------------------------------------------------------------------
  «Realiza un rediseño completo de ese apartado, con el diseño y estructura
  de ORUM». La lógica es la del desarrollador (02/12): `iniciarRenovacion`
  abre el pago de Mercado Pago y la ventana la decide el servidor. Lo que
  cambia es cómo se ve:

    · NO vive en la página del carnet (mismo día: «no quiero que quede en
      el carnet»): tiene su propia ventana, `/miembros/renovar`, que abre
      «Renovar mi membresía» del pie del portal y el aviso del carnet.
    · Mientras NO se puede renovar, la ventana dice hasta cuándo vale y
      desde cuándo se podrá (`RenovarEnEspera`).
    · Cuando SÍ: cuándo empieza la nueva, los planes como tarjetas para tocar
      —nombre sin negrita, duración, precio en el serif de la marca, la
      elegida con filo dorado y ✓— y el botón en píldora dorada con la nota
      de Mercado Pago.

  El estado elegido sale del `<input>` con el selector `+`, no de `:has()`
  (falta en navegadores antiguos y la elección no se vería). Los radios son
  de verdad: teclado y lector de pantalla los manejan como siempre.
*/

export type PlanRenovable = {
  id: number
  nombre: string
  precio: number
  /** `planes_membresia.duracion_meses`; sin ella no se dice cuánto dura. */
  duracionMeses?: number | null
}

const ESTADO_INICIAL: RenovarState = {}

const COP = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

/** «7 de enero», y con el año si no es el de hoy: «7 de enero de 2027». */
function fechaLegible(iso: string, hoy: string): string {
  const conAno = iso.slice(0, 4) !== hoy.slice(0, 4)
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    ...(conAno ? { year: 'numeric' } : {}),
  }).format(new Date(`${iso}T00:00:00Z`))
}

/**
 * El apartado para renovar y pagar.
 *
 * `ventana` (`/miembros/renovar`, encima o a pantalla completa): sin título
 * propio, lo pone quien lo abre. `tarjeta` (la pantalla de membresía
 * vencida): va dentro de su tarjeta, con un subtítulo pequeño.
 */
export function RenovarMembresia({
  planes,
  planActualId,
  finVigente,
  hoy,
  variante = 'ventana',
}: {
  planes: PlanRenovable[]
  planActualId: number | null
  /** `fecha_fin` de la membresía vigente (o de la última, si venció). */
  finVigente: string | null
  /** Hoy en Colombia, 'YYYY-MM-DD'. */
  hoy: string
  variante?: 'ventana' | 'tarjeta'
}) {
  const [estado, enviar, enviando] = useActionState(iniciarRenovacion, ESTADO_INICIAL)
  const idTitulo = useId()
  const idError = useId()

  const vigente = finVigente !== null && finVigente >= hoy
  const inicio = inicioRenovacion(finVigente, hoy)
  const elegidoPorDefecto = planes.some((p) => p.id === planActualId) ? planActualId : planes[0]?.id

  const explicacion = vigente ? (
    <>
      Tu membresía vale hasta el <strong>{fechaLegible(finVigente, hoy)}</strong>. Si renuevas ahora,
      la nueva empieza el <strong>{fechaLegible(inicio, hoy)}</strong>: no pierdes ni un día.
    </>
  ) : (
    <>Tu nueva membresía empieza el día que pagues.</>
  )

  return (
    <section
      className={styles.renovar}
      data-variante={variante}
      aria-labelledby={variante === 'tarjeta' ? idTitulo : undefined}
      aria-label={variante === 'tarjeta' ? undefined : 'Renovar mi membresía'}
    >
      <div className={styles.cabeza}>
        {variante === 'tarjeta' && (
          <h2 id={idTitulo} className={styles.subtitulo}>
            O renuévala aquí mismo
          </h2>
        )}
        <p className={styles.explicacion}>{explicacion}</p>
      </div>

      <form action={enviar} className={styles.formulario}>
        <fieldset
          className={styles.planes}
          disabled={enviando}
          aria-describedby={estado.error ? idError : undefined}
        >
          <legend className="sr-only">Elige tu plan</legend>
          {planes.map((plan) => {
            const duracion = duracionLegible(plan.duracionMeses)
            return (
              <label key={plan.id} className={styles.opcion}>
                <input
                  type="radio"
                  name="plan_id"
                  value={plan.id}
                  defaultChecked={plan.id === elegidoPorDefecto}
                  required
                  className={styles.radio}
                />
                <span className={styles.plan}>
                  <span className={styles.planNombre}>{plan.nombre}</span>
                  <span className={styles.marca} aria-hidden="true">
                    <Check size={13} strokeWidth={2.5} />
                  </span>
                  {duracion && <span className={styles.planDuracion}>{duracion}</span>}
                  <span className={styles.planPrecio}>{COP.format(plan.precio)}</span>
                  {plan.id === planActualId && <span className={styles.planActual}>Tu plan actual</span>}
                </span>
              </label>
            )
          })}
        </fieldset>

        {estado.error ? (
          <p id={idError} role="alert" className={styles.error}>
            <AlertCircle size={16} aria-hidden="true" />
            {estado.error}
          </p>
        ) : null}

        <div className={styles.pie}>
          <Button
            type="submit"
            variant="brand"
            size="lg"
            pildora
            loading={enviando}
            className={styles.boton}
          >
            {enviando ? 'Abriendo el pago…' : 'Renovar y pagar'}
          </Button>
          <p className={styles.nota}>
            <Lock size={13} aria-hidden="true" />
            Pagas en Mercado Pago, de forma segura, y vuelves aquí.
          </p>
        </div>
      </form>
    </section>
  )
}

/**
 * Cuando todavía no se puede renovar: hasta cuándo vale y desde cuándo se
 * podrá. El carnet avisará cuando falten 5 días.
 */
export function RenovarEnEspera({
  abreEl,
  finVigente,
  hoy,
}: {
  abreEl: string
  finVigente: string
  hoy: string
}) {
  return (
    <div className={styles.espera}>
      <span className={styles.esperaIcono} aria-hidden="true">
        <CalendarClock size={20} strokeWidth={1.75} />
      </span>
      <p className={styles.esperaTexto}>
        Tu membresía vale hasta el <strong>{fechaLegible(finVigente, hoy)}</strong>.
      </p>
      <p className={styles.esperaNota}>
        Podrás renovarla desde el {fechaLegible(abreEl, hoy)}. Cuando falten 5 días, tu carnet te lo
        recordará.
      </p>
    </div>
  )
}
