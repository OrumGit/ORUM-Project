/*
  POR QUÉ NO SE PUDO ACTIVAR LOS AVISOS  ·  (10/12/2026)
  ---------------------------------------------------------------------------
  Primer reporte desde un ORDENADOR: «Tu teléfono no dejó activar los avisos
  (código A3)». Dos cosas mal: decía «teléfono» en un PC, y A3 juntaba
  causas que se arreglan de formas distintas. El permiso estaba dado; lo
  que falló fue `pushManager.subscribe`, y el nombre del error dice por qué:

    · AbortError («push service error», «Registration failed»): el
      navegador no llegó a su servicio de avisos. En Brave pasa siempre que
      no se active «Usar los servicios de Google para la mensajería push»;
      en los demás, una VPN, un antivirus o una red de trabajo que lo bloquea.
    · NotAllowedError: el permiso, en realidad, está bloqueado.
    · InvalidStateError: ya había una suscripción hecha con OTRA llave; se
      borra y se vuelve a intentar sola (no hace falta decir nada).

  Aquí solo la clasificación y los textos (puros y probados); quien llama
  al navegador es `components/avisos/push-cliente.ts`.
*/

export type MotivoFallo =
  | 'no-soportado' // el navegador no tiene avisos (iPhone sin la app instalada)
  | 'denegado' // el permiso está rechazado
  | 'cerrado' // se cerró la pregunta del permiso sin elegir
  | 'sin-llave' // falta NEXT_PUBLIC_VAPID_PUBLIC_KEY en la compilación
  | 'sin-sw' // no terminó de cargar la pieza que recibe los avisos
  | 'servicio-push' // el navegador no llegó a su servicio de avisos
  | 'fallo' // otra cosa

/** Lo que importa del aparato para decir el texto correcto. */
export type Aparato = {
  /** iPhone o Android: «tu teléfono»; si no, «este navegador». */
  telefono: boolean
  /** Brave trae el servicio de avisos apagado de fábrica. */
  brave: boolean
}

/** Qué hacer con el error de `pushManager.subscribe`. */
export type CausaSuscripcion = 'servicio-push' | 'bloqueado' | 'llave-distinta' | 'otro'

export function causaDelError(nombre: string | undefined, mensaje: string | undefined): CausaSuscripcion {
  if (nombre === 'NotAllowedError') return 'bloqueado'
  if (nombre === 'InvalidStateError') return 'llave-distinta'
  if (nombre === 'AbortError' || /push service|registration failed/i.test(mensaje ?? '')) return 'servicio-push'
  return 'otro'
}

/** El motivo que se le cuenta a la persona, según la causa. */
export function motivoDeLaCausa(causa: CausaSuscripcion): MotivoFallo {
  if (causa === 'bloqueado') return 'denegado'
  if (causa === 'servicio-push') return 'servicio-push'
  return 'fallo'
}

/** Un nombre de error que se puede enseñar: solo letras, corto. */
function detalleLegible(detalle: string | undefined): string {
  const limpio = (detalle ?? '').replace(/[^A-Za-z]/g, '').slice(0, 30)
  return limpio ? ` · ${limpio}` : ''
}

export function textoDelFallo(motivo: MotivoFallo, aparato: Aparato, detalle?: string): string {
  const quien = aparato.telefono ? 'Tu teléfono' : 'Este navegador'
  switch (motivo) {
    case 'no-soportado':
      return aparato.telefono
        ? 'Este navegador no puede recibir avisos. En el iPhone, abre ORUM desde el icono de tu pantalla de inicio.'
        : 'Este navegador no puede recibir avisos. Prueba con Chrome, Edge o Firefox.'
    case 'denegado':
      return aparato.telefono
        ? 'Tu teléfono tiene los avisos de ORUM bloqueados. Actívalos en Ajustes → Notificaciones → ORUM.'
        : 'Este navegador tiene los avisos de ORUM bloqueados. Toca el candado junto a la dirección, busca «Notificaciones» y elige «Permitir».'
    case 'cerrado':
      return `No elegiste «Permitir». Vuelve a intentarlo y acepta cuando ${aparato.telefono ? 'el teléfono' : 'el navegador'} pregunte.`
    case 'sin-llave':
      return 'Los avisos aún no están listos en ORUM (código A1). Avísanos.'
    case 'sin-sw':
      return aparato.telefono
        ? 'La app no terminó de cargar (código A2). Ciérrala del todo, ábrela otra vez e inténtalo.'
        : 'La página no terminó de cargar (código A2). Recárgala e inténtalo de nuevo.'
    case 'servicio-push':
      if (aparato.brave) {
        return 'Brave trae los avisos apagados (código A3-S). En Configuración → Privacidad y seguridad, activa «Usar los servicios de Google para la mensajería push», reinicia Brave e inténtalo de nuevo.'
      }
      return aparato.telefono
        ? 'Tu teléfono no pudo conectarse con su servicio de avisos (código A3-S). Revisa tu conexión e inténtalo de nuevo.'
        : 'Este navegador no pudo conectarse con su servicio de avisos (código A3-S). Si usas una VPN, un antivirus o una red de trabajo, pruébalo sin ellos o desde Chrome o Edge.'
    case 'fallo':
      return `${quien} no dejó activar los avisos (código A3${detalleLegible(detalle)}). Inténtalo de nuevo; si sigue, avísanos con este código.`
  }
}
