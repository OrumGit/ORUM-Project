import { ahoraEnBogota, formatearHora } from '../comercios/horario'

/*
  LA BANDEJA DE AVISOS DEL SOCIO (la campana)  ·  10/12/2026
  ---------------------------------------------------------------------------
  Encargo: «que en la campana aparezcan las notificaciones que no he visto,
  y poder limpiarlas». Lo que se enseña son los avisos que de verdad se le
  mandaron al teléfono (`avisos_envios`, estados `enviado` y `prueba`), de
  los últimos días y que el socio no ha limpiado. Todo lo que decide qué se
  ve y cómo se dice vive aquí, puro y probado; leer y escribir, en las
  acciones del portal (`avisos-actions.ts`).

  «Sin ver» = ni lo tocó en el teléfono (`tocado_at`) ni abrió la campana
  con él dentro (`visto_at`). Sin la migración de la bandeja (`visto_at` y
  `oculto_at` no existen), cuenta solo lo tocado.
*/

/** Los estados de un aviso que llegó (o se intentó mandar) al teléfono. */
export const ESTADOS_EN_BANDEJA = ['enviado', 'prueba'] as const

/** Lo que la bandeja guarda a la vista. Lo anterior ya no sirve: el beneficio pasó. */
export const DIAS_BANDEJA = 14
export const MAX_BANDEJA = 30

/** Tope de avisos que se limpian en una sola llamada. */
export const MAX_LIMPIAR = 100

/** La fila tal como la lee el servidor (`select('*')`: las columnas nuevas pueden faltar). */
export type FilaBandeja = {
  id: number
  titulo: string | null
  cuerpo: string | null
  comercio_id: number | null
  programado_para: string
  procesado_at?: string | null
  tocado_at?: string | null
  visto_at?: string | null
}

export type AvisoBandeja = {
  id: number
  titulo: string
  cuerpo: string
  /** Al tocarlo, la ficha del comercio. Sin comercio (un aviso de prueba), no lleva a ningún sitio. */
  comercioId: number | null
  /** Cuándo llegó (ISO). */
  llego: string
  sinVer: boolean
}

export function aAvisoBandeja(fila: FilaBandeja): AvisoBandeja {
  return {
    id: fila.id,
    titulo: fila.titulo?.trim() || 'ORUM',
    cuerpo: fila.cuerpo?.trim() || 'Tienes beneficios esperándote en los comercios ORUM.',
    comercioId: fila.comercio_id ?? null,
    llego: fila.procesado_at || fila.programado_para,
    sinVer: !fila.tocado_at && !fila.visto_at,
  }
}

/** Desde cuándo se enseñan (ISO). */
export function inicioBandeja(ahora: Date): string {
  return new Date(ahora.getTime() - DIAS_BANDEJA * 86_400_000).toISOString()
}

export function contarSinVer(avisos: readonly AvisoBandeja[]): number {
  return avisos.reduce((n, a) => n + (a.sinVer ? 1 : 0), 0)
}

/** El número de la campana: con más de 9, «9+». */
export function etiquetaContador(n: number): string {
  return n > 9 ? '9+' : String(n)
}

export function textoSinVer(n: number): string {
  if (n <= 0) return 'Estás al día'
  return n === 1 ? '1 sin ver' : `${n} sin ver`
}

/** Lo que dice el lector de pantalla del botón de la campana. */
export function nombreCampana(n: number | null): string {
  if (!n) return 'Notificaciones'
  return n === 1 ? 'Notificaciones: 1 sin ver' : `Notificaciones: ${n} sin ver`
}

/** Ids que se pueden limpiar: enteros positivos, sin repetir, con tope. */
export function idsParaLimpiar(valor: unknown): number[] | null {
  if (!Array.isArray(valor) || valor.length === 0 || valor.length > MAX_LIMPIAR) return null
  const ids = new Set<number>()
  for (const v of valor) {
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v <= 0) return null
    ids.add(v)
  }
  return [...ids]
}

/* ----------------------------------------------------------- los grupos */

export type GrupoBandeja = { clave: 'hoy' | 'ayer' | 'antes'; titulo: string; avisos: AvisoBandeja[] }

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic']
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']

function restarUnDia(fecha: string): string {
  const d = new Date(`${fecha}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

function claveDeDia(llego: string, ahora: Date): GrupoBandeja['clave'] {
  const hoy = ahoraEnBogota(ahora).fecha
  const dia = ahoraEnBogota(new Date(llego)).fecha
  if (dia === hoy) return 'hoy'
  return dia === restarUnDia(hoy) ? 'ayer' : 'antes'
}

/** Hoy, Ayer y Antes, en ese orden y cada uno del más reciente al más viejo. Sin grupos vacíos. */
export function agruparPorDia(avisos: readonly AvisoBandeja[], ahora: Date): GrupoBandeja[] {
  const grupos: GrupoBandeja[] = [
    { clave: 'hoy', titulo: 'Hoy', avisos: [] },
    { clave: 'ayer', titulo: 'Ayer', avisos: [] },
    { clave: 'antes', titulo: 'Antes', avisos: [] },
  ]
  const ordenados = [...avisos].sort((a, b) => Date.parse(b.llego) - Date.parse(a.llego))
  for (const a of ordenados) grupos.find((g) => g.clave === claveDeDia(a.llego, ahora))!.avisos.push(a)
  return grupos.filter((g) => g.avisos.length > 0)
}

function horaBogota(instante: Date): string {
  const { minutos } = ahoraEnBogota(instante)
  const hh = String(Math.floor(minutos / 60)).padStart(2, '0')
  const mm = String(minutos % 60).padStart(2, '0')
  return formatearHora(`${hh}:${mm}`)
}

/**
 * Cuándo llegó, dicho como en un teléfono: «Ahora», «Hace 12 min», y desde
 * la hora, la hora («3:40 p. m.»); antes de ayer, con el día
 * («lun 8 dic · 3:40 p. m.»). Hora de Colombia.
 */
export function cuandoLlego(llego: string, ahora: Date): string {
  const instante = new Date(llego)
  const minutos = Math.floor((ahora.getTime() - instante.getTime()) / 60_000)
  if (minutos < 1) return 'Ahora'
  if (minutos < 60) return `Hace ${minutos} min`
  const hora = horaBogota(instante)
  if (claveDeDia(llego, ahora) !== 'antes') return hora
  const local = new Date(instante.getTime() - 5 * 3_600_000)
  return `${DIAS[local.getUTCDay()]} ${local.getUTCDate()} ${MESES[local.getUTCMonth()]} · ${hora}`
}

/* -------------------------------------------------------- sin migración */

/** La base aún no tiene `visto_at` / `oculto_at` (falta `20261210120000_avisos_bandeja.sql`). */
export function faltaMigracionBandeja(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false
  if (error.code === '42703' || error.code === 'PGRST204') return true
  return /visto_at|oculto_at/.test(error.message ?? '')
}
