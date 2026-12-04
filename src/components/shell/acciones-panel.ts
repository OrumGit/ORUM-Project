import {
  BarChart3,
  CreditCard,
  Receipt,
  RefreshCw,
  Images,
  KeyRound,
  Megaphone,
  ScrollText,
  Store,
  UserCog,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { RolCodigo } from '@/lib/supabase/database.types'

/*
  LO QUE SE PUEDE HACER DESDE EL BUSCADOR  ·  destinos y «crear»
  ---------------------------------------------------------------------------
  El buscador de la barra de arriba (`BuscadorPanel`) mezcla dos cosas: los
  miembros que coinciden con lo escrito y estas acciones. Vivían dentro de la
  antigua paleta de comandos; se sacaron aquí al retirarla (15/10/2026: «no
  quiero que aparezcan comandos; además quiero facilidad»).

  El rol filtra lo que se OFRECE, nada más: la autorización real sigue en
  `requireRol` de cada página y acción.
*/

export type AccionPanel = {
  id: string
  label: string
  /** Una pista corta debajo del nombre. */
  hint?: string
  icon: LucideIcon
  href: string
  soloSuperAdmin?: boolean
  /** Solo el empleado («Mis ventas»: el administrador ve las de todos en Usuarios). */
  soloEmpleado?: boolean
  /** Palabras que también la encuentran («vender», «socio»…). */
  claves?: string
}

const ACCIONES: AccionPanel[] = [
  {
    id: 'nuevo-miembro',
    label: 'Registrar miembro y vender membresía',
    hint: 'Socio, acceso y primera membresía',
    icon: UserPlus,
    href: '/OrumAdminLogin/miembros/nuevo',
    claves: 'vender socio cliente nuevo alta',
  },
  {
    id: 'renovar',
    label: 'Renovar membresía',
    hint: 'Con el número del carnet',
    icon: RefreshCw,
    href: '/OrumAdminLogin/renovar',
    claves: 'renovacion numero carnet pagar',
  },
  {
    id: 'mis-ventas',
    label: 'Mis ventas',
    hint: 'Las membresías que has vendido',
    icon: Receipt,
    href: '/OrumAdminLogin/mis-ventas',
    soloEmpleado: true,
    claves: 'vendidas membresias cuantas',
  },
  // Los miembros, solo el administrador (04/12/2026).
  {
    id: 'miembros',
    label: 'Ver miembros',
    icon: Users,
    href: '/OrumAdminLogin/miembros',
    soloSuperAdmin: true,
    claves: 'socios',
  },
  {
    id: 'comercios',
    label: 'Ver comercios',
    icon: Store,
    href: '/OrumAdminLogin/comercios',
    soloSuperAdmin: true,
    claves: 'aliados negocios',
  },
  {
    id: 'nuevo-comercio',
    label: 'Nuevo comercio aliado',
    icon: Store,
    href: '/OrumAdminLogin/comercios/nuevo',
    soloSuperAdmin: true,
    claves: 'crear aliado negocio',
  },
  {
    id: 'metricas',
    label: 'Ver métricas',
    icon: BarChart3,
    href: '/OrumAdminLogin/metricas',
    soloSuperAdmin: true,
    claves: 'estadisticas ventas cifras',
  },
  {
    id: 'bitacora',
    label: 'Ver bitácora',
    hint: 'Quién hizo qué',
    icon: ScrollText,
    href: '/OrumAdminLogin/bitacora',
    soloSuperAdmin: true,
    claves: 'historial cambios actividad',
  },
  {
    id: 'planes',
    label: 'Ver planes de membresía',
    icon: CreditCard,
    href: '/OrumAdminLogin/planes',
    soloSuperAdmin: true,
    claves: 'precios',
  },
  {
    id: 'usuarios',
    label: 'Ver usuarios del panel',
    icon: UserCog,
    href: '/OrumAdminLogin/usuarios',
    soloSuperAdmin: true,
    claves: 'equipo empleados',
  },
  {
    id: 'nuevo-usuario',
    label: 'Nuevo usuario del panel',
    icon: UserCog,
    href: '/OrumAdminLogin/usuarios/nuevo',
    soloSuperAdmin: true,
    claves: 'empleado',
  },
  {
    id: 'novedades',
    label: 'Ver novedades',
    icon: Megaphone,
    href: '/OrumAdminLogin/anuncios',
    soloSuperAdmin: true,
    claves: 'anuncios noticias',
  },
  {
    id: 'nueva-novedad',
    label: 'Publicar una novedad',
    icon: Megaphone,
    href: '/OrumAdminLogin/anuncios/nuevo',
    soloSuperAdmin: true,
    claves: 'anuncio',
  },
  {
    id: 'publicidad',
    label: 'Publicidad de la portada',
    icon: Images,
    href: '/OrumAdminLogin/publicidad',
    soloSuperAdmin: true,
    claves: 'carrusel imagenes',
  },
  {
    id: 'password',
    label: 'Cambiar mi contraseña',
    icon: KeyRound,
    href: '/OrumAdminLogin/cuenta/password',
    claves: 'clave cuenta',
  },
]

/** Minúsculas y sin tildes, para comparar como lo escribe la gente. */
function plano(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

/** Las acciones que ve un rol, filtradas por lo escrito (todas si no hay nada). */
export function accionesPara(rol: RolCodigo, consulta: string): AccionPanel[] {
  const permitidas = ACCIONES.filter(
    (a) => (!a.soloSuperAdmin || rol === 'super_admin') && (!a.soloEmpleado || rol === 'empleado'),
  )
  const palabras = plano(consulta).split(/\s+/).filter(Boolean)
  if (palabras.length === 0) return permitidas
  return permitidas.filter((a) => {
    const texto = plano(`${a.label} ${a.hint ?? ''} ${a.claves ?? ''}`)
    return palabras.every((p) => texto.includes(p))
  })
}
