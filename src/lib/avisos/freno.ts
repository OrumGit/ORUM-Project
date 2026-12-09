/*
  EL FRENO AUTOMÁTICO  ·  09/12/2026
  ---------------------------------------------------------------------------
  «Mejor callar que molestar»: un socio que apaga los avisos ya no se puede
  recuperar. Si no toca ninguno de sus últimos 10 avisos (unos dos días),
  baja solo a «Pocos» (hasta 2 al día). Si sigue sin tocar ninguno una
  semana más (14 avisos de «Pocos»), se pausan hasta que él los reanude.

  Se calcula SIEMPRE desde el historial, sin guardar el estado: tocar un
  aviso lo deshace solo. Solo cuentan los avisos enviados después de la
  última vez que el socio los activó o los reanudó (`desde`).

  Puro y probado.
*/

import type { CantidadAvisos } from './tramos'

export const SIN_TOCAR_PARA_POCOS = 10
/** 10 con la cantidad normal + 14 de «Pocos» (2 al día, una semana). */
export const SIN_TOCAR_PARA_PAUSA = SIN_TOCAR_PARA_POCOS + 14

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
  if (racha >= SIN_TOCAR_PARA_PAUSA) return 'pausa'
  if (racha >= SIN_TOCAR_PARA_POCOS) return 'pocos'
  return elegida
}
