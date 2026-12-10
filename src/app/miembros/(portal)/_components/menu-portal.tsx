'use client'

import { useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowRight, Bell, ChevronRight, Home, IdCard, LogOut, Menu, Receipt, Store, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { pedirVentanaAvisos } from '@/components/avisos/push-cliente'
import { useAvisosActivosAqui } from '@/components/avisos/estado-aqui'
import { esDestinoActivo } from '@/lib/miembros/navegacion-portal'
import menu from '@/app/(publico)/_components/menu-movil-publico.module.css'
import { cerrarSesionMiembro } from '../../login/actions'
import { useAbrirCarnet } from './boton-carnet'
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
    2. «NAVEGAR»: Inicio, Comercios y Movimientos, filas con icono y flecha;
       la de la página actual lo dice con `aria-current` y un «Estás aquí».
    3. «TU CUENTA»: los avisos, con su estado en palabras y el punto dorado
       si este teléfono los recibe.
    4. Abajo, en la zona del pulgar, «Cerrar sesión» como botón: es una
       acción, no un destino.

  DOS PIEZAS, como el carnet y los avisos: el botón vive en la cabecera
  negra y la hoja FUERA de ella (un `<dialog>` hereda los tokens de sus
  ancestros y saldría oscura). Se hablan con un almacén mínimo, que además
  le da al botón su `aria-expanded`.

  Abrir el carnet o los avisos desde aquí cierra el menú y abre la otra
  ventana EN EL MISMO TOQUE: los avisos piden el permiso del teléfono, y en
  el iPhone eso solo vale dentro del gesto.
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

export function BotonMenuPortal({ className }: { className?: string }) {
  const estaAbierto = useMenuAbierto()
  return (
    <Button
      variant="secondary"
      size="sm"
      pildora
      className={className}
      icon={<Menu size={17} aria-hidden="true" />}
      aria-label="Abrir menú"
      aria-haspopup="dialog"
      aria-expanded={estaAbierto}
      onClick={() => ponerAbierto(true)}
    />
  )
}

/* --- La hoja --------------------------------------------------------------- */

const DESTINOS: { href: string; texto: string; icono: LucideIcon }[] = [
  { href: '/miembros', texto: 'Inicio', icono: Home },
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
  const avisosActivos = useAvisosActivosAqui()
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
              <li>
                <button
                  type="button"
                  className={[menu.fila, estilos.filaBoton].join(' ')}
                  onClick={() => {
                    cerrar()
                    // En el mismo toque: la ventana puede pedir el permiso.
                    pedirVentanaAvisos()
                  }}
                >
                  <span className={[menu.filaIcono, estilos.conPunto].join(' ')} aria-hidden="true">
                    <Bell size={18} />
                    {avisosActivos && <span className={estilos.punto} />}
                  </span>
                  <span className={[menu.filaTexto, estilos.textos].join(' ')}>
                    Avisos de beneficios
                    {avisosActivos !== null && (
                      <span className={estilos.nota}>
                        {avisosActivos ? 'Activados en este teléfono' : 'Desactivados'}
                      </span>
                    )}
                  </span>
                  <ChevronRight size={17} aria-hidden="true" className={menu.filaFlecha} />
                </button>
              </li>
            </ul>
          </section>
        )}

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
