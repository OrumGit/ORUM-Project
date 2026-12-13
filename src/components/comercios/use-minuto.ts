'use client'

import { useSyncExternalStore } from 'react'

/*
  El minuto actual, para lo que dice «ahora»: el horario de una sede y si un
  beneficio aplica. Las fichas salen de caché, así que lo de «ahora» se
  calcula en el navegador. `null` en el servidor y en la hidratación: no hay
  desajuste ni parpadeo, el estado aparece al montar.
*/

/*
  Avisa JUSTO al cambiar el minuto, no cada 60 s desde que se montó (iba
  hasta un minuto tarde). Y al VOLVER a la app (12/12/2026): en segundo plano
  el teléfono duerme los temporizadores, y la pantalla seguía un rato con la
  hora de cuando se dejó. `pageshow` cubre la página que sale de la memoria
  del navegador con «atrás».
*/
function suscribirAlMinuto(avisar: () => void) {
  let id = 0
  const programar = () => {
    window.clearTimeout(id)
    id = window.setTimeout(alCambiar, 60_000 - (Date.now() % 60_000) + 20)
  }
  function alCambiar() {
    avisar()
    programar()
  }
  const alVolver = () => {
    if (document.visibilityState === 'visible') alCambiar()
  }
  programar()
  document.addEventListener('visibilitychange', alVolver)
  window.addEventListener('pageshow', alVolver)
  return () => {
    window.clearTimeout(id)
    document.removeEventListener('visibilitychange', alVolver)
    window.removeEventListener('pageshow', alVolver)
  }
}

/** Estable dentro del minuto: React solo repinta al cambiar. */
const minutoActual = () => Math.floor(Date.now() / 60_000)
const enServidor = () => null

/** El instante de este minuto, o `null` mientras no se sepa (servidor). */
export function useInstanteAlMinuto(): Date | null {
  const minuto = useSyncExternalStore(suscribirAlMinuto, minutoActual, enServidor)
  return minuto === null ? null : new Date(minuto * 60_000)
}
