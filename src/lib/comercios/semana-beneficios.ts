import { sumarDiasISO } from '../shared/fecha'
import { PRECIO_DE_SOCIO } from './beneficios-formato'
import { DIAS_SEMANA, diaDeSemanaISO } from './dias-promocion'
import { esTodoElDia, type FranjaPromocion, type GrupoUso } from './franjas-promocion'
import {
  ahoraEnBogota,
  formatearHora,
  textoRango,
  tramosAbiertos,
  type HorarioSucursal,
} from './horario'

/*
  LA SEMANA DE BENEFICIOS DE LA FICHA  ·  13/12/2026
  ---------------------------------------------------------------------------
  Diseño aprobado por el propietario («¿Qué día vas?»): una tira con los
  próximos siete días y, debajo, los beneficios del día elegido. Aquí está
  todo lo que hay que DECIDIR para pintarla; `BeneficiosSocio` solo pinta.

  Un beneficio vale un día si ese día coinciden la promoción (vigencia, días
  y franjas) y alguna sede abierta. Una sede SIN horario cargado no se sabe si
  atiende: cuenta como abierta, la ficha no inventa un «cerrado» (el filtro
  «Disponible ahora» sí la esconde: aquel promete, este informa).

  Todo en hora de Colombia. Los minutos se cuentan desde las 00:00 del día.
*/

const DIA = 1440

export type Tramo = { desde: number; hasta: number }

/** Lo que hace falta de un beneficio para saber cuándo vale. */
export type BeneficioConDias = {
  id: number
  dias: number[] | null
  franjas: FranjaPromocion[] | null
  inicio: string | null
  fin: string | null
}

export type DiaDeBeneficios<T> = {
  /** 'YYYY-MM-DD'. */
  fecha: string
  /** El número del mes: 12. */
  numero: number
  /** «Hoy», «Dom», «Lun»…: lo que dice la tira. */
  corto: string
  /** «sábado». */
  nombre: string
  beneficios: T[]
}

const aMinutos = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))
const aHora = (min: number) =>
  `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
const aLas = (min: number) => `${Math.floor(min / 60) % 12 === 1 ? 'a la' : 'a las'} ${formatearHora(aHora(min))}`
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const unir = (partes: string[]) =>
  partes.length < 2 ? (partes[0] ?? '') : `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`

/* ------------------------------ cuándo vale -------------------------------- */

/** Las horas de la PROMOCIÓN en una fecha, sin mirar si el local abre. */
function tramosPromocion(b: BeneficioConDias, fecha: string): Tramo[] {
  if ((b.inicio && fecha < b.inicio) || (b.fin && fecha > b.fin)) return []
  const dia = diaDeSemanaISO(fecha)
  if (b.franjas && b.franjas.length > 0) {
    return b.franjas
      .filter((f) => f.dias.includes(dia))
      .map((f) => ({ desde: aMinutos(f.desde), hasta: f.hasta === '23:59' ? DIA : aMinutos(f.hasta) }))
      .sort((x, y) => x.desde - y.desde)
  }
  return !b.dias || b.dias.length === 0 || b.dias.includes(dia) ? [{ desde: 0, hasta: DIA }] : []
}

/** Junta los tramos que se tocan o se pisan. */
function fundir(tramos: Tramo[]): Tramo[] {
  const salida: Tramo[] = []
  for (const t of [...tramos].sort((x, y) => x.desde - y.desde)) {
    const ultimo = salida[salida.length - 1]
    if (ultimo && t.desde <= ultimo.hasta) ultimo.hasta = Math.max(ultimo.hasta, t.hasta)
    else salida.push({ ...t })
  }
  return salida
}

/**
 * Cuándo se puede usar DE VERDAD en una fecha: la promoción y el local a la
 * vez. `conMadrugada` añade la noche de ayer que sigue abierta pasada la
 * medianoche: hace falta para «ahora», no para decir si un día tiene beneficio.
 */
export function tramosDeUso(
  b: BeneficioConDias,
  horarios: readonly HorarioSucursal[],
  fecha: string,
  conMadrugada = false,
): Tramo[] {
  const promocion = tramosPromocion(b, fecha)
  if (promocion.length === 0) return []
  if (horarios.length === 0 || horarios.some((h) => h.length === 0)) return fundir(promocion)
  const abiertos = horarios.flatMap((h) => [
    ...tramosAbiertos(h, fecha),
    ...(conMadrugada
      ? tramosAbiertos(h, sumarDiasISO(fecha, -1)).map((t) => ({ desde: t.desde - DIA, hasta: t.hasta - DIA }))
      : []),
  ])
  return fundir(
    promocion.flatMap((p) =>
      abiertos
        .map((a) => ({ desde: Math.max(p.desde, a.desde), hasta: Math.min(p.hasta, a.hasta) }))
        .filter((t) => t.desde < t.hasta),
    ),
  )
}

/**
 * Un beneficio que en toda la semana no coincide con el horario del local
 * (solo los domingos, y el domingo cierran) es un dato mal cargado: se enseña
 * igual, como si no se supiera el horario, en vez de desaparecer de la ficha.
 */
export function horariosDe(
  b: BeneficioConDias,
  horarios: readonly HorarioSucursal[],
  hoy: string,
): readonly HorarioSucursal[] {
  for (let i = 0; i < 7; i++) if (tramosDeUso(b, horarios, sumarDiasISO(hoy, i)).length > 0) return horarios
  return []
}

/** Los próximos siete días, empezando por hoy, cada uno con sus beneficios. */
export function armarSemana<T extends BeneficioConDias>(
  beneficios: readonly T[],
  horarios: readonly HorarioSucursal[],
  hoy: string,
): DiaDeBeneficios<T>[] {
  const suyos = beneficios.map((b) => ({ b, horarios: horariosDe(b, horarios, hoy) }))
  return Array.from({ length: 7 }, (_, i) => {
    const fecha = sumarDiasISO(hoy, i)
    const dia = DIAS_SEMANA[diaDeSemanaISO(fecha) - 1]
    return {
      fecha,
      numero: Number(fecha.slice(8, 10)),
      corto: i === 0 ? 'Hoy' : dia.corto,
      nombre: dia.largo,
      beneficios: suyos.filter((s) => tramosDeUso(s.b, s.horarios, fecha).length > 0).map((s) => s.b),
    }
  })
}

/**
 * ¿Son todos los días iguales (los mismos beneficios a las mismas horas)?
 * Entonces no hay nada que elegir y la tira de días sobra.
 */
export function todosLosDiasIguales(semana: readonly DiaDeBeneficios<BeneficioConDias>[]): boolean {
  const huella = (d: DiaDeBeneficios<BeneficioConDias>) =>
    d.beneficios
      .map((b) => `${b.id}:${tramosPromocion(b, d.fecha).map((t) => `${t.desde}-${t.hasta}`).join('+')}`)
      .join('|')
  return semana.every((d) => huella(d) === huella(semana[0]))
}

/* -------------------------------- qué decir -------------------------------- */

/** «3 beneficios», «1 beneficio», «sin beneficios». */
export function contarBeneficios(n: number): string {
  return n === 0 ? 'sin beneficios' : n === 1 ? '1 beneficio' : `${n} beneficios`
}

/** «Hoy, sábado», «Mañana, domingo», «Lunes». */
export function tituloDia(nombre: string, indice: number): string {
  return indice === 0 ? `Hoy, ${nombre}` : indice === 1 ? `Mañana, ${nombre}` : mayuscula(nombre)
}

/** Las horas de la promoción un día que no es hoy: «Todo el día» o sus franjas. */
export function horasDelDia(b: BeneficioConDias, fecha: string): string {
  const dia = diaDeSemanaISO(fecha)
  const franjas = (b.franjas ?? []).filter((f) => f.dias.includes(dia))
  if (franjas.length === 0 || franjas.some(esTodoElDia)) return 'Todo el día'
  return unir(
    [...franjas].sort((x, y) => x.desde.localeCompare(y.desde)).map((f) => textoRango(f.desde, f.hasta)),
  )
}

export type EstadoBeneficio = {
  /** `ahora` se puede usar ya; `hoy` más tarde; `otro_dia` por hoy ya terminó. */
  tipo: 'ahora' | 'hoy' | 'otro_dia'
  texto: string
  /** Hoy vale, pero el local no atiende en este momento: se dice al abrirlo. */
  localCerrado: boolean
  /** Solo en `otro_dia`: en cuántos días vuelve y a qué minuto. */
  vuelve: { dias: number; desde: number } | null
  /** Vale ya, pero su franja acaba en una hora o menos. */
  porAcabar?: boolean
}

/**
 * EL COLOR DE LA LÍNEA DE ESTADO (14/12/2026: «ponle colores que representen
 * lo que está queriendo decir el mensaje»). Siempre acompaña al texto:
 *   · `disponible` (verde): se puede usar ya, o todo ese día;
 *   · `horas` (naranja): hay que fijarse en la hora — empieza más tarde,
 *     está por acabar o ese día vale solo unas horas;
 *   · `vuelve` (azul): por hoy ya pasó, vuelve otro día;
 *   · `terminado` (gris): ya pasó y no vuelve esta semana.
 * Fuera de hora no es una mala noticia: nunca rojo.
 */
export type TonoBeneficio = 'disponible' | 'horas' | 'vuelve' | 'terminado'

/** El de HOY. */
export function tonoDeHoy(e: EstadoBeneficio): TonoBeneficio {
  if (e.tipo === 'ahora') return e.porAcabar ? 'horas' : 'disponible'
  if (e.tipo === 'hoy') return 'horas'
  return e.vuelve ? 'vuelve' : 'terminado'
}

/** El de otro día, según sus horas (`horasDelDia`). */
export const tonoDeOtroDia = (horas: string): TonoBeneficio => (horas === 'Todo el día' ? 'disponible' : 'horas')

/** Con esto o menos para acabar, la línea pasa a naranja. */
const POR_ACABAR = 60

/** Qué decir HOY de un beneficio que hoy tiene día. */
export function estadoHoy(
  b: BeneficioConDias,
  horarios: readonly HorarioSucursal[],
  instante: Date,
): EstadoBeneficio {
  const { fecha, minutos } = ahoraEnBogota(instante)
  const suyos = horariosDe(b, horarios, fecha)
  const uso = tramosDeUso(b, suyos, fecha, true)

  const actual = uso.find((t) => t.desde <= minutos && minutos < t.hasta)
  if (actual) {
    /* La hora de acabar solo si la pone una franja: en un beneficio de todo
       el día lo que se acaba es el horario del local, que ya sale arriba. */
    const conFranja = horasDelDia(b, fecha) !== 'Todo el día'
    const conHora = conFranja && actual.hasta < DIA
    return {
      tipo: 'ahora',
      texto: conHora ? `Disponible hasta ${aLas(actual.hasta).replace(/^a /, '')}` : 'Disponible ahora',
      localCerrado: false,
      vuelve: null,
      porAcabar: conHora && actual.hasta - minutos <= POR_ACABAR,
    }
  }

  const luego = uso.find((t) => t.desde > minutos)
  if (luego) {
    const valeYa = tramosPromocion(b, fecha).some((t) => t.desde <= minutos && minutos < t.hasta)
    return {
      tipo: 'hoy',
      texto: `Hoy desde ${aLas(luego.desde).replace(/^a /, '')}`,
      localCerrado: valeYa,
      vuelve: null,
    }
  }

  for (let i = 1; i <= 7; i++) {
    const dia = sumarDiasISO(fecha, i)
    const primero = tramosDeUso(b, suyos, dia)[0]
    if (!primero) continue
    const cuando = i === 1 ? 'Mañana' : `El ${DIAS_SEMANA[diaDeSemanaISO(dia) - 1].largo}`
    return {
      tipo: 'otro_dia',
      texto: primero.desde > 0 ? `${cuando} ${aLas(primero.desde)}` : cuando,
      localCerrado: false,
      vuelve: { dias: i, desde: primero.desde },
    }
  }
  return { tipo: 'otro_dia', texto: 'Por hoy ya terminó', localCerrado: false, vuelve: null }
}

/**
 * Un día SIN beneficio: cuándo vuelven y a qué día de la tira hay que ir.
 * `null` si no hay ninguno en la semana.
 */
export function vuelta(
  semana: readonly DiaDeBeneficios<BeneficioConDias>[],
  indice: number,
): { indice: number; nombre: string; texto: string } | null {
  for (let i = 1; i < semana.length; i++) {
    const j = (indice + i) % semana.length
    const dia = semana[j]
    if (dia.beneficios.length === 0) continue
    const verbo = dia.beneficios.length === 1 ? 'Vuelve' : 'Vuelven'
    let cuando = `el ${dia.nombre}`
    if (indice === 0 && j === 1) {
      const primera = Math.min(...dia.beneficios.map((b) => tramosPromocion(b, dia.fecha)[0]?.desde ?? 0))
      cuando = primera > 0 ? `mañana ${aLas(primera)}` : 'mañana'
    }
    return { indice: j, nombre: dia.nombre, texto: `${verbo} ${cuando}` }
  }
  return null
}

/**
 * Sin tira de días, el aviso de que por hoy YA TERMINARON todos: «Vuelven
 * mañana a las 5:00 p. m.» y, debajo, qué horario tienen. `null` si alguno
 * todavía se puede usar hoy.
 */
export function avisoTerminados(
  beneficios: readonly BeneficioConDias[],
  estados: readonly EstadoBeneficio[],
  hoy: string,
): { titulo: string; detalle: string } | null {
  if (estados.length === 0 || estados.some((e) => e.tipo !== 'otro_dia' || !e.vuelve)) return null
  const primero = [...estados].sort(
    (x, y) => x.vuelve!.dias - y.vuelve!.dias || x.vuelve!.desde - y.vuelve!.desde,
  )[0]
  const uno = beneficios.length === 1
  const horas = new Set(beneficios.map((b) => horasDelDia(b, hoy)))
  const unica = horas.size === 1 ? [...horas][0] : null
  const detalle =
    unica === 'Todo el día'
      ? 'Por hoy el local ya cerró.'
      : `Por hoy ya ${uno ? 'terminó' : 'terminaron'}.${
          unica ? ` ${uno ? 'Es' : 'Son'} todos los días, ${conPunto(rangoEnFrase(unica))}` : ''
        }`
  return {
    titulo: `${uno ? 'Vuelve' : 'Vuelven'} ${primero.texto.charAt(0).toLowerCase()}${primero.texto.slice(1)}`,
    detalle,
  }
}

/** «… 8:00 p. m.» ya acaba en punto: no se le pone otro. */
const conPunto = (t: string) => (t.endsWith('.') ? t : `${t}.`)

/** «5:00 – 8:00 p. m.» → «de 5:00 a 8:00 p. m.», también con varios turnos. */
function rangoEnFrase(horas: string): string {
  return `de ${horas.replace(/ – /g, ' a ').replace(/, (?=\d)/g, ', de ').replace(/ y (?=\d)/g, ' y de ')}`
}

/** Al abrir un beneficio: «Martes y miércoles, de 8:00 a. m. a 9:30 a. m.», una línea por grupo de días. */
export function lineasCuando(cuando: readonly GrupoUso[]): string[] {
  return cuando.map((g) =>
    g.horas.length === 0 || g.horas.includes('Todo el día') ? g.dias : `${g.dias}, ${rangoEnFrase(unir(g.horas))}`,
  )
}

/** «20% de descuento» → «20%» y «de descuento» (o «$22.900» y «precio de socio»): la cifra va grande y el resto en pequeño. */
export function partirValor(valor: string): { cifra: string; resto: string } {
  const corte = Math.max(valor.indexOf(' de descuento'), valor.indexOf(` ${PRECIO_DE_SOCIO}`))
  return corte > 0 ? { cifra: valor.slice(0, corte), resto: valor.slice(corte + 1) } : { cifra: valor, resto: '' }
}

/** Las condiciones, una por línea, sin la viñeta que algunos escriben a mano. */
export function listaCondiciones(restricciones: string | null): string[] {
  return (restricciones ?? '')
    .split('\n')
    .map((l) => l.replace(/^\s*[-–•*]\s*/, '').trim())
    .filter(Boolean)
}
