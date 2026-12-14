'use client'

import { useEffect, useRef } from 'react'
import { Check, WifiOff } from 'lucide-react'
import { Spinner } from '@/components/ui/spinner'
import { comprobarConexion, useConexion } from '@/lib/shared/conexion'
import styles from './aviso-conexion.module.css'

/*
  EL AVISO DE LA CONEXIÓN  ·  14/12/2026
  ---------------------------------------------------------------------------
  Encargo: «siempre que no haya conexión o esté lenta, que no se vea trabado;
  que el aplicativo dé respuesta». Una píldora abajo, en los cuatro portales:
  sin conexión (fija mientras dure), lenta (algo que la persona pidió lleva
  5 s; ver `lib/shared/conexion.ts`) y recuperada (3 s).

  · SIN CONEXIÓN, tocar un enlace a otra página NO navega: Next recargaría y
    se perdería la pantalla que sí se tenía. La píldora se sacude.
  · Va en la capa superior (`popover`) para verse también con una ventana
    abierta, que es justo cuando se está enviando un formulario.
  · Sin botones: con una ventana abierta, lo de fuera no se puede pulsar.
*/

const TEXTOS = {
  'sin-conexion': 'Sin conexión a internet',
  lenta: 'Conexión lenta. Seguimos cargando…',
  volvio: 'Ya hay conexión',
} as const

export function AvisoConexion() {
  const estado = useConexion()
  const pildora = useRef<HTMLDivElement>(null)

  // A la capa superior cada vez que cambia: la última en entrar queda encima.
  useEffect(() => {
    const el = pildora.current
    if (!el || estado === 'bien') return
    // En un navegador sin capa superior queda como una capa fija normal.
    if (!('popover' in HTMLElement.prototype) || document.documentElement.hasAttribute('data-sin-popover')) return
    el.popover = 'manual'
    el.showPopover()
    return () => {
      if (el.matches(':popover-open')) el.hidePopover()
    }
  }, [estado])

  useEffect(() => {
    if (estado !== 'sin-conexion') return
    const insistir = () => {
      comprobarConexion()
      const el = pildora.current
      if (!el) return
      el.removeAttribute('data-insiste')
      void el.offsetWidth // reinicia la sacudida
      el.setAttribute('data-insiste', '')
    }
    const alPulsar = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const enlace = e.target instanceof Element ? e.target.closest('a[href]') : null
      if (!(enlace instanceof HTMLAnchorElement) || enlace.target === '_blank') return
      const destino = new URL(enlace.href, location.href)
      // Los filtros y las anclas de esta misma página funcionan sin red.
      if (destino.origin !== location.origin || destino.pathname === location.pathname) return
      e.preventDefault()
      insistir()
    }
    // Los formularios de un botón (`BotonEnviar`); los demás dicen su fallo.
    const alEnviar = (e: SubmitEvent) => {
      if (!(e.target instanceof HTMLFormElement) || !e.target.hasAttribute('data-directo')) return
      e.preventDefault()
      e.stopPropagation()
      insistir()
    }
    document.addEventListener('click', alPulsar, true)
    document.addEventListener('submit', alEnviar, true)
    return () => {
      document.removeEventListener('click', alPulsar, true)
      document.removeEventListener('submit', alEnviar, true)
    }
  }, [estado])

  return (
    // La zona viva existe siempre: si no, el lector no anuncia la primera vez.
    <div role="status" data-theme="light">
      {estado !== 'bien' && (
        <div ref={pildora} className={styles.pildora} data-estado={estado}>
          <span className={styles.icono} aria-hidden="true">
            {estado === 'sin-conexion' && <WifiOff size={18} />}
            {estado === 'lenta' && <Spinner size="sm" label={null} />}
            {estado === 'volvio' && <Check size={18} />}
          </span>
          {TEXTOS[estado]}
        </div>
      )}
    </div>
  )
}
