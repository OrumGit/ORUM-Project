import { aFisicas, partir, reservas, type LeerVariable } from './valores'

/*
  UNA HOJA DE ESTILOS QUE TAMBIÉN ENTIENDE UN TELÉFONO ANTIGUO  ·  01/12/2026
  ---------------------------------------------------------------------------
  Recibe el CSS YA COMPILADO (después de Lightning CSS) y añade, justo detrás
  de cada regla que lo necesita, su versión de reserva. La regla de oro:

    LO MODERNO NO SE TOCA. Cada reserva va dentro de `@supports not (…)`, que
    un navegador que sí tiene la característica se salta entera, o colgada de
    `html[data-sin-gap]`, que solo pone `theme-script.tsx` en un navegador sin
    `gap` en flexbox. Lo único que cambia para todos es la escritura de las
    propiedades lógicas (`padding-inline` → `padding-left/right`): el sitio se
    lee siempre de izquierda a derecha, y vale lo mismo.

  Y la segunda: CADA ARCHIVO SE ADAPTA SOLO. El resultado depende del propio
  archivo y de los tokens que se le pasan, nunca de los demás: los archivos
  de Next se guardan para siempre por su nombre (ver `compilacion.ts`).

  Qué cubre: `clamp`/`min`/`max`, `color-mix`, `env`, `dvh`, `lh`, `cqi`;
  `@container` (pasa a `@media`); `gap` en flexbox (márgenes) y en rejillas
  antiguas (`grid-gap`); `aspect-ratio`; `translate`/`scale`/`rotate` sueltas;
  `inset` y las lógicas; `overflow: clip`; `:focus-visible` (pasa a `:focus`);
  y los selectores que un navegador no conoce, que anulaban la lista ENTERA
  en la que estuvieran. Lo que sea un adorno (hover, revelados) se omite.
*/

/* Lo justo de PostCSS. No es dependencia directa: se usa el que trae Next. */
export type Nodo = {
  type: string
  parent?: Nodo
  nodes?: Nodo[]
  name?: string
  params?: string
  selector?: string
  selectors?: string[]
  prop?: string
  value?: string
  important?: boolean
  toString(): string
  clone(cambios?: Record<string, unknown>): Nodo
  after(nuevo: string | Nodo | Nodo[]): Nodo
  before(nuevo: string | Nodo | Nodo[]): Nodo
  replaceWith(...nuevo: (string | Nodo)[]): Nodo
  remove(): Nodo
  walkRules(f: (regla: Nodo) => void): void
  walkDecls(f: (decl: Nodo) => void): void
  walkAtRules(nombre: string | RegExp, f: (regla: Nodo) => void): void
}
export type PostCss = { parse(css: string): Nodo }

const SIN = {
  contenedor: '(container-type:inline-size)', // Chrome 105
  transformacion: '(translate:0)', // Chrome 104
  foco: '(accent-color:auto)', // Chrome 93 (`:focus-visible` es de la 86)
  recorte: '(overflow:clip)', // Chrome 90
  proporcion: '(aspect-ratio:1)', // Chrome 88
  boton: '(appearance:none)', // Chrome 84: un <button> no era rejilla hasta la 83
  ruptura: '(overflow-wrap:anywhere)', // Chrome 80
  rejilla: '(row-gap:0)', // Chrome 66: antes, `grid-gap`
}

const decls = (regla: Nodo) => (regla.nodes ?? []).filter((n) => n.type === 'decl')
const texto = (prop: string, valor: string, importante?: boolean) =>
  `${prop}:${valor}${importante ? '!important' : ''}`

function ancestro(nodo: Nodo, prueba: (n: Nodo) => boolean): Nodo | null {
  for (let p = nodo.parent; p; p = p.parent) if (prueba(p)) return p
  return null
}
const esAt = (n: Nodo, nombre: RegExp) => n.type === 'atrule' && nombre.test(n.name ?? '')

/** Donde no se añade nada: lo lee solo un navegador moderno, o no es una regla normal. */
const enZonaModerna = (n: Nodo) =>
  ancestro(n, (p) => esAt(p, /keyframes$|^container$|^starting-style$|^property$|^font-face$/)) !== null

/* ========================================================================== */
/*  Los selectores                                                            */
/* ========================================================================== */

/** Pseudos que un navegador de 2017 no conoce: anulan la lista donde estén. */
const PSEUDO_NUEVO =
  /:(?:focus-visible|focus-within|has|is|where|popover-open|modal|open|user-valid|user-invalid|autofill|any-link|fullscreen|-webkit-any|-moz-any)(?![\w-])|:nth-(?:last-)?child\([^()]*\sof\s|::(?:view-transition|file-selector-button|-webkit-date|-moz-|backdrop|marker|details-content)|:not\([^()]*,/

function separarSelectores(raiz: Nodo) {
  const reglas: Nodo[] = []
  raiz.walkRules((r) => reglas.push(r))
  for (const r of reglas) {
    const todos = r.selectors ?? []
    if (todos.length < 2 || (r.parent && esAt(r.parent, /keyframes$/))) continue
    const nuevos = todos.filter((s) => PSEUDO_NUEVO.test(s))
    if (nuevos.length === 0) continue
    /* Los conocidos van juntos; los nuevos, cada uno en su regla. Todas
       llevan lo mismo, así que el orden entre ellas no cambia nada. */
    const grupos = [...nuevos.map((s) => [s])]
    const conocidos = todos.filter((s) => !PSEUDO_NUEVO.test(s))
    if (conocidos.length) grupos.unshift(conocidos)
    r.replaceWith(...grupos.map((g) => r.clone({ selector: g.join(',') })))
  }
}

/** El último trozo de un selector (lo que de verdad se pinta). */
function sujeto(selector: string): string {
  let nivel = 0
  let corte = 0
  for (let i = 0; i < selector.length; i++) {
    const c = selector[i]
    if (c === '(' || c === '[') nivel++
    else if (c === ')' || c === ']') nivel--
    else if (nivel === 0 && /[\s>+~]/.test(c)) corte = i + 1
  }
  return selector.slice(corte)
}

/** A qué elemento se refiere: su clase y, si lo tiene, su pseudoelemento. */
function clave(selector: string): string {
  const s = sujeto(selector)
  const clase = /\.[\w-]+/.exec(s)?.[0]
  if (!clase) return selector
  const pseudo = /::?(before|after|first-letter|placeholder|backdrop)/.exec(s)?.[1] ?? ''
  return `${clase}|${pseudo}`
}

/** `.caja` a secas, sin estados ni contexto: lo que vale en reposo. */
const esBase = (selector: string) => /^\.[\w-]+(?:::?(?:before|after))?$/.test(selector.trim())

const DE_PASO = /:(?:hover|active|focus)/

/* ========================================================================== */
/*  Lo que se sabe de cada elemento de la hoja                                */
/* ========================================================================== */

type Estado = Record<string, string>
const CAJA = ['display', 'flex-direction', 'flex-wrap', 'row-gap', 'column-gap']
const MOVER = ['translate', 'rotate', 'scale']

/** Las propiedades que importan, con los atajos ya repartidos. */
function leerEstado(regla: Nodo): Estado {
  const e: Estado = {}
  for (const d of decls(regla)) {
    const v = d.value ?? ''
    if (d.prop === 'gap') {
      const [fila, columna = fila] = partir(v, ' ')
      e['row-gap'] = fila
      e['column-gap'] = columna
    } else if (d.prop === 'flex-flow') {
      for (const t of partir(v, ' ')) e[/wrap/.test(t) ? 'flex-wrap' : 'flex-direction'] = t
    } else if (CAJA.includes(d.prop ?? '') || MOVER.includes(d.prop ?? '')) {
      e[d.prop as string] = v
    }
  }
  return e
}

const masAntiguo = (valor: string, variable: LeerVariable) => reservas(valor, variable).pop()?.valor ?? valor

/* ========================================================================== */
/*  Cada reserva                                                              */
/* ========================================================================== */

/** Declaraciones posteriores que un atajo de reserva volvería a pisar. */
const emparentadas = (atajo: string, prop: string) => prop.startsWith(`${atajo}-`)

function reservasDeValores(regla: Nodo, variable: LeerVariable): { condicion: string; cuerpo: string }[] {
  const lista = decls(regla)
  const porDecl = lista.map((d, i) => {
    const pisada = lista.some((o, j) => j > i && o.prop === d.prop && (o.important ?? false) >= (d.important ?? false))
    return pisada ? [] : reservas(d.value ?? '', variable)
  })
  const condiciones: string[] = []
  for (const r of porDecl.flat()) if (!condiciones.includes(r.condicion)) condiciones.push(r.condicion)
  // De la más nueva a la más antigua, para que la última que valga gane.
  const orden = porDecl.flatMap((r) => r.map((x) => x.condicion))
  condiciones.sort((a, b) => orden.indexOf(a) - orden.indexOf(b))

  return condiciones.map((condicion) => {
    const salida: string[] = []
    const atajos: string[] = []
    lista.forEach((d, i) => {
      const propia = porDecl[i].find((r) => r.condicion === condicion)
      if (propia) {
        salida.push(texto(d.prop as string, propia.valor, d.important))
        atajos.push(d.prop as string)
      } else if (atajos.some((a) => emparentadas(a, d.prop as string))) {
        salida.push(texto(d.prop as string, masAntiguo(d.value ?? '', variable), d.important))
      }
    })
    return { condicion, cuerpo: salida.join(';') }
  })
}

/** `translate` + `rotate` + `scale` sueltas → un solo `transform`. */
export function aTransform(e: Estado, propio = ''): string | null {
  const t: string[] = []
  const args = (v: string) => partir(v, ' ').join(',')
  if (e.translate && e.translate !== 'none') t.push(`translate(${args(e.translate)})`)
  if (e.rotate && e.rotate !== 'none') t.push(`rotate(${e.rotate})`)
  if (e.scale && e.scale !== 'none') t.push(`scale(${args(e.scale)})`)
  if (propio && propio !== 'none') t.push(propio)
  return t.length ? t.join(' ') : 'none'
}

/** El alto que sustituye a `aspect-ratio`. */
function reservaDeProporcion(regla: Nodo, variable: LeerVariable): string {
  const d = decls(regla).filter((x) => x.prop === 'aspect-ratio').pop()
  const valor = d?.value?.trim()
  if (!valor || valor === 'auto' || !d) return ''
  const sel = regla.selector as string
  const de = (p: string) => decls(regla).filter((x) => x.prop === p).pop()?.value
  const ancho = de('width')
  const alto = de('height')
  const [a, b = '1'] = partir(valor.replace(/\//g, ' '), ' ')
  const fija = Number(b) / Number(a)
  const factor = Number.isFinite(fija) ? String(Math.round(fija * 1e4) / 1e4) : `(${b}/${a})`

  // Alto conocido y ancho libre (la marca de agua del carné): ya queda bien.
  if (alto && alto !== 'auto') return ''
  // Ancho conocido: el alto es una cuenta.
  if (ancho && !/%|auto|content/.test(ancho)) {
    return `${sel}{height:calc(${masAntiguo(ancho, variable)}*${factor})}`
  }
  /* Ancho del contenedor: el relleno en % se mide contra el ANCHO, y la foto
     o el video se colocan encima. Una imagen suelta conserva su proporción. */
  if (/::?(before|after)/.test(sel) || /^(absolute|fixed)$/.test(de('position') ?? '')) {
    return `${sel}{height:0;padding-top:calc(100%*${factor})}`
  }
  if (/^(flex|grid|inline-flex|inline-grid)$/.test(de('display') ?? '')) {
    return `${sel}{min-height:calc(70vw*${factor})}`
  }
  const hijos = ['img', 'video'].map((t) => `${sel}>${t}`).join(',')
  return (
    `${sel}{position:relative;height:0;padding-top:calc(100%*${factor})}` +
    `${hijos}{position:absolute;top:0;left:0;width:100%;height:100%}`
  )
}

const conMarca = (selector: string, resto: string) =>
  partir(selector, ',')
    .map((s) => (/^(html|:root)/.test(s) ? '' : `html[data-sin-gap] ${s}${resto}`))
    .filter(Boolean)
    .join(',')

/** Qué márgenes sustituyen al `gap` de un elemento así: [a quién, qué, cuánto]. */
function margenesDeGap(e: Estado | undefined, variable: LeerVariable): [string, string, string][] {
  if (!e || (e['row-gap'] === undefined && e['column-gap'] === undefined)) return []
  /* Si no se sabe qué es (el `display` está en otro archivo), NO SE ADIVINA:
     ese `gap` solo afina el que ya pone la otra clase. Suponer una fila
     corría 16 px los campos del acceso. */
  if (!/flex/.test(e.display ?? '')) return []
  const fila = masAntiguo(e['row-gap'] ?? '0px', variable)
  const columna = masAntiguo(e['column-gap'] ?? '0px', variable)
  const direccion = e['flex-direction'] ?? 'row'
  // Una dirección que llega por variable (`Stack`) tampoco se adivina.
  if (direccion.includes('var(')) return []
  const alReves = direccion.endsWith('reverse')
  if (direccion.startsWith('column')) return [['>*+*', alReves ? 'margin-bottom' : 'margin-top', fila]]
  if (/^wrap/.test(e['flex-wrap'] ?? '')) {
    return [['>*', 'margin-right', columna], ['>*', 'margin-bottom', fila]]
  }
  return [['>*+*', alReves ? 'margin-right' : 'margin-left', columna]]
}

/**
 * `gap` en flexbox → márgenes entre los hijos. `enReposo` es lo que el
 * elemento ya tenía: si esta regla cambia la dirección, se deshace SOLO el
 * margen que puso su reserva, no los que sus hijos tengan por su cuenta.
 */
function reservaDeGap(regla: Nodo, propio: Estado, enReposo: Estado | undefined, variable: LeerVariable): string {
  const sel = regla.selector as string
  if (!CAJA.some((p) => p in propio) || /::?(before|after|backdrop)/.test(sel)) return ''
  const esLaDeReposo = esBase(sel) && regla.parent?.type === 'root'
  const nuevos = margenesDeGap({ ...enReposo, ...propio }, variable)
  const viejos = esLaDeReposo ? [] : margenesDeGap(enReposo, variable)
  const reglas = [
    ...viejos.filter(([a, que]) => !nuevos.some(([b, q]) => a === b && q === que)).map(([a, que]) => [a, que, '0']),
    ...nuevos,
  ]
  /* Un icono junto a un texto SUELTO: el texto no es un elemento y `*+*` no
     lo ve. `antiguo.js` marca a su vecino, y el margen se lo lleva él. */
  if (nuevos.some(([, que]) => que === 'margin-left' || que === 'margin-right')) {
    const c = nuevos.find(([, que]) => que === 'margin-left' || que === 'margin-right')?.[2] ?? '0'
    reglas.push(['>[data-tras-texto]', 'margin-left', c], ['>[data-ante-texto]', 'margin-right', c])
  }
  return reglas
    .map(([a, que, cuanto]) => {
      const conjunto = conMarca(sel, a)
      return conjunto ? `${conjunto}{${que}:${cuanto}}` : ''
    })
    .join('')
}

/** Un margen `auto` (empujar algo al otro lado) manda sobre el del `gap`. */
function margenesAuto(regla: Nodo): string {
  const autos: string[] = []
  for (const d of decls(regla)) {
    const v = d.value ?? ''
    if (/^margin-(left|right|top|bottom)$/.test(d.prop ?? '') && v === 'auto') autos.push(texto(d.prop as string, v))
    if (d.prop === 'margin' && /\bauto\b/.test(v)) {
      // Solo los lados automáticos: `0 auto` centra, pero no quita el hueco de arriba.
      const [arriba, derecha = arriba, abajo = arriba, izquierda = derecha] = partir(v, ' ')
      const lados = { top: arriba, right: derecha, bottom: abajo, left: izquierda }
      for (const [lado, x] of Object.entries(lados)) if (x === 'auto') autos.push(texto(`margin-${lado}`, x))
    }
  }
  const sel = regla.selector as string
  if (!autos.length || /::|:(before|after)/.test(sel) || !/\.[\w-]+/.test(sujeto(sel))) return ''
  const fuerte = partir(sel, ',')
    .filter((s) => !/^(html|:root|body)/.test(s))
    .map((s) => {
      const clase = /\.[\w-]+/.exec(sujeto(s))?.[0] ?? ''
      return `html[data-sin-gap] body ${s}${/:/.test(sujeto(s)) ? '' : clase + clase}`
    })
    .join(',')
  return fuerte ? `${fuerte}{${autos.join(';')}}` : ''
}

/**
 * Un `<button>` no podía ser `grid`: su icono se quedaba en una esquina. Se
 * centra con flexbox, SOLO si es un botón (por eso la etiqueta), y entonces
 * cualquier otra regla que cambie su `display` (esconderlo en el ordenador)
 * necesita también su versión con etiqueta, o perdería contra esta.
 */
function reservaDeBoton(regla: Nodo, estado: Estado, base: Estado | undefined, botones: Set<string>): string {
  const sel = regla.selector as string
  if (!estado.display || /::|:(before|after)/.test(sel)) return ''
  const centra = /grid/.test(estado.display) && decls(regla).some((d) => /^place-(items|content)$/.test(d.prop ?? '') && d.value === 'center')
  const k = clave(sel)
  if (!centra && !botones.has(k)) return ''
  if (centra) botones.add(k)
  const conEtiqueta = partir(sel, ',').flatMap((s) => {
    const fin = sujeto(s)
    return fin.startsWith('.') ? [`${s.slice(0, s.length - fin.length)}button${fin}`] : []
  })
  if (!conEtiqueta.length) return ''
  const enRejilla = /grid/.test(estado.display) && (centra || !!base)
  return `${conEtiqueta.join(',')}{${
    enRejilla
      ? `display:${estado.display.startsWith('inline') ? 'inline-flex' : 'flex'};flex-direction:column;align-items:center;justify-content:center`
      : `display:${estado.display}`
  }}`
}

/** `:is(a,b)` escrito entero; `null` si no hay ninguno. */
function sinIs(selector: string): string[] | null {
  const m = /:is\(([^()]*)\)/.exec(selector)
  if (!m) return null
  const antes = selector.slice(0, m.index)
  const despues = selector.slice(m.index + m[0].length)
  return m[1].split(',').map((opcion) => {
    const o = opcion.trim()
    // `.x:is(a)` no se puede pegar detrás: la etiqueta va primero.
    if (/^[a-z]/i.test(o)) {
      const corte = antes.length - sujeto(antes).length
      return antes.slice(0, corte) + o + antes.slice(corte).replace(/^\*/, '') + despues
    }
    return antes + o + despues
  })
}

/* ========================================================================== */
/*  Consultas de contenedor                                                   */
/* ========================================================================== */

/**
 * `@container contenido (max-width: 640px)` → `@media`. El contenido mide la
 * ventana menos sus márgenes (16 + 16 px en el teléfono), así que el corte se
 * mueve esos 32 px. Solo se añade: la consulta moderna se queda igual.
 */
export function consultaDeVentana(params: string): string | null {
  const condiciones = params.match(/\((?:min|max)-width:\s*[\d.]+(?:px|rem|em)\)/g)
  if (!condiciones) return null
  const propio = /^\s*contenido\b/.test(params)
  return condiciones
    .map((c) => {
      const [, limite, n, unidad] = /\((min|max)-width:\s*([\d.]+)(px|rem|em)\)/.exec(c) as RegExpExecArray
      const px = Number(n) * (unidad === 'px' ? 1 : 16) + (propio ? 32 : 64)
      return `(${limite}-width:${px}px)`
    })
    .join(' and ')
}

function anadirConsultas(raiz: Nodo) {
  const lista: Nodo[] = []
  raiz.walkAtRules('container', (n) => lista.push(n))
  for (const n of lista) {
    const media = consultaDeVentana(n.params ?? '')
    if (!media || !n.nodes) continue
    const dentro = n.nodes.map((x) => x.toString()).join('')
    n.after(`@supports not ${SIN.contenedor}{@media ${media}{${dentro}}}`)
  }
}

/* ========================================================================== */
/*  Animaciones                                                               */
/* ========================================================================== */

function anadirAnimaciones(raiz: Nodo) {
  const lista: Nodo[] = []
  raiz.walkAtRules(/keyframes$/, (n) => lista.push(n))
  for (const n of lista) {
    const pasos = (n.nodes ?? []).filter((p) => p.type === 'rule')
    const mueve = pasos.some((p) => decls(p).some((d) => MOVER.includes(d.prop ?? '')))
    // Los revelados al desplazar (`entry`/`exit`) son un adorno moderno.
    if (!mueve || pasos.some((p) => /entry|exit|cover|contain/.test(p.selector ?? ''))) continue
    const cuerpo = pasos
      .map((p) => {
        const e = leerEstado(p)
        const resto = decls(p).filter((d) => !MOVER.includes(d.prop ?? '') && d.prop !== 'transform')
        const propio = decls(p).find((d) => d.prop === 'transform')?.value
        const partes = resto.map((d) => texto(d.prop as string, d.value ?? ''))
        if (MOVER.some((m) => m in e) || propio) partes.push(texto('transform', aTransform(e, propio) as string))
        return `${p.selector}{${partes.join(';')}}`
      })
      .join('')
    n.after(`@supports not ${SIN.transformacion}{@${n.name} ${n.params}{${cuerpo}}}`)
  }
}

/* ========================================================================== */

/** Las variables de un CSS (sin las del tema oscuro), para calcular colores. */
export function leerVariables(postcss: PostCss, css: string, en = new Map<string, string>()): Map<string, string> {
  postcss.parse(css).walkDecls((d) => {
    if (!d.prop?.startsWith('--')) return
    const regla = d.parent as Nodo
    if (/dark/.test(regla.selector ?? '') || ancestro(regla, (p) => /dark|contrast/.test(p.params ?? ''))) return
    if (en.has(d.prop) && !/:root|light|fachada|portal/.test(regla.selector ?? '')) return
    en.set(d.prop, d.value ?? '')
  })
  return en
}

/** El CSS compilado, con sus reservas. `tokens`: las variables del sistema. */
export function adaptarCss(postcss: PostCss, css: string, tokens: ReadonlyMap<string, string>): string {
  const raiz = postcss.parse(css)
  const locales = leerVariables(postcss, css)

  separarSelectores(raiz)

  // Lógicas → físicas, en todas partes menos en las animaciones.
  const logicas: Nodo[] = []
  raiz.walkDecls((d) => logicas.push(d))
  for (const d of logicas) {
    if (ancestro(d, (p) => esAt(p, /keyframes$/))) continue
    const fisicas = aFisicas(d.prop ?? '', d.value ?? '')
    if (fisicas) d.replaceWith(...fisicas.map(([prop, value]) => d.clone({ prop, value })))
  }

  anadirConsultas(raiz)

  const reglas: Nodo[] = []
  raiz.walkRules((r) => {
    if (!enZonaModerna(r)) reglas.push(r)
  })

  // Primera vuelta: cómo es cada elemento en reposo.
  const base = new Map<string, Estado>()
  for (const r of reglas) {
    if (r.parent?.type !== 'root') continue
    for (const s of r.selectors ?? []) {
      if (esBase(s)) base.set(clave(s), { ...base.get(clave(s)), ...leerEstado(r) })
    }
  }

  const botones = new Set<string>()
  for (const r of reglas) {
    const selector = r.selector as string
    const propias = new Map(decls(r).map((d) => [d.prop as string, d.value ?? '']))
    const variable: LeerVariable = (n) => propias.get(n) ?? locales.get(n) ?? tokens.get(n)
    const estado = leerEstado(r)
    const enReposo = base.get(clave(selector))
    const nuevo: string[] = []
    const sin = (condicion: string, cuerpo: string) => {
      if (cuerpo) nuevo.push(`@supports not ${condicion}{${cuerpo}}`)
    }

    for (const { condicion, cuerpo } of reservasDeValores(r, variable)) sin(condicion, `${selector}{${cuerpo}}`)

    if (MOVER.some((m) => m in estado) && !DE_PASO.test(selector) && !/:has\(|:popover-open/.test(selector)) {
      const movidas = Object.fromEntries(
        MOVER.flatMap((m) => {
          const v = estado[m] ?? (esBase(selector) ? undefined : enReposo?.[m])
          return v === undefined ? [] : [[m, masAntiguo(v, variable)]]
        }),
      )
      sin(SIN.transformacion, `${selector}{${texto('transform', aTransform(movidas, propias.get('transform')) as string)}}`)
    }

    sin(SIN.proporcion, reservaDeProporcion(r, variable))
    sin(SIN.boton, reservaDeBoton(r, estado, enReposo, botones))

    for (const [prop, valor] of propias) {
      if (/^overflow(-[xy])?$/.test(prop) && /\bclip\b/.test(valor)) {
        sin(SIN.recorte, `${selector}{${texto(prop, valor.replace(/\bclip\b/g, 'hidden'))}}`)
      }
      if (prop === 'overflow-wrap' && valor === 'anywhere') {
        sin(SIN.ruptura, `${selector}{word-wrap:break-word;word-break:break-word}`)
      }
    }

    const gaps = ['gap', 'row-gap', 'column-gap'].filter((p) => propias.has(p))
    const display = estado.display ?? enReposo?.display
    if (gaps.length && !/flex/.test(display ?? '')) {
      const cuerpo = gaps.map((p) => texto(`grid-${p}`, masAntiguo(propias.get(p) as string, variable))).join(';')
      sin(SIN.rejilla, `${selector}{${cuerpo}}`)
    }
    nuevo.push(reservaDeGap(r, estado, enReposo, variable), margenesAuto(r))

    if (/:focus-visible/.test(selector) && !/:has\(|:is\(/.test(selector)) {
      const cuerpo = decls(r).map((d) => texto(d.prop as string, masAntiguo(d.value ?? '', variable), d.important))
      sin(SIN.foco, `${selector.replace(/:focus-visible/g, ':focus')}{${cuerpo.join(';')}}`)
    }
    const escritos = sinIs(selector)
    if (escritos && !/:has\(/.test(selector)) {
      const cuerpo = decls(r).map((d) => texto(d.prop as string, masAntiguo(d.value ?? '', variable), d.important))
      sin(SIN.foco, `${escritos.join(',')}{${cuerpo.join(';')}}`)
    }

    const anadido = nuevo.filter(Boolean).join('')
    if (anadido) r.after(anadido)
  }

  anadirAnimaciones(raiz)
  return raiz.toString()
}
