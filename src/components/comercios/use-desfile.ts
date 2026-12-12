'use client'

import { useEffect, type RefObject } from 'react'
import { DECELERACION_NORMAL } from '@/lib/shared/motion'
import {
  ESPERA_REANUDAR_MS,
  VELOCIDAD_MINIMA,
  decaer,
  envolver,
  esArrastreLateral,
  esGestoVertical,
  leerDuracionMs,
  velocidadAlSoltar,
  velocidadDePaso,
  type Muestra,
} from '@/lib/comercios/desfile'

/*
  EL DESFILE QUE SE ARRASTRA  ·  (10/12/2026)
  ---------------------------------------------------------------------------
  Hasta hoy la cinta era una animación CSS sin fin. En el teléfono fallaba
  («se traba cuando le doy clic a un logo, no se muestra la información y no
  para la animación»): no hay «apuntar» que la detenga, el logo se movía
  bajo el dedo, y casi todos los que se veían eran COPIAS `inert`, donde un
  toque no hace nada. Ahora la posición la lleva este gancho:

    · Pasa sola, a `--dur-paso-logo` por logo (solo `transform`, un
      `requestAnimationFrame` que se apaga fuera de pantalla y con la
      pestaña oculta).
    · Se ARRASTRA con el dedo o con el ratón, hacia los dos lados, 1:1; al
      soltar sigue con el impulso del gesto y frena como el desplazamiento
      del sistema (`DECELERACION_NORMAL`). La rueda o el panel táctil de lado
      también la mueven. Un gesto vertical se suelta: baja la página
      (`touch-action: pan-y`).
    · Se DETIENE mientras el dedo está encima, al apuntarla con el ratón y
      con un logo enfocado; tras tocarla o soltarla vuelve a pasar sola
      pasados `ESPERA_REANUDAR_MS`.
    · Un arrastre NO abre el comercio: el clic que lo cierra se anula.
    · Con movimiento reducido no pasa sola, pero se puede arrastrar (lo
      mueve la persona, no la página).

  La cinta es la lista dos veces (dos mitades idénticas): `envolver` deja la
  posición en (−mitad, 0] y salir por un lado es entrar por el otro.
*/

type Opciones = {
  /** Con menos de `MINIMO_DESFILE` logos la cinta no se mueve ni se arrastra. */
  activo: boolean
  /** La segunda cinta pasa al revés, para que las dos no se lean como una. */
  inversa: boolean
  /** Logos en cada mitad: la velocidad es «un logo por `--dur-paso-logo`». */
  logosPorMitad: number
}

const PASO_RESPALDO_MS = 3200

export function useDesfile(
  ventanaRef: RefObject<HTMLElement | null>,
  pistaRef: RefObject<HTMLElement | null>,
  { activo, inversa, logosPorMitad }: Opciones,
): void {
  useEffect(() => {
    const ventana = ventanaRef.current
    const pista = pistaRef.current
    if (!activo || !ventana || !pista) return

    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)')

    let mitad = 0
    let velocidadAuto = 0
    let x = 0
    let impulso = 0
    let esperaHasta = 0
    let apuntada = false
    let enfocada = false
    let visible = true
    let marco = 0
    let ultimo = 0

    // El gesto en curso.
    let puntero: number | null = null
    let inicioX = 0
    let inicioY = 0
    let base = 0
    let arrastrando = false
    let anularClic = false
    let muestras: Muestra[] = []

    const pintar = () => {
      pista.style.transform = `translate3d(${x}px, 0, 0)`
    }

    const medir = () => {
      mitad = pista.scrollWidth / 2
      const paso = leerDuracionMs(
        getComputedStyle(pista).getPropertyValue('--dur-paso-logo'),
        PASO_RESPALDO_MS,
      )
      velocidadAuto = velocidadDePaso(mitad, logosPorMitad, paso) * (inversa ? 1 : -1)
      x = envolver(x, mitad)
      pintar()
    }

    const esperar = () => {
      esperaHasta = performance.now() + ESPERA_REANUDAR_MS
    }

    const fotograma = (t: number) => {
      marco = requestAnimationFrame(fotograma)
      // Tras una pausa larga (otra pestaña, fuera de pantalla) no se recupera
      // el tiempo perdido de golpe.
      const dt = Math.min(64, ultimo ? t - ultimo : 16)
      ultimo = t
      if (arrastrando || mitad <= 0) return

      if (impulso !== 0) {
        x = envolver(x + impulso * dt, mitad)
        impulso = decaer(impulso, dt, DECELERACION_NORMAL)
        if (Math.abs(impulso) < VELOCIDAD_MINIMA) {
          impulso = 0
          esperar()
        }
        pintar()
        return
      }

      const quieta = puntero !== null || apuntada || enfocada || reducido.matches || t < esperaHasta
      if (quieta) return
      x = envolver(x + velocidadAuto * dt, mitad)
      pintar()
    }

    const arrancar = () => {
      if (marco || !visible || document.hidden) return
      ultimo = 0
      marco = requestAnimationFrame(fotograma)
    }

    const parar = () => {
      if (marco) cancelAnimationFrame(marco)
      marco = 0
    }

    /* --- El dedo y el ratón ------------------------------------------- */

    const alBajar = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      puntero = e.pointerId
      inicioX = e.clientX
      inicioY = e.clientY
      base = x
      impulso = 0
      arrastrando = false
      anularClic = false
      muestras = []
    }

    const alMover = (e: PointerEvent) => {
      if (e.pointerId !== puntero) return
      const dx = e.clientX - inicioX
      const dy = e.clientY - inicioY

      if (!arrastrando) {
        if (esGestoVertical(dx, dy)) {
          // Baja la página: la cinta no se lo quita.
          puntero = null
          esperar()
          return
        }
        if (!esArrastreLateral(dx, dy)) return
        arrastrando = true
        anularClic = true
        // Arranca desde donde está, sin el salto del umbral.
        base = x - dx
        try {
          ventana.setPointerCapture(e.pointerId)
        } catch {
          // Un puntero que ya se fue: el arrastre sigue sin captura.
        }
        ventana.setAttribute('data-arrastrando', '')
      }

      x = envolver(base + dx, mitad)
      pintar()
      const ahora = performance.now()
      muestras.push({ t: ahora, x: dx })
      if (muestras.length > 20) muestras = muestras.slice(-20)
    }

    const terminar = (e: PointerEvent, conImpulso: boolean) => {
      if (e.pointerId !== puntero) return
      if (arrastrando && conImpulso) impulso = velocidadAlSoltar(muestras, performance.now())
      if (!impulso) esperar()
      puntero = null
      arrastrando = false
      muestras = []
      ventana.removeAttribute('data-arrastrando')
    }

    const alSubir = (e: PointerEvent) => terminar(e, true)
    const alCancelar = (e: PointerEvent) => terminar(e, false)

    // Un arrastre que acaba sobre un logo no lo abre.
    const alClic = (e: MouseEvent) => {
      if (!anularClic) return
      anularClic = false
      e.preventDefault()
      e.stopPropagation()
    }

    // El navegador arrastra enlaces e imágenes por su cuenta: aquí no.
    const alArrastrarNativo = (e: DragEvent) => e.preventDefault()

    const alEntrar = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') apuntada = true
    }
    const alSalir = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      apuntada = false
      esperaHasta = 0
    }

    // La rueda o el panel táctil DE LADO (o Mayús + rueda) la mueven; la rueda
    // normal sigue bajando la página.
    const alRueda = (e: WheelEvent) => {
      const lado = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0
      if (!lado) return
      e.preventDefault()
      impulso = 0
      x = envolver(x - lado, mitad)
      pintar()
      esperar()
    }

    /* --- El teclado ----------------------------------------------------- */

    // Solo cuenta el foco del TECLADO: tocar o pulsar un logo también lo
    // enfoca, y eso no debe dejar la cinta quieta ni recolocarla de un salto.
    const conTeclado = (el: Element) => {
      try {
        return el.matches(':focus-visible')
      } catch {
        return false
      }
    }

    const alEnfocar = (e: FocusEvent) => {
      if (!(e.target instanceof Element) || !conTeclado(e.target)) return
      enfocada = true
      // El navegador desplaza la ventana para enseñar lo enfocado; aquí la
      // posición la lleva la cinta.
      ventana.scrollLeft = 0
      const logo = (e.target as HTMLElement).closest('li')
      if (!logo) return
      const izquierda = logo.offsetLeft + x
      const derecha = izquierda + logo.offsetWidth
      if (izquierda < 0 || derecha > ventana.clientWidth) {
        x = envolver(-logo.offsetLeft + (ventana.clientWidth - logo.offsetWidth) / 2, mitad)
        pintar()
      }
    }

    const alDesenfocar = (e: FocusEvent) => {
      enfocada = ventana.contains(e.relatedTarget as Node | null)
      if (!enfocada) esperar()
    }

    /* --- Cuándo corre ---------------------------------------------------- */

    const alCambiarVisibilidad = () => (document.hidden ? parar() : arrancar())

    const observador =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(([entrada]) => {
            visible = entrada?.isIntersecting ?? true
            if (visible) arrancar()
            else parar()
          })
        : null
    observador?.observe(ventana)

    const medidas = typeof ResizeObserver === 'function' ? new ResizeObserver(medir) : null
    medidas?.observe(pista)
    medidas?.observe(ventana)

    ventana.addEventListener('pointerdown', alBajar)
    ventana.addEventListener('pointermove', alMover)
    ventana.addEventListener('pointerup', alSubir)
    ventana.addEventListener('pointercancel', alCancelar)
    ventana.addEventListener('pointerenter', alEntrar)
    ventana.addEventListener('pointerleave', alSalir)
    ventana.addEventListener('click', alClic, true)
    ventana.addEventListener('dragstart', alArrastrarNativo)
    ventana.addEventListener('wheel', alRueda, { passive: false })
    ventana.addEventListener('focusin', alEnfocar)
    ventana.addEventListener('focusout', alDesenfocar)
    document.addEventListener('visibilitychange', alCambiarVisibilidad)

    medir()
    arrancar()

    return () => {
      parar()
      observador?.disconnect()
      medidas?.disconnect()
      ventana.removeEventListener('pointerdown', alBajar)
      ventana.removeEventListener('pointermove', alMover)
      ventana.removeEventListener('pointerup', alSubir)
      ventana.removeEventListener('pointercancel', alCancelar)
      ventana.removeEventListener('pointerenter', alEntrar)
      ventana.removeEventListener('pointerleave', alSalir)
      ventana.removeEventListener('click', alClic, true)
      ventana.removeEventListener('dragstart', alArrastrarNativo)
      ventana.removeEventListener('wheel', alRueda)
      ventana.removeEventListener('focusin', alEnfocar)
      ventana.removeEventListener('focusout', alDesenfocar)
      document.removeEventListener('visibilitychange', alCambiarVisibilidad)
      ventana.removeAttribute('data-arrastrando')
      pista.style.transform = ''
    }
  }, [ventanaRef, pistaRef, activo, inversa, logosPorMitad])
}
