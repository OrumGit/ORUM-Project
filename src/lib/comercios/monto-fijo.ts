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
