'use client'

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import { ENTRADA, retardoEntrada } from '@/lib/shared/revelado'
import estilos from './directorio-comercios.module.css'

/*
  LA BÚSQUEDA, MIENTRAS SE ESCRIBE  ·  14/12/2026
  ---------------------------------------------------------------------------
  Encargo: «que sea búsqueda en tiempo real; que no sea necesario darle a la
  lupa». Filtra `PAUSA_MS` después de cada tecla; la lupa y «Buscar» del
  teclado siguen ahí: aplican ya y cierran el teclado del teléfono. Sin
  JavaScript es un GET a esta misma ruta.

  El texto vive aquí: lo escrito nunca espera a que la lista se repinte.
*/

const PAUSA_MS = 120

type Props = {
  base: string
  /** La búsqueda aplicada. Si cambia desde fuera («Ver todos»), se adopta. */
  q: string
  alBuscar: (q: string) => void
  /** Los demás filtros, en campos ocultos: solo cuentan sin JavaScript. */
  children?: ReactNode
}

export function BuscadorDirectorio({ base, q, alBuscar, children }: Props) {
  const [estado, setEstado] = useState({ texto: q, q })
  if (estado.q !== q) setEstado({ texto: estado.texto.trim() === q ? estado.texto : q, q })

  const espera = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(espera.current), [])

  function escribir(texto: string) {
    setEstado((e) => ({ ...e, texto }))
    clearTimeout(espera.current)
    espera.current = setTimeout(() => alBuscar(texto.trim()), PAUSA_MS)
  }

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    clearTimeout(espera.current)
    alBuscar(estado.texto.trim())
    // Cierra el teclado del teléfono: ya se ven los resultados.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }

  return (
    <form
      className={[estilos.buscador, ENTRADA].join(' ')}
      style={retardoEntrada(3)}
      method="get"
      action={base}
      role="search"
      onSubmit={alEnviar}
    >
      <label htmlFor="busqueda-directorio" className="sr-only">
        Buscar comercios. Los resultados cambian mientras escribes.
      </label>
      <input
        id="busqueda-directorio"
        className={estilos.campo}
        type="search"
        name="q"
        value={estado.texto}
        onChange={(e) => escribir(e.target.value)}
        maxLength={80}
        placeholder="Buscar por nombre, categoría o zona"
        autoComplete="off"
        enterKeyHint="search"
      />
      {children}
      <button type="submit" className={estilos.botonBuscar} aria-label="Buscar">
        <Search size={18} aria-hidden="true" />
      </button>
    </form>
  )
}
