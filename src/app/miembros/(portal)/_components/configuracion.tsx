'use client'

import { useCallback, useEffect, useState } from 'react'
import { ChevronRight, KeyRound, Settings, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Overlay } from '@/components/ui/overlay'
import { FormularioCambiarContrasena } from '@/components/auth/formulario-cambiar-contrasena'
import { pedirVentanaAvisos } from '@/components/avisos/push-cliente'
import { useAvisosActivosAqui, useEnTelefono } from '@/components/avisos/estado-aqui'
import menu from '@/app/(publico)/_components/menu-movil-publico.module.css'
import { cambiarMiContrasena } from '../cuenta-actions'
import estilos from './menu-portal.module.css'
import propios from './configuracion.module.css'

/*
  CONFIGURACIÓN DEL SOCIO  ·  10/12/2026
  ---------------------------------------------------------------------------
  Encargo: «un apartado de configuración para cambio de contraseña y ajustes
  de notificaciones». Dos ajustes, y cada uno se abre ENCIMA (un formulario
  no navega):

    · «Ajustes de avisos»    → la ventana de siempre (`VentanaAvisos`).
    · «Cambiar contraseña»   → `VentanaContrasena`, con el formulario del
      panel (`FormularioCambiarContrasena`) y la misma lógica del servidor.

  En el TELÉFONO las dos filas van directas en el menú (un toque menos). En
  el ORDENADOR, el engranaje de la cabecera abre `VentanaConfiguracion` con
  las mismas filas (`FilasConfiguracion`). Todo se pide por evento: las
  ventanas viven fuera de la cabecera negra.
*/

const EVENTO_CONFIGURACION = 'orum:abrir-configuracion'
const EVENTO_CONTRASENA = 'orum:abrir-contrasena'

export function pedirConfiguracion() {
  window.dispatchEvent(new Event(EVENTO_CONFIGURACION))
}

export function pedirVentanaContrasena() {
  window.dispatchEvent(new Event(EVENTO_CONTRASENA))
}

/** Escucha un evento de ventana; `alOirlo` tiene que ser estable (`useCallback`). */
function useEvento(nombre: string, alOirlo: () => void) {
  useEffect(() => {
    window.addEventListener(nombre, alOirlo)
    return () => window.removeEventListener(nombre, alOirlo)
  }, [nombre, alOirlo])
}

/* --- Las filas (menú del teléfono y ventana del ordenador) ----------------- */

export function FilasConfiguracion({ conAvisos, alElegir }: { conAvisos: boolean; alElegir: () => void }) {
  // Los avisos solo se ofrecen en el teléfono (10/12/2026): en el ordenador,
  // Configuración es la contraseña.
  const enTelefono = useEnTelefono()
  return (
    <ul className={menu.lista}>
      {conAvisos && enTelefono && <FilaAjustesAvisos alElegir={alElegir} />}
      <li>
        <button
          type="button"
          className={[menu.fila, estilos.filaBoton].join(' ')}
          onClick={() => {
            alElegir()
            pedirVentanaContrasena()
          }}
        >
          <span className={menu.filaIcono} aria-hidden="true">
            <KeyRound size={18} />
          </span>
          <span className={[menu.filaTexto, estilos.textos].join(' ')}>
            Cambiar contraseña
            <span className={estilos.nota}>La que usas para entrar a ORUM</span>
          </span>
          <ChevronRight size={17} aria-hidden="true" className={menu.filaFlecha} />
        </button>
      </li>
    </ul>
  )
}

function FilaAjustesAvisos({ alElegir }: { alElegir: () => void }) {
  const activos = useAvisosActivosAqui()
  return (
    <li>
      <button
        type="button"
        className={[menu.fila, estilos.filaBoton].join(' ')}
        onClick={() => {
          alElegir()
          // En el mismo toque: la ventana puede pedir el permiso del teléfono.
          pedirVentanaAvisos()
        }}
      >
        <span className={menu.filaIcono} aria-hidden="true">
          <SlidersHorizontal size={18} />
        </span>
        <span className={[menu.filaTexto, estilos.textos].join(' ')}>
          Ajustes de avisos
          {activos !== null && (
            <span className={estilos.nota}>{activos ? 'Activados en este teléfono' : 'Desactivados en este teléfono'}</span>
          )}
        </span>
        <ChevronRight size={17} aria-hidden="true" className={menu.filaFlecha} />
      </button>
    </li>
  )
}

/* --- El engranaje del ordenador y su ventana ------------------------------- */

export function BotonConfiguracion({ className }: { className?: string }) {
  return (
    <Button
      variant="secondary"
      size="sm"
      pildora
      className={className}
      iconOnly
      icon={<Settings size={15} aria-hidden="true" />}
      aria-label="Configuración"
      aria-haspopup="dialog"
      onClick={pedirConfiguracion}
    />
  )
}

export function VentanaConfiguracion({ conAvisos }: { conAvisos: boolean }) {
  const [abierta, setAbierta] = useState(false)
  useEvento(
    EVENTO_CONFIGURACION,
    useCallback(() => setAbierta(true), []),
  )

  return (
    <Overlay open={abierta} onClose={() => setAbierta(false)} title="Configuración" width="440px" detent="medium">
      <div className={menu.menu}>
        <FilasConfiguracion conAvisos={conAvisos} alElegir={() => setAbierta(false)} />
      </div>
    </Overlay>
  )
}

/* --- Cambiar contraseña ---------------------------------------------------- */

export function VentanaContrasena() {
  const [abierta, setAbierta] = useState(false)
  const [hecha, setHecha] = useState(false)
  // Cada vez que se abre, el formulario empieza en blanco.
  const [vez, setVez] = useState(0)
  useEvento(
    EVENTO_CONTRASENA,
    useCallback(() => {
      setHecha(false)
      setVez((v) => v + 1)
      setAbierta(true)
    }, []),
  )
  const alGuardar = useCallback(() => setHecha(true), [])

  return (
    <Overlay
      open={abierta}
      onClose={() => setAbierta(false)}
      title="Cambiar contraseña"
      description={hecha ? undefined : 'La usarás la próxima vez que entres a ORUM.'}
      width="480px"
      detent="large"
    >
      {hecha ? (
        <div className={propios.hecho} role="status">
          <span className={propios.hechoIcono} aria-hidden="true">
            <KeyRound size={24} />
          </span>
          <p className={propios.hechoTitulo}>Contraseña actualizada</p>
          <p className={propios.hechoTexto}>Úsala la próxima vez que entres a ORUM. Aquí tu sesión sigue abierta.</p>
          <Button variant="secondary" size="md" pildora onClick={() => setAbierta(false)}>
            Listo
          </Button>
        </div>
      ) : (
        <FormularioCambiarContrasena key={vez} accion={cambiarMiContrasena} alGuardar={alGuardar} />
      )}
    </Overlay>
  )
}
