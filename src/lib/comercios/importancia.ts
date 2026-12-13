import { sumarDiasISO } from '../shared/fecha'
import { aplicaEnFecha, diaDeSemanaISO, DIAS_SEMANA } from './dias-promocion'
import type { FranjaPromocion } from './franjas-promocion'

/*
  LA IMPORTANCIA DE LOS BENEFICIOS DE UN COMERCIO  ·  13/12/2026  ·  puro
  ---------------------------------------------------------------------------
  Encargo: que el administrador diga cuál es el principal, el secundario y los
  demás, y que el principal salga en todas partes (la tarjeta, los filtros, la
  ficha). «Si en el día solo hay uno, que se muestre ese uno».

  La regla, en una línea: se enseña EL MÁS IMPORTANTE DE LOS QUE VALEN HOY. Si
  hoy no vale ninguno, el principal (la tarjeta no se queda sin beneficio).

  `promociones.importancia`: 1 = principal, 2 = secundario… `null` = sin
  ordenar: va detrás de los ordenados, por orden de creación.
*/

export type ConImportancia = { id: number; importancia?: number | null }

/** Para `sort`: el más importante primero. */
export function porImportancia(a: ConImportancia, b: ConImportancia): number {
  return (a.importancia ?? Infinity) === (b.importancia ?? Infinity)
    ? a.id - b.id
    : (a.importancia ?? Infinity) - (b.importancia ?? Infinity)
}

const LUGARES = ['Principal', 'Secundario', 'Tercero', 'Cuarto', 'Quinto']

/** El nombre de cada puesto: «Principal», «Secundario», «Tercero»… «6.º». */
export function nombreDelLugar(indice: number): string {
  return LUGARES[indice] ?? `${indice + 1}.º`
}

/** Lo que hace falta de un beneficio para saber si vale un día. */
export type DiasDeUso = {
  dias: number[] | null
  franjas: FranjaPromocion[] | null
  desde: string | null
  hasta: string | null
}

/** ¿Vale en esa fecha civil, a la hora que sea? */
export function valeEseDia(b: DiasDeUso, fecha: string): boolean {
  if ((b.desde && fecha < b.desde) || (b.hasta && fecha > b.hasta)) return false
  if (b.franjas && b.franjas.length > 0) {
    const dia = diaDeSemanaISO(fecha)
    return b.franjas.some((f) => f.dias.includes(dia))
  }
  return aplicaEnFecha(b.dias, fecha)
}

/**
 * El beneficio que se enseña en una fecha. `beneficios` llega ya ordenado por
 * importancia. `null` solo si el comercio no tiene ninguno.
 */
export function beneficioDelDia<T extends DiasDeUso>(beneficios: readonly T[], fecha: string): T | null {
  return beneficios.find((b) => valeEseDia(b, fecha)) ?? beneficios[0] ?? null
}

/** Qué se enseñará cada uno de los próximos siete días, empezando por hoy. */
export function semanaDelPrincipal<T extends DiasDeUso>(
  beneficios: readonly T[],
  hoy: string,
): { fecha: string; dia: string; beneficio: T | null }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const fecha = sumarDiasISO(hoy, i)
    return {
      fecha,
      dia: i === 0 ? 'Hoy' : DIAS_SEMANA[diaDeSemanaISO(fecha) - 1].corto,
      beneficio: beneficioDelDia(beneficios, fecha),
    }
  })
}

/**
 * Los ids en el orden en que se guardan: los que pidió el administrador y
 * detrás los que no estaban en su lista (desactivados, caducados), como
 * estaban. `null` si la petición no casa con lo que hay: un id de otro
 * comercio, repetido, o una lista vieja.
 */
export function ordenAGuardar(
  pedidos: readonly number[],
  existentes: readonly ConImportancia[],
): number[] | null {
  const hay = new Set(existentes.map((p) => p.id))
  const unicos = new Set(pedidos)
  if (pedidos.length === 0 || unicos.size !== pedidos.length || pedidos.some((id) => !hay.has(id))) return null
  return [...pedidos, ...[...existentes].sort(porImportancia).map((p) => p.id).filter((id) => !unicos.has(id))]
}
