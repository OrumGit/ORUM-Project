/*
  RENOVAR POR NÚMERO  ·  puro (04/12/2026)
  ---------------------------------------------------------------------------
  Encargo del administrador: «los empleados únicamente pueden registrar
  clientes, ver cuántas y cuáles membresías han vendido y venderlas. Van a
  poder renovar membresías, pero únicamente poniendo el número, para evitar
  que conozcan información de los miembros; esa es exclusiva del
  administrador».

  Así que el empleado no busca a nadie por nombre ni ve fichas: escribe el
  número del carnet y el panel le dice lo justo para no renovarle a otro —el
  nombre de pila y la inicial del apellido («Juan V.»)— y desde cuándo
  contaría la renovación. Nada más: ni cédula, ni teléfono, ni correo, ni
  historial.
*/

import { calcularFechaInicioRenovacion } from './membresias'

/** Largo del número de membresía (el del carnet): 8 cifras. */
const LARGO = 8

/**
 * Lo que se escribió, como número de membresía: solo cifras y con los ceros
 * de delante que falten («16449» → «00016449», que es como lo imprime el
 * carnet pero no como lo teclea la gente). `null` si no hay cifras o sobran.
 */
export function normalizarNumeroMembresia(texto: string): string | null {
  const cifras = String(texto ?? '').replace(/\D/g, '')
  if (cifras.length === 0 || cifras.length > LARGO) return null
  if (/^0+$/.test(cifras)) return null
  return cifras.padStart(LARGO, '0')
}

/**
 * El nombre que ve el empleado para confirmar a quién le renueva: el primer
 * nombre y la inicial del primer apellido («Juan Sebastián» + «Veloza
 * Ruiz» → «Juan V.»). Nunca el nombre completo.
 */
export function nombreDiscreto(nombres: string, apellidos: string): string {
  const pila = String(nombres ?? '').trim().split(/\s+/)[0] ?? ''
  const inicial = Array.from(String(apellidos ?? '').trim())[0] ?? ''
  const nombre = pila ? pila.charAt(0).toLocaleUpperCase('es-CO') + pila.slice(1) : ''
  if (!nombre) return inicial ? `${inicial.toLocaleUpperCase('es-CO')}.` : 'Socio'
  return inicial ? `${nombre} ${inicial.toLocaleUpperCase('es-CO')}.` : nombre
}

/** Lo que el empleado necesita saber de la membresía para renovarla. */
export type SituacionRenovacion = {
  /** ¿Tiene una membresía vigente hoy? */
  vigente: boolean
  /** Hasta cuándo vale la vigente ('YYYY-MM-DD'), o `null`. */
  vigenteHasta: string | null
  /** Día en que empezaría la renovación: el siguiente al fin de la vigente, u hoy. */
  inicio: string
}

/**
 * La situación de la membresía a partir de la ÚLTIMA activa (la regla de
 * `derivarEstadoMembresia`: vigente = `activa` y `fecha_fin >= hoy`).
 */
export function situacionRenovacion(
  hoy: string,
  ultimaActiva: { fecha_fin: string } | null,
): SituacionRenovacion {
  const fin = ultimaActiva?.fecha_fin ?? null
  const vigente = fin !== null && fin >= hoy
  return {
    vigente,
    vigenteHasta: vigente ? fin : null,
    inicio: calcularFechaInicioRenovacion(hoy, fin),
  }
}
