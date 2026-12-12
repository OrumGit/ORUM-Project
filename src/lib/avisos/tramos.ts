/*
  CUÁNDO LLEGAN LOS AVISOS DE BENEFICIOS  ·  09/12/2026
  ---------------------------------------------------------------------------
  Encargo del propietario, en tres pasos: avisos diarios; «máximo 5 para que
  no se sature, en cualquier momento para que no sea una hora específica»; y
  «que sean más en la tarde y en la noche». Aprobado con la noche hasta las
  9:00 p. m.

    · Mañana  8:00 a. m. – 12:00 m.   1 aviso: comida o servicio
    · Tarde  12:00 m. – 6:00 p. m.    2 avisos: uno de comida y uno de servicio
    · Noche   6:00 – 9:00 p. m.       2 avisos: solo comida

  Cada día se SORTEA, para cada socio, una hora al minuto dentro de cada
  tramo, con al menos 1 h 30 min entre un aviso y el siguiente. Con «Pocos»
  son dos: uno en la tarde (comida o servicio) y uno de comida en la noche.

  Todo es hora de Colombia (UTC−5, sin horario de verano). Puro y probado.
*/

export type Tramo = 'manana' | 'tarde' | 'noche'
/** Qué se anuncia en un aviso: comida, un servicio, o lo que haya mejor. */
export type TipoAviso = 'comida' | 'servicio' | 'cualquiera'
/** Lo que eligió el socio: hasta 5 al día, o «Pocos» (hasta 2). */
export type CantidadAvisos = 'normal' | 'pocos'

/** Minutos desde las 00:00. El fin es EXCLUSIVO: la noche acaba antes de las 9:00 p. m. */
export const TRAMOS: Record<Tramo, { desde: number; hasta: number }> = {
  manana: { desde: 8 * 60, hasta: 12 * 60 },
  tarde: { desde: 12 * 60, hasta: 18 * 60 },
  noche: { desde: 18 * 60, hasta: 21 * 60 },
}

/** Lo que más se acerca un aviso al anterior. */
export const SEPARACION_MINIMA = 90

export const NOMBRE_TRAMO: Record<Tramo, string> = {
  manana: 'Mañana',
  tarde: 'Tarde',
  noche: 'Noche',
}

export type Hueco = { tramo: Tramo; tipo: TipoAviso }

/** El reparto del día, en orden. La tarde baraja comida y servicio. */
export function repartoDelDia(cantidad: CantidadAvisos, azar: () => number): Hueco[] {
  if (cantidad === 'pocos') {
    return [
      { tramo: 'tarde', tipo: 'cualquiera' },
      { tramo: 'noche', tipo: 'comida' },
    ]
  }
  const tarde: Hueco[] =
    azar() < 0.5
      ? [
          { tramo: 'tarde', tipo: 'comida' },
          { tramo: 'tarde', tipo: 'servicio' },
        ]
      : [
          { tramo: 'tarde', tipo: 'servicio' },
          { tramo: 'tarde', tipo: 'comida' },
        ]
  return [
    { tramo: 'manana', tipo: 'cualquiera' },
    ...tarde,
    { tramo: 'noche', tipo: 'comida' },
    { tramo: 'noche', tipo: 'comida' },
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
 * + 1 h 30 min, o el inicio del tramo) y lo más tarde que deja sitio a los
 * que faltan en el mismo tramo.
 */
export function sortearHoras(
  huecos: readonly Hueco[],
  azar: () => number,
  desdeMinuto = 0,
): AvisoProgramado[] {
  const fuera: AvisoProgramado[] = []
  let anterior = -Infinity
  huecos.forEach((hueco, orden) => {
    const tramo = TRAMOS[hueco.tramo]
    // Cuántos del MISMO tramo vienen después: hay que dejarles sitio.
    const quedan = huecos.slice(orden + 1).filter((h) => h.tramo === hueco.tramo).length
    const minimo = Math.max(tramo.desde, anterior + SEPARACION_MINIMA, desdeMinuto)
    const maximo = tramo.hasta - 1 - quedan * SEPARACION_MINIMA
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
