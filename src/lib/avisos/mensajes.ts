/*
  EL TEXTO DE CADA AVISO  ·  09/12/2026
  ---------------------------------------------------------------------------
  Un beneficio con mensaje propio (`mensajes-propios.ts`) usa el suyo,
  siempre que el beneficio siga como estaba al escribirlo. Si no, una
  plantilla estándar (sección 5 del plan), armada con los datos de hoy:

    {comercio}   el nombre del comercio
    {beneficio}  el título del beneficio en el panel (y su precio final, si
                 es lo que el administrador eligió enseñar)
    {valor}      el número («20»)
    {cuando}     «hoy», «hoy hasta las 8:00 p. m.» o «hoy desde las 3:00 p. m.»

  Cada tipo tiene dos versiones, y según el comercio una tercera con el
  color de su categoría; se alternan para que no se repita siempre la misma.

  iOS enseña solo título y texto (sin imagen ni botones), y en la pantalla
  bloqueada corta lo largo: título de unos 45 caracteres, texto de unos 140.

  Puro y probado.
*/

import { estadoPromocion } from '../comercios/franjas-promocion'
import { formatearHora } from '../comercios/horario'
import type { Candidato } from './elegir'
import { colorDePlantilla, type ColorPlantilla } from './grupos'
import { MENSAJES_PROPIOS, type MensajePropio } from './mensajes-propios'

export type TextoAviso = { titulo: string; cuerpo: string; propio: boolean }

export const LARGO_TITULO = 48
export const LARGO_CUERPO = 150

/** Recorta con «…» sin partir una palabra (si se puede). */
export function recortar(texto: string, maximo: number): string {
  const limpio = texto.replace(/\s+/g, ' ').trim()
  if (limpio.length <= maximo) return limpio
  const corte = limpio.slice(0, maximo - 1)
  const espacio = corte.lastIndexOf(' ')
  return `${(espacio > maximo * 0.6 ? corte.slice(0, espacio) : corte).replace(/[\s,.;:·—-]+$/, '')}…`
}

const dias = (d: readonly number[] | null | undefined) =>
  d && d.length > 0 && d.length < 7 ? [...d].sort((a, b) => a - b) : null

const franjas = (f: Candidato['franjas']) =>
  f && f.length > 0
    ? f
        .map((x) => ({ dias: [...x.dias].sort((a, b) => a - b), desde: x.desde, hasta: x.hasta }))
        .sort((a, b) => `${a.desde}${a.dias}`.localeCompare(`${b.desde}${b.dias}`))
    : null

/** ¿El beneficio sigue como estaba cuando se escribió su mensaje? */
export function mensajeSigueValiendo(m: MensajePropio, c: Candidato): boolean {
  const valor = (v: number | null) => (v === null || v === undefined ? null : Number(v))
  // Con el precio final a la vista, el mensaje tiene que decir ESE precio: el
  // descuento puede quedar igual aunque cambien los dos precios.
  const precio = c.precioSocio ? c.precioSocio.toLocaleString('es-CO') : null
  if (precio && !`${m.titulo} ${m.cuerpo}`.includes(precio)) return false
  return (
    m.segun.tipo === c.tipoBeneficio &&
    valor(m.segun.valor) === valor(c.valor) &&
    JSON.stringify(dias(m.segun.dias)) === JSON.stringify(dias(c.dias)) &&
    JSON.stringify(franjas(m.segun.franjas)) === JSON.stringify(franjas(c.franjas))
  )
}

/** «hoy», «hoy hasta las 8:00 p. m.» o «hoy desde las 3:00 p. m.». */
export function textoCuando(c: Candidato, instante: Date): string {
  const estado = estadoPromocion(c.dias, c.franjas ?? undefined, instante)
  if (estado.tipo === 'aplica' && estado.hasta && estado.hasta < '23:59') {
    return `hoy hasta las ${formatearHora(estado.hasta)}`
  }
  if (estado.tipo === 'mas_tarde') return `hoy desde las ${formatearHora(estado.desde)}`
  return 'hoy'
}

type Plantilla = { titulo: string; cuerpo: string }

const POR_TIPO: Record<string, Plantilla[]> = {
  porcentaje: [
    { titulo: '💥 {valor}% menos en {comercio}', cuerpo: 'Tienes {beneficio} en {comercio}, {cuando}. Muestra tu carnet ORUM y listo.' },
    { titulo: '🔥 Hoy pagas menos en {comercio}', cuerpo: '{beneficio}, {cuando}. Es tu beneficio por ser socio ORUM.' },
  ],
  dos_por_uno: [
    { titulo: '👯 2x1 en {comercio}', cuerpo: '{beneficio}, {cuando}. Invita a alguien: hoy pagan uno.' },
    { titulo: '🎉 Hoy es de a dos', cuerpo: '{comercio} tiene {beneficio}, {cuando}. Plan perfecto para compartir.' },
  ],
  regalo: [
    { titulo: '🎁 Tienes un regalo en {comercio}', cuerpo: '{beneficio}, por ser socio ORUM. Pasa {cuando} y reclámalo.' },
    { titulo: '🎁 Esto va por la casa', cuerpo: 'En {comercio}: {beneficio}. Solo tienes que mostrar tu carnet, {cuando}.' },
  ],
  monto_fijo: [
    { titulo: '🏷️ Precio de socio en {comercio}', cuerpo: '{beneficio}. Válido {cuando} con tu carnet ORUM.' },
    { titulo: '💸 Hoy ahorras en {comercio}', cuerpo: '{beneficio}. Aprovecha que {cuando} aplica.' },
  ],
}

const POR_COLOR: Record<Exclude<ColorPlantilla, null>, Plantilla> = {
  comida: { titulo: '🍽️ ¿Ya sabes dónde comer hoy?', cuerpo: '{comercio} te espera con {beneficio}, {cuando}.' },
  bar: { titulo: '🥂 El plan de esta noche', cuerpo: '{beneficio} en {comercio}, {cuando}. Tú pones la compañía.' },
  cafe: { titulo: '☕ Una pausa dulce', cuerpo: '{beneficio} en {comercio}, {cuando}.' },
  belleza: { titulo: '✨ Hoy toca consentirte', cuerpo: '{beneficio} en {comercio}. Reserva tu cita.' },
  salud: { titulo: '🤍 Cuidarte también ahorra', cuerpo: '{beneficio} en {comercio}. Pide tu cita.' },
  deporte: { titulo: '💪 Tu mejor versión, con descuento', cuerpo: '{beneficio} en {comercio}.' },
  viajes: { titulo: '🌄 Tu próxima escapada', cuerpo: '{beneficio} con {comercio}.' },
  ninos: { titulo: '🎈 Plan con los peques', cuerpo: '{beneficio} en {comercio}. ¡A jugar!' },
  compras: { titulo: '🛍️ Date un gusto', cuerpo: '{beneficio} en {comercio}.' },
}

/** Las plantillas que le sirven a este beneficio, en orden. */
export function plantillasPara(c: Candidato): Plantilla[] {
  const base = POR_TIPO[c.tipoBeneficio] ?? POR_TIPO.porcentaje
  const color = colorDePlantilla(c.categorias)
  return color ? [...base, POR_COLOR[color]] : base
}

function rellenar(texto: string, c: Candidato, cuando: string): string {
  const titulo = c.tituloBeneficio.replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '')
  // Con el precio final elegido, se dice: «Combo 3 mini burgers a $22.900».
  const cifra = c.precioSocio ? c.precioSocio.toLocaleString('es-CO') : null
  const beneficio = cifra && !titulo.includes(cifra) ? `${titulo} a $${cifra}` : titulo
  return texto
    .replace(/\{comercio\}/g, c.comercioNombre.trim())
    .replace(/\{beneficio\}/g, beneficio)
    .replace(/\{valor\}/g, c.valor === null ? '' : String(Number(c.valor)))
    .replace(/\{cuando\}/g, cuando)
    .replace(/(^|[.!?]\s+)([a-záéíóúñ])/g, (_, antes: string, letra: string) => antes + letra.toUpperCase())
}

/**
 * El título y el texto del aviso. `variante` elige entre las plantillas
 * (cualquier entero: se toma el resto); el mismo beneficio otro día puede
 * salir con otra.
 */
export function armarMensaje(c: Candidato, instante: Date, variante: number): TextoAviso {
  const propio = MENSAJES_PROPIOS[c.promocionId]
  if (propio && mensajeSigueValiendo(propio, c)) {
    return {
      titulo: recortar(propio.titulo, LARGO_TITULO),
      cuerpo: recortar(propio.cuerpo, LARGO_CUERPO),
      propio: true,
    }
  }
  const lista = plantillasPara(c)
  const p = lista[Math.abs(Math.trunc(variante)) % lista.length]
  const cuando = textoCuando(c, instante)
  return {
    titulo: recortar(rellenar(p.titulo, c, cuando), LARGO_TITULO),
    cuerpo: recortar(rellenar(p.cuerpo, c, cuando), LARGO_CUERPO),
    propio: false,
  }
}

/** ¿Es de frecuencia baja (salud, odontología, el auditorio)? */
export function esDeFrecuenciaBaja(promocionId: number): boolean {
  return MENSAJES_PROPIOS[promocionId]?.frecuenciaBaja === true
}

/** El aviso de prueba cuando ahora no hay ningún beneficio que sirva. */
export const AVISO_DE_PRUEBA_SIN_BENEFICIO: Omit<TextoAviso, 'propio'> = {
  titulo: '✨ Así te llegarán tus avisos',
  cuerpo: 'Durante el día te contaremos qué beneficios tienes disponibles en los comercios ORUM. ¡Ya quedaste listo!',
}
