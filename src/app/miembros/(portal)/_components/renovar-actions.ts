'use server'

import { redirect } from 'next/navigation'
import { urlBaseSitio } from '@/lib/auth/activacion'
import { crearPreferencia } from '@/lib/mercadopago/cliente'
import { construirPreferenciaPago } from '@/lib/mercadopago/preferencia-pago'
import { hoyISO } from '@/lib/shared/fecha'
import { ventanaRenovacion } from '@/lib/miembros/renovacion'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export type RenovarState = { error?: string }

const ERROR_PAGO = 'No pudimos abrir el pago de tu renovación. Inténtalo de nuevo en un momento.'
const ERROR_SOPORTE =
  'Para renovar tu membresía, escríbenos por WhatsApp y te ayudamos en un momento.'

/**
 * El socio renueva su membresía y paga con Mercado Pago (pago único).
 *
 * Reutiliza el registro pendiente que ya tiene de su alta, y lo deja ligado a
 * su ficha. El pago se casa con ese registro por `external_reference`, y la
 * función `activar_pago_unico` crea la membresía nueva con la fecha de inicio
 * que corresponde (ver `ventanaRenovacion`).
 *
 * Solo socios con un registro previo: quien entró por el administrador no tiene
 * registro, y sin él no hay quién acepte los términos otra vez. Esa parte se
 * decide aparte.
 */
export async function iniciarRenovacion(
  _previo: RenovarState,
  formData: FormData,
): Promise<RenovarState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user || !user.email || !user.email_confirmed_at) {
    return { error: 'Entra con tu correo y tu contraseña para renovar.' }
  }

  const admin = createAdminClient()

  const { data: miembro, error: errMiembro } = await admin
    .from('miembros')
    .select('id, nombres, apellidos, cedula, telefono, direccion, ciudad_id')
    .eq('perfil_id', user.id)
    .is('deleted_at', null)
    .maybeSingle()
  if (errMiembro || !miembro) return { error: ERROR_SOPORTE }

  const { data: historial, error: errHistorial } = await admin
    .from('membresias')
    .select('estado, fecha_fin')
    .eq('miembro_id', miembro.id)
    .order('fecha_fin', { ascending: false })
  if (errHistorial) return { error: ERROR_PAGO }

  // Una membresía cancelada o suspendida la decide un administrador: no se renueva sola.
  const ultima = historial?.[0]
  if (ultima && (ultima.estado === 'cancelada' || ultima.estado === 'suspendida')) {
    return { error: ERROR_SOPORTE }
  }

  const hoy = hoyISO()
  const finVigente =
    (historial ?? [])
      .filter((m) => m.estado === 'activa' && m.fecha_fin >= hoy)
      .map((m) => m.fecha_fin)
      .sort()
      .at(-1) ?? null

  const ventana = ventanaRenovacion(finVigente, hoy)
  if (!ventana.puedeRenovar) {
    return { error: `Podrás renovar a partir del ${ventana.abreEl}.` }
  }

  const pedido = Number(formData.get('plan_id'))
  if (!Number.isInteger(pedido) || pedido <= 0) return { error: 'Elige un plan.' }

  const { data: plan, error: errPlan } = await admin
    .from('planes_membresia')
    .select('id, nombre, precio')
    .eq('id', pedido)
    .eq('activo', true)
    .is('deleted_at', null)
    .maybeSingle()
  if (errPlan || !plan) return { error: 'Ese plan ya no está disponible. Elige otro.' }

  const { data: registro, error: errRegistro } = await admin
    .from('registros_pendientes')
    .select('id')
    .eq('auth_user_id', user.id)
    .maybeSingle()
  if (errRegistro) return { error: ERROR_PAGO }
  if (!registro) return { error: ERROR_SOPORTE }

  const { error: errActualizar } = await admin
    .from('registros_pendientes')
    .update({
      plan_id: plan.id,
      miembro_id: miembro.id,
      estado: 'pendiente',
      mp_preference_id: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', registro.id)
  if (errActualizar) {
    // Un índice único impide dos pendientes con la misma cédula o el mismo correo.
    return { error: 'No pudimos preparar tu renovación. Escríbenos por WhatsApp.' }
  }

  const origen = new URL(urlBaseSitio()).origin
  const cuerpo = construirPreferenciaPago({
    titulo: `Renovación ORUM · ${plan.nombre}`,
    monto: Number(plan.precio),
    referenciaExterna: String(registro.id),
    urlRetorno: `${origen}/registro/pago/retorno`,
    urlNotificacion: `${origen}/api/mercadopago/webhook`,
  })

  let preferencia: { id: string; init_point: string }
  try {
    preferencia = await crearPreferencia(cuerpo)
  } catch (error) {
    console.error('[renovacion] no se pudo crear la preferencia de pago', error)
    return { error: ERROR_PAGO }
  }

  const { error: errGuardar } = await admin
    .from('registros_pendientes')
    .update({ mp_preference_id: preferencia.id, updated_at: new Date().toISOString() })
    .eq('id', registro.id)
  if (errGuardar) return { error: ERROR_PAGO }

  redirect(preferencia.init_point)
}
