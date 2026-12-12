'use client'

import { useCallback } from 'react'

/*
  EL DESVANECIDO NO SE QUEDA PEGADO  ·  04/12/2026
  ---------------------------------------------------------------------------
  Reportado en «Crear usuario»: tras crear el usuario, el primer aviso salía
  con la parte de arriba borrada. El formulario era largo y se había bajado
  hasta «Crear usuario»; el acuse que lo sustituye cabe entero, y Chrome
  dejaba la máscara de `[data-desvanece]` (`globals.css`) con el último valor
  que tuvo: la línea de tiempo del desplazamiento pasa a INACTIVA (ya no hay
  recorrido), su `currentTime` es `null`, y aun así el efecto sigue aplicado.

  La salida es volver a crear las dos animaciones cuando el contenedor se
  queda sin recorrido: se quita el atributo y se pone otra vez. Con
  recorrido no hace falta (desplazar ya las mueve) y no se toca nada.
  Se usa como `ref` del contenedor (una función con limpieza, de React 19:
  sirve aunque el cuerpo se monte después que la ventana). Es el contenedor
  el que se observa: cuando su contenido deja de
  desbordarlo, encoge, y eso es lo que avisa `ResizeObserver`.
*/
export function useDesvanecidoVivo(): (el: HTMLElement | null) => (() => void) | undefined {
  return useCallback((el: HTMLElement | null) => {
    if (!el || typeof ResizeObserver === 'undefined') return undefined

    const observador = new ResizeObserver(() => {
      if (el.scrollHeight > el.clientHeight + 1) return
      el.removeAttribute('data-desvanece')
      void el.offsetWidth // obliga a recalcular sin la regla antes de reponerla
      el.setAttribute('data-desvanece', '')
    })
    observador.observe(el)
    return () => observador.disconnect()
  }, [])
}
