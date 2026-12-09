'use client'

import { esAndroid, esIOS, esStandalone } from '@/components/pwa/instalable'
import type { PermisoAvisos } from '@/lib/avisos/pregunta'
import type { DatosSuscripcion } from '@/app/miembros/(portal)/avisos-actions'

/*
  LOS AVISOS EN EL TELÉFONO  ·  09/12/2026
  ---------------------------------------------------------------------------
  Lo que solo puede hacer el navegador: saber si el teléfono admite avisos,
  pedir el permiso y suscribirse con la llave pública de ORUM. El servidor
  guarda la suscripción (`activarAvisos`) y es quien envía.

  Tres cosas del iPhone que mandan aquí:
    · Solo con la app INSTALADA (iOS 16.4 o más). En Safari sin instalar no
      existe `PushManager`, así que `avisosSoportados()` dice que no.
    · El permiso se pide DENTRO del toque: `suscribir()` lo pide en su primera
      línea, antes de esperar nada, y quien la llama lo hace en el `onClick`.
    · Rechazado una vez, el sistema no lo vuelve a preguntar: solo se cambia
      en Ajustes. Por eso ORUM pregunta antes con su propia tarjeta.

  El service worker solo se registra en producción (`RegistrarSW`): en
  desarrollo todo esto dice «no disponible», y se ve en `/dev/avisos`.
*/

export function avisosSoportados(): boolean {
  if (typeof window === 'undefined') return false
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

export function permisoActual(): PermisoAvisos {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'default'
  const p = Notification.permission
  return p === 'granted' || p === 'denied' ? p : 'default'
}

/** Un iPhone en Safari, sin la app instalada: hay que instalarla primero. */
export function faltaInstalarEnIPhone(): boolean {
  return esIOS() && !esStandalone()
}

function plataformaActual(): string {
  return esIOS() ? 'ios' : esAndroid() ? 'android' : 'otro'
}

/** El service worker ya registrado, sin esperar para siempre al que no llega. */
async function registro(): Promise<ServiceWorkerRegistration | null> {
  if (!avisosSoportados()) return null
  const listo = navigator.serviceWorker.ready
  const plazo = new Promise<null>((resolver) => setTimeout(() => resolver(null), 4_000))
  return (await Promise.race([listo, plazo])) ?? null
}

/** La suscripción de ESTE teléfono, si la hay. */
export async function suscripcionActual(): Promise<PushSubscription | null> {
  try {
    const r = await registro()
    return r ? await r.pushManager.getSubscription() : null
  } catch {
    return null
  }
}

function llavePublica(): Uint8Array<ArrayBuffer> | null {
  const texto = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim()
  if (!texto) return null
  const base64 = (texto + '='.repeat((4 - (texto.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  try {
    const binario = atob(base64)
    const bytes = new Uint8Array(new ArrayBuffer(binario.length))
    for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}

function base64url(buffer: ArrayBuffer | null): string {
  if (!buffer) return ''
  let texto = ''
  for (const b of new Uint8Array(buffer)) texto += String.fromCharCode(b)
  return btoa(texto).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export type ResultadoSuscribir =
  | { ok: true; datos: Omit<DatosSuscripcion, 'cantidad'> }
  | { ok: false; motivo: 'no-soportado' | 'denegado' | 'fallo' }

/**
 * Pide el permiso y suscribe este teléfono. Llamarla DIRECTAMENTE desde el
 * toque: en el iPhone, un permiso pedido fuera de un gesto se ignora.
 */
export async function suscribir(): Promise<ResultadoSuscribir> {
  if (!avisosSoportados()) return { ok: false, motivo: 'no-soportado' }
  // Lo primero, antes de cualquier espera: sigue dentro del gesto.
  const permiso = await Notification.requestPermission()
  if (permiso !== 'granted') return { ok: false, motivo: permiso === 'denied' ? 'denegado' : 'fallo' }

  const llave = llavePublica()
  const r = await registro()
  if (!llave || !r) return { ok: false, motivo: 'no-soportado' }
  try {
    const sub =
      (await r.pushManager.getSubscription()) ??
      (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llave }))
    return {
      ok: true,
      datos: {
        endpoint: sub.endpoint,
        p256dh: base64url(sub.getKey('p256dh')),
        auth: base64url(sub.getKey('auth')),
        plataforma: plataformaActual(),
      },
    }
  } catch (e) {
    console.error('[avisos] no se pudo suscribir el teléfono:', (e as Error)?.message)
    return { ok: false, motivo: 'fallo' }
  }
}

/** Al apagarlos: el teléfono también olvida su suscripción. */
export async function cancelarSuscripcion(): Promise<void> {
  try {
    await (await suscripcionActual())?.unsubscribe()
  } catch {}
}

/* Las visitas al Inicio, para no preguntar la primera vez que abre la app. */
const CLAVE_VISITAS = 'orum-avisos-visitas'

export function leerTextoVisitas(): string | null {
  try {
    return localStorage.getItem(CLAVE_VISITAS)
  } catch {
    return null
  }
}

export function guardarTextoVisitas(texto: string): void {
  try {
    localStorage.setItem(CLAVE_VISITAS, texto)
  } catch {}
}

/* La cabecera pide abrir la ventana «Avisos», que vive fuera de ella (un
   `<dialog>` dentro de la cabecera negra heredaría su tema). */
export const EVENTO_ABRIR_AVISOS = 'orum:abrir-avisos'

export function pedirVentanaAvisos(): void {
  window.dispatchEvent(new Event(EVENTO_ABRIR_AVISOS))
}
