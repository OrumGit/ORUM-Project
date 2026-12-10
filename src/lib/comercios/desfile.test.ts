import { describe, expect, it } from 'vitest'
import {
  decaer,
  envolver,
  esArrastreLateral,
  esGestoVertical,
  leerDuracionMs,
  velocidadAlSoltar,
  velocidadDePaso,
  VELOCIDAD_MAXIMA,
} from './desfile'

describe('envolver', () => {
  it('deja la posición en (−mitad, 0]', () => {
    expect(envolver(0, 100)).toBe(0)
    expect(envolver(-30, 100)).toBe(-30)
    expect(envolver(-100, 100)).toBe(0)
    expect(envolver(-130, 100)).toBe(-30)
    expect(envolver(30, 100)).toBe(-70)
    expect(envolver(230, 100)).toBe(-70)
    expect(envolver(-250, 100)).toBe(-50)
  })

  it('no se rompe sin mitad o con un valor raro', () => {
    expect(envolver(40, 0)).toBe(0)
    expect(envolver(Number.NaN, 100)).toBe(0)
  })
})

describe('velocidadDePaso', () => {
  it('cada logo tarda lo mismo en pasar', () => {
    // 12 logos de 100 px por mitad, 3200 ms por logo.
    expect(velocidadDePaso(1200, 12, 3200)).toBeCloseTo(100 / 3200)
  })

  it('0 si falta algún dato', () => {
    expect(velocidadDePaso(0, 12, 3200)).toBe(0)
    expect(velocidadDePaso(1200, 0, 3200)).toBe(0)
    expect(velocidadDePaso(1200, 12, 0)).toBe(0)
  })
})

describe('arrastre o desplazamiento de la página', () => {
  it('es arrastre de lado si pasó el umbral y fue más de lado', () => {
    expect(esArrastreLateral(10, 2)).toBe(true)
    expect(esArrastreLateral(-10, 2)).toBe(true)
    expect(esArrastreLateral(5, 0)).toBe(false)
    expect(esArrastreLateral(10, 12)).toBe(false)
  })

  it('es vertical si pasó el umbral y fue más arriba-abajo', () => {
    expect(esGestoVertical(2, 12)).toBe(true)
    expect(esGestoVertical(12, 2)).toBe(false)
    expect(esGestoVertical(0, 4)).toBe(false)
  })
})

describe('velocidadAlSoltar', () => {
  it('mide con las muestras recientes', () => {
    const muestras = [
      { t: 0, x: 0 },
      { t: 900, x: 10 },
      { t: 950, x: 60 },
      { t: 1000, x: 110 },
    ]
    expect(velocidadAlSoltar(muestras, 1000)).toBeCloseTo(100 / 100)
  })

  it('0 si el dedo se quedó quieto antes de soltar', () => {
    expect(velocidadAlSoltar([{ t: 0, x: 0 }, { t: 10, x: 50 }], 500)).toBe(0)
  })

  it('acota un tirón brusco', () => {
    expect(velocidadAlSoltar([{ t: 990, x: 0 }, { t: 1000, x: 500 }], 1000)).toBe(VELOCIDAD_MAXIMA)
    expect(velocidadAlSoltar([{ t: 990, x: 0 }, { t: 1000, x: -500 }], 1000)).toBe(-VELOCIDAD_MAXIMA)
  })
})

describe('decaer', () => {
  it('frena de forma exponencial', () => {
    expect(decaer(1, 0, 0.998)).toBe(1)
    expect(decaer(1, 16, 0.998)).toBeCloseTo(Math.pow(0.998, 16))
    expect(decaer(-2, 100, 0.998)).toBeLessThan(0)
  })
})

describe('leerDuracionMs', () => {
  it('entiende ms y s', () => {
    expect(leerDuracionMs('3200ms', 1)).toBe(3200)
    expect(leerDuracionMs(' 3.2s', 1)).toBe(3200)
  })

  it('usa el respaldo si no entiende', () => {
    expect(leerDuracionMs('', 3200)).toBe(3200)
    expect(leerDuracionMs('rápido', 3200)).toBe(3200)
    expect(leerDuracionMs('12', 3200)).toBe(3200)
  })
})
