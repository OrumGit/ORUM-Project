/*
  EL VALOR DE RESERVA DE UNA DECLARACIÓN MODERNA  ·  01/12/2026
  ---------------------------------------------------------------------------
  Puro y probado. Recibe un valor de CSS y quita de él UNA función moderna,
  dejando algo que un navegador antiguo entienda. Lo usa `css.ts`, que pone
  el resultado dentro de `@supports not (…)`: un navegador moderno no llega a
  leerlo nunca, así que aquí solo importa que el resultado sea RAZONABLE en
  un teléfono, no idéntico.

  Por qué hace falta, y no basta con escribir dos declaraciones seguidas: si
  el valor lleva `var()`, el navegador lo acepta al leerlo y lo descarta al
  calcularlo, y entonces la propiedad se queda SIN valor (ni siquiera con la
  línea de arriba). Es lo que dejaba la fachada sin márgenes.
*/

/** Las características que se adaptan, de la MÁS NUEVA a la más antigua. */
export const CARACTERISTICAS = ['mezcla', 'linea', 'dvh', 'contenedor', 'comparar', 'zona-segura'] as const
export type Caracteristica = (typeof CARACTERISTICAS)[number]

/** Con qué se le pregunta al navegador si la tiene. */
export const CONDICION: Record<Caracteristica, string> = {
  mezcla: '(color:color-mix(in srgb,red,red))', // Chrome 111 · Safari 16.2
  linea: '(height:1lh)', // Chrome 109 · Safari 16.4
  dvh: '(height:1dvh)', // Chrome 108 · Safari 15.4
  contenedor: '(width:1cqi)', // Chrome 105 · Safari 16
  comparar: '(width:max(0px,1px))', // Chrome 79 · Safari 11.1
  'zona-segura': '(top:env(safe-area-inset-top,0px))', // Chrome 69 · Safari 11.1
}

const DETECTA: Record<Caracteristica, RegExp> = {
  mezcla: /\bcolor-mix\(/,
  linea: /(^|[^\w.-])\d*\.?\d+r?lh\b/,
  dvh: /\d(?:dvh|svh|lvh|dvw|svw|lvw)\b/,
  contenedor: /\d(?:cqi|cqw|cqb|cqh|cqmin|cqmax)\b/,
  comparar: /(^|[^\w-])(?:min|max|clamp)\(/,
  'zona-segura': /\benv\(/,
}

/** Qué características modernas usa un valor, de la más nueva a la más antigua. */
export function caracteristicasDe(valor: string): Caracteristica[] {
  return CARACTERISTICAS.filter((c) => DETECTA[c].test(valor))
}

/** Parte por `separador` sin entrar en los paréntesis. */
export function partir(texto: string, separador: ',' | ' '): string[] {
  const partes: string[] = []
  let nivel = 0
  let actual = ''
  for (const c of texto) {
    if (c === '(') nivel++
    else if (c === ')') nivel--
    if (nivel === 0 && c === separador) {
      if (actual.trim()) partes.push(actual.trim())
      actual = ''
    } else actual += c
  }
  if (actual.trim()) partes.push(actual.trim())
  return partes
}

/**
 * Sustituye cada llamada a una de las funciones, de dentro hacia fuera.
 * `min` no casa dentro de `minmax`, ni `max` dentro de `fit-max`.
 */
export function sustituirFunciones(
  valor: string,
  nombres: readonly string[],
  cambio: (nombre: string, args: string[]) => string,
): string {
  let salida = ''
  let i = 0
  while (i < valor.length) {
    const previo = i > 0 ? valor[i - 1] : ''
    const nombre = /[\w-]/.test(previo) ? undefined : nombres.find((n) => valor.startsWith(`${n}(`, i))
    if (!nombre) {
      salida += valor[i]
      i++
      continue
    }
    let nivel = 0
    let j = i + nombre.length
    for (; j < valor.length; j++) {
      if (valor[j] === '(') nivel++
      else if (valor[j] === ')' && --nivel === 0) break
    }
    const dentro = sustituirFunciones(valor.slice(i + nombre.length + 1, j), nombres, cambio)
    salida += cambio(nombre, partir(dentro, ','))
    i = j + 1
  }
  return salida
}

/** Una cuenta (`100% - 2rem`) necesita su `calc()` fuera de `min`/`max`/`clamp`. */
function conCalc(expresion: string): string {
  const suelta = expresion.replace(/\([^()]*(?:\([^()]*\)[^()]*)*\)/g, '')
  return /\s[+-]\s|[*/]/.test(suelta) ? `calc(${expresion})` : expresion
}

/** Los píxeles de una longitud fija (`280px`, `1.5rem`), o `null`. */
function pixeles(valor: string): number | null {
  const m = /^(-?\d*\.?\d+)(px|rem)?$/.exec(valor.trim())
  if (!m) return null
  return Number(m[1]) * (m[2] === 'rem' ? 16 : 1)
}

/** Lo más ancho que cabe dentro de una tarjeta en un teléfono de 320 px. */
const TOPE_FIJO = 260

function compararSinComparar(nombre: string, args: string[]): string {
  if (nombre === 'clamp') return conCalc(args[0])
  if (nombre === 'max') {
    /* `max(var(--space-4), env(…))`: el margen, no la zona segura. */
    const utiles = args.filter((a) => !/\benv\(/.test(a) && pixeles(a) !== 0)
    return conCalc(utiles[0] ?? args[0])
  }
  /* `min(92vw, 480px)`: en un teléfono manda lo relativo; una medida fija
     solo si cabe de sobra. */
  const fija = args.find((a) => pixeles(a) !== null && (pixeles(a) as number) <= TOPE_FIJO)
  const relativa = args.find((a) => /%|\d[sld]?v[wh]\b|\dcq/.test(a))
  return conCalc(fija ?? relativa ?? args[0])
}

type Rgba = [number, number, number, number]

const NOMBRES: Record<string, Rgba> = {
  transparent: [0, 0, 0, 0],
  '#0000': [0, 0, 0, 0],
  white: [255, 255, 255, 1],
  black: [0, 0, 0, 1],
  red: [255, 0, 0, 1],
}

/** Lo que vale una variable para este archivo, o `undefined`. */
export type LeerVariable = (nombre: string) => string | undefined

/** Un color fijo, siguiendo las variables que se conozcan. */
export function leerColor(texto: string, variable: LeerVariable, hondo = 0): Rgba | null {
  const t = texto.trim().toLowerCase()
  if (NOMBRES[t]) return NOMBRES[t]
  const hex = /^#([0-9a-f]{3,8})$/.exec(t)
  if (hex) {
    let h = hex[1]
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('')
    if (h.length !== 6 && h.length !== 8) return null
    const n = (d: number) => parseInt(h.slice(d, d + 2), 16)
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1]
  }
  const rgb = /^rgba?\(([^()]+)\)$/.exec(t)
  if (rgb) {
    const p = rgb[1].split(/[\s,/]+/).filter(Boolean)
    if (p.length < 3) return null
    const alfa = p[3] === undefined ? 1 : p[3].endsWith('%') ? parseFloat(p[3]) / 100 : parseFloat(p[3])
    const c = p.slice(0, 3).map(Number)
    return [...c, alfa].every((x) => Number.isFinite(x)) ? [c[0], c[1], c[2], alfa] : null
  }
  if (t.startsWith('var(') && hondo < 12) {
    const [nombre, ...reserva] = partir(texto.trim().slice(4, -1), ',')
    const v = variable(nombre) ?? (reserva.length ? reserva.join(',') : undefined)
    return v === undefined ? null : leerColor(v, variable, hondo + 1)
  }
  if (t.startsWith('color-mix(') && hondo < 12) return mezclar(partir(texto.trim().slice(10, -1), ','), variable, hondo)
  return null
}

function parteDeMezcla(texto: string): { color: string; parte: number | null } {
  const trozos = partir(texto, ' ')
  const i = trozos.findIndex((t) => /^-?\d*\.?\d+%$/.test(t))
  return {
    color: trozos.filter((_, j) => j !== i).join(' '),
    parte: i < 0 ? null : parseFloat(trozos[i]) / 100,
  }
}

/** `color-mix()` con los dos colores conocidos (premultiplicado, en sRGB). */
function mezclar(args: string[], variable: LeerVariable, hondo: number): Rgba | null {
  if (args.length < 3) return null
  const a = parteDeMezcla(args[1])
  const b = parteDeMezcla(args[2])
  const ca = leerColor(a.color, variable, hondo + 1)
  const cb = leerColor(b.color, variable, hondo + 1)
  if (!ca || !cb) return null
  let pa = a.parte ?? (b.parte === null ? 0.5 : 1 - b.parte)
  let pb = b.parte ?? 1 - pa
  const suma = pa + pb
  if (suma <= 0) return null
  const escala = Math.min(1, suma)
  pa /= suma
  pb /= suma
  const alfa = ca[3] * pa + cb[3] * pb
  const canal = (i: 0 | 1 | 2) => (alfa === 0 ? 0 : (ca[i] * ca[3] * pa + cb[i] * cb[3] * pb) / alfa)
  return [canal(0), canal(1), canal(2), alfa * escala]
}

function escribir([r, g, b, a]: Rgba): string {
  const n = [r, g, b].map((x) => Math.round(x)).join(',')
  return `rgba(${n},${Math.round(a * 1000) / 1000})`
}

/** Si un color no se puede calcular: el que pesa más, o nada si casi no se ve. */
function mezclaAproximada(args: string[]): string {
  if (args.length < 3) return 'transparent'
  const a = parteDeMezcla(args[1])
  const b = parteDeMezcla(args[2])
  const pa = a.parte ?? (b.parte === null ? 0.5 : 1 - b.parte)
  return pa >= 0.5 ? a.color : b.color
}

/** El valor SIN esa característica. */
export function sinCaracteristica(
  valor: string,
  cual: Caracteristica,
  variable: LeerVariable = () => undefined,
): string {
  switch (cual) {
    case 'mezcla':
      return sustituirFunciones(valor, ['color-mix'], (_, args) => {
        const color = mezclar(args, variable, 0)
        return color ? escribir(color) : mezclaAproximada(args)
      })
    case 'linea':
      return valor.replace(/(^|[^\w.-])(\d*\.?\d+)(r?)lh\b/g, (_, antes: string, n: string, raiz: string) =>
        `${antes}${Math.round(Number(n) * 150) / 100}${raiz}em`,
      )
    case 'dvh':
      return valor.replace(/(\d)[dsl](v[wh])\b/g, '$1$2')
    case 'contenedor':
      return valor.replace(/(\d)cq(?:i|w|min|max)\b/g, '$1vw').replace(/(\d)cq(?:b|h)\b/g, '$1vh')
    case 'comparar':
      return sustituirFunciones(valor, ['clamp', 'min', 'max'], compararSinComparar)
    case 'zona-segura':
      return sustituirFunciones(valor, ['env'], (_, args) => args[1] ?? '0px')
  }
}

/**
 * Los valores de reserva, del navegador menos antiguo al más antiguo. Cada
 * uno quita una característica MÁS que el anterior: a un iPhone sin
 * `color-mix` no se le quita su zona segura.
 */
export function reservas(
  valor: string,
  variable?: LeerVariable,
): { condicion: string; valor: string }[] {
  const salida: { condicion: string; valor: string }[] = []
  let actual = valor
  for (const c of caracteristicasDe(valor)) {
    const siguiente = sinCaracteristica(actual, c, variable)
    if (siguiente === actual) continue
    actual = siguiente
    salida.push({ condicion: CONDICION[c], valor: actual })
  }
  return salida
}

/* --- Propiedades lógicas → físicas (el sitio se lee de izquierda a derecha) -- */

const EJES: Record<string, [string, string]> = { inline: ['left', 'right'], block: ['top', 'bottom'] }

/**
 * `padding-inline: a b` → `padding-left: a; padding-right: b`. `null` si la
 * propiedad ya es física. No se hace con Lightning CSS porque su versión
 * añade un `:not(:lang(…))` de 20 idiomas que cambia la especificidad.
 */
export function aFisicas(prop: string, valor: string): [string, string][] | null {
  if (prop === 'inset') {
    const v = partir(valor, ' ')
    const [arriba, derecha = arriba, abajo = arriba, izquierda = derecha] = v
    return [['top', arriba], ['right', derecha], ['bottom', abajo], ['left', izquierda]]
  }
  const m = /^(padding|margin|inset|scroll-margin|scroll-padding)-(inline|block)(?:-(start|end))?$/.exec(prop)
  if (m) {
    const [, base, eje, extremo] = m
    const nombre = (lado: string) => (base === 'inset' ? lado : `${base}-${lado}`)
    const [uno, dos] = EJES[eje]
    if (extremo) return [[nombre(extremo === 'start' ? uno : dos), valor]]
    const [a, b = a] = partir(valor, ' ')
    return [[nombre(uno), a], [nombre(dos), b]]
  }
  const borde = /^border-(inline|block)(?:-(start|end))?(-width|-style|-color)?$/.exec(prop)
  if (borde) {
    const [, eje, extremo, resto = ''] = borde
    const [uno, dos] = EJES[eje]
    if (extremo) return [[`border-${extremo === 'start' ? uno : dos}${resto}`, valor]]
    const [a, b = a] = resto ? partir(valor, ' ') : [valor]
    return [[`border-${uno}${resto}`, a], [`border-${dos}${resto}`, b]]
  }
  return null
}
