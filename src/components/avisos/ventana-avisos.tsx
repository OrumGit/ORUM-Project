'use client'

import { useEffect, useId, useState } from 'react'
import { Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Overlay } from '@/components/ui/overlay'
import { Radio, Switch } from '@/components/ui/toggle'
import { Skeleton } from '@/components/ui/feedback'
import {
  apagarAvisos,
  cambiarCantidadAvisos,
  enviarAvisoDePrueba,
  leerEstadoAvisos,
  reanudarAvisos,
  type EstadoAvisosSocio,
} from '@/app/miembros/(portal)/avisos-actions'
import type { CantidadAvisos } from '@/lib/avisos/tramos'
import {
  activarEnEsteTelefono,
  avisosSoportados,
  cancelarSuscripcion,
  EVENTO_ABRIR_AVISOS,
  faltaInstalarEnIPhone,
  pedirVentanaAvisos,
  permisoActual,
  suscripcionActual,
} from './push-cliente'
import { refrescarAvisosAqui, useAvisosActivosAqui } from './estado-aqui'
import estilos from './avisos.module.css'

/*
  «AVISOS DE BENEFICIOS»  ·  la campana de la cabecera (09/12/2026)
  ---------------------------------------------------------------------------
  Donde el socio enciende, apaga, elige cuántos, reanuda tras la pausa del
  freno y se manda uno de prueba. Dos piezas, como el carnet: el botón vive
  en la cabecera negra y la ventana fuera de ella (un `<dialog>` hereda los
  tokens de sus ancestros); se hablan con un evento (`pedirVentanaAvisos`).

  Lo que el teléfono no deja se explica en vez de esconderse: el iPhone sin
  la app instalada y el permiso rechazado.
*/

/**
 * La campana. Con un PUNTO DORADO cuando este teléfono recibe los avisos
 * (10/12/2026: «no se evidencian muy bien»); el estado lo dice también el
 * nombre accesible, nunca el color solo.
 */
export function BotonAvisos({ className }: { className?: string }) {
  const activos = useAvisosActivosAqui()
  return (
    <Button
      variant="secondary"
      size="sm"
      pildora
      className={[className, estilos.campana].filter(Boolean).join(' ')}
      icon={<Bell size={15} aria-hidden="true" />}
      aria-label={activos ? 'Avisos de beneficios: activados' : 'Avisos de beneficios'}
      onClick={pedirVentanaAvisos}
    >
      {activos && <span className={estilos.punto} aria-hidden="true" />}
    </Button>
  )
}

type Vista =
  | { tipo: 'cargando' }
  | { tipo: 'activando' }
  | { tipo: 'instalar' }
  | { tipo: 'no-soportado' }
  | { tipo: 'error' }
  | { tipo: 'listo'; estado: EstadoAvisosSocio; permiso: 'default' | 'granted' | 'denied' }

export type VistaPreviaAvisos = Extract<Vista, { tipo: 'listo' }> | Exclude<Vista, { tipo: 'listo' }>

export function VentanaAvisos({ vistaPrevia }: { vistaPrevia?: VistaPreviaAvisos }) {
  const [abierta, setAbierta] = useState(Boolean(vistaPrevia))
  const [vista, setVista] = useState<Vista>(vistaPrevia ?? { tipo: 'cargando' })
  const [ocupado, setOcupado] = useState(false)
  const [mensaje, setMensaje] = useState<{ tono: 'ok' | 'error'; texto: string } | null>(null)
  const id = useId()

  useEffect(() => {
    if (vistaPrevia) return
    // Se atiende EN el toque de la campana (el evento es síncrono). Encargo
    // del 09/12/2026: «que de una el celular me pida activar la
    // notificación». Si el teléfono aún no ha preguntado, pregunta ya; si ya
    // dio permiso y este teléfono no está suscrito, se suscribe solo. Solo
    // se queda quieto si el socio los apagó a mano o el permiso se rechazó.
    const abrir = () => {
      setAbierta(true)
      setMensaje(null)
      if (avisosSoportados() && permisoActual() === 'default') {
        setVista({ tipo: 'activando' })
        void activarEnEsteTelefono('normal').then(async (r) => {
          if (!r.ok) setMensaje({ tono: 'error', texto: r.texto })
          else setMensaje({ tono: 'ok', texto: 'Listo, tus avisos quedaron activados.' })
          setVista(await cargar())
        })
        return
      }
      setVista({ tipo: 'cargando' })
      void cargar().then(async (v) => {
        const activarSolo =
          v.tipo === 'listo' && v.permiso === 'granted' && !v.estado.suscritoAqui && !v.estado.apagadosAMano
        if (!activarSolo) return setVista(v)
        setVista({ tipo: 'activando' })
        const r = await activarEnEsteTelefono(v.estado.cantidad)
        if (!r.ok) setMensaje({ tono: 'error', texto: r.texto })
        else setMensaje({ tono: 'ok', texto: 'Listo, tus avisos quedaron activados.' })
        setVista(await cargar())
      })
    }
    window.addEventListener(EVENTO_ABRIR_AVISOS, abrir)
    return () => window.removeEventListener(EVENTO_ABRIR_AVISOS, abrir)
  }, [vistaPrevia])

  async function recargar() {
    setVista(await cargar())
  }

  async function encender() {
    if (vistaPrevia) return
    // `activarEnEsteTelefono` pide el permiso en su primera línea: sigue
    // dentro del toque. Nada de esperas antes.
    const cantidad = vista.tipo === 'listo' ? vista.estado.cantidad : 'normal'
    const pendiente = activarEnEsteTelefono(cantidad)
    setOcupado(true)
    setMensaje(null)
    const r = await pendiente
    setMensaje(r.ok ? { tono: 'ok', texto: 'Listo, tus avisos quedaron activados.' } : { tono: 'error', texto: r.texto })
    await recargar()
    setOcupado(false)
  }

  async function apagar() {
    if (vistaPrevia) return
    setOcupado(true)
    setMensaje(null)
    const r = await apagarAvisos()
    if (r.ok) await cancelarSuscripcion()
    else setMensaje({ tono: 'error', texto: r.error })
    await recargar()
    setOcupado(false)
  }

  async function cambiarCantidad(cantidad: CantidadAvisos) {
    if (vistaPrevia || vista.tipo !== 'listo') return
    setVista({ ...vista, estado: { ...vista.estado, cantidad } })
    const r = await cambiarCantidadAvisos(cantidad)
    setMensaje(
      r.ok
        ? { tono: 'ok', texto: 'Hecho. El cambio se aplica desde mañana.' }
        : { tono: 'error', texto: r.error },
    )
  }

  async function reanudar() {
    if (vistaPrevia) return
    setOcupado(true)
    const r = await reanudarAvisos()
    setMensaje(r.ok ? { tono: 'ok', texto: 'Listo, volverán a llegar.' } : { tono: 'error', texto: r.error })
    await recargar()
    setOcupado(false)
  }

  async function probar() {
    if (vistaPrevia) return
    setOcupado(true)
    setMensaje(null)
    const r = await enviarAvisoDePrueba()
    setMensaje(
      r.ok
        ? { tono: 'ok', texto: 'Enviado. Debería llegarte en unos segundos.' }
        : { tono: 'error', texto: r.error },
    )
    setOcupado(false)
  }

  return (
    <Overlay
      open={abierta}
      onClose={() => setAbierta(false)}
      title="Avisos de beneficios"
      description="Durante el día te contamos qué beneficios tienes a mano, entre las 8:00 a. m. y las 9:00 p. m."
      width="480px"
      detent="medium"
    >
      <div className={estilos.ventana}>
        {vista.tipo === 'cargando' && (
          <div aria-busy="true" aria-label="Cargando tus avisos" className={estilos.cargando}>
            <Skeleton height="44px" />
            <Skeleton height="88px" />
          </div>
        )}

        {vista.tipo === 'activando' && (
          <div aria-busy="true" className={estilos.cargando}>
            <p className={estilos.texto} role="status">
              Activando tus avisos… Si el teléfono pregunta, toca <strong>Permitir</strong>.
            </p>
            <Skeleton height="44px" />
          </div>
        )}

        {vista.tipo === 'instalar' && (
          <p className={estilos.texto}>
            En el iPhone, los avisos llegan a la app de ORUM. Instálala primero: toca <strong>Compartir</strong> y
            luego <strong>Añadir a pantalla de inicio</strong>. Ábrela desde ahí y vuelve a esta campana.
          </p>
        )}

        {vista.tipo === 'no-soportado' && (
          <p className={estilos.texto}>
            Este navegador no puede recibir avisos. Instala la app de ORUM en tu teléfono para recibirlos.
          </p>
        )}

        {vista.tipo === 'error' && (
          <p className={estilos.texto} role="alert">
            No pudimos leer tus avisos. Cierra esta ventana e inténtalo de nuevo.
          </p>
        )}

        {vista.tipo === 'listo' && (
          <Contenido
            id={id}
            vista={vista}
            ocupado={ocupado}
            onEncender={encender}
            onApagar={apagar}
            onCantidad={cambiarCantidad}
            onReanudar={reanudar}
            onProbar={probar}
          />
        )}

        {mensaje && (
          <p className={mensaje.tono === 'ok' ? estilos.hecho : estilos.nota} role={mensaje.tono === 'ok' ? 'status' : 'alert'}>
            {mensaje.texto}
          </p>
        )}
      </div>
    </Overlay>
  )
}

function Contenido({
  id,
  vista,
  ocupado,
  onEncender,
  onApagar,
  onCantidad,
  onReanudar,
  onProbar,
}: {
  id: string
  vista: Extract<Vista, { tipo: 'listo' }>
  ocupado: boolean
  onEncender: () => void
  onApagar: () => void
  onCantidad: (c: CantidadAvisos) => void
  onReanudar: () => void
  onProbar: () => void
}) {
  const { estado, permiso } = vista
  const encendidos = estado.activos && estado.suscritoAqui

  if (permiso === 'denied') {
    return (
      <p className={estilos.texto}>
        Tu teléfono no deja que ORUM te envíe avisos. Para recibirlos, actívalos en los Ajustes del teléfono, en{' '}
        <strong>Notificaciones → ORUM</strong>, y vuelve a esta campana.
      </p>
    )
  }

  return (
    <>
      <Switch
        label="Recibir avisos de beneficios"
        description={
          encendidos
            ? 'Te llegan a este teléfono.'
            : estado.activos
              ? 'Están activos en otro teléfono. Enciéndelos para recibirlos también en este.'
              : 'Están apagados.'
        }
        checked={encendidos}
        disabled={ocupado}
        onChange={(e) => (e.target.checked ? onEncender() : onApagar())}
      />

      {encendidos && estado.enPausa && (
        <div className={estilos.pausa} role="status">
          <p className={estilos.texto}>
            Pausamos tus avisos porque no abriste los últimos. ¿Quieres que vuelvan a llegar?
          </p>
          <Button variant="secondary" size="sm" pildora onClick={onReanudar} disabled={ocupado}>
            Reanudar avisos
          </Button>
        </div>
      )}

      {encendidos && (
        <>
          <fieldset className={estilos.opciones}>
            <legend className={estilos.leyenda}>¿Cuántos al día?</legend>
            <Radio
              name={`${id}-cantidad`}
              label="Hasta 5 al día"
              checked={estado.cantidad === 'normal'}
              onChange={() => onCantidad('normal')}
            />
            <Radio
              name={`${id}-cantidad`}
              label="Pocos (hasta 2 al día)"
              checked={estado.cantidad === 'pocos'}
              onChange={() => onCantidad('pocos')}
            />
          </fieldset>

          <div className={estilos.botones}>
            <Button variant="secondary" size="sm" pildora onClick={onProbar} disabled={ocupado}>
              Enviarme uno de prueba
            </Button>
          </div>
        </>
      )}
    </>
  )
}

async function cargar(): Promise<Vista> {
  if (!avisosSoportados()) return { tipo: faltaInstalarEnIPhone() ? 'instalar' : 'no-soportado' }
  // El punto de la campana sigue a lo que acaba de pasar.
  void refrescarAvisosAqui()
  try {
    const sub = await suscripcionActual()
    const estado = await leerEstadoAvisos(sub?.endpoint ?? null)
    if (!estado) return { tipo: 'error' }
    return { tipo: 'listo', estado, permiso: permisoActual() }
  } catch {
    return { tipo: 'error' }
  }
}
