import { describe, expect, it } from 'vitest'
import {
  beneficioDelDia,
  nombreDelLugar,
  ordenAGuardar,
  porImportancia,
  semanaDelPrincipal,
  valeEseDia,
  type DiasDeUso,
} from './importancia'

const MARTES = '2026-12-15'
const SABADO = '2026-12-19'
const b = (texto: string, cambios: Partial<DiasDeUso> = {}) => ({
  texto,
  dias: null,
  franjas: null,
  desde: null,
  hasta: null,
  ...cambios,
})

describe('porImportancia', () => {
  it('pone el principal primero y los que no tienen puesto al final, por antigüedad', () => {
    const filas = [{ id: 9 }, { id: 4, importancia: 2 }, { id: 3, importancia: null }, { id: 8, importancia: 1 }]
    expect(filas.sort(porImportancia).map((f) => f.id)).toEqual([8, 4, 3, 9])
  })
})

describe('nombreDelLugar', () => {
  it('nombra los primeros y numera el resto', () => {
    expect([0, 1, 2, 5].map(nombreDelLugar)).toEqual(['Principal', 'Secundario', 'Tercero', '6.º'])
  })
})

describe('valeEseDia', () => {
  it('mira días, franjas y fechas', () => {
    expect(valeEseDia(b('x', { dias: [2] }), MARTES)).toBe(true)
    expect(valeEseDia(b('x', { dias: [2] }), SABADO)).toBe(false)
    const franja = b('x', { franjas: [{ dias: [6], desde: '08:00', hasta: '09:00' }] })
    expect(valeEseDia(franja, SABADO)).toBe(true)
    expect(valeEseDia(franja, MARTES)).toBe(false)
    expect(valeEseDia(b('x', { desde: SABADO }), MARTES)).toBe(false)
    expect(valeEseDia(b('x', { hasta: MARTES }), SABADO)).toBe(false)
  })
})

describe('beneficioDelDia', () => {
  it('enseña el principal si vale hoy', () => {
    expect(beneficioDelDia([b('2x1'), b('10%')], MARTES)?.texto).toBe('2x1')
  })

  it('si hoy solo vale uno, enseña ese uno aunque no sea el principal', () => {
    expect(beneficioDelDia([b('2x1', { dias: [2, 3, 4] }), b('10%', { dias: [5, 6, 7] })], SABADO)?.texto).toBe('10%')
  })

  it('si hoy no vale ninguno, enseña el principal; sin beneficios, nada', () => {
    expect(beneficioDelDia([b('2x1', { dias: [2] }), b('10%', { dias: [3] })], SABADO)?.texto).toBe('2x1')
    expect(beneficioDelDia([], MARTES)).toBeNull()
  })
})

describe('semanaDelPrincipal', () => {
  it('dice cuál se ve cada día, empezando por hoy', () => {
    const semana = semanaDelPrincipal([b('2x1', { dias: [2, 3, 4] }), b('10%', { dias: [5, 6, 7] })], MARTES)
    expect(semana.map((d) => `${d.dia} ${d.beneficio?.texto}`)).toEqual([
      'Hoy 2x1', 'Mié 2x1', 'Jue 2x1', 'Vie 10%', 'Sáb 10%', 'Dom 10%', 'Lun 2x1',
    ])
  })
})

describe('ordenAGuardar', () => {
  const hay = [{ id: 1 }, { id: 2 }, { id: 3, importancia: 1 }]
  it('deja detrás los que no estaban en la lista', () => {
    expect(ordenAGuardar([2, 1], hay)).toEqual([2, 1, 3])
  })
  it('rechaza un id ajeno, repetido o una lista vacía', () => {
    expect(ordenAGuardar([2, 99], hay)).toBeNull()
    expect(ordenAGuardar([2, 2], hay)).toBeNull()
    expect(ordenAGuardar([], hay)).toBeNull()
  })
})
