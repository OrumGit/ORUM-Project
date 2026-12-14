import { clasificarFallo, textoDelFallo, type FalloAccion } from './fallo-red'

/*
  UNA ACCIÓN QUE NO TUMBA LA PANTALLA  ·  14/12/2026 (solo navegador)
  ---------------------------------------------------------------------------
  Toda server action que se llame desde el navegador pasa por aquí:

    useActionState(protegerAccion(registrarVenta), inicial)   // formularios
    const r = await conRed(() => moverFoto(datos))            // a mano

  Si la red falla devuelve `{ ok: false, error }`, la forma que los
  formularios ya saben pintar, y lo escrito se queda (`conservarFormulario`).
  NUNCA reintenta sola: ver `fallo-red.ts`.
*/

type Opciones = {
  /** Entrar, buscar…: repetirlo no duplica nada. */
  lectura?: boolean
  /** Qué comprobar si la red se corta a medias, cuando se puede decir mejor. */
  comprobar?: string
}

export type ResultadoFallo = { ok: false; error: string; fallo: FalloAccion }

const hayConexion = () => typeof navigator === 'undefined' || navigator.onLine !== false

export async function conRed<T>(accion: () => Promise<T>, { lectura, comprobar }: Opciones = {}): Promise<T | ResultadoFallo> {
  const habia = hayConexion()
  try {
    return await accion()
  } catch (error) {
    const fallo = clasificarFallo(error, habia)
    if (fallo === 'next') throw error
    console.error('[acción]', fallo, error)
    const dudoso = fallo === 'sin-confirmar' || fallo === 'servidor'
    return { ok: false, error: (dudoso && comprobar) || textoDelFallo(fallo, lectura), fallo }
  }
}

export function protegerAccion<S extends { error?: string }, D>(
  accion: (previo: S, datos: D) => Promise<S>,
  opciones?: Opciones,
): (previo: S, datos: D) => Promise<S> {
  return async (previo, datos) => {
    const resultado = await conRed(() => accion(previo, datos), opciones)
    // `undefined`: la acción redirigió.
    if (resultado?.error) conservarFormulario()
    else hasta = 0
    return resultado as S
  }
}

/*
  React VACÍA los campos de un `<form action>` al terminar la acción, también
  si devolvió un error. Ese vaciado es un `reset` corriente y se puede anular:
  tras un fallo, quien escribió diez campos no los vuelve a escribir.
*/
const MARGEN_MS = 4000
let hasta = 0

function conservarFormulario() {
  hasta = Date.now() + MARGEN_MS
}

/** El escuchador que lo cumple; lo instala `instrumentation-client.ts`. */
export function alVaciarFormulario(evento: Event) {
  if (Date.now() < hasta) evento.preventDefault()
}
