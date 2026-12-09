import { timingSafeEqual } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { leerConfigAvisos } from '@/lib/avisos/pregunta'
import { avisosConfigurados } from '@/lib/avisos/envio'
import { enviarPendientes, faltanTablasAvisos, sortearDia } from '@/lib/avisos/tarea'

/*
  LA TAREA DE LOS AVISOS DE BENEFICIOS  ·  09/12/2026
  ---------------------------------------------------------------------------
  La llama Vercel Cron cada 10 minutos (`vercel.json`). Vercel manda la
  cabecera `Authorization: Bearer <CRON_SECRET>` por su cuenta si la variable
  `CRON_SECRET` existe; sin ella, nadie puede dispararla (ni Vercel), que es
  lo seguro. La lógica vive en `lib/avisos/tarea.ts`.

  Con `AVISOS_MODO` apagado (o sin poner) no hace nada y cuesta un instante.
*/

export const dynamic = 'force-dynamic'
export const maxDuration = 60

function autorizada(request: NextRequest): boolean {
  const secreto = process.env.CRON_SECRET?.trim()
  if (!secreto) return false
  const recibida = Buffer.from(request.headers.get('authorization') ?? '')
  const esperada = Buffer.from(`Bearer ${secreto}`)
  return recibida.length === esperada.length && timingSafeEqual(recibida, esperada)
}

export async function GET(request: NextRequest) {
  if (!autorizada(request)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }

  const config = leerConfigAvisos(process.env)
  if (config.modo === 'apagado') return NextResponse.json({ modo: 'apagado' })
  if (!config.enSeco && !avisosConfigurados()) {
    console.error('[avisos] faltan las llaves VAPID en Vercel: no se envía nada')
    return NextResponse.json({ error: 'Faltan las llaves de envío' }, { status: 500 })
  }

  const admin = createAdminClient({ tiempoMaximoMs: 15_000 })
  const ahora = new Date()
  try {
    const sorteo = await sortearDia(admin, config, ahora)
    const envio = await enviarPendientes(admin, config, ahora)
    const resumen = { modo: config.modo, enSeco: config.enSeco, sorteo, envio }
    console.info('[avisos]', JSON.stringify(resumen))
    return NextResponse.json(resumen)
  } catch (error) {
    const e = error as { code?: string; message?: string }
    if (faltanTablasAvisos(e)) {
      console.error('[avisos] falta aplicar la migración 20261209120000_avisos_beneficios.sql')
      return NextResponse.json({ error: 'Falta la migración' }, { status: 500 })
    }
    console.error('[avisos] la tarea falló:', e?.message ?? error)
    return NextResponse.json({ error: 'La tarea falló' }, { status: 500 })
  }
}
