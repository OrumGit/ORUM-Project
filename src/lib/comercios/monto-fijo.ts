import { leerPesos } from '../validacion/reglas'

/*
  EL MONTO DE UNA PROMOCIÓN DE «MONTO FIJO»  ·  12/12/2026
  ---------------------------------------------------------------------------
  El monto es lo que se DESCUENTA, no lo que el socio paga. Las seis
  promociones de este tipo que había en producción tenían el precio final
  («$110.000» en un masaje de $150.000): el socio leía «$110.000 de
  descuento» y la caja habría cobrado $40.000.

  Con el precio normal a la vista, el formulario hace la cuenta y avisa
  cuando lo escrito parece el precio final. El precio normal no se guarda.

  Desde el 13/12/2026 el administrador elige QUÉ VE EL SOCIO: el descuento o
  el precio final (`promociones.precio_socio`). Con el precio final no escribe
  el descuento: sale de la resta (`cuentaPrecio`).
*/

export type CuentaMonto =
  /** Falta el monto, o no se entiende. */
  | { tipo: 'vacia' }
  /** Hay monto, pero no precio normal con qué comparar. */
  | { tipo: 'sin_precio'; descuento: number }
  | { tipo: 'correcta'; descuento: number; paga: number }
  /** Se descuenta más de la mitad: casi siempre es el precio final. */
  | { tipo: 'parece_precio_final'; descuento: number; paga: number; sugerido: number }
  /** El descuento cubre el precio entero: el socio no pagaría nada. */
  | { tipo: 'sin_cobro'; descuento: number }

const valido = (n: number) => Number.isFinite(n) && n > 0

/** La cuenta de lo que paga el socio, con los textos tal como se escriben. */
export function cuentaMonto(monto: string, precioNormal: string): CuentaMonto {
  const descuento = leerPesos(monto)
  if (!valido(descuento)) return { tipo: 'vacia' }

  const normal = leerPesos(precioNormal)
  if (!valido(normal)) return { tipo: 'sin_precio', descuento }
  if (descuento >= normal) return { tipo: 'sin_cobro', descuento }

  const paga = normal - descuento
  // Si fuera el precio final, el descuento sería justo lo que ahora «paga».
  if (descuento > normal / 2) {
    return { tipo: 'parece_precio_final', descuento, paga, sugerido: paga }
  }
  return { tipo: 'correcta', descuento, paga }
}

export type CuentaPrecio =
  /** Falta alguno de los dos, o no se entiende. */
  | { tipo: 'vacia' }
  /** El precio del socio no es menor que el normal: no habría descuento. */
  | { tipo: 'no_es_menor' }
  | { tipo: 'correcta'; descuento: number; paga: number }

/** Del precio normal y lo que paga el socio, cuánto se descuenta en la caja. */
export function cuentaPrecio(precioNormal: string, precioSocio: string): CuentaPrecio {
  const normal = leerPesos(precioNormal)
  const paga = leerPesos(precioSocio)
  if (!valido(normal) || !valido(paga)) return { tipo: 'vacia' }
  if (paga >= normal) return { tipo: 'no_es_menor' }
  return { tipo: 'correcta', descuento: normal - paga, paga }
}

/**
 * El precio normal que ya dice la descripción («Precio normal $32.000. …»),
 * para no volver a pedirlo al editar; `null` si no lo dice.
 */
export function precioNormalDeDescripcion(descripcion: string | null | undefined): number | null {
  const n = leerPesos((/precio normal:?\s*\$?\s*(\d[\d.]*)/i.exec(descripcion ?? '')?.[1] ?? '').replace(/\.$/, ''))
  return valido(n) ? n : null
}
