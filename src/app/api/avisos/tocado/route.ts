import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

/*
  «EL SOCIO TOCÓ EL AVISO»  ·  09/12/2026
  ---------------------------------------------------------------------------
  La llama el service worker (`public/sw.js`) al tocar un aviso, con la
  `clave` que venía dentro. Sirve para el freno automático (un socio que no
  abre ninguno recibe menos) y para saber qué mensajes funcionan.

  Sin sesión a propósito: el teléfono puede no tener la cookie a mano en ese
  instante. La clave es un uuid al azar de ESE aviso: adivinarla no es
  posible y, aun así, lo único que hace es poner una hora en `tocado_at`.
*/

export const dynamic = 'force-dynamic'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function POST(request: NextRequest) {
  let clave: unknown
  try {
    clave = ((await request.json()) as { clave?: unknown })?.clave
  } catch {
    return new NextResponse(null, { status: 400 })
  }
  if (typeof clave !== 'string' || !UUID.test(clave)) return new NextResponse(null, { status: 400 })

  const admin = createAdminClient({ tiempoMaximoMs: 5_000 })
  await admin
    .from('avisos_envios')
    .update({ tocado_at: new Date().toISOString() })
    .eq('clave', clave)
    .is('tocado_at', null)
  return new NextResponse(null, { status: 204 })
}
