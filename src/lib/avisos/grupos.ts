/*
  COMIDA O SERVICIO  ·  09/12/2026
  ---------------------------------------------------------------------------
  Cada aviso pide comida o un servicio (ver `tramos.ts`). Se decide por las
  categorías del comercio en el panel: es COMIDA si alguna es Gastronomía o
  Containers (la plaza de comidas); todo lo demás es SERVICIO —belleza,
  salud, deporte, viajes, niños, moda, fotografía, alimentos y despensa,
  «Otros»—. Una categoría nueva cuenta como servicio hasta que se añada aquí.

  Además, el color de la plantilla estándar (`mensajes.ts`) sale de aquí.
*/

import type { TipoAviso } from './tramos'

export type GrupoComercio = 'comida' | 'servicio'

/** Sin tildes ni mayúsculas, para comparar nombres de categoría. */
export function normalizarNombre(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

const CATEGORIAS_DE_COMIDA = ['gastronomia', 'containers']

export type CategoriaAviso = { categoria: string; subcategoria: string | null }

export function grupoDeComercio(categorias: readonly CategoriaAviso[]): GrupoComercio {
  return categorias.some((c) => CATEGORIAS_DE_COMIDA.includes(normalizarNombre(c.categoria)))
    ? 'comida'
    : 'servicio'
}

/** ¿Sirve este comercio para el hueco? `cualquiera` acepta los dos. */
export function casaConTipo(grupo: GrupoComercio, tipo: TipoAviso): boolean {
  return tipo === 'cualquiera' || tipo === grupo
}

/**
 * ¿Es un PLAN de fin de semana (viajes, escapadas, niños)? El viernes y el
 * sábado, el servicio de la tarde les da prioridad.
 */
export function esPlan(categorias: readonly CategoriaAviso[]): boolean {
  return categorias.some((c) => /viaje|escapada|nino|diversion/.test(normalizarNombre(c.categoria)))
}

/** El «color» de la plantilla estándar por categoría (sección 5 del plan). */
export type ColorPlantilla =
  | 'comida'
  | 'bar'
  | 'cafe'
  | 'belleza'
  | 'salud'
  | 'deporte'
  | 'viajes'
  | 'ninos'
  | 'compras'
  | null

export function colorDePlantilla(categorias: readonly CategoriaAviso[]): ColorPlantilla {
  const primera = categorias[0]
  if (!primera) return null
  const cat = normalizarNombre(primera.categoria)
  const sub = normalizarNombre(primera.subcategoria ?? '')
  if (CATEGORIAS_DE_COMIDA.includes(cat)) {
    if (/\bbar|gastrobar|coctel|licor/.test(sub)) return 'bar'
    if (/cafe|postre|helad|panad|paster|reposter|dulce/.test(sub)) return 'cafe'
    return 'comida'
  }
  if (cat.includes('belleza')) return 'belleza'
  if (cat.includes('salud') || cat.includes('bienestar')) return 'salud'
  if (cat.includes('deporte') || cat.includes('fitness')) return 'deporte'
  if (/viaje|escapada/.test(cat)) return 'viajes'
  if (/nino|diversion/.test(cat)) return 'ninos'
  if (/moda|estilo|compra/.test(cat)) return 'compras'
  return null
}
