/*
  CUÁNDO LLEGAN LOS AVISOS DE BENEFICIOS  ·  09/12/2026
  ---------------------------------------------------------------------------
  Encargo del propietario, en tres pasos: avisos diarios; «máximo 5 para que
  no se sature, en cualquier momento para que no sea una hora específica»; y
  «que sean más en la tarde y en la noche». Aprobado con la noche hasta las
  9:00 p. m.

    · Mañana  8:00 a. m. – 12:00 m.   comida o servicio
    · Tarde  12:00 m. – 6:00 p. m.    alterna comida y servicio
    · Noche   6:00 – 9:00 p. m.       solo comida

  Desde el 14/12/2026 el socio elige cuántos al día («siento que son muy
  pocos»: 10, 8, 5 o 3), y desde el 16/12/2026 también 2, que es el valor por
  defecto («por defecto 2 para que no sean tantos envíos; si la persona
  quiere, en configuración»). Cuántos van en cada tramo, en `REPARTO`.

  Cada día se SORTEA, para cada socio, una hora al minuto dentro de cada
  tramo, con una separación mínima: 1 h 30 min con 5, 3 o 2 avisos, y 1 h con 10
  u 8 (diez avisos a hora y media no caben entre las 8 y las 9).

  Todo es hora de Colombia (UTC−5, sin horario de verano). Puro y probado.
*/

export type Tramo = 'manana' | 'tarde' | 'noche'
/** Qué se anuncia en un aviso: comida, un servicio, o lo que haya mejor. */
export type TipoAviso = 'comida' | 'servicio' | 'cualquiera'
/** Cuántos quiere al día, como mucho. En el orden en que se ofrecen: el de por defecto, primero. */
export const CANTIDADES = [2, 3, 5, 8, 10] as const
export type CantidadAvisos = (typeof CANTIDADES)[number]
export const CANTIDAD_POR_DEFECTO: CantidadAvisos = 2
/** La más baja: a la que baja el freno automático. */
export const CANTIDAD_MINIMA: CantidadAvisos = 2

/**
 * Cómo se guarda en `avisos_preferencias.cantidad`. `normal` es el valor por
 * defecto de la columna, así que vale LO QUE VALGA EL DEFECTO: desde el
 * 16/12/2026, 2 (antes 10, y antes 5). Así el defecto nuevo funciona sin tocar
 * la base. `pocos` = 3. `ocho` y `cinco` los admite la migración
 * 20261214120000_avisos_cantidad.sql, y `diez`, la 20261216120000_avisos_dos.sql:
 * sin ella, elegir 10 dice que todavía no se puede.
 */
const GUARDADA = { 10: 'diez', 8: 'ocho', 5: 'cinco', 3: 'pocos', 2: 'normal' } as const
export type CantidadGuardada = (typeof GUARDADA)[CantidadAvisos]

export function guardarCantidad(cantidad: CantidadAvisos): CantidadGuardada {
  return GUARDADA[cantidad]
}

/** De la base (o de una app abierta con la versión anterior); `null` si no es ninguna. */
export function leerCantidad(valor: unknown): CantidadAvisos | null {
  return CANTIDADES.find((c) => c === valor || GUARDADA[c] === valor) ?? null
}

/** Minutos desde las 00:00. El fin es EXCLUSIVO: la noche acaba antes de las 9:00 p. m. */
export const TRAMOS: Record<Tramo, { desde: number; hasta: number }> = {
  manana: { desde: 8 * 60, hasta: 12 * 60 },
  tarde: { desde: 12 * 60, hasta: 18 * 60 },
  noche: { desde: 18 * 60, hasta: 21 * 60 },
}

type RepartoDia = Record<Tramo, number> & {
  /** Minutos: lo que más se acerca un aviso al anterior. */
  separacion: number
}

/** Cuántos en cada tramo: más en la tarde y la noche (encargo del 09/12/2026). */
export const REPARTO: Record<CantidadAvisos, RepartoDia> = {
  10: { manana: 3, tarde: 4, noche: 3, separacion: 60 },
  8: { manana: 2, tarde: 3, noche: 3, separacion: 60 },
  5: { manana: 1, tarde: 2, noche: 2, separacion: 90 },
  3: { manana: 0, tarde: 2, noche: 1, separacion: 90 },
  2: { manana: 0, tarde: 1, noche: 1, separacion: 90 },
}

export const NOMBRE_TRAMO: Record<Tramo, string> = {
  manana: 'Mañana',
  tarde: 'Tarde',
  noche: 'Noche',
}

export type Hueco = { tramo: Tramo; tipo: TipoAviso }

/** El reparto del día, en orden. La tarde alterna comida y servicio; cuál va primero, al azar. */
export function repartoDelDia(cantidad: CantidadAvisos, azar: () => number): Hueco[] {
  const { manana, tarde, noche } = REPARTO[cantidad]
  const alterna: TipoAviso[] = azar() < 0.5 ? ['comida', 'servicio'] : ['servicio', 'comida']
  const huecos = (n: number, tramo: Tramo, tipo: (i: number) => TipoAviso): Hueco[] =>
    Array.from({ length: n }, (_, i) => ({ tramo, tipo: tipo(i) }))
  return [
    ...huecos(manana, 'manana', () => 'cualquiera'),
    ...huecos(tarde, 'tarde', (i) => alterna[i % 2]),
    ...huecos(noche, 'noche', () => 'comida'),
  ]
}

export type AvisoProgramado = Hueco & {
  /** Minutos desde las 00:00 de Colombia. */
  minuto: number
  /** Su puesto en el día (0, 1, 2…): con la fecha, lo hace único. */
  orden: number
}

/**
 * Sortea la hora de cada aviso del día. `desdeMinuto` es lo más temprano que
 * puede salir el primero (el socio que activa los avisos a mediodía empieza
 * en la tarde). Un hueco que ya no cabe se descarta; nunca se apiñan.
 *
 * Cada hora se elige al azar entre lo más temprano posible (fin del anterior
 * + `separacion`, o el inicio del tramo) y lo más tarde que deja sitio a los
 * que faltan en el mismo tramo.
 */
export function sortearHoras(
  huecos: readonly Hueco[],
  azar: () => number,
  separacion: number,
  desdeMinuto = 0,
): AvisoProgramado[] {
  const fuera: AvisoProgramado[] = []
  let anterior = -Infinity
  huecos.forEach((hueco, orden) => {
    const tramo = TRAMOS[hueco.tramo]
    // Cuántos del MISMO tramo vienen después: hay que dejarles sitio.
    const quedan = huecos.slice(orden + 1).filter((h) => h.tramo === hueco.tramo).length
    const minimo = Math.max(tramo.desde, anterior + separacion, desdeMinuto)
    const maximo = tramo.hasta - 1 - quedan * separacion
    if (minimo > maximo) return
    const minuto = minimo + Math.floor(azar() * (maximo - minimo + 1))
    fuera.push({ ...hueco, minuto: Math.min(minuto, maximo), orden })
    anterior = Math.min(minuto, maximo)
  })
  return fuera
}

/** El instante (UTC) de un minuto del día civil `fecha` ('YYYY-MM-DD') en Colombia. */
export function instanteBogota(fecha: string, minuto: number): Date {
  const [a, m, d] = fecha.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d, 5, 0) + minuto * 60_000)
}

/** ¿En qué tramo cae un minuto del día? `null` fuera de las 8:00 a. m. – 9:00 p. m. */
export function tramoDe(minuto: number): Tramo | null {
  for (const t of ['manana', 'tarde', 'noche'] as const) {
    if (minuto >= TRAMOS[t].desde && minuto < TRAMOS[t].hasta) return t
  }
  return null
}

/**
 * Un azar con semilla (mulberry32): la vista previa y las pruebas lo
 * necesitan repetible. En producción se usa `Math.random`.
 */
export function azarConSemilla(semilla: number): () => number {
  let s = semilla >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
