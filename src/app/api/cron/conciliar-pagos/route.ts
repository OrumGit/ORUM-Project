import { NextResponse } from 'next/server'
import { conciliarPagoUnico } from '@/lib/mercadopago/conciliar-pago-unico'
import { createAdminClient } from '@/lib/supabase/admin'

/*
  Conciliación de pagos únicos (cada hora). Red de seguridad: si el aviso del
  webhook nunca llegó, la persona no vuelve a ORUM, y no hay otra forma de
  enterarse, este cron pregunta a Mercado Pago por cada intento abierto y
  aplica el pago aprobado con las mismas reglas que el webhook.

  Revisa los registros con un intento de pago (`mp_preference_id`) creados en
  los últimos 7 días: más que la ventana de pago en efectivo (unos 6 días). Un
  intento viejo ya no puede cobrarse, así que no se consulta más.

  Vercel lo llama con `Authorization: Bearer $CRON_SECRET`. Sin ese secreto, no hace nada.
*/

export const dynamic = 'force-dynamic'

const DIAS_DE_CONSULTA = 7
const LIMITE_POR_EJECUCION = 200

function autorizada(request: Request): boolean {
  const secreto = process.env.CRON_SECRET
  if (!secreto) return false
  return request.headers.get('authorization') === `Bearer ${secreto}`
}

export async function GET(request: Request) {
  if (!autorizada(request)) {
    return new NextResponse(null, { status: 401 })
  }

  const admin = createAdminClient()
  const desde = new Date(Date.now() - DIAS_DE_CONSULTA * 86_400_000).toISOString()

  const { data, error } = await admin
    .from('registros_pendientes')
    .select('id')
    .not('mp_preference_id', 'is', null)
    .gte('created_at', desde)
    .order('id', { ascending: true })
    .limit(LIMITE_POR_EJECUCION)
  if (error) {
    console.error('[cron conciliar-pagos] no se pudieron leer los registros', error)
    return NextResponse.json({ error: 'lectura' }, { status: 500 })
  }

  let conciliados = 0
  let fallidos = 0
  for (const registro of data ?? []) {
    try {
      await conciliarPagoUnico(admin, registro.id)
      conciliados++
    } catch (e) {
      // Un registro con problemas no detiene a los demás; queda para la siguiente hora.
      fallidos++
      console.error('[cron conciliar-pagos] registro', registro.id, e)
    }
  }

  return NextResponse.json({ revisados: data?.length ?? 0, conciliados, fallidos })
}
