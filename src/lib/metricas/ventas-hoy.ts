/*
  LAS VENTAS DE HOY EN LA PORTADA DEL PANEL  ·  04/12/2026  ·  puro
  ---------------------------------------------------------------------------
  «Un apartado como actividad reciente, pero donde muestre cada venta que se
  hace: la persona, el comercio, la hora, el valor y el número de membresía.
  Solo las del día, de a 10 y después paginado, para no afectar el
  rendimiento».

  «Venta» es una compra de un socio en un comercio aliado (tabla `ventas`),
  no una membresía vendida. «Hoy» es el día de Colombia: la consulta va de
  `inicioDiaBogota(hoy)` a `finDiaBogota(hoy)`.

  La página se pide a la base con `.range` (10 filas); el número de ventas y
  lo que suman salen de una segunda lectura, solo de los montos.
*/

/** Ventas por página en la portada. */
export const POR_PAGINA_VENTAS_HOY = 10

/** La fila tal como la devuelve la consulta (con sus relaciones anidadas). */
export type FilaVentaHoy = {
  id: number
  miembro_id: number
  fecha_hora: string
  valor_compra: number | string
  valor_descuento: number | string
  valor_final: number | string
  miembros: { nombres: string | null; apellidos: string | null; numero_membresia: string | null } | null
  sucursales: { nombre: string | null; comercios: { nombre: string | null } | null } | null
}

export type VentaHoy = {
  id: number
  miembroId: number
  socio: string
  numero: string | null
  comercio: string
  sede: string | null
  /** Instante de la venta (timestamptz). */
  fechaHora: string
  valorCompra: number
  valorDescuento: number
  valorFinal: number
}

export type ResumenVentasHoy = {
  ventas: number
  /** Lo que pagaron los socios (`valor_final`). */
  monto: number
  /** Lo que se ahorraron (`valor_descuento`). */
  ahorro: number
}

/** PostgREST devuelve los `numeric` como texto: se leen sin fallar. */
function aNumero(v: number | string | null | undefined): number {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : 0
}

export function aVentaHoy(f: FilaVentaHoy): VentaHoy {
  const socio = `${f.miembros?.nombres ?? ''} ${f.miembros?.apellidos ?? ''}`.trim()
  const sede = (f.sucursales?.nombre ?? '').trim()
  return {
    id: f.id,
    miembroId: f.miembro_id,
    socio: socio || `Miembro #${f.miembro_id}`,
    numero: (f.miembros?.numero_membresia ?? '').trim() || null,
    comercio: (f.sucursales?.comercios?.nombre ?? '').trim() || 'Comercio retirado',
    sede: sede || null,
    fechaHora: f.fecha_hora,
    valorCompra: aNumero(f.valor_compra),
    valorDescuento: aNumero(f.valor_descuento),
    valorFinal: aNumero(f.valor_final),
  }
}

export function resumirVentasHoy(
  filas: ReadonlyArray<{ valor_final: number | string; valor_descuento: number | string }>,
): ResumenVentasHoy {
  let monto = 0
  let ahorro = 0
  for (const f of filas) {
    monto += aNumero(f.valor_final)
    ahorro += aNumero(f.valor_descuento)
  }
  return { ventas: filas.length, monto, ahorro }
}

/** La página pedida en la URL (`?pv=`); lo que no sea un entero ≥ 1 es la 1. */
export function leerPaginaVentasHoy(valor: string | string[] | undefined): number {
  const texto = Array.isArray(valor) ? valor[0] : valor
  const n = Number(texto)
  return Number.isInteger(n) && n >= 1 ? n : 1
}
