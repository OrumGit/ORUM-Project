'use client'

import { useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SegmentedControl } from '@/components/ui/segmented'
import { cuentaMonto, cuentaPrecio, precioNormalDeDescripcion } from '@/lib/comercios/monto-fijo'
import { formatearPesos } from '@/lib/publico/planes'
import formulario from '@/styles/formulario.module.css'
import styles from './campo-monto-fijo.module.css'

/*
  PROMOCIONES DE «MONTO FIJO»: QUÉ VE EL SOCIO  ·  13/12/2026
  ---------------------------------------------------------------------------
  Encargo del propietario: que no siempre se vea cuánto se descuenta
  («$9.100»), sino también lo que paga («$22.900»). El administrador elige:

    · «El descuento»: escribe cuánto se resta, como desde el 12/12/2026 (el
      campo se llamaba «Monto del beneficio» y se llenaba con el precio
      final; el precio normal al lado es solo para hacer la cuenta).
    · «El precio final»: escribe el precio normal y lo que paga el socio, y
      el descuento de la caja sale de la resta.

  En los dos casos se guarda el descuento en `valor` —es lo que resta la
  caja—; con el precio final, además, `precio_socio`. Al cambiar de opción,
  lo escrito se convierte a la otra.
*/

type Mostrar = 'descuento' | 'precio'

const OPCIONES = [
  { value: 'descuento', label: 'El descuento' },
  { value: 'precio', label: 'El precio final' },
] as const

const escrito = (n: number | null) => (n === null ? '' : n.toLocaleString('es-CO'))

export function CampoMontoFijo({
  valor,
  alCambiar,
  precioInicial,
  descripcion,
  errores,
}: {
  /** Cuánto se descuenta, tal como está escrito. */
  valor: string
  alCambiar: (valor: string) => void
  /** El precio final guardado; `null` si se enseña el descuento. */
  precioInicial: number | null
  /** De aquí sale el precio normal si ya lo dice («Precio normal $32.000»). */
  descripcion?: string | null
  errores: { valor?: string | null; normal?: string | null; precio?: string | null }
}) {
  const [mostrar, setMostrar] = useState<Mostrar>(precioInicial ? 'precio' : 'descuento')
  const [precio, setPrecio] = useState(escrito(precioInicial))
  const [normal, setNormal] = useState(() => {
    if (!precioInicial) return escrito(precioNormalDeDescripcion(descripcion))
    const cuenta = cuentaMonto(valor, '')
    return escrito(cuenta.tipo === 'sin_precio' ? precioInicial + cuenta.descuento : null)
  })

  const porDescuento = cuentaMonto(valor, normal)
  const porPrecio = cuentaPrecio(normal, precio)

  function elegir(nuevo: Mostrar) {
    if (nuevo === 'precio') {
      if (porDescuento.tipo === 'correcta') setPrecio(escrito(porDescuento.paga))
      // Lo escrito como descuento parecía ya el precio final: se toma como tal.
      if (porDescuento.tipo === 'parece_precio_final') setPrecio(escrito(porDescuento.descuento))
    }
    if (nuevo === 'descuento' && porPrecio.tipo === 'correcta') alCambiar(escrito(porPrecio.descuento))
    setMostrar(nuevo)
  }

  const campoNormal = (
    <Field
      label="Precio normal"
      optional={mostrar === 'descuento'}
      help={mostrar === 'descuento' ? 'Solo para hacer la cuenta. No se guarda.' : 'Sin el beneficio de ORUM.'}
      error={mostrar === 'precio' ? errores.normal : null}
    >
      <Input
        // Solo viaja con el precio final: de él sale el descuento.
        name={mostrar === 'precio' ? 'precio_normal' : undefined}
        inputMode="decimal"
        numeric
        placeholder="32.000"
        value={normal}
        onChange={(e) => setNormal(e.target.value)}
      />
    </Field>
  )

  return (
    <div className={styles.bloque}>
      <div className={styles.eleccion}>
        <p className={styles.pregunta}>¿Qué quieres que vea el socio?</p>
        <SegmentedControl
          options={OPCIONES}
          value={mostrar}
          onChange={elegir}
          ariaLabel="¿Qué quieres que vea el socio?"
          size="md"
        />
        <input type="hidden" name="mostrar_al_socio" value={mostrar} />
      </div>

      <div className={formulario.pareja}>
        {campoNormal}

        {mostrar === 'precio' ? (
          <Field label="Precio para el socio" help="Lo que paga al final." error={errores.precio}>
            <Input
              name="precio_socio"
              inputMode="decimal"
              numeric
              placeholder="22.900"
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
            />
          </Field>
        ) : (
          <Field label="Cuánto se descuenta" help="Lo que se resta, no el precio final." error={errores.valor}>
            <Input
              name="valor"
              inputMode="decimal"
              numeric
              placeholder="9.100"
              value={valor}
              onChange={(e) => alCambiar(e.target.value)}
            />
          </Field>
        )}
      </div>

      <div aria-live="polite">
        {mostrar === 'precio' ? (
          <>
            {porPrecio.tipo === 'correcta' && (
              <p className={styles.cuenta}>
                El socio leerá <b>{formatearPesos(porPrecio.paga)} precio de socio</b>. En la caja se
                descuentan <b>{formatearPesos(porPrecio.descuento)}</b>.
              </p>
            )}
            {porPrecio.tipo === 'no_es_menor' && !errores.precio && (
              <Alert tone="warning" title="Así no habría descuento">
                El precio para el socio tiene que ser menor que el precio normal.
              </Alert>
            )}
          </>
        ) : (
          <>
            {(porDescuento.tipo === 'sin_precio' || porDescuento.tipo === 'correcta') && (
              <p className={styles.cuenta}>
                El socio leerá <b>{formatearPesos(porDescuento.descuento)} de descuento</b>
                {porDescuento.tipo === 'correcta' ? (
                  <>
                    {' '}
                    y pagará <b>{formatearPesos(porDescuento.paga)}</b>.
                  </>
                ) : (
                  '. Escribe el precio normal para ver cuánto pagará.'
                )}
              </p>
            )}

            {porDescuento.tipo === 'parece_precio_final' && (
              <Alert tone="warning" title="¿Escribiste el precio final?">
                <div className={styles.aviso}>
                  <p>
                    Así el socio pagaría solo {formatearPesos(porDescuento.paga)}. Si{' '}
                    {formatearPesos(porDescuento.descuento)} es lo que debe pagar, el descuento es{' '}
                    {formatearPesos(porDescuento.sugerido)}.
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => alCambiar(porDescuento.sugerido.toLocaleString('es-CO'))}
                  >
                    Usar {formatearPesos(porDescuento.sugerido)}
                  </Button>
                </div>
              </Alert>
            )}

            {porDescuento.tipo === 'sin_cobro' && (
              <Alert tone="warning" title="El socio no pagaría nada">
                El descuento es igual o mayor que el precio normal. Revisa los dos valores.
              </Alert>
            )}
          </>
        )}
      </div>
    </div>
  )
}
