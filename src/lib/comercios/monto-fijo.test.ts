import { describe, expect, it } from 'vitest'
import { cuentaMonto } from './monto-fijo'

describe('cuentaMonto', () => {
  it('sin monto, o con uno que no se entiende, no dice nada', () => {
    expect(cuentaMonto('', '150.000')).toEqual({ tipo: 'vacia' })
    expect(cuentaMonto('abc', '150.000')).toEqual({ tipo: 'vacia' })
    expect(cuentaMonto('0', '150.000')).toEqual({ tipo: 'vacia' })
  })

  it('sin precio normal, solo conoce el descuento', () => {
    expect(cuentaMonto('40.000', '')).toEqual({ tipo: 'sin_precio', descuento: 40000 })
  })

  it('resta el descuento al precio normal, escrito como sea', () => {
    expect(cuentaMonto('40.000', '$ 150.000')).toEqual({ tipo: 'correcta', descuento: 40000, paga: 110000 })
    expect(cuentaMonto('40000', '150000')).toEqual({ tipo: 'correcta', descuento: 40000, paga: 110000 })
  })

  it('avisa en los seis casos reales que tenían el precio final', () => {
    const casos: [string, string, number][] = [
      ['110.000', '150.000', 40000],
      ['220.000', '260.000', 40000],
      ['320.000', '360.000', 40000],
      ['400.000', '460.000', 60000],
      ['22.900', '32.000', 9100],
      ['31.000', '35.000', 4000],
    ]
    for (const [monto, normal, sugerido] of casos) {
      expect(cuentaMonto(monto, normal)).toMatchObject({ tipo: 'parece_precio_final', sugerido })
      // Y con el descuento bueno ya no avisa.
      expect(cuentaMonto(String(sugerido), normal).tipo).toBe('correcta')
    }
  })

  it('la mitad justa no es sospechosa', () => {
    expect(cuentaMonto('50.000', '100.000').tipo).toBe('correcta')
  })

  it('un descuento que cubre el precio entero se señala', () => {
    expect(cuentaMonto('150.000', '150.000').tipo).toBe('sin_cobro')
    expect(cuentaMonto('200.000', '150.000').tipo).toBe('sin_cobro')
  })
})
