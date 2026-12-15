'use client'

import { useId, useRef, useState, type ReactNode } from 'react'
import { CalendarDays, ChevronDown, ChevronUp } from 'lucide-react'
import { sinCortarHoras, ahoraEnBogota, type HorarioSucursal } from '@/lib/comercios/horario'
import type { BeneficioSocio } from '@/lib/comercios/beneficios-ficha'
import {
  armarSemana,
  avisoTerminados,
  contarBeneficios,
  estadoHoy,
  horasDelDia,
  lineasCuando,
  listaCondiciones,
  partirValor,
  tituloDia,
  todosLosDiasIguales,
  tonoDeHoy,
  tonoDeOtroDia,
  vuelta,
  type EstadoBeneficio,
  type TonoBeneficio,
} from '@/lib/comercios/semana-beneficios'
import { useInstanteAlMinuto } from './use-minuto'
import estilos from './beneficios-socio.module.css'

/*
  LOS BENEFICIOS DE LA FICHA, POR DÍAS  ·  13/12/2026
  ---------------------------------------------------------------------------
  Diseño aprobado por el propietario en el lienzo «Opciones para los
  beneficios de la ficha» (opción G, mejorada), para el Portal de Miembros y
  para el Portal Público:

    Tus beneficios
    ¿Qué día vas?
    ┌──────────────────────────────────────────┐
    │ Hoy  Dom  Lun  Mar  Mié  Jue  Vie        │  ← abre SIEMPRE en hoy
    │ (12)  13   14   15   16   17   18        │
    ├──────────────────────────────────────────┤
    │ Hoy, sábado · 3 beneficios               │
    │ 20% de descuento                         │
    │ Bebidas                                  │
    │ ● Disponible ahora                       │
    │ Ver más ⌄                                │
    └──────────────────────────────────────────┘

    · Cerrado, cada beneficio dice el valor, en qué y si se puede usar; el
      resto (descripción, días, condiciones) está en «Ver más». Un título
      larguísimo se corta a dos líneas y entero al abrir.
    · Sin días que elegir (todos iguales) no hay tira.
    · Fuera de hora no es una mala noticia: dice cuándo vuelve, nunca en rojo.

  Qué vale cada día y qué se dice lo decide `lib/comercios/semana-beneficios.ts`
  (puro y probado), que mira también el horario del local.

  De cliente porque «hoy» y «ahora» los pone el navegador: la ficha pública
  se guarda cinco minutos. `fecha` es el hoy del servidor, para que la primera
  pintura ya traiga los días; el estado de cada uno aparece al montar.
*/

export type { BeneficioSocio }

function Beneficio({
  beneficio,
  estado,
  texto,
  tono,
  conCuando = false,
}: {
  beneficio: BeneficioSocio
  /** Sin días (`todos`): en vez de «Disponible ahora», cuándo vale, siempre a la vista. */
  conCuando?: boolean
  estado: EstadoBeneficio | null
  /** Lo que dice la línea de abajo; `null` mientras no se sepa la hora. */
  texto: string | null
  /** De qué color va esa línea. */
  tono: TonoBeneficio | undefined
}) {
  const { cifra, resto } = partirValor(beneficio.valor)
  const condiciones = listaCondiciones(beneficio.restricciones)
  const detalles = useRef<HTMLDetailsElement>(null)
  const lineas = lineasCuando(beneficio.cuando)

  /* El botón desaparece al cerrar: el foco vuelve al beneficio, y la pantalla
     también si su principio había quedado arriba. */
  const cerrar = () => {
    const d = detalles.current
    if (!d) return
    d.open = false
    const resumen = d.querySelector('summary')
    resumen?.focus({ preventScroll: true })
    resumen?.scrollIntoView({ block: 'nearest' })
  }

  /* Lo que se ve siempre: el valor, en qué y cuándo (o si vale ahora). */
  const cabeza = (
    <>
      <span className={estilos.valor}>
        {cifra}
        {resto && (
          <>
            {' '}
            <em className={estilos.valorResto}>{resto}</em>
          </>
        )}
      </span>
      {beneficio.asunto && (
        <span className={estilos.asunto}>
          <span className="sr-only">: </span>
          {beneficio.asunto}
        </span>
      )}
      {conCuando ? (
        <span className={`${estilos.cuando} ${estilos.cuandoResumen}`}>
          <CalendarDays size={16} aria-hidden="true" className={estilos.cuandoIcono} />
          <span className={estilos.cuandoLineas}>
            {lineas.map((l) => (
              <span key={l}>{sinCortarHoras(l)}</span>
            ))}
          </span>
        </span>
      ) : (
        <span className={estilos.estado} data-tono={tono}>
          {texto && (
            <>
              <span className={estilos.punto} aria-hidden="true" />
              <span>{sinCortarHoras(texto)}</span>
            </>
          )}
        </span>
      )}
    </>
  )

  /* Sin nada más que contar, no hay «Ver más» que abra un hueco. */
  if (conCuando && !beneficio.descripcion && condiciones.length === 0) {
    return (
      <li className={estilos.beneficio}>
        <div className={`${estilos.resumen} ${estilos.quieto}`}>{cabeza}</div>
      </li>
    )
  }

  return (
    <li className={estilos.beneficio}>
      <details ref={detalles} className={estilos.detalles}>
        <summary className={estilos.resumen}>
          {cabeza}
          {/* SIEMPRE en su renglón, al final y alineado con los textos: al lado
              del estado, unas veces cabía y otras caía suelto. Abierto se
              esconde y «Ver menos» queda al final de todo. El estado
              abierto/cerrado ya lo dice el propio `<summary>`. */}
          <span className={`${estilos.mas} ${estilos.verMas}`} aria-hidden="true">
            Ver más
            <ChevronDown size={15} className={estilos.masIcono} />
          </span>
        </summary>

        <div className={estilos.contenido}>
          {beneficio.descripcion && <p className={estilos.descripcion}>{beneficio.descripcion}</p>}

          {!conCuando && (
            <div className={estilos.cuando}>
              <CalendarDays size={16} aria-hidden="true" className={estilos.cuandoIcono} />
              <div className={estilos.cuandoLineas}>
                {lineas.map((l) => (
                  <p key={l}>{sinCortarHoras(l)}</p>
                ))}
                {estado?.localCerrado && <p className={estilos.terminado}>El local está cerrado ahora.</p>}
                {estado?.tipo === 'otro_dia' && <p className={estilos.terminado}>Por hoy ya terminó.</p>}
              </div>
            </div>
          )}

          {condiciones.length > 0 && (
            <div className={estilos.condiciones}>
              <p className={estilos.condicionesRotulo}>Condiciones</p>
              <ul className={estilos.condicionesLista}>
                {condiciones.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          <button type="button" className={`${estilos.mas} ${estilos.verMenos}`} onClick={cerrar}>
            Ver menos
            <span className="sr-only"> de {beneficio.asunto || beneficio.valor}</span>
            <ChevronUp size={15} aria-hidden="true" className={estilos.masIcono} />
          </button>
        </div>
      </details>
    </li>
  )
}

export function BeneficiosSocio({
  titulo,
  beneficios,
  horarios,
  fecha: fechaServidor,
  vacio,
  pie,
  todos = false,
}: {
  /** «Tus beneficios»: la última palabra va en cursiva dorada. */
  titulo: string
  beneficios: BeneficioSocio[]
  /** El horario de cada sede del comercio (`[]` = esa sede no lo tiene cargado). */
  horarios: readonly HorarioSucursal[]
  /** Hoy en Colombia según el servidor ('YYYY-MM-DD'). */
  fecha: string
  /** Qué decir si el comercio no tiene ninguno. */
  vacio: string
  /** Debajo de la tarjeta («Hazte socio para usarlo», en el Portal Público). */
  pie?: ReactNode
  /**
   * TODOS a la vez, sin la tira de días ni «Disponible ahora» (15/12/2026,
   * Portal Público: «que se muestren todos los beneficios sin importar el día;
   * para los posibles compradores de la membresía»). Cada uno dice qué días y
   * horas vale.
   */
  todos?: boolean
}) {
  const idTitulo = useId()
  const instante = useInstanteAlMinuto()
  const [elegido, setElegido] = useState(0)
  const botones = useRef<(HTMLButtonElement | null)[]>([])

  const hoy = instante ? ahoraEnBogota(instante).fecha : fechaServidor
  const semana = armarSemana(beneficios, horarios, hoy)
  const hayAlguno = semana.some((d) => d.beneficios.length > 0)
  const conTira = !todos && hayAlguno && !todosLosDiasIguales(semana)
  const indice = conTira ? elegido : 0
  const dia = semana[indice]

  const estados = dia.beneficios.map((b) =>
    indice === 0 && instante ? estadoHoy(b, horarios, instante) : null,
  )
  const sabidos = estados.filter((e) => e !== null)
  const aviso =
    !conTira && sabidos.length === dia.beneficios.length ? avisoTerminados(dia.beneficios, sabidos, hoy) : null
  /* Con el aviso arriba, repetir la hora en cada uno sobra («Mañana»). */
  const mismaVuelta = new Set(sabidos.map((e) => e.texto)).size === 1
  const sinBeneficio = dia.beneficios.length === 0 ? vuelta(semana, indice) : null

  const corte = titulo.lastIndexOf(' ') + 1

  if (todos) {
    return (
      <section className={estilos.seccion} aria-labelledby={idTitulo}>
        <div>
          <h2 id={idTitulo} className={estilos.titulo}>
            {titulo.slice(0, corte)}
            <em>{titulo.slice(corte)}</em>
          </h2>
        </div>
        {beneficios.length === 0 ? (
          <p className={estilos.vacio}>{vacio}</p>
        ) : (
          <div className={estilos.tarjeta}>
            <div className={estilos.panel}>
              <ul className={estilos.lista}>
                {beneficios.map((b) => (
                  <Beneficio key={b.id} beneficio={b} conCuando estado={null} texto={null} tono={undefined} />
                ))}
              </ul>
            </div>
          </div>
        )}
        <>{pie}</>
      </section>
    )
  }

  const texto = (b: BeneficioSocio, e: EstadoBeneficio | null): string | null => {
    if (indice > 0) return horasDelDia(b, dia.fecha)
    if (!e) return null
    return aviso && mismaVuelta ? e.texto.split(' a la')[0] : e.texto
  }
  const tono = (b: BeneficioSocio, e: EstadoBeneficio | null): TonoBeneficio | undefined =>
    indice > 0 ? tonoDeOtroDia(horasDelDia(b, dia.fecha)) : e ? tonoDeHoy(e) : undefined

  return (
    <section className={estilos.seccion} aria-labelledby={idTitulo}>
      <div>
        <h2 id={idTitulo} className={estilos.titulo}>
          {titulo.slice(0, corte)}
          <em>{titulo.slice(corte)}</em>
        </h2>
        {conTira && <p className={estilos.pregunta}>¿Qué día vas?</p>}
      </div>

      {!hayAlguno ? (
        <p className={estilos.vacio}>{vacio}</p>
      ) : (
        <div className={estilos.tarjeta}>
          {conTira && (
            <div className={estilos.marcoTira}>
              <div className={estilos.tira} role="group" aria-label="Elige el día">
                {semana.map((d, i) => (
                  <button
                    key={d.fecha}
                    ref={(el) => {
                      botones.current[i] = el
                    }}
                    type="button"
                    className={estilos.dia}
                    data-vacio={d.beneficios.length === 0 || undefined}
                    aria-pressed={i === indice}
                    aria-label={`${i === 0 ? 'Hoy, ' : ''}${d.nombre} ${d.numero}, ${contarBeneficios(d.beneficios.length)}`}
                    onClick={() => setElegido(i)}
                  >
                    <span className={estilos.diaNombre}>{d.corto}</span>
                    <span className={estilos.diaNumero}>{d.numero}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* `key`: al cambiar de día entra el contenido nuevo, con todo cerrado. */}
          <div key={dia.fecha} className={estilos.panel}>
            {conTira && (
              <h3 className={estilos.diaTitulo} aria-live="polite">
                {tituloDia(dia.nombre, indice)}
                <span> · {contarBeneficios(dia.beneficios.length)}</span>
              </h3>
            )}

            {aviso && (
              <div className={estilos.aviso}>
                <p className={estilos.avisoTitulo}>{sinCortarHoras(aviso.titulo)}</p>
                <p className={estilos.avisoDetalle}>{sinCortarHoras(aviso.detalle)}</p>
              </div>
            )}

            {sinBeneficio && (
              <div className={estilos.sinBeneficio}>
                <p className={estilos.avisoTitulo}>{sinCortarHoras(sinBeneficio.texto)}</p>
                <button
                  type="button"
                  className={estilos.irAlDia}
                  onClick={() => {
                    setElegido(sinBeneficio.indice)
                    // Este botón desaparece: el foco pasa al día al que se fue.
                    botones.current[sinBeneficio.indice]?.focus()
                  }}
                >
                  Ver el {sinBeneficio.nombre}
                </button>
              </div>
            )}

            {dia.beneficios.length > 0 && (
              <ul className={estilos.lista}>
                {dia.beneficios.map((b, i) => (
                  <Beneficio
                    key={b.id}
                    beneficio={b}
                    estado={estados[i]}
                    texto={texto(b, estados[i])}
                    tono={tono(b, estados[i])}
                  />
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* En su fragmento: llega del servidor como pieza diferida y, suelto entre
          hermanos, React pedía una `key` que aquí no significa nada. */}
      <>{pie}</>
    </section>
  )
}
