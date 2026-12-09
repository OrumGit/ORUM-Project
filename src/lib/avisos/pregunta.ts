/*
  CUÁNDO SE LE PREGUNTA AL SOCIO  ·  09/12/2026
  ---------------------------------------------------------------------------
  «En la aplicación tenemos que preguntar si quieren recibirlas.» Primero
  pregunta ORUM, con su tarjeta; solo si dice «Sí, avísame» aparece la
  ventana del teléfono. En iPhone esa ventana, rechazada, ya no se puede
  volver a abrir nunca: por eso no se abre por sorpresa.

  La tarjeta sale si:
    · el teléfono admite avisos (un iPhone solo con la app instalada y
      iOS 16.4 o más; en Safari sin instalar no existe `PushManager`);
    · el permiso del teléfono no está rechazado;
    · este teléfono no está ya suscrito;
    · es la SEGUNDA visita o más (no la primera vez que abre la app);
    · no apagó los avisos a mano desde «Avisos»;
    · no dijo «Ahora no» dos veces, ni una hace menos de 30 días.

  Puro y probado.
*/

export const DIAS_TRAS_AHORA_NO = 30
export const MAXIMO_AHORA_NO = 2
export const VISITAS_PARA_PREGUNTAR = 2

export type PermisoAvisos = 'default' | 'granted' | 'denied'

export type EstadoPregunta = {
  soportado: boolean
  permiso: PermisoAvisos
  suscritoAqui: boolean
  visitas: number
  /** Veces que dijo «Ahora no». */
  rechazos: number
  ultimoRechazo: string | null
  /** Los apagó él mismo desde «Avisos de beneficios». */
  apagadosAMano: boolean
  ahora: number
}

export function debePreguntar(e: EstadoPregunta): boolean {
  if (!e.soportado || e.permiso === 'denied' || e.suscritoAqui || e.apagadosAMano) return false
  if (e.visitas < VISITAS_PARA_PREGUNTAR) return false
  if (e.rechazos >= MAXIMO_AHORA_NO) return false
  if (e.rechazos > 0 && e.ultimoRechazo) {
    const desde = Date.parse(e.ultimoRechazo)
    if (Number.isFinite(desde) && e.ahora - desde < DIAS_TRAS_AHORA_NO * 86_400_000) return false
  }
  return true
}

/** Las visitas se cuentan una vez por DÍA (abrir la app tres veces hoy es una). */
export type Visitas = { dia: string; cuenta: number }

export function contarVisita(previas: Visitas | null, hoy: string): Visitas {
  if (!previas || !Number.isFinite(previas.cuenta)) return { dia: hoy, cuenta: 1 }
  if (previas.dia === hoy) return previas
  return { dia: hoy, cuenta: previas.cuenta + 1 }
}

export function leerVisitas(texto: string | null): Visitas | null {
  if (!texto) return null
  try {
    const v = JSON.parse(texto) as Partial<Visitas>
    return typeof v.dia === 'string' && typeof v.cuenta === 'number' ? { dia: v.dia, cuenta: v.cuenta } : null
  } catch {
    return null
  }
}

/*
  QUIÉN VE LOS AVISOS: el interruptor general, por variables de Vercel.

    AVISOS_MODO     apagado (o vacío) · piloto · todos
    AVISOS_PILOTO   números de carnet separados por comas (modo piloto)
    AVISOS_EN_SECO  1 = la tarea calcula y anota, pero NO envía nada

  Con `apagado` no se ve nada en el portal y la tarea no hace nada: así se
  puede publicar el código antes de encenderlo.
*/
export type ModoAvisos = 'apagado' | 'piloto' | 'todos'

export type ConfigAvisos = { modo: ModoAvisos; enSeco: boolean; piloto: ReadonlySet<string> }

/** Un número de carnet sin espacios ni ceros a la izquierda, para comparar. */
export function numeroComparable(numero: string): string {
  return String(numero ?? '')
    .replace(/\D/g, '')
    .replace(/^0+/, '')
}

export function leerConfigAvisos(env: Readonly<Record<string, string | undefined>>): ConfigAvisos {
  const crudo = (env.AVISOS_MODO ?? '').trim().toLowerCase()
  const modo: ModoAvisos = crudo === 'todos' || crudo === 'piloto' ? crudo : 'apagado'
  const piloto = new Set(
    (env.AVISOS_PILOTO ?? '')
      .split(/[,;\s]+/)
      .map(numeroComparable)
      .filter(Boolean),
  )
  return { modo, enSeco: (env.AVISOS_EN_SECO ?? '').trim() === '1', piloto }
}

/** ¿Este socio puede ver y recibir los avisos? */
export function admiteSocio(config: ConfigAvisos, numeroMembresia: string): boolean {
  if (config.modo === 'todos') return true
  if (config.modo === 'piloto') return config.piloto.has(numeroComparable(numeroMembresia))
  return false
}
