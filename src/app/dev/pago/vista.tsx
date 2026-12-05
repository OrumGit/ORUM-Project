'use client'

import { useState } from 'react'
import { CompletarMembresia } from '@/app/(publico)/registro/completar/_components/completar-membresia'
import { EstadoPago, type Vista } from '@/app/(publico)/registro/pago/_components/estado-pago'
import type { RespuestaPago } from '@/app/(publico)/registro/pago/actions'
import { FlujoRegistro, type PlanRegistro } from '@/app/(publico)/registro/_components/flujo-registro'
import { PaginaRegistro, VentanaRegistro } from '@/app/(publico)/registro/_components/ventana-registro'
import { Overlay } from '@/components/ui/overlay'

const PLANES: PlanRegistro[] = [
  { id: 1, nombre: 'Mensual', precio: 30000, precioTexto: '$30.000', periodo: 'mes' },
  { id: 2, nombre: 'Anual', precio: 250000, precioTexto: '$250.000', periodo: 'año' },
]
const CIUDADES = [
  { id: 1, nombre: 'Bogotá' },
  { id: 2, nombre: 'Tuluá' },
]
const SOCIO = {
  nombre: 'Daniela',
  nombreCompleto: 'Daniela Gómez Ruiz',
  numero: '00012345',
  plan: 'Anual',
  vigenteHasta: '23 nov 2027',
  pagado: '$250.000',
  empiezaEl: null,
}

export function VistaPago({ caso }: { caso: string }) {
  if (caso === 'pagina') return <PaginaRegistro planes={PLANES} ciudades={CIUDADES} planInicial={2} />
  if (caso === 'completar') return <CompletarMembresia nombre="Daniela" planes={PLANES} planInicial={2} />

  const vistas: Record<string, Vista> = {
    confirmando: 'confirmando',
    tardando: 'tardando',
    rechazado: 'rechazado',
    pendiente: 'pendiente',
    bienvenida: 'activa',
  }
  if (caso === 'bienvenida') return <BienvenidaRepetible />

  // Quien YA era socio y renovó (04/12/2026): sin bienvenida.
  const renovaciones: Record<string, RespuestaPago> = {
    renovada: { estado: 'activa', socio: { ...SOCIO, plan: 'Mensual', vigenteHasta: '3 ene 2027', pagado: '$30.000' }, renovacion: true },
    'renovada-antes': {
      estado: 'activa',
      socio: { ...SOCIO, plan: 'Mensual', vigenteHasta: '7 feb 2027', pagado: '$30.000', empiezaEl: '8 ene 2027' },
      renovacion: true,
    },
    'renovacion-confirmando': { estado: 'confirmando', renovacion: true },
    'renovacion-rechazado': { estado: 'rechazado', renovacion: true },
    'renovacion-pendiente': { estado: 'pendiente', renovacion: true },
  }
  if (caso in renovaciones) {
    const respuesta = renovaciones[caso]
    return <EstadoPago vistaPrevia={{ vista: respuesta.estado, respuesta }} />
  }

  if (caso in vistas) {
    return (
      <EstadoPago
        vistaPrevia={{
          vista: vistas[caso],
          respuesta: caso === 'bienvenida' ? { estado: 'activa', socio: SOCIO, renovacion: false } : undefined,
        }}
      />
    )
  }

  // La ventana, en el paso pedido (1 por defecto).
  const paso = caso === 'codigo' ? 2 : caso === 'pagar' ? 3 : 1
  if (paso === 1) return <VentanaRegistro planes={PLANES} ciudades={CIUDADES} planInicial={2} />
  return (
    <FlujoRegistro
      planes={PLANES}
      ciudades={CIUDADES}
      planInicial={2}
      vistaPrevia={{ paso, correo: 'daniela.gomez@gmail.com', nombre: 'Daniela' }}
      marco={({ encabezado, cuerpo, pie, titulo }) => (
        <Overlay open onClose={() => {}} ariaLabel={titulo} encabezado={encabezado} footer={pie} width="620px">
          {cuerpo}
        </Overlay>
      )}
    />
  )
}

/** La bienvenida con un botón para volver a ver su animación (solo vista previa). */
function BienvenidaRepetible() {
  const [vez, setVez] = useState(0)
  return (
    <>
      <button
        type="button"
        onClick={() => setVez((n) => n + 1)}
        style={{ position: 'fixed', top: 16, right: 16, zIndex: 10, padding: '8px 14px', borderRadius: 999, cursor: 'pointer' }}
      >
        Repetir la animación
      </button>
      <EstadoPago
        key={vez}
        vistaPrevia={{ vista: 'activa', respuesta: { estado: 'activa', socio: SOCIO, renovacion: false } }}
      />
    </>
  )
}
