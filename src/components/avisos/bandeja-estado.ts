'use client'

import { useSyncExternalStore } from 'react'
import { contarAvisosSinVer } from '@/app/miembros/(portal)/avisos-actions'

/*
  ¿CUÁNTOS AVISOS SIN VER?  ·  el número de la campana (10/12/2026)
  ---------------------------------------------------------------------------
  Un almacén para todo el portal: la campana de la cabecera, la hamburguesa
  del teléfono y la fila del menú leen el mismo número. Se pide al servidor
  al montarse la primera pieza y al volver a la app (`visibilitychange`).
  Cuando el service worker avisa de que llegó uno (`orum-aviso`) suma en el
  acto y lo confirma después. Abrir la bandeja lo pone en 0.

  `null` = aún no se sabe (no se pinta nada: ni un 0 que luego salta).
*/

const EVENTO_SW = 'orum-aviso'

let sinVer: number | null = null
let pidiendo: Promise<void> | null = null
let escuchando = false
/** La vista previa (`/dev/avisos`) no tiene sesión: ni se pide nada al servidor. */
let deMentira = false
const oyentes = new Set<() => void>()

function avisar() {
  for (const oyente of oyentes) oyente()
}

export function ponerSinVer(n: number) {
  if (sinVer === n) return
  sinVer = n
  avisar()
}

/** Solo para `/dev/avisos`: fija el número y no vuelve a preguntar al servidor. */
export function fijarSinVerDePrueba(n: number) {
  deMentira = true
  sinVer = n
}

export function refrescarSinVer(): Promise<void> {
  if (deMentira) return Promise.resolve()
  pidiendo ??= contarAvisosSinVer()
    .then((n) => {
      if (n !== null) ponerSinVer(n)
    })
    .catch(() => {})
    .finally(() => {
      pidiendo = null
    })
  return pidiendo
}

/**
 * Retira de la barra del teléfono los avisos de ORUM que siguen ahí. En
 * Android el número del icono de la app ES cuántos quedan en esa barra: sin
 * esto, ver o limpiar la campana lo dejaba puesto (14/12/2026).
 *
 * Solo al abrir o limpiar la campana, nunca porque el servidor diga «0»: un
 * aviso recién llegado puede no estar anotado todavía y se borraría sin verse.
 */
export async function quitarAvisosDelTelefono(): Promise<void> {
  try {
    const registro = await navigator.serviceWorker?.getRegistration('/')
    const puestos = (await registro?.getNotifications()) ?? []
    for (const n of puestos) if (n.tag.startsWith('orum-')) n.close()
  } catch {
    // Un navegador sin esto: el aviso se quita a mano, como siempre.
  }
}

/**
 * Cuánto se espera para confirmar el número con el servidor: el aviso se
 * anota como enviado justo DESPUÉS de salir, y preguntar enseguida daba el
 * número viejo (la campana no subía hasta recargar, 14/12/2026).
 */
const CONFIRMAR_MS = 4000

/** Llegó uno: la campana suma YA; el servidor lo confirma un poco después. */
function llegoUnAviso() {
  if (sinVer !== null) ponerSinVer(sinVer + 1)
  setTimeout(() => void refrescarSinVer(), CONFIRMAR_MS)
}

function escuchar() {
  if (escuchando) return
  escuchando = true
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void refrescarSinVer()
  })
  navigator.serviceWorker?.addEventListener('message', (e: MessageEvent) => {
    if ((e.data as { tipo?: string } | null)?.tipo === EVENTO_SW) llegoUnAviso()
  })
}

function suscribirse(oyente: () => void) {
  oyentes.add(oyente)
  escuchar()
  if (sinVer === null) void refrescarSinVer()
  return () => {
    oyentes.delete(oyente)
  }
}

export function useAvisosSinVer(): number | null {
  return useSyncExternalStore(
    suscribirse,
    () => sinVer,
    () => null,
  )
}
