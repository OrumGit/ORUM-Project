'use client'

import { useState } from 'react'
import { ChevronRight, Clock } from 'lucide-react'
import { Overlay } from '@/components/ui/overlay'
import {
  ahoraEnBogota,
  DIA_FESTIVOS,
  estadoAhora,
  festivoSinHorario,
  partesEstado,
  semanaCompleta,
  sinCortarHoras,
  type DiaDeLaSemana,
  type EstadoHorario,
  type HorarioSucursal,
} from '@/lib/comercios/horario'
import { useInstanteAlMinuto } from './use-minuto'
import estilos from './horario-sede.module.css'

/*
  EL HORARIO DE ATENCIÓN DE UNA SEDE  ·  quinta versión (09/12/2026)
  ---------------------------------------------------------------------------
  «Los horarios ocupan demasiado espacio y dañan el diseño; que se vea solo si
  está abierto o no, y un "ver más" que abra una ventana encima con el
  horario completo, bien estructurado y fácil de entender.» En la ficha
  queda UNA fila, como la dirección y el teléfono:

    🕘 Abierto ahora · cierra a las 2:00 p. m. · Ver horario ›

  y la semana vive en una ventana (`Overlay`: diálogo en el ordenador, hoja
  en el teléfono) con CADA día por su nombre —nada de «Lunes a viernes» que
  haya que descifrar—, un turno por renglón, el almuerzo con palabras y hoy
  señalado con peso y la palabra «Hoy» (nunca con un relleno).

  De la cuarta se conserva: peso normal, solo la PALABRA del estado lleva
  color (verde, ámbar, rojo; los tres AA sobre blanco) y el estado se dice
  con palabras. **No vuelvas a pintar la semana en la ficha.**

  De CLIENTE a propósito: las fichas salen de caché y lo de «ahora» se
  quedaría viejo. En el servidor sale «Horario de atención» y el botón; el
  estado y «hoy» aparecen al montar, sin desajuste (`useInstanteAlMinuto`).
*/

/** «Abre hoy…» → «abre hoy…»: sigue a «Cerrado ahora ·» en la misma frase. */
const enMinuscula = (texto: string) => texto.charAt(0).toLowerCase() + texto.slice(1)

function PalabraEstado({ estado, titulo }: { estado: EstadoHorario; titulo: string }) {
  return (
    <span className={estilos.palabra} data-tipo={estado.tipo}>
      {titulo}
    </span>
  )
}

function FilaDia({ dia }: { dia: DiaDeLaSemana }) {
  return (
    <li
      className={estilos.dia}
      data-hoy={dia.esHoy || undefined}
      data-festivos={dia.dia === DIA_FESTIVOS || undefined}
      aria-current={dia.esHoy ? 'date' : undefined}
    >
      <span className={estilos.diaNombre}>
        {dia.nombre}
        {dia.esHoy && <span className={estilos.marcaHoy}>Hoy</span>}
      </span>
      <span className={estilos.diaHoras}>
        {dia.cerrado ? (
          <span className={estilos.cerrado}>Cerrado</span>
        ) : (
          dia.turnos.map((t) => <span key={t}>{sinCortarHoras(t)}</span>)
        )}
        {dia.almuerzo && <span className={estilos.pausa}>{sinCortarHoras(dia.almuerzo)}</span>}
      </span>
    </li>
  )
}

export function HorarioSede({
  horario,
  lugar,
}: {
  horario: HorarioSucursal
  /** Qué sede es (su dirección o su nombre): el subtítulo de la ventana. */
  lugar?: string | null
}) {
  const instante = useInstanteAlMinuto()
  const [abierta, setAbierta] = useState(false)
  if (horario.length === 0) return null

  const estado = instante ? estadoAhora(horario, instante) : null
  const partes = estado ? partesEstado(estado) : null
  /* Hoy es festivo y la sede no dijo qué hace en festivos: se lee su día de la
     semana, y se avisa de que puede no ser así. */
  const avisoFestivo =
    instante && festivoSinHorario(horario, instante) ? (
      <span className={estilos.festivo}>Hoy es festivo: el horario puede cambiar.</span>
    ) : null
  const semana = semanaCompleta(horario, instante ? ahoraEnBogota(instante).fecha : null)

  return (
    <div className={estilos.horario}>
      <Clock size={15} aria-hidden="true" className={estilos.icono} />
      <p className={estilos.linea}>
        {partes && estado ? (
          <>
            <PalabraEstado estado={estado} titulo={partes.titulo} />
            {partes.detalle && <> · {sinCortarHoras(enMinuscula(partes.detalle))}</>}
          </>
        ) : (
          'Horario de atención'
        )}
        <span aria-hidden="true" className={estilos.separador}>
          {' · '}
        </span>
        <button
          type="button"
          className={estilos.ver}
          onClick={() => setAbierta(true)}
          aria-haspopup="dialog"
        >
          Ver horario
          <ChevronRight size={14} aria-hidden="true" className={estilos.verIcono} />
        </button>
        {avisoFestivo}
      </p>

      <Overlay
        open={abierta}
        onClose={() => setAbierta(false)}
        title="Horario de atención"
        description={lugar ?? undefined}
        width="440px"
      >
        <div className={estilos.ventana}>
          {partes && estado && (
            <p className={estilos.ahora}>
              <Clock size={18} aria-hidden="true" className={estilos.ahoraIcono} />
              <span className={estilos.ahoraTexto}>
                <PalabraEstado estado={estado} titulo={partes.titulo} />
                {partes.detalle && (
                  <span className={estilos.ahoraDetalle}>{sinCortarHoras(partes.detalle)}</span>
                )}
                {avisoFestivo}
              </span>
            </p>
          )}

          <ul className={estilos.dias} aria-label="Horario de cada día">
            {semana.dias.map((d) => (
              <FilaDia key={d.dia} dia={d} />
            ))}
            {semana.festivos && <FilaDia dia={semana.festivos} />}
          </ul>
        </div>
      </Overlay>
    </div>
  )
}
