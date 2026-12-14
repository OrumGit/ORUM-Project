'use client'

import { useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import { Ampliable } from '@/components/ui/visor-imagenes'
import { avanceGaleria, fotoAlSoltar } from '@/lib/comercios/galeria'
import type { FotoFicha } from './ficha-comercio'
import estilos from './galeria-ficha.module.css'
import { foto as fotoReducida } from '@/lib/imagenes/miniatura'

/*
  LAS FOTOS DE LA FICHA  ·  13/12/2026
  ---------------------------------------------------------------------------
  «Añade un efecto para los móviles: cuando el comercio tenga muchas imágenes,
  que pueda desplazar a los lados».

    · 1 foto: entera de ancho. 2: una al lado de la otra.
    · 3 o más, en el teléfono: una tira que llega a los bordes, con la
      siguiente asomando. Al deslizar, cada foto llega creciendo y su imagen
      se mueve un poco dentro del marco (solo CSS, `animation-timeline`; donde
      no existe, la tira se desliza igual sin el efecto). Debajo, una línea
      dorada que avanza y «2 de 7».
    · En el ordenador, dos fotos bajo la principal y «+5» sobre la segunda.

  El desplazamiento es el nativo: con el dedo no hay nada nuestro en medio.
  Con ratón se puede arrastrar, y por eso un arrastre no abre la foto.
  Tocar una la abre en grande (`VisorImagenes`), donde están TODAS.
*/

/** Cuánto hay que mover el ratón para que sea un arrastre y no un clic. */
const UMBRAL = 6

export function GaleriaFicha({ fotos, inicio }: { fotos: FotoFicha[]; inicio: number }) {
  const tira = useRef<HTMLUListElement>(null)
  const linea = useRef<HTMLSpanElement>(null)
  const gesto = useRef<{ x: number; desde: number; movido: boolean } | null>(null)
  const arrastro = useRef(false)
  const [actual, setActual] = useState(1)
  const total = fotos.length
  const enTira = total > 2

  function alDesplazar() {
    const el = tira.current
    if (!el) return
    const { numero, escala } = avanceGaleria(el.scrollLeft, el.scrollWidth - el.clientWidth, total)
    if (linea.current) linea.current.style.transform = `scaleX(${escala})`
    setActual(numero)
  }

  function alApretar(e: PointerEvent<HTMLUListElement>) {
    arrastro.current = false
    if (e.pointerType !== 'mouse' || e.button !== 0 || !enTira) return
    gesto.current = { x: e.clientX, desde: e.currentTarget.scrollLeft, movido: false }
  }

  function alMover(e: PointerEvent<HTMLUListElement>) {
    const g = gesto.current
    if (!g) return
    const dx = e.clientX - g.x
    if (!g.movido) {
      if (Math.abs(dx) < UMBRAL) return
      g.movido = true
      arrastro.current = true
      // Solo al confirmar el arrastre: capturar antes se llevaría el clic.
      e.currentTarget.setPointerCapture(e.pointerId)
      e.currentTarget.dataset.arrastrando = ''
    }
    e.currentTarget.scrollLeft = g.desde - dx
  }

  function alSoltar(e: PointerEvent<HTMLUListElement>) {
    const g = gesto.current
    gesto.current = null
    if (!g?.movido) return
    const el = e.currentTarget
    const [a, b] = [el.children[0], el.children[1]] as HTMLElement[]
    const paso = b.offsetLeft - a.offsetLeft
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({
      left: fotoAlSoltar(g.desde, el.scrollLeft, paso) * paso,
      behavior: reducido ? 'auto' : 'smooth',
    })
    // El imán vuelve cuando ya llegó: puesto antes, daría un tirón.
    window.setTimeout(() => {
      if (!gesto.current) delete el.dataset.arrastrando
    }, 450)
  }

  /** El clic que cierra un arrastre no abre la foto. */
  function alPulsar(e: MouseEvent) {
    if (!arrastro.current) return
    arrastro.current = false
    e.preventDefault()
    e.stopPropagation()
  }

  if (total === 0) return null

  return (
    <div className={estilos.galeria} data-cuantas={enTira ? 'muchas' : total}>
      <ul
        ref={tira}
        className={estilos.tira}
        aria-label="Fotos del comercio"
        onScroll={enTira ? alDesplazar : undefined}
        onPointerDown={alApretar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
        onClickCapture={alPulsar}
      >
        {fotos.map((foto, i) => (
          <li key={foto.url} className={estilos.foto}>
            <Ampliable indice={inicio + i} etiqueta={`Ampliar foto ${i + 1} de ${total}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- URL externa arbitraria, no un asset local */}
              <img
                {...fotoReducida(foto.url, total === 1 ? 'grande' : 'mediana')}
                alt={foto.alt}
                className={estilos.imagen}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            </Ampliable>
            {/* Solo en el ordenador, donde se ven dos. */}
            {i === 1 && enTira && (
              <span className={estilos.resto} aria-hidden="true">
                +{total - 2}
              </span>
            )}
          </li>
        ))}
      </ul>

      {enTira && (
        <div className={estilos.avance} aria-hidden="true">
          <span className={estilos.carril}>
            <span ref={linea} className={estilos.linea} style={{ '--inicio': 1 / total } as CSSProperties} />
          </span>
          <span className={estilos.cuenta}>
            {actual} de {total}
          </span>
        </div>
      )}
    </div>
  )
}
