'use client'

import { useSyncExternalStore } from 'react'
import { contarAvisosSinVer } from '@/app/miembros/(portal)/avisos-actions'

/*
  ¿CUÁNTOS AVISOS SIN VER?  ·  el número de la campana (10/12/2026)
  ---------------------------------------------------------------------------
  Un almacén para todo el portal: la campana de la cabecera, la hamburguesa
  del teléfono y la fila del menú leen el mismo número. Se pide al servidor
  al montarse la primera pieza, al volver a la app (`visibilitychange`) y
  cuando el service worker avisa de que llegó un aviso (`orum-aviso`). Abrir
  la bandeja lo pone en 0.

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

function escuchar() {
  if (escuchando) return
  escuchando = true
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void refrescarSinVer()
  })
  navigator.serviceWorker?.addEventListener('message', (e: MessageEvent) => {
    if ((e.data as { tipo?: string } | null)?.tipo === EVENTO_SW) void refrescarSinVer()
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
