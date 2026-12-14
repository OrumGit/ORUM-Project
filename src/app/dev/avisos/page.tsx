import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { ahoraEnBogota, formatearHora } from '@/lib/comercios/horario'
import { sumarDiasISO } from '@/lib/shared/fecha'
import { leerCandidatos, varianteDelDia } from '@/lib/avisos/tarea'
import { elegirBeneficio, type EnvioPrevio } from '@/lib/avisos/elegir'
import { armarMensaje } from '@/lib/avisos/mensajes'
import { grupoDeComercio } from '@/lib/avisos/grupos'
import {
  azarConSemilla,
  CANTIDAD_POR_DEFECTO,
  CANTIDADES,
  instanteBogota,
  leerCantidad,
  NOMBRE_TRAMO,
  REPARTO,
  repartoDelDia,
  sortearHoras,
} from '@/lib/avisos/tramos'
import { PreguntaAvisos } from '@/components/avisos/pregunta-avisos'
import { VentanaAvisos, type VistaPreviaAvisos } from '@/components/avisos/ventana-avisos'
import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LogoOrum } from '@/components/ui/marca/marca'
import { BotonNotificaciones, VentanaBandeja } from '@/components/avisos/bandeja'
import type { AvisoBandeja } from '@/lib/avisos/bandeja'
import {
  BotonConfiguracion,
  VentanaConfiguracion,
  VentanaContrasena,
} from '@/app/miembros/(portal)/_components/configuracion'
import { PreviaSinVer } from './bandeja-previa'
import { BotonCarnet, ProveedorCarnet } from '@/app/miembros/(portal)/_components/boton-carnet'
import { PortalNav } from '@/app/miembros/(portal)/_components/portal-nav'
import { BotonMenuPortal, MenuPortal } from '@/app/miembros/(portal)/_components/menu-portal'
import escaparate from '@/app/(publico)/escaparate.module.css'
import portal from '@/app/miembros/(portal)/portal.module.css'
import estilos from './avisos-dev.module.css'

export const metadata = { title: 'Vista previa de los avisos · ORUM' }
export const dynamic = 'force-dynamic'

/*
  LOS AVISOS DE BENEFICIOS, SIN ENVIAR NADA  ·  solo en desarrollo (09/12/2026)
  ---------------------------------------------------------------------------
  Arriba, la tarjeta del Inicio en cada fase (`?tarjeta=`) y la ventana de la
  campana (`?ventana=`). Abajo, lo que recibiría un socio: las horas sorteadas
  y el aviso elegido en cada una, con el catálogo REAL leído en solo lectura,
  para varios días seguidos (así se ve que no se repite).

    ?cantidad=3   ?dias=5   ?semilla=7   ?desde=2026-12-12
*/

const TARJETAS = ['pregunta', 'lista', 'denegado', 'error'] as const

const VENTANAS: Record<string, VistaPreviaAvisos> = {
  encendidos: {
    tipo: 'listo',
    permiso: 'granted',
    estado: base({ activos: true, suscritoAqui: true }),
  },
  pausa: {
    tipo: 'listo',
    permiso: 'granted',
    estado: base({ activos: true, suscritoAqui: true, enPausa: true }),
  },
  apagados: { tipo: 'listo', permiso: 'default', estado: base({}) },
  'otro-telefono': { tipo: 'listo', permiso: 'default', estado: base({ activos: true }) },
  denegado: { tipo: 'listo', permiso: 'denied', estado: base({}) },
  instalar: { tipo: 'instalar' },
  cargando: { tipo: 'cargando' },
  activando: { tipo: 'activando' },
}

function base(p: Partial<Extract<VistaPreviaAvisos, { tipo: 'listo' }>['estado']>) {
  return {
    activos: false,
    cantidad: CANTIDAD_POR_DEFECTO,
    enPausa: false,
    suscritoAqui: false,
    rechazos: 0,
    ultimoRechazo: null,
    apagadosAMano: false,
    ...p,
  }
}

type Params = Promise<Record<string, string | string[] | undefined>>

/** La bandeja de ejemplo: tres de hoy (dos sin ver), una de ayer y una de antes. */
function bandejaDeEjemplo(ahora: number): AvisoBandeja[] {
  const hace = (min: number) => new Date(ahora - min * 60_000).toISOString()
  return [
    { id: 1, titulo: '2x1 en hamburguesas hasta las 9:00 p. m.', cuerpo: 'En Mundo Burger, con tu carnet ORUM. Solo hoy en la noche.', comercioId: 1, llego: hace(4), sinVer: true },
    { id: 2, titulo: '15% en tu corte de cabello', cuerpo: 'Bien Estar te espera esta tarde. Muestra tu carnet en la caja.', comercioId: 2, llego: hace(95), sinVer: true },
    { id: 3, titulo: 'Un postre de regalo con tu almuerzo', cuerpo: 'Coraje: pide tu almuerzo y el postre va por cuenta de la casa.', comercioId: 3, llego: hace(300), sinVer: false },
    { id: 4, titulo: '20% en café de especialidad', cuerpo: 'Farfala, todo el día. Ideal para la tarde.', comercioId: 4, llego: hace(60 * 26), sinVer: false },
    { id: 5, titulo: 'Aviso de prueba', cuerpo: 'Así te llegarán los beneficios a este teléfono.', comercioId: null, llego: hace(60 * 24 * 4), sinVer: false },
  ]
}

export default async function VistaPreviaAvisos({ searchParams }: { searchParams: Params }) {
  if (process.env.NODE_ENV === 'production') notFound()
  const p = await searchParams
  const uno = (k: string) => (typeof p[k] === 'string' ? (p[k] as string) : undefined)

  const tarjeta = TARJETAS.find((t) => t === uno('tarjeta')) ?? 'pregunta'
  const ahora = new Date().getTime()
  const bandejaVacia = uno('bandeja') === 'vacia'
  const avisosDePrueba = bandejaDeEjemplo(ahora)
  const ventana = VENTANAS[uno('ventana') ?? '']
  const cantidad = leerCantidad(Number(uno('cantidad'))) ?? CANTIDAD_POR_DEFECTO
  const dias = Math.min(Math.max(Number(uno('dias')) || 3, 1), 14)
  const semilla = Number(uno('semilla')) || 1
  const hoy = ahoraEnBogota(new Date()).fecha
  const desde = /^\d{4}-\d{2}-\d{2}$/.test(uno('desde') ?? '') ? uno('desde')! : hoy

  const admin = createAdminClient({ tiempoMaximoMs: 15_000 })
  const azar = azarConSemilla(semilla)
  const previos: EnvioPrevio[] = []
  const simulacion = []
  let candidatos = 0
  for (let d = 0; d < dias; d++) {
    const fecha = sumarDiasISO(desde, d)
    const lista = await leerCandidatos(admin, fecha)
    candidatos = lista.length
    const horas = sortearHoras(repartoDelDia(cantidad, azar), azar, REPARTO[cantidad].separacion)
    const filas = horas.map((h) => {
      const instante = instanteBogota(fecha, h.minuto)
      const elegido = elegirBeneficio({
        candidatos: lista,
        tipo: h.tipo,
        tramo: h.tramo,
        instante,
        favoritos: new Set(),
        previos,
        azar,
      })
      if (elegido) previos.push({ comercioId: elegido.comercioId, promocionId: elegido.promocionId, fecha })
      return {
        ...h,
        elegido,
        texto: elegido ? armarMensaje(elegido, instante, varianteDelDia(fecha, elegido.promocionId)) : null,
      }
    })
    simulacion.push({ fecha, filas })
  }

  const enlace = (cambios: Record<string, string>) => {
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries(p)) if (typeof v === 'string') q.set(k, v)
    for (const [k, v] of Object.entries(cambios)) q.set(k, v)
    return `/dev/avisos?${q}`
  }

  return (
    <ProveedorCarnet>
    <PreviaSinVer n={bandejaVacia ? 0 : avisosDePrueba.filter((a) => a.sinVer).length} />
    <div className={portal.portal} data-theme="light">
      {/* La cabecera del portal con sus cuatro botones, para mirar que caben
          en el teléfono (10/12/2026). Copia de `miembros/(portal)/layout.tsx`:
          si cambia allí, cambia aquí. */}
      <header className={portal.cabecera} data-theme="dark">
        <Link href="/dev/avisos" className={portal.marca} aria-label="ORUM">
          <LogoOrum variante="plata" className={portal.logo} />
        </Link>
        <PortalNav />
        <div className={[portal.acciones, escaparate.sobreFoto].join(' ')}>
          <BotonCarnet className={portal.boton} claseTexto={portal.textoBoton} />
          <BotonNotificaciones className={portal.boton} />
          <BotonConfiguracion className={[portal.boton, portal.soloEscritorio].join(' ')} />
          <span className={portal.soloEscritorio}>
            <Button
              variant="secondary"
              size="sm"
              pildora
              className={portal.boton}
              icon={<LogOut size={15} aria-hidden="true" />}
              aria-label="Cerrar sesión"
            >
              <span className={portal.textoBoton}>Cerrar sesión</span>
            </Button>
          </span>
          <BotonMenuPortal className={[portal.boton, portal.soloMovil].join(' ')} />
        </div>
      </header>
      <MenuPortal nombre="Daniela Gómez" numero="0042" conCarnet conAvisos />
      {/* La bandeja de la campana con avisos de ejemplo (`?bandeja=vacia`). */}
      <VentanaBandeja vistaPrevia={{ avisos: bandejaVacia ? [] : avisosDePrueba, ahora }} />
      <VentanaConfiguracion conAvisos />
      <VentanaContrasena />
      <main className={[portal.main, estilos.pagina].join(' ')}>
        <h1 className={estilos.h1}>Avisos de beneficios · vista previa</h1>
        <p className={estilos.ayuda}>Nada de esta página envía avisos ni escribe en la base.</p>

        <section className={estilos.bloque}>
          <h2 className={estilos.h2}>La tarjeta del Inicio</h2>
          <nav className={estilos.opciones} aria-label="Fase de la tarjeta">
            {TARJETAS.map((t) => (
              <Link key={t} href={enlace({ tarjeta: t })} aria-current={t === tarjeta ? 'page' : undefined}>
                {t}
              </Link>
            ))}
          </nav>
          <PreguntaAvisos key={tarjeta} preferencias={{ rechazos: 0, ultimoRechazo: null, apagadosAMano: false }} vistaPrevia={tarjeta} />
        </section>

        <section className={estilos.bloque}>
          <h2 className={estilos.h2}>La ventana de la campana</h2>
          <nav className={estilos.opciones} aria-label="Estado de la ventana">
            {Object.keys(VENTANAS).map((v) => (
              <Link key={v} href={enlace({ ventana: v })}>
                {v}
              </Link>
            ))}
          </nav>
          {ventana && <VentanaAvisos key={uno('ventana')} vistaPrevia={ventana} />}
        </section>

        <section className={estilos.bloque}>
          <h2 className={estilos.h2}>
            Lo que recibiría un socio · Hasta {cantidad} al día · {candidatos} beneficios hoy
          </h2>
          <nav className={estilos.opciones} aria-label="Simulación">
            {CANTIDADES.map((c) => (
              <Link key={c} href={enlace({ cantidad: String(c) })}>
                Hasta {c}
              </Link>
            ))}
            <Link href={enlace({ semilla: String(semilla + 1) })}>Otro sorteo</Link>
            <Link href={enlace({ dias: '7' })}>7 días</Link>
          </nav>
          {simulacion.map((dia) => (
            <div key={dia.fecha} className={estilos.dia}>
              <h3 className={estilos.h3}>{dia.fecha}</h3>
              <ol className={estilos.lista}>
                {dia.filas.map((f) => (
                  <li key={f.orden} className={estilos.fila}>
                    <span className={estilos.hora}>
                      {formatearHora(`${String(Math.floor(f.minuto / 60)).padStart(2, '0')}:${String(f.minuto % 60).padStart(2, '0')}`)}
                      <small>
                        {NOMBRE_TRAMO[f.tramo]} · {f.tipo}
                      </small>
                    </span>
                    {f.texto && f.elegido ? (
                      <span className={estilos.notificacion}>
                        <strong>{f.texto.titulo}</strong>
                        <span>{f.texto.cuerpo}</span>
                        <small>
                          {f.elegido.comercioNombre} · promo {f.elegido.promocionId} ·{' '}
                          {grupoDeComercio(f.elegido.categorias)} · {f.texto.propio ? 'mensaje propio' : 'plantilla'}
                        </small>
                      </span>
                    ) : (
                      <span className={estilos.vacio}>Ningún beneficio disponible a esa hora: no se envía.</span>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </section>
      </main>
    </div>
    </ProveedorCarnet>
  )
}
