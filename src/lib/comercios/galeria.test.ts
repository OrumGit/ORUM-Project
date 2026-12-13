import { describe, expect, it } from 'vitest'
import { avanceGaleria, fotoAlSoltar } from './galeria'

describe('avanceGaleria', () => {
  it('va de la primera a la última, y la línea de un trozo a entera', () => {
    expect(avanceGaleria(0, 600, 4)).toEqual({ numero: 1, escala: 0.25 })
    expect(avanceGaleria(300, 600, 5).numero).toBe(3)
    expect(avanceGaleria(600, 600, 4)).toEqual({ numero: 4, escala: 1 })
  })
  it('el rebote del teléfono no se sale de la cuenta', () => {
    expect(avanceGaleria(-40, 600, 4).numero).toBe(1)
    expect(avanceGaleria(700, 600, 4)).toEqual({ numero: 4, escala: 1 })
  })
  it('si caben todas, la línea está entera', () => {
    expect(avanceGaleria(0, 0, 3)).toEqual({ numero: 1, escala: 1 })
  })
})

describe('fotoAlSoltar', () => {
  it('un roce no pasa de foto', () => expect(fotoAlSoltar(276, 296, 276)).toBe(1))
  it('un gesto corto pasa una', () => {
    expect(fotoAlSoltar(276, 316, 276)).toBe(2)
    expect(fotoAlSoltar(276, 236, 276)).toBe(0)
  })
  it('uno largo llega donde se soltó', () => expect(fotoAlSoltar(0, 800, 276)).toBe(3))
  it('nunca antes de la primera', () => expect(fotoAlSoltar(0, -50, 276)).toBe(0))
})
