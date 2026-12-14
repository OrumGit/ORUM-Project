import { normalizarNombre } from '../comercios/iconos-categoria'
import { aplicaAhora, type FranjaPromocion } from '../comercios/franjas-promocion'
import { ahoraEnBogota, estadoAhora, type HorarioSucursal } from '../comercios/horario'
import { beneficioDelDia } from '../comercios/importancia'

/* ==========================================================================
   EL DIRECTORIO PÚBLICO  ·  filtrar y ordenar, sin tocar la base
   --------------------------------------------------------------------------
   Funciones puras: reciben la lista de comercios que ya leyó
   `datos-publicos.ts` y los parámetros de la URL, y devuelven lo que se pinta.

   POR QUÉ SE FILTRA EN EL SERVIDOR Y NO EN LA CONSULTA. El directorio muestra
   como mucho unos cientos de comercios, y la búsqueda casa contra tres cosas
   —nombre, categoría y ciudad— que viven en tres tablas. Traducirlo a
   PostgREST obligaría a una vista o a tres consultas encadenadas; filtrar la
   lista ya cargada cuesta microsegundos y se puede probar sin base de datos.

   Y POR QUÉ LOS FILTROS VIVEN EN LA URL, que es la convención del repositorio:
   funciona sin JavaScript, se comparte por WhatsApp y sobrevive a un refresco.
   ========================================================================== */

export type OrdenDirectorio = 'az' | 'za'

export const ORDEN_POR_DEFECTO: OrdenDirectorio = 'az'

export const ETIQUETAS_ORDEN: Record<OrdenDirectorio, string> = {
  az: 'A-Z',
  za: 'Z-A',
}

/** Tope de la búsqueda libre. Una cadena más larga no casa con ningún nombre. */
const MAX_BUSQUEDA = 80

/** Tope de categorías a la vez: una URL manipulada no puede pedir mil. */
const MAX_CATEGORIAS = 30

/**
 * EL FILTRO POR BENEFICIO (12/11/2026, encargo del propietario: «para el
 * portal de miembros, un filtro para que puedan filtrar por beneficio»). Los
 * cuatro tipos de `tipos_beneficio`, con el nombre corto que ve el socio.
 * Un comercio cuenta para un tipo si tiene alguna promoción VIGENTE de él.
 */
export type BeneficioFiltro = 'porcentaje' | 'monto_fijo' | 'dos_por_uno' | 'regalo'

export const BENEFICIOS_FILTRO: readonly { clave: BeneficioFiltro; etiqueta: string }[] = [
  { clave: 'porcentaje', etiqueta: 'Descuento en %' },
  { clave: 'monto_fijo', etiqueta: 'Descuento fijo' },
  { clave: 'dos_por_uno', etiqueta: '2x1' },
  { clave: 'regalo', etiqueta: 'Regalo' },
]

/**
 * Los tipos de la URL (07/12/2026: se pueden elegir VARIOS, «2x1 y regalo»).
 * Lista con comas o parámetro repetido, como las categorías; sin repetir, en
 * el orden de `BENEFICIOS_FILTRO` (la misma elección da la misma URL), y lo
 * que no es un tipo se ignora. El `?beneficio=regalo` de antes sigue valiendo.
 */
function leerBeneficios(valor: string | string[] | undefined): BeneficioFiltro[] {
  const crudos = new Set(
    (Array.isArray(valor) ? valor : [valor ?? '']).flatMap((v) => v.split(',')).map((v) => v.trim()),
  )
  return BENEFICIOS_FILTRO.map((b) => b.clave).filter((clave) => crudos.has(clave))
}

/** Enciende o apaga un tipo de beneficio; la lista sale en el orden de siempre. */
export function alternarBeneficio(
  elegidos: readonly BeneficioFiltro[],
  clave: BeneficioFiltro,
): BeneficioFiltro[] {
  const nuevos = new Set(elegidos)
  if (nuevos.has(clave)) nuevos.delete(clave)
  else nuevos.add(clave)
  return BENEFICIOS_FILTRO.map((b) => b.clave).filter((c) => nuevos.has(c))
}

/**
 * Lo que dice el disparador del filtro: «Todos», el nombre del único elegido,
 * «2x1 y Regalo» con dos, y «3 tipos» con más (no cabría en la píldora).
 */
export function etiquetaBeneficios(elegidos: readonly BeneficioFiltro[]): string | null {
  const nombres = BENEFICIOS_FILTRO.filter((b) => elegidos.includes(b.clave)).map((b) => b.etiqueta)
  if (nombres.length === 0) return null
  if (nombres.length <= 2) return nombres.join(' y ')
  return `${nombres.length} tipos`
}

/**
 * CUÁNDO SE PUEDE USAR UNA PROMOCIÓN (07/12/2026, filtro «Disponible ahora»).
 * Lo justo para saber si vale en un instante, sin el texto: el tipo, los días
 * (`dias_semana`), las franjas horarias y las fechas de vigencia. Lo calcula
 * `datos-publicos.ts` de las promociones vigentes; el instante lo pone el
 * navegador, porque el catálogo sale de caché.
 */
export type UsoBeneficio = {
  tipo: string
  dias: number[] | null
  franjas: FranjaPromocion[] | null
  /** `fecha_inicio`/`fecha_fin`, fechas civiles 'YYYY-MM-DD' (`null` = sin límite). */
  desde: string | null
  hasta: string | null
}

/** Un uso con lo que dice la tarjeta: «2x1», «10%», «A $22.900». */
export type UsoConTexto = UsoBeneficio & { texto: string }

/**
 * QUÉ BENEFICIO DICE LA TARJETA (13/12/2026). `usos` llega por importancia
 * (el principal primero, `lib/comercios/importancia.ts`):
 *
 *   · sin filtro, el más importante de los que valen hoy;
 *   · con tipos elegidos, el más importante DE ESOS: quien filtra por «%» ve
 *     el %, no el 2x1 (decisión del propietario);
 *   · con «Disponible ahora», uno que valga en este minuto.
 */
export function beneficioDeTarjeta(
  usos: readonly UsoConTexto[],
  filtros: Pick<FiltrosDirectorio, 'beneficios' | 'ahora'>,
  instante: Date,
): string | null {
  const tipos = new Set<string>(filtros.beneficios)
  const suyos = tipos.size > 0 ? usos.filter((u) => tipos.has(u.tipo)) : usos
  const yaMismo = filtros.ahora ? suyos.find((u) => usoDisponibleAhora(u, instante)) : undefined
  return (yaMismo ?? beneficioDelDia(suyos, ahoraEnBogota(instante).fecha))?.texto ?? null
}

/**
 * ¿Se puede usar ESTE beneficio en este instante, en hora de Colombia? Mira
 * las fechas (el catálogo se guarda un minuto y puede cruzar la medianoche) y
 * luego días y franjas con la MISMA regla que la caja (`aplicaAhora`).
 */
export function usoDisponibleAhora(uso: UsoBeneficio, instante: Date): boolean {
  const { fecha } = ahoraEnBogota(instante)
  if (uso.desde && fecha < uso.desde) return false
  if (uso.hasta && fecha > uso.hasta) return false
  return aplicaAhora(uso.dias, uso.franjas ?? undefined, instante)
}

/**
 * UNA SEDE DEL COMERCIO, para «Disponible ahora» (09/12/2026: «que también
 * tenga en cuenta el horario de la sede»). Su ciudad y su horario de atención
 * (`sucursal_horarios`); `[]` = la sede no tiene horario cargado.
 */
export type SedeHorario = { ciudadId: number; horario: HorarioSucursal }

/**
 * Qué se supone de una sede SIN horario cargado (o de un comercio sin sedes
 * leídas): `'abierta'` no esconde a nadie (los avisos de beneficios);
 * `'cerrada'` solo deja pasar lo que se SABE abierto. «Disponible ahora» usa
 * `'cerrada'` desde el 12/12/2026: con `'abierta'`, 37 de 75 comercios sin
 * horario salían a cualquier hora, también restaurantes a las 3 a. m.
 */
export type SinHorario = 'abierta' | 'cerrada'

/**
 * ¿Hay alguna sede del comercio ATENDIENDO en este instante? Con una ciudad
 * elegida, solo cuentan sus sedes de esa ciudad. La hora del almuerzo cuenta
 * como cerrado. Una sede sin horario cargado —o un comercio sin sedes
 * leídas— cuenta según `sinHorario`.
 */
export function sedeAbiertaAhora(
  sedes: readonly SedeHorario[] | undefined,
  ciudadId: number | null,
  instante: Date,
  sinHorario: SinHorario = 'abierta',
): boolean {
  const supone = sinHorario === 'abierta'
  const deLaCiudad = (sedes ?? []).filter((s) => ciudadId === null || s.ciudadId === ciudadId)
  if (deLaCiudad.length === 0) return supone
  return deLaCiudad.some((s) =>
    s.horario.length === 0 ? supone : estadoAhora(s.horario, instante).tipo === 'abierto',
  )
}

export type FiltrosDirectorio = {
  /** Texto libre, ya recortado. Cadena vacía = sin búsqueda. */
  q: string
  /**
   * Categorías elegidas, sin repetir y en orden ascendente (así la misma
   * selección da siempre la misma URL). Vacía = todas. Desde el 30/09/2026
   * se pueden elegir VARIAS (encargo del propietario).
   */
  categoriaIds: number[]
  /**
   * Subcategorías elegidas (20/10/2026), con las mismas reglas que las
   * categorías. Afinan SU categoría: con «Gastronomía» y «Pizzerías» se ven
   * solo las pizzerías; una categoría sin ninguna de sus subcategorías
   * elegidas se ve entera. Un comercio con varias categorías se mira fila a
   * fila: afinar una no esconde lo que el comercio es en otra.
   */
  subcategoriaIds: number[]
  ciudadId: number | null
  orden: OrdenDirectorio
  /**
   * Solo los favoritos del socio (`?favoritos=1`). En el directorio público
   * no hay favoritos y el parámetro no tiene efecto.
   */
  soloFavoritos: boolean
  /**
   * Los tipos de beneficio elegidos (`?beneficio=dos_por_uno,regalo`); vacía =
   * todos. Dentro de los tipos, O: «2x1 y Regalo» enseña los comercios con
   * cualquiera de los dos. Solo lo ofrece el portal de miembros; en el
   * público el parámetro se lee igual.
   */
  beneficios: BeneficioFiltro[]
  /**
   * Solo los comercios con un beneficio que se pueda usar EN ESTE MOMENTO
   * (`?ahora=1`): vigente, del día de hoy y dentro de su franja horaria. Con
   * tipos elegidos, tiene que ser uno de ESOS el que vale ahora.
   */
  ahora: boolean
}

/**
 * Una de las categorías de un comercio (21/10/2026: hasta 3), con su
 * subcategoría opcional.
 */
export type CategoriaDeComercio = {
  categoriaId: number
  categoriaNombre: string
  subcategoriaId: number | null
  subcategoriaNombre: string | null
}

/** «Gastronomía (Pizzerías)», o solo «Gastronomía» si no hay subcategoría. */
export function etiquetaCategoria(c: CategoriaDeComercio): string {
  return c.subcategoriaNombre ? `${c.categoriaNombre} (${c.subcategoriaNombre})` : c.categoriaNombre
}

/**
 * La línea de detalle de una tarjeta o ficha: todas las categorías separadas
 * por coma y, tras un punto medio, las ciudades. Las vacías no dejan huecos.
 */
export function detalleComercio(
  categorias: readonly CategoriaDeComercio[],
  ciudades: readonly string[],
): string {
  return [categorias.map(etiquetaCategoria).join(', '), ciudades.join(', ')]
    .filter(Boolean)
    .join(' · ')
}

/** Lo mínimo que el filtro necesita saber de un comercio. */
export type ComercioFiltrable = {
  nombre: string
  /** Sus categorías, en el orden en que se guardaron. Puede estar vacía. */
  categorias: CategoriaDeComercio[]
  ciudadIds: number[]
  ciudades: string[]
  /** Los tipos de sus promociones vigentes (`porcentaje`, `regalo`…). */
  tiposBeneficio?: readonly string[]
  /** Cuándo vale cada promoción vigente: lo necesita «Disponible ahora». */
  usosBeneficio?: readonly UsoBeneficio[]
  /** Sus sedes con su horario: «Disponible ahora» pide que alguna esté abierta. */
  sedes?: readonly SedeHorario[]
}

type ParametrosCrudos = Record<string, string | string[] | undefined>

/** Primer valor de un parámetro que puede venir repetido (`?q=a&q=b`). */
function primero(valor: string | string[] | undefined): string {
  if (Array.isArray(valor)) return valor[0] ?? ''
  return valor ?? ''
}

/** Id positivo, o `null`. Entrada no confiable: llega de la URL. */
function idOnulo(valor: string): number | null {
  const n = Number(valor)
  return Number.isInteger(n) && n > 0 ? n : null
}

/**
 * Las categorías de la URL. Acepta la lista con comas (`?categoria_id=3,7`,
 * la forma que escriben los enlaces) y el parámetro repetido
 * (`?categoria_id=3&categoria_id=7`, la que envía un formulario), y también
 * el id suelto de antes: un enlace viejo sigue funcionando. Lo que no es un
 * id se ignora.
 */
function leerCategorias(valor: string | string[] | undefined): number[] {
  const crudos = (Array.isArray(valor) ? valor : [valor ?? '']).flatMap((v) => v.split(','))
  const ids = new Set<number>()
  for (const c of crudos) {
    const id = idOnulo(c.trim())
    if (id !== null) ids.add(id)
  }
  return [...ids].sort((a, b) => a - b).slice(0, MAX_CATEGORIAS)
}

/**
 * Enciende la categoría si estaba apagada y la apaga si estaba encendida.
 * Devuelve la lista nueva, ordenada; no toca la de entrada.
 */
export function alternarCategoria(ids: readonly number[], id: number): number[] {
  const nuevas = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
  return nuevas.sort((a, b) => a - b)
}

/** De qué categoría es cada subcategoría: `id de subcategoría → id de categoría`. */
export type CategoriaDeSubcategoria = ReadonlyMap<number, number>

/**
 * Al apagar una categoría se van con ella sus subcategorías elegidas: si no,
 * volver a encenderla la traería ya filtrada, sin que nadie lo pidiera.
 */
export function quitarSubcategoriasDe(
  subcategoriaIds: readonly number[],
  categoriaId: number,
  categoriaDe: CategoriaDeSubcategoria,
): number[] {
  return subcategoriaIds.filter((s) => categoriaDe.get(s) !== categoriaId)
}

/**
 * Los filtros del directorio a partir de los `searchParams` de la página.
 *
 * Nunca lanza: un parámetro que no se entiende se trata como ausente. Una URL
 * mal copiada debe mostrar el directorio entero, no un error.
 */
export function leerFiltrosDirectorio(params: ParametrosCrudos): FiltrosDirectorio {
  const orden = primero(params.orden)
  return {
    q: primero(params.q).trim().slice(0, MAX_BUSQUEDA),
    categoriaIds: leerCategorias(params.categoria_id),
    subcategoriaIds: leerCategorias(params.subcategoria_id),
    ciudadId: idOnulo(primero(params.ciudad_id)),
    orden: orden === 'za' ? 'za' : ORDEN_POR_DEFECTO,
    soloFavoritos: primero(params.favoritos) === '1',
    beneficios: leerBeneficios(params.beneficio),
    ahora: primero(params.ahora) === '1',
  }
}

/**
 * Los filtros como parámetros de URL, sin los que están en su valor por
 * defecto. Así la URL del directorio sin filtros es `/explorar` a secas.
 */
export function parametrosDirectorio(filtros: FiltrosDirectorio): Record<string, string> {
  const params: Record<string, string> = {}
  if (filtros.q) params.q = filtros.q
  if (filtros.categoriaIds.length > 0) params.categoria_id = filtros.categoriaIds.join(',')
  if (filtros.subcategoriaIds.length > 0) {
    params.subcategoria_id = filtros.subcategoriaIds.join(',')
  }
  if (filtros.ciudadId !== null) params.ciudad_id = String(filtros.ciudadId)
  if (filtros.orden !== ORDEN_POR_DEFECTO) params.orden = filtros.orden
  if (filtros.soloFavoritos) params.favoritos = '1'
  if (filtros.beneficios.length > 0) params.beneficio = filtros.beneficios.join(',')
  if (filtros.ahora) params.ahora = '1'
  return params
}

/**
 * URL del directorio con los filtros actuales y los cambios pedidos.
 *
 * Cada enlace de la pantalla —una categoría, una ciudad, un orden— cambia UNA
 * cosa y conserva el resto: elegir ciudad no puede borrar lo que el visitante
 * acababa de escribir en el buscador.
 */
export function hrefDirectorio(
  filtros: FiltrosDirectorio,
  cambios: Partial<FiltrosDirectorio> = {},
  /** Dónde vive el directorio: `/explorar` (público) o `/miembros` (socio). */
  base: string = '/explorar',
): string {
  const consulta = new URLSearchParams(parametrosDirectorio({ ...filtros, ...cambios }))
    .toString()
    // La coma de la lista de categorías se queda legible en la URL.
    .replace(/%2C/g, ',')
  return consulta ? `${base}?${consulta}` : base
}

/**
 * Compara dos nombres como los lee una persona: sin distinguir mayúsculas ni
 * tildes, y con los números en su orden NUMÉRICO («Café 2» antes que
 * «Café 10»), que es lo que pidió el propietario al ordenar de la A a la Z.
 */
const colador = new Intl.Collator('es', { numeric: true, sensitivity: 'base' })

export function compararNombres(a: string, b: string): number {
  return colador.compare(a, b)
}

/**
 * Categorías en orden alfabético, con «Otros» (u «Otras») siempre al final:
 * es el cajón de sastre, y en mitad de la rejilla —entre «Masajes» y
 * «Restaurante»— se lee como una categoría más.
 */
export function ordenarCategorias<T extends { nombre: string }>(categorias: readonly T[]): T[] {
  const esResto = (nombre: string) => /^otr[oa]s?$/.test(normalizarNombre(nombre))
  return [...categorias].sort(
    (a, b) =>
      Number(esResto(a.nombre)) - Number(esResto(b.nombre)) ||
      compararNombres(a.nombre, b.nombre),
  )
}

/** Las que no dicen nada: «pizza en Tuluá» busca «pizza» y «tuluá». */
const ENLACES = new Set(['a', 'al', 'con', 'de', 'del', 'e', 'el', 'en', 'la', 'las', 'los', 'para', 'por', 'un', 'una', 'y'])

/** Las palabras que hay que encontrar. Si solo hay de enlace («la»), valen todas. */
function palabrasDe(q: string): string[] {
  const todas = normalizarNombre(q).split(/[\s,]+/).filter(Boolean)
  const utiles = todas.filter((p) => !ENLACES.has(p))
  return utiles.length > 0 ? utiles : todas
}

/**
 * ¿Casa el comercio con la búsqueda libre? Nombre, categoría, subcategoría o
 * ciudad. Cada palabra por su lado (14/12/2026) y todas tienen que estar,
 * aunque en campos distintos: «pizza tuluá».
 */
function casaBusqueda(comercio: ComercioFiltrable, palabras: readonly string[]): boolean {
  if (palabras.length === 0) return true
  const campos = [
    comercio.nombre,
    ...comercio.categorias.flatMap((c) => [c.categoriaNombre, c.subcategoriaNombre ?? '']),
    ...comercio.ciudades,
  ].map(normalizarNombre)
  return palabras.every((palabra) => campos.some((campo) => campo.includes(palabra)))
}

/**
 * Filtra y ordena el directorio. No muta la lista de entrada.
 *
 * Los tres filtros se combinan con Y: categoría Y ciudad Y búsqueda. Es lo
 * que espera quien los va sumando para acotar. DENTRO de las categorías, O:
 * «Café» y «Restaurante» enseña los dos tipos de comercio.
 */
export function filtrarDirectorio<T extends ComercioFiltrable>(
  comercios: readonly T[],
  filtros: FiltrosDirectorio,
  /** Para saber qué categoría afina cada subcategoría elegida. */
  categoriaDe: CategoriaDeSubcategoria = new Map(),
  /**
   * El instante de «Disponible ahora». `null` mientras no se sabe (el
   * servidor y la hidratación: el catálogo sale de caché y la hora la pone el
   * navegador): entonces «ahora» no filtra todavía, y los tipos elegidos
   * siguen filtrando.
   */
  instante: Date | null = null,
): T[] {
  const palabras = palabrasDe(filtros.q)

  // Las subcategorías elegidas, agrupadas por la categoría que afinan.
  const afinadas = new Map<number, Set<number>>()
  for (const s of filtros.subcategoriaIds) {
    const categoria = categoriaDe.get(s)
    if (categoria === undefined || !filtros.categoriaIds.includes(categoria)) continue
    if (!afinadas.has(categoria)) afinadas.set(categoria, new Set())
    afinadas.get(categoria)!.add(s)
  }
  // Un comercio casa por categoría si ALGUNA de sus filas está elegida y,
  // en esa fila, la categoría no está afinada o su subcategoría es una de las
  // elegidas. Una subcategoría afina solo SU categoría.
  const casaCategoria = (c: ComercioFiltrable) =>
    filtros.categoriaIds.length === 0 ||
    c.categorias.some((fila) => {
      if (!filtros.categoriaIds.includes(fila.categoriaId)) return false
      const elegidas = afinadas.get(fila.categoriaId)
      return !elegidas || (fila.subcategoriaId !== null && elegidas.has(fila.subcategoriaId))
    })

  /*
    EL BENEFICIO se mira PROMOCIÓN A PROMOCIÓN: con «2x1» y «Disponible
    ahora», el comercio entra si su 2x1 vale ahora — no si tiene un 2x1 el
    sábado y un regalo que vale hoy. Y además alguna de sus sedes tiene que
    estar atendiendo (en la ciudad elegida, si hay una): un beneficio que
    «vale» a las 11 de la noche no sirve si el local cerró a las 8. Una sede
    SIN horario cargado no cuenta como abierta (12/12/2026): no sabemos si
    atiende, y «Disponible ahora» promete que sí.
  */
  const tipos = new Set<string>(filtros.beneficios)
  const filtraAhora = filtros.ahora && instante !== null
  const casaBeneficio = (c: ComercioFiltrable) => {
    if (!filtraAhora) {
      return tipos.size === 0 || (c.tiposBeneficio ?? []).some((t) => tipos.has(t))
    }
    return (
      (c.usosBeneficio ?? []).some(
        (u) => (tipos.size === 0 || tipos.has(u.tipo)) && usoDisponibleAhora(u, instante),
      ) && sedeAbiertaAhora(c.sedes, filtros.ciudadId, instante, 'cerrada')
    )
  }

  const filtrados = comercios.filter(
    (c) =>
      casaCategoria(c) &&
      (filtros.ciudadId === null || c.ciudadIds.includes(filtros.ciudadId)) &&
      casaBeneficio(c) &&
      casaBusqueda(c, palabras),
  )

  const signo = filtros.orden === 'za' ? -1 : 1
  return filtrados.sort((a, b) => signo * compararNombres(a.nombre, b.nombre))
}

/** ¿Hay algún filtro puesto? Decide el texto del estado vacío. */
export function hayFiltros(filtros: FiltrosDirectorio): boolean {
  return (
    Boolean(filtros.q) ||
    filtros.categoriaIds.length > 0 ||
    filtros.subcategoriaIds.length > 0 ||
    filtros.ciudadId !== null ||
    filtros.soloFavoritos ||
    filtros.beneficios.length > 0 ||
    filtros.ahora
  )
}

/**
 * Solo los comercios que el socio marcó con el corazón, conservando el orden
 * de la lista (el que ya decidió «Ordenar»). Se aplica DESPUÉS de
 * `filtrarDirectorio`: los favoritos se combinan con Y con los demás filtros.
 */
export function filtrarFavoritos<T extends { id: number }>(
  comercios: readonly T[],
  idsFavoritos: readonly number[],
): T[] {
  const favoritos = new Set(idsFavoritos)
  return comercios.filter((c) => favoritos.has(c.id))
}
