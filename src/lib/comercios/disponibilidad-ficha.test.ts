import { describe, expect, it } from 'vitest'
import { disponibilidadEnFicha } from './disponibilidad-ficha'
import { festivoSinHorario, type HorarioSucursal } from './horario'

const semana = (
  abre: string | null,
  cierra: string | null,
  almuerzo: [string, string] | null = null,
  dias = [1, 2, 3, 4, 5, 6, 7],
): HorarioSucursal =>
  dias.map((dia) => ({
    dia,
    abre,
    cierra,
    almuerzoDesde: almuerzo?.[0] ?? null,
    almuerzoHasta: almuerzo?.[1] ?? null,
  }))

/** Martes 15/12/2026 a esa hora de Colombia. */
const martes = (hhmm: string) => new Date(`2026-12-15T${hhmm}:00-05:00`)
const oficina = semana('09:00', '18:00', ['12:00', '14:00'])
const noche = semana('17:00', '02:00')

describe('disponibilidadEnFicha', () => {
  it('con el local abierto dice lo de la promoción', () => {
    expect(disponibilidadEnFicha(null, null, [oficina], martes('10:00'))).toEqual({
      tipo: 'aplica',
      palabra: 'Disponible hoy',
      detalle: null,
    })
  })

  it('con el local cerrado no dice «Disponible»: dice desde cuándo', () => {
    const d = disponibilidadEnFicha(null, null, [oficina], martes('07:30'))
    expect(d.tipo).toBe('mas_tarde')
    expect(d.palabra).toContain('9:00')
    expect(d.detalle).toBe('el local está cerrado ahora')
    // En el almuerzo, cuando vuelven.
    expect(disponibilidadEnFicha(null, null, [oficina], martes('13:00')).palabra).toContain('2:00')
  })

  it('si ya cerró por hoy, o hoy no abre, hoy no está disponible', () => {
    const cerrado = { tipo: 'hoy_no', palabra: 'Hoy no disponible', detalle: 'el local está cerrado' }
    expect(disponibilidadEnFicha(null, null, [oficina], martes('20:00'))).toEqual(cerrado)
    const sinMartes = semana('09:00', '18:00', null, [1, 3, 4, 5, 6, 7])
    expect(disponibilidadEnFicha(null, null, [sinMartes], martes('10:00'))).toEqual(cerrado)
    // La franja de hoy empieza después del cierre.
    const tarde = [{ dias: [2], desde: '19:00', hasta: '21:00' }]
    expect(disponibilidadEnFicha([2], tarde, [oficina], martes('10:00'))).toEqual(cerrado)
  })

  it('espera a que coincidan la franja y el local', () => {
    // La promoción empieza a las 4, pero abren a las 5.
    const franja = [{ dias: [2], desde: '16:00', hasta: '20:00' }]
    const d = disponibilidadEnFicha([2], franja, [noche], martes('10:00'))
    expect(d.palabra).toContain('5:00')
    // La franja es la que falta: sin más explicación.
    expect(disponibilidadEnFicha([2], franja, [oficina], martes('10:00'))).toMatchObject({
      tipo: 'mas_tarde',
      detalle: null,
    })
  })

  it('basta una sede abierta, y pasada la medianoche sigue abierta', () => {
    expect(disponibilidadEnFicha(null, null, [oficina, noche], martes('20:00')).tipo).toBe('aplica')
    expect(disponibilidadEnFicha(null, null, [noche], martes('01:00')).tipo).toBe('aplica')
  })

  it('sin horario cargado o sin sedes no inventa un «cerrado»', () => {
    expect(disponibilidadEnFicha(null, null, [[]], martes('03:00')).palabra).toBe('Disponible hoy')
    expect(disponibilidadEnFicha(null, null, [], martes('03:00')).palabra).toBe('Disponible hoy')
  })

  it('un día que no toca sigue sin tocar, abran o no', () => {
    expect(disponibilidadEnFicha([6], null, [oficina], martes('10:00'))).toEqual({
      tipo: 'hoy_no',
      palabra: 'Hoy no disponible',
      detalle: null,
    })
  })
})

describe('festivoSinHorario', () => {
  const navidad = new Date('2026-12-25T10:00:00-05:00')
  it('solo en un festivo, con horario y sin regla de festivos', () => {
    expect(festivoSinHorario(oficina, navidad)).toBe(true)
    expect(festivoSinHorario(oficina, martes('10:00'))).toBe(false)
    expect(festivoSinHorario([], navidad)).toBe(false)
    expect(festivoSinHorario([...oficina, ...semana(null, null, null, [8])], navidad)).toBe(false)
  })
})
