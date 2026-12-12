/*
  LA CINTA DE LOGOS QUE SE ARRASTRA  ·  cuentas puras (10/12/2026)
  ---------------------------------------------------------------------------
  «Comercios destacados» pasa solo y además se mueve con el dedo o el ratón,
  hacia delante o hacia atrás («que el usuario pueda desplazarlo con el dedo
  para adelante o atrás, igual en el PC con el mouse»). La cinta es la lista
  repetida en dos mitades idénticas: su posición `x` vive siempre en
  (−mitad, 0], y salir por un lado es entrar por el otro sin que se note.

  Aquí solo las cuentas; el gancho que las usa es
  `components/comercios/use-desfile.ts`.
*/

/** Píxeles que el dedo recorre antes de decidir si arrastra la cinta o es un toque. */
export const UMBRAL_ARRASTRE = 8

/** Cuánto tarda en volver a pasar sola tras soltarla o tocarla (ms). */
export const ESPERA_REANUDAR_MS = 1800

/** Las muestras del gesto que cuentan para la velocidad al soltar (ms). */
export const VENTANA_VELOCIDAD_MS = 100

/** Por debajo de esta velocidad (px/ms) el impulso se da por acabado. */
export const VELOCIDAD_MINIMA = 0.02

/** Tope del impulso al soltar (px/ms): un tirón no la lanza diez vueltas. */
export const VELOCIDAD_MAXIMA = 4

/**
 * Lleva `x` a (−mitad, 0]: la cinta es dos mitades idénticas, así que
 * restar o sumar una mitad no cambia lo que se ve.
 */
export function envolver(x: number, mitad: number): number {
  if (!(mitad > 0) || !Number.isFinite(x)) return 0
  const r = x % mitad // (−mitad, mitad)
  if (r > 0) return r - mitad
  return r === 0 ? 0 : r
}

/**
 * Velocidad de paso, en px/ms: cada logo tarda `pasoMs` en recorrer su ancho,
 * tenga la lista 3 o 5 (así todas las cintas avanzan igual de rápido).
 */
export function velocidadDePaso(mitad: number, logosPorMitad: number, pasoMs: number): number {
  if (!(mitad > 0) || !(logosPorMitad > 0) || !(pasoMs > 0)) return 0
  return mitad / logosPorMitad / pasoMs
}

/**
 * ¿El gesto ya es un arrastre de lado? Solo cuando el dedo pasó el umbral y
 * se movió más de lado que de arriba abajo (si no, la persona está bajando
 * por la página y la cinta no se lo quita).
 */
export function esArrastreLateral(dx: number, dy: number, umbral: number = UMBRAL_ARRASTRE): boolean {
  return Math.abs(dx) >= umbral && Math.abs(dx) > Math.abs(dy)
}

/** ¿El gesto es claramente vertical? Entonces se suelta y baja la página. */
export function esGestoVertical(dx: number, dy: number, umbral: number = UMBRAL_ARRASTRE): boolean {
  return Math.abs(dy) >= umbral && Math.abs(dy) > Math.abs(dx)
}

export type Muestra = { t: number; x: number }

/**
 * Velocidad al soltar, en px/ms, con las muestras de los últimos
 * `VENTANA_VELOCIDAD_MS`. `x` es la posición SIN envolver (la del dedo), para
 * que un salto de mitad no se lea como un latigazo. Acotada a ±`VELOCIDAD_MAXIMA`.
 */
export function velocidadAlSoltar(muestras: readonly Muestra[], ahora: number): number {
  const recientes = muestras.filter((m) => ahora - m.t <= VENTANA_VELOCIDAD_MS)
  if (recientes.length < 2) return 0
  const primera = recientes[0]
  const ultima = recientes[recientes.length - 1]
  const dt = ultima.t - primera.t
  if (dt <= 0) return 0
  const v = (ultima.x - primera.x) / dt
  return Math.max(-VELOCIDAD_MAXIMA, Math.min(VELOCIDAD_MAXIMA, v))
}

/**
 * El impulso tras soltar: la velocidad decae de forma exponencial, con la
 * misma tasa por milisegundo que el desplazamiento del sistema
 * (`DECELERACION_NORMAL` de `lib/shared/motion.ts`).
 */
export function decaer(velocidad: number, dtMs: number, deceleracion: number): number {
  return velocidad * Math.pow(deceleracion, dtMs)
}

/** Lee una duración CSS ('3200ms', '3.2s') en milisegundos; `respaldo` si no se entiende. */
export function leerDuracionMs(valor: string, respaldo: number): number {
  const v = valor.trim()
  const n = Number.parseFloat(v)
  if (!Number.isFinite(n) || n <= 0) return respaldo
  if (v.endsWith('ms')) return n
  if (v.endsWith('s')) return n * 1000
  return respaldo
}
