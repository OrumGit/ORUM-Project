import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { adaptarCompilacion, huellaCompat } from './compilacion'

/** Una compilación de mentira, con estos archivos en `static/chunks`. */
function compilar(archivos: Record<string, string>) {
  const distDir = mkdtempSync(join(tmpdir(), 'orum-compat-'))
  const carpeta = join(distDir, 'static', 'chunks')
  mkdirSync(carpeta, { recursive: true })
  for (const [nombre, contenido] of Object.entries(archivos)) writeFileSync(join(carpeta, nombre), contenido)
  vi.spyOn(console, 'log').mockImplementation(() => {})
  return {
    hacer: () => adaptarCompilacion({ projectDir: process.cwd(), distDir }),
    leer: (nombre: string) => readFileSync(join(carpeta, nombre), 'utf8'),
  }
}
const ARRANQUE = { 'turbopack-a.js': 'globalThis.x=1;' }

describe('la salvaguarda: la compilación FALLA antes de dejar fuera a un teléfono', () => {
  it('si un archivo no se puede pasar a una sintaxis que entienda', async () => {
    const c = compilar({ ...ARRANQUE, 'bien.js': 'var a=1;', 'malo.js': 'var grande=10n;' })
    await expect(c.hacer()).rejects.toThrow(/malo\.js/)
    await expect(c.hacer()).rejects.not.toThrow(/bien\.js/)
  })

  it('si nadie fuera a cargar las funciones que faltan', async () => {
    await expect(compilar({ 'a.js': 'var a=1;' }).hacer()).rejects.toThrow(/turbopack-/)
  })
})

describe('adaptarCompilacion', () => {
  it('convierte lo que puede y prepara el arranque', async () => {
    const c = compilar({
      ...ARRANQUE,
      'lista.js': 'async function f(e){for await(let x of e)console.log(x)}',
      'a.css': '.a{height:clamp(1rem,2vw,3rem)}',
    })
    await c.hacer()
    expect(c.leer('lista.js')).not.toContain('for await')
    expect(c.leer('turbopack-a.js')).toContain(`?v=${huellaCompat()}`)
    expect(c.leer('a.css')).toContain('@supports not')
  })

  it('el mismo archivo da SIEMPRE lo mismo, aunque cambien los demás', async () => {
    // Vercel comparte los archivos entre despliegues por su nombre.
    const css = '.a{display:flex;gap:8px;color:color-mix(in srgb,var(--propio) 50%,transparent)}'
    const uno = compilar({ ...ARRANQUE, 'a.css': css, 'z.css': ':root{--propio:#f00}' })
    const otro = compilar({ ...ARRANQUE, 'a.css': css, 'z.css': ':root{--propio:#00f}.a{flex-direction:column}' })
    await uno.hacer()
    await otro.hacer()
    expect(uno.leer('a.css')).toBe(otro.leer('a.css'))
  })
})

describe('huellaCompat', () => {
  it('es corta y estable', () => {
    expect(huellaCompat()).toMatch(/^[0-9a-f]{12}$/)
    expect(huellaCompat()).toBe(huellaCompat())
  })
})
