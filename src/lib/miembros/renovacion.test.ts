import { describe, expect, it } from 'vitest'
import {
  avisoRenovacion,
  DIAS_ANTES_RENOVACION,
  duracionLegible,
  inicioRenovacion,
  sumarDiasCivil,
  ventanaRenovacion,
} from './renovacion'

describe('avisoRenovacion', () => {
  it('no avisa con más de 5 días de margen', () => {
    expect(avisoRenovacion('2026-12-10', '2026-12-04')).toBeNull()
  })

  it('avisa con 5 días, el primer día de la ventana', () => {
    expect(avisoRenovacion('2026-12-10', '2026-12-05')).toEqual({
      diasRestantes: 5,
      texto: 'Vence en 5 días',
    })
  })

  it('dice Vence mañana con 1 día y Vence hoy el último día', () => {
    expect(avisoRenovacion('2026-12-10', '2026-12-09')?.texto).toBe('Vence mañana')
    expect(avisoRenovacion('2026-12-10', '2026-12-10')?.texto).toBe('Vence hoy')
  })

  it('no avisa si ya venció (el carnet ya no aparece)', () => {
    expect(avisoRenovacion('2026-12-10', '2026-12-11')).toBeNull()
  })

  it('cuenta bien a través de fin de mes', () => {
    expect(avisoRenovacion('2027-01-02', '2026-12-29')?.texto).toBe('Vence en 4 días')
  })
})

describe('ventanaRenovacion', () => {
  it('deja renovar cuando faltan exactamente 5 días', () => {
    expect(ventanaRenovacion('2026-12-10', '2026-12-05')).toEqual({ puedeRenovar: true })
  })

  it('deja renovar el día del vencimiento', () => {
    expect(ventanaRenovacion('2026-12-10', '2026-12-10')).toEqual({ puedeRenovar: true })
  })

  it('deja renovar cuando ya venció', () => {
    expect(ventanaRenovacion('2026-12-10', '2026-12-20')).toEqual({ puedeRenovar: true })
  })

  it('deja renovar si no tiene ninguna membresía', () => {
    expect(ventanaRenovacion(null, '2026-12-02')).toEqual({ puedeRenovar: true })
  })

  it('no deja renovar con 6 días o más, y dice desde cuándo sí', () => {
    expect(ventanaRenovacion('2026-12-10', '2026-12-04')).toEqual({
      puedeRenovar: false,
      abreEl: '2026-12-05',
    })
  })

  it('cruza bien el cambio de mes al calcular la fecha de apertura', () => {
    expect(ventanaRenovacion('2027-01-03', '2026-12-20')).toEqual({
      puedeRenovar: false,
      abreEl: '2026-12-29',
    })
  })
})

describe('sumarDiasCivil', () => {
  it('resta días sin depender de la zona horaria', () => {
    expect(sumarDiasCivil('2026-03-01', -DIAS_ANTES_RENOVACION)).toBe('2026-02-24')
  })
})

describe('inicioRenovacion', () => {
  it('vigente: el día siguiente a su fin', () => {
    expect(inicioRenovacion('2027-01-07', '2027-01-03')).toBe('2027-01-08')
    expect(inicioRenovacion('2026-12-31', '2026-12-31')).toBe('2027-01-01')
  })

  it('vencida o sin membresía: hoy', () => {
    expect(inicioRenovacion('2026-11-30', '2026-12-04')).toBe('2026-12-04')
    expect(inicioRenovacion(null, '2026-12-04')).toBe('2026-12-04')
  })
})

describe('duracionLegible', () => {
  it('meses y años como se dicen', () => {
    expect(duracionLegible(1)).toBe('Un mes')
    expect(duracionLegible(3)).toBe('3 meses')
    expect(duracionLegible(12)).toBe('Un año')
    expect(duracionLegible(24)).toBe('2 años')
  })

  it('sin dato válido, nada', () => {
    for (const v of [null, undefined, 0, -1, 1.5]) expect(duracionLegible(v)).toBeNull()
  })
})
