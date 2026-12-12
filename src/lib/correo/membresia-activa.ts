/**
 * Correo de membresía activa: «tu pago se recibió y tu membresía está lista».
 * Se manda una vez por membresía, cuando Mercado Pago confirma el cobro (alta o
 * renovación). Puro: arma asunto, HTML y texto; el envío y el "solo una vez" los
 * hace `lib/mercadopago/correo-membresia.ts`.
 *
 * Lleva el NÚMERO DE SOCIO: es lo que el socio tiene que guardar.
 */

import { escaparHtml } from '../shared/html'
import { envolverCorreo, filasDatos, parrafo, parrafoSecundario } from './plantilla'
import { fechaCivilLarga } from './recordatorio-vencimiento'
import type { CuerpoCorreo } from './correo'

export type InputCorreoMembresiaActiva = {
  nombre: string
  /** Número de socio de 8 dígitos. */
  numeroMembresia: string
  plan: string
  /** Fecha civil 'YYYY-MM-DD' en la que empieza la membresía de este cobro. */
  fechaInicio: string
  /** Fecha civil 'YYYY-MM-DD' hasta la que vale. */
  fechaFin: string
  /** `true` si el cobro renueva una membresía anterior (`tipo = 'renovada'`). */
  esRenovacion: boolean
  /** Dirección del carnet del socio en el portal. */
  urlPortal: string
}

export function construirCorreoMembresiaActiva(input: InputCorreoMembresiaActiva): CuerpoCorreo {
  const nombre = escaparHtml(input.nombre)
  const vence = fechaCivilLarga(input.fechaFin)
  const empieza = fechaCivilLarga(input.fechaInicio)

  const titulo = input.esRenovacion ? 'Tu membresía ORUM quedó renovada' : 'Tu membresía ORUM está activa'
  const asunto = input.esRenovacion
    ? `Tu membresía ORUM quedó renovada hasta el ${vence}`
    : 'Tu membresía ORUM está activa'

  const intro = input.esRenovacion
    ? 'Recibimos tu pago y tu membresía quedó renovada. Tu número de socio no cambia.'
    : 'Gracias por unirte a ORUM. Recibimos tu pago y tu membresía ya está activa.'

  const filas = [
    { etiqueta: 'Número de socio', valor: input.numeroMembresia },
    { etiqueta: 'Plan', valor: input.plan },
    { etiqueta: 'Vigente desde', valor: empieza },
    { etiqueta: 'Vigente hasta', valor: vence },
  ]

  const html = envolverCorreo({
    titulo,
    preheader: `Tu número de socio es ${input.numeroMembresia}. Vale hasta el ${vence}.`,
    cuerpoHtml:
      parrafo(`Hola ${nombre},`) +
      parrafo(escaparHtml(intro)) +
      filasDatos(filas),
    boton: { texto: 'Ver mi carnet', url: input.urlPortal },
    cierreHtml: parrafoSecundario(
      'Guarda tu número de socio: es el que te identifica en los comercios aliados de ORUM.',
    ),
  })

  const texto = [
    `Hola ${input.nombre},`,
    '',
    intro,
    '',
    `Número de socio: ${input.numeroMembresia}`,
    `Plan: ${input.plan}`,
    `Vigente desde: ${empieza}`,
    `Vigente hasta: ${vence}`,
    '',
    'Tu carnet:',
    input.urlPortal,
    '',
    'Guarda tu número de socio: es el que te identifica en los comercios aliados de ORUM.',
  ].join('\n')

  return { asunto, html, texto }
}
