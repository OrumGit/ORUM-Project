import { describe, expect, it } from 'vitest'
import type { HorarioSucursal } from './horario'
import {
  armarSemana,
  avisoTerminados,
  contarBeneficios,
  estadoHoy,
  horasDelDia,
  lineasCuando,
  listaCondiciones,
  partirValor,
  tituloDia,
  tonoDeHoy,
  tonoDeOtroDia,
  todosLosDiasIguales,
  tramosDeUso,
  vuelta,
  type BeneficioConDias,
} from './semana-beneficios'

/** Sábado 12/12/2026. */
const SABADO = '2026-12-12'
const sabado = (hora: string) => new Date(`${SABADO}T${hora}:00-05:00`)

const semana = (
  abre: string,
  cierra: string,
  almuerzo: [string, string] | null = null,
  cerrados: number[] = [],
): HorarioSucursal =>
  [1, 2, 3, 4, 5, 6, 7].map((dia) => ({
    dia,
    abre: cerrados.includes(dia) ? null : abre,
    cierra: cerrados.includes(dia) ? null : cierra,
    almuerzoDesde: cerrados.includes(dia) ? null : (almuerzo?.[0] ?? null),
    almuerzoHasta: cerrados.includes(dia) ? null : (almuerzo?.[1] ?? null),
  }))

const b = (id: number, cambios: Partial<BeneficioConDias> = {}): BeneficioConDias => ({
  id,
  dias: null,
  franjas: null,
  inicio: null,
  fin: null,
  ...cambios,
})
const franja = (dias: number[], desde: string, hasta: string) => ({ dias, desde, hasta })
const TODOS = [1, 2, 3, 4, 5, 6, 7]

const oficina = semana('09:00', '18:00', ['12:00', '14:00'])
const sinDomingo = semana('09:00', '18:00', null, [7])
const bar = semana('17:00', '02:00')

describe('armarSemana', () => {
  it('siete días desde hoy, con su nombre y su número', () => {
    const s = armarSemana([b(1)], [oficina], SABADO)
    expect(s.map((d) => d.corto)).toEqual(['Hoy', 'Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie'])
    expect(s.map((d) => d.numero)).toEqual([12, 13, 14, 15, 16, 17, 18])
    expect(s[0].nombre).toBe('sábado')
  })

  it('cada día lleva solo lo suyo', () => {
    const s = armarSemana([b(1, { dias: [6, 7] }), b(2, { dias: [1] })], [], SABADO)
    expect(s.map((d) => d.beneficios.map((x) => x.id))).toEqual([[1], [1], [2], [], [], [], []])
  })

  it('el día que el local no abre no tiene beneficio', () => {
    const s = armarSemana([b(1)], [sinDomingo], SABADO)
    expect(s[1].beneficios).toEqual([])
    expect(s[2].beneficios).toHaveLength(1)
    // Con otra sede que sí abre, o una sin horario cargado, sí lo tiene.
    expect(armarSemana([b(1)], [sinDomingo, oficina], SABADO)[1].beneficios).toHaveLength(1)
    expect(armarSemana([b(1)], [sinDomingo, []], SABADO)[1].beneficios).toHaveLength(1)
  })

  it('no promete lo que se acaba antes', () => {
    const s = armarSemana([b(1, { fin: '2026-12-14' })], [], SABADO)
    expect(s.map((d) => d.beneficios.length)).toEqual([1, 1, 1, 0, 0, 0, 0])
  })

  it('un beneficio que nunca coincide con el horario se enseña igual', () => {
    const s = armarSemana([b(1, { dias: [7] })], [sinDomingo], SABADO)
    expect(s[1].beneficios).toHaveLength(1)
    // La franja entera cae con el local cerrado.
    const tarde = b(2, { dias: [1], franjas: [franja([1], '20:00', '21:00')] })
    expect(armarSemana([tarde], [oficina], SABADO)[2].beneficios).toHaveLength(1)
  })

  it('un festivo cerrado cuenta como cerrado', () => {
    const conFestivo = [...oficina, { dia: 8, abre: null, cierra: null, almuerzoDesde: null, almuerzoHasta: null }]
    // Del lunes 21 al domingo 27: el viernes 25 es Navidad.
    const s = armarSemana([b(1)], [conFestivo], '2026-12-21')
    expect(s[4].beneficios).toEqual([])
    expect(s[3].beneficios).toHaveLength(1)
  })
})

describe('todosLosDiasIguales', () => {
  it('mismos beneficios y mismas horas todos los días', () => {
    const diario = b(1, { dias: TODOS, franjas: [franja(TODOS, '17:00', '20:00')] })
    expect(todosLosDiasIguales(armarSemana([diario, b(2)], [], SABADO))).toBe(true)
    expect(todosLosDiasIguales(armarSemana([b(1, { dias: [1, 2] })], [], SABADO))).toBe(false)
    expect(todosLosDiasIguales(armarSemana([b(1)], [sinDomingo], SABADO))).toBe(false)
  })

  it('si cambian las horas, ya no son iguales', () => {
    const horas = b(1, { franjas: [franja([1, 2, 3, 4, 5], '08:00', '10:00'), franja([6, 7], '09:00', '10:00')] })
    expect(todosLosDiasIguales(armarSemana([horas], [], SABADO))).toBe(false)
  })
})

describe('estadoHoy', () => {
  const tarde = b(1, { franjas: [franja(TODOS, '17:00', '20:00')] })

  it('se puede usar ya', () => {
    expect(estadoHoy(b(1), [oficina], sabado('10:00'))).toMatchObject({ tipo: 'ahora', texto: 'Disponible ahora' })
    expect(estadoHoy(tarde, [], sabado('18:00')).texto).toBe('Disponible hasta las 8:00 p. m.')
  })

  it('la hora de acabar es la del local si cierra antes que la franja', () => {
    expect(estadoHoy(tarde, [oficina], sabado('17:30')).texto).toBe('Disponible hasta las 6:00 p. m.')
  })

  it('más tarde hoy', () => {
    expect(estadoHoy(tarde, [], sabado('10:00'))).toMatchObject({
      tipo: 'hoy',
      texto: 'Hoy desde las 5:00 p. m.',
      localCerrado: false,
    })
  })

  it('si lo que falta es que abran, lo dice', () => {
    expect(estadoHoy(b(1), [oficina], sabado('07:30'))).toEqual({
      tipo: 'hoy',
      texto: 'Hoy desde las 9:00 a. m.',
      localCerrado: true,
      vuelve: null,
    })
    expect(estadoHoy(b(1), [oficina], sabado('13:00')).texto).toContain('2:00 p. m.')
  })

  it('si por hoy terminó, cuándo vuelve', () => {
    expect(estadoHoy(tarde, [], sabado('21:00'))).toEqual({
      tipo: 'otro_dia',
      texto: 'Mañana a las 5:00 p. m.',
      localCerrado: false,
      vuelve: { dias: 1, desde: 17 * 60 },
    })
    expect(estadoHoy(b(1), [sinDomingo], sabado('20:00')).texto).toBe('El lunes a las 9:00 a. m.')
    expect(estadoHoy(b(1, { fin: SABADO }), [oficina], sabado('20:00')).texto).toBe('Por hoy ya terminó')
  })

  it('pasada la medianoche, el local que sigue abierto cuenta', () => {
    expect(estadoHoy(b(1), [bar], sabado('01:00')).tipo).toBe('ahora')
    expect(estadoHoy(b(1), [bar], sabado('03:00')).tipo).toBe('hoy')
  })

  it('sin horario cargado no inventa un «cerrado»', () => {
    expect(estadoHoy(b(1), [[]], sabado('03:00')).texto).toBe('Disponible ahora')
    expect(estadoHoy(b(1), [], sabado('03:00')).texto).toBe('Disponible ahora')
  })
})

describe('el color del estado', () => {
  const tarde = b(1, { franjas: [franja(TODOS, '17:00', '20:00')] })
  const tono = (x: BeneficioConDias, horarios: Parameters<typeof estadoHoy>[1], hora: string) =>
    tonoDeHoy(estadoHoy(x, horarios, sabado(hora)))

  it('verde si se puede usar ya; naranja en la última hora', () => {
    expect(tono(b(1), [], '10:00')).toBe('disponible')
    expect(tono(tarde, [], '18:59')).toBe('disponible')
    expect(tono(tarde, [], '19:00')).toBe('horas')
    // Todo el día: lo que se acaba es el horario del local, no el beneficio.
    expect(tono(b(1), [oficina], '17:30')).toBe('disponible')
  })
  it('naranja si empieza más tarde, azul si vuelve otro día, gris si no vuelve', () => {
    expect(tono(tarde, [], '10:00')).toBe('horas')
    expect(tono(tarde, [], '21:00')).toBe('vuelve')
    expect(tono(b(1, { fin: SABADO }), [oficina], '20:00')).toBe('terminado')
  })
  it('otro día: todo el día o solo unas horas', () => {
    expect(tonoDeOtroDia(horasDelDia(b(1), SABADO))).toBe('disponible')
    expect(tonoDeOtroDia(horasDelDia(tarde, SABADO))).toBe('horas')
  })
})

describe('tramosDeUso', () => {
  it('cruza la franja con el almuerzo', () => {
    const f = b(1, { franjas: [franja(TODOS, '11:00', '15:00')] })
    expect(tramosDeUso(f, [oficina], SABADO)).toEqual([
      { desde: 660, hasta: 720 },
      { desde: 840, hasta: 900 },
    ])
  })
})

describe('vuelta', () => {
  const s = armarSemana(
    [b(1, { dias: [7], franjas: [franja([7], '08:00', '09:00')] }), b(2, { dias: [3] }), b(3, { dias: [3] })],
    [],
    SABADO,
  )
  it('mañana, con su hora', () => {
    expect(vuelta(s, 0)).toEqual({ indice: 1, nombre: 'domingo', texto: 'Vuelve mañana a las 8:00 a. m.' })
  })
  it('otro día, por su nombre y en plural si son varios', () => {
    expect(vuelta(s, 2)).toEqual({ indice: 4, nombre: 'miércoles', texto: 'Vuelven el miércoles' })
    // Da la vuelta a la semana.
    expect(vuelta(s, 5)?.indice).toBe(1)
  })
  it('sin ninguno, nada', () => {
    expect(vuelta(armarSemana([], [], SABADO), 0)).toBeNull()
  })
})

describe('avisoTerminados', () => {
  const diario = (id: number, desde = '17:00', hasta = '20:00') =>
    b(id, { franjas: [franja(TODOS, desde, hasta)] })
  const aviso = (lista: BeneficioConDias[], hora: string, horarios: HorarioSucursal[] = []) =>
    avisoTerminados(lista, lista.map((x) => estadoHoy(x, horarios, sabado(hora))), SABADO)

  it('todos terminaron', () => {
    expect(aviso([diario(1), diario(2)], '23:00')).toEqual({
      titulo: 'Vuelven mañana a las 5:00 p. m.',
      detalle: 'Por hoy ya terminaron. Son todos los días, de 5:00 a 8:00 p. m.',
    })
    expect(aviso([diario(1)], '23:00')?.detalle).toBe('Por hoy ya terminó. Es todos los días, de 5:00 a 8:00 p. m.')
  })
  it('con horas distintas no las mezcla, y sale la primera', () => {
    expect(aviso([diario(1), diario(2, '08:00', '09:00')], '23:00')).toEqual({
      titulo: 'Vuelven mañana a las 8:00 a. m.',
      detalle: 'Por hoy ya terminaron.',
    })
  })
  it('si lo que pasó es que cerraron, lo dice', () => {
    expect(aviso([b(1)], '20:00', [oficina])).toEqual({
      titulo: 'Vuelve mañana a las 9:00 a. m.',
      detalle: 'Por hoy el local ya cerró.',
    })
  })
  it('si alguno se puede usar, no hay aviso', () => {
    expect(aviso([diario(1), b(2)], '23:00')).toBeNull()
  })
})

describe('textos', () => {
  it('el día y cuántos hay', () => {
    expect([0, 1, 2].map((i) => tituloDia('lunes', i))).toEqual(['Hoy, lunes', 'Mañana, lunes', 'Lunes'])
    expect([0, 1, 3].map(contarBeneficios)).toEqual(['sin beneficios', '1 beneficio', '3 beneficios'])
  })
  it('las horas de un día', () => {
    const dos = b(1, { franjas: [franja([1], '18:00', '19:00'), franja([1], '08:00', '09:30'), franja([2], '00:00', '23:59')] })
    expect(horasDelDia(dos, '2026-12-14')).toBe('8:00 – 9:30 a. m. y 6:00 – 7:00 p. m.')
    expect(horasDelDia(dos, '2026-12-15')).toBe('Todo el día')
    expect(horasDelDia(b(1), SABADO)).toBe('Todo el día')
  })
  it('cuándo, una línea por grupo de días', () => {
    expect(
      lineasCuando([
        { dias: 'Martes y miércoles', horas: ['8:00 a. m. – 9:30 a. m.', '6:00 p. m. – 7:00 p. m.'] },
        { dias: 'Sábado y domingo', horas: ['Todo el día'] },
      ]),
    ).toEqual([
      'Martes y miércoles, de 8:00 a. m. a 9:30 a. m. y de 6:00 p. m. a 7:00 p. m.',
      'Sábado y domingo',
    ])
  })
  it('parte la cifra del resto', () => {
    expect(partirValor('20% de descuento')).toEqual({ cifra: '20%', resto: 'de descuento' })
    expect(partirValor('$22.900 precio de socio')).toEqual({ cifra: '$22.900', resto: 'precio de socio' })
    expect(partirValor('2x1')).toEqual({ cifra: '2x1', resto: '' })
  })
  it('las condiciones, una por línea y sin viñetas', () => {
    expect(listaCondiciones('• No acumulable.\n\n- Con cita previa.')).toEqual(['No acumulable.', 'Con cita previa.'])
    expect(listaCondiciones(null)).toEqual([])
  })
})
