/*
  Renovación de la membresía por el propio socio (02/12/2026).

  Reglas aprobadas por el propietario:
  - El socio puede renovar desde 5 días antes del vencimiento, o cuando ya venció.
  - Puede elegir otro plan al renovar.
  - Si la membresía sigue vigente, la nueva empieza el día siguiente al fin de la
    actual. Si ya venció, empieza el día del pago. La base de datos (función
    `activar_pago_unico`) aplica esa misma regla; aquí solo decidimos si se puede
    abrir el pago.

  Todas las fechas en 'YYYY-MM-DD', civiles, sin zona horaria.
*/

/** Días antes del vencimiento desde los que el socio puede renovar. */
export const DIAS_ANTES_RENOVACION = 5

/** Días completos entre dos fechas civiles (negativo si `hasta` ya pasó). */
export function diasEntreFechas(desde: string, hasta: string): number {
  const [ay, am, ad] = desde.split('-').map(Number)
  const [by, bm, bd] = hasta.split('-').map(Number)
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000)
}

/** Suma `dias` a una fecha civil 'YYYY-MM-DD' sin pasar por la zona horaria local. */
export function sumarDiasCivil(fecha: string, dias: number): string {
  const [y, m, d] = fecha.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + dias)).toISOString().slice(0, 10)
}

/**
 * Aviso para el carnet: solo cuando la membresía vigente ya está en la ventana
 * de renovación. Devuelve `null` si no hace falta avisar.
 *
 * @param finVigente  `fecha_fin` de la membresía vigente, 'YYYY-MM-DD'.
 * @param hoy         Fecha actual de Colombia, 'YYYY-MM-DD'.
 */
export function avisoRenovacion(
  finVigente: string,
  hoy: string,
): { diasRestantes: number; texto: string } | null {
  if (finVigente < hoy) return null
  const diasRestantes = diasEntreFechas(hoy, finVigente)
  if (diasRestantes > DIAS_ANTES_RENOVACION) return null

  const texto =
    diasRestantes === 0
      ? 'Vence hoy'
      : diasRestantes === 1
        ? 'Vence mañana'
        : `Vence en ${diasRestantes} días`
  return { diasRestantes, texto }
}

export type VentanaRenovacion =
  | { puedeRenovar: true }
  | {
      puedeRenovar: false
      /** Primer día en el que se podrá renovar ('YYYY-MM-DD'). */
      abreEl: string
    }

/**
 * ¿Se puede abrir el pago de la renovación hoy?
 *
 * @param finVigente  `fecha_fin` de la membresía activa más reciente, o null si
 *                    no tiene ninguna. Si ya pasó, se puede renovar.
 * @param hoy         Fecha actual de Colombia, 'YYYY-MM-DD'.
 */
export function ventanaRenovacion(finVigente: string | null, hoy: string): VentanaRenovacion {
  if (finVigente === null || finVigente < hoy) return { puedeRenovar: true }

  const diasRestantes = diasEntreFechas(hoy, finVigente)
  if (diasRestantes <= DIAS_ANTES_RENOVACION) return { puedeRenovar: true }

  return { puedeRenovar: false, abreEl: sumarDiasCivil(finVigente, -DIAS_ANTES_RENOVACION) }
}
