'use client'

import { useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowRight, ChevronRight, IdCard, LogOut, Menu, Receipt, Store, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { esDestinoActivo } from '@/lib/miembros/navegacion-portal'
import menu from '@/app/(publico)/_components/menu-movil-publico.module.css'
import { cerrarSesionMiembro } from '../../login/actions'
import { useAbrirCarnet } from './boton-carnet'
import { FilasConfiguracion } from './configuracion'
import estilos from './menu-portal.module.css'
import { BotonEnviar } from '@/components/ui/boton-enviar'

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
    3. «CONFIGURACIÓN»: los ajustes de los avisos y cambiar la contraseña
       (`FilasConfiguracion`, las mismas filas que el engranaje del
       ordenador).
    4. Abajo, en la zona del pulgar, «Cerrar sesión» como botón: es una
       acción, no un destino.

  Las NOTIFICACIONES no van aquí: la campana está en la cabecera, al lado
  del carnet, también en el teléfono (10/12/2026: «para que sea más fácil
  su acceso»).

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

export function BotonMenuPortal({ className }: { className?: string }) {
  const estaAbierto = useMenuAbierto()
  return (
    <Button
      variant="secondary"
      size="sm"
      pildora
      iconOnly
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

        <section aria-labelledby="menu-portal-configuracion">
          <p id="menu-portal-configuracion" className={menu.rotulo}>
            Configuración
          </p>
          <FilasConfiguracion conAvisos={conAvisos} alElegir={cerrar} />
        </section>

        <form data-directo action={cerrarSesionMiembro} className={menu.acciones}>
          <BotonEnviar
            type="submit"
            variant="secondary"
            size="lg"
            pildora
            fullWidth
            icon={<LogOut size={17} aria-hidden="true" />}
          >
            Cerrar sesión
          </BotonEnviar>
        </form>
      </div>
    </Sheet>
  )
}
