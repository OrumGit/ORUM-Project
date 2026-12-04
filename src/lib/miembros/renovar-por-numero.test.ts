import { describe, expect, it } from 'vitest'
import { nombreDiscreto, normalizarNumeroMembresia, situacionRenovacion } from './renovar-por-numero'

describe('normalizarNumeroMembresia', () => {
  it('deja el número del carnet tal cual', () => {
    expect(normalizarNumeroMembresia('00016449')).toBe('00016449')
  })

  it('pone los ceros de delante que faltan', () => {
    expect(normalizarNumeroMembresia('16449')).toBe('00016449')
    expect(normalizarNumeroMembresia('7')).toBe('00000007')
  })

  it('quita espacios, puntos y guiones', () => {
    expect(normalizarNumeroMembresia(' 0001 6449 ')).toBe('00016449')
    expect(normalizarNumeroMembresia('000-16.449')).toBe('00016449')
  })

  it('rechaza lo vacío, lo que no tiene cifras, los ceros y lo que sobra', () => {
    expect(normalizarNumeroMembresia('')).toBeNull()
    expect(normalizarNumeroMembresia('abc')).toBeNull()
    expect(normalizarNumeroMembresia('0000')).toBeNull()
    expect(normalizarNumeroMembresia('123456789')).toBeNull()
  })
})

describe('nombreDiscreto', () => {
  it('primer nombre e inicial del primer apellido', () => {
    expect(nombreDiscreto('Juan Sebastián', 'Veloza Ruiz')).toBe('Juan V.')
  })

  it('nunca enseña el nombre completo', () => {
    const texto = nombreDiscreto('María José', 'Gómez')
    expect(texto).toBe('María G.')
    expect(texto).not.toContain('José')
    expect(texto).not.toContain('Gómez')
  })

  it('arregla mayúsculas y espacios', () => {
    expect(nombreDiscreto('  ana ', ' ñuñez')).toBe('Ana Ñ.')
  })

  it('sin apellido o sin nombre', () => {
    expect(nombreDiscreto('Ana', '')).toBe('Ana')
    expect(nombreDiscreto('', 'Pérez')).toBe('P.')
    expect(nombreDiscreto('', '')).toBe('Socio')
  })
})

describe('situacionRenovacion', () => {
  const hoy = '2026-12-04'

  it('vigente: empieza el día siguiente a su fin', () => {
    expect(situacionRenovacion(hoy, { fecha_fin: '2026-12-31' })).toEqual({
      vigente: true,
      vigenteHasta: '2026-12-31',
      inicio: '2027-01-01',
    })
  })

  it('vence hoy: sigue vigente y la renovación empieza mañana', () => {
    expect(situacionRenovacion(hoy, { fecha_fin: hoy })).toEqual({
      vigente: true,
      vigenteHasta: hoy,
      inicio: '2026-12-05',
    })
  })

  it('vencida o sin membresía: empieza hoy', () => {
    expect(situacionRenovacion(hoy, { fecha_fin: '2026-11-30' })).toEqual({
      vigente: false,
      vigenteHasta: null,
      inicio: hoy,
    })
    expect(situacionRenovacion(hoy, null)).toEqual({ vigente: false, vigenteHasta: null, inicio: hoy })
  })
})
