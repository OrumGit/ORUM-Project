import { describe, expect, it } from 'vitest'
import { causaDelError, motivoDeLaCausa, textoDelFallo } from './fallo-suscripcion'

const PC = { telefono: false, brave: false }
const TELEFONO = { telefono: true, brave: false }
const BRAVE = { telefono: false, brave: true }

describe('causaDelError', () => {
  it('reconoce el servicio de avisos que no responde', () => {
    expect(causaDelError('AbortError', 'Registration failed - push service error')).toBe('servicio-push')
    expect(causaDelError('Error', 'push service not available')).toBe('servicio-push')
  })

  it('reconoce el permiso bloqueado y la llave distinta', () => {
    expect(causaDelError('NotAllowedError', '')).toBe('bloqueado')
    expect(causaDelError('InvalidStateError', 'different applicationServerKey')).toBe('llave-distinta')
  })

  it('lo demás es «otro»', () => {
    expect(causaDelError('TypeError', 'x')).toBe('otro')
    expect(causaDelError(undefined, undefined)).toBe('otro')
  })
})

describe('motivoDeLaCausa', () => {
  it('lleva cada causa a lo que se le dice a la persona', () => {
    expect(motivoDeLaCausa('bloqueado')).toBe('denegado')
    expect(motivoDeLaCausa('servicio-push')).toBe('servicio-push')
    expect(motivoDeLaCausa('otro')).toBe('fallo')
    expect(motivoDeLaCausa('llave-distinta')).toBe('fallo')
  })
})

describe('textoDelFallo', () => {
  it('en un ordenador no habla de «teléfono»', () => {
    for (const motivo of ['no-soportado', 'denegado', 'cerrado', 'sin-sw', 'servicio-push', 'fallo'] as const) {
      expect(textoDelFallo(motivo, PC)).not.toMatch(/teléfono/i)
    }
  })

  it('en un teléfono sí', () => {
    expect(textoDelFallo('fallo', TELEFONO)).toMatch(/^Tu teléfono/)
    expect(textoDelFallo('denegado', TELEFONO)).toMatch(/Ajustes/)
  })

  it('a Brave le dice qué activar', () => {
    expect(textoDelFallo('servicio-push', BRAVE)).toMatch(/Brave/)
    expect(textoDelFallo('servicio-push', BRAVE)).toMatch(/mensajería push/)
  })

  it('en un ordenador sugiere la VPN, el antivirus o otro navegador', () => {
    expect(textoDelFallo('servicio-push', PC)).toMatch(/VPN/)
  })

  it('el código de un fallo raro lleva el nombre del error, limpio', () => {
    expect(textoDelFallo('fallo', PC, 'TypeError')).toContain('código A3 · TypeError')
    expect(textoDelFallo('fallo', PC, '<b>x</b>')).toContain('código A3 · bxb')
    expect(textoDelFallo('fallo', PC)).toContain('código A3)')
  })
})
