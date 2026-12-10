'use client'

import { esAndroid, esIOS, esStandalone } from '@/components/pwa/instalable'
import type { PermisoAvisos } from '@/lib/avisos/pregunta'
import { activarAvisos, type DatosSuscripcion } from '@/app/miembros/(portal)/avisos-actions'
import type { CantidadAvisos } from '@/lib/avisos/tramos'
import {
  causaDelError,
  motivoDeLaCausa,
  textoDelFallo as textoSegunAparato,
  type Aparato,
  type MotivoFallo,
} from '@/lib/avisos/fallo-suscripcion'

export type { MotivoFallo }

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

/**
 * ¿Es un teléfono (o una tableta)? Los avisos son SOLO del teléfono
 * (10/12/2026, encargo del propietario tras ver el error en un PC: «avisos
 * solo en el teléfono; en el ordenador no se ofrecen»). En un ordenador no se
 * pregunta, no se ofrecen los ajustes ni se suscribe nada.
 */
export function esTelefono(): boolean {
  return esIOS() || esAndroid()
}

/** Avisos posibles AQUÍ: un teléfono cuyo navegador (o app) los admite. */
export function avisosEnEsteAparato(): boolean {
  return esTelefono() && avisosSoportados()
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

/**
 * El service worker, sin esperar para siempre al que no llega. Si todavía no
 * se había registrado (`RegistrarSW` espera a `load`, y quien toca la campana
 * enseguida llega antes), lo registra aquí mismo.
 */
async function registro(plazoMs = 4_000): Promise<ServiceWorkerRegistration | null> {
  if (!avisosSoportados()) return null
  try {
    const existente = await navigator.serviceWorker.getRegistration('/')
    if (!existente && process.env.NODE_ENV === 'production') {
      await navigator.serviceWorker.register('/sw.js', { scope: '/' })
    }
  } catch (e) {
    console.error('[avisos] no se pudo registrar el service worker:', (e as Error)?.message)
  }
  const listo = navigator.serviceWorker.ready
  const plazo = new Promise<null>((resolver) => setTimeout(() => resolver(null), plazoMs))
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
  | { ok: false; motivo: MotivoFallo; detalle?: string }

/** Teléfono u ordenador, y si es Brave: cambia el texto del problema. */
function aparatoActual(): Aparato {
  return {
    telefono: esIOS() || esAndroid(),
    brave: typeof navigator !== 'undefined' && 'brave' in navigator,
  }
}

/**
 * Por qué no se pudo, dicho a la persona y con lo que puede hacer. Cada
 * motivo se DICE: el primer intento en un teléfono real dejaba el
 * interruptor apagado sin una palabra. Los textos, en
 * `lib/avisos/fallo-suscripcion.ts`.
 */
export function textoDelFallo(motivo: MotivoFallo, detalle?: string): string {
  return textoSegunAparato(motivo, aparatoActual(), detalle)
}

/**
 * Pide el permiso y suscribe este teléfono. Llamarla DIRECTAMENTE desde el
 * toque: en el iPhone, un permiso pedido fuera de un gesto se ignora.
 */
export async function suscribir(): Promise<ResultadoSuscribir> {
  if (!avisosEnEsteAparato()) return { ok: false, motivo: 'no-soportado' }
  // Lo primero, antes de cualquier espera: sigue dentro del gesto.
  const permiso = await Notification.requestPermission()
  if (permiso !== 'granted') return { ok: false, motivo: permiso === 'denied' ? 'denegado' : 'cerrado' }

  const llave = llavePublica()
  if (!llave) return { ok: false, motivo: 'sin-llave' }
  const r = await registro(10_000)
  if (!r) return { ok: false, motivo: 'sin-sw' }
  const datosDe = (sub: PushSubscription) => ({
    endpoint: sub.endpoint,
    p256dh: base64url(sub.getKey('p256dh')),
    auth: base64url(sub.getKey('auth')),
    plataforma: plataformaActual(),
  })

  try {
    const sub =
      (await r.pushManager.getSubscription()) ??
      (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llave }))
    return { ok: true, datos: datosDe(sub) }
  } catch (e) {
    const error = e as Error | undefined
    console.error('[avisos] no se pudo suscribir:', error?.name, error?.message)
    const causa = causaDelError(error?.name, error?.message)
    // Una suscripción vieja hecha con OTRA llave: se borra y se vuelve a
    // intentar, sin molestar a nadie.
    if (causa === 'llave-distinta') {
      try {
        await (await r.pushManager.getSubscription())?.unsubscribe()
        const sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llave })
        return { ok: true, datos: datosDe(sub) }
      } catch (e2) {
        const error2 = e2 as Error | undefined
        console.error('[avisos] tampoco al reintentar:', error2?.name, error2?.message)
        return { ok: false, motivo: motivoDeLaCausa(causaDelError(error2?.name, error2?.message)), detalle: error2?.name }
      }
    }
    return { ok: false, motivo: motivoDeLaCausa(causa), detalle: error?.name }
  }
}

/**
 * Todo el encendido en un paso: el permiso del teléfono, la suscripción y
 * guardarla en ORUM. Devuelve el texto del problema, o `null` si quedó listo.
 * Como `suscribir`, se llama DIRECTAMENTE desde el toque.
 */
export async function activarEnEsteTelefono(
  cantidad: CantidadAvisos,
): Promise<{ ok: true } | { ok: false; motivo: MotivoFallo | 'servidor'; texto: string }> {
  const r = await suscribir()
  if (!r.ok) return { ok: false, motivo: r.motivo, texto: textoDelFallo(r.motivo, r.detalle) }
  try {
    const guardado = await activarAvisos({ ...r.datos, cantidad })
    return guardado.ok ? { ok: true } : { ok: false, motivo: 'servidor', texto: guardado.error }
  } catch {
    return { ok: false, motivo: 'servidor', texto: 'No pudimos guardar tus avisos. Revisa tu conexión e inténtalo de nuevo.' }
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

/**
 * Abre la ventana. Se llama desde el TOQUE que la pide (Configuración, el menú, la bandeja), y el evento se
 * atiende en el acto (es síncrono): la ventana puede pedir el permiso del
 * teléfono sin salirse del gesto.
 */
export function pedirVentanaAvisos(): void {
  window.dispatchEvent(new Event(EVENTO_ABRIR_AVISOS))
}
