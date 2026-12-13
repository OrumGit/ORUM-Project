'use client'

import { useLayoutEffect, useOptimistic, useRef, useState, useTransition } from 'react'
import { ArrowDown, ArrowUp, Star } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { nombreDelLugar, semanaDelPrincipal, type DiasDeUso } from '@/lib/comercios/importancia'
import { ordenTrasMover } from '@/lib/shared/orden'
import { prefiereMovimientoReducido } from '@/lib/shared/motion'
import { ordenarPromociones } from '../../promociones-actions'
import styles from './importancia-beneficios.module.css'

/*
  LA IMPORTANCIA DE LOS BENEFICIOS  ·  13/12/2026
  ---------------------------------------------------------------------------
  Encargo: que el administrador diga cuál es el principal, el secundario y los
  demás. Cada toque se guarda solo (`useOptimistic`: la lista cambia en el
  acto y, si el servidor falla, vuelve y se dice por qué).

  Debajo, QUÉ SE VERÁ CADA DÍA: la regla («el más importante de los que valen
  ese día») no hay que entenderla, se ve.

  Solo se pinta con dos beneficios o más: con uno no hay nada que elegir.
*/

export type BeneficioOrdenable = DiasDeUso & {
  id: number
  titulo: string
  /** Lo que dice la tarjeta: «2x1», «10%», «A $22.900». */
  texto: string
  cuando: string
}

type Boton = 'subir' | 'bajar' | 'principal'

export function ImportanciaBeneficios({
  comercioId,
  beneficios,
  hoy,
  disponible,
}: {
  comercioId: number
  /** Los activos, ya por importancia. */
  beneficios: BeneficioOrdenable[]
  /** 'YYYY-MM-DD', en Colombia. */
  hoy: string
  /** `false` = la migración aún no está aplicada: no hay dónde guardarlo. */
  disponible: boolean
}) {
  const [, iniciar] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')
  const [ids, aplicar] = useOptimistic(
    beneficios.map((b) => b.id),
    (_, nuevo: number[]) => nuevo,
  )
  const porId = new Map(beneficios.map((b) => [b.id, b]))
  const orden = ids.flatMap((id) => porId.get(id) ?? [])
  const semana = semanaDelPrincipal(orden, hoy)
  const siempreIgual = semana.every((d) => d.beneficio === semana[0].beneficio)

  /* Al cambiar el orden, cada fila viaja desde donde estaba (solo
     `transform`) y el foco se queda en el botón que se tocó: al mover su
     fila, el navegador lo soltaba. */
  const lista = useRef<HTMLOListElement>(null)
  const antes = useRef<Map<string, number> | null>(null)
  const foco = useRef<{ id: number; boton: Boton } | null>(null)
  const clave = ids.join()
  useLayoutEffect(() => {
    const filas = Array.from(lista.current?.children ?? []) as HTMLElement[]
    if (lista.current && antes.current && !prefiereMovimientoReducido()) {
      const estilo = getComputedStyle(lista.current)
      for (const fila of filas) {
        const salto = (antes.current.get(fila.dataset.id!) ?? fila.offsetTop) - fila.offsetTop
        if (salto) {
          fila.animate([{ transform: `translateY(${salto}px)` }, { transform: 'none' }], {
            duration: parseFloat(estilo.getPropertyValue('--dur-base')) || 220,
            easing: estilo.getPropertyValue('--ease-out').trim() || 'ease-out',
          })
        }
      }
    }
    antes.current = new Map(filas.map((f) => [f.dataset.id!, f.offsetTop]))
    if (foco.current) {
      const fila = filas.find((f) => f.dataset.id === String(foco.current!.id))
      const botones = Array.from(fila?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])
      ;(botones.find((b) => b.dataset.boton === foco.current!.boton) ?? botones[0])?.focus({ preventScroll: true })
      foco.current = null
    }
  }, [clave])

  function guardar(nuevo: number[] | null, id: number, boton: Boton) {
    if (!nuevo) return
    setError(null)
    foco.current = { id, boton }
    setAviso(`${porId.get(id)?.titulo}: ahora es ${nombreDelLugar(nuevo.indexOf(id)).toLowerCase()}.`)
    iniciar(async () => {
      aplicar(nuevo)
      try {
        const res = await ordenarPromociones(comercioId, nuevo)
        if (res.error) setError(res.error)
      } catch {
        setError('No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.')
      }
    })
  }

  return (
    <div className={styles.tarjeta}>
      <div className={styles.textos}>
        <h3 className={styles.titulo}>Cuál se ve primero</h3>
        <p className={styles.nota}>
          El principal sale en las tarjetas del comercio y de primero en su ficha. El día que no aplique, sale el
          siguiente que sí.
        </p>
      </div>

      <ol ref={lista} className={styles.lista}>
        {orden.map((b, i) => (
          <li key={b.id} data-id={b.id} className={styles.fila} data-principal={i === 0 || undefined}>
            <div className={styles.datos}>
              <span className={styles.lugar}>
                {i === 0 && <Star size={14} aria-hidden="true" className={styles.estrella} />}
                {nombreDelLugar(i)}
              </span>
              <span className={styles.nombre}>
                <strong>{b.texto}</strong> · {b.titulo}
              </span>
              <span className={styles.nota}>{b.cuando}</span>
            </div>
            <div className={styles.acciones}>
              {i > 0 && (
                <Button
                  size="sm"
                  variant="secondary"
                  data-boton="principal"
                  disabled={!disponible}
                  onClick={() => guardar([b.id, ...ids.filter((x) => x !== b.id)], b.id, 'principal')}
                  aria-label={`Hacer principal: ${b.titulo}`}
                >
                  Hacer principal
                </Button>
              )}
              <Button
                iconOnly
                size="sm"
                variant="ghost"
                data-boton="subir"
                disabled={!disponible || i === 0}
                onClick={() => guardar(ordenTrasMover(ids, b.id, -1), b.id, 'subir')}
                aria-label={`Subir ${b.titulo}`}
              >
                <ArrowUp size={16} />
              </Button>
              <Button
                iconOnly
                size="sm"
                variant="ghost"
                data-boton="bajar"
                disabled={!disponible || i === orden.length - 1}
                onClick={() => guardar(ordenTrasMover(ids, b.id, 1), b.id, 'bajar')}
                aria-label={`Bajar ${b.titulo}`}
              >
                <ArrowDown size={16} />
              </Button>
            </div>
          </li>
        ))}
      </ol>
      <p className="sr-only" role="status">
        {aviso}
      </p>

      <div className={styles.vista}>
        <p className={styles.vistaTitulo}>Así se verá en la tarjeta</p>
        {siempreIgual ? (
          <p className={styles.nota}>
            Todos los días: <strong className={styles.valor}>{semana[0].beneficio?.texto}</strong>
          </p>
        ) : (
          <ul className={styles.semana}>
            {semana.map((d) => (
              <li key={d.fecha} className={styles.dia}>
                <span>{d.dia}</span>
                <strong className={styles.valor}>{d.beneficio?.texto}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!disponible && (
        <p className={styles.nota}>
          Para poder ordenarlos, falta aplicar en Supabase la migración 20261213140000_promociones_importancia.sql.
        </p>
      )}
      {error && <Alert tone="danger">{error}</Alert>}
    </div>
  )
}
