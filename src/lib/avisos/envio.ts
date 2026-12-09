import 'server-only'

import { sendNotification, setVapidDetails, WebPushError } from 'web-push'

/*
  ENVIAR UN AVISO A UN TELÉFONO  ·  09/12/2026
  ---------------------------------------------------------------------------
  Con `web-push` (cifra y firma cada aviso como lo piden Apple, Google y
  Mozilla). Las llaves VAPID se crean UNA vez y viven en Vercel:

    NEXT_PUBLIC_VAPID_PUBLIC_KEY   la pública (también la usa el navegador)
    VAPID_PRIVATE_KEY              la privada (solo el servidor)
    VAPID_SUBJECT                  mailto:… o https://cluborum.com
                                   (Apple rechaza un `https://localhost`)

  Si cambian, TODAS las suscripciones dejan de servir: no se cambian.

  Un 404 o un 410 del servicio de avisos = esa suscripción ya no existe (el
  socio borró la app o retiró el permiso): quien llama la borra.
*/

export type CargaAviso = {
  titulo: string
  cuerpo: string
  /** Adónde lleva al tocarlo (la ficha del comercio). */
  url: string
  /** Para anotar «tocado» sin enseñar ningún id. */
  clave: string
}

export type DestinoAviso = { endpoint: string; p256dh: string; auth: string }

export type ResultadoEnvio = 'ok' | 'caducada' | 'fallo'

let configurado = false

export function llavesAvisos(): { publica: string; privada: string; sujeto: string } | null {
  const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim()
  const privada = process.env.VAPID_PRIVATE_KEY?.trim()
  const sujeto = process.env.VAPID_SUBJECT?.trim() || 'https://cluborum.com'
  return publica && privada ? { publica, privada, sujeto } : null
}

function configurar(): boolean {
  if (configurado) return true
  const llaves = llavesAvisos()
  if (!llaves) return false
  setVapidDetails(llaves.sujeto, llaves.publica, llaves.privada)
  configurado = true
  return true
}

/** ¿Están las llaves puestas en Vercel? */
export function avisosConfigurados(): boolean {
  return llavesAvisos() !== null
}

export async function enviarAviso(destino: DestinoAviso, carga: CargaAviso): Promise<ResultadoEnvio> {
  if (!configurar()) return 'fallo'
  try {
    await sendNotification(
      { endpoint: destino.endpoint, keys: { p256dh: destino.p256dh, auth: destino.auth } },
      JSON.stringify(carga),
      {
        // Un beneficio de la tarde no sirve a medianoche: si el teléfono está
        // apagado más de una hora, el aviso se descarta.
        TTL: 60 * 60,
        // En Apple, `high` = se entrega ya; `normal` puede esperar a que el
        // teléfono se despierte por otra cosa.
        urgency: 'high',
      },
    )
    return 'ok'
  } catch (error) {
    if (error instanceof WebPushError && (error.statusCode === 404 || error.statusCode === 410)) {
      return 'caducada'
    }
    // Sin el correo ni la dirección: solo el código y el servicio.
    const codigo = error instanceof WebPushError ? error.statusCode : 'sin código'
    let servicio = 'desconocido'
    try {
      servicio = new URL(destino.endpoint).host
    } catch {}
    console.error(`[avisos] no se pudo enviar (${codigo}, ${servicio})`)
    return 'fallo'
  }
}

/** ¿Parece una suscripción de verdad? (https, de un tamaño razonable). */
export function suscripcionValida(s: { endpoint?: unknown; p256dh?: unknown; auth?: unknown }): s is DestinoAviso {
  if (typeof s.endpoint !== 'string' || typeof s.p256dh !== 'string' || typeof s.auth !== 'string') return false
  if (s.endpoint.length > 1000 || s.p256dh.length > 200 || s.auth.length > 100) return false
  if (!/^[A-Za-z0-9_-]+=*$/.test(s.p256dh) || !/^[A-Za-z0-9_-]+=*$/.test(s.auth)) return false
  try {
    return new URL(s.endpoint).protocol === 'https:'
  } catch {
    return false
  }
}
