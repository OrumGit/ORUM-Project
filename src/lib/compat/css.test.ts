import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'
import { adaptarCss, aTransform, consultaDeVentana, leerVariables, type PostCss } from './css'

// El PostCSS que trae Next, igual que en la compilación.
const requerir = createRequire(import.meta.url)
const postcss = createRequire(requerir.resolve('next/package.json'))('postcss') as PostCss
const TOKENS = new Map([
  ['--tinta', '#000'],
  ['--space-4', '1rem'],
])
const adaptar = (css: string) => adaptarCss(postcss, css, TOKENS)

/** Lo que LEE un navegador moderno: sin los bloques de reserva. */
function paraModernos(css: string): string {
  const raiz = postcss.parse(css)
  raiz.walkAtRules('supports', (n) => {
    if (n.params?.startsWith('not (')) n.remove()
  })
  raiz.walkRules((r) => {
    if (r.selector?.includes('data-sin-gap')) r.remove()
  })
  return raiz.toString()
}

describe('lo moderno no se toca', () => {
  it.each([
    '.a{height:clamp(1rem,2vw,3rem);color:red}',
    '.a{display:flex;gap:1rem}.a>.b{margin-left:auto}',
    '.a{translate:-50% -50%;aspect-ratio:16/9;overflow:clip}',
    '@container contenido (max-width:640px){.a{color:red}}',
    '.a:focus-visible{outline:2px solid red}',
    '@keyframes x{0%{translate:0 8px;opacity:0}}',
    '@media (min-width:768px){.a{padding:max(1rem,env(safe-area-inset-left))}}',
  ])('%s', (css) => {
    expect(paraModernos(adaptar(css))).toBe(css)
  })

  it('un CSS corriente sale idéntico', () => {
    const css = '.a{color:red;display:block}@media (min-width:1px){.b{margin:0}}'
    expect(adaptar(css)).toBe(css)
  })
})

describe('los valores', () => {
  it('la reserva va justo detrás y dentro de su @media', () => {
    expect(adaptar('@media (min-width:1px){.a{width:min(92vw,480px)}.b{width:1px}}')).toBe(
      '@media (min-width:1px){.a{width:min(92vw,480px)}@supports not (width:max(0px,1px)){.a{width:92vw}}.b{width:1px}}',
    )
  })

  it('repite lo que el atajo pisaría: `padding` no borra el `padding-top` siguiente', () => {
    const css = adaptar('.a{padding:max(1rem,2vw);padding-top:0;color:red}')
    expect(css).toContain('@supports not (width:max(0px,1px)){.a{padding:1rem;padding-top:0}}')
  })

  it('una declaración pisada por otra posterior no genera reserva', () => {
    expect(adaptar('.a{height:100dvh;height:10px}')).toBe('.a{height:100dvh;height:10px}')
  })

  it('las variables también: `--x: clamp()` deja su reserva', () => {
    expect(adaptar('.a{--x:clamp(1rem,2vw,3rem)}')).toContain('{.a{--x:1rem}}')
  })

  it('un color usa primero las variables de su propia regla', () => {
    expect(adaptar('.a{--tinta:#fff;color:color-mix(in srgb,var(--tinta) 50%,transparent)}')).toContain(
      'color:rgba(255,255,255,0.5)',
    )
  })

  it('conserva `!important`', () => {
    expect(adaptar('.a{height:100dvh!important}')).toContain('{.a{height:100vh!important}}')
  })
})

describe('los selectores', () => {
  it('uno desconocido no anula a sus compañeros de lista', () => {
    expect(adaptar('.a:hover,.a:focus-visible{color:red}')).toContain('.a:hover{color:red}')
  })

  it('`:focus-visible` tiene su `:focus`', () => {
    expect(adaptar('.a:focus-visible{outline:1px solid red}')).toContain(
      '@supports not (accent-color:auto){.a:focus{outline:1px solid red}}',
    )
  })

  it('`:is()` se escribe entero, con la etiqueta delante', () => {
    expect(adaptar('.x>:is(a,button){color:red}')).toContain('{.x>a,.x>button{color:red}}')
    expect(adaptar('.x>:not(:last-child):is(a,button){color:red}')).toContain(
      '.x>a:not(:last-child),.x>button:not(:last-child)',
    )
  })
})

describe('gap', () => {
  it('en fila, en columna y al revés', () => {
    expect(adaptar('.a{display:flex;gap:8px}')).toContain('html[data-sin-gap] .a>*+*{margin-left:8px}')
    expect(adaptar('.a{display:flex;flex-direction:column;gap:8px}')).toContain('.a>*+*{margin-top:8px}')
    expect(adaptar('.a{display:flex;flex-direction:row-reverse;gap:8px}')).toContain('.a>*+*{margin-right:8px}')
  })

  it('si se parte en líneas, a la derecha y abajo', () => {
    const css = adaptar('.a{display:flex;flex-wrap:wrap;gap:8px 4px}')
    expect(css).toContain(
      'html[data-sin-gap] .a>*{margin-right:4px}html[data-sin-gap] .a>*{margin-bottom:8px}',
    )
  })

  it('al cambiar de dirección, deshace la de antes', () => {
    const css = adaptar('.a{display:flex;gap:8px}@media (max-width:1px){.a{flex-direction:column}}')
    expect(css).toContain(
      'html[data-sin-gap] .a>*+*{margin-left:0}html[data-sin-gap] .a>*+*{margin-top:8px}',
    )
  })

  it('en una rejilla, `grid-gap` y ningún margen', () => {
    const css = adaptar('.a{display:grid;gap:8px}')
    expect(css).toContain('@supports not (row-gap:0){.a{grid-gap:8px}}')
    expect(css).not.toContain('data-sin-gap')
  })

  it('si no se sabe qué es el contenedor, no se adivina', () => {
    expect(adaptar('.panel form{gap:8px}')).not.toContain('data-sin-gap')
    expect(adaptar('.s{display:flex;flex-direction:var(--d,column);gap:8px}')).not.toContain('data-sin-gap')
  })

  it('un icono junto a un texto suelto también se separa', () => {
    const css = adaptar('.a{display:flex;gap:8px}')
    expect(css).toContain('html[data-sin-gap] .a>[data-tras-texto]{margin-left:8px}')
    expect(css).toContain('html[data-sin-gap] .a>[data-ante-texto]{margin-right:8px}')
  })

  it('un margen automático sigue empujando', () => {
    expect(adaptar('.b{margin-left:auto}')).toContain('body .b.b.b{margin-left:auto}')
    // Centrar no quita el hueco de arriba.
    expect(adaptar('.b{margin:0 auto}')).toContain('body .b.b.b{margin-right:auto;margin-left:auto}')
  })
})

describe('lo demás', () => {
  it('un botón en rejilla se centra con flexbox, y se puede esconder', () => {
    const css = adaptar('.b{display:grid;place-items:center}@media (min-width:768px){.b{display:none}}')
    expect(css).toContain('@supports not (appearance:none){button.b{display:flex;')
    expect(css).toContain('@supports not (appearance:none){button.b{display:none}}')
    // Una rejilla con columnas de verdad no es un botón de icono.
    expect(adaptar('.c{display:grid;grid-template-columns:1fr 1fr}')).not.toContain('button')
  })

  it('las tres transformaciones sueltas, en una', () => {
    expect(aTransform({ translate: '-50% 4px', scale: '1.3' }, 'skew(1deg)')).toBe(
      'translate(-50%,4px) scale(1.3) skew(1deg)',
    )
    expect(aTransform({ translate: 'none' })).toBe('none')
  })

  it('una variante conserva el centrado que traía en reposo', () => {
    const css = adaptar('.p:before{translate:-50% -50%}.p[aria-current=true]:before{scale:1.3}')
    expect(css).toContain('.p[aria-current=true]:before{transform:translate(-50%,-50%) scale(1.3)}')
  })

  it('el hover es un adorno: no genera `transform`', () => {
    expect(adaptar('.a:hover{translate:0 -2px}')).toBe('.a:hover{translate:0 -2px}')
  })

  it('las animaciones se repiten con `transform`, salvo los revelados', () => {
    expect(adaptar('@keyframes x{to{rotate:360deg}}')).toContain(
      '@supports not (translate:0){@keyframes x{to{transform:rotate(360deg)}}}',
    )
    const revelado = '@keyframes y{entry 0%{translate:40px}}'
    expect(adaptar(revelado)).toBe(revelado)
  })

  it('aspect-ratio: con el ancho fijo, una cuenta; si no, el relleno en %', () => {
    expect(adaptar('.a{width:72px;aspect-ratio:1}')).toContain('.a{height:calc(72px*1)}')
    expect(adaptar('.a{aspect-ratio:16/9}')).toContain('padding-top:calc(100%*0.5625)')
  })

  it('una consulta de contenedor pasa a la ventana, con sus reservas dentro', () => {
    expect(consultaDeVentana('contenido (max-width:640px)')).toBe('(max-width:672px)')
    expect(consultaDeVentana('ventana (min-width:460px)')).toBe('(min-width:524px)')
    expect(consultaDeVentana('style(--x: 1)')).toBeNull()
    const css = adaptar('@container contenido (max-width:640px){.a{height:100dvh}}')
    expect(css).toContain('@media (max-width:672px){.a{height:100dvh}@supports not (height:1dvh){.a{height:100vh}}}')
  })

  it('las lógicas pasan a físicas para todos', () => {
    expect(adaptar('.a{padding-inline:1px 2px}')).toBe('.a{padding-left:1px;padding-right:2px}')
  })

  it('lee las variables sin las del tema oscuro', () => {
    const v = leerVariables(postcss, ':root{--a:#111}[data-theme=dark]{--a:#eee}')
    expect(v.get('--a')).toBe('#111')
  })

  it('es determinista', () => {
    const css = '.a{display:flex;gap:1rem;height:100dvh}'
    expect(adaptar(css)).toBe(adaptar(css))
  })
})
