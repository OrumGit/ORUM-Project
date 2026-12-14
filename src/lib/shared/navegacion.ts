/*
  «Empezó una navegación»: lo dice Next (`instrumentation-client.ts`) y lo
  oye la barra de progreso (`RouteProgress`). Cubre enlaces, `router.push` y
  redirecciones; antes se deducía de los clics y solo en el panel.
*/

const oyentes = new Set<() => void>()

export function anunciarNavegacion(url: string) {
  const destino = new URL(url, location.href)
  // Un ancla de la misma página no carga nada.
  if (destino.pathname === location.pathname && destino.search === location.search) return
  oyentes.forEach((o) => o())
}

export function alNavegar(oyente: () => void): () => void {
  oyentes.add(oyente)
  return () => {
    oyentes.delete(oyente)
  }
}
