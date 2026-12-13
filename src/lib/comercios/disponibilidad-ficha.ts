import { ahoraEnBogota, estadoAhora, type HorarioSucursal } from './horario'
import {
  aplicaAhora,
  estadoPromocion,
  partesDisponibilidad,
  type EstadoPromocion,
  type FranjasPromocion,
} from './franjas-promocion'

/*
  LO QUE LA FICHA DICE DE UN BENEFICIO «AHORA», mirando también el local
  (12/12/2026). Antes solo miraba la promoción y la ficha se contradecía:
  «Disponible hoy» en el beneficio y «Cerrado ahora» en la sede.

  Una sede SIN horario cargado no se sabe si atiende: cuenta como abierta, o
  sea, la ficha dice lo de la promoción y no inventa un «cerrado» (la propia
  fila de la sede tampoco dice nada). El filtro «Disponible ahora» sí la
  esconde: aquel promete, este informa.
*/

export type DisponibilidadFicha = {
  tipo: EstadoPromocion['tipo']
  palabra: string
  detalle: string | null
}

const MINUTO = 60_000

const aMinutos = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))

function algunaAtiende(horarios: readonly HorarioSucursal[], instante: Date): boolean {
  if (horarios.length === 0) return true
  return horarios.some((h) => h.length === 0 || estadoAhora(h, instante).tipo === 'abierto')
}

/**
 * Qué decir de un beneficio en este instante. `horarios`, los de las sedes
 * del comercio. Si ahora no se puede usar, busca la PRIMERA hora de hoy en que
 * coinciden la promoción y alguna sede abierta.
 */
export function disponibilidadEnFicha(
  dias: number[] | null | undefined,
  franjas: FranjasPromocion | undefined,
  horarios: readonly HorarioSucursal[],
  instante: Date,
): DisponibilidadFicha {
  const promocion = estadoPromocion(dias, franjas, instante)
  const soloPromocion = { tipo: promocion.tipo, ...partesDisponibilidad(promocion) }

  if (promocion.tipo === 'hoy_no') return soloPromocion
  if (promocion.tipo === 'aplica' && algunaAtiende(horarios, instante)) return soloPromocion

  /* Solo puede empezar a valer cuando empieza una franja, abre una sede o
     termina un almuerzo: se prueban esas horas (de cualquier día; las que no
     tocan hoy no pasan la comprobación). */
  const { minutos: ahora } = ahoraEnBogota(instante)
  const horas = new Set<string>()
  for (const f of franjas ?? []) horas.add(f.desde)
  for (const h of horarios) {
    for (const d of h) {
      if (d.abre) horas.add(d.abre)
      if (d.almuerzoHasta) horas.add(d.almuerzoHasta)
    }
  }
  const primera = [...horas]
    .filter((h) => aMinutos(h) > ahora)
    .sort()
    .find((h) => {
      const luego = new Date(instante.getTime() + (aMinutos(h) - ahora) * MINUTO)
      return aplicaAhora(dias, franjas, luego) && algunaAtiende(horarios, luego)
    })

  if (primera) {
    const partes = partesDisponibilidad({ tipo: 'mas_tarde', desde: primera })
    return {
      tipo: 'mas_tarde',
      palabra: partes.palabra,
      // Solo si lo que falta es que abran: si es la franja, la hora lo dice todo.
      detalle: promocion.tipo === 'aplica' ? 'el local está cerrado ahora' : null,
    }
  }
  return { tipo: 'hoy_no', palabra: 'Hoy no disponible', detalle: 'el local está cerrado' }
}
