import { describe, expect, it } from 'vitest'
import { aVentaHoy, leerPaginaVentasHoy, resumirVentasHoy, type FilaVentaHoy } from './ventas-hoy'

const fila = (cambios: Partial<FilaVentaHoy> = {}): FilaVentaHoy => ({
  id: 7,
  miembro_id: 42,
  fecha_hora: '2026-12-04T20:15:00+00:00',
  valor_compra: '50000',
  valor_descuento: '10000',
  valor_final: '40000',
  miembros: { nombres: 'Laura', apellidos: 'Gil', numero_membresia: '00184' },
  sucursales: { nombre: 'Centro', comercios: { nombre: 'Bendito Brunch' } },
  ...cambios,
})

describe('aVentaHoy', () => {
  it('arma la venta con el socio, su número, el comercio y la sede', () => {
    expect(aVentaHoy(fila())).toEqual({
      id: 7,
      miembroId: 42,
      socio: 'Laura Gil',
      numero: '00184',
      comercio: 'Bendito Brunch',
      sede: 'Centro',
      fechaHora: '2026-12-04T20:15:00+00:00',
      valorCompra: 50000,
      valorDescuento: 10000,
      valorFinal: 40000,
    })
  })

  it('sin relaciones no falla: dice qué falta', () => {
    const v = aVentaHoy(fila({ miembros: null, sucursales: null }))
    expect(v.socio).toBe('Miembro #42')
    expect(v.numero).toBeNull()
    expect(v.comercio).toBe('Comercio retirado')
    expect(v.sede).toBeNull()
  })

  it('un monto ilegible cuenta como 0', () => {
    expect(aVentaHoy(fila({ valor_final: 'x' })).valorFinal).toBe(0)
  })
})

describe('resumirVentasHoy', () => {
  it('cuenta y suma lo pagado y lo ahorrado', () => {
    expect(
      resumirVentasHoy([
        { valor_final: '40000', valor_descuento: '10000' },
        { valor_final: 25000, valor_descuento: 0 },
      ]),
    ).toEqual({ ventas: 2, monto: 65000, ahorro: 10000 })
  })

  it('sin ventas, en cero', () => {
    expect(resumirVentasHoy([])).toEqual({ ventas: 0, monto: 0, ahorro: 0 })
  })
})

describe('leerPaginaVentasHoy', () => {
  it('lee un entero positivo', () => {
    expect(leerPaginaVentasHoy('3')).toBe(3)
    expect(leerPaginaVentasHoy(['2', '5'])).toBe(2)
  })

  it('lo demás es la primera', () => {
    for (const v of [undefined, '', '0', '-2', '1.5', 'abc']) expect(leerPaginaVentasHoy(v)).toBe(1)
  })
})
