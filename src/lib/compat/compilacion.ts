import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { adaptarCss, leerVariables, type PostCss } from './css'
import { conPrefijo, esArranque, puedeSerModerno, RUTA_LENGUAJE, RUTA_NAVEGADOR, sinImportSuelto } from './js'

/*
  EL PASO QUE ADAPTA LA COMPILACIÓN  ·  01/12/2026
  ---------------------------------------------------------------------------
  Lo llama `next.config.ts` (`compiler.runAfterProductionCompile`): después de
  compilar y ANTES de que Next o Vercel empaqueten nada. Recorre
  `.next/static`, adapta el CSS y el JavaScript y COMPRUEBA el resultado: si
  un archivo quedara en una sintaxis que un navegador de 2017 no entiende, la
  compilación FALLA con su nombre. Es la salvaguarda: una actualización de
  una librería no puede volver a dejar fuera a esos teléfonos sin avisar.

  ⚠️ LOS NOMBRES DE LOS ARCHIVOS SON PARA SIEMPRE. Vercel comparte
  `/_next/static/immutable/*` entre despliegues, y la app instalada los guarda
  por su nombre, que Next calcula ANTES de este paso. Mismo nombre tiene que
  ser mismo contenido, y lo garantizan dos cosas:
    · `huellaCompat()` va en `outputHashSalt`: si cambia algo de
      `lib/compat`, de `public/compat`, de los tokens o la versión de Next,
      cambian los nombres.
    · cada archivo se adapta solo con su contenido y esos tokens.
  Por eso los tokens salen de `HOJAS_DE_TOKENS` y no del CSS de la
  compilación. Si una hoja nueva define colores para todo el sitio, va ahí.

  Solo en producción: `next dev` no pasa por aquí.
*/

const HOJAS_DE_TOKENS = ['src/styles/tokens.css', 'src/app/globals.css']

const FUENTES = [
  'src/lib/compat/compilacion.ts',
  'src/lib/compat/css.ts',
  'src/lib/compat/js.ts',
  'src/lib/compat/valores.ts',
  `public${RUTA_LENGUAJE}`,
  `public${RUTA_NAVEGADOR}`,
  ...HOJAS_DE_TOKENS,
]

const leer = (ruta: string) => readFileSync(ruta, 'utf8')

/** Cambia si cambia cualquier cosa que decida el resultado de este paso. */
export function huellaCompat(proyecto: string = process.cwd()): string {
  const hash = createHash('sha256')
  for (const f of FUENTES) {
    // Los finales de línea no cuentan: Windows y Vercel dan la misma huella.
    hash.update(f).update(leer(join(proyecto, f)).replace(/\r\n/g, '\n'))
  }
  hash.update((JSON.parse(leer(join(proyecto, 'node_modules/next/package.json'))) as { version: string }).version)
  return hash.digest('hex').slice(0, 12)
}

type Acorn = { parse(codigo: string, opciones: { ecmaVersion: number; sourceType: 'script' }): unknown }
type Swc = {
  loadBindings(): Promise<unknown>
  transform(codigo: string, opciones: Record<string, unknown>): Promise<{ code: string }>
}

/** El mensaje de error si no es ES2017, o `null` si lo entiende un navegador de 2017. */
function errorDeSintaxis(acorn: Acorn, codigo: string): string | null {
  try {
    acorn.parse(codigo, { ecmaVersion: 2017, sourceType: 'script' })
    return null
  } catch (e) {
    return (e as Error).message
  }
}

function archivosDe(carpeta: string, extension: string): string[] {
  return readdirSync(carpeta, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && f.name.endsWith(extension))
    .map((f) => join(f.parentPath, f.name))
    .sort()
}

export async function adaptarCompilacion({
  projectDir,
  distDir,
}: {
  projectDir: string
  distDir: string
}): Promise<void> {
  const estatico = join(distDir, 'static')
  if (!existsSync(estatico)) throw new Error(`No existe ${estatico}`)

  // Las herramientas son las que ya trae Next: ni una dependencia nueva.
  const deNext = createRequire(createRequire(join(projectDir, 'package.json')).resolve('next/package.json'))
  const postcss = deNext('postcss') as PostCss
  const acorn = deNext('./dist/compiled/acorn') as Acorn
  const swc = deNext('./dist/build/swc') as Swc
  const huella = huellaCompat(projectDir)

  const tokens = new Map<string, string>()
  for (const hoja of HOJAS_DE_TOKENS) leerVariables(postcss, leer(join(projectDir, hoja)), tokens)

  const hojas = archivosDe(estatico, '.css')
  for (const f of hojas) writeFileSync(f, adaptarCss(postcss, leer(f), tokens))

  await swc.loadBindings()
  const scripts = archivosDe(estatico, '.js')
  const fallos: string[] = []
  let convertidos = 0
  for (const f of scripts) {
    const original = leer(f)
    let codigo = original
    if (errorDeSintaxis(acorn, codigo)) {
      codigo = sinImportSuelto(codigo)
      if (errorDeSintaxis(acorn, codigo) && !puedeSerModerno(codigo)) {
        /* `es2016` y no `es2017`: con `es2017`, SWC deja pasar `for await`. */
        const salida = await swc.transform(codigo, {
          filename: f,
          isModule: false,
          sourceMaps: false,
          minify: true,
          jsc: {
            target: 'es2016',
            parser: { syntax: 'ecmascript' },
            externalHelpers: false,
            minify: { compress: false, mangle: false },
          },
        })
        codigo = salida.code
      }
      convertidos++
    }
    codigo = conPrefijo(f, codigo, huella)
    const error = puedeSerModerno(codigo) ? null : errorDeSintaxis(acorn, codigo)
    if (error) fallos.push(`${f}: ${error}`)
    if (codigo !== original) writeFileSync(f, codigo)
  }

  if (!scripts.some(esArranque)) {
    fallos.push('No hay ningún archivo `turbopack-*.js`: nadie cargaría las funciones que faltan.')
  }
  if (fallos.length) {
    throw new Error(
      `Compatibilidad: esto no funcionaría en un navegador antiguo (ver src/lib/compat).\n${fallos.join('\n')}`,
    )
  }
  console.log(
    `✓ Compatibilidad: ${hojas.length} hojas y ${scripts.length} scripts (${convertidos} convertidos), huella ${huella}`,
  )
}
