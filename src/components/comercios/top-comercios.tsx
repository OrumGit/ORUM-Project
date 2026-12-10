'use client'

import Link from 'next/link'
import { useId, useRef } from 'react'
import { Star, Store } from 'lucide-react'
import { ComercioLogo } from '@/components/ui/comercio-logo'
import { TituloSeccion } from '@/components/ui/titulo-seccion'
import {
  MINIMO_DESFILE,
  repeticionesDesfile,
  type ItemTop,
  type TopComercios,
} from '@/lib/comercios/top-comercios'
import styles from './top-comercios.module.css'
import { useDesfile } from './use-desfile'

/*
  COMERCIOS DESTACADOS  ·  Inicio del socio
  ---------------------------------------------------------------------------
  29/10/2026 nació como un «Top» con pestañas y posiciones; el 12/11/2026 el
  propietario lo cambió: «no me gusta el diseño, ni que sea un top; como un
  carrusel, que vayan pasando los logos, para no tener preferencias; pero
  que sí sean los 5 más vendidos, y lo mismo con los más calificados;
  podría ser únicamente el logo».

  Lo que hay:
    · UNA CINTA DE LOGOS POR LISTA que pasa sola, despacio: «Donde más se usa
      ORUM» (los cinco con más ventas del mes) y «Los mejor calificados» (los
      cinco con mejor promedio, desde 3 reseñas). Una lista vacía no pinta su
      cinta; hoy nadie llega a 3 reseñas y solo se ve la primera.
    · SIN ORDEN NI NÚMEROS: las listas llegan mezcladas del servidor
      (`mezclarTop`) y no se pinta posición, ventas ni estrellas.
    · SOLO EL LOGO. El nombre lo dice el enlace (lector de pantalla) y un
      rótulo que aparece al apuntar o enfocar; tocarlo abre la ficha.

  El movimiento (10/12/2026, `use-desfile.ts`): pasa sola, despacio, y
  además SE ARRASTRA con el dedo o el ratón hacia los dos lados, con
  impulso al soltar («que el usuario pueda desplazarlo con el dedo para
  adelante o atrás, igual en el PC con el mouse»). Se detiene con el dedo
  encima, al apuntarla o con un logo enfocado con el teclado, y vuelve a
  pasar al rato. SIN botón de pausa: el propietario no lo quiso
  (12/11/2026), a sabiendas de WCAG 2.2.2; arrastrarla y apuntarla la
  paran. Con movimiento reducido no pasa sola, pero se arrastra. Con menos
  de 3 logos no se mueve.

  Accesibilidad: el primer juego de logos es el real (enlaces con nombre);
  las repeticiones son `aria-hidden` y salen del tabulador
  (`tabIndex={-1}`), así el lector y el teclado recorren cinco logos, no
  cuarenta. NO son `inert`: un toque sobre una copia tiene que abrir su
  comercio, y en el teléfono casi todos los logos que se ven son copias
  (con `inert` el toque no hacía nada, 10/12/2026).
*/

type Cinta = {
  clave: 'ventas' | 'calificados'
  titulo: string
  Icono: typeof Store
  items: ItemTop[]
}

export function TopComerciosSocio({ top }: { top: TopComercios }) {
  const titulo = useId()

  const cintas: Cinta[] = [
    { clave: 'ventas' as const, titulo: 'Donde más se usa ORUM', Icono: Store, items: top.ventas },
    { clave: 'calificados' as const, titulo: 'Los mejor calificados', Icono: Star, items: top.calificados },
  ].filter((c) => c.items.length > 0)

  return (
    <section className={styles.destacados} aria-labelledby={titulo}>
      <div className={styles.cabecera}>
        <div className={styles.textosCabecera}>
          <TituloSeccion id={titulo} como="h2" tamano="bloque" texto="Comercios destacados" />
          <p className={styles.bajada}>Los que más disfrutan los socios este mes.</p>
        </div>
      </div>

      {cintas.map((cinta, i) => (
        <CintaLogos
          key={cinta.clave}
          cinta={cinta}
          inversa={i % 2 === 1}
        />
      ))}
    </section>
  )
}

function CintaLogos({ cinta, inversa }: { cinta: Cinta; inversa: boolean }) {
  const rotulo = useId()
  const { items, Icono } = cinta
  const mueve = items.length >= MINIMO_DESFILE
  // Las dos mitades idénticas de la cinta; la primera repetición de la
  // primera mitad es la única que se lee y se tabula.
  const repeticiones = mueve ? repeticionesDesfile(items.length) * 2 : 1
  const juegos = Array.from({ length: repeticiones }, (_, j) => j)
  const ventana = useRef<HTMLDivElement>(null)
  const pista = useRef<HTMLUListElement>(null)
  useDesfile(ventana, pista, {
    activo: mueve,
    inversa,
    logosPorMitad: (repeticiones * items.length) / 2,
  })

  return (
    <div className={styles.bloqueCinta}>
      <p id={rotulo} className={styles.rotuloCinta}>
        <Icono size={14} aria-hidden="true" />
        {cinta.titulo}
      </p>
      <div ref={ventana} className={styles.ventana} data-mueve={mueve || undefined}>
        <ul ref={pista} className={styles.pista} aria-labelledby={rotulo}>
          {juegos.flatMap((juego) =>
            items.map((item) => {
              const copia = juego > 0
              return (
                <li
                  key={`${juego}-${item.comercioId}`}
                  className={styles.logo}
                  data-copia={copia || undefined}
                  aria-hidden={copia || undefined}
                >
                  <Link
                    href={`/miembros/comercios/${item.comercioId}`}
                    className={styles.enlace}
                    aria-label={item.nombre}
                    tabIndex={copia ? -1 : undefined}
                    draggable={false}
                  >
                    <ComercioLogo logoUrl={item.logoUrl} nombre={item.nombre} />
                    <span className={styles.nombre} aria-hidden="true">
                      {item.nombre}
                    </span>
                  </Link>
                </li>
              )
            }),
          )}
        </ul>
      </div>
    </div>
  )
}
