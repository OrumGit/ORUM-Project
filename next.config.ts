import type { NextConfig } from 'next'
import { adaptarCompilacion, huellaCompat } from './src/lib/compat/compilacion'
import { ANCHOS_PANTALLA, ANCHOS_PIEZA, BUCKETS } from './src/lib/imagenes/miniatura'

/*
  Cabeceras de seguridad.

  El navegador solo aplica lo que le decimos que aplique: sin estas cabeceras,
  cualquier página del panel se puede meter en un <iframe> ajeno, el navegador
  adivina tipos MIME, y la URL completa —con identificadores de miembro— viaja
  como `Referer` a cualquier dominio externo que se enlace.

  No hay CSP todavía a propósito: Next inyecta scripts en línea y una CSP mal
  puesta rompe la aplicación entera en producción sin avisar en desarrollo.
  Necesita hacerse con nonces y probarse desplegada; queda anotado como tarea.
*/
const cabecerasSeguridad = [
  // Nadie puede embeber el panel: defensa contra clickjacking.
  { key: 'X-Frame-Options', value: 'DENY' },

  // Y su equivalente moderno, que además cubre <embed> y <object>.
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },

  // El navegador respeta el Content-Type declarado en vez de adivinarlo.
  { key: 'X-Content-Type-Options', value: 'nosniff' },

  /*
    Al salir a un dominio externo —el enlace de WhatsApp, el logo de un
    comercio— solo se envía el origen, nunca la ruta. Sin esto,
    `/admin/miembros/42/editar` acabaría en los registros de terceros.
  */
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },

  /*
    Se deniegan por defecto las capacidades que el panel no usa. La cámara se
    permite en el MISMO origen porque el Portal de Comercios escanea códigos QR:
    denegarla del todo rompería la herramienta de caja.
  */
  {
    key: 'Permissions-Policy',
    value: 'camera=(self), microphone=(), geolocation=(), payment=(), usb=()',
  },

  /*
    HTTPS obligatorio durante un año, subdominios incluidos.

    El navegador solo la respeta si ya llegó por HTTPS, así que en local no
    estorba. Sin ella, la primera visita de cada usuario viaja en claro y la
    cookie de sesión es interceptable en una red compartida.
  */
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains',
  },
]

const nextConfig: NextConfig = {
  /*
    LAS FOTOS DE LOS COMERCIOS, REDUCIDAS (14/12/2026, `lib/imagenes/miniatura.ts`).
    Solo los buckets públicos de NUESTRO Supabase: abrir esto a cualquier
    dirección dejaría a un tercero gastar el optimizador. Un año de caché:
    cada foto nueva llega con otra dirección (`?v=`).
  */
  images: {
    remotePatterns: BUCKETS.map((bucket) => ({
      protocol: 'https' as const,
      hostname: new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://sin-configurar.supabase.co').hostname,
      pathname: `/storage/v1/object/public/${bucket}/**`,
    })),
    deviceSizes: ANCHOS_PANTALLA,
    imageSizes: ANCHOS_PIEZA,
    minimumCacheTTL: 31536000,
  },
  /*
    NAVEGADORES ANTIGUOS (01/12/2026, reporte de un cliente con un teléfono de
    2017: la fachada salía rota y los botones no respondían). El mínimo está
    en `browserslist` (package.json) y el resto, en `src/lib/compat`:
      · `runAfterProductionCompile` adapta el CSS y el JavaScript compilados
        y hace FALLAR la compilación si algo no se entendería.
      · `outputHashSalt` renueva el nombre de los archivos cuando cambia esa
        adaptación: Vercel y la app instalada los guardan por su nombre.
      · Las propiedades lógicas, `:is()` y `clamp()` las adapta `lib/compat`:
        la versión de Lightning CSS cambia la especificidad para TODOS.
  */
  outputHashSalt: huellaCompat(),
  compiler: { runAfterProductionCompile: adaptarCompilacion },
  experimental: {
    lightningCssFeatures: {
      exclude: ['logical-properties', 'selectors', 'clamp-function', 'font-family-system-ui'],
    },
  },

  async headers() {
    return [{ source: '/:path*', headers: cabecerasSeguridad }]
  },
}

export default nextConfig
