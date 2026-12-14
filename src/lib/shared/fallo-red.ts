/*
  ¿POR QUÉ FALLÓ UNA ACCIÓN?  ·  14/12/2026 (puro y probado)
  ---------------------------------------------------------------------------
  Sin señal, la petición de una server action lanza un error: hasta hoy
  tumbaba la pantalla entera y se perdía lo escrito. Aquí se decide qué pasó
  para decirlo con palabras. Lo importante es no mentir:

    · `sin-enviar`     no había conexión al pulsar: no salió del teléfono.
    · `sin-confirmar`  la red se cortó A MEDIAS. Puede que el servidor SÍ lo
      guardara y la respuesta se perdiera: por eso nunca se repite sola (dos
      ventas, dos renovaciones).
    · `version`        la app lleva abierta desde antes de una actualización.
    · `servidor`       contestó con un error.
    · `next`           redirecciones y demás señales de Next: NO son fallos y
      hay que dejarlas pasar.
*/

export type FalloAccion = 'next' | 'sin-enviar' | 'sin-confirmar' | 'version' | 'servidor'

export function clasificarFallo(error: unknown, habiaConexion: boolean): FalloAccion {
  const digest = (error as { digest?: unknown } | null)?.digest
  if (typeof digest === 'string' && digest.startsWith('NEXT_')) return 'next'

  const nombre = (error as { name?: unknown } | null)?.name
  const mensaje = error instanceof Error ? error.message : ''
  if (nombre === 'UnrecognizedActionError' || /was not found on the server/i.test(mensaje)) return 'version'

  // Chrome «Failed to fetch» / «network error», Safari «Load failed», Firefox «NetworkError…».
  const deRed =
    error instanceof TypeError && /fetch|network|load failed|connection|internet/i.test(mensaje)
  if (deRed) return habiaConexion ? 'sin-confirmar' : 'sin-enviar'
  return 'servidor'
}

/** `lectura`: entrar, buscar… repetirlo no duplica nada. */
export function textoDelFallo(fallo: FalloAccion, lectura = false): string {
  if (fallo === 'sin-enviar') {
    return 'No hay conexión a internet, así que no se envió nada. Lo que escribiste sigue aquí: inténtalo cuando vuelva la señal.'
  }
  if (fallo === 'version') {
    return 'ORUM se actualizó mientras tenías esta página abierta. Recárgala y vuelve a intentarlo.'
  }
  if (lectura) {
    return fallo === 'sin-confirmar'
      ? 'Se cortó la conexión. Revisa tu internet e inténtalo de nuevo.'
      : 'No pudimos completarlo. Inténtalo de nuevo en un momento.'
  }
  if (fallo === 'sin-confirmar') {
    return 'Se cortó la conexión a medias y no sabemos si se guardó. Compruébalo antes de repetirlo.'
  }
  return 'No pudimos completarlo. Inténtalo de nuevo en un momento; si sigue igual, compruébalo antes de repetirlo.'
}
