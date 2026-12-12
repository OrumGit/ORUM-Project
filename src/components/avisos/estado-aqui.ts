'use client'

import { useSyncExternalStore } from 'react'
import { avisosEnEsteAparato, esTelefono, permisoActual, suscripcionActual } from './push-cliente'

/*
  ¿ESTE TELÉFONO RECIBE AVISOS?  ·  el puntico de la campana (10/12/2026)
  ---------------------------------------------------------------------------
  Encargo: «ya se activaron, pero no se evidencian muy bien». La campana (y
  la fila del menú del teléfono) llevan un punto dorado cuando ESTE teléfono
  está suscrito: permiso concedido y suscripción viva. Lo sabe solo el
  navegador, así que es un almacén externo (`useSyncExternalStore`): el
  servidor pinta sin punto (`null`) y el navegador lo pone al leerlo.
  Quien enciende o apaga los avisos llama a `refrescarAvisosAqui()`.
*/

let activos: boolean | null = null
let leyendo = false
const oyentes = new Set<() => void>()

function avisar() {
  for (const oyente of oyentes) oyente()
}

export async function refrescarAvisosAqui(): Promise<void> {
  if (leyendo) return
  leyendo = true
  try {
    const ahora =
      avisosEnEsteAparato() && permisoActual() === 'granted' ? (await suscripcionActual()) !== null : false
    if (ahora !== activos) {
      activos = ahora
      avisar()
    }
  } finally {
    leyendo = false
  }
}

function suscribirse(oyente: () => void) {
  oyentes.add(oyente)
  if (activos === null) void refrescarAvisosAqui()
  return () => {
    oyentes.delete(oyente)
  }
}

const sinCambios = () => () => {}

/**
 * ¿Es un teléfono? Los avisos solo se OFRECEN ahí (10/12/2026). El servidor
 * no lo sabe y pinta `false`: lo que depende de esto aparece al hidratar.
 */
export function useEnTelefono(): boolean {
  return useSyncExternalStore(sinCambios, esTelefono, () => false)
}

/** `true` si este teléfono recibe avisos; `null` mientras no se sabe. */
export function useAvisosActivosAqui(): boolean | null {
  return useSyncExternalStore(
    suscribirse,
    () => activos,
    () => null,
  )
}
