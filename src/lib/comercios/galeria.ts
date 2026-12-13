/*
  LA TIRA DE FOTOS DE LA FICHA  ·  cuentas puras (13/12/2026)
  Ver `components/comercios/galeria-ficha.tsx`.
*/

/** Dónde va la tira: qué foto se cuenta y cuánto mide la línea (0–1). */
export function avanceGaleria(
  desplazado: number,
  recorrido: number,
  total: number,
): { numero: number; escala: number } {
  const parte = recorrido > 0 ? Math.min(1, Math.max(0, desplazado / recorrido)) : 0
  return {
    numero: 1 + Math.round(parte * (total - 1)),
    escala: recorrido > 0 ? 1 / total + parte * (1 - 1 / total) : 1,
  }
}

/**
 * En qué foto se queda al soltar un arrastre con el ratón: la más cercana,
 * pero un gesto claro (30px) siempre pasa al menos una.
 */
export function fotoAlSoltar(desde: number, hasta: number, paso: number): number {
  const inicial = Math.round(desde / paso)
  const cercana = Math.round(hasta / paso)
  const dx = hasta - desde
  if (Math.abs(dx) < 30) return inicial
  return Math.max(0, dx > 0 ? Math.max(inicial + 1, cercana) : Math.min(inicial - 1, cercana))
}
