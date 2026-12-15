'use client'

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { Bell, BellRing, Eraser, Gift, Settings, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Overlay } from '@/components/ui/overlay'
import { Skeleton } from '@/components/ui/feedback'
import {
  anotarAvisoAbierto,
  leerBandeja,
  limpiarAvisos,
  marcarBandejaVista,
} from '@/app/miembros/(portal)/avisos-actions'
import {
  agruparPorDia,
  contarSinVer,
  cuandoLlego,
  etiquetaContador,
  nombreCampana,
  textoSinVer,
  type AvisoBandeja,
} from '@/lib/avisos/bandeja'
import { EASE_OUT } from '@/lib/shared/motion'
import { pedirVentanaAvisos } from './push-cliente'
import { useAvisosActivosAqui, useEnTelefono } from './estado-aqui'
import { ponerSinVer, quitarAvisosDelTelefono, useAvisosSinVer } from './bandeja-estado'
import estilos from './bandeja.module.css'
import { conRed } from '@/lib/shared/accion-segura'

/*
  LA CAMPANA: LAS NOTIFICACIONES DEL SOCIO  ·  10/12/2026
  ---------------------------------------------------------------------------
  Encargo: «que en la campana aparezcan las notificaciones que no he visto,
  y poder limpiarlas, con animaciones y buenas prácticas». Antes la campana
  abría los ajustes de los avisos; ahora abre la BANDEJA, y los ajustes
  viven en Configuración (y en el pie de la bandeja).

  - El número de la campana son los avisos sin ver (`bandeja-estado.ts`).
    Abrir la bandeja los da por vistos, pero DENTRO siguen diciendo «Nuevo»
    hasta cerrarla: si no, el socio nunca sabría cuáles eran. Y los retira
    de la barra del teléfono: de ahí sale el número del icono de la app.
  - Agrupados por día (Hoy · Ayer · Antes), cada uno con su hora. Tocar uno
    lleva a la ficha del comercio.
  - «Limpiar» uno (la X) o todos. No se borran: dejan de verse aquí.
  - Movimiento: las filas entran escalonadas en la primera pintura; la que
    se limpia sale de lado y las de debajo SUBEN a su sitio (FLIP, solo
    `transform`); «Limpiar todo» las despide en cascada. Con movimiento
    reducido, nada viaja. Filas sin sombra ni tinte (regla de listas): el
    acuse al tocar es la opacidad.

  Dos piezas, como el carnet: el botón vive en la cabecera negra y la
  ventana fuera (un `<dialog>` hereda los tokens de sus ancestros).
*/

export const EVENTO_ABRIR_BANDEJA = 'orum:abrir-bandeja'

/** Síncrono: quien lo llama sigue dentro de su toque. */
export function pedirBandeja() {
  window.dispatchEvent(new Event(EVENTO_ABRIR_BANDEJA))
}

/* --- La campana ------------------------------------------------------------ */

/** La campana de la cabecera, con el número de los sin ver (y dicho en su nombre accesible). */
export function BotonNotificaciones({ className }: { className?: string }) {
  const n = useAvisosSinVer()
  return (
    <Button
      variant="secondary"
      size="sm"
      pildora
      className={[className, estilos.campana].filter(Boolean).join(' ')}
      iconOnly
      icon={<Bell size={15} aria-hidden="true" />}
      aria-label={nombreCampana(n)}
      onClick={pedirBandeja}
    >
      {/* `key`: cada número nuevo brota otra vez. */}
      {n ? (
        <span key={n} className={estilos.contador} aria-hidden="true">
          {etiquetaContador(n)}
        </span>
      ) : null}
    </Button>
  )
}

/* --- La ventana ------------------------------------------------------------ */

const SIN_CONEXION = 'No pudimos cargar tus notificaciones. Revisa tu internet o cierra y vuelve a abrir ORUM.'

type Vista =
  | { tipo: 'cargando' }
  | { tipo: 'error'; texto: string }
  | { tipo: 'lista'; avisos: AvisoBandeja[]; sePuedeLimpiar: boolean; ahora: number }

export type VistaPreviaBandeja = { avisos: AvisoBandeja[]; ahora: number }

function sinMovimiento() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function VentanaBandeja({ vistaPrevia }: { vistaPrevia?: VistaPreviaBandeja }) {
  const [abierta, setAbierta] = useState(false)
  const [vista, setVista] = useState<Vista>(
    vistaPrevia ? { tipo: 'lista', ...vistaPrevia, sePuedeLimpiar: true } : { tipo: 'cargando' },
  )
  /** Ids que están saliendo, con su puesto en la cascada. */
  const [saliendo, setSaliendo] = useState<Map<number, number>>(new Map())
  const [mensaje, setMensaje] = useState<string | null>(null)
  const activosAqui = useAvisosActivosAqui()
  // Los ajustes de avisos solo se ofrecen en el teléfono (10/12/2026); en el
  // ordenador la bandeja enseña lo que llegó al teléfono, sin más.
  const enTelefono = useEnTelefono()

  // FLIP: dónde estaba cada pieza antes de quitar una.
  const piezas = useRef(new Map<string, HTMLElement>())
  const antes = useRef<Map<string, number> | null>(null)
  // «Limpiar todo»: cuántas salidas faltan por terminar.
  const pendientesTodos = useRef(0)

  useEffect(() => {
    const abrir = () => {
      setAbierta(true)
      setMensaje(null)
      if (vistaPrevia) {
        void quitarAvisosDelTelefono()
        return ponerSinVer(0)
      }
      // Lo que ya había se ve al instante; se refresca debajo.
      setVista((v) => (v.tipo === 'lista' ? v : { tipo: 'cargando' }))
      const leida = leerBandeja().catch(() => ({ ok: false as const, error: SIN_CONEXION }))
      void leida.then((r) => {
        if (!r.ok) {
          setVista((v) => (v.tipo === 'lista' ? v : { tipo: 'error', texto: r.error }))
          return
        }
        setSaliendo(new Map())
        setVista({ tipo: 'lista', avisos: r.avisos, sePuedeLimpiar: r.sePuedeLimpiar, ahora: Date.now() })
        if (contarSinVer(r.avisos) > 0) void marcarBandejaVista().catch(() => {})
        ponerSinVer(0)
        void quitarAvisosDelTelefono()
      })
    }
    window.addEventListener(EVENTO_ABRIR_BANDEJA, abrir)
    return () => window.removeEventListener(EVENTO_ABRIR_BANDEJA, abrir)
  }, [vistaPrevia])

  // Las de debajo suben a su sitio desde donde estaban (solo `transform`).
  useLayoutEffect(() => {
    const previas = antes.current
    if (!previas) return
    antes.current = null
    // La duración sale del token (`--dur-slow`), no se escribe aquí.
    const duracion = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dur-slow')) || 320
    for (const [clave, el] of piezas.current) {
      const arriba = previas.get(clave)
      if (arriba === undefined) continue
      const delta = arriba - el.getBoundingClientRect().top
      if (Math.abs(delta) < 1) continue
      el.animate([{ transform: `translateY(${delta}px)` }, { transform: 'none' }], {
        duration: duracion,
        easing: `cubic-bezier(${EASE_OUT.join(',')})`,
      })
    }
  }, [vista])

  function registrar(clave: string) {
    return (el: HTMLElement | null) => {
      if (el) piezas.current.set(clave, el)
      else piezas.current.delete(clave)
    }
  }

  function sacarDeLaLista(ids: number[], conFlip: boolean) {
    if (conFlip && !sinMovimiento()) {
      const medidas = new Map<string, number>()
      for (const [clave, el] of piezas.current) medidas.set(clave, el.getBoundingClientRect().top)
      antes.current = medidas
    }
    setVista((v) => (v.tipo === 'lista' ? { ...v, avisos: v.avisos.filter((a) => !ids.includes(a.id)) } : v))
    setSaliendo((s) => {
      const nuevo = new Map(s)
      for (const id of ids) nuevo.delete(id)
      return nuevo
    })
  }

  async function limpiar(cuales: number[] | 'todos') {
    if (vista.tipo !== 'lista') return
    const copia = vista.avisos
    const ids = cuales === 'todos' ? copia.map((a) => a.id) : cuales
    if (ids.length === 0) return
    setMensaje(null)

    if (sinMovimiento()) sacarDeLaLista(ids, false)
    else {
      if (cuales === 'todos') pendientesTodos.current = ids.length
      // En cascada de arriba abajo, con tope (`--escalonado`, 8).
      setSaliendo(new Map(ids.map((id, i) => [id, Math.min(i, 8)])))
    }

    if (vistaPrevia) return
    const r = await conRed(() => limpiarAvisos(cuales), { lectura: true })
    if (!r.ok) {
      setSaliendo(new Map())
      setVista((v) => (v.tipo === 'lista' ? { ...v, avisos: copia } : v))
      setMensaje(r.error)
      return
    }
    // También el que haya llegado con la bandeja abierta.
    if (cuales === 'todos') {
      ponerSinVer(0)
      void quitarAvisosDelTelefono()
    }
  }

  function alTerminarSalida(id: number) {
    if (pendientesTodos.current > 0) {
      pendientesTodos.current -= 1
      if (pendientesTodos.current === 0) sacarDeLaLista([...saliendo.keys()], false)
      return
    }
    sacarDeLaLista([id], true)
  }

  function irAAjustes() {
    setAbierta(false)
    // En el mismo toque: la ventana de ajustes puede pedir el permiso.
    pedirVentanaAvisos()
  }

  const hay = vista.tipo === 'lista' && vista.avisos.length > 0
  const nuevos = vista.tipo === 'lista' ? contarSinVer(vista.avisos) : 0

  return (
    <Overlay
      open={abierta}
      onClose={() => setAbierta(false)}
      title="Notificaciones"
      description={hay ? textoSinVer(nuevos) : undefined}
      width="480px"
      detent="large"
      footer={
        enTelefono || (hay && vista.sePuedeLimpiar) ? (
          <div className={estilos.pie}>
            {enTelefono && (
              <Button
                variant="ghost"
                size="sm"
                pildora
                icon={<Settings size={15} aria-hidden="true" />}
                onClick={irAAjustes}
              >
                Ajustes de avisos
              </Button>
            )}
            {hay && vista.sePuedeLimpiar && (
              <Button
                variant="secondary"
                size="sm"
                pildora
                icon={<Eraser size={15} aria-hidden="true" />}
                disabled={saliendo.size > 0}
                onClick={() => void limpiar('todos')}
              >
                Limpiar todo
              </Button>
            )}
          </div>
        ) : undefined
      }
    >
      <div className={estilos.ventana}>
        {vista.tipo === 'cargando' && (
          <div aria-busy="true" aria-label="Cargando tus notificaciones" className={estilos.cargando}>
            {[0, 1, 2].map((i) => (
              <div key={i} className={estilos.esqueleto}>
                <Skeleton variant="circle" width="36px" height="36px" />
                <div className={estilos.esqueletoTextos}>
                  <Skeleton height="14px" width="60%" />
                  <Skeleton height="12px" />
                  <Skeleton height="12px" width="30%" />
                </div>
              </div>
            ))}
          </div>
        )}

        {vista.tipo === 'error' && (
          <p className={estilos.aviso} role="alert">
            {vista.texto}
          </p>
        )}

        {vista.tipo === 'lista' && !hay && (
          <div className={estilos.vacio}>
            <span className={estilos.vacioIcono} aria-hidden="true">
              <BellRing size={24} />
            </span>
            <p className={estilos.vacioTitulo}>Estás al día</p>
            <p className={estilos.vacioTexto}>
              Aquí verás los beneficios que te avisemos durante el día. Los quitas cuando quieras.
            </p>
            {enTelefono && activosAqui === false && (
              <Button variant="secondary" size="sm" pildora onClick={irAAjustes}>
                Activar avisos en este teléfono
              </Button>
            )}
          </div>
        )}

        {vista.tipo === 'lista' &&
          hay &&
          agruparPorDia(vista.avisos, new Date(vista.ahora)).map((grupo) => (
            <section key={grupo.clave} aria-labelledby={`bandeja-${grupo.clave}`} className={estilos.grupo}>
              <h3 id={`bandeja-${grupo.clave}`} ref={registrar(`g-${grupo.clave}`)} className={estilos.dia}>
                {grupo.titulo}
              </h3>
              <ul className={estilos.lista}>
                {grupo.avisos.map((a, i) => (
                  <FilaAviso
                    key={a.id}
                    aviso={a}
                    ahora={vista.ahora}
                    orden={Math.min(i, 8)}
                    saliendo={saliendo.get(a.id)}
                    sePuedeLimpiar={vista.sePuedeLimpiar}
                    registrar={registrar(`a-${a.id}`)}
                    onAbrir={() => {
                      // Cuenta como tocado, como la notificación del teléfono.
                      void anotarAvisoAbierto(a.id).catch(() => {})
                      setAbierta(false)
                    }}
                    onQuitar={() => void limpiar([a.id])}
                    onSalio={() => alTerminarSalida(a.id)}
                  />
                ))}
              </ul>
            </section>
          ))}

        {mensaje && (
          <p className={estilos.aviso} role="alert">
            {mensaje}
          </p>
        )}
      </div>
    </Overlay>
  )
}

function FilaAviso({
  aviso,
  ahora,
  orden,
  saliendo,
  sePuedeLimpiar,
  registrar,
  onAbrir,
  onQuitar,
  onSalio,
}: {
  aviso: AvisoBandeja
  ahora: number
  orden: number
  saliendo: number | undefined
  sePuedeLimpiar: boolean
  registrar: (el: HTMLElement | null) => void
  onAbrir: () => void
  onQuitar: () => void
  onSalio: () => void
}) {
  const idTitulo = `aviso-${aviso.id}`
  const contenido = (
    <>
      <span className={estilos.icono} aria-hidden="true">
        <Gift size={17} />
      </span>
      <span className={estilos.textos}>
        <span className={estilos.cabeza}>
          <span id={idTitulo} className={estilos.titulo}>
            {aviso.titulo}
          </span>
          {aviso.sinVer && (
            <span className={estilos.nuevo}>
              <span className={estilos.puntoNuevo} aria-hidden="true" />
              Nuevo
            </span>
          )}
        </span>
        <span className={estilos.cuerpo}>{aviso.cuerpo}</span>
        <time dateTime={aviso.llego} className={estilos.cuando}>
          {cuandoLlego(aviso.llego, new Date(ahora))}
        </time>
      </span>
    </>
  )

  return (
    <li
      ref={registrar}
      className={[estilos.fila, aviso.sinVer ? estilos.sinVer : '', saliendo !== undefined ? estilos.sale : '']
        .filter(Boolean)
        .join(' ')}
      style={{ '--orden': saliendo ?? orden } as CSSProperties}
      onAnimationEnd={(e) => {
        if (saliendo !== undefined && e.target === e.currentTarget) onSalio()
      }}
    >
      {aviso.comercioId ? (
        <Link href={`/miembros/comercios/${aviso.comercioId}`} className={estilos.enlace} onClick={onAbrir}>
          {contenido}
        </Link>
      ) : (
        <div className={estilos.enlace}>{contenido}</div>
      )}
      {sePuedeLimpiar && (
        <button
          type="button"
          className={estilos.quitar}
          aria-label="Quitar esta notificación"
          aria-describedby={idTitulo}
          disabled={saliendo !== undefined}
          onClick={onQuitar}
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </li>
  )
}
