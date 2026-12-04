import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { cargador, conPrefijo, esArranque, puedeSerModerno, RUTA_LENGUAJE, RUTA_NAVEGADOR, sinImportSuelto } from './js'

const requerir = createRequire(import.meta.url)
const acorn = createRequire(requerir.resolve('next/package.json'))('./dist/compiled/acorn') as {
  parse(c: string, o: object): unknown
}
const esES5 = (codigo: string) => acorn.parse(codigo, { ecmaVersion: 5, sourceType: 'script' })

describe('lo que corre ANTES de cargar nada es ES5', () => {
  it('el cargador', () => {
    expect(() => esES5(cargador('abc123'))).not.toThrow()
  })

  it('las funciones del navegador (`public/compat/antiguo.js`)', () => {
    expect(() => esES5(readFileSync(`public${RUTA_NAVEGADOR}`, 'utf8'))).not.toThrow()
  })

  it('el service worker tampoco pasa por el compilador: ES2017', () => {
    const codigo = readFileSync('public/sw.js', 'utf8')
    expect(() => acorn.parse(codigo, { ecmaVersion: 2017, sourceType: 'script' })).not.toThrow()
  })

  it('core-js está donde se pide y con su licencia', () => {
    expect(readFileSync(`public${RUTA_LENGUAJE}`, 'utf8')).toContain('3.51.0')
    expect(readFileSync('public/compat/core-js-LICENSE.txt', 'utf8')).toContain('Copyright')
  })
})

describe('el cargador', () => {
  /** Lo ejecuta en un navegador simulado y devuelve lo que pidió. */
  function pedidos(cambios: (w: Record<string, unknown>) => void): string[] {
    const urls: string[] = []
    const w: Record<string, unknown> = {
      document: {
        createElement: () => ({}),
        head: { appendChild: () => {}, removeChild: () => {} },
      },
      HTMLElement: class {},
      HTMLFormElement: class {},
      HTMLDialogElement: class {},
      ResizeObserver: class {},
      AbortController: class {},
      AbortSignal: { timeout: () => {} },
      crypto: { randomUUID: () => '' },
      structuredClone: () => {},
      CSS: { supports: () => true },
      XMLHttpRequest: class {
        status = 200
        responseText = ''
        open(_: string, url: string, asincrona: boolean) {
          expect(asincrona).toBe(false)
          urls.push(url)
        }
        send() {}
      },
    }
    const proto = (n: string) => (w[n] as { prototype: Record<string, unknown> }).prototype
    Object.assign(proto('HTMLElement'), { popover: null, replaceChildren: 1, getAnimations: 1 })
    Object.assign(proto('HTMLFormElement'), { requestSubmit: 1 })
    Object.assign(proto('HTMLDialogElement'), { showModal: 1 })
    w.self = w
    cambios(w)
    const codigo = cargador('abc')
    runInNewContext(`${w.__antes ?? ''};${codigo}${codigo}`, w)
    return urls
  }

  it('un navegador moderno no pide nada', () => {
    expect(pedidos(() => {})).toEqual([])
  })

  it('sin `popover` (Chrome 100), solo lo del navegador', () => {
    expect(
      pedidos((w) => {
        delete (w.HTMLElement as { prototype: Record<string, unknown> }).prototype.popover
      }),
    ).toEqual([`${RUTA_NAVEGADOR}?v=abc`])
  })

  it('uno de 2017 pide las dos cosas, una vez y en orden', () => {
    expect(
      pedidos((w) => {
        w.CSS = { supports: () => false }
      }),
    ).toEqual([`${RUTA_LENGUAJE}?v=abc`, `${RUTA_NAVEGADOR}?v=abc`])
  })
})

/* Sin los retornos de Windows: con `core.autocrlf` el archivo llega así al
   cambiar de rama, y los cortes de abajo buscan saltos de línea de Linux. */
const sinRetornos = (texto: string) => texto.replace(/\r\n/g, '\n')

describe('los precios en un navegador antiguo (`antiguo.js`)', () => {
  /** Ejecuta SOLO ese bloque con el `Intl.NumberFormat` que se le dé. */
  function conIntl(NumberFormat: unknown) {
    const todo = sinRetornos(readFileSync(`public${RUTA_NAVEGADOR}`, 'utf8'))
    const ini = todo.indexOf(';(function () {\n    var Original')
    const bloque = todo.slice(ini, todo.indexOf('\n  })()\n', ini) + 7)
    expect(ini).toBeGreaterThan(0)
    const w = { Intl: { NumberFormat } } as { Intl: { NumberFormat: typeof Intl.NumberFormat } }
    runInNewContext(bloque, { w, Math })
    return w.Intl.NumberFormat
  }
  const OPCIONES = { style: 'currency', currency: 'COP', maximumFractionDigits: 0 } as const

  it('en uno moderno no cambia nada', () => {
    expect(conIntl(Intl.NumberFormat)).toBe(Intl.NumberFormat)
  })

  it('no lanza error y escribe lo mismo que el servidor', () => {
    // Como Chromium 72: exige el mínimo y no conoce el signo.
    function Antiguo(idioma: string, o: Intl.NumberFormatOptions = {}) {
      if (o.style === 'currency' && o.maximumFractionDigits === 0 && o.minimumFractionDigits === undefined) {
        throw new RangeError('maximumFractionDigits value is out of range.')
      }
      const f = new Intl.NumberFormat(idioma, o)
      return {
        format: (n: number) => (o.style === 'currency' ? `COP ${n}` : f.format(n)),
        resolvedOptions: () => f.resolvedOptions(),
      }
    }
    const Formato = conIntl(Antiguo)
    for (const n of [0, 1000, 120000, 1234567, -5000]) {
      expect(new Formato('es-CO', OPCIONES).format(n)).toBe(new Intl.NumberFormat('es-CO', OPCIONES).format(n))
    }
  })
})

describe('la página no se congela (`antiguo.js`)', () => {
  it('React trabaja con un temporizador, que deja entrar las descargas', () => {
    /* Sin esto, Chromium 59 reintentaba 34.382 veces en 14 segundos y el
       archivo que faltaba no llegaba nunca. El porqué, en `antiguo.js`. */
    const todo = sinRetornos(readFileSync(`public${RUTA_NAVEGADOR}`, 'utf8'))
    const ini = todo.indexOf('  w.setImmediate = function')
    expect(ini).toBeGreaterThan(0)
    const usados: number[] = []
    const w = {
      // Lo que deja core-js: con mensajes. Tiene que quedar sustituido.
      setImmediate: (() => {
        throw new Error('se usó el de core-js')
      }) as (f: (n: number) => void, n: number) => number,
      setTimeout: (f: () => void, ms: number) => {
        usados.push(ms)
        f()
        return 7
      },
      clearTimeout: () => {},
    }
    // Solo ese bloque: hasta el siguiente `/* ---`, sea cual sea.
    runInNewContext(todo.slice(ini, todo.indexOf('/* ---', ini)), { w })
    let recibido = 0
    expect(w.setImmediate((n) => (recibido = n), 5)).toBe(7)
    expect(recibido).toBe(5)
    expect(usados).toEqual([1])
  })
})

describe('conPrefijo', () => {
  it('define `globalThis` donde se usa, y el cargador solo en el arranque', () => {
    expect(conPrefijo('a.js', 'globalThis.x=1', 'h')).toMatch(/^if\(typeof globalThis/)
    expect(conPrefijo('a.js', 'globalThis.x=1', 'h')).not.toContain('XMLHttpRequest')
    expect(conPrefijo('a.js', 'x=1', 'h')).toBe('x=1')
    expect(conPrefijo('dir/turbopack-abc.js', 'globalThis.x=1', 'h')).toContain(RUTA_NAVEGADOR)
  })

  it('el modo estricto sigue siendo la primera línea', () => {
    expect(conPrefijo('a.js', '"use strict";globalThis.x=1', 'h')).toMatch(/^"use strict";if/)
  })

  it('reconoce el archivo de arranque', () => {
    expect(esArranque('C:\\x\\turbopack-1a.js')).toBe(true)
    expect(esArranque('/x/otro-turbopack.js')).toBe(false)
  })
})

describe('sinImportSuelto', () => {
  it('quita los nombres de paquete y deja las direcciones', () => {
    expect(sinImportSuelto('import("@opentelemetry/api").catch(f)')).toMatch(/^Promise\.reject\(.+\)\.catch\(f\)$/)
    expect(sinImportSuelto('import("./a.js")')).toBe('import("./a.js")')
    expect(sinImportSuelto('import("https://x.co/a.js")')).toBe('import("https://x.co/a.js")')
  })

  it('solo el motor de video puede quedarse moderno', () => {
    expect(puedeSerModerno('/* Mediabunny */')).toBe(true)
    expect(puedeSerModerno('next router')).toBe(false)
  })
})
