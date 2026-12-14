import { describe, expect, it } from 'vitest'
import { clasificarFallo, textoDelFallo } from './fallo-red'

describe('clasificarFallo', () => {
  it('distingue «no salió» de «se cortó a medias»', () => {
    for (const m of ['Failed to fetch', 'network error', 'Load failed', 'NetworkError when attempting to fetch resource.']) {
      expect(clasificarFallo(new TypeError(m), false)).toBe('sin-enviar')
      expect(clasificarFallo(new TypeError(m), true)).toBe('sin-confirmar')
    }
  })

  it('una redirección de Next no es un fallo', () => {
    expect(clasificarFallo(Object.assign(new Error('NEXT_REDIRECT'), { digest: 'NEXT_REDIRECT;push;/;307;' }), false)).toBe('next')
  })

  it('reconoce una app abierta desde antes de actualizar', () => {
    expect(clasificarFallo(new Error('Server Action "ab" was not found on the server.'), true)).toBe('version')
  })

  it('lo demás es del servidor', () => {
    expect(clasificarFallo(new Error('An unexpected response was received from the server.'), true)).toBe('servidor')
    expect(clasificarFallo(new TypeError("Cannot read properties of undefined (reading 'x')"), true)).toBe('servidor')
    expect(clasificarFallo(undefined, true)).toBe('servidor')
  })
})

describe('textoDelFallo', () => {
  it('solo pide comprobar cuando repetir podría duplicar', () => {
    expect(textoDelFallo('sin-confirmar')).toContain('Compruébalo')
    expect(textoDelFallo('sin-confirmar', true)).not.toContain('Compruébalo')
    expect(textoDelFallo('sin-enviar')).toContain('no se envió nada')
  })
})
