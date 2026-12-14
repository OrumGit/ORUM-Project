import { describe, expect, it } from 'vitest'
import { decidirBorrado, esCookieDeSesion, MARGEN_MS, soloBorraLaSesion } from './sesion-proxy'

const borrar = [
  { name: 'sb-abc-auth-token.0', value: '' },
  { name: 'sb-abc-auth-token.1', value: '' },
]
const renovar = [{ name: 'sb-abc-auth-token', value: 'base64-nuevo' }]
const ahora = 1_800_000_000_000

describe('esCookieDeSesion', () => {
  it('reconoce la sesión entera y troceada', () => {
    expect(esCookieDeSesion('sb-abc-auth-token')).toBe(true)
    expect(esCookieDeSesion('sb-abc-auth-token.3')).toBe(true)
  })
  it('no confunde otras cookies', () => {
    expect(esCookieDeSesion('sb-abc-auth-token-code-verifier')).toBe(false)
    expect(esCookieDeSesion('orum_aviso')).toBe(false)
  })
})

describe('soloBorraLaSesion', () => {
  it('sí cuando todas las de sesión van vacías', () => {
    expect(soloBorraLaSesion(borrar)).toBe(true)
  })
  it('no cuando renueva (aunque borre un trozo sobrante)', () => {
    expect(soloBorraLaSesion([...renovar, { name: 'sb-abc-auth-token.1', value: '' }])).toBe(false)
  })
  it('no cuando no toca la sesión', () => {
    expect(soloBorraLaSesion([{ name: 'otra', value: '' }])).toBe(false)
  })
})

describe('decidirBorrado', () => {
  it('una renovación se escribe tal cual', () => {
    expect(decidirBorrado({ cookies: renovar, teniaSesion: true, marca: undefined, ahora })).toEqual({ tipo: 'escribir' })
  })

  it('sin sesión previa no hay nada que proteger', () => {
    expect(decidirBorrado({ cookies: borrar, teniaSesion: false, marca: undefined, ahora })).toEqual({ tipo: 'escribir' })
  })

  it('el primer fallo NO borra: retiene y marca la hora', () => {
    expect(decidirBorrado({ cookies: borrar, teniaSesion: true, marca: undefined, ahora })).toEqual({
      tipo: 'retener',
      marca: String(ahora),
      primera: true,
    })
  })

  it('dentro del margen (una carrera de renovaciones) sigue reteniendo, con la marca de antes', () => {
    const marca = String(ahora - 5_000)
    expect(decidirBorrado({ cookies: borrar, teniaSesion: true, marca, ahora })).toEqual({ tipo: 'retener', marca, primera: false })
  })

  it('pasado el margen la sesión murió de verdad: se borra', () => {
    const marca = String(ahora - MARGEN_MS)
    expect(decidirBorrado({ cookies: borrar, teniaSesion: true, marca, ahora })).toEqual({ tipo: 'borrar' })
  })

  it('una marca rota o del futuro cuenta como primer fallo', () => {
    expect(decidirBorrado({ cookies: borrar, teniaSesion: true, marca: 'x', ahora })).toEqual({
      tipo: 'retener',
      marca: String(ahora),
      primera: true,
    })
    expect(decidirBorrado({ cookies: borrar, teniaSesion: true, marca: String(ahora + 60_000), ahora })).toEqual({
      tipo: 'retener',
      marca: String(ahora),
      primera: true,
    })
  })
})
