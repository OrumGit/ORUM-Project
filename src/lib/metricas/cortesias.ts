/*
  LAS CORTESÍAS EN MÉTRICAS  ·  04/12/2026
  ---------------------------------------------------------------------------
  «Necesito ver el número de miembros que se registraron con membresías de
  cortesía; podría añadirse en Métricas».

  Una cortesía (`membresias.es_cortesia`) da acceso pero no es una venta: por
  eso «Membresías vendidas» la salta (`agruparMembresiasPorEmpleado`) y hasta
  hoy no se veía en ninguna cifra. Aquí se cuentan aparte.

  El periodo es CUÁNDO SE DIO (`created_at`), no cuándo empieza a valer: los
  días de cortesía añadidos detrás de lo pagado empiezan al día siguiente del
  fin del plan, a veces meses después de darse.

  Dos maneras de recibirla, por `tipo`:
    · 'nueva'    → al registrarse (la casilla de «Registrar miembro»);
    · 'renovada' → al renovar, o días añadidos detrás de lo pagado.
*/

export type FilaCortesia = {
  id: number
  miembro_id: number
  tipo: 'nueva' | 'renovada'
  /** Cuándo se dio (timestamptz). */
  created_at: string
  /** 'YYYY-MM-DD' civil: hasta cuándo vale. */
  fecha_fin: string
  plan_id: number
}

export type ResumenCortesias = {
  /** Miembros DISTINTOS que se registraron con una cortesía. */
  registrados: number
  /** Cortesías dadas al renovar o como días añadidos. */
  alRenovar: number
  /** Todas las cortesías del periodo. */
  total: number
}

export function resumirCortesias(filas: ReadonlyArray<Pick<FilaCortesia, 'miembro_id' | 'tipo'>>): ResumenCortesias {
  const registrados = new Set<number>()
  let alRenovar = 0
  for (const f of filas) {
    if (f.tipo === 'nueva') registrados.add(f.miembro_id)
    else alRenovar += 1
  }
  return { registrados: registrados.size, alRenovar, total: filas.length }
}

/** La más reciente primero; a igual instante, la de id mayor (la última dada). */
export function ordenarCortesias<T extends Pick<FilaCortesia, 'id' | 'created_at'>>(filas: ReadonlyArray<T>): T[] {
  return [...filas].sort((a, b) => {
    const t = Date.parse(b.created_at) - Date.parse(a.created_at)
    return t !== 0 ? t : b.id - a.id
  })
}

export function textoComoSeDio(tipo: FilaCortesia['tipo']): string {
  return tipo === 'nueva' ? 'Al registrarse' : 'Al renovar o días añadidos'
}
