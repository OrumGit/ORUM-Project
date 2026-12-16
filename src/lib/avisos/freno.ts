/*
  EL FRENO AUTOMÁTICO  ·  09/12/2026
  ---------------------------------------------------------------------------
  «Mejor callar que molestar»: un socio que apaga los avisos ya no se puede
  recuperar. Si no toca ninguno en dos días (20 avisos con 10 al día, 10 con
  5…), baja solo al mínimo (2 al día desde el 16/12/2026; antes 3). Si sigue
  sin tocar ninguno una semana más (14 avisos), se pausan hasta que él los
  reanude.

  Se calcula SIEMPRE desde el historial, sin guardar el estado: tocar un
  aviso lo deshace solo. Solo cuentan los avisos enviados después de la
  última vez que el socio los activó o los reanudó (`desde`).

  Puro y probado.
*/

import { CANTIDAD_MINIMA, type CantidadAvisos } from './tramos'

/** Dos días de lo que eligió, sin tocar ninguno: baja al mínimo. */
export function sinTocarParaBajar(elegida: CantidadAvisos): number {
  return elegida * 2
}
/** Y una semana más al mínimo: se pausan. */
export function sinTocarParaPausa(elegida: CantidadAvisos): number {
  return sinTocarParaBajar(elegida) + CANTIDAD_MINIMA * 7
}

export type EnviadoParaFreno = { enviadoAt: string; tocado: boolean }

/** Cuántos avisos seguidos, del más reciente hacia atrás, no se tocaron. */
export function rachaSinTocar(enviados: readonly EnviadoParaFreno[], desde: string | null = null): number {
  const orden = [...enviados]
    .filter((e) => desde === null || e.enviadoAt >= desde)
    .sort((a, b) => b.enviadoAt.localeCompare(a.enviadoAt))
  let racha = 0
  for (const e of orden) {
    if (e.tocado) break
    racha++
  }
  return racha
}

export type CantidadEfectiva = CantidadAvisos | 'pausa'

/** Lo que de verdad le toca hoy: lo que eligió, o menos si no los abre. */
export function cantidadEfectiva(elegida: CantidadAvisos, racha: number): CantidadEfectiva {
  if (racha >= sinTocarParaPausa(elegida)) return 'pausa'
  if (racha >= sinTocarParaBajar(elegida)) return CANTIDAD_MINIMA
  return elegida
}
