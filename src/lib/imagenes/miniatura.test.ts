import { describe, expect, it } from 'vitest'
import { ANCHOS_PANTALLA, ANCHOS_PIEZA, foto, originalDe, type UsoFoto } from './miniatura'

const URL_FOTO =
  'https://abc123.supabase.co/storage/v1/object/public/imagenes-comercios/comercios/94/portada.jpg?v=17'

describe('foto: la misma foto, al tamaño en que se ve', () => {
  it('pide versiones reducidas de una foto pública de comercio', () => {
    const a = foto(URL_FOTO, 'tarjeta')
    expect(a.srcSet).toContain('&w=256&q=75 256w')
    expect(a.src).toContain(encodeURIComponent(URL_FOTO))
    expect(a.sizes).toBeTruthy()
  })

  it('todos los anchos existen en la configuración (si no, el servidor da 400)', () => {
    const validos = new Set([...ANCHOS_PANTALLA, ...ANCHOS_PIEZA])
    for (const uso of ['tarjeta', 'mediana', 'grande', 'completa', 'logo', 'logoGrande'] as UsoFoto[]) {
      for (const m of (foto(URL_FOTO, uso).srcSet ?? '').matchAll(/ (\d+)w/g)) {
        expect(validos.has(Number(m[1])), `${uso} ${m[1]}`).toBe(true)
      }
    }
  })

  it('deja como están las de fuera, las de socios y las vistas previas', () => {
    for (const url of [
      'https://mitienda.com/logo.png',
      'https://abc123.supabase.co/storage/v1/object/public/fotos-miembros/1.jpg',
      'https://abc123.supabase.co/storage/v1/object/sign/imagenes-comercios/1.jpg',
      'https://otro.com/?x=https://abc.supabase.co/storage/v1/object/public/imagenes-comercios/1.jpg',
      'blob:https://cluborum.com/1',
    ]) {
      expect(foto(url, 'grande')).toEqual({ src: url })
    }
  })

  it('sabe volver a la original', () => {
    const { src } = foto(URL_FOTO, 'logo')
    expect(originalDe(`https://cluborum.com${src}`)).toBe(URL_FOTO)
    expect(originalDe(URL_FOTO)).toBeNull()
    expect(originalDe('/_next/image?url=%2F_next%2Fstatic%2Fhero.webp&w=640&q=75')).toBeNull()
  })
})
