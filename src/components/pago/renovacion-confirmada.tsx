import Image from 'next/image'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import orumDorado from '@/components/ui/marca/orum-dorado.png'
import estilos from './renovacion-confirmada.module.css'

/*
  LA RENOVACIÓN CONFIRMADA  ·  (04/12/2026)
  ---------------------------------------------------------------------------
  Al volver de Mercado Pago tras RENOVAR. Antes el socio que renovaba veía la
  bienvenida del socio nuevo («Te damos la bienvenida a ORUM…», confeti y
  número de socio que rueda): no es su primera vez, y lo que necesita saber
  es otra cosa — que quedó renovada, hasta cuándo y, si renovó antes de
  vencer, desde cuándo cuenta la nueva.

  Sin celebración: renovar pasa cada mes o cada año (CLAUDE.md, «Regla cero:
  la FRECUENCIA decide si algo anima»). Solo un sello que aparece y el resto
  que entra con un fundido corto. Estado base = final; con movimiento
  reducido, todo quieto en su sitio.
*/

export type DatosRenovacion = {
  nombre: string
  numero: string
  plan: string
  vigenteHasta: string
  pagado: string
  /** Si la nueva empieza más adelante (renovó antes de vencer), cuándo. */
  empiezaEl: string | null
}

export function RenovacionConfirmada({ socio }: { socio: DatosRenovacion }) {
  const numero = [socio.numero.slice(0, 4), socio.numero.slice(4)].filter(Boolean).join(' ')
  return (
    <div className={estilos.renovada}>
      <span className={estilos.sello} aria-hidden="true">
        <Check size={30} strokeWidth={2} />
      </span>

      <div className={estilos.saludo}>
        <h1 className={estilos.titulo}>
          Listo, {socio.nombre}: tu membresía quedó <em>renovada</em>
        </h1>
        <p className={estilos.apoyo}>
          {socio.empiezaEl
            ? `Tu pago se confirmó. La nueva empieza el ${socio.empiezaEl}, cuando termine la que tienes: no pierdes ni un día.`
            : 'Tu pago se confirmó y tu membresía ya está activa.'}
        </p>
      </div>

      <section className={estilos.resumen} aria-label="Tu renovación">
        <div className={estilos.cabeza}>
          <Image className={estilos.membrete} src={orumDorado} alt="ORUM" />
          <span className={estilos.activa}>
            <span className={estilos.punto} aria-hidden="true" />
            Activa
          </span>
        </div>

        <dl className={estilos.datos}>
          <div>
            <dt>Plan</dt>
            <dd>{socio.plan}</dd>
          </div>
          {socio.empiezaEl && (
            <div>
              <dt>Empieza el</dt>
              <dd>{socio.empiezaEl}</dd>
            </div>
          )}
          <div>
            <dt>Vale hasta el</dt>
            <dd>{socio.vigenteHasta}</dd>
          </div>
          <div>
            <dt>Pagaste</dt>
            <dd>{socio.pagado}</dd>
          </div>
        </dl>
      </section>

      <p className={estilos.nota}>
        Tu número de socio{numero && <> (<span className={estilos.numero}>{numero}</span>)</>} y tu carnet
        siguen siendo los mismos.
      </p>

      <div className={estilos.acciones}>
        <Button href="/miembros" variant="brand" size="lg" pildora fullWidth>
          Ir a mi cuenta
        </Button>
      </div>
    </div>
  )
}
