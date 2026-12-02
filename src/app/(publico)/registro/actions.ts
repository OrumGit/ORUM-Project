'use server'

import { urlBaseSitio } from '@/lib/auth/activacion'
import { correoYaRegistrado } from '@/lib/auth/correo-registrado'
import { motivoParaRechazar } from '@/lib/auth/contrasena-nueva'
import { palabrasDeContexto } from '@/lib/auth/contrasena-segura'
import {
  validarEntradaRegistro,
  type EntradaRegistro,
  type ErroresRegistro,
} from '@/lib/auth/registro-entrada'
import {
  construirCorreoConfirmacionRegistro,
  construirCorreoCuentaExistente,
  enlaceConfirmacionRegistro,
} from '@/lib/auth/registro-correo'
import { cupoDeRegistro, ERROR_LIMITE_REGISTRO } from '@/lib/auth/limitador'
import { ERROR_TURNSTILE, verificarTurnstileDeFormulario } from '@/lib/auth/turnstile-request'
import { enviarCorreoConResultado } from '@/lib/correo/correo'
import { createAdminClient } from '@/lib/supabase/admin'
import { registrosReemplazables } from '@/lib/auth/registro-reintento'

export type RegistroState = {
  ok: boolean
  mensaje?: string
  errores?: ErroresRegistro
  /**
   * El correo al que se mandó el código, para el paso «Tu correo». Es el que
   * la persona acaba de escribir; se devuelve igual exista o no la cuenta.
   */
  correo?: string
}

/**
 * Versión de los términos que la persona acepta. Debe coincidir con el
 * documento legal publicado; cámbiala cuando cambie el texto.
 */
const TERMINOS_VERSION = '2026-11'

/**
 * Mismo mensaje para un correo nuevo y para uno que ya existe (anti-
 * enumeración, plan §3.3): nunca se revela si la cuenta existía.
 */
const MENSAJE_REVISA =
  'Revisa tu correo: te enviamos un enlace para confirmarlo y continuar con el pago.'

const ERROR_GENERICO = 'No pudimos crear tu registro. Inténtalo de nuevo en un momento.'

/**
 * Cuenta que ya existe (correo, cédula o celular). Se dice claramente, sin pasar
 * al paso del código: así nadie espera un correo que no llegará. Decisión del
 * propietario (02/12/2026), por encima de la anti-enumeración del plan §3.3.
 */
const MENSAJE_CORREO_EXISTE = 'Ya existe una cuenta con este correo. Inicia sesión o recupera tu contraseña.'
const MENSAJE_CEDULA_EXISTE = 'Ya existe un socio con esta cédula.'
const MENSAJE_TELEFONO_EXISTE = 'Ya existe un socio con este celular.'

function cuentaExistente(errores: ErroresRegistro): RegistroState {
  return {
    ok: false,
    mensaje: 'Ya existe una cuenta con estos datos. Revisa los campos marcados o inicia sesión.',
    errores,
  }
}

function leerEntrada(formData: FormData): EntradaRegistro {
  const leer = (campo: string) => String(formData.get(campo) ?? '')
  return {
    nombres: leer('nombres'),
    apellidos: leer('apellidos'),
    cedula: leer('cedula'),
    correo: leer('correo'),
    telefono: leer('telefono'),
    ciudadId: leer('ciudad_id'),
    direccion: leer('direccion'),
    contrasena: leer('contrasena'),
    // «Repítela» solo cuenta si el formulario la trae.
    confirmar: formData.has('confirmar') ? leer('confirmar') : undefined,
    planId: leer('plan_id'),
    terminosAceptados: leer('terminos') === 'on',
  }
}

/**
 * Registro público de una persona que quiere pagar su membresía.
 *
 * Orden (plan §10 y §11):
 * 1. Turnstile y validación de todos los campos en el servidor.
 * 2. Contraseña contra filtraciones, plan vigente y correo/cédula sin usar.
 * 3. Usuario de autenticación SIN confirmar, con la contraseña (sin ficha ni número).
 * 4. Registro pendiente en `registros_pendientes`.
 * 5. Correo de confirmación. Si no sale, se deshace todo para poder reintentar.
 *
 * El pago no se abre aquí: lo decide `puedeAbrirPago` cuando el correo esté confirmado.
 */
export async function iniciarRegistro(
  _previo: RegistroState,
  formData: FormData,
): Promise<RegistroState> {
  const turnstile = await verificarTurnstileDeFormulario(formData)
  if (!turnstile.valido) return { ok: false, mensaje: ERROR_TURNSTILE }

  const validacion = validarEntradaRegistro(leerEntrada(formData))
  if (!validacion.ok) {
    return { ok: false, mensaje: 'Revisa los campos marcados.', errores: validacion.errores }
  }
  const datos = validacion.datos

  // Cada registro crea una cuenta y manda un correo: por IP, por correo y al día.
  if (!(await cupoDeRegistro(datos.correo))) return { ok: false, mensaje: ERROR_LIMITE_REGISTRO }

  const admin = createAdminClient()

  // La ciudad tiene que existir: el formulario solo ofrece las de la tabla, pero
  // el servidor no se fía del cliente.
  const { data: ciudad, error: errCiudad } = await admin
    .from('ciudades')
    .select('id')
    .eq('id', datos.ciudadId)
    .maybeSingle()
  if (errCiudad) return { ok: false, mensaje: ERROR_GENERICO }
  if (!ciudad) return { ok: false, mensaje: 'Revisa los campos marcados.', errores: { ciudadId: 'Elige una ciudad de la lista.' } }

  // Contraseña: también contra las filtradas (la comprobación de forma ya está en la validación).
  const contexto = palabrasDeContexto([datos.nombres, datos.apellidos, datos.cedula, datos.correo])
  const filtrada = await motivoParaRechazar(datos.contrasena, contexto)
  if (filtrada) return { ok: false, mensaje: 'Revisa los campos marcados.', errores: { contrasena: filtrada } }

  // El plan tiene que existir y estar activo.
  const { data: plan, error: errPlan } = await admin
    .from('planes_membresia')
    .select('id')
    .eq('id', datos.planId)
    .eq('activo', true)
    .is('deleted_at', null)
    .maybeSingle()
  if (errPlan) return { ok: false, mensaje: ERROR_GENERICO }
  if (!plan) return { ok: false, mensaje: 'Revisa los campos marcados.', errores: { planId: 'Ese plan ya no está disponible.' } }

  // Un intento anterior que no llegó a nada (correo sin confirmar, sin ficha
  // ni pago) con esta cédula o este correo se REEMPLAZA: sin esto, quien
  // volvía a «Tus datos» a corregir el correo quedaba atascado.
  if (!(await reemplazarIntentosAnteriores(admin, datos.correo, datos.cedula))) {
    return { ok: false, mensaje: ERROR_GENERICO }
  }

  // Correo ya usado: se responde igual, sin crear nada.
  const correoOcupado = await correoYaRegistrado(admin, datos.correo)
  if (correoOcupado === null) return { ok: false, mensaje: ERROR_GENERICO }
  if (correoOcupado) {
    await avisarCuentaExistente(datos.correo)
    return cuentaExistente({ correo: MENSAJE_CORREO_EXISTE })
  }

  // Cédula de un socio ya existente: no se crea nada, y se dice por qué.
  const { data: miembro, error: errMiembro } = await admin
    .from('miembros')
    .select('id')
    .eq('cedula', datos.cedula)
    .is('deleted_at', null)
    .maybeSingle()
  if (errMiembro) return { ok: false, mensaje: ERROR_GENERICO }
  if (miembro) return cuentaExistente({ cedula: MENSAJE_CEDULA_EXISTE })

  // Celular de un socio o de un registro ya completado: mismo trato que la cédula.
  // (Un registro pendiente con el mismo celular no bloquea: puede ser un intento
  // a medias de la misma persona, y `reemplazarIntentosAnteriores` lo limpia.)
  const { data: telefonoSocio, error: errTelefonoSocio } = await admin
    .from('miembros')
    .select('id')
    .eq('telefono', datos.telefono ?? '')
    .is('deleted_at', null)
    .limit(1)
    .maybeSingle()
  if (errTelefonoSocio) return { ok: false, mensaje: ERROR_GENERICO }
  if (telefonoSocio) return cuentaExistente({ telefono: MENSAJE_TELEFONO_EXISTE })

  const { data: telefonoCompletado, error: errTelefonoRegistro } = await admin
    .from('registros_pendientes')
    .select('id')
    .eq('telefono', datos.telefono ?? '')
    .eq('estado', 'completado')
    .limit(1)
    .maybeSingle()
  if (errTelefonoRegistro) return { ok: false, mensaje: ERROR_GENERICO }
  if (telefonoCompletado) return cuentaExistente({ telefono: MENSAJE_TELEFONO_EXISTE })

  // Usuario de autenticación sin confirmar. generateLink NO envía correo.
  const { data: generado, error: errUsuario } = await admin.auth.admin.generateLink({
    type: 'signup',
    email: datos.correo,
    password: datos.contrasena,
  })
  const usuario = generado?.user
  const tokenHash = generado?.properties?.hashed_token
  if (errUsuario || !usuario || !tokenHash) {
    // Si ya existe la cuenta, se responde igual.
    if (errUsuario?.message?.toLowerCase().includes('already')) {
      await avisarCuentaExistente(datos.correo)
      return cuentaExistente({ correo: MENSAJE_CORREO_EXISTE })
    }
    return { ok: false, mensaje: ERROR_GENERICO }
  }

  const { error: errRegistro } = await admin.from('registros_pendientes').insert({
    auth_user_id: usuario.id,
    plan_id: datos.planId,
    nombres: datos.nombres,
    apellidos: datos.apellidos,
    cedula: datos.cedula,
    correo: datos.correo,
    telefono: datos.telefono,
    ciudad_id: datos.ciudadId,
    direccion: datos.direccion,
    terminos_aceptados_at: new Date().toISOString(),
    terminos_version: TERMINOS_VERSION,
    estado: 'pendiente',
  })
  if (errRegistro) {
    // Sin registro pendiente no puede haber cuenta: se borra la del paso anterior.
    await admin.auth.admin.deleteUser(usuario.id)
    // Cédula o correo ya en otro registro pendiente: mismo mensaje neutro.
    if (errRegistro.code === '23505') {
      return cuentaExistente({ correo: MENSAJE_CORREO_EXISTE })
    }
    return { ok: false, mensaje: ERROR_GENERICO }
  }

  const enlace = enlaceConfirmacionRegistro(urlBaseSitio(), tokenHash)
  const cuerpo = construirCorreoConfirmacionRegistro({
    nombre: datos.nombres,
    enlace,
    codigo: generado?.properties?.email_otp ?? null,
  })
  const enviado = await enviarCorreoConResultado({
    para: datos.correo,
    nombre: datos.nombres,
    asunto: cuerpo.asunto,
    html: cuerpo.html,
    texto: cuerpo.texto,
  })
  if (!enviado) {
    // Sin correo no hay forma de confirmar: se deshace para que pueda reintentar.
    await admin.auth.admin.deleteUser(usuario.id)
    return {
      ok: false,
      mensaje: 'No pudimos enviar el correo de confirmación. Inténtalo de nuevo en un momento.',
    }
  }

  return { ok: true, mensaje: MENSAJE_REVISA, correo: datos.correo }
}

/**
 * A quien se registra con un correo que ya tiene cuenta le llega un correo que
 * se lo dice (23/11/2026). La pantalla le responde lo mismo que a cualquiera:
 * solo el dueño del buzón se entera. Si el envío falla, no se dice nada.
 */
async function avisarCuentaExistente(correo: string): Promise<void> {
  const origen = new URL(urlBaseSitio()).origin
  const cuerpo = construirCorreoCuentaExistente({
    enlaceEntrar: `${origen}/miembros/login`,
    enlaceRecuperar: `${origen}/miembros/login/recuperar`,
  })
  await enviarCorreoConResultado({
    para: correo,
    nombre: '',
    asunto: cuerpo.asunto,
    html: cuerpo.html,
    texto: cuerpo.texto,
  })
}

/**
 * Borra los registros pendientes de esta cédula o este correo que no llegaron
 * a nada (`registrosReemplazables`). Devuelve `false` si no se pudo comprobar.
 */
async function reemplazarIntentosAnteriores(
  admin: ReturnType<typeof createAdminClient>,
  correo: string,
  cedula: string,
): Promise<boolean> {
  // Dos consultas con `.eq` (no un filtro `or` armado con texto del usuario).
  const leer = (campo: 'correo' | 'cedula', valor: string) =>
    admin
      .from('registros_pendientes')
      .select('auth_user_id, miembro_id, mp_preapproval_id')
      .eq('estado', 'pendiente')
      .eq(campo, valor)
  const [porCorreo, porCedula] = await Promise.all([leer('correo', correo), leer('cedula', cedula)])
  if (porCorreo.error || porCedula.error) return false
  const previos = [...(porCorreo.data ?? []), ...(porCedula.data ?? [])].filter(
    (r, i, todos) => todos.findIndex((o) => o.auth_user_id === r.auth_user_id) === i,
  )
  if (previos.length === 0) return true

  const revisados = await Promise.all(
    previos.map(async (r) => {
      const { data } = await admin.auth.admin.getUserById(r.auth_user_id)
      return {
        authUserId: r.auth_user_id,
        // Sin poder leer la cuenta, se trata como confirmada: no se borra.
        correoConfirmado: !data?.user || Boolean(data.user.email_confirmed_at),
        conFicha: r.miembro_id !== null,
        conPago: r.mp_preapproval_id !== null,
      }
    }),
  )
  for (const id of registrosReemplazables(revisados)) {
    // El registro pendiente se va en cascada con el usuario.
    const { error: errBorrar } = await admin.auth.admin.deleteUser(id)
    if (errBorrar) return false
  }
  return true
}
