import { useSyncExternalStore } from 'react'

/*
  EL ESTADO DE LA CONEXIÓN  ·  14/12/2026 (solo navegador)
  ---------------------------------------------------------------------------
  Un almacén para todo el sitio: `AvisoConexion` lo pinta. «Lenta» no lo dice
  el navegador: se deduce de que algo que la PERSONA pidió (abrir una página,
  enviar un formulario) lleva `LENTA_MS` sin respuesta. Lo que la página pide
  por su cuenta —precargas, el número de la campana— no cuenta.
*/

export type EstadoConexion = 'bien' | 'lenta' | 'sin-conexion' | 'volvio'

export const LENTA_MS = 5000
const VOLVIO_MS = 3000
/** Lo pedido hasta este rato después de un toque es de la persona. */
const DEL_GESTO_MS = 1500

let estado: EstadoConexion = 'bien'
let ultimoGesto = 0
let lentas = 0
let temporizadorVolvio: ReturnType<typeof setTimeout> | undefined
const oyentes = new Set<() => void>()

function poner(nuevo: EstadoConexion) {
  if (estado === nuevo) return
  estado = nuevo
  oyentes.forEach((o) => o())
}

const enLinea = () => navigator.onLine !== false

/**
 * Algo que pidió la persona empieza; devuelve cómo decir que terminó. Las
 * navegaciones las cuenta `RouteProgress` (hasta que la página está puesta, no
 * hasta que llega la respuesta) y las acciones, `vigilarConexion`.
 */
export function empezarEspera(): () => void {
  let contada = false
  let acabo = false
  const reloj = setTimeout(() => {
    contada = true
    lentas += 1
    if (enLinea()) poner('lenta')
  }, LENTA_MS)
  return () => {
    if (acabo) return
    acabo = true
    clearTimeout(reloj)
    if (contada) lentas -= 1
    if (lentas === 0 && estado === 'lenta') poner('bien')
  }
}

function volvio() {
  if (estado !== 'sin-conexion') return
  poner('volvio')
  temporizadorVolvio = setTimeout(() => poner('bien'), VOLVIO_MS)
}

/**
 * Algunos equipos (VPN, red virtual) dicen «sin conexión» teniéndola. Como sin
 * ella no se navega, cada toque lo comprueba de verdad contra el sitio.
 */
export function comprobarConexion() {
  fetch(`/sin-conexion.html?${Date.now()}`, { method: 'HEAD', cache: 'no-store' }).then(
    (r) => r.ok && volvio(),
    () => {},
  )
}

/** ¿Es una server action? */
function esAccion(opciones: RequestInit | undefined): boolean {
  return opciones?.method === 'POST' && new Headers(opciones.headers).has('next-action')
}

/** Se llama UNA vez, antes de que la página arranque (`instrumentation-client.ts`). */
export function vigilarConexion() {
  const gesto = () => {
    ultimoGesto = Date.now()
  }
  for (const tipo of ['pointerdown', 'keydown', 'submit']) {
    document.addEventListener(tipo, gesto, { capture: true, passive: true })
  }

  window.addEventListener('offline', () => {
    clearTimeout(temporizadorVolvio)
    poner('sin-conexion')
  })
  window.addEventListener('online', volvio)
  if (!enLinea()) estado = 'sin-conexion'

  const original = window.fetch
  window.fetch = function vigilado(this: unknown, entrada: RequestInfo | URL, opciones?: RequestInit) {
    const respuesta = original.call(window, entrada, opciones)
    if (Date.now() - ultimoGesto > DEL_GESTO_MS || !esAccion(opciones)) return respuesta
    const terminar = empezarEspera()
    respuesta.then(terminar, terminar)
    return respuesta
  }
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente)
  return () => {
    oyentes.delete(oyente)
  }
}

export function useConexion(): EstadoConexion {
  return useSyncExternalStore(suscribir, () => estado, () => 'bien')
}
