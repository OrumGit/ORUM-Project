/*
  LAS FOTOS, AL TAMAÑO EN QUE SE VEN  ·  14/12/2026
  ---------------------------------------------------------------------------
  Las fotos de los comercios se guardan a 1600 px (500 KB de media) y una
  tarjeta del directorio las pinta a 166–240 px: con red lenta, `/explorar`
  bajaba 6,6 MB. Aquí se arma un `srcSet` que pide la MISMA foto reducida y
  en WebP al optimizador de Next (`/_next/image`), que la guarda un año.

  · Solo las fotos públicas de comercios y novedades (`BUCKETS`). La foto de
    un socio o un logotipo alojado en otra web se sirven como están.
  · Devuelve atributos para un `<img>` corriente y no `next/image`: en el
    directorio hay 150 fotos y cada `<Image>` es una raíz más que hidratar.
  · Si el optimizador fallara, `instrumentation-client.ts` pone la original.
  · Los anchos tienen que existir en `images` de `next.config.ts`, que sale
    de este archivo.
  · Para EDITAR una foto se usa siempre la original, nunca esto.
*/

/** Anchos de pantalla completa y anchos de pieza, para `next.config.ts`. */
export const ANCHOS_PANTALLA = [640, 750, 828, 1080, 1200, 1920]
export const ANCHOS_PIEZA = [32, 48, 64, 96, 128, 256, 320, 384, 480]

/** Los buckets PÚBLICOS que se pueden reducir. Nunca el de las fotos de socios. */
export const BUCKETS = ['imagenes-comercios', 'imagenes-anuncios']
const CALIDAD = 75

const PUBLICA = new RegExp(
  `^https://[a-z0-9-]+\\.supabase\\.co/storage/v1/object/public/(?:${BUCKETS.join('|')})/`,
)

/** Dónde va la foto: qué anchos se ofrecen y cuánto mide en pantalla. */
const USOS = {
  /** Tarjeta del directorio: dos por fila en el teléfono, 240 px en el ordenador. */
  tarjeta: { anchos: [256, 320, 480, 640], sizes: '(max-width: 767px) 160px, 240px' },
  /** Destacados de la portada y galería de la ficha. */
  mediana: { anchos: [256, 320, 480, 640, 828], sizes: '264px' },
  /** Portada de la ficha, carrusel y novedades: casi todo el ancho en el teléfono. */
  grande: { anchos: [480, 640, 828, 1080, 1200], sizes: '(max-width: 819px) 92vw, 600px' },
  /** El visor: la foto completa. */
  completa: { anchos: [828, 1080, 1200, 1920], sizes: '100vw' },
  logo: { anchos: [64, 96, 128, 256], sizes: '72px' },
  logoGrande: { anchos: [128, 256, 384, 640], sizes: '176px' },
} as const

export type UsoFoto = keyof typeof USOS

export type AtributosFoto = { src: string; srcSet?: string; sizes?: string }

const reducida = (url: string, ancho: number) =>
  `/_next/image?url=${encodeURIComponent(url)}&w=${ancho}&q=${CALIDAD}`

/** Los atributos de un `<img>` para esa foto: `<img {...foto(url, 'tarjeta')} />`. */
export function foto(url: string, uso: UsoFoto): AtributosFoto {
  if (!PUBLICA.test(url)) return { src: url }
  const { anchos, sizes } = USOS[uso]
  return {
    // Para quien no entienda `srcSet`: una intermedia.
    src: reducida(url, anchos[Math.floor(anchos.length / 2)]),
    srcSet: anchos.map((a) => `${reducida(url, a)} ${a}w`).join(', '),
    sizes,
  }
}

/** La dirección original de una foto reducida, o `null` si no lo es. */
export function originalDe(src: string): string | null {
  const en = src.indexOf('/_next/image?')
  if (en < 0) return null
  const url = new URLSearchParams(src.slice(en + '/_next/image?'.length)).get('url')
  return url && PUBLICA.test(url) ? url : null
}
