/*
  QUÉ BENEFICIO LE TOCA A UN SOCIO EN UN AVISO  ·  09/12/2026
  ---------------------------------------------------------------------------
  Se elige JUSTO ANTES de enviar (nunca a primera hora), para comprobar en
  ese minuto que el beneficio vale y que el comercio está abierto. Reglas,
  del plan aprobado (`docs/plan-notificaciones-diarias.md`, 1.2 y 1.3):

    1. Del grupo que pide el hueco (comida o servicio; `cualquiera` = los dos).
    2. Que valga y que alguna sede atienda AHORA (con media hora por delante:
       no se anuncia algo que se acaba en cinco minutos) o dentro de 45 o 90
       minutos. Misma regla que «Disponible ahora» y que la caja.
    3. Sin repetir: el mismo comercio, no dos veces el mismo día ni en dos
       días seguidos; el mismo beneficio, no antes de 7 días; uno de
       «frecuencia baja» (salud, odontología, auditorio), no antes de 30.
    4. Prioridad: los FAVORITOS del socio; luego, el viernes y el sábado en
       la tarde, los planes de fin de semana; luego lo que vale pocos días; y
       luego el resto. Dentro de cada grupo, al azar.
    5. De un comercio con sus beneficios ordenados solo entra el MÁS
       IMPORTANTE de los que pueden salir: el secundario, cuando el principal
       hoy no vale o ya se mandó hace poco (13/12/2026).

  Puro y probado: no lee la base ni el reloj.
*/

import { sedeAbiertaAhora, usoDisponibleAhora, type SedeHorario } from '../publico/directorio'
import type { FranjaPromocion } from '../comercios/franjas-promocion'
import { ahoraEnBogota } from '../comercios/horario'
import { sumarDiasISO } from '../shared/fecha'
import { porImportancia } from '../comercios/importancia'
import { casaConTipo, esPlan, grupoDeComercio, type CategoriaAviso } from './grupos'
import type { TipoAviso, Tramo } from './tramos'

export type Candidato = {
  promocionId: number
  comercioId: number
  comercioNombre: string
  categorias: CategoriaAviso[]
  /** `porcentaje` · `monto_fijo` · `dos_por_uno` · `regalo` */
  tipoBeneficio: string
  valor: number | null
  /** El precio final, si es lo que se le enseña al socio en vez del descuento. */
  precioSocio?: number | null
  /** Su puesto en el comercio (1 = principal); sin él, no está ordenado. */
  importancia?: number | null
  /** El título del beneficio en el panel («20% de descuento en toda la carta»). */
  tituloBeneficio: string
  dias: number[] | null
  franjas: FranjaPromocion[] | null
  /** Fechas de vigencia, 'YYYY-MM-DD' (`null` = sin límite). */
  desde: string | null
  hasta: string | null
  sedes: SedeHorario[]
  frecuenciaBaja: boolean
}

/** Un aviso ya enviado (o elegido) a este socio. */
export type EnvioPrevio = { comercioId: number | null; promocionId: number | null; fecha: string }

const MINUTO = 60_000

function valeEn(c: Candidato, instante: Date): boolean {
  return (
    usoDisponibleAhora(
      { tipo: c.tipoBeneficio, dias: c.dias, franjas: c.franjas, desde: c.desde, hasta: c.hasta },
      instante,
    ) && sedeAbiertaAhora(c.sedes, null, instante)
  )
}

/**
 * ¿Se puede usar ahora o enseguida? Ahora cuenta solo si sigue valiendo media
 * hora después; si no, vale si empieza dentro de 45 o de 90 minutos.
 */
export function disponibleCerca(c: Candidato, instante: Date): boolean {
  const en = (min: number) => new Date(instante.getTime() + min * MINUTO)
  return (valeEn(c, instante) && valeEn(c, en(30))) || valeEn(c, en(45)) || valeEn(c, en(90))
}

/** ¿Vale pocos días? Así se le da su turno antes de que se acabe. */
export function valePocosDias(c: Candidato, hoy: string): boolean {
  const dias = c.franjas?.length ? new Set(c.franjas.flatMap((f) => f.dias)).size : (c.dias?.length ?? 7)
  if (dias > 0 && dias <= 3) return true
  return c.hasta !== null && c.hasta <= sumarDiasISO(hoy, 3)
}

/** ¿Lo impiden las reglas de no repetir? */
export function yaSeRepite(c: Candidato, previos: readonly EnvioPrevio[], hoy: string): boolean {
  const ayer = sumarDiasISO(hoy, -1)
  const semana = sumarDiasISO(hoy, -6)
  const mes = sumarDiasISO(hoy, -29)
  return previos.some(
    (p) =>
      (p.comercioId === c.comercioId && p.fecha >= ayer) ||
      (p.promocionId === c.promocionId && p.fecha >= (c.frecuenciaBaja ? mes : semana)),
  )
}

/** De cada comercio ORDENADO por el administrador, su beneficio más importante. */
function soloElPrincipal(candidatos: readonly Candidato[]): Candidato[] {
  const mejor = new Map<number, Candidato>()
  const orden = (c: Candidato) => ({ id: c.promocionId, importancia: c.importancia })
  for (const c of candidatos) {
    const otro = mejor.get(c.comercioId)
    if (!otro || porImportancia(orden(c), orden(otro)) < 0) mejor.set(c.comercioId, c)
  }
  return candidatos.filter((c) => {
    const primero = mejor.get(c.comercioId)!
    return primero.importancia == null || primero === c
  })
}

export type PeticionAviso = {
  candidatos: readonly Candidato[]
  tipo: TipoAviso
  tramo: Tramo
  instante: Date
  favoritos: ReadonlySet<number>
  previos: readonly EnvioPrevio[]
  azar: () => number
}

/** Los que pueden salir en este aviso, ya ordenados en grupos de prioridad. */
export function gruposDePrioridad(p: PeticionAviso): Candidato[][] {
  const { fecha: hoy } = ahoraEnBogota(p.instante)
  const diaSemana = new Date(`${hoy}T12:00:00Z`).getUTCDay() // 0 = domingo … 6 = sábado
  const finDeSemana = p.tramo === 'tarde' && p.tipo !== 'comida' && (diaSemana === 5 || diaSemana === 6)

  const validos = soloElPrincipal(
    p.candidatos.filter(
      (c) =>
        casaConTipo(grupoDeComercio(c.categorias), p.tipo) &&
        !yaSeRepite(c, p.previos, hoy) &&
        disponibleCerca(c, p.instante),
    ),
  )
  const grupos: Candidato[][] = [[], [], [], []]
  for (const c of validos) {
    if (p.favoritos.has(c.comercioId)) grupos[0].push(c)
    else if (finDeSemana && esPlan(c.categorias)) grupos[1].push(c)
    else if (valePocosDias(c, hoy)) grupos[2].push(c)
    else grupos[3].push(c)
  }
  return grupos.filter((g) => g.length > 0)
}

/** El beneficio de este aviso, o `null` si ahora no hay ninguno que sirva. */
export function elegirBeneficio(p: PeticionAviso): Candidato | null {
  const [primero] = gruposDePrioridad(p)
  if (!primero) return null
  return primero[Math.min(primero.length - 1, Math.floor(p.azar() * primero.length))]
}
