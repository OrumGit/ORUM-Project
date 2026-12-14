'use client'

import { useActionState, useState } from 'react'
import { CheckCircle2, CreditCard, Search } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SelectMenu } from '@/components/ui/select-menu'
import { StatusBadge } from '@/components/ui/badge'
import { ResumenErrores, useValidacion } from '@/components/ui/validacion'
import { obligatorio, precio as reglaPrecio } from '@/lib/validacion/reglas'
import { useCerrarOverlay } from '@/components/shell/overlay-ruta'
import {
  consultarParaRenovar,
  renovarPorNumero,
  type ConsultaRenovacionState,
  type RenovarPorNumeroState,
} from '@/app/OrumAdminLogin/miembros/actions'
import styles from '../renovar.module.css'
import { protegerAccion } from '@/lib/shared/accion-segura'

/*
  RENOVAR POR NÚMERO  ·  04/12/2026
  ---------------------------------------------------------------------------
  «Van a poder renovar membresías, pero únicamente poniendo el número de la
  misma, para evitar que conozcan información de los miembros».

  Tres pasos en la misma ventana:
    1 · el número del carnet;
    2 · a quién (nombre de pila e inicial, nada más), desde cuándo cuenta, el
        plan y lo cobrado;
    3 · el acuse.
  El paso 2 no lleva el id del miembro: el servidor vuelve a resolver el
  número al renovar.
*/

type PlanOpcion = { id: number; nombre: string; precio: number }

const REGLAS_NUMERO = { numero: [obligatorio('Escribe el número del carnet.')] }
const ETIQUETAS_NUMERO = { numero: 'Número de membresía' }

/* El precio admite 0 (un descuento total), como en la ficha. */
const REGLAS_RENOVAR = {
  plan_id: [obligatorio('Elige un plan.')],
  precio_pagado: [obligatorio('Escribe el precio pagado.'), reglaPrecio(undefined, true)],
}
const ETIQUETAS_RENOVAR = { plan_id: 'Plan', precio_pagado: 'Precio pagado' }

/* 'YYYY-MM-DD' civil: se lee en UTC, nunca en Bogotá (lo atrasaría un día). */
const FECHA = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

function fecha(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  return FECHA.format(new Date(Date.UTC(a, m - 1, d)))
}

export function RenovarPorNumero({
  planes,
  enVentana = false,
  vistaPrevia,
}: {
  planes: PlanOpcion[]
  /** Abierta encima (ruta interceptada): «Cerrar» cierra la ventana. */
  enVentana?: boolean
  /** Solo `/dev/panel-movil`: arrancar en el paso 2 o en el acuse con datos falsos. */
  vistaPrevia?: { consulta?: ConsultaRenovacionState; renovacion?: RenovarPorNumeroState }
}) {
  // Volver a empezar es remontar: así los dos `useActionState` vuelven a cero.
  const [intento, setIntento] = useState({ n: 0, numero: '' })
  return (
    <Flujo
      key={intento.n}
      planes={planes}
      enVentana={enVentana}
      numeroInicial={intento.numero}
      // La vista previa solo vale en el primer montaje: «Cambiar número» vuelve al paso 1.
      inicial={intento.n === 0 ? vistaPrevia : undefined}
      reiniciar={(numero) => setIntento((i) => ({ n: i.n + 1, numero }))}
    />
  )
}

function Flujo({
  planes,
  enVentana,
  numeroInicial,
  inicial,
  reiniciar,
}: {
  planes: PlanOpcion[]
  enVentana: boolean
  numeroInicial: string
  inicial?: { consulta?: ConsultaRenovacionState; renovacion?: RenovarPorNumeroState }
  reiniciar: (numero: string) => void
}) {
  const [consulta, consultar, buscando] = useActionState<ConsultaRenovacionState, FormData>(
    protegerAccion(consultarParaRenovar, { lectura: true }),
    inicial?.consulta ?? {},
  )
  const [renovacion, renovar, renovando] = useActionState<RenovarPorNumeroState, FormData>(
    protegerAccion(renovarPorNumero),
    inicial?.renovacion ?? {},
  )

  if (renovacion.ok && renovacion.numero) {
    return <Acuse estado={renovacion} enVentana={enVentana} otra={() => reiniciar('')} />
  }

  if (consulta.socio) {
    return (
      <PasoRenovar
        socio={consulta.socio}
        planes={planes}
        accion={renovar}
        pendiente={renovando}
        error={renovacion.error}
        cambiar={() => reiniciar(consulta.socio?.numero ?? '')}
      />
    )
  }

  return (
    <PasoNumero
      accion={consultar}
      pendiente={buscando}
      error={consulta.error}
      numeroInicial={numeroInicial}
    />
  )
}

/* --- 1 · El número ------------------------------------------------------- */

function PasoNumero({
  accion,
  pendiente,
  error,
  numeroInicial,
}: {
  accion: (datos: FormData) => void
  pendiente: boolean
  error?: string
  numeroInicial: string
}) {
  const v = useValidacion(REGLAS_NUMERO)
  return (
    <form action={accion} className={styles.paso} {...v.propsFormulario}>
      <ResumenErrores errores={v.errores} etiquetas={ETIQUETAS_NUMERO} ir={v.ir} />
      {/* `key` con el mensaje: el mismo error dos veces se vuelve a anunciar. */}
      {error && (
        <Alert key={error} tone="danger">
          {error}
        </Alert>
      )}
      <Field
        label="Número de membresía"
        help="Las 8 cifras del carnet. Si faltan los ceros de delante, los ponemos nosotros."
        error={v.error('numero')}
      >
        <Input
          name="numero"
          inputMode="numeric"
          numeric
          autoComplete="off"
          maxLength={16}
          defaultValue={numeroInicial}
          autoFocus
          required
        />
      </Field>
      <Button type="submit" loading={pendiente} icon={<Search size={16} />} className={styles.boton}>
        Buscar
      </Button>
    </form>
  )
}

/* --- 2 · Confirmar y cobrar ---------------------------------------------- */

function PasoRenovar({
  socio,
  planes,
  accion,
  pendiente,
  error,
  cambiar,
}: {
  socio: NonNullable<ConsultaRenovacionState['socio']>
  planes: PlanOpcion[]
  accion: (datos: FormData) => void
  pendiente: boolean
  error?: string
  cambiar: () => void
}) {
  const [precio, setPrecio] = useState(planes[0] ? String(planes[0].precio) : '')
  const v = useValidacion(REGLAS_RENOVAR)
  const sinPlanes = planes.length === 0

  return (
    <div className={styles.paso}>
      {/* A quién: lo justo para no renovarle a otro. */}
      <section className={styles.socio} aria-label="Membresía encontrada">
        <div className={styles.socioCabeza}>
          <p className={styles.socioNumero}>
            Membresía <span className={styles.cifras}>{socio.numero}</span>
          </p>
          <Button type="button" variant="ghost" size="sm" onClick={cambiar}>
            Cambiar número
          </Button>
        </div>
        <p className={styles.socioNombre}>{socio.nombre}</p>
        <div className={styles.socioEstado}>
          <StatusBadge estado={socio.vigente ? { activa: true } : { activa: false }} size="sm" />
          <span className={styles.socioNota}>
            {socio.vigente && socio.vigenteHasta
              ? `Vigente hasta el ${fecha(socio.vigenteHasta)}. La renovación empieza el ${fecha(socio.inicio)}.`
              : `Sin membresía vigente. La renovación empieza hoy, ${fecha(socio.inicio)}.`}
          </span>
        </div>
      </section>

      <form action={accion} className={styles.paso} {...v.propsFormulario}>
        <ResumenErrores errores={v.errores} etiquetas={ETIQUETAS_RENOVAR} ir={v.ir} />
        {error && (
          <Alert key={error} tone="danger">
            {error}
          </Alert>
        )}
        {sinPlanes && (
          <Alert tone="warning" title="No hay planes activos">
            Pide al administrador que active al menos un plan de membresía.
          </Alert>
        )}

        <input type="hidden" name="numero" value={socio.numero} />

        <div className={styles.campos}>
          <Field label="Plan" error={v.error('plan_id')}>
            <SelectMenu
              name="plan_id"
              etiqueta="Plan"
              defaultValue={planes[0] ? String(planes[0].id) : ''}
              opciones={planes.map((p) => ({
                value: String(p.id),
                label: `${p.nombre} · $ ${p.precio.toLocaleString('es-CO')}`,
              }))}
              // Al cambiar de plan se propone su precio de lista; sigue siendo editable.
              onChange={(valor) => {
                const plan = planes.find((p) => p.id === Number(valor))
                if (plan) setPrecio(String(plan.precio))
              }}
            />
          </Field>
          <Field
            label="Precio pagado"
            help="Puedes ajustarlo si hubo un descuento."
            error={v.error('precio_pagado')}
          >
            <Input
              name="precio_pagado"
              inputMode="numeric"
              numeric
              required
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
              disabled={sinPlanes}
            />
          </Field>
        </div>

        <Button
          type="submit"
          loading={pendiente}
          disabled={sinPlanes}
          icon={<CreditCard size={16} />}
          className={styles.boton}
        >
          Registrar renovación
        </Button>
      </form>
    </div>
  )
}

/* --- 3 · El acuse -------------------------------------------------------- */

function Acuse({
  estado,
  enVentana,
  otra,
}: {
  estado: RenovarPorNumeroState
  enVentana: boolean
  otra: () => void
}) {
  const cerrar = useCerrarOverlay()
  return (
    <div className={styles.acuse} role="status">
      <CheckCircle2 size={36} className={styles.acuseIcono} aria-hidden="true" />
      <h2 className={styles.acuseTitulo}>Membresía renovada</h2>
      <p className={styles.acuseTexto}>
        Membresía <span className={styles.cifras}>{estado.numero}</span> · plan {estado.plan}
      </p>
      {estado.fechaInicio && estado.fechaFin && (
        <p className={styles.acuseTexto}>
          Vale del {fecha(estado.fechaInicio)} al {fecha(estado.fechaFin)}.
        </p>
      )}
      <div className={styles.acuseAcciones}>
        <Button type="button" onClick={otra} autoFocus>
          Renovar otra
        </Button>
        {enVentana ? (
          <Button type="button" variant="secondary" onClick={cerrar}>
            Cerrar
          </Button>
        ) : (
          <Button href="/OrumAdminLogin" variant="secondary">
            Ir al inicio
          </Button>
        )}
      </div>
    </div>
  )
}
