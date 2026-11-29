'use server'

import {
  CAMPO_ABIERTO_EN,
  CAMPO_TRAMPA,
  pareceAutomatico,
  validarSolicitudAliado,
  type CampoSolicitud,
  type EntradaSolicitudAliado,
  type SolicitudAliadoState,
} from '@/lib/aliados/solicitud-aliado'
import { cupoDeSolicitudAliado, ipDelCliente, type TopeSolicitudAliado } from '@/lib/auth/limitador'
import { ERROR_TURNSTILE, verificarTurnstileDeFormulario } from '@/lib/auth/turnstile-request'
import { enviarCorreoSolicitudAliado } from '@/lib/correo/correo'
import { guardarSolicitudAliado, marcarSolicitudEnviada } from '@/lib/aliados/solicitud-datos'

/*
  Lo que ve quien se topa con cada tope. Son causas distintas: el de la conexión
  se alivia esperando un rato; el del día entero, solo escribiendo por WhatsApp.
*/
const MENSAJE_TOPE: Record<TopeSolicitudAliado, string> = {
  ip: 'Ya recibimos varias solicitudes desde tu conexión hace poco. Espera un rato e inténtalo de nuevo, o escríbenos por WhatsApp.',
  global:
    'Hoy este formulario ya recibió muchas solicitudes y no podemos enviar más. Escríbenos por WhatsApp y te atendemos enseguida.',
}

function leer(formData: FormData, campo: CampoSolicitud): string {
  return String(formData.get(campo) ?? '')
}

function leerEntrada(formData: FormData): EntradaSolicitudAliado {
  return {
    nombreComercio: leer(formData, 'nombreComercio'),
    nombreContacto: leer(formData, 'nombreContacto'),
    cargo: leer(formData, 'cargo'),
    telefono: leer(formData, 'telefono'),
    correo: leer(formData, 'correo'),
    ciudad: leer(formData, 'ciudad'),
    direccion: leer(formData, 'direccion'),
    categoria: leer(formData, 'categoria'),
    descripcion: leer(formData, 'descripcion'),
    enlace: leer(formData, 'enlace'),
  }
}

/**
 * Recibe la solicitud de un comercio que quiere aliarse y la envía por correo.
 *
 * NO ES «BEST-EFFORT», y esa es la diferencia deliberada con
 * `enviarCorreoInvitacion`: aquel se traga los fallos porque el registro del
 * miembro ya se completó y el correo es un extra. Aquí el correo ES la
 * solicitud — si se pierde en silencio, se pierde un comercio aliado y nadie
 * se entera nunca. Por eso `enviarCorreoSolicitudAliado` lanza y esto devuelve
 * el error a la pantalla, con la salida por WhatsApp que pinta el formulario.
 */
export async function enviarSolicitudAliado(
  _previo: SolicitudAliadoState,
  formData: FormData,
): Promise<SolicitudAliadoState> {
  const valores = leerEntrada(formData)
  const aceptaTerminos = formData.get('aceptaTerminos') === 'true'

  const trampa = String(formData.get(CAMPO_TRAMPA) ?? '')

  /*
    El campo trampa relleno solo puede ser obra de un programa: ninguna persona
    lo ve ni puede enfocarlo. Se responde «ok» sin enviar nada. Decirle al
    robot que lo detectamos solo le enseña a esquivarlo la próxima vez.
  */
  if (trampa.trim() !== '') return { ok: true }

  const crudoAbiertoEn = Number(formData.get(CAMPO_ABIERTO_EN))
  const abiertoEn = Number.isFinite(crudoAbiertoEn) ? crudoAbiertoEn : null

  /*
    La otra mitad —haber tardado menos del mínimo— SÍ se cuenta como error
    visible, no como éxito falso. Es la rama que un humano podría pisar (una
    pestaña restaurada, un autocompletado agresivo), y devolverle «enviado»
    cuando no se envió nada es justo la pérdida silenciosa que este formulario
    no puede permitirse.
  */
  if (pareceAutomatico('', abiertoEn, Date.now())) {
    return {
      error: 'No pudimos verificar el envío. Espera un momento e inténtalo otra vez.',
      valores,
      aceptaTerminos,
    }
  }

  /*
    Se valida EN SERVIDOR aunque el navegador ya haya validado: el `FormData`
    lo puede componer cualquiera a mano, y el `<select>` no limita nada fuera
    del navegador.
  */
  const resultado = validarSolicitudAliado(valores)
  if (!resultado.ok) return { errores: resultado.errores, valores, aceptaTerminos }

  /*
    La casilla no es un campo del comercio —no va al correo de la solicitud—,
    así que se comprueba aparte y como error de página, igual que el «elige al
    menos un portal» de anuncios: no es un dato inválido, es un permiso que
    falta.
  */
  if (!aceptaTerminos) {
    return {
      error:
        'Debes aceptar los Términos y condiciones y la Política de privacidad para enviar la solicitud.',
      valores,
      aceptaTerminos,
    }
  }

  /*
    Turnstile va DESPUÉS de las validaciones, no antes: un token solo se puede
    comprobar una vez, y un formulario mal rellenado no debería gastarlo. Y va
    ANTES del tope: sin token no se llega a consumir cupo, así que un robot no
    puede agotar el techo diario de solicitudes sin resolver el desafío.
    El widget pide token nuevo tras cada respuesta (ver `reiniciarAl`).
  */
  const captcha = await verificarTurnstileDeFormulario(formData)
  if (!captcha.valido) {
    return { error: ERROR_TURNSTILE, valores, aceptaTerminos }
  }

  /*
    El tope va DESPUÉS de las validaciones: un formulario mal rellenado no gasta
    cupo, solo el que de verdad va a enviar un correo. Y el rechazo es visible
    (no un «ok» falso): quien llega aquí pasó el campo trampa y el tiempo mínimo,
    puede ser una persona, y perder su solicitud en silencio es justo lo que este
    formulario no se permite.
  */
  const tope = await cupoDeSolicitudAliado(await ipDelCliente())
  if (tope) {
    return {
      error: MENSAJE_TOPE[tope],
      valores,
      aceptaTerminos,
    }
  }

  /*
    La copia va ANTES del correo. Si el correo falla, la solicitud ya quedó
    guardada y el equipo puede recuperarla de la tabla. Si la tabla falla,
    `guardarSolicitudAliado` devuelve null y el correo se envía igual: el
    correo sigue siendo el canal que avisa.
  */
  const id = await guardarSolicitudAliado(resultado.datos)

  try {
    await enviarCorreoSolicitudAliado(resultado.datos)
  } catch (err) {
    console.error('[aliados] falló el envío de la solicitud', err)
    return {
      error:
        'No pudimos enviar tu solicitud en este momento. Inténtalo de nuevo o escríbenos por WhatsApp.',
      valores,
    }
  }

  if (id !== null) await marcarSolicitudEnviada(id)

  return { ok: true }
}
