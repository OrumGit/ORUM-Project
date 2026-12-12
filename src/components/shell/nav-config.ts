import {
  BarChart3,
  CreditCard,
  Home,
  Images,
  LayoutGrid,
  Megaphone,
  MessageSquareText,
  Receipt,
  RefreshCw,
  ScrollText,
  Store,
  UserPlus,
  Users,
  UserCog,
  type LucideIcon,
} from 'lucide-react'
import type { RolCodigo } from '@/lib/supabase/database.types'

/*
  Fuente única de la navegación del portal administrativo.

  Los destinos se filtran por rol AQUÍ, pero eso es solo presentación: la
  autorización real sigue viviendo en `requireRol` dentro de cada página y en
  cada server action. Ocultar un enlace no protege nada.

  Los ítems se nombran por lo que CONTIENEN ("Miembros", "Comercios"), no con
  paraguas vagos: la especificidad hace la navegación predecible.
*/

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  /**
   * Prefijo que marca este ítem como activo. Por defecto es `href`.
   * `/OrumAdminLogin` necesita coincidencia exacta o estaría siempre activo.
   */
  match?: string
  exact?: boolean
}

export type NavGroup = {
  /** Encabezado del grupo. Se omite en el primero, que no necesita título. */
  label?: string
  items: NavItem[]
}

/** Destino de la barra inferior en móvil. */
export type TabItem =
  | ({ kind: 'link' } & NavItem)
  | { kind: 'more'; label: string; icon: LucideIcon }

const INICIO: NavItem = { href: '/OrumAdminLogin', label: 'Inicio', icon: Home, exact: true }
const MIEMBROS: NavItem = { href: '/OrumAdminLogin/miembros', label: 'Miembros', icon: Users }
const COMERCIOS: NavItem = { href: '/OrumAdminLogin/comercios', label: 'Comercios', icon: Store }
const USUARIOS: NavItem = { href: '/OrumAdminLogin/usuarios', label: 'Usuarios', icon: UserCog }
const PLANES: NavItem = { href: '/OrumAdminLogin/planes', label: 'Planes', icon: CreditCard }
const ANUNCIOS: NavItem = { href: '/OrumAdminLogin/anuncios', label: 'Novedades', icon: Megaphone }
const RESENAS: NavItem = { href: '/OrumAdminLogin/resenas', label: 'Reseñas', icon: MessageSquareText }
const PUBLICIDAD: NavItem = { href: '/OrumAdminLogin/publicidad', label: 'Publicidad', icon: Images }
const METRICAS: NavItem = { href: '/OrumAdminLogin/metricas', label: 'Métricas', icon: BarChart3 }
const BITACORA: NavItem = { href: '/OrumAdminLogin/bitacora', label: 'Bitácora', icon: ScrollText }
const RENOVAR: NavItem = { href: '/OrumAdminLogin/renovar', label: 'Renovar', icon: RefreshCw }
const MIS_VENTAS: NavItem = { href: '/OrumAdminLogin/mis-ventas', label: 'Mis ventas', icon: Receipt }

/*
  "Mi contraseña" NO está aquí a propósito.

  La barra de opciones es para los sitios donde se trabaja —miembros,
  comercios, métricas—, y cambiar la contraseña se hace una vez cada muchos
  meses. Tenerla fija ocupaba un hueco de la barra para una tarea que además
  YA vive en el menú de la cuenta: la misma acción listada dos veces en la
  misma pantalla.

  Vive en el menú de la cuenta (escritorio) y en la hoja "Más" (móvil), que es
  donde la gente busca lo suyo. Ambos son parte del shell, no de esta lista.
*/

/**
 * Grupos de la barra de opciones (rediseño del 04/10/2026; antes, la barra
 * lateral), según el rol. Cada grupo se separa del siguiente con un filo.
 */
export function navegacionPara(rol: RolCodigo): NavGroup[] {
  if (rol === 'super_admin') {
    return [
      // Reseñas, con los comercios: se revisan a diario (29/10/2026).
      { items: [INICIO, MIEMBROS, COMERCIOS, RESENAS] },
      // Consultar, no operar. Métricas va primero: se mira a diario; la
      // bitácora solo cuando hay que averiguar quién hizo algo.
      { label: 'Análisis', items: [METRICAS, BITACORA] },
      { label: 'El club', items: [PLANES, ANUNCIOS, PUBLICIDAD, USUARIOS] },
    ]
  }

  /* Empleado (04/12/2026: «únicamente pueden registrar clientes, renovar
     poniendo el número y ver cuántas y cuáles membresías han vendido; la
     información de los miembros es exclusiva del administrador»). Sin
     «Miembros». Registrar va en el botón dorado de la barra de arriba;
     Renovar sí tiene sitio aquí, aunque abra encima: es la mitad de su
     trabajo y no tiene otra puerta. */
  return [{ items: [INICIO, RENOVAR, MIS_VENTAS] }]
}

/**
 * Barra inferior de móvil. Máximo 5 destinos, en la zona del pulgar.
 *
 * SIN «Buscar» (26/11/2026: «ya está en la parte de arriba, no es necesario
 * ponerlo dos veces»): el buscador vive en la barra de arriba, a la vista.
 *
 * Para el empleado, "Vender" apunta directo al flujo estrella —registrar
 * cliente y venderle la membresía—, que es lo que hace todo el día.
 */
export function tabsPara(rol: RolCodigo): TabItem[] {
  const mas = { kind: 'more', label: 'Más', icon: LayoutGrid } as const

  if (rol === 'super_admin') {
    return [
      { kind: 'link', ...INICIO },
      { kind: 'link', ...MIEMBROS },
      { kind: 'link', ...COMERCIOS },
      mas,
    ]
  }

  return [
    { kind: 'link', ...INICIO },
    {
      kind: 'link',
      href: '/OrumAdminLogin/miembros/nuevo',
      label: 'Vender',
      icon: UserPlus,
    },
    { kind: 'link', ...RENOVAR },
    { kind: 'link', ...MIS_VENTAS },
    mas,
  ]
}

/**
 * ¿Está activa esta ruta?
 *
 * Coincidencia por prefijo para que `/OrumAdminLogin/miembros/123/editar` mantenga
 * "Miembros" resaltado, salvo cuando el ítem pide coincidencia exacta.
 */
export function esRutaActiva(item: NavItem, pathname: string): boolean {
  const base = item.match ?? item.href
  if (item.exact) return pathname === base
  return pathname === base || pathname.startsWith(`${base}/`)
}
