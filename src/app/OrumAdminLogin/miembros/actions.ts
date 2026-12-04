'use server'

import { leerPesos } from '@/lib/validacion/reglas'
import { mensajeDeError } from '@/lib/shared/errores'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { getPerfilActual, type PerfilActual } from '@/lib/auth/auth'
import { hoyISO } from '@/lib/shared/fecha'
import { registrarActividad } from '@/lib/bitacora/bitacora'
import { enviarCorreoInvitacion } from '@/lib/correo/correo'
import {
  derivarEstadoMembresia,
  calcularFechaInicioRenovacion,
  type EstadoMembresia,
} from '@/lib/miembros/membresias'
import {
  calcularFinCortesia,
  leerDuracionCortesia,
  textoDuracionCortesia,
  type DuracionCortesia,
} from '@/lib/miembros/cortesia'
import { esNumeroRegistroValido } from '@/lib/miembros/numeros-registro'
import {
  nombreDiscreto,
  normalizarNumeroMembresia,
  situacionRenovacion,
  type SituacionRenovacion,
} from '@/lib/miembros/renovar-por-numero'
import { hayCupo } from '@/lib/auth/limitador'
import { claveCupo, LIMITES } from '@/lib/auth/limite-uso'
import { revisarRevocacion } from '@/lib/miembros/revocacion'
import { construirEnlaceActivacion, urlBaseSitio } from '@/lib/auth/activacion'
import { errorDeCorreoOcupado } from '@/lib/auth/correo-registrado'
import { cambiarCorreoDeCuenta } from '@/lib/auth/cambiar-correo'

type Admin = ReturnType<typeof createAdminClient>

/**
 * Cuánto dura la membresía que se va a crear. Pagada: lo del plan, siempre
 * (los campos de duración se ignoran: solo existen con la casilla de
 * cortesía). Cortesía: lo que elija el administrador (`cortesia.ts`).
 */
function leerDuracion(
  esCortesia: boolean,
  formData: FormData,
  inicio: string,
): { ok: true; duracion: DuracionCortesia } | { ok: false; error: string } {
  if (!esCortesia) return { ok: true, duracion: { unidad: 'plan' } }
  const texto = (nombre: string) => {
    const v = formData.get(nombre)
    return typeof v === 'string' ? v : null
  }
  return leerDuracionCortesia(
    { duracion: texto('cortesia_duracion'), cantidad: texto('cortesia_cantidad'), hasta: texto('cortesia_hasta') },
    inicio,
  )
}

/** Lo que la bitácora guarda de la duración (nada si es la del plan). */
function datosDuracion(duracion: DuracionCortesia, fechaFin: string) {
  const texto = textoDuracionCortesia(duracion)
  if (!texto) return {}
  return { cortesia_duracion: texto, fecha_fin: fechaFin }
}

/** Devuelve el perfil del actor si es empleado o super_admin activo; si no, null. */
async function exigirEmpleadoOAdmin(): Promise<PerfilActual | null> {
  const actor = await getPerfilActual()
  if (!actor || !actor.activo) return null
  if (actor.rolCodigo !== 'empleado' && actor.rolCodigo !== 'super_admin') return null
  return actor
}

/**
 * Solo el administrador (04/12/2026): los datos de un miembro —verlos,
 * editarlos, su foto, renovar desde su ficha— son suyos. El empleado registra,
 * renueva POR NÚMERO (`renovarPorNumero`) y ve sus ventas; nada más.
 */
async function exigirSuperAdmin(): Promise<PerfilActual | null> {
  const actor = await getPerfilActual()
  if (!actor || !actor.activo || actor.rolCodigo !== 'super_admin') return null
  return actor
}

/** empleados.id del actor, o null si es super_admin sin fila en empleados (D5). */
async function resolverEmpleadoId(admin: Admin, perfilId: string): Promise<number | null> {
  const { data } = await admin
    .from('empleados')
    .select('id')
    .eq('perfil_id', perfilId)
    .is('deleted_at', null)
    .maybeSingle()
  return data?.id ?? null
}

export type RegistrarMiembroState = {
  error?: string
  ok?: boolean
  numero?: string
  correo?: string
  nombre?: string
}

/**
 * Registra un cliente (miembro) junto con su PRIMERA membresía (tipo=nueva).
 * Flujo: validar → crear usuario en Auth (correo real) → upsert perfil (rol
 * miembro) → insertar miembro (con número único, reintentando ante colisión) →
 * insertar membresía. Revierte todo si algún paso falla.
 */
export async function registrarMiembro(
  _prev: RegistrarMiembroState,
  formData: FormData,
): Promise<RegistrarMiembroState> {
  const actor = await exigirEmpleadoOAdmin()
  if (!actor) return { error: 'No tienes permiso para realizar esta acción.' }

  // 1) Leer y validar campos.
  const nombres = String(formData.get('nombres') ?? '').trim()
  const apellidos = String(formData.get('apellidos') ?? '').trim()
  const cedula = String(formData.get('cedula') ?? '').trim()
  const correo = String(formData.get('correo') ?? '').trim().toLowerCase()
  const telefono = String(formData.get('telefono') ?? '').trim() || null
  const direccion = String(formData.get('direccion') ?? '').trim() || null
  const ciudadRaw = String(formData.get('ciudad_id') ?? '').trim()
  const ciudad_id = ciudadRaw ? Number(ciudadRaw) : null
  const plan_id = Number(formData.get('plan_id'))
  // Cortesía: la membresía existe pero no es una venta. El precio que llegue se
  // ignora: una cortesía no se cobra. Solo el super_admin puede darla; al
  // empleado la casilla no le llega ni se le pinta.
  const es_cortesia = actor.rolCodigo === 'super_admin' && formData.get('es_cortesia') === 'on'
  const precio_pagado = es_cortesia ? 0 : leerPesos(formData.get('precio_pagado'))
  const numero_registro = String(formData.get('numero_registro') ?? '').trim()

  if (!nombres || !apellidos) return { error: 'Nombres y apellidos son obligatorios.' }
  if (!cedula) return { error: 'La cédula es obligatoria.' }
  if (!correo || !correo.includes('@')) return { error: 'Ingresa un correo electrónico válido.' }
  if (!esNumeroRegistroValido(numero_registro)) return { error: 'Selecciona un número de registro.' }
  // Doble verificación del carné: el número escrito otra vez tiene que ser el elegido.
  const numero_confirmacion = String(formData.get('numero_confirmacion') ?? '').trim()
  if (numero_confirmacion !== numero_registro) {
    return { error: 'El número escrito otra vez no coincide con el elegido. Revisa la tarjeta del carné.' }
  }
  if (!Number.isInteger(plan_id)) return { error: 'Selecciona un plan de membresía.' }
  if (!Number.isFinite(precio_pagado) || precio_pagado < 0) {
    return { error: 'El precio pagado debe ser un número mayor o igual a 0.' }
  }
  // Cuánto dura: lo del plan (como siempre) o lo que elija el administrador.
  const fecha_inicio = hoyISO()
  const duracion = leerDuracion(es_cortesia, formData, fecha_inicio)
  if (!duracion.ok) return { error: duracion.error }

  const admin = createAdminClient()

  // 2-5) Cédula única, plan activo, rol "miembro", número de registro libre y
  // empleado del actor: ninguna depende de otra, así que van en paralelo.
  const [
    { data: cedulaExiste },
    { data: plan },
    { data: rolMiembro },
    { data: numeroLibre },
    empleadoId,
  ] = await Promise.all([
    admin.from('miembros').select('id').eq('cedula', cedula).is('deleted_at', null).maybeSingle(),
    admin
      .from('planes_membresia')
      .select('id, nombre, duracion_meses, activo')
      .eq('id', plan_id)
      .is('deleted_at', null)
      .maybeSingle(),
    admin.from('roles').select('id').eq('codigo', 'miembro').single(),
    admin
      .from('numeros_registro')
      .select('numero')
      .eq('numero', numero_registro)
      .is('miembro_id', null)
      .maybeSingle(),
    resolverEmpleadoId(admin, actor.userId),
  ])
  if (cedulaExiste) return { error: `Ya existe un miembro con la cédula ${cedula}.` }
  if (!plan || !plan.activo) return { error: 'El plan seleccionado no existe o está inactivo.' }
  if (!rolMiembro) return { error: 'No se encontró el rol "miembro" en la base de datos.' }
  if (!numeroLibre) {
    return { error: 'El número de registro seleccionado ya no está disponible. Elige otro.' }
  }

  // 5) Crear usuario en Auth vía invitación: no se genera ni se envía
  // contraseña, el miembro elige la suya al abrir el enlace de un solo uso.
  // Antes se comprueba que el correo esté libre: la invitación no falla con uno
  // ya registrado y le pisaría el rol a esa cuenta.
  const errCorreo = await errorDeCorreoOcupado(admin, correo)
  if (errCorreo) return { error: errCorreo }

  const { data: creado, error: errAuth } = await admin.auth.admin.generateLink({
    type: 'invite',
    email: correo,
    options: { redirectTo: urlBaseSitio() },
  })
  if (errAuth || !creado?.user) {
    const msg = /already been registered|already registered|exists/i.test(errAuth?.message ?? '')
      ? 'Ya existe un usuario con ese correo.'
      : mensajeDeError('No se pudo crear el usuario', errAuth)
    return { error: msg }
  }
  const userId = creado.user.id

  // Compensación ante fallos posteriores. Solo se libera el número del pozo si
  // ESTA alta llegó a asignárselo (`numeroAsignado`): sin ese guard, un fallo
  // en una alta que perdió la carrera borraría la asignación legítima de otra.
  // Y se libera ANTES de borrar el miembro: la FK numeros_registro.miembro_id
  // es ON DELETE RESTRICT, así que con la fila aún asignada el delete fallaría.
  let numeroAsignado = false
  const revertir = async () => {
    if (numeroAsignado) {
      await admin
        .from('numeros_registro')
        .update({ miembro_id: null, asignado_at: null })
        .eq('numero', numero_registro)
    }
    await admin.from('miembros').delete().eq('perfil_id', userId)
    await admin.from('perfiles').delete().eq('id', userId)
    await admin.auth.admin.deleteUser(userId)
  }

  // 6) Perfil (rol miembro).
  const { error: errPerfil } = await admin
    .from('perfiles')
    .upsert(
      { id: userId, rol_id: rolMiembro.id, activo: true, updated_by: actor.userId },
      { onConflict: 'id' },
    )
  if (errPerfil) {
    await revertir()
    return { error: mensajeDeError('No se pudo crear el perfil', errPerfil) }
  }

  // 7) Insertar miembro con el número de registro elegido del pozo.
  const numero = numero_registro
  const { data: filaMiembro, error: errMiembro } = await admin
    .from('miembros')
    .insert({
      updated_by: actor.userId,
      perfil_id: userId,
      numero_membresia: numero,
      nombres,
      apellidos,
      cedula,
      telefono,
      direccion,
      ciudad_id,
      registrado_por: empleadoId,
    })
    .select('id')
    .single()
  if (errMiembro || !filaMiembro) {
    await revertir()
    // 23505 = unique_violation: entre la comprobación de arriba y este insert,
    // otra alta tomó el mismo número (o la misma cédula).
    const msg =
      errMiembro?.code === '23505'
        ? 'Ese número de registro acaba de asignarse a otro miembro. Elige otro.'
        : mensajeDeError('No se pudo registrar el miembro', errMiembro)
    return { error: msg }
  }
  const miembroId = filaMiembro.id

  // Marcar el número como asignado. El guard `.is('miembro_id', null)` cierra la
  // ventana de carrera: si otra alta lo tomó primero, aquí no afecta ninguna
  // fila y se revierte.
  const { data: asignado, error: errAsignar } = await admin
    .from('numeros_registro')
    .update({ miembro_id: miembroId, asignado_at: new Date().toISOString() })
    .eq('numero', numero)
    .is('miembro_id', null)
    .select('numero')
    .maybeSingle()
  if (errAsignar || !asignado) {
    await revertir()
    return { error: 'Ese número de registro acaba de asignarse a otro miembro. Elige otro.' }
  }
  numeroAsignado = true

  // 8) Primera membresía (nueva).
  const fecha_fin = calcularFinCortesia(duracion.duracion, fecha_inicio, plan.duracion_meses)
  const { error: errMembresia } = await admin.from('membresias').insert({
    updated_by: actor.userId,
    miembro_id: miembroId,
    plan_id,
    tipo: 'nueva',
    estado: 'activa',
    fecha_inicio,
    fecha_fin,
    precio_pagado,
    es_cortesia,
    vendido_por: empleadoId,
  })
  if (errMembresia) {
    await revertir()
    return { error: mensajeDeError('No se pudo registrar la membresía', errMembresia) }
  }

  await registrarActividad(admin, {
    actorId: actor.userId,
    accion: 'alta',
    entidadId: miembroId,
    datosNuevos: {
      nombres,
      apellidos,
      cedula,
      numero_membresia: numero,
      plan_nombre: plan.nombre,
      precio_pagado,
      es_cortesia,
      ...datosDuracion(duracion.duracion, fecha_fin),
    },
  })

  await enviarCorreoInvitacion({
    nombre: `${nombres} ${apellidos}`.trim(),
    correo,
    urlInvitacion: construirEnlaceActivacion(
      urlBaseSitio(),
      'miembro',
      creado.properties.hashed_token,
      creado.properties.verification_type,
    ),
  })

  revalidatePath('/OrumAdminLogin/miembros')
  revalidatePath('/OrumAdminLogin/mis-ventas')
  return { ok: true, numero, correo, nombre: `${nombres} ${apellidos}`.trim() }
}

export type RenovarState = { error?: string; ok?: boolean }

type Renovada = { ok: true; plan: string; fecha_inicio: string; fecha_fin: string } | { ok: false; error: string }

/**
 * El NÚCLEO de renovar, para un miembro ya resuelto en el servidor: crea una
 * membresía nueva (tipo=renovada) enlazada a la vigente, marca la anterior
 * como 'vencida' y deja solo una 'activa'. No es una acción (no se exporta):
 * la llaman `renovarMembresia` (el administrador, desde la ficha) y
 * `renovarPorNumero` (el empleado), cada una con su permiso.
 */
async function renovarMiembro(
  actor: PerfilActual,
  miembro_id: number,
  formData: FormData,
  es_cortesia: boolean,
): Promise<Renovada> {
  const plan_id = Number(formData.get('plan_id'))
  const precio_pagado = es_cortesia ? 0 : leerPesos(formData.get('precio_pagado'))
  if (!Number.isInteger(plan_id) || plan_id < 1) return { ok: false, error: 'Selecciona un plan de membresía.' }
  if (!Number.isFinite(precio_pagado) || precio_pagado < 0) {
    return { ok: false, error: 'El precio pagado debe ser un número mayor o igual a 0.' }
  }

  const admin = createAdminClient()

  // El plan, la membresía vigente (si existe) y el empleado del actor no
  // dependen entre sí: se piden en paralelo.
  const [{ data: plan }, { data: vigente }, empleadoId] = await Promise.all([
    admin
      .from('planes_membresia')
      .select('id, nombre, duracion_meses, activo')
      .eq('id', plan_id)
      .is('deleted_at', null)
      .maybeSingle(),
    admin
      .from('membresias')
      .select('id, fecha_fin')
      .eq('miembro_id', miembro_id)
      .eq('estado', 'activa')
      .order('fecha_fin', { ascending: false })
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle(),
    resolverEmpleadoId(admin, actor.userId),
  ])
  if (!plan || !plan.activo) return { ok: false, error: 'El plan seleccionado no existe o está inactivo.' }

  const fecha_inicio = calcularFechaInicioRenovacion(hoyISO(), vigente?.fecha_fin ?? null)
  const duracion = leerDuracion(es_cortesia, formData, fecha_inicio)
  if (!duracion.ok) return { ok: false, error: duracion.error }
  const fecha_fin = calcularFinCortesia(duracion.duracion, fecha_inicio, plan.duracion_meses)

  const error = await encadenarMembresia(admin, actor.userId, vigente?.id ?? null, {
    miembro_id,
    plan_id,
    fecha_inicio,
    fecha_fin,
    precio_pagado,
    es_cortesia,
    vendido_por: empleadoId,
  })
  if (error) return { ok: false, error }

  await registrarActividad(admin, {
    actorId: actor.userId,
    accion: 'renovacion',
    entidadId: miembro_id,
    datosNuevos: {
      plan_nombre: plan.nombre,
      fecha_inicio,
      fecha_fin,
      precio_pagado,
      es_cortesia,
      ...datosDuracion(duracion.duracion, fecha_fin),
    },
  })

  revalidatePath('/OrumAdminLogin/miembros')
  revalidatePath(`/OrumAdminLogin/miembros/${miembro_id}`)
  return { ok: true, plan: plan.nombre, fecha_inicio, fecha_fin }
}

/**
 * Renueva la membresía DESDE LA FICHA del miembro. Solo el administrador
 * (04/12/2026): el empleado renueva por número, sin ver la ficha.
 */
export async function renovarMembresia(
  _prev: RenovarState,
  formData: FormData,
): Promise<RenovarState> {
  const actor = await exigirSuperAdmin()
  if (!actor) return { error: 'No tienes permiso para realizar esta acción.' }

  const miembro_id = Number(formData.get('miembro_id'))
  if (!Number.isInteger(miembro_id) || miembro_id < 1) return { error: 'Falta el identificador del miembro.' }
  const es_cortesia = formData.get('es_cortesia') === 'on'

  const r = await renovarMiembro(actor, miembro_id, formData, es_cortesia)
  return r.ok ? { ok: true } : { error: r.error }
}

/* --- Renovar POR NÚMERO (04/12/2026) -------------------------------------- */

/** Lo que vuelve de buscar un número: lo justo para no renovarle a otro. */
export type ConsultaRenovacionState = {
  error?: string
  socio?: {
    /** El número tal como lo guarda la base (8 cifras). */
    numero: string
    /** «Juan V.»: nunca el nombre completo. */
    nombre: string
  } & SituacionRenovacion
}

const NO_ENCONTRADO = 'No encontramos una membresía con ese número. Revísalo en el carnet.'

/**
 * El miembro de un número de membresía, sin dar nada más que su id. Cuenta
 * contra el cupo de consultas del actor: probar números uno tras otro para
 * ver de quién son es justo lo que esta pantalla quiere evitar.
 */
async function miembroPorNumero(
  actor: PerfilActual,
  texto: string,
): Promise<{ ok: true; id: number; numero: string; nombres: string; apellidos: string } | { ok: false; error: string }> {
  const numero = normalizarNumeroMembresia(texto)
  if (!numero) return { ok: false, error: 'Escribe el número de membresía del carnet (8 cifras).' }

  const conCupo = await hayCupo(
    claveCupo('renovar-numero', 'cuenta', actor.userId),
    LIMITES.renovarPorNumeroPorCuenta,
    'permitir',
  )
  if (!conCupo) {
    return { ok: false, error: 'Has hecho demasiadas búsquedas seguidas. Espera unos minutos y vuelve a intentarlo.' }
  }

  const { data: miembro } = await createAdminClient()
    .from('miembros')
    .select('id, nombres, apellidos, numero_membresia')
    .eq('numero_membresia', numero)
    .is('deleted_at', null)
    .maybeSingle()
  if (!miembro) return { ok: false, error: NO_ENCONTRADO }
  return { ok: true, id: miembro.id, numero: miembro.numero_membresia, nombres: miembro.nombres, apellidos: miembro.apellidos }
}

/**
 * Paso 1 de renovar por número: a quién pertenece y desde cuándo contaría la
 * renovación. El empleado no recibe el id del miembro ni ningún otro dato: el
 * paso 2 vuelve a resolver el número en el servidor.
 */
export async function consultarParaRenovar(
  _prev: ConsultaRenovacionState,
  formData: FormData,
): Promise<ConsultaRenovacionState> {
  const actor = await exigirEmpleadoOAdmin()
  if (!actor) return { error: 'No tienes permiso para realizar esta acción.' }

  const m = await miembroPorNumero(actor, String(formData.get('numero') ?? ''))
  if (!m.ok) return { error: m.error }

  const { data: ultima } = await createAdminClient()
    .from('membresias')
    .select('fecha_fin')
    .eq('miembro_id', m.id)
    .eq('estado', 'activa')
    .order('fecha_fin', { ascending: false })
    .order('id', { ascending: false })
    .limit(1)
    .maybeSingle()

  return {
    socio: {
      numero: m.numero,
      nombre: nombreDiscreto(m.nombres, m.apellidos),
      ...situacionRenovacion(hoyISO(), ultima),
    },
  }
}

export type RenovarPorNumeroState = {
  error?: string
  ok?: boolean
  numero?: string
  plan?: string
  fechaInicio?: string
  fechaFin?: string
}

/**
 * Paso 2: la renovación, resolviendo OTRA VEZ el número en el servidor (nada
 * de un id que llegue del navegador). Sin cortesías: esas las da el
 * administrador desde la ficha.
 */
export async function renovarPorNumero(
  _prev: RenovarPorNumeroState,
  formData: FormData,
): Promise<RenovarPorNumeroState> {
  const actor = await exigirEmpleadoOAdmin()
  if (!actor) return { error: 'No tienes permiso para realizar esta acción.' }

  const m = await miembroPorNumero(actor, String(formData.get('numero') ?? ''))
  if (!m.ok) return { error: m.error }

  const r = await renovarMiembro(actor, m.id, formData, false)
  if (!r.ok) return { error: r.error }
  revalidatePath('/OrumAdminLogin/mis-ventas')
  return { ok: true, numero: m.numero, plan: r.plan, fechaInicio: r.fecha_inicio, fechaFin: r.fecha_fin }
}

/**
 * Pone una membresía nueva DETRÁS de la vigente (renovar, o añadir días de
 * cortesía). La anterior pasa a 'vencida' ANTES de insertar la nueva:
 * `uq_membresia_activa` (índice único sobre membresias(miembro_id) WHERE
 * estado='activa') rechaza el INSERT si sigue habiendo una fila 'activa' para
 * este miembro. Si el INSERT falla, se revierte el UPDATE para no dejar al
 * miembro sin membresía. Ese 'vencida' quiere decir «ya tiene quien la
 * siga», no «se acabó»: sus días siguen corriendo hasta su `fecha_fin`
 * (`estadoEnHistorial`). Devuelve el mensaje de error, o `null`.
 */
async function encadenarMembresia(
  admin: Admin,
  actorId: string,
  anteriorId: number | null,
  nueva: {
    miembro_id: number
    plan_id: number
    fecha_inicio: string
    fecha_fin: string
    precio_pagado: number
    es_cortesia: boolean
    vendido_por: number | null
  },
): Promise<string | null> {
  if (anteriorId) {
    const { error: errVencer } = await admin
      .from('membresias')
      .update({ estado: 'vencida', updated_by: actorId })
      .eq('id', anteriorId)
    if (errVencer) return mensajeDeError('No se pudo completar la renovación', errVencer)
  }

  const { data, error: errNueva } = await admin
    .from('membresias')
    .insert({
      updated_by: actorId,
      ...nueva,
      tipo: 'renovada',
      estado: 'activa',
      membresia_anterior_id: anteriorId,
    })
    .select('id')
    .single()
  if (errNueva || !data) {
    if (anteriorId) {
      await admin.from('membresias').update({ estado: 'activa', updated_by: actorId }).eq('id', anteriorId)
    }
    return mensajeDeError('No se pudo registrar la membresía', errNueva)
  }
  return null
}

export type CortesiaState = { error?: string; ok?: boolean }

/**
 * AÑADIR DÍAS DE CORTESÍA (13/11/2026: «pagaron la membresía mensual, pero el
 * cliente quiere ampliarlo hasta el 31 de diciembre; mantener que pagaron el
 * plan mensual para no afectar las métricas; añadir los días de cortesía
 * después de finalizado el plan, cuando ya se creó el usuario»).
 *
 * Lo pagado NO se toca: la cortesía es una membresía aparte, a $0 y marcada
 * `es_cortesia`, que empieza el día siguiente al fin de la vigente (o hoy, si
 * no hay ninguna) con el MISMO plan. Así Métricas sigue contando la venta
 * mensual y la cortesía no suma ingresos. Solo el super_admin, como toda
 * cortesía.
 */
export async function anadirCortesia(_prev: CortesiaState, formData: FormData): Promise<CortesiaState> {
  const actor = await exigirEmpleadoOAdmin()
  if (!actor || actor.rolCodigo !== 'super_admin') {
    return { error: 'Solo un administrador puede dar días de cortesía.' }
  }

  const miembro_id = Number(formData.get('miembro_id'))
  if (!Number.isInteger(miembro_id) || miembro_id < 1) return { error: 'Falta el identificador del miembro.' }

  const admin = createAdminClient()
  const [{ data: vigente }, { data: ultima }, empleadoId] = await Promise.all([
    admin
      .from('membresias')
      .select('id, fecha_fin, plan_id')
      .eq('miembro_id', miembro_id)
      .eq('estado', 'activa')
      .order('fecha_fin', { ascending: false })
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle(),
    // Sin una activa, el plan de la última que tuvo.
    admin
      .from('membresias')
      .select('plan_id')
      .eq('miembro_id', miembro_id)
      .order('fecha_fin', { ascending: false })
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle(),
    resolverEmpleadoId(admin, actor.userId),
  ])
  const plan_id = vigente?.plan_id ?? ultima?.plan_id ?? null
  if (!plan_id) return { error: 'Este miembro no tiene ninguna membresía: regístrale una primero.' }

  const { data: plan } = await admin.from('planes_membresia').select('nombre').eq('id', plan_id).maybeSingle()

  const fecha_inicio = calcularFechaInicioRenovacion(hoyISO(), vigente?.fecha_fin ?? null)
  const duracion = leerDuracion(true, formData, fecha_inicio)
  if (!duracion.ok) return { error: duracion.error }
  if (duracion.duracion.unidad === 'plan') return { error: 'Elige cuántos días dura la cortesía.' }
  const fecha_fin = calcularFinCortesia(duracion.duracion, fecha_inicio, 1)

  const error = await encadenarMembresia(admin, actor.userId, vigente?.id ?? null, {
    miembro_id,
    plan_id,
    fecha_inicio,
    fecha_fin,
    precio_pagado: 0,
    es_cortesia: true,
    vendido_por: empleadoId,
  })
  if (error) return { error }

  await registrarActividad(admin, {
    actorId: actor.userId,
    accion: 'renovacion',
    entidadId: miembro_id,
    datosNuevos: {
      plan_nombre: plan?.nombre ?? null,
      fecha_inicio,
      fecha_fin,
      precio_pagado: 0,
      es_cortesia: true,
      cortesia_tras_plan: true,
      ...datosDuracion(duracion.duracion, fecha_fin),
    },
  })

  revalidatePath('/OrumAdminLogin/miembros')
  revalidatePath(`/OrumAdminLogin/miembros/${miembro_id}`)
  return { ok: true }
}

export type EditarMiembroState = { error?: string; ok?: boolean }

/**
 * Edita los datos de un miembro (no cambia número ni perfil_id/UUID). El correo
 * se actualiza vía Admin API sólo si cambió.
 */
export async function editarMiembro(
  _prev: EditarMiembroState,
  formData: FormData,
): Promise<EditarMiembroState> {
  const actor = await exigirSuperAdmin()
  if (!actor) return { error: 'No tienes permiso para realizar esta acción.' }

  const miembroId = Number(formData.get('miembro_id'))
  const perfilId = String(formData.get('perfil_id') ?? '')
  if (!Number.isInteger(miembroId) || miembroId < 1) return { error: 'Falta el identificador del miembro.' }

  const nombres = String(formData.get('nombres') ?? '').trim()
  const apellidos = String(formData.get('apellidos') ?? '').trim()
  const cedula = String(formData.get('cedula') ?? '').trim()
  const telefono = String(formData.get('telefono') ?? '').trim() || null
  const direccion = String(formData.get('direccion') ?? '').trim() || null
  const ciudadRaw = String(formData.get('ciudad_id') ?? '').trim()
  const ciudad_id = ciudadRaw ? Number(ciudadRaw) : null
  const correo = String(formData.get('correo') ?? '').trim().toLowerCase()
  const correoOriginal = String(formData.get('correo_original') ?? '').trim().toLowerCase()
  if (!nombres || !apellidos) return { error: 'Nombres y apellidos son obligatorios.' }
  if (!cedula) return { error: 'La cédula es obligatoria.' }
  // Validar el formato del correo ANTES de escribir, para no dejar una edición a medias.
  if (correo && !correo.includes('@')) return { error: 'El correo electrónico no es válido.' }

  const admin = createAdminClient()

  // Snapshot para la bitácora y la verificación de cédula única no dependen
  // entre sí: se piden en paralelo.
  const [{ data: miembroAntes }, { data: cedulaExiste }] = await Promise.all([
    admin
      .from('miembros')
      .select('nombres, apellidos, cedula, telefono, direccion, ciudad_id')
      .eq('id', miembroId)
      .maybeSingle(),
    admin
      .from('miembros')
      .select('id')
      .eq('cedula', cedula)
      .is('deleted_at', null)
      .neq('id', miembroId)
      .maybeSingle(),
  ])
  if (cedulaExiste) return { error: `Ya existe otro miembro con la cédula ${cedula}.` }

  const { error } = await admin
    .from('miembros')
    .update({ nombres, apellidos, cedula, telefono, direccion, ciudad_id, updated_by: actor.userId })
    .eq('id', miembroId)
  if (error) return { error: mensajeDeError('No se pudieron guardar los cambios', error) }

  await registrarActividad(admin, {
    actorId: actor.userId,
    accion: 'edicion',
    entidadId: miembroId,
    datosAnteriores: miembroAntes,
    datosNuevos: { nombres, apellidos, cedula, telefono, direccion, ciudad_id },
  })

  // Correo (vía Auth), sólo si cambió. El formato ya se validó arriba.
  if (perfilId && correo && correo !== correoOriginal) {
    const cambio = await cambiarCorreoDeCuenta(admin, perfilId, correo)
    if (!cambio.ok) return { error: cambio.error }
  }

  revalidatePath('/OrumAdminLogin/miembros')
  revalidatePath(`/OrumAdminLogin/miembros/${miembroId}`)
  return { ok: true }
}

export type RevocarState = { error?: string; ok?: boolean; campo?: 'motivo' | 'nota' }

/**
 * REVOCA la membresía vigente de un miembro (29/10/2026). Solo el
 * administrador: es una decisión que deja a alguien sin beneficios, como
 * retirar una foto. La membresía pasa a `cancelada` —no se borra—, la caja
 * deja de aceptarla (`fn_validar_venta` exige `activa`) y el socio ve su
 * pantalla de membresía cancelada. El motivo y la nota quedan en la
 * bitácora del miembro.
 */
export async function revocarMembresia(_prev: RevocarState, formData: FormData): Promise<RevocarState> {
  const actor = await getPerfilActual()
  if (!actor || !actor.activo || actor.rolCodigo !== 'super_admin') {
    return { error: 'Solo el administrador puede revocar membresías.' }
  }

  const miembroId = Number(formData.get('miembro_id'))
  const membresiaId = Number(formData.get('membresia_id'))
  if (!Number.isInteger(miembroId) || miembroId < 1 || !Number.isInteger(membresiaId) || membresiaId < 1) {
    return { error: 'Falta la membresía que se quiere revocar.' }
  }

  const revision = revisarRevocacion(formData.get('motivo'), formData.get('nota'))
  if (!revision.ok) return { error: revision.error, campo: revision.campo }

  const admin = createAdminClient()
  // La membresía tiene que ser de ESTE miembro: el id viene del formulario.
  const { data: membresia } = await admin
    .from('membresias')
    .select('id, estado, fecha_fin, plan_id')
    .eq('id', membresiaId)
    .eq('miembro_id', miembroId)
    .maybeSingle()
  if (!membresia) return { error: 'No encontramos esa membresía.' }

  const derivado = derivarEstadoMembresia(membresia.estado as EstadoMembresia, membresia.fecha_fin, hoyISO())
  if (!derivado.activa) return { error: 'Esta membresía ya no está vigente: no hay nada que revocar.' }

  const { error } = await admin
    .from('membresias')
    .update({ estado: 'cancelada', updated_by: actor.userId })
    .eq('id', membresia.id)
    .eq('estado', 'activa')
  if (error) return { error: mensajeDeError('No se pudo revocar la membresía', error) }

  await registrarActividad(admin, {
    actorId: actor.userId,
    accion: 'revocacion',
    entidadId: miembroId,
    datosAnteriores: { estado: 'activa' },
    datosNuevos: {
      membresia_id: membresia.id,
      fecha_fin: membresia.fecha_fin,
      motivo: revision.motivo,
      nota: revision.nota,
    },
  })

  revalidatePath('/OrumAdminLogin/miembros')
  revalidatePath(`/OrumAdminLogin/miembros/${miembroId}`)
  revalidatePath('/OrumAdminLogin')
  revalidatePath('/miembros', 'layout')
  return { ok: true }
}
