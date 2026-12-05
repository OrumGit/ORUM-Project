import { describe, expect, it } from 'vitest'
import { cobroDesdeEstado, esRenovacion, estadoPagoRegistro, type DatosEstadoPago } from './estado-pago-registro'

const base = (extra: Partial<DatosEstadoPago>): DatosEstadoPago => ({
  estadoRegistro: 'pendiente',
  tieneFicha: false,
  tienePago: true,
  ultimoCobro: null,
  ...extra,
})

describe('cobroDesdeEstado', () => {
  it('lee los estados de Mercado Pago', () => {
    expect(cobroDesdeEstado('approved')).toBe('aprobado')
    expect(cobroDesdeEstado('rejected')).toBe('rechazado')
    expect(cobroDesdeEstado('cancelled')).toBe('rechazado')
    expect(cobroDesdeEstado('pending')).toBe('pendiente')
    expect(cobroDesdeEstado('in_process')).toBe('pendiente')
  })

  it('lo desconocido no decide nada', () => {
    expect(cobroDesdeEstado('refunded')).toBe('otro')
    expect(cobroDesdeEstado(null)).toBe('otro')
  })
})

describe('estadoPagoRegistro', () => {
  it('con ficha, la membresía está activa aunque el registro no lo diga aún', () => {
    expect(estadoPagoRegistro(base({ tieneFicha: true }))).toBe('activa')
  })

  it('un registro completado está activo', () => {
    expect(estadoPagoRegistro(base({ estadoRegistro: 'completado' }))).toBe('activa')
  })

  it('sin intento de pago, hay que abrirlo', () => {
    expect(estadoPagoRegistro(base({ tienePago: false }))).toBe('sin_pago')
  })

  it('cobro rechazado', () => {
    expect(estadoPagoRegistro(base({ ultimoCobro: 'rechazado' }))).toBe('rechazado')
  })

  it('cobro en revisión', () => {
    expect(estadoPagoRegistro(base({ ultimoCobro: 'pendiente' }))).toBe('pendiente')
  })

  it('sin cobro todavía, o aprobado sin ficha: confirmando', () => {
    expect(estadoPagoRegistro(base({ ultimoCobro: null }))).toBe('confirmando')
    expect(estadoPagoRegistro(base({ ultimoCobro: 'aprobado' }))).toBe('confirmando')
  })
})

describe('estadoPagoRegistro · renovación (socio con ficha y registro pendiente)', () => {
  const renovacion = (extra: Partial<DatosEstadoPago>): DatosEstadoPago =>
    base({ tieneFicha: true, renovando: true, ...extra })

  it('un cobro aprobado es una membresía renovada', () => {
    expect(estadoPagoRegistro(renovacion({ ultimoCobro: 'aprobado' }))).toBe('activa')
  })

  it('un cobro rechazado NO se ve como bienvenida', () => {
    expect(estadoPagoRegistro(renovacion({ ultimoCobro: 'rechazado' }))).toBe('rechazado')
  })

  it('un cobro en revisión queda pendiente', () => {
    expect(estadoPagoRegistro(renovacion({ ultimoCobro: 'pendiente' }))).toBe('pendiente')
  })

  it('sin cobro todavía, se confirma', () => {
    expect(estadoPagoRegistro(renovacion({ ultimoCobro: null }))).toBe('confirmando')
  })

  it('un registro completado con ficha sigue siendo activa', () => {
    expect(
      estadoPagoRegistro(renovacion({ estadoRegistro: 'completado', ultimoCobro: 'rechazado' })),
    ).toBe('activa')
  })
})

describe('esRenovacion', () => {
  it('un alta: sin registro ligado a una ficha y con una sola membresía', () => {
    expect(esRenovacion({ renovando: false, membresiasDelSocio: 1 })).toBe(false)
  })

  it('un alta que aún no tiene ficha', () => {
    expect(esRenovacion({ renovando: false, membresiasDelSocio: 0 })).toBe(false)
  })

  it('mientras se paga la renovación, la dice el registro', () => {
    expect(esRenovacion({ renovando: true, membresiasDelSocio: 1 })).toBe(true)
  })

  it('ya cobrada, la dice el historial: más de una membresía', () => {
    expect(esRenovacion({ renovando: false, membresiasDelSocio: 2 })).toBe(true)
  })
})
