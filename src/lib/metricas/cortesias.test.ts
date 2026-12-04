import { describe, expect, it } from 'vitest'
import { ordenarCortesias, resumirCortesias, textoComoSeDio } from './cortesias'

describe('resumirCortesias', () => {
  it('sin cortesías, todo en cero', () => {
    expect(resumirCortesias([])).toEqual({ registrados: 0, alRenovar: 0, total: 0 })
  })

  it('separa las del registro de las de renovar', () => {
    expect(
      resumirCortesias([
        { miembro_id: 1, tipo: 'nueva' },
        { miembro_id: 2, tipo: 'nueva' },
        { miembro_id: 3, tipo: 'renovada' },
      ]),
    ).toEqual({ registrados: 2, alRenovar: 1, total: 3 })
  })

  it('un miembro cuenta una vez aunque tenga dos filas de registro', () => {
    const r = resumirCortesias([
      { miembro_id: 7, tipo: 'nueva' },
      { miembro_id: 7, tipo: 'nueva' },
      { miembro_id: 7, tipo: 'renovada' },
    ])
    expect(r.registrados).toBe(1)
    expect(r.alRenovar).toBe(1)
    expect(r.total).toBe(3)
  })
})

describe('ordenarCortesias', () => {
  it('la más reciente primero y, empatadas, la de id mayor', () => {
    const filas = [
      { id: 1, created_at: '2026-12-01T10:00:00+00:00' },
      { id: 3, created_at: '2026-12-03T10:00:00+00:00' },
      { id: 2, created_at: '2026-12-03T10:00:00+00:00' },
    ]
    expect(ordenarCortesias(filas).map((f) => f.id)).toEqual([3, 2, 1])
  })

  it('no cambia la lista de entrada', () => {
    const filas = [
      { id: 1, created_at: '2026-12-01T10:00:00+00:00' },
      { id: 2, created_at: '2026-12-02T10:00:00+00:00' },
    ]
    ordenarCortesias(filas)
    expect(filas.map((f) => f.id)).toEqual([1, 2])
  })
})

describe('textoComoSeDio', () => {
  it('dice cómo se recibió', () => {
    expect(textoComoSeDio('nueva')).toBe('Al registrarse')
    expect(textoComoSeDio('renovada')).toBe('Al renovar o días añadidos')
  })
})
