import { describe, expect, it } from 'vitest'
import {
  aFisicas,
  caracteristicasDe,
  leerColor,
  partir,
  reservas,
  sinCaracteristica,
  sustituirFunciones,
} from './valores'

const VARIABLES: Record<string, string> = {
  '--tinta-1': '#201b15',
  '--blanco': '#fff',
  '--texto': 'var(--tinta-1)',
  '--bucle': 'var(--bucle)',
}
const variable = (n: string) => VARIABLES[n]

describe('partir y sustituir', () => {
  it('no entra en los paréntesis', () => {
    expect(partir('a, b(c, d), e', ',')).toEqual(['a', 'b(c, d)', 'e'])
    expect(partir('0 calc(1px + 2px)', ' ')).toEqual(['0', 'calc(1px + 2px)'])
  })

  it('`min` no casa dentro de `minmax`', () => {
    expect(sustituirFunciones('minmax(min(1px,2px),1fr)', ['min'], () => 'X')).toBe('minmax(X,1fr)')
  })
})

describe('los fallos de la foto del 01/12/2026', () => {
  it('el logotipo gigante: `clamp()` deja su mínimo', () => {
    expect(reservas('clamp(1.625rem, 0.9rem + 1.9vw, 2.75rem)')).toEqual([
      { condicion: '(width:max(0px,1px))', valor: '1.625rem' },
    ])
  })

  it('los márgenes: `max(var, env())` conserva el margen y no la zona segura', () => {
    const r = reservas('max(var(--space-5), env(safe-area-inset-left, 0px))')
    expect(r[0].valor).toBe('var(--space-5)')
  })
})

describe('reservas', () => {
  it('un valor corriente no necesita ninguna', () => {
    expect(reservas('var(--space-4) auto')).toEqual([])
    expect(caracteristicasDe('minmax(0,1fr)')).toEqual([])
    expect(caracteristicasDe('max-content')).toEqual([])
  })

  it('va de la más nueva a la más antigua, quitando una cada vez', () => {
    const r = reservas('calc(100dvh - env(safe-area-inset-bottom, 0px))')
    expect(r.map((x) => x.valor)).toEqual([
      'calc(100vh - env(safe-area-inset-bottom, 0px))',
      'calc(100vh - 0px)',
    ])
  })

  it('una cuenta dentro de `max` sale con su `calc()`', () => {
    expect(sinCaracteristica('max(1rem + 2px, 3px)', 'comparar')).toBe('calc(1rem + 2px)')
    expect(sinCaracteristica('max(0px, (100% - 70rem)/2)', 'comparar')).toBe('calc((100% - 70rem)/2)')
  })

  it('`min`: lo relativo en un teléfono; lo fijo solo si cabe', () => {
    expect(sinCaracteristica('min(92vw, 480px)', 'comparar')).toBe('92vw')
    expect(sinCaracteristica('repeat(auto-fit,minmax(min(140px,100%),1fr))', 'comparar')).toBe(
      'repeat(auto-fit,minmax(140px,1fr))',
    )
    expect(sinCaracteristica('minmax(min(300px,100%),1fr)', 'comparar')).toBe('minmax(100%,1fr)')
  })

  it('anidadas, de dentro hacia fuera', () => {
    expect(sinCaracteristica('min(100%, 280px, max(200px, 100vh - 300px))', 'comparar')).toBe('200px')
  })

  it('las unidades nuevas pasan a su equivalente', () => {
    expect(sinCaracteristica('100svh', 'dvh')).toBe('100vh')
    expect(sinCaracteristica('1lh', 'linea')).toBe('1.5em')
    expect(sinCaracteristica('4.2cqi', 'contenedor')).toBe('4.2vw')
  })
})

describe('color-mix', () => {
  it('se calcula siguiendo las variables', () => {
    expect(sinCaracteristica('color-mix(in srgb, var(--texto) 50%, transparent)', 'mezcla', variable)).toBe(
      'rgba(32,27,21,0.5)',
    )
    expect(sinCaracteristica('color-mix(in srgb, #000 50%, var(--blanco))', 'mezcla', variable)).toBe(
      'rgba(128,128,128,1)',
    )
  })

  it('dentro de una lista de sombras, solo cambia el color', () => {
    expect(
      sinCaracteristica('0 1px 2px color-mix(in srgb, #000 10%, transparent), 0 0 red', 'mezcla', variable),
    ).toBe('0 1px 2px rgba(0,0,0,0.1), 0 0 red')
  })

  it('si no se conoce un color, gana el que más pesa', () => {
    expect(sinCaracteristica('color-mix(in srgb, currentColor 60%, transparent)', 'mezcla', variable)).toBe(
      'currentColor',
    )
    expect(sinCaracteristica('color-mix(in srgb, var(--nada) 12%, transparent)', 'mezcla', variable)).toBe(
      'transparent',
    )
  })

  it('una variable que se apunta a sí misma no cuelga la compilación', () => {
    expect(leerColor('var(--bucle)', variable)).toBeNull()
  })

  it('lee los formatos de color del compilador', () => {
    expect(leerColor('#0a0a0e1a', variable)?.[3]).toBeCloseTo(0.102, 2)
    expect(leerColor('rgba(10, 10, 14, .08)', variable)).toEqual([10, 10, 14, 0.08])
    expect(leerColor('#fff', variable)).toEqual([255, 255, 255, 1])
  })
})

describe('aFisicas', () => {
  it('reparte los dos lados', () => {
    expect(aFisicas('padding-inline', 'var(--space-4)')).toEqual([
      ['padding-left', 'var(--space-4)'],
      ['padding-right', 'var(--space-4)'],
    ])
    expect(aFisicas('margin-block', '0 1rem')).toEqual([
      ['margin-top', '0'],
      ['margin-bottom', '1rem'],
    ])
    expect(aFisicas('scroll-margin-block-start', '2px')).toEqual([['scroll-margin-top', '2px']])
    expect(aFisicas('border-inline-start', '1px solid red')).toEqual([['border-left', '1px solid red']])
  })

  it('`inset` con 1, 2, 3 y 4 valores', () => {
    const v = (x: string) => aFisicas('inset', x)?.map(([, y]) => y)
    expect(v('0')).toEqual(['0', '0', '0', '0'])
    expect(v('1px 2px')).toEqual(['1px', '2px', '1px', '2px'])
    expect(v('1px 2px 3px')).toEqual(['1px', '2px', '3px', '2px'])
    expect(v('auto 0 calc(1px + 2px) 4px')).toEqual(['auto', '0', 'calc(1px + 2px)', '4px'])
  })

  it('lo que ya es físico no se toca', () => {
    expect(aFisicas('padding', '0')).toBeNull()
    expect(aFisicas('overscroll-behavior-inline', 'contain')).toBeNull()
  })
})
