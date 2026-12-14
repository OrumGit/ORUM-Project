'use client'

import { useEffect, useRef } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { empezarEspera } from '@/lib/shared/conexion'
import { alNavegar } from '@/lib/shared/navegacion'
import styles from './route-progress.module.css'

/*
  Barra fina de progreso de navegación.

  En TODO el sitio desde el 14/12/2026 (antes, solo el panel): la monta el
  layout raíz. El inicio lo dice Next (`lib/shared/navegacion.ts`: enlaces,
  `router.push` y redirecciones) y el final, el cambio de ruta.

  Todo el estado vive en refs y se escribe directamente en el DOM: la barra se
  actualiza varias veces por segundo y no hay ninguna razón para que eso
  provoque re-renders de React. Es además el uso correcto de un efecto —
  sincronizar un sistema externo, el DOM, con lo que ocurre en la app.
*/

/** Por debajo de esto la navegación ya terminó; enseñar la barra sería ruido. */
const UMBRAL_MS = 120
const MAXIMO_MS = 30_000

export function RouteProgress() {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const barraRef = useRef<HTMLDivElement>(null)
  const progresoRef = useRef<HTMLDivElement>(null)

  const retardo = useRef<ReturnType<typeof setTimeout> | null>(null)
  const avance = useRef<ReturnType<typeof setInterval> | null>(null)
  const ocultado = useRef<ReturnType<typeof setTimeout> | null>(null)
  const ancho = useRef(0)
  /** Dice al aviso de conexión que la navegación terminó. */
  const terminar = useRef<(() => void) | null>(null)

  useEffect(() => {
    const pintar = () => {
      if (progresoRef.current)
        progresoRef.current.style.setProperty('--avance', String(ancho.current / 100))
    }

    const detenerTemporizadores = () => {
      if (retardo.current) clearTimeout(retardo.current)
      if (avance.current) clearInterval(avance.current)
      if (ocultado.current) clearTimeout(ocultado.current)
      retardo.current = null
      avance.current = null
      ocultado.current = null
    }

    const empezar = () => {
      detenerTemporizadores()
      terminar.current?.()
      terminar.current = empezarEspera()

      retardo.current = setTimeout(() => {
        barraRef.current?.setAttribute('data-visible', 'true')
        ancho.current = 12
        pintar()

        // Avance asintótico hacia el 90%: no sabemos cuánto falta, así que la
        // barra nunca llega sola al final. El 100% lo pone la llegada real.
        avance.current = setInterval(() => {
          ancho.current += (90 - ancho.current) * 0.18
          pintar()
        }, 240)

        // Una navegación que se canceló no deja la barra puesta para siempre.
        ocultado.current = setTimeout(() => {
          detenerTemporizadores()
          terminar.current?.()
          barraRef.current?.setAttribute('data-visible', 'false')
        }, MAXIMO_MS)
      }, UMBRAL_MS)
    }

    const dejar = alNavegar(empezar)
    return () => {
      dejar()
      detenerTemporizadores()
      terminar.current?.()
    }
  }, [])

  // La ruta cambió: la navegación terminó.
  useEffect(() => {
    terminar.current?.()
    terminar.current = null
    if (retardo.current) clearTimeout(retardo.current)
    if (avance.current) clearInterval(avance.current)
    if (ocultado.current) clearTimeout(ocultado.current)
    retardo.current = null
    avance.current = null

    const barra = barraRef.current
    const progreso = progresoRef.current
    if (!barra || !progreso) return

    // Si nunca llegó a mostrarse, no hay nada que rematar.
    if (barra.getAttribute('data-visible') !== 'true') return

    ancho.current = 100
    progreso.style.setProperty('--avance', '1')

    ocultado.current = setTimeout(() => {
      barra.setAttribute('data-visible', 'false')
      // Se reinicia tras el desvanecido para que no se vea rebobinar.
      ocultado.current = setTimeout(() => {
        ancho.current = 0
        progreso.style.setProperty('--avance', '0')
      }, 200)
    }, 220)

    return () => {
      if (ocultado.current) clearTimeout(ocultado.current)
    }
  }, [pathname, searchParams])

  return (
    <div ref={barraRef} className={styles.barra} data-visible="false" aria-hidden="true">
      <div ref={progresoRef} className={styles.progreso} />
    </div>
  )
}
