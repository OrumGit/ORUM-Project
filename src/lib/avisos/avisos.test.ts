import { describe, expect, it } from 'vitest'
import {
  azarConSemilla,
  CANTIDADES,
  guardarCantidad,
  instanteBogota,
  leerCantidad,
  REPARTO,
  repartoDelDia,
  sortearHoras,
  tramoDe,
  TRAMOS,
} from './tramos'
import { casaConTipo, colorDePlantilla, esPlan, grupoDeComercio } from './grupos'
import {
  disponibleCerca,
  elegirBeneficio,
  gruposDePrioridad,
  valePocosDias,
  yaSeRepite,
  type Candidato,
  type PeticionAviso,
} from './elegir'
import { armarMensaje, mensajeSigueValiendo, recortar, textoCuando, LARGO_CUERPO, LARGO_TITULO } from './mensajes'
import { MENSAJES_PROPIOS, PROMOCIONES_SIN_AVISO } from './mensajes-propios'
import { cantidadEfectiva, rachaSinTocar, sinTocarParaBajar, sinTocarParaPausa } from './freno'
import {
  admiteSocio,
  contarVisita,
  debePreguntar,
  leerConfigAvisos,
  leerVisitas,
  type EstadoPregunta,
} from './pregunta'

/** 9 de diciembre de 2026 es MIÉRCOLES. Hora de Colombia → instante. */
const a = (hhmm: string, fecha = '2026-12-09') => {
  const [h, m] = hhmm.split(':').map(Number)
  return instanteBogota(fecha, h * 60 + m)
}

const base: Candidato = {
  promocionId: 1,
  comercioId: 10,
  comercioNombre: 'Artesana 43',
  categorias: [{ categoria: 'Gastronomía', subcategoria: 'Pizzerías' }],
  tipoBeneficio: 'porcentaje',
  valor: 20,
  tituloBeneficio: '20% de descuento en toda la carta',
  dias: null,
  franjas: null,
  desde: null,
  hasta: null,
  sedes: [],
  frecuenciaBaja: false,
}
const cand = (c: Partial<Candidato>): Candidato => ({ ...base, ...c })

/* ------------------------------------------------------------------ tramos */

describe('repartoDelDia', () => {
  it('5: 1 en la mañana, 2 en la tarde (comida y servicio) y 2 de comida en la noche', () => {
    const r = repartoDelDia(5, () => 0.1)
    expect(r.map((h) => h.tramo)).toEqual(['manana', 'tarde', 'tarde', 'noche', 'noche'])
    expect(r[0].tipo).toBe('cualquiera')
    expect(new Set([r[1].tipo, r[2].tipo])).toEqual(new Set(['comida', 'servicio']))
    expect(r.slice(3).every((h) => h.tipo === 'comida')).toBe(true)
  })

  it('la tarde baraja el orden de comida y servicio', () => {
    expect(repartoDelDia(5, () => 0.1)[1].tipo).toBe('comida')
    expect(repartoDelDia(5, () => 0.9)[1].tipo).toBe('servicio')
  })

  it('cada opción reparte exactamente lo que promete, y la noche es solo comida', () => {
    for (const c of CANTIDADES) {
      const r = repartoDelDia(c, Math.random)
      expect(r).toHaveLength(c)
      expect(r.filter((h) => h.tramo === 'noche').every((h) => h.tipo === 'comida')).toBe(true)
    }
    expect(repartoDelDia(10, () => 0.1).map((h) => h.tramo[0]).join('')).toBe('mmmttttnnn')
    expect(repartoDelDia(3, () => 0.1).map((h) => h.tipo)).toEqual(['comida', 'servicio', 'comida'])
  })

  it('cómo se guarda: los valores de antes siguen valiendo', () => {
    for (const c of CANTIDADES) expect(leerCantidad(guardarCantidad(c))).toBe(c)
    expect(leerCantidad('normal')).toBe(2)
    expect(leerCantidad('diez')).toBe(10)
    expect(leerCantidad('pocos')).toBe(3)
    expect(leerCantidad(2)).toBe(2)
    expect(leerCantidad(8)).toBe(8)
    for (const malo of ['x', 7, null, undefined]) expect(leerCantidad(malo)).toBeNull()
  })
})

describe('sortearHoras', () => {
  it('en mil días al azar: cada aviso en su tramo, entre 8:00 a. m. y 9:00 p. m., y con su separación', () => {
    for (const cantidad of CANTIDADES) {
      for (let semilla = 1; semilla <= 1000; semilla++) {
        const azar = azarConSemilla(semilla)
        const { separacion } = REPARTO[cantidad]
        const horas = sortearHoras(repartoDelDia(cantidad, azar), azar, separacion)
        expect(horas).toHaveLength(cantidad)
        horas.forEach((h, i) => {
          expect(h.minuto).toBeGreaterThanOrEqual(TRAMOS[h.tramo].desde)
          expect(h.minuto).toBeLessThan(TRAMOS[h.tramo].hasta)
          expect(h.minuto).toBeLessThan(21 * 60)
          if (i > 0) expect(h.minuto - horas[i - 1].minuto).toBeGreaterThanOrEqual(separacion)
        })
      }
    }
    // Miles de comprobaciones: con la máquina ocupada pasa de los 5 s de serie.
  }, 30_000)

  it('cambian de un día a otro', () => {
    const uno = sortearHoras(repartoDelDia(5, azarConSemilla(7)), azarConSemilla(7), 90)
    const otro = sortearHoras(repartoDelDia(5, azarConSemilla(8)), azarConSemilla(8), 90)
    expect(uno.map((h) => h.minuto)).not.toEqual(otro.map((h) => h.minuto))
  })

  it('aguanta el peor caso: todo lo más tarde posible', () => {
    for (const cantidad of CANTIDADES) {
      const horas = sortearHoras(repartoDelDia(cantidad, () => 0.99), () => 0.999999, REPARTO[cantidad].separacion)
      expect(horas).toHaveLength(cantidad)
      expect(horas[cantidad - 1].minuto).toBeLessThanOrEqual(21 * 60 - 1)
    }
  })

  it('quien los activa a mediodía empieza en la tarde; lo que ya pasó no se sortea', () => {
    const horas = sortearHoras(repartoDelDia(5, () => 0.5), () => 0.5, 90, 13 * 60)
    expect(horas.map((h) => h.tramo)).toEqual(['tarde', 'tarde', 'noche', 'noche'])
    expect(horas[0].minuto).toBeGreaterThanOrEqual(13 * 60)
  })

  it('pasadas las 9:00 p. m. no queda ninguno', () => {
    expect(sortearHoras(repartoDelDia(5, () => 0.5), () => 0.5, 90, 21 * 60)).toEqual([])
  })

  it('guarda el puesto de cada aviso en el día', () => {
    const horas = sortearHoras(repartoDelDia(5, () => 0.5), () => 0.5, 90, 13 * 60)
    expect(horas.map((h) => h.orden)).toEqual([1, 2, 3, 4])
  })
})

describe('instanteBogota y tramoDe', () => {
  it('las 3:00 p. m. de Colombia son las 20:00 UTC', () => {
    expect(instanteBogota('2026-12-09', 15 * 60).toISOString()).toBe('2026-12-09T20:00:00.000Z')
  })

  it('los tramos', () => {
    expect(tramoDe(7 * 60 + 59)).toBeNull()
    expect(tramoDe(8 * 60)).toBe('manana')
    expect(tramoDe(12 * 60)).toBe('tarde')
    expect(tramoDe(20 * 60 + 59)).toBe('noche')
    expect(tramoDe(21 * 60)).toBeNull()
  })
})

/* ------------------------------------------------------------------ grupos */

describe('grupos', () => {
  it('Gastronomía y Containers son comida; lo demás, servicio', () => {
    expect(grupoDeComercio([{ categoria: 'Gastronomía', subcategoria: null }])).toBe('comida')
    expect(grupoDeComercio([{ categoria: 'Containers', subcategoria: null }])).toBe('comida')
    expect(grupoDeComercio([{ categoria: 'Belleza', subcategoria: null }])).toBe('servicio')
    expect(grupoDeComercio([{ categoria: 'Alimentos y Despensa', subcategoria: null }])).toBe('servicio')
    expect(grupoDeComercio([])).toBe('servicio')
  })

  it('un comercio con comida entre sus categorías es comida', () => {
    expect(
      grupoDeComercio([
        { categoria: 'Otros', subcategoria: null },
        { categoria: 'GASTRONOMIA', subcategoria: null },
      ]),
    ).toBe('comida')
  })

  it('casaConTipo', () => {
    expect(casaConTipo('comida', 'cualquiera')).toBe(true)
    expect(casaConTipo('servicio', 'comida')).toBe(false)
  })

  it('planes y color de la plantilla', () => {
    expect(esPlan([{ categoria: 'Viajes y Escapadas', subcategoria: null }])).toBe(true)
    expect(esPlan([{ categoria: 'Niños y Diversión', subcategoria: null }])).toBe(true)
    expect(esPlan([{ categoria: 'Belleza', subcategoria: null }])).toBe(false)
    expect(colorDePlantilla([{ categoria: 'Gastronomía', subcategoria: 'Bares y gastrobares' }])).toBe('bar')
    expect(colorDePlantilla([{ categoria: 'Gastronomía', subcategoria: 'Heladerías' }])).toBe('cafe')
    expect(colorDePlantilla([{ categoria: 'Salud y Bienestar', subcategoria: null }])).toBe('salud')
    expect(colorDePlantilla([])).toBeNull()
  })
})

/* ------------------------------------------------------------------ elegir */

describe('disponibleCerca', () => {
  const tarde = cand({ franjas: [{ dias: [1, 2, 3, 4, 5, 6, 7], desde: '17:00', hasta: '20:00' }] })

  it('vale ahora, con media hora por delante', () => {
    expect(disponibleCerca(tarde, a('18:00'))).toBe(true)
  })

  it('no anuncia lo que se acaba en cinco minutos', () => {
    expect(disponibleCerca(tarde, a('19:55'))).toBe(false)
  })

  it('sí anuncia lo que empieza dentro de 45 o 90 minutos', () => {
    expect(disponibleCerca(tarde, a('16:10'))).toBe(true)
    expect(disponibleCerca(tarde, a('15:00'))).toBe(false)
  })

  it('mira también el horario de la sede (el almuerzo cuenta como cerrado)', () => {
    const sedes = [
      {
        ciudadId: 1,
        horario: [3].map((dia) => ({ dia, abre: '18:00', cierra: '22:00', almuerzoDesde: null, almuerzoHasta: null })),
      },
    ]
    expect(disponibleCerca(cand({ sedes }), a('12:00'))).toBe(false)
    expect(disponibleCerca(cand({ sedes }), a('17:30'))).toBe(true)
  })

  it('respeta los días del beneficio y sus fechas', () => {
    expect(disponibleCerca(cand({ dias: [1, 2] }), a('12:00'))).toBe(false)
    expect(disponibleCerca(cand({ dias: [3] }), a('12:00'))).toBe(true)
    expect(disponibleCerca(cand({ hasta: '2026-12-08' }), a('12:00'))).toBe(false)
  })
})

describe('reglas de no repetir', () => {
  it('el mismo comercio, ni hoy ni ayer', () => {
    expect(yaSeRepite(base, [{ comercioId: 10, promocionId: 99, fecha: '2026-12-09' }], '2026-12-09')).toBe(true)
    expect(yaSeRepite(base, [{ comercioId: 10, promocionId: 99, fecha: '2026-12-08' }], '2026-12-09')).toBe(true)
    expect(yaSeRepite(base, [{ comercioId: 10, promocionId: 99, fecha: '2026-12-07' }], '2026-12-09')).toBe(false)
  })

  it('el mismo beneficio, no antes de 7 días', () => {
    expect(yaSeRepite(base, [{ comercioId: 99, promocionId: 1, fecha: '2026-12-03' }], '2026-12-09')).toBe(true)
    expect(yaSeRepite(base, [{ comercioId: 99, promocionId: 1, fecha: '2026-12-02' }], '2026-12-09')).toBe(false)
  })

  it('uno de frecuencia baja, no antes de 30 días', () => {
    const salud = cand({ frecuenciaBaja: true })
    expect(yaSeRepite(salud, [{ comercioId: 99, promocionId: 1, fecha: '2026-11-15' }], '2026-12-09')).toBe(true)
    expect(yaSeRepite(salud, [{ comercioId: 99, promocionId: 1, fecha: '2026-11-09' }], '2026-12-09')).toBe(false)
  })
})

describe('valePocosDias', () => {
  it('hasta 3 días a la semana, o se acaba en 3 días', () => {
    expect(valePocosDias(cand({ dias: [2, 3] }), '2026-12-09')).toBe(true)
    expect(valePocosDias(cand({ dias: [1, 2, 3, 4] }), '2026-12-09')).toBe(false)
    expect(valePocosDias(cand({ franjas: [{ dias: [6, 7], desde: '08:00', hasta: '12:00' }] }), '2026-12-09')).toBe(true)
    expect(valePocosDias(cand({ hasta: '2026-12-11' }), '2026-12-09')).toBe(true)
    expect(valePocosDias(base, '2026-12-09')).toBe(false)
  })
})

describe('elegirBeneficio', () => {
  const comida = cand({ promocionId: 1, comercioId: 1 })
  const belleza = cand({
    promocionId: 2,
    comercioId: 2,
    comercioNombre: 'Tony Nails',
    categorias: [{ categoria: 'Belleza', subcategoria: null }],
  })
  const pet: PeticionAviso = {
    candidatos: [comida, belleza],
    tipo: 'comida',
    tramo: 'noche',
    instante: a('19:00'),
    favoritos: new Set(),
    previos: [],
    azar: () => 0,
  }

  it('la noche es solo comida', () => {
    expect(elegirBeneficio(pet)?.promocionId).toBe(1)
  })

  it('el servicio de la tarde', () => {
    expect(elegirBeneficio({ ...pet, tipo: 'servicio', tramo: 'tarde', instante: a('15:00') })?.promocionId).toBe(2)
  })

  it('sin candidato, null: ese aviso no sale', () => {
    expect(elegirBeneficio({ ...pet, previos: [{ comercioId: 1, promocionId: 1, fecha: '2026-12-09' }] })).toBeNull()
  })

  it('primero los favoritos del socio', () => {
    const otra = cand({ promocionId: 3, comercioId: 3, dias: [3] }) // vale pocos días
    expect(elegirBeneficio({ ...pet, candidatos: [otra, comida], favoritos: new Set([1]) })?.promocionId).toBe(1)
  })

  it('luego lo que vale pocos días', () => {
    const otra = cand({ promocionId: 3, comercioId: 3, dias: [3] })
    expect(elegirBeneficio({ ...pet, candidatos: [comida, otra] })?.promocionId).toBe(3)
  })

  it('el viernes en la tarde, los planes de fin de semana antes que el resto', () => {
    const viaje = cand({
      promocionId: 4,
      comercioId: 4,
      categorias: [{ categoria: 'Viajes y Escapadas', subcategoria: null }],
    })
    const grupos = gruposDePrioridad({
      ...pet,
      candidatos: [belleza, viaje],
      tipo: 'servicio',
      tramo: 'tarde',
      instante: a('15:00', '2026-12-11'),
    })
    expect(grupos[0].map((c) => c.promocionId)).toEqual([4])
  })
})

/* ---------------------------------------------------------------- mensajes */

describe('mensajes', () => {
  it('textoCuando', () => {
    const franja = cand({ franjas: [{ dias: [3], desde: '17:00', hasta: '20:00' }] })
    expect(textoCuando(franja, a('18:00'))).toBe('hoy hasta las 8:00 p. m.')
    expect(textoCuando(franja, a('16:00'))).toBe('hoy desde las 5:00 p. m.')
    expect(textoCuando(base, a('16:00'))).toBe('hoy')
    const todoElDia = cand({ franjas: [{ dias: [3], desde: '00:00', hasta: '23:59' }] })
    expect(textoCuando(todoElDia, a('16:00'))).toBe('hoy')
  })

  it('usa el mensaje propio si el beneficio sigue igual', () => {
    const id = 21 // La Casa de Alana · 2x1 en entradas
    const propio = MENSAJES_PROPIOS[id]
    const c = cand({ promocionId: id, tipoBeneficio: propio.segun.tipo, valor: propio.segun.valor, dias: propio.segun.dias, franjas: propio.segun.franjas })
    const m = armarMensaje(c, a('15:00'), 0)
    expect(m.propio).toBe(true)
    expect(m.titulo).toBe(propio.titulo)
  })

  it('si el administrador cambió el beneficio, usa una plantilla con los datos de hoy', () => {
    const id = 21
    const propio = MENSAJES_PROPIOS[id]
    const cambiado = cand({ promocionId: id, comercioNombre: 'La Casa de Alana', tipoBeneficio: 'porcentaje', valor: 15, tituloBeneficio: '15% en entradas' })
    expect(mensajeSigueValiendo(propio, cambiado)).toBe(false)
    const m = armarMensaje(cambiado, a('15:00'), 0)
    expect(m.propio).toBe(false)
    expect(m.titulo).toBe('💥 15% menos en La Casa de Alana')
    expect(m.cuerpo).toContain('15% en entradas')
  })

  it('los días en otro orden no cuentan como cambio', () => {
    const m = { titulo: 't', cuerpo: 'c', segun: { tipo: 'porcentaje', valor: 20, dias: [4, 1, 2, 3], franjas: null } }
    expect(mensajeSigueValiendo(m, cand({ dias: [1, 2, 3, 4] }))).toBe(true)
  })

  it('las plantillas se alternan', () => {
    const t0 = armarMensaje(cand({ promocionId: 999 }), a('15:00'), 0).titulo
    const t1 = armarMensaje(cand({ promocionId: 999 }), a('15:00'), 1).titulo
    expect(t0).not.toBe(t1)
  })

  it('una plantilla rellena todo y no deja llaves', () => {
    for (const tipoBeneficio of ['porcentaje', 'dos_por_uno', 'regalo', 'monto_fijo', 'raro']) {
      for (let v = 0; v < 3; v++) {
        const m = armarMensaje(cand({ promocionId: 999, tipoBeneficio }), a('15:00'), v)
        expect(m.titulo + m.cuerpo).not.toMatch(/[{}]/)
        expect(m.titulo.length).toBeLessThanOrEqual(LARGO_TITULO)
        expect(m.cuerpo.length).toBeLessThanOrEqual(LARGO_CUERPO)
      }
    }
  })

  it('con el precio final elegido, la plantilla lo dice (una sola vez)', () => {
    const combo = { promocionId: 999, tipoBeneficio: 'monto_fijo', valor: 9100, precioSocio: 22900 }
    const m = armarMensaje(cand({ ...combo, tituloBeneficio: 'Combo 3 mini burgers' }), a('15:00'), 0)
    expect(m.cuerpo).toContain('Combo 3 mini burgers a $22.900')
    const ya = armarMensaje(cand({ ...combo, tituloBeneficio: 'Combo x $22.900' }), a('15:00'), 0)
    expect(ya.cuerpo.match(/22\.900/g)).toHaveLength(1)
  })

  it('un mensaje propio que dice otro precio final ya no vale', () => {
    const propio = MENSAJES_PROPIOS[124]
    const combo = (precioSocio: number) =>
      cand({ promocionId: 124, tipoBeneficio: 'monto_fijo', valor: 9100, dias: [6, 7], franjas: null, precioSocio })
    expect(mensajeSigueValiendo(propio, combo(22900))).toBe(true)
    expect(mensajeSigueValiendo(propio, combo(24900))).toBe(false)
  })

  it('recortar', () => {
    expect(recortar('hola', 10)).toBe('hola')
    const r = recortar('uno dos tres cuatro cinco seis siete', 20)
    expect(r.length).toBeLessThanOrEqual(20)
    expect(r.endsWith('…')).toBe(true)
  })

  it('el catálogo: textos cortos, sin marcas de formato y sin los beneficios que no se anuncian', () => {
    for (const [id, m] of Object.entries(MENSAJES_PROPIOS)) {
      expect(m.titulo.length, id).toBeLessThanOrEqual(LARGO_TITULO)
      expect(m.cuerpo.length, id).toBeLessThanOrEqual(LARGO_CUERPO)
      expect(m.titulo + m.cuerpo, id).not.toMatch(/\*\*|\{|\}/)
      expect(PROMOCIONES_SIN_AVISO.has(Number(id)), id).toBe(false)
    }
  })
})

/* ------------------------------------------------------------------- freno */

describe('freno automático', () => {
  const enviados = (n: number, tocadoEn: number | null = null) =>
    Array.from({ length: n }, (_, i) => ({
      enviadoAt: new Date(Date.UTC(2026, 11, 1) + i * 3_600_000).toISOString(),
      tocado: i === tocadoEn,
    }))

  it('cuenta los seguidos sin tocar desde el más reciente', () => {
    expect(rachaSinTocar(enviados(12))).toBe(12)
    expect(rachaSinTocar(enviados(12, 9))).toBe(2)
    expect(rachaSinTocar([])).toBe(0)
  })

  it('solo cuenta los enviados después de reanudar', () => {
    const lista = enviados(12)
    expect(rachaSinTocar(lista, lista[8].enviadoAt)).toBe(4)
  })

  it('dos días sin tocar → 2 al día; una semana más → pausa; tocar uno lo deshace', () => {
    expect([sinTocarParaBajar(10), sinTocarParaPausa(10)]).toEqual([20, 34])
    expect([sinTocarParaBajar(2), sinTocarParaPausa(2)]).toEqual([4, 18])
    for (const c of CANTIDADES) {
      expect(cantidadEfectiva(c, sinTocarParaBajar(c) - 1)).toBe(c)
      expect(cantidadEfectiva(c, sinTocarParaBajar(c))).toBe(2)
      expect(cantidadEfectiva(c, sinTocarParaPausa(c))).toBe('pausa')
    }
    expect(cantidadEfectiva(10, rachaSinTocar(enviados(60, 59)))).toBe(10)
  })
})

/* ---------------------------------------------------------------- pregunta */

describe('debePreguntar', () => {
  const ok: EstadoPregunta = {
    soportado: true,
    permiso: 'default',
    suscritoAqui: false,
    visitas: 2,
    rechazos: 0,
    ultimoRechazo: null,
    apagadosAMano: false,
    ahora: Date.UTC(2026, 11, 9),
  }

  it('desde la segunda visita', () => {
    expect(debePreguntar(ok)).toBe(true)
    expect(debePreguntar({ ...ok, visitas: 1 })).toBe(false)
  })

  it('nunca donde no se puede, con el permiso rechazado, ya suscrito o apagados a mano', () => {
    expect(debePreguntar({ ...ok, soportado: false })).toBe(false)
    expect(debePreguntar({ ...ok, permiso: 'denied' })).toBe(false)
    expect(debePreguntar({ ...ok, suscritoAqui: true })).toBe(false)
    expect(debePreguntar({ ...ok, apagadosAMano: true })).toBe(false)
  })

  it('«Ahora no»: 30 días de espera; dos veces, nunca más', () => {
    const hace = (dias: number) => new Date(ok.ahora - dias * 86_400_000).toISOString()
    expect(debePreguntar({ ...ok, rechazos: 1, ultimoRechazo: hace(29) })).toBe(false)
    expect(debePreguntar({ ...ok, rechazos: 1, ultimoRechazo: hace(30) })).toBe(true)
    expect(debePreguntar({ ...ok, rechazos: 2, ultimoRechazo: hace(400) })).toBe(false)
  })
})

describe('visitas', () => {
  it('una por día', () => {
    const v1 = contarVisita(null, '2026-12-09')
    expect(v1).toEqual({ dia: '2026-12-09', cuenta: 1 })
    expect(contarVisita(v1, '2026-12-09')).toBe(v1)
    expect(contarVisita(v1, '2026-12-10')).toEqual({ dia: '2026-12-10', cuenta: 2 })
  })

  it('lee lo guardado sin romperse', () => {
    expect(leerVisitas(null)).toBeNull()
    expect(leerVisitas('no es json')).toBeNull()
    expect(leerVisitas('{"dia":"2026-12-09","cuenta":3}')).toEqual({ dia: '2026-12-09', cuenta: 3 })
  })
})

describe('configuración', () => {
  it('apagado si no se dice nada', () => {
    const c = leerConfigAvisos({})
    expect(c.modo).toBe('apagado')
    expect(admiteSocio(c, '0001')).toBe(false)
  })

  it('piloto: solo los números de la lista, con o sin ceros', () => {
    const c = leerConfigAvisos({ AVISOS_MODO: 'Piloto', AVISOS_PILOTO: '0012, 45;  0300' })
    expect(admiteSocio(c, '12')).toBe(true)
    expect(admiteSocio(c, '00045')).toBe(true)
    expect(admiteSocio(c, '0013')).toBe(false)
  })

  it('todos, y en seco', () => {
    const c = leerConfigAvisos({ AVISOS_MODO: 'todos', AVISOS_EN_SECO: '1' })
    expect(admiteSocio(c, '9')).toBe(true)
    expect(c.enSeco).toBe(true)
  })
})

/* ------------------------------------------------- la importancia (13/12/2026) */

describe('con los beneficios ordenados por el administrador', () => {
  const peticion = (candidatos: Candidato[], previos: PeticionAviso['previos'] = []): PeticionAviso => ({
    candidatos,
    tipo: 'comida',
    tramo: 'noche',
    instante: a('19:00'),
    favoritos: new Set(),
    previos,
    azar: () => 0,
  })
  const ids = (p: PeticionAviso) => gruposDePrioridad(p).flat().map((c) => c.promocionId)
  const segundo = cand({ promocionId: 1, importancia: 2 })
  const principal = cand({ promocionId: 2, importancia: 1 })

  it('solo entra el principal de cada comercio', () => {
    expect(ids(peticion([segundo, principal, cand({ promocionId: 3, comercioId: 11 })]))).toEqual([2, 3])
  })

  it('el secundario entra si el principal hoy no vale o ya se mandó', () => {
    expect(ids(peticion([segundo, { ...principal, dias: [6] }]))).toEqual([1])
    expect(ids(peticion([segundo, principal], [{ comercioId: 10, promocionId: 2, fecha: '2026-12-05' }]))).toEqual([1])
  })

  it('sin ordenar, entran todos como antes', () => {
    expect(ids(peticion([cand({ promocionId: 1 }), cand({ promocionId: 2 })]))).toEqual([1, 2])
  })
})
