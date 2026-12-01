/*
  EL JAVASCRIPT COMPILADO, PARA QUE ARRANQUE EN UN NAVEGADOR ANTIGUO
  ·  01/12/2026
  ---------------------------------------------------------------------------
  `browserslist` (package.json) ya baja la sintaxis de casi todo. Quedan tres
  cosas que un navegador de 2017 no perdona, porque UN error de sintaxis
  descarta el archivo entero y el sitio se queda sin botones:

    1. `globalThis`: lo usa la primera línea de TODOS los archivos de
       Turbopack y no existe antes de Chrome 71. Se define antes.
    2. `for await` e `import("paquete")` suelto (el de OpenTelemetry en
       Supabase, que en un navegador siempre falla y ya se espera).
    3. Funciones que faltan (`Object.hasOwn`, `popover`…). Se cargan ANTES
       de arrancar y solo en el navegador al que le falten. Van aquí, al
       principio del archivo que lo arranca todo, y no en un `<script>` de la
       página: los archivos de Next son `async` y podrían ejecutarse antes.
       Por eso la petición es SÍNCRONA: no puede arrancar nada sin ellas. Un
       navegador moderno no hace ninguna petición.
*/

const GLOBAL = 'if(typeof globalThis==="undefined")self.globalThis=self;'

/** Las funciones del lenguaje que faltan (core-js, 89 KB comprimido). */
export const RUTA_LENGUAJE = '/compat/core-js-3.51.0.min.js'
/** Las del navegador: menús (`popover`), ventanas, `ResizeObserver`… */
export const RUTA_NAVEGADOR = '/compat/antiguo.js'

/** Lo que carga lo que falte, en ES5. `huella` renueva la caché. */
export function cargador(huella: string): string {
  return (
    '(function(w,d){if(!d||w.__orumCompat)return;w.__orumCompat=1;' +
    'function c(u){try{var x=new XMLHttpRequest();x.open("GET",u+"?v=' +
    huella +
    '",false);x.send();' +
    'if(x.status===200){var s=d.createElement("script");s.text=x.responseText;d.head.appendChild(s);d.head.removeChild(s)}}' +
    'catch(e){}}' +
    // `clamp` y no una función: Next ya le añade algunas a los de 2017.
    'var l=!(w.CSS&&w.CSS.supports("width","clamp(0px,1px,2px)")),p=w.HTMLElement.prototype;w.__orumAntiguo=l;' +
    `if(l||!Object.hasOwn||![].at||!w.structuredClone)c("${RUTA_LENGUAJE}");` +
    'if(l||!("popover" in p)||!("requestSubmit" in w.HTMLFormElement.prototype)||!w.ResizeObserver||' +
    '!w.HTMLDialogElement||!w.HTMLDialogElement.prototype.showModal||!w.AbortController||!w.AbortSignal.timeout||' +
    `!(w.crypto&&w.crypto.randomUUID)||!p.replaceChildren||!p.getAnimations)c("${RUTA_NAVEGADOR}");` +
    '})(self,self.document);'
  )
}

/** `import("paquete")`: en un navegador, un nombre suelto nunca se resuelve. */
export function sinImportSuelto(codigo: string): string {
  return codigo.replace(
    /\bimport\((["'])(?![./]|https?:)[^"']+\1\)/g,
    'Promise.reject(Error("No disponible en el navegador"))',
  )
}

/** El archivo que arranca la página (el runtime de Turbopack). */
export const esArranque = (nombre: string) => /(^|[\\/])turbopack-[^\\/]*\.js$/.test(nombre)

/** Pone delante lo que necesita. Deja en su sitio un `"use strict"` inicial. */
export function conPrefijo(nombre: string, codigo: string, huella: string): string {
  const prefijo = (codigo.includes('globalThis') ? GLOBAL : '') + (esArranque(nombre) ? cargador(huella) : '')
  if (!prefijo) return codigo
  const estricto = /^\s*(["'])use strict\1;?/.exec(codigo)?.[0] ?? ''
  return estricto + prefijo + codigo.slice(estricto.length)
}

/**
 * Lo único que puede quedarse en sintaxis nueva: el motor del editor de
 * videos del panel (Mediabunny usa `BigInt`). Se descarga solo al abrir ese
 * editor, que además necesita WebCodecs (Chrome 94): en un navegador antiguo
 * el editor ya dice que no puede abrir el video.
 */
export const puedeSerModerno = (codigo: string) => /mediabunny/i.test(codigo)
