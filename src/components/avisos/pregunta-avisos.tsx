'use client'

import { useEffect, useId, useState } from 'react'
import { BellRing, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Radio } from '@/components/ui/toggle'
import { activarAvisos, decirAhoraNo } from '@/app/miembros/(portal)/avisos-actions'
import { ahoraEnBogota } from '@/lib/comercios/horario'
import { contarVisita, debePreguntar, leerVisitas } from '@/lib/avisos/pregunta'
import type { CantidadAvisos } from '@/lib/avisos/tramos'
import {
  avisosSoportados,
  guardarTextoVisitas,
  leerTextoVisitas,
  permisoActual,
  suscribir,
  suscripcionActual,
} from './push-cliente'
import estilos from './avisos.module.css'

/*
  «¿TE AVISAMOS DE TUS BENEFICIOS?»  ·  la tarjeta del Inicio (09/12/2026)
  ---------------------------------------------------------------------------
  Primero pregunta ORUM, con su tarjeta; la ventana del teléfono solo sale
  tras «Sí, avísame» (en el iPhone, rechazada una vez, ya no se puede volver
  a abrir). Cuándo sale la decide `debePreguntar` (puro y probado): con la
  app que admite avisos, desde la segunda visita, sin el permiso rechazado,
  y no si dijo «Ahora no» hace menos de 30 días o dos veces.

  Se decide en el NAVEGADOR (permiso, suscripción, visitas): el servidor
  pinta nada y la tarjeta aparece después, sin desajuste de hidratación.
  El texto es el aprobado por el propietario el 09/12/2026.
*/

export type PreferenciasPregunta = {
  rechazos: number
  ultimoRechazo: string | null
  apagadosAMano: boolean
}

type Fase = 'oculta' | 'pregunta' | 'trabajando' | 'lista' | 'denegado' | 'error'

export function PreguntaAvisos({
  preferencias,
  vistaPrevia,
}: {
  preferencias: PreferenciasPregunta
  /** Solo `/dev/avisos`: pinta la fase pedida sin mirar el teléfono. */
  vistaPrevia?: Fase
}) {
  const [fase, setFase] = useState<Fase>(vistaPrevia ?? 'oculta')
  const [cantidad, setCantidad] = useState<CantidadAvisos>('normal')
  const [error, setError] = useState('')
  const id = useId()

  useEffect(() => {
    if (vistaPrevia) return
    const hoy = ahoraEnBogota(new Date()).fecha
    const visitas = contarVisita(leerVisitas(leerTextoVisitas()), hoy)
    guardarTextoVisitas(JSON.stringify(visitas))
    if (!avisosSoportados()) return
    let vigente = true
    void suscripcionActual().then((sub) => {
      if (!vigente) return
      const preguntar = debePreguntar({
        soportado: true,
        permiso: permisoActual(),
        suscritoAqui: Boolean(sub),
        visitas: visitas.cuenta,
        rechazos: preferencias.rechazos,
        ultimoRechazo: preferencias.ultimoRechazo,
        apagadosAMano: preferencias.apagadosAMano,
        ahora: Date.now(),
      })
      if (preguntar) setFase('pregunta')
    })
    return () => {
      vigente = false
    }
  }, [preferencias, vistaPrevia])

  if (fase === 'oculta') return null

  async function aceptar() {
    if (vistaPrevia) return
    setFase('trabajando')
    setError('')
    // `suscribir` pide el permiso en su primera línea: sigue dentro del toque.
    const r = await suscribir()
    if (!r.ok) {
      setFase(r.motivo === 'denegado' ? 'denegado' : 'error')
      if (r.motivo !== 'denegado') setError('Tu teléfono no dejó activar los avisos. Inténtalo de nuevo.')
      return
    }
    const guardado = await activarAvisos({ ...r.datos, cantidad })
    if (guardado.ok) setFase('lista')
    else {
      setFase('error')
      setError(guardado.error)
    }
  }

  async function ahoraNo() {
    if (vistaPrevia) return
    setFase('oculta')
    await decirAhoraNo()
  }

  const titulo = `${id}-titulo`

  if (fase === 'lista') {
    return (
      <section className={estilos.tarjeta} aria-labelledby={titulo} role="status">
        <span className={estilos.icono} aria-hidden="true">
          <Check size={22} />
        </span>
        <div className={estilos.cuerpo}>
          <h2 id={titulo} className={estilos.titulo}>
            Listo, te avisaremos
          </h2>
          <p className={estilos.texto}>
            Durante el día te contaremos qué beneficios tienes a mano. Puedes cambiarlo cuando quieras en el
            botón de la campana, arriba.
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className={estilos.tarjeta} aria-labelledby={titulo}>
      <span className={estilos.icono} aria-hidden="true">
        <BellRing size={22} />
      </span>
      <div className={estilos.cuerpo}>
        <h2 id={titulo} className={estilos.titulo}>
          ¿Te avisamos de tus beneficios?
        </h2>
        <p className={estilos.texto}>
          Durante el día te contamos qué descuentos y regalos tienes disponibles en los comercios ORUM, justo
          cuando puedes usarlos: dónde comer, y servicios para ti. Hasta 5 al día, entre las 8:00 a. m. y las
          9:00 p. m.
        </p>

        {fase === 'denegado' ? (
          <>
            <p className={estilos.nota} role="alert">
              Tu teléfono no dejó enviar avisos a ORUM. Si cambias de idea, actívalos en los Ajustes del
              teléfono, en Notificaciones → ORUM.
            </p>
            <div className={estilos.botones}>
              <Button variant="ghost" pildora onClick={() => setFase('oculta')}>
                Entendido
              </Button>
            </div>
          </>
        ) : (
          <>
            <fieldset className={estilos.opciones}>
              <legend className="sr-only">¿Cuántos avisos al día?</legend>
              <Radio
                name={`${id}-cantidad`}
                label="Hasta 5 al día"
                checked={cantidad === 'normal'}
                onChange={() => setCantidad('normal')}
              />
              <Radio
                name={`${id}-cantidad`}
                label="Pocos (hasta 2 al día)"
                checked={cantidad === 'pocos'}
                onChange={() => setCantidad('pocos')}
              />
            </fieldset>

            {fase === 'error' && (
              <p className={estilos.nota} role="alert">
                {error}
              </p>
            )}

            <div className={estilos.botones}>
              <Button variant="brand" pildora onClick={aceptar} loading={fase === 'trabajando'}>
                Sí, avísame
              </Button>
              <Button variant="ghost" pildora onClick={ahoraNo} disabled={fase === 'trabajando'}>
                Ahora no
              </Button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
