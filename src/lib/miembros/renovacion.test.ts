import { describe, expect, it } from 'vitest'
import { DIAS_ANTES_RENOVACION, sumarDiasCivil, ventanaRenovacion } from './renovacion'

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
