import { describe, expect, it } from 'vitest'
import {
  aAvisoBandeja,
  agruparPorDia,
  contarSinVer,
  cuandoLlego,
  etiquetaContador,
  faltaMigracionBandeja,
  idsParaLimpiar,
  inicioBandeja,
  MAX_LIMPIAR,
  nombreCampana,
  textoSinVer,
  type AvisoBandeja,
} from './bandeja'

// 10 dic 2026, 3:00 p. m. en Bogotá.
const AHORA = new Date('2026-12-10T20:00:00Z')

function aviso(id: number, llego: string, sinVer = true): AvisoBandeja {
  return { id, titulo: `T${id}`, cuerpo: 'c', comercioId: 1, llego, sinVer }
}

describe('aAvisoBandeja', () => {
  const base = { id: 7, titulo: ' 2x1 ', cuerpo: 'Hoy', comercio_id: 3, programado_para: '2026-12-10T15:00:00Z' }

  it('sin tocar ni ver está sin ver', () => {
    expect(aAvisoBandeja(base)).toEqual({
      id: 7,
      titulo: '2x1',
      cuerpo: 'Hoy',
      comercioId: 3,
      llego: '2026-12-10T15:00:00Z',
      sinVer: true,
    })
  })

  it('tocado o visto ya no cuenta', () => {
    expect(aAvisoBandeja({ ...base, tocado_at: '2026-12-10T15:05:00Z' }).sinVer).toBe(false)
    expect(aAvisoBandeja({ ...base, visto_at: '2026-12-10T15:05:00Z' }).sinVer).toBe(false)
  })

  it('llegó cuando se procesó, si se sabe', () => {
    expect(aAvisoBandeja({ ...base, procesado_at: '2026-12-10T15:02:00Z' }).llego).toBe('2026-12-10T15:02:00Z')
  })

  it('sin título ni texto, unos de respaldo', () => {
    const a = aAvisoBandeja({ ...base, titulo: null, cuerpo: '  ', comercio_id: null })
    expect(a.titulo).toBe('ORUM')
    expect(a.cuerpo.length).toBeGreaterThan(0)
    expect(a.comercioId).toBeNull()
  })
})

describe('contadores y textos', () => {
  it('cuenta los sin ver', () => {
    expect(contarSinVer([aviso(1, AHORA.toISOString()), aviso(2, AHORA.toISOString(), false)])).toBe(1)
  })

  it('la campana dice 9+ desde 10', () => {
    expect(etiquetaContador(3)).toBe('3')
    expect(etiquetaContador(9)).toBe('9')
    expect(etiquetaContador(12)).toBe('9+')
  })

  it('textos', () => {
    expect(textoSinVer(0)).toBe('Estás al día')
    expect(textoSinVer(1)).toBe('1 sin ver')
    expect(textoSinVer(4)).toBe('4 sin ver')
    expect(nombreCampana(null)).toBe('Notificaciones')
    expect(nombreCampana(0)).toBe('Notificaciones')
    expect(nombreCampana(1)).toBe('Notificaciones: 1 sin ver')
    expect(nombreCampana(5)).toBe('Notificaciones: 5 sin ver')
  })

  it('la bandeja mira 14 días atrás', () => {
    expect(inicioBandeja(AHORA)).toBe('2026-11-26T20:00:00.000Z')
  })
})

describe('idsParaLimpiar', () => {
  it('acepta enteros positivos y quita repetidos', () => {
    expect(idsParaLimpiar([3, 4, 3])).toEqual([3, 4])
  })

  it('rechaza lo demás', () => {
    expect(idsParaLimpiar([])).toBeNull()
    expect(idsParaLimpiar('1')).toBeNull()
    expect(idsParaLimpiar([1, -2])).toBeNull()
    expect(idsParaLimpiar([1.5])).toBeNull()
    expect(idsParaLimpiar(['1'])).toBeNull()
    expect(idsParaLimpiar(Array.from({ length: MAX_LIMPIAR + 1 }, (_, i) => i + 1))).toBeNull()
  })
})

describe('agruparPorDia', () => {
  it('Hoy, Ayer y Antes en hora de Colombia, del más reciente al más viejo', () => {
    const grupos = agruparPorDia(
      [
        aviso(1, '2026-12-10T13:00:00Z'), // hoy 8:00 a. m.
        aviso(2, '2026-12-10T04:30:00Z'), // 9 dic, 11:30 p. m. en Bogotá → ayer
        aviso(3, '2026-12-10T18:00:00Z'), // hoy 1:00 p. m.
        aviso(4, '2026-12-07T18:00:00Z'), // antes
      ],
      AHORA,
    )
    expect(grupos.map((g) => [g.titulo, g.avisos.map((a) => a.id)])).toEqual([
      ['Hoy', [3, 1]],
      ['Ayer', [2]],
      ['Antes', [4]],
    ])
  })

  it('no pinta grupos vacíos', () => {
    expect(agruparPorDia([aviso(1, '2026-12-07T18:00:00Z')], AHORA).map((g) => g.clave)).toEqual(['antes'])
    expect(agruparPorDia([], AHORA)).toEqual([])
  })
})

describe('cuandoLlego', () => {
  it('reciente', () => {
    expect(cuandoLlego('2026-12-10T19:59:40Z', AHORA)).toBe('Ahora')
    expect(cuandoLlego('2026-12-10T19:48:00Z', AHORA)).toBe('Hace 12 min')
  })

  it('hoy y ayer, la hora de Colombia', () => {
    expect(cuandoLlego('2026-12-10T13:05:00Z', AHORA)).toBe('8:05 a. m.')
    expect(cuandoLlego('2026-12-09T22:40:00Z', AHORA)).toBe('5:40 p. m.')
  })

  it('antes, con el día', () => {
    expect(cuandoLlego('2026-12-07T18:00:00Z', AHORA)).toBe('lun 7 dic · 1:00 p. m.')
  })
})

describe('faltaMigracionBandeja', () => {
  it('reconoce la columna que falta', () => {
    expect(faltaMigracionBandeja({ code: '42703', message: 'column "visto_at" does not exist' })).toBe(true)
    expect(faltaMigracionBandeja({ code: 'PGRST204', message: '' })).toBe(true)
    expect(faltaMigracionBandeja({ message: "Could not find the 'oculto_at' column" })).toBe(true)
  })

  it('lo demás no', () => {
    expect(faltaMigracionBandeja(null)).toBe(false)
    expect(faltaMigracionBandeja({ code: '57014', message: 'timeout' })).toBe(false)
  })
})
