import { describe, it, expect } from 'vitest'
import {
  alternarBeneficio,
  alternarCategoria,
  beneficioDeTarjeta,
  etiquetaBeneficios,
  usoDisponibleAhora,
  sedeAbiertaAhora,
  type SedeHorario,
  type UsoBeneficio,
  type UsoConTexto,
  filtrarFavoritos,
  compararNombres,
  filtrarDirectorio,
  hayFiltros,
  hrefDirectorio,
  leerFiltrosDirectorio,
  ordenarCategorias,
  quitarSubcategoriasDe,
  detalleComercio,
  etiquetaCategoria,
  type CategoriaDeComercio,
  type ComercioFiltrable,
  type FiltrosDirectorio,
} from './directorio'

const SIN_FILTROS: FiltrosDirectorio = {
  q: '',
  categoriaIds: [],
  subcategoriaIds: [],
  ciudadId: null,
  orden: 'az',
  soloFavoritos: false,
  beneficios: [],
  ahora: false,
}

function comercio(
  nombre: string,
  extra: Partial<ComercioFiltrable> = {},
): ComercioFiltrable {
  return {
    nombre,
    categorias: [],
    ciudadIds: [],
    ciudades: [],
    ...extra,
  }
}

function cat(
  categoriaId: number,
  categoriaNombre: string,
  subcategoriaId: number | null = null,
  subcategoriaNombre: string | null = null,
): CategoriaDeComercio {
  return { categoriaId, categoriaNombre, subcategoriaId, subcategoriaNombre }
}

describe('leerFiltrosDirectorio', () => {
  it('sin parámetros devuelve el directorio entero, de la A a la Z', () => {
    expect(leerFiltrosDirectorio({})).toEqual(SIN_FILTROS)
  })

  it('lee los cuatro filtros', () => {
    expect(
      leerFiltrosDirectorio({ q: '  café ', categoria_id: '3', ciudad_id: '7', orden: 'za' }),
    ).toEqual({
      q: 'café',
      categoriaIds: [3],
      subcategoriaIds: [],
      ciudadId: 7,
      orden: 'za',
      soloFavoritos: false,
      beneficios: [],
      ahora: false,
    })
  })

  it('lee varias categorías: con comas, repetidas, sin duplicados y ordenadas', () => {
    expect(leerFiltrosDirectorio({ categoria_id: '7,3,7' }).categoriaIds).toEqual([3, 7])
    expect(leerFiltrosDirectorio({ categoria_id: ['9', '2,x'] }).categoriaIds).toEqual([2, 9])
  })

  it('descarta ids que no son enteros positivos', () => {
    const f = leerFiltrosDirectorio({ categoria_id: 'abc', ciudad_id: '-2' })
    expect(f.categoriaIds).toEqual([])
    expect(f.ciudadId).toBeNull()
    expect(leerFiltrosDirectorio({ categoria_id: '1.5' }).categoriaIds).toEqual([])
  })

  it('un orden desconocido cae al de por defecto', () => {
    expect(leerFiltrosDirectorio({ orden: 'precio' }).orden).toBe('az')
  })

  it('con parámetros repetidos se queda con el primero', () => {
    expect(leerFiltrosDirectorio({ q: ['uno', 'dos'] }).q).toBe('uno')
  })

  it('recorta una búsqueda desmesurada', () => {
    expect(leerFiltrosDirectorio({ q: 'x'.repeat(500) }).q).toHaveLength(80)
  })
})

describe('hrefDirectorio', () => {
  it('sin filtros es la ruta a secas', () => {
    expect(hrefDirectorio(SIN_FILTROS)).toBe('/explorar')
  })

  it('cambia un filtro y conserva los demás', () => {
    const actuales = { ...SIN_FILTROS, q: 'pan', ciudadId: 2 }
    expect(hrefDirectorio(actuales, { categoriaIds: [5] })).toBe(
      '/explorar?q=pan&categoria_id=5&ciudad_id=2',
    )
  })

  it('varias categorías van en una lista legible con comas', () => {
    expect(hrefDirectorio(SIN_FILTROS, { categoriaIds: [3, 7] })).toBe(
      '/explorar?categoria_id=3,7',
    )
  })

  it('quitar un filtro lo saca de la URL', () => {
    const actuales = { ...SIN_FILTROS, categoriaIds: [5] }
    expect(hrefDirectorio(actuales, { categoriaIds: [] })).toBe('/explorar')
  })

  it('la misma URL sobre otra base (el directorio del socio en /miembros)', () => {
    expect(hrefDirectorio(SIN_FILTROS, {}, '/miembros')).toBe('/miembros')
    expect(hrefDirectorio({ ...SIN_FILTROS, q: 'pan' }, { ciudadId: 2 }, '/miembros')).toBe(
      '/miembros?q=pan&ciudad_id=2',
    )
  })

  it('el orden por defecto no ensucia la URL', () => {
    expect(hrefDirectorio({ ...SIN_FILTROS, orden: 'za' }, { orden: 'az' })).toBe('/explorar')
    expect(hrefDirectorio(SIN_FILTROS, { orden: 'za' })).toBe('/explorar?orden=za')
  })
})

describe('compararNombres', () => {
  it('ordena los números por su valor, no por su primer dígito', () => {
    const nombres = ['Café 10', 'Café 2', 'Café 1']
    expect([...nombres].sort(compararNombres)).toEqual(['Café 1', 'Café 2', 'Café 10'])
  })

  it('no distingue mayúsculas ni tildes', () => {
    expect(compararNombres('arepa', 'Árbol')).toBeGreaterThan(0)
    expect(compararNombres('café', 'CAFE')).toBe(0)
  })
})

describe('filtrarDirectorio', () => {
  const lista = [
    comercio('Zapatería Luna', { categorias: [cat(2, 'Ropa', null, 'Calzado de mujer')], ciudadIds: [1], ciudades: ['Bogotá'] }),
    comercio('Café 10', { categorias: [cat(1, 'Café')], ciudadIds: [2], ciudades: ['Medellín'] }),
    comercio('Café 2', { categorias: [cat(1, 'Café')], ciudadIds: [1, 2], ciudades: ['Bogotá', 'Medellín'] }),
    comercio('Ámbar Spa', { categorias: [cat(3, 'Spa')], ciudadIds: [1], ciudades: ['Bogotá'] }),
  ]

  const nombres = (xs: ComercioFiltrable[]) => xs.map((x) => x.nombre)

  it('sin filtros ordena de la A a la Z, con números naturales y sin tildes', () => {
    expect(nombres(filtrarDirectorio(lista, SIN_FILTROS))).toEqual([
      'Ámbar Spa',
      'Café 2',
      'Café 10',
      'Zapatería Luna',
    ])
  })

  it('de la Z a la A invierte el orden', () => {
    expect(nombres(filtrarDirectorio(lista, { ...SIN_FILTROS, orden: 'za' }))).toEqual([
      'Zapatería Luna',
      'Café 10',
      'Café 2',
      'Ámbar Spa',
    ])
  })

  it('filtra por categoría y por ciudad a la vez', () => {
    const f = { ...SIN_FILTROS, categoriaIds: [1], ciudadId: 1 }
    expect(nombres(filtrarDirectorio(lista, f))).toEqual(['Café 2'])
  })

  it('con varias categorías enseña los comercios de cualquiera de ellas', () => {
    const f = { ...SIN_FILTROS, categoriaIds: [2, 3] }
    expect(nombres(filtrarDirectorio(lista, f))).toEqual(['Ámbar Spa', 'Zapatería Luna'])
  })

  it('la búsqueda casa con el nombre, sin tildes ni mayúsculas', () => {
    expect(nombres(filtrarDirectorio(lista, { ...SIN_FILTROS, q: 'ZAPATERIA' }))).toEqual([
      'Zapatería Luna',
    ])
  })

  it('la búsqueda casa con la categoría y con la ciudad', () => {
    expect(nombres(filtrarDirectorio(lista, { ...SIN_FILTROS, q: 'spa' }))).toEqual(['Ámbar Spa'])
    expect(nombres(filtrarDirectorio(lista, { ...SIN_FILTROS, q: 'medellin' }))).toEqual([
      'Café 2',
      'Café 10',
    ])
  })

  it('la búsqueda casa con la subcategoría, sin tildes', () => {
    expect(nombres(filtrarDirectorio(lista, { ...SIN_FILTROS, q: 'CALZADO' }))).toEqual([
      'Zapatería Luna',
    ])
    // Un comercio sin subcategoría sigue buscándose por lo demás.
    expect(nombres(filtrarDirectorio(lista, { ...SIN_FILTROS, q: 'cafe 2' }))).toEqual(['Café 2'])
  })

  it('cada palabra se busca por separado, y tienen que estar todas', () => {
    const buscar = (q: string) => nombres(filtrarDirectorio(lista, { ...SIN_FILTROS, q }))
    expect(buscar('cafe bogota')).toEqual(['Café 2'])
    expect(buscar('bogotá  CAFÉ')).toEqual(['Café 2'])
    // A medio escribir también: es lo que pasa en cada tecla.
    expect(buscar('zapa bog')).toEqual(['Zapatería Luna'])
    expect(buscar('spa medellin')).toEqual([])
  })

  it('las palabras de enlace no cuentan, salvo que sean lo único escrito', () => {
    const buscar = (q: string) => nombres(filtrarDirectorio(lista, { ...SIN_FILTROS, q }))
    expect(buscar('café en Medellín')).toEqual(['Café 2', 'Café 10'])
    expect(buscar('una')).toEqual(['Zapatería Luna'])
  })

  it('no muta la lista de entrada', () => {
    const copia = [...lista]
    filtrarDirectorio(lista, { ...SIN_FILTROS, orden: 'za' })
    expect(lista).toEqual(copia)
  })
})

describe('ordenarCategorias', () => {
  it('ordena alfabéticamente y deja «Otros» al final', () => {
    const cats = ['Spa', 'Otros', 'Café', 'Alimentos saludables'].map((nombre, id) => ({ id, nombre }))
    expect(ordenarCategorias(cats).map((c) => c.nombre)).toEqual([
      'Alimentos saludables',
      'Café',
      'Spa',
      'Otros',
    ])
  })
})

describe('hayFiltros', () => {
  it('el orden no cuenta como filtro', () => {
    expect(hayFiltros({ ...SIN_FILTROS, orden: 'za' })).toBe(false)
    expect(hayFiltros({ ...SIN_FILTROS, q: 'x' })).toBe(true)
    expect(hayFiltros({ ...SIN_FILTROS, ciudadId: 1 })).toBe(true)
  })
})

describe('alternarCategoria', () => {
  it('enciende la que falta y la deja ordenada', () => {
    expect(alternarCategoria([7], 3)).toEqual([3, 7])
  })

  it('apaga la que ya estaba', () => {
    expect(alternarCategoria([3, 7], 7)).toEqual([3])
  })

  it('no toca la lista de entrada', () => {
    const ids = [3]
    alternarCategoria(ids, 5)
    expect(ids).toEqual([3])
  })
})

describe('favoritos', () => {
  it('lee ?favoritos=1 y lo escribe de vuelta', () => {
    expect(leerFiltrosDirectorio({ favoritos: '1' }).soloFavoritos).toBe(true)
    expect(leerFiltrosDirectorio({ favoritos: 'si' }).soloFavoritos).toBe(false)
    expect(hrefDirectorio(SIN_FILTROS, { soloFavoritos: true }, '/miembros')).toBe(
      '/miembros?favoritos=1',
    )
  })

  it('cuenta como filtro para el estado vacío', () => {
    expect(hayFiltros({ ...SIN_FILTROS, soloFavoritos: true })).toBe(true)
  })

  it('deja solo los favoritos, en el orden de la lista', () => {
    const lista = [{ id: 3 }, { id: 1 }, { id: 2 }]
    expect(filtrarFavoritos(lista, [2, 3, 9])).toEqual([{ id: 3 }, { id: 2 }])
    expect(filtrarFavoritos(lista, [])).toEqual([])
  })
})

describe('subcategorías', () => {
  // Gastronomía (1): Pizzerías (3) y Alitas (4). Belleza (3): Uñas (15).
  const categoriaDe = new Map([
    [3, 1],
    [4, 1],
    [15, 3],
  ])
  const lista = [
    comercio('Pizza Roma', { categorias: [cat(1, 'c1', 3)] }),
    comercio('Alitas Ya', { categorias: [cat(1, 'c1', 4)] }),
    comercio('Sin sub', { categorias: [cat(1, 'c1', null)] }),
    comercio('Uñas Bellas', { categorias: [cat(3, 'c3', 15)] }),
    comercio('Peluquería Ana', { categorias: [cat(3, 'c3', null)] }),
  ]
  const nombres = (f: Partial<FiltrosDirectorio>) =>
    filtrarDirectorio(lista, { ...SIN_FILTROS, ...f }, categoriaDe).map((c) => c.nombre)

  it('se leen de la URL y vuelven a ella con comas', () => {
    const f = leerFiltrosDirectorio({ categoria_id: '1', subcategoria_id: '4,3,x' })
    expect(f.subcategoriaIds).toEqual([3, 4])
    expect(hrefDirectorio(f)).toBe('/explorar?categoria_id=1&subcategoria_id=3,4')
  })

  it('afinan su categoría: solo las elegidas', () => {
    expect(nombres({ categoriaIds: [1], subcategoriaIds: [3] })).toEqual(['Pizza Roma'])
    expect(nombres({ categoriaIds: [1], subcategoriaIds: [3, 4] })).toEqual(['Alitas Ya', 'Pizza Roma'])
  })

  it('una categoría sin subcategorías elegidas se ve entera', () => {
    expect(nombres({ categoriaIds: [1, 3], subcategoriaIds: [15] })).toEqual([
      'Alitas Ya',
      'Pizza Roma',
      'Sin sub',
      'Uñas Bellas',
    ])
  })

  it('una subcategoría de una categoría que no está elegida no filtra nada', () => {
    expect(nombres({ categoriaIds: [3], subcategoriaIds: [3] })).toEqual(['Peluquería Ana', 'Uñas Bellas'])
  })

  it('al apagar una categoría se van sus subcategorías', () => {
    expect(quitarSubcategoriasDe([3, 4, 15], 1, categoriaDe)).toEqual([15])
  })

  it('cuentan como filtro puesto', () => {
    expect(hayFiltros({ ...SIN_FILTROS, subcategoriaIds: [3] })).toBe(true)
  })
})

describe('varias categorías', () => {
  const lista = [
    comercio('Barbería Dos Mundos', { categorias: [cat(3, 'Belleza', 15), cat(1, 'Gastronomía')] }),
    comercio('Pizza Roma', { categorias: [cat(1, 'Gastronomía', 3, 'Pizzerías')] }),
    comercio('Sin categoría'),
  ]
  const categoriaDe = new Map([
    [3, 1],
    [15, 3],
  ])
  const nombres = (f: Partial<FiltrosDirectorio>) =>
    filtrarDirectorio(lista, { ...SIN_FILTROS, ...f }, categoriaDe).map((c) => c.nombre)

  it('sale bajo cualquiera de sus categorías', () => {
    expect(nombres({ categoriaIds: [3] })).toEqual(['Barbería Dos Mundos'])
    expect(nombres({ categoriaIds: [1] })).toEqual(['Barbería Dos Mundos', 'Pizza Roma'])
  })

  it('con dos de sus categorías elegidas sale una sola vez', () => {
    expect(nombres({ categoriaIds: [1, 3] })).toEqual(['Barbería Dos Mundos', 'Pizza Roma'])
  })

  it('un comercio sin categorías no sale al filtrar por categoría, y sí sin filtro', () => {
    expect(nombres({ categoriaIds: [1] })).not.toContain('Sin categoría')
    expect(nombres({})).toContain('Sin categoría')
  })

  it('la subcategoría afina SOLO su categoría', () => {
    // Gastronomía + Pizzerías: la barbería tiene Gastronomía sin subcategoría y Belleza.
    expect(nombres({ categoriaIds: [1], subcategoriaIds: [3] })).toEqual(['Pizza Roma'])
    // Con Belleza elegida también, la barbería sale por Belleza, entera.
    expect(nombres({ categoriaIds: [1, 3], subcategoriaIds: [3] })).toEqual([
      'Barbería Dos Mundos',
      'Pizza Roma',
    ])
  })

  it('la búsqueda casa con cualquiera de sus categorías y subcategorías', () => {
    expect(nombres({ q: 'belleza' })).toEqual(['Barbería Dos Mundos'])
    expect(nombres({ q: 'pizzerias' })).toEqual(['Pizza Roma'])
  })

  it('etiquetaCategoria dice la categoría y, si hay, su subcategoría', () => {
    expect(etiquetaCategoria(cat(1, 'Gastronomía', 3, 'Pizzerías'))).toBe('Gastronomía (Pizzerías)')
    expect(etiquetaCategoria(cat(1, 'Gastronomía'))).toBe('Gastronomía')
  })

  it('detalleComercio junta todas las categorías y luego las ciudades', () => {
    expect(
      detalleComercio([cat(1, 'Gastronomía', 3, 'Pizzerías'), cat(3, 'Belleza')], ['Bogotá', 'Cali']),
    ).toBe('Gastronomía (Pizzerías), Belleza · Bogotá, Cali')
    expect(detalleComercio([], ['Bogotá'])).toBe('Bogotá')
    expect(detalleComercio([cat(1, 'Gastronomía')], [])).toBe('Gastronomía')
    expect(detalleComercio([], [])).toBe('')
  })
})

describe('filtro por beneficio (portal de miembros)', () => {
  it('lee los tipos de la URL: uno, varios con comas o repetidos, en su orden y sin inventados', () => {
    expect(leerFiltrosDirectorio({ beneficio: 'regalo' }).beneficios).toEqual(['regalo'])
    expect(leerFiltrosDirectorio({ beneficio: 'regalo,dos_por_uno' }).beneficios).toEqual([
      'dos_por_uno',
      'regalo',
    ])
    expect(leerFiltrosDirectorio({ beneficio: ['regalo', 'porcentaje,regalo'] }).beneficios).toEqual([
      'porcentaje',
      'regalo',
    ])
    expect(leerFiltrosDirectorio({ beneficio: 'gratis' }).beneficios).toEqual([])
    expect(leerFiltrosDirectorio({ beneficio: 'gratis,regalo' }).beneficios).toEqual(['regalo'])
  })

  it('va a la URL con comas y cuenta como filtro', () => {
    expect(hrefDirectorio(SIN_FILTROS, { beneficios: ['porcentaje'] }, '/miembros')).toBe(
      '/miembros?beneficio=porcentaje',
    )
    expect(hrefDirectorio(SIN_FILTROS, { beneficios: ['dos_por_uno', 'regalo'] }, '/miembros')).toBe(
      '/miembros?beneficio=dos_por_uno,regalo',
    )
    expect(hayFiltros({ ...SIN_FILTROS, beneficios: ['regalo'] })).toBe(true)
  })

  it('alternarBeneficio enciende y apaga, en el orden de siempre', () => {
    expect(alternarBeneficio([], 'regalo')).toEqual(['regalo'])
    expect(alternarBeneficio(['regalo'], 'dos_por_uno')).toEqual(['dos_por_uno', 'regalo'])
    expect(alternarBeneficio(['dos_por_uno', 'regalo'], 'regalo')).toEqual(['dos_por_uno'])
  })

  it('etiquetaBeneficios dice lo elegido sin que se salga de la píldora', () => {
    expect(etiquetaBeneficios([])).toBeNull()
    expect(etiquetaBeneficios(['regalo'])).toBe('Regalo')
    expect(etiquetaBeneficios(['regalo', 'dos_por_uno'])).toBe('2x1 y Regalo')
    expect(etiquetaBeneficios(['regalo', 'dos_por_uno', 'porcentaje'])).toBe('3 tipos')
  })

  it('deja los comercios con una promoción vigente de CUALQUIERA de los tipos', () => {
    const lista = [
      comercio('Café', { tiposBeneficio: ['porcentaje', 'regalo'] }),
      comercio('Bar', { tiposBeneficio: ['dos_por_uno'] }),
      comercio('Spa'),
    ]
    const nombres = (beneficios: FiltrosDirectorio['beneficios']) =>
      filtrarDirectorio(lista, { ...SIN_FILTROS, beneficios }).map((c) => c.nombre)
    expect(nombres(['regalo'])).toEqual(['Café'])
    expect(nombres(['dos_por_uno'])).toEqual(['Bar'])
    expect(nombres(['dos_por_uno', 'regalo'])).toEqual(['Bar', 'Café'])
    expect(nombres(['monto_fijo'])).toEqual([])
    expect(nombres([])).toEqual(['Bar', 'Café', 'Spa'])
  })
})

describe('filtro «Disponible ahora» (portal de miembros)', () => {
  // Martes 8 de diciembre de 2026, 10:00 a. m. en Bogotá (15:00 UTC).
  const MARTES_10AM = new Date('2026-12-08T15:00:00Z')
  // El mismo martes a las 8:00 p. m. en Bogotá (01:00 UTC del miércoles).
  const MARTES_8PM = new Date('2026-12-09T01:00:00Z')

  const uso = (extra: Partial<UsoBeneficio> = {}): UsoBeneficio => ({
    tipo: 'porcentaje',
    dias: null,
    franjas: null,
    desde: null,
    hasta: null,
    ...extra,
  })

  it('lee ?ahora=1, va a la URL y cuenta como filtro', () => {
    expect(leerFiltrosDirectorio({ ahora: '1' }).ahora).toBe(true)
    expect(leerFiltrosDirectorio({ ahora: 'si' }).ahora).toBe(false)
    expect(hrefDirectorio(SIN_FILTROS, { ahora: true }, '/miembros')).toBe('/miembros?ahora=1')
    expect(hayFiltros({ ...SIN_FILTROS, ahora: true })).toBe(true)
  })

  it('un beneficio sin días ni franjas vale siempre', () => {
    expect(usoDisponibleAhora(uso(), MARTES_10AM)).toBe(true)
  })

  it('mira el día de la semana en hora de Colombia', () => {
    expect(usoDisponibleAhora(uso({ dias: [2] }), MARTES_10AM)).toBe(true)
    expect(usoDisponibleAhora(uso({ dias: [6, 7] }), MARTES_10AM)).toBe(false)
    // A las 8 p. m. de Bogotá en UTC ya es miércoles: sigue siendo martes.
    expect(usoDisponibleAhora(uso({ dias: [2] }), MARTES_8PM)).toBe(true)
  })

  it('mira la franja horaria', () => {
    const manana = uso({ dias: [2], franjas: [{ dias: [2], desde: '08:00', hasta: '11:00' }] })
    expect(usoDisponibleAhora(manana, MARTES_10AM)).toBe(true)
    expect(usoDisponibleAhora(manana, MARTES_8PM)).toBe(false)
  })

  it('mira las fechas de vigencia', () => {
    expect(usoDisponibleAhora(uso({ desde: '2026-12-09' }), MARTES_10AM)).toBe(false)
    expect(usoDisponibleAhora(uso({ hasta: '2026-12-07' }), MARTES_10AM)).toBe(false)
    expect(usoDisponibleAhora(uso({ desde: '2026-12-08', hasta: '2026-12-08' }), MARTES_10AM)).toBe(true)
  })

  // Abre las 24 horas, todos los días: aquí solo importa el beneficio.
  const sinCerrar = [{
    ciudadId: 1,
    horario: [1, 2, 3, 4, 5, 6, 7].map((dia) => ({
      dia,
      abre: '00:00',
      cierra: '00:00',
      almuerzoDesde: null,
      almuerzoHasta: null,
    })),
  }]
  const lista = [
    comercio('Café', {
      sedes: sinCerrar,
      tiposBeneficio: ['dos_por_uno', 'regalo'],
      // El 2x1 solo el sábado; el regalo, todos los días.
      usosBeneficio: [uso({ tipo: 'dos_por_uno', dias: [6] }), uso({ tipo: 'regalo' })],
    }),
    comercio('Bar', {
      sedes: sinCerrar,
      tiposBeneficio: ['dos_por_uno'],
      usosBeneficio: [
        uso({ tipo: 'dos_por_uno', franjas: [{ dias: [2], desde: '18:00', hasta: '22:00' }] }),
      ],
    }),
    comercio('Spa'),
  ]
  const nombres = (cambios: Partial<FiltrosDirectorio>, instante: Date | null) =>
    filtrarDirectorio(lista, { ...SIN_FILTROS, ...cambios }, new Map(), instante).map((c) => c.nombre)

  it('deja solo los comercios con un beneficio que vale en este instante', () => {
    expect(nombres({ ahora: true }, MARTES_10AM)).toEqual(['Café'])
    expect(nombres({ ahora: true }, MARTES_8PM)).toEqual(['Bar', 'Café'])
  })

  it('con tipos elegidos, tiene que ser uno de ESOS el que vale ahora', () => {
    // El Café tiene 2x1, pero el martes solo vale su regalo.
    expect(nombres({ ahora: true, beneficios: ['dos_por_uno'] }, MARTES_10AM)).toEqual([])
    expect(nombres({ ahora: true, beneficios: ['dos_por_uno'] }, MARTES_8PM)).toEqual(['Bar'])
    expect(nombres({ ahora: true, beneficios: ['dos_por_uno', 'regalo'] }, MARTES_10AM)).toEqual([
      'Café',
    ])
  })

  it('sin instante (servidor) «ahora» aún no filtra, y los tipos sí', () => {
    expect(nombres({ ahora: true }, null)).toEqual(['Bar', 'Café', 'Spa'])
    expect(nombres({ ahora: true, beneficios: ['regalo'] }, null)).toEqual(['Café'])
  })
  /* ---------------------- el horario de la sede ---------------------- */

  // Abre de lunes a sábado de 9:00 a 6:00 p. m., con almuerzo de 12 a 2.
  const deOficina: SedeHorario['horario'] = [1, 2, 3, 4, 5, 6].map((dia) => ({
    dia,
    abre: '09:00',
    cierra: '18:00',
    almuerzoDesde: '12:00',
    almuerzoHasta: '14:00',
  }))
  // Abre todos los días de 5:00 p. m. a 2:00 a. m.
  const deNoche: SedeHorario['horario'] = [1, 2, 3, 4, 5, 6, 7].map((dia) => ({
    dia,
    abre: '17:00',
    cierra: '02:00',
    almuerzoDesde: null,
    almuerzoHasta: null,
  }))
  const TULUA = 1
  const BUGA = 2

  it('una sede abierta basta; la hora del almuerzo cuenta como cerrado', () => {
    const sedes = [{ ciudadId: TULUA, horario: deOficina }]
    expect(sedeAbiertaAhora(sedes, null, MARTES_10AM)).toBe(true)
    expect(sedeAbiertaAhora(sedes, null, MARTES_8PM)).toBe(false)
    // Martes 1:00 p. m. en Bogotá: almorzando.
    expect(sedeAbiertaAhora(sedes, null, new Date('2026-12-08T18:00:00Z'))).toBe(false)
    expect(
      sedeAbiertaAhora([...sedes, { ciudadId: BUGA, horario: deNoche }], null, MARTES_8PM),
    ).toBe(true)
  })

  it('mira el horario pasada la medianoche', () => {
    // Miércoles 1:00 a. m. en Bogotá: sigue la noche del martes.
    const miercoles1am = new Date('2026-12-09T06:00:00Z')
    expect(sedeAbiertaAhora([{ ciudadId: TULUA, horario: deNoche }], null, miercoles1am)).toBe(true)
  })

  it('con una ciudad elegida, solo cuentan sus sedes', () => {
    const sedes = [
      { ciudadId: TULUA, horario: deOficina },
      { ciudadId: BUGA, horario: deNoche },
    ]
    expect(sedeAbiertaAhora(sedes, TULUA, MARTES_8PM)).toBe(false)
    expect(sedeAbiertaAhora(sedes, BUGA, MARTES_8PM)).toBe(true)
  })

  it('sin horario cargado o sin sedes: abierta para los avisos (por defecto)', () => {
    expect(sedeAbiertaAhora([{ ciudadId: TULUA, horario: [] }], null, MARTES_8PM)).toBe(true)
    expect(sedeAbiertaAhora([], null, MARTES_8PM)).toBe(true)
    expect(sedeAbiertaAhora(undefined, null, MARTES_8PM)).toBe(true)
  })

  it('con «cerrada», solo cuenta lo que se SABE abierto', () => {
    const sinHorario = { ciudadId: TULUA, horario: [] }
    expect(sedeAbiertaAhora([sinHorario], null, MARTES_10AM, 'cerrada')).toBe(false)
    expect(sedeAbiertaAhora([], null, MARTES_10AM, 'cerrada')).toBe(false)
    expect(sedeAbiertaAhora(undefined, null, MARTES_10AM, 'cerrada')).toBe(false)
    // Otra sede con horario y abierta basta; cerrada, no.
    const oficina = { ciudadId: BUGA, horario: deOficina }
    expect(sedeAbiertaAhora([sinHorario, oficina], null, MARTES_10AM, 'cerrada')).toBe(true)
    expect(sedeAbiertaAhora([sinHorario, oficina], null, MARTES_8PM, 'cerrada')).toBe(false)
    // Con ciudad elegida, la que tiene horario en otra ciudad no cuenta.
    expect(sedeAbiertaAhora([sinHorario, oficina], TULUA, MARTES_10AM, 'cerrada')).toBe(false)
  })

  it('el beneficio que vale ahora no basta si el local está cerrado', () => {
    const conSedes = [
      comercio('Café', {
        ciudadIds: [TULUA],
        usosBeneficio: [uso({ tipo: 'regalo' })],
        sedes: [{ ciudadId: TULUA, horario: deOficina }],
      }),
      comercio('Bar', {
        ciudadIds: [TULUA],
        usosBeneficio: [uso({ tipo: 'dos_por_uno' })],
        sedes: [{ ciudadId: TULUA, horario: deNoche }],
      }),
      comercio('Spa', { ciudadIds: [TULUA], usosBeneficio: [uso()] }),
    ]
    const ver = (instante: Date) =>
      filtrarDirectorio(conSedes, { ...SIN_FILTROS, ahora: true }, new Map(), instante).map(
        (c) => c.nombre,
      )
    // El Spa no tiene horario cargado: «Disponible ahora» no lo promete.
    expect(ver(MARTES_10AM)).toEqual(['Café'])
    expect(ver(MARTES_8PM)).toEqual(['Bar'])
    // Sin «Disponible ahora» el horario no esconde a nadie.
    expect(
      filtrarDirectorio(conSedes, SIN_FILTROS, new Map(), MARTES_8PM).map((c) => c.nombre),
    ).toEqual(['Bar', 'Café', 'Spa'])
  })
})

describe('beneficioDeTarjeta (el principal, 13/12/2026)', () => {
  const MARTES = new Date('2026-12-15T15:00:00Z') // martes, 10 a. m. en Bogotá
  const u = (texto: string, tipo: string, dias: number[] | null = null, franjas: UsoConTexto['franjas'] = null) =>
    ({ texto, tipo, dias, franjas, desde: null, hasta: null }) satisfies UsoConTexto
  const dice = (usos: UsoConTexto[], filtros: Partial<FiltrosDirectorio> = {}) =>
    beneficioDeTarjeta(usos, { ...SIN_FILTROS, ...filtros }, MARTES)
  // La Casa de Alana: 2x1 principal, luego 10% y 50%.
  const alana = [u('2x1', 'dos_por_uno'), u('10%', 'porcentaje'), u('50%', 'porcentaje')]

  it('sin filtro, el principal', () => {
    expect(dice(alana)).toBe('2x1')
  })

  it('filtrando por un tipo, el más importante de ese tipo', () => {
    expect(dice(alana, { beneficios: ['porcentaje'] })).toBe('10%')
    expect(dice(alana, { beneficios: ['porcentaje', 'dos_por_uno'] })).toBe('2x1')
  })

  it('si el principal hoy no vale, el que sí', () => {
    expect(dice([u('2x1', 'dos_por_uno', [6]), u('10%', 'porcentaje')])).toBe('10%')
  })

  it('con «Disponible ahora», uno que valga en este minuto', () => {
    const tarde = u('2x1', 'dos_por_uno', [2], [{ dias: [2], desde: '17:00', hasta: '20:00' }])
    expect(dice([tarde, u('10%', 'porcentaje')])).toBe('2x1')
    expect(dice([tarde, u('10%', 'porcentaje')], { ahora: true })).toBe('10%')
  })

  it('sin beneficios, nada', () => {
    expect(dice([])).toBeNull()
  })
})
