'use client'

import { useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowRight, Bell, ChevronRight, IdCard, LogOut, Menu, Receipt, Store, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { pedirBandeja } from '@/components/avisos/bandeja'
import { useAvisosSinVer } from '@/components/avisos/bandeja-estado'
import { textoSinVer } from '@/lib/avisos/bandeja'
import { esDestinoActivo } from '@/lib/miembros/navegacion-portal'
import menu from '@/app/(publico)/_components/menu-movil-publico.module.css'
import { cerrarSesionMiembro } from '../../login/actions'
import { useAbrirCarnet } from './boton-carnet'
import { FilasConfiguracion } from './configuracion'
import estilos from './menu-portal.module.css'

/*
  EL MENÚ DEL TELÉFONO DEL PORTAL DE MIEMBROS  ·  10/12/2026
  ---------------------------------------------------------------------------
  Encargo: «mejor un icono de hamburguesa que, si le doy clic, abra el menú
  como en cluborum.com, para evitar saturación de espacio». Con la campana de
  los avisos la cabecera llevaba cuatro círculos; ahora, bajo 768px, lleva
  DOS: el carnet —lo que se usa en la caja, cientos de veces: sigue a un
  toque— y el menú. Desde 768px no cambia nada (la navegación y los botones
  caben como texto).

  ES EL MENÚ DE LA FACHADA, por construcción: importa su hoja
  (`menu-movil-publico.module.css`), así que filas, tarjeta destacada,
  rótulos, acciones y movimiento son los mismos. Tres bloques, cada uno
  dicho por su FORMA:

    1. EL CARNET, en la tarjeta destacada (como «Ver todos los comercios»
       en la fachada): con el nombre y el número del socio, abre el carnet
       encima.
    2. «NAVEGAR»: Comercios y Movimientos, filas con icono y flecha; la de
       la página actual lo dice con `aria-current` y un «Estás aquí».
       Sin «Inicio» (10/12/2026: «no es necesario»: el logo ya lleva ahí).
    3. «TU CUENTA»: las NOTIFICACIONES (la bandeja de la campana), con
       cuántas hay sin ver.
    4. «CONFIGURACIÓN»: los ajustes de los avisos y cambiar la contraseña
       (`FilasConfiguracion`, las mismas filas que el engranaje del
       ordenador).
    5. Abajo, en la zona del pulgar, «Cerrar sesión» como botón: es una
       acción, no un destino.

  La hamburguesa lleva un PUNTO DORADO si hay notificaciones sin ver (y su
  nombre accesible lo dice): en el teléfono la campana vive aquí dentro.

  DOS PIEZAS, como el carnet y los avisos: el botón vive en la cabecera
  negra y la hoja FUERA de ella (un `<dialog>` hereda los tokens de sus
  ancestros y saldría oscura). Se hablan con un almacén mínimo, que además
  le da al botón su `aria-expanded`.

  Abrir el carnet, la bandeja o un ajuste desde aquí cierra el menú y abre
  la otra ventana EN EL MISMO TOQUE: los avisos piden el permiso del
  teléfono, y en el iPhone eso solo vale dentro del gesto.
*/

/* --- El almacén: ¿está abierto? ------------------------------------------ */

let abierto = false
const oyentes = new Set<() => void>()

function ponerAbierto(valor: boolean) {
  if (abierto === valor) return
  abierto = valor
  for (const oyente of oyentes) oyente()
}

function suscribirse(oyente: () => void) {
  oyentes.add(oyente)
  return () => {
    oyentes.delete(oyente)
  }
}

function useMenuAbierto(): boolean {
  return useSyncExternalStore(
    suscribirse,
    () => abierto,
    () => false,
  )
}

/* --- El botón de la cabecera ---------------------------------------------- */

export function BotonMenuPortal({ className, conAvisos }: { className?: string; conAvisos: boolean }) {
  return conAvisos ? <BotonMenuConAvisos className={className} /> : <BotonMenu className={className} sinVer={null} />
}

function BotonMenuConAvisos({ className }: { className?: string }) {
  return <BotonMenu className={className} sinVer={useAvisosSinVer()} />
}

function BotonMenu({ className, sinVer }: { className?: string; sinVer: number | null }) {
  const estaAbierto = useMenuAbierto()
  return (
    <Button
      variant="secondary"
      size="sm"
      pildora
      className={[className, estilos.conPunto].filter(Boolean).join(' ')}
      iconOnly
      icon={<Menu size={17} aria-hidden="true" />}
      aria-label={sinVer ? `Abrir menú (${textoSinVer(sinVer)})` : 'Abrir menú'}
      aria-haspopup="dialog"
      aria-expanded={estaAbierto}
      onClick={() => ponerAbierto(true)}
    >
      {sinVer ? <span key={sinVer} className={estilos.puntoCabecera} aria-hidden="true" /> : null}
    </Button>
  )
}

/* --- La hoja --------------------------------------------------------------- */

const DESTINOS: { href: string; texto: string; icono: LucideIcon }[] = [
  { href: '/miembros#comercios', texto: 'Comercios', icono: Store },
  { href: '/miembros/movimientos', texto: 'Movimientos', icono: Receipt },
]

export function MenuPortal({
  nombre,
  numero,
  conCarnet,
  conAvisos,
}: {
  nombre: string | null
  numero: string | null
  conCarnet: boolean
  conAvisos: boolean
}) {
  const estaAbierto = useMenuAbierto()
  const pathname = usePathname()
  const abrirCarnet = useAbrirCarnet()
  const cerrar = () => ponerAbierto(false)
  const primerNombre = nombre?.trim().split(/\s+/)[0] ?? null

  return (
    <Sheet open={estaAbierto} onClose={cerrar} title="Menú" detent="large">
      <div className={menu.menu}>
        {conCarnet && (
          <button
            type="button"
            className={[menu.destacado, estilos.tarjeta].join(' ')}
            onClick={() => {
              cerrar()
              abrirCarnet()
            }}
          >
            <span className={menu.destacadoIcono} aria-hidden="true">
              <IdCard size={20} />
            </span>
            <span className={menu.destacadoTextos}>
              <span className={menu.destacadoTitulo}>
                {primerNombre ? `Mi carnet, ${primerNombre}` : 'Mi carnet'}
              </span>
              <span className={menu.destacadoBajada}>
                {numero ? `Nº ${numero} · ` : ''}Muéstralo en la caja
              </span>
            </span>
            <ArrowRight size={18} aria-hidden="true" className={menu.destacadoFlecha} />
          </button>
        )}

        <nav aria-labelledby="menu-portal-navegar">
          <p id="menu-portal-navegar" className={menu.rotulo}>
            Navegar
          </p>
          <ul className={menu.lista}>
            {DESTINOS.map(({ href, texto, icono: Icono }) => {
              const actual = esDestinoActivo(pathname, href)
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={menu.fila}
                    aria-current={actual ? 'page' : undefined}
                    onClick={cerrar}
                  >
                    <span className={menu.filaIcono} aria-hidden="true">
                      <Icono size={18} />
                    </span>
                    <span className={[menu.filaTexto, estilos.textos].join(' ')}>
                      {texto}
                      {actual && <span className={estilos.nota}>Estás aquí</span>}
                    </span>
                    <ChevronRight size={17} aria-hidden="true" className={menu.filaFlecha} />
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {conAvisos && (
          <section aria-labelledby="menu-portal-cuenta">
            <p id="menu-portal-cuenta" className={menu.rotulo}>
              Tu cuenta
            </p>
            <ul className={menu.lista}>
              <FilaNotificaciones alElegir={cerrar} />
            </ul>
          </section>
        )}

        <section aria-labelledby="menu-portal-configuracion">
          <p id="menu-portal-configuracion" className={menu.rotulo}>
            Configuración
          </p>
          <FilasConfiguracion conAvisos={conAvisos} alElegir={cerrar} />
        </section>

        <form action={cerrarSesionMiembro} className={menu.acciones}>
          <Button
            type="submit"
            variant="secondary"
            size="lg"
            pildora
            fullWidth
            icon={<LogOut size={17} aria-hidden="true" />}
          >
            Cerrar sesión
          </Button>
        </form>
      </div>
    </Sheet>
  )
}

/** «Notificaciones»: abre la bandeja de la campana, con cuántas hay sin ver. */
function FilaNotificaciones({ alElegir }: { alElegir: () => void }) {
  const sinVer = useAvisosSinVer()
  return (
    <li>
      <button
        type="button"
        className={[menu.fila, estilos.filaBoton].join(' ')}
        onClick={() => {
          alElegir()
          pedirBandeja()
        }}
      >
        <span className={[menu.filaIcono, estilos.conPunto].join(' ')} aria-hidden="true">
          <Bell size={18} />
          {sinVer ? <span className={estilos.punto} /> : null}
        </span>
        <span className={[menu.filaTexto, estilos.textos].join(' ')}>
          Notificaciones
          {sinVer !== null && <span className={estilos.nota}>{textoSinVer(sinVer)}</span>}
        </span>
        <ChevronRight size={17} aria-hidden="true" className={menu.filaFlecha} />
      </button>
    </li>
  )
}
