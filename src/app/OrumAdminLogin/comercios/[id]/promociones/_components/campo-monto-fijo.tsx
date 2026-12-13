'use client'

import { useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { cuentaMonto } from '@/lib/comercios/monto-fijo'
import { formatearPesos } from '@/lib/publico/planes'
import formulario from '@/styles/formulario.module.css'
import styles from './campo-monto-fijo.module.css'

/*
  CUÁNTO SE DESCUENTA  ·  promociones de «Monto fijo» (12/12/2026)
  ---------------------------------------------------------------------------
  El campo se llamaba «Monto del beneficio» y se llenaba con el precio final.
  Ahora dice qué número es, y al lado se puede poner el precio normal para ver
  cuánto pagaría el socio. Ese precio NO se guarda: el campo no lleva `name`.
*/
export function CampoMontoFijo({
  valor,
  alCambiar,
  error,
}: {
  valor: string
  alCambiar: (valor: string) => void
  error?: string | null
}) {
  const [normal, setNormal] = useState('')
  const cuenta = cuentaMonto(valor, normal)

  return (
    <div className={styles.bloque}>
      <div className={formulario.pareja}>
        <Field label="Precio normal" optional help="Solo para hacer la cuenta. No se guarda.">
          <Input
            inputMode="decimal"
            numeric
            placeholder="150.000"
            value={normal}
            onChange={(e) => setNormal(e.target.value)}
          />
        </Field>

        <Field label="Cuánto se descuenta" help="Lo que se resta, no el precio final." error={error}>
          <Input
            name="valor"
            inputMode="decimal"
            numeric
            placeholder="40.000"
            value={valor}
            onChange={(e) => alCambiar(e.target.value)}
          />
        </Field>
      </div>

      <div aria-live="polite">
        {(cuenta.tipo === 'sin_precio' || cuenta.tipo === 'correcta') && (
          <p className={styles.cuenta}>
            El socio leerá <b>{formatearPesos(cuenta.descuento)} de descuento</b>
            {cuenta.tipo === 'correcta' ? (
              <>
                {' '}
                y pagará <b>{formatearPesos(cuenta.paga)}</b>.
              </>
            ) : (
              '. Escribe el precio normal para ver cuánto pagará.'
            )}
          </p>
        )}

        {cuenta.tipo === 'parece_precio_final' && (
          <Alert tone="warning" title="¿Escribiste el precio final?">
            <div className={styles.aviso}>
              <p>
                Así el socio pagaría solo {formatearPesos(cuenta.paga)}. Si{' '}
                {formatearPesos(cuenta.descuento)} es lo que debe pagar, el descuento es{' '}
                {formatearPesos(cuenta.sugerido)}.
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => alCambiar(cuenta.sugerido.toLocaleString('es-CO'))}
              >
                Usar {formatearPesos(cuenta.sugerido)}
              </Button>
            </div>
          </Alert>
        )}

        {cuenta.tipo === 'sin_cobro' && (
          <Alert tone="warning" title="El socio no pagaría nada">
            El descuento es igual o mayor que el precio normal. Revisa los dos valores.
          </Alert>
        )}
      </div>
    </div>
  )
}
