# ORUM — Reglas de diseño e interfaz

> **Lee esto antes de tocar una sola línea de interfaz.**
>
> Este archivo lo carga Claude Code automáticamente al abrir el proyecto. Existe
> porque ya pasó una vez: dos sesiones trabajaron en paralelo y construyeron dos
> sistemas de diseño incompatibles sobre los mismos archivos.
>
> **Dirección de arte vigente: v6 — «negro, crema y oro cálido»**, fijada
> el 22/09/2026 a partir de la guía de marca entregada por el cliente. Lo
> aplicado y lo medido está en
> [`.claude/docs/log/v6-crema-oro.md`](.claude/docs/log/v6-crema-oro.md).
>
> **Reemplaza formalmente a la v5** ([`.claude/docs/log/v5-negro-oro.md`](.claude/docs/log/v5-negro-oro.md),
> 15/09/2026), que había ido en la dirección contraria en las dos cosas que
> esta versión deshace. No es un vaivén de gusto de sesión: la v6 viene de una
> identidad de marca real del cliente (logo, paleta y tipografía nombrados por
> archivo), no de una preferencia de quien programaba ese día.
>
> Hereda de la v3, la v4 y la v5 todo lo que no nombra —la sombra en vez del
> trazo, el oro como respuesta al toque, las franjas tonales, las curvas y
> duraciones, la disciplina de los cuatro trabajos del oro— y cambia dos cosas
> de raíz, las mismas dos que la v5 había cambiado, ahora en la dirección
> opuesta:
>
> 1. **Los neutrales claros pasan de NEUTROS a CÁLIDOS**: el blanco puro de la
>    v5 vuelve a ser un crema (`#FAF6EC`). La franja negra **sigue siendo
>    negra en los dos temas** —eso NO cambia— y de hecho se corrigió un bug
>    real donde en tema claro no lo era (ver «Tonalidades» y el log v6, §3).
>    El oro **no se tocó**: se calibró el crema alrededor del oro ya probado.
> 2. **Dos familias tipográficas**: Playfair Display (títulos, vía
>    `--font-display`) + Montserrat (texto, vía `--font-sans`). El serif de
>    display vuelve al sistema, por nombre, porque la guía de marca del
>    cliente lo pide así.
>
> ⚠️ **Queda DEROGADA**: la regla de «una sola familia tipográfica» de la v5.
> Si la encuentras escrita en algún sitio, ese sitio está sin actualizar.
>
> ⚠️ **Los antiguos `--cacao-*` se llaman ahora `--negro-*` (tres crudos) y
> `--franja-*` (los semánticos).** Son la franja negra, en los dos temas, sin
> excepción. Renombrados el 16/10/2026 (ver «Deuda conocida» #6); si encuentras
> un `--cacao-*` en un documento, ese documento está sin actualizar.
>
> Cada dirección sustituye a la anterior
> ([`.claude/docs/DIRECCION-ARTE-v4.md`](.claude/docs/DIRECCION-ARTE-v4.md),
> [`.claude/docs/DIRECCION-ARTE-v3.md`](.claude/docs/DIRECCION-ARTE-v3.md),
> [`.claude/docs/DIRECCION-ARTE-claro.md`](.claude/docs/DIRECCION-ARTE-claro.md))
> **solo en lo que dice**; lo que no nombra sigue vigente. El detalle del porqué
> de cada decisión previa está en
> [`docs/superpowers/specs/2026-08-04-rediseno-visual-orum-design.md`](docs/superpowers/specs/2026-08-04-rediseno-visual-orum-design.md).
>
> Y las restricciones que el propietario levantó —presupuesto del oro, «serif
> solo en h1», sombra solo como jerarquía— están en
> [`.claude/docs/LICENCIA-CREATIVA-v4.md`](.claude/docs/LICENCIA-CREATIVA-v4.md),
> que **sigue vigente**. Lo que ahí NO se levantó es el contraste AA.
>
> Si algo de este archivo y algo de ese documento se contradicen, **gana este
> archivo**: aquí es donde la dirección se traduce a reglas, y aquí es donde se
> arregla la contradicción.

---

## Lo que ORUM es

Club de beneficios por membresía. Dos ejes que no se deben confundir:

- **El producto no es binario.** `planes_membresia` sostiene varios planes con
  precio y duración propios (`precio numeric`, `duracion_meses integer`), y
  `membresias.plan_id` apunta a uno de ellos. Que el carnet muestre `plan.nombre`
  (`src/app/miembros/(portal)/perfil/page.tsx:72`) es correcto, no un defecto.
- **El estado de la membresía sí es binario: vigente o no.** Se deriva siempre
  con `derivarEstadoMembresia` — ver "Estado de membresía" más abajo, que **no
  cambia** con esta revisión.

Cuatro portales: Público, Miembros, Administración y Herramienta de Comercios.

---

## Las cuatro reglas que mandan

Cuando dos opciones compitan, gana la que esté más arriba:

1. **Menor número de clics.** Si un formulario cabe en un overlay, no crea una página.
2. **Rendimiento.** Fluidez a 60fps, respuesta bajo 100ms.
3. **Buenas prácticas.** Accesible, tipado, sin regresiones.
4. **Detalle.** Animación, loader, micro-respuesta. Es lo que separa "correcto" de "caro".

---

## Prohibiciones duras

Romper cualquiera de estas es un bug, no una preferencia.

| Nunca | Por qué |
|---|---|
| `className="orum-*"` | Esa capa se eliminó. No existe. |
| Valores literales de color, espaciado, radio o duración | Todo sale de `src/styles/tokens.css` vía `var(--…)` |
| `style={{ … }}` para maquetar | Los estilos van en `.module.css`. Solo se admite inyectar tokens dinámicos. |
| Animar `width`, `height`, `top`, `left`, `margin` | Recalcula layout cada fotograma. Solo `transform` y `opacity`. **Única excepción: las View Transitions** — ver «Movimiento». |
| `transition: all` | Anima propiedades que no sabes que existen, incluidas las caras. Enumera. |
| `ease-in` en interfaz | Empieza lento justo en el instante que el usuario más mira. El token se eliminó. |
| Que algo entre desde `scale(0)` | En el mundo real nada aparece de la nada. Desde `0.95` + `opacity: 0`. |
| Una **tercera** familia tipográfica | v6: Montserrat (`--font-sans`) y Playfair Display (`--font-display`), y ninguna más. El serif solo entra por `--font-display`. |
| `--gold-400` o `--gold-500` sobre una superficie clara | 1,61:1 y 2,03:1. Ni el 3:1 de texto grande. El oro brillante **solo vive sobre negro**. |
| `none` dentro de una lista de sombras | Invalida la declaración ENTERA en silencio. Usa `0 0 rgba(0,0,0,0)`. |
| `outline: none` sin sustituto | Deja la interfaz sin foco visible. |
| Color como único portador de significado | Siempre punto/icono **+ texto**. |
| `backdrop-filter` en filas de lista | Destroza el scroll en gama media. Solo en cromo fijo. |
| Que un formulario ponga su propia tarjeta | La superficie la pone quien lo usa. |
| Un **trazo en una superficie en reposo** | Lo que define una tarjeta, un modal, un menú, un toast o una tabla es **la sombra**. Si no se ve, sube de sombra — no le pongas borde. |
| Poner **sombra a un chip, una píldora o una fila de lista** | Es el modo de fallo de esta dirección: todo flota y nada pesa. **Flota solo lo que el dedo puede levantar.** |
| Quitar el borde a algo interactivo **sin dejarle foco visible** | Una sombra suave no cumple el 3:1 de WCAG 1.4.11 en el límite de un control. El foco es lo que sostiene ese criterio. |
| Quitarle el borde en reposo a un **campo de formulario** | La regla «sin bordes» es para **superficies**, no para controles de entrada: un `<input>` vacío sobre blanco puro es invisible. |
| Distinguir **una superficie de su fondo** con un tinte | Eso lo hace la sombra. La franja tonal (`--surface-alt`) separa **secciones**, que es otra cosa: a 1,08:1 no despega una tarjeta de nada. |
| Un **segundo grosor** de trazo | 1px, y punto. El único 2px del sistema es el de `:focus-visible`. |
| Sombra o desplazamiento animados en **filas de lista** | Se paga en móvil de gama media, que es donde más filas hay. Ahí el feedback es **opacidad**. |
| `:hover` **fuera de** `@media (hover: hover)` | En táctil el hover se queda pegado tras el toque. |

---

## Blanco, luz y sombra

La frase entera: **crema, ninguna línea, luz y sombra — y el oro aparece cuando
tocas algo.** El crema no es un fondo, es el material. Lo que lo separa en capas
es la luz.

### El crema no tiene escalones

En tema claro **`--bg`, `--surface` y `--surface-sunk` son el mismo `--w-0`**
—que desde la v6 es un **crema cálido `#FAF6EC`**; el blanco puro `#FFFFFF` de
la v5 queda retirado, no por volver a la v4 (aquel papel `#FDFCFA` era casi
blanco con un susurro cálido; este crema es visiblemente crema, a propósito,
porque así lo pide la guía de marca del cliente)—. La separación entre
superficies **no la da un gris más claro ni un trazo**: la da la sombra. Eso
no cambió con la v6 ni cambiará con la próxima versión que toque el color: es
el principio que sobrevive a cualquier paleta.

⚠️ **Esto NO lo derogan las franjas tonales**, y confundirlo es el error fácil:
`--surface-alt` separa **secciones**, no superficies. Dos franjas a 1,04:1 (v6;
era 1,08:1 en la v5) no despegan una tarjeta de su fondo — eso lo sigue
haciendo la sombra, y solo la sombra.

Consecuencia directa y buscada: **si una superficie no tiene sombra,
desaparece.** Cuando algo «se pierde» sobre el fondo no es un fallo del token:
es que a esa superficie le falta su escalón. **La respuesta es subir de sombra,
nunca devolverle un borde.**

⚠️ **DESDE EL 29/09/2026, NINGÚN TINTE AL APUNTAR NI AL ELEGIR** (encargo del
propietario: «prefiero que quede sin fondo y simplemente haga alguna
animación», para todos los componentes). `--surface-hover` vale
`transparent` en todos los temas y ámbitos, y las opciones elegidas de los
menús ya no llevan `--gold-bg`. La respuesta al apuntar es **movimiento**:
los textos y enlaces suben 1–2px (`translate`), las filas de menú se deslizan
3px, las X de cerrar giran 90°, los iconos de campo crecen, los anillos de
«Así funciona» suben y crecen. Las filas de `DataList` no se mueven (regla de
listas largas): solo cursor y acuse de pulsación por opacidad. Lo elegido se
dice con filo dorado, check, peso y `aria-*` — nunca con un relleno. **No
reintroducir un fondo de hover en un componente nuevo.** El párrafo que sigue
describe el tinte que había y por qué necesitaba segundo canal; el segundo
canal sigue siendo obligatorio, ahora como único canal visible.

La única excepción que conservaba tinte era `--surface-hover`. **Es deliberadamente
tenue: 1,07:1 sobre crema** (v6; era 1,13:1 sobre blanco puro en la v5 — la
mezcla de tinta bajó de 6 % a 3,5 % porque al 6 % el filo dorado de
`Button variant="brand"` caía bajo el 3:1 de 1.4.11 contra este hover; ver
`.claude/docs/log/v6-crema-oro.md`). Por eso, donde el hover o la selección
sean la ÚNICA señal —fila de menú, opción de la paleta de comandos, destino
activo—, **hace falta un segundo canal**: el filo dorado que aparece
(`box-shadow: inset`, que no mueve la caja), las acciones que se revelan, o
`aria-current`. Nunca el color solo.

Un hundido **se hunde**: `--shadow-hundida`, que es una sombra `inset` — la misma
luz entrando al revés. No es un escalón negativo de la escala, porque no existe
tal cosa. Los dos únicos sitios donde el relleno sigue siendo información —y por
eso existe `--surface-hueco`— son el esqueleto de carga y el carril de la barra
de progreso: perfilar un esqueleto dibujaría el contorno exacto del contenido que
aún no ha llegado, y un esqueleto no debe prometer una forma que puede no
cumplirse.

### Fuera el trazo, y cómo se retiró

**Ninguna superficie lleva borde en reposo.** No se consiguió con
`border: none`, y el matiz importa: cada superficie declara

```css
border: 1px solid var(--border-superficie); /* vale `transparent` */
```

Dos cosas se ganan con eso. La caja **mide lo mismo** con filo y sin él, así que
devolverlo no desplaza un píxel. Y `@media (prefers-contrast: more)` los devuelve
**cambiando un token en un solo sitio** (`globals.css`, al final), lo que alcanza
también a los componentes que se escriban mañana. Una media query por módulo se
rompe el día que alguien la olvida, y el fallo es invisible para quien no usa ese
modo.

Lo que queda de trazo, y para qué:

| Token | Valor en claro | Ratio sobre crema (v6) | Para qué |
|---|---|---|---|
| `--border-superficie` | `transparent` | — | El filo de una superficie. **Transparente en reposo**; lo repone `prefers-contrast: more` |
| `--border` | tinta al 55 % | 4,08:1 | Divisiones **dentro** de una superficie (cabeceras, pies, `Divider`), cromo fijo del shell, y el **borde en reposo de un control de entrada** |
| `--border-subtle` | tinta al 22 % | 1,62:1 | Hairlines de fila. No define nada |
| `--border-strong` | tinta plena | 17,47:1 | **Ya no se usa.** Es el valor al que alto contraste devuelve `--border-superficie` |

✅ **El borde en reposo de un control de entrada es `--border-control`, no
`--border`.** En claro valen lo mismo; en OSCURO `--border` da 1,92:1 contra la
tarjeta y reprobaba 1.4.11, así que el control sube a `--n-500` (3,19:1) sin
engordar los divisores. **Los criterios se comprueban por tema.**

**Grosor: 1px.** El 2px de «superficie principal» de la v2 desapareció con el
trazo. El único 2px que queda en el sistema es el de `:focus-visible`.

### Las dos excepciones, que no son negociables

1. **Un campo de formulario conserva borde en reposo.** `Input`, `Select`,
   `Textarea`, `Checkbox`, `Radio` y `Button secondary`. Sin él no hay forma de
   saber dónde se escribe. Va a `--border` (4,08:1 en claro, v6), por encima
   del 3:1 de WCAG 1.4.11. **En oscuro no llega**; ver el aviso de arriba.
2. **Todo control que recibe foco lleva su filo en `:focus-visible`.** Una sombra
   suave **no cumple** el 3:1 que 1.4.11 exige en el límite de un control
   interactivo. El foco no es decorativo: es lo que sostiene el criterio ahora
   que el borde en reposo se fue. Si quitas un borde y no dejas foco visible, has
   roto accesibilidad.

### La sombra hace todo el trabajo, así que tiene que poder

**Dos capas por escalón**: un contacto corto y oscuro que ancla el objeto al
fondo, y un halo amplio y muy suave que le da volumen. Lleva el tinte
`rgb 10/10/14` desde la v5, y **la v6 no lo tocó**: el crema nuevo no cambió
la temperatura de la sombra, solo la del fondo sobre el que se ve. El
principio sigue siendo el mismo —la sombra hereda la temperatura de la
paleta, nunca la contraria.

**Las geometrías y las opacidades no se tocaron** desde W1, ni con la v5 ni
con la v6. Sobre el crema se ven parecido a como se veían sobre el blanco
puro de la v5 — el salto grande fue el de la v4 (papel cálido) a la v5
(blanco puro); el de la v6 (blanco puro → crema) es menor.

**Regla de grosor: la superficie grande se lee más gruesa.**

| Peldaño semántico | Escalón | Quién |
|---|---|---|
| — | ninguno | chip, píldora, badge, fila de lista, segmento |
| `--shadow-card` | 1 | tarjeta, tabla, fila-tarjeta en móvil |
| `--shadow-raised` | 2 | tarjeta principal, tarjeta apuntada |
| `--shadow-flotante` | 3 | menú, toast, popover |
| `--shadow-overlay` | 4 | modal, hoja, paleta de comandos |

Más `--shadow-press` (el contacto sin el halo: lo que queda bajo el dedo) y
`--shadow-hundida` (la `inset`).

**La escala subió en W1 (14/09/2026)**: la primera v3 acertó la gramática y se
quedó corta de amplitud — sobre papel blanco la tarjeta no se despegaba, que es
la premisa entera de esta dirección. Se subió **extensión antes que opacidad**
(el halo desenfoca 1,5–2,5x más; la opacidad sube bastante menos en
proporción), porque una sombra concentrada y opaca se lee como cerco gris y la
misma cantidad de negro repartida sobre el doble de radio se lee como volumen.
Si el gris se ve **como gris**, alguien subió opacidad donde tocaba subir radio.
Valores exactos y razonamiento: `tokens.css` §6.

**Pide siempre el token semántico, nunca `--shadow-3` crudo.** Los crudos no se
remapean por tema: `Menu` y `Toast` pedían el crudo y en tema oscuro no tenían
sombra alguna.

**La prohibición de `none` en listas de sombras importa ahora el doble**, porque
**todos** los escalones tienen dos entradas. Un `none` dentro invalida la
declaración ENTERA en silencio y la pantalla se queda sin una sola sombra.
`--edge` sigue valiendo `0 0 rgba(0,0,0,0)`. Un `box-shadow: none` que sea el
valor **completo** de la declaración sí es legal.

### La disciplina de la sombra: el riesgo real

La v2 fallaba por cuadrícula de cajas. **Esta falla por lo contrario: que todo
flote y nada pese.** Si cada tarjeta, cada chip y cada píldora lleva sombra, la
pantalla es una sopa de objetos levitando y se pierde la jerarquía igual que se
perdía con los bordes.

**La sombra es jerarquía, no decoración. Un chip no lleva sombra. Una fila de
lista no lleva sombra. Flota lo que el dedo puede levantar.**

Si al mirar una captura todo parece despegado del fondo, **sobran sombras — y la
respuesta es quitar, no añadir oro.**

### El tema oscuro NO se retira

Priorizar el claro no es eliminar el oscuro: el menú de tema existe, hay usuarios
con la preferencia puesta y `prefers-color-scheme` sigue mandando en quien no ha
elegido.

⚠️ **Excepción: el Portal Público va SIEMPRE en claro** (encargo del
propietario, 25/09/2026). La fachada la ve gente en todo tipo de
dispositivos, y con el modo oscuro puesto las franjas crema salían negras.
`(publico)/layout.tsx` fija `data-theme="light"` en su envoltorio —la
contraparte del `data-theme="dark"` de `PantallaAuth`—, así que ahí no
aplican ni la preferencia del sistema ni el tema elegido.

⚠️ **Y el Portal de Miembros también, desde el 29/09/2026** (mismo encargo,
mismo motivo: con el teléfono en modo oscuro las franjas crema del rediseño
salían negras). `miembros/(portal)/layout.tsx` fija `data-theme="light"` en
`.portal`, que además pinta su propio `background-color`/`color` —el `body`
sigue con el tema del documento—, y el menú de la cuenta ya no ofrece
selector de tema. La cabecera de Inicio es la única pieza oscura, con su
propio `data-theme="dark"`. Y su fondo es **blanco puro**
(`--blanco`, no el crema `--w-0`): `publico.module.css` remapea `--w-0` en
la fachada; las franjas tintadas siguen en crema.

⚠️ **Y la Herramienta de Comercios, desde el 04/10/2026** (encargo del
propietario: «vamos a rediseñar comercios; utiliza el estilo del portal
inicial y miembros, sus reglas, colores y estilo»). `comercios/(portal)/layout.tsx`
fija `data-theme="light"` y **no copia el cromo: importa el del Portal de
Miembros** (`miembros/(portal)/portal.module.css`), así que la cabecera
negra fundida, el fondo blanco y la paleta de la fachada son los mismos por
construcción. El selector de tema que vivía en el menú del avatar se retiró
con el menú.

⚠️ **Y el Panel de Administración, desde el mismo 04/10/2026** (encargo:
«un rediseño total, con el mismo estilo que el portal inicial, comercios y
miembros, pero muy administrativo»). `AppShell` fija `data-theme="light"` e
importa el mismo cromo de miembros para la paleta y el fondo blanco; el
selector de tema se retiró con la barra lateral. **Ya ningún portal ofrece
el tema oscuro**: sus tokens siguen en `globals.css` (el `QrCode`, la franja
negra y `/dev/ui` los usan), pero ninguna pantalla de producción lo pinta.

### La paleta de la fachada pública es la del rediseño aprobado

Encargo del propietario (25/09/2026): el Portal Público usa **exactamente**
los colores del boceto (artifact «ORUM — Rediseño Portal Inicial»). Donde el
boceto y el sistema difieren, en la fachada manda el boceto. Todo vive en
`publico.module.css` (`.fachada[data-theme='light']`) y en tokens propios, así
que los otros tres portales no cambian:

| Qué | Sistema | Fachada pública | Contraste |
|---|---|---|---|
| Fondo y tarjeta | `--w-0` crema | `--blanco` #FFFFFF | — |
| Oro de texto (`--brand`) | `--gold-700` | **`--gold-650`** #8E6B13 | 4,93 blanco · 4,29 gris hondo → ahí solo texto grande o iconos |
| Fondo de insignia (`--gold-bg`) | oro 10 % | oro 12 % | — |
| Sombras de escalón 1–3 | `--shadow-1..3` | `--sombra-fachada-1..3` (más densas) | — |
| Filo interno (`--border-subtle`) | negro 22 % | tinta 12 % | decorativo |
| Texto sobre negro, 3.er nivel | colapsa a `--franja-fg-2` | `--franja-fg-3` donde el boceto lo pide | 6,35 tarjeta negra |

**Reglas que se relajan SOLO en la fachada**, porque el boceto las pide y el
contraste AA de texto se sigue cumpliendo:

- **Relleno de oro sobre claro** (el botón de WhatsApp de la ficha, en
  `--gold-500` desde el 13/12/2026; antes `--gold-300`): el
  texto en tinta da 8,5:1 o más; el relleno pálido no marca un filo de 3:1 contra
  el blanco, y no hace falta porque el texto nombra el botón.
- **Botones con texto sin filo de 3:1** («Quiero ser aliado», los disparadores
  Ciudad/Ordenar): los identifica su texto. El filo de 3:1 sigue siendo
  obligatorio en los **campos donde se escribe** (`Input`, el buscador).
- **Lo que NO se relaja**: 4,5:1 en texto normal. Cuando el color exacto del
  boceto no llega, se oscurece un paso y se anota (la opción elegida de los
  desplegables va en `--gold-800`: el oro del boceto da 4,21:1 ahí).

**El claro es donde se diseña y se juzga.** En oscuro una sombra negra sobre
fondo negro no se ve, así que allí el material lo declara **`--edge`**, que con
la v3 pasó de ser un chaflán superior a un **anillo completo de luz**: es el
sustituto del borde que se retiró, y sin él un menú `--surface` sobre una tarjeta
`--surface` se quedaba sin ningún límite. Los cuatro peldaños semánticos existen
también en oscuro, con la misma gramática de dos capas y mucha más opacidad.

**Cada cambio se audita en SU tema.** Los criterios de contraste se comprueban
por tema, nunca una vez para los dos.

---

## El oro

**El oro es color de MARCA siempre.** Es color de acción **solo** donde se
indica abajo, y solo mientras el par relleno/texto cumpla los dos ratios de
contraste de esta sección. Donde no se cumplan, sigue siendo tinta.

**Jamás codifica datos.**

- **Panel de Administración**: botón primario = **tinta**, negro sobre
  claro. No cambia: es la herramienta de trabajo. Todos sus botones van en
  **píldora** (`--boton-radio`, el gancho de `button.module.css` que pone el
  shell), los secundarios sin borde y con sombra (15/10/2026), y su acción
  ceremonial —«Registrar miembro», en la barra de arriba— es
  `variant="brand"` con texto en tinta; desde el 26/11/2026 TODOS los
  `brand` del panel van en el oro CLARO `--gold-300` (12,65:1; «el amarillo
  más claro», primero «Registrar miembro» y el mismo día «los demás botones
  dorados»; lo pone `--action-gold` en `.panel`). `--action` NO se pasó al oro: también pinta la casilla marcada,
  y su filo daría 1,9:1 contra el blanco.
- **Herramienta de Comercios** (desde el 04/10/2026): la acción principal va
  en píldora con relleno `--gold-500` y texto en tinta (8,5:1), el mismo par
  que las puertas de acceso. Antes era tinta; el rediseño la pasó al oro de
  la fachada. Como relleno no marca un filo de 3:1 contra el blanco: lo
  identifica su texto (la misma relajación de la fachada). Sigue siendo
  RELLENO: `--gold-500` como color de letra sobre claro continúa prohibido.
- **Portal de Miembros y las seis pantallas de acceso**: el botón primario
  puede usar relleno dorado con texto en tinta, **condicionado** a que el par
  concreto cumpla a la vez:
  - **4.5:1** entre el texto y el relleno (WCAG 1.4.3).
  - **3:1** entre el borde del relleno y la superficie que lo rodea, en **los
    dos temas** donde se use (WCAG 1.4.11).

  Si el par no llega a esos dos números, el primario de esa pantalla **vuelve
  a tinta**. No hay apaño de borde que sustituya la medición, y no se aprueba
  con una estimación: solo con el ratio firmado por `accessibility-auditor`.
- El oro vive en: wordmark, indicador de ruta activa, anillo de focus,
  hairlines, **la respuesta al toque** (abajo), el titular de la franja negra y
  —donde el punto anterior lo habilite— la acción principal del recorrido del
  cliente.
- **Presupuesto: levantado.** El ≤5 % del área visible lo retiró el propietario
  en `LICENCIA-CREATIVA-v4.md`. El oro puede ocupar lo que la pantalla pida. Lo
  que **no** se levantó es el contraste.
- El oro de marca sobre el crema de la v6 **sigue prohibido** (1,89:1 — peor
  todavía que los 2,03:1 sobre el blanco puro de la v5, porque el crema es más
  oscuro). `--gold-600` sigue siendo el único tono que cumple los dos criterios
  en claro, y **no cambió de valor** con la v6: se recalibró el crema
  alrededor de él.

### El oro es la respuesta al toque

Con la v3 el oro gana un papel nuevo, y es un cambio importante: deja de ser solo
marca y pasa a ser **la señal de que el sistema te está respondiendo**.

| Estado | Qué pasa |
|---|---|
| **Reposo** | Sin filo. Solo sombra |
| **Señalado / enfocado / arrastrado** | Aparece un filo de 1px en `--brand-edge` y la sombra sube un escalón |
| **Activo / seleccionado** | Filo dorado + relleno de `--surface-hover` |
| **Favorito marcado** | El corazón se llena de **rojo**. Aquí el color SÍ es dato, y por eso no va en oro: es el único sitio donde el color dice algo que el oro no puede decir |

El token es **`--filo-activo`** (`0 0 0 1px var(--brand-edge)`), y va en
`box-shadow`, no en `border`: así no toca la caja y puede aparecer y desaparecer
sin mover el contenido. Se compone en lista con la sombra:

```css
box-shadow: var(--filo-activo), var(--shadow-raised), var(--edge);
```

**Casi todo es un filo de 1px**, y salvo el segmento seleccionado y el indicador
de ruta activa **ninguno existe en reposo**: en una captura estática de la
pantalla quieta, el oro de interacción es cero.

**Y sigue sin codificar datos.** Dice «el sistema te está respondiendo», nunca
«este dato es así».

### Cuatro oros, y el error es usarlos al revés

El oro se reparte en cuatro trabajos. **No son intercambiables**, y el fallo
típico —poner el oro brillante sobre una superficie clara— es el que arruina la
accesibilidad de una pantalla entera de un plumazo.

**La regla física, en una línea: sobre NEGRO el oro brillante gana contraste;
sobre CREMA lo pierde.** Es la misma fórmula leída en direcciones opuestas, así
que ningún oro puede ser a la vez más brillante y más legible sobre un fondo
claro. Por eso la v6 **no tocó ninguno de los cuatro oros**: recalibró el
crema alrededor de ellos en vez de perseguir el brillo otra vez.

| Trabajo | Token | Ratio | Prohibición |
|---|---|---|---|
| **Display, solo sobre negro** | `--gold-400` | **12,27:1** sobre `--franja-bg` · 11,69:1 sobre el fondo oscuro — sin cambio | ⛔ Sobre crema da **1,64:1** y sobre gris claro **1,54:1**. Ni el 3:1 de texto grande |
| **Marca · acción en oscuro** | `--gold-500` | 9,26:1 sobre el fondo oscuro · 8,25:1 de filo sobre la tarjeta — sin cambio | ⛔ Sobre crema da 1,89:1 |
| **Relleno de acción · filo** | `--gold-600` | **4,84:1** con texto `--tinta-1` (1.4.3) · **3,27:1** de filo sobre crema, 3,13 sobre gris claro, 3,07 sobre gris hondo, 3,04 sobre `--surface-hover`, 5,61 sobre la franja negra (1.4.11) | — |
| **Texto e iconos dorados** | `--gold-700` | 4,87:1 crema · 4,67:1 gris claro · **4,58:1 gris hondo** | Cumple sobre **las tres** — el margen sobre la más honda no cambió desde la v5 |
| Texto dorado sobre oscuro | `--gold-300` | 13,95:1 sobre el fondo · 14,64:1 sobre la franja negra — sin cambio | — |

**El titular dorado grande vive sobre la franja negra, nunca sobre un gris.**
El mismo oro que da 1,54:1 sobre gris claro da 12,27:1 sobre negro. La salida
accesible es también la más impactante.

**Dónde está el techo, y no es negociable**: `--gold-600` está a **0,07 puntos**
del suelo de 1.4.11 contra `--surface-alt-2` (era 0,08 en la v5 — el margen no
cambió casi nada, porque el crema se calibró exactamente para conservarlo). No
se puede subir el oro ni oscurecer `--w-100` sin recalcular ese par. Cualquier
cambio futuro en `--w-0`, `--w-100` o `--gold-600` obliga a recalcularlo antes
de tocar nada más.

**`--gold-700` no se movió desde la v5** y sigue cumpliendo AA sobre las tres
superficies claras. Un oro de texto legible sobre un fondo claro es oscuro por
obligación; el brillo se ve en la franja negra.

---

## Tonalidades: crema, grises, negro

**Los neutrales claros de ORUM son CÁLIDOS.** Esto deroga la regla NEUTRA de la
v5 (que a su vez había derogado la cálida de la v4, que a su vez había
derogado la fría de la v3). No es un vaivén de gusto: la v6 viene de una guía
de marca real del cliente, con la paleta nombrada por archivo.

Sigue vigente el encargo que las franjas resuelven: «fondos que no sean solo
blanco o negro» y que **los espacios vacíos de escritorio se veían feos**. El
vacío no sobraba: **le faltaba estructura**.

| Superficie | Token | Para qué |
|---|---|---|
| **Crema** `#FAF6EC` | `--bg` · `--surface` | Fondo y tarjeta. Sigue sin haber escalones entre ellos |
| **Gris claro** `#F7F1E4` | `--surface-alt` | Franja alterna. **1,04:1** contra el crema: separa **sin trazo** |
| **Gris hondo** `#F5EFDF` | `--surface-alt-2` | Relleno: hueco, carril, esqueleto. Superficie de relleno, no de párrafo |
| **Negro** `#0A0A0C` | `--franja-bg` | La franja oscura. El único sitio donde vive el oro de display. Negra en los DOS temas — ver el aviso de abajo |

La separación de las franjas **bajó** de 1,08:1 (v5) a 1,04:1 (v6): el crema se
calibró para conservar el margen de `--gold-600` contra `--w-100` (ver «El
oro»), y eso no dejaba sitio para separar más las franjas sin romper ese par.

Herramienta: **`<Section tono="crema" | "honda" | "negro">`**. ⚠️ `crema` y `honda`
conservan los nombres de la v4 y ya no describen su color: `crema` es ahora gris
claro y `honda` gris hondo. `negro` (antes `cacao`, renombrado el 16/10/2026) sí
lo describe.
Una franja **no es una tarjeta**: no lleva sombra ni borde, porque no está
levantada, está teñida.

⚠️ **CERRADO EN LA v6 — la franja negra en tema claro tenía un bug real.**
`globals.css` mapeaba `--franja-bg` (entonces `--cacao-bg`) a un marfil claro (`--champan-100`) SOLO en
tema claro, contradiciendo el propio comentario de la línea anterior en ese
archivo y contradiciendo este documento. Confirmado con el propietario: la
franja **negra no sigue al tema** —es negra en claro y en oscuro, igual que el
`QrCode`, sin excepción— y **remapea sus tokens de texto hacia dentro**, así
que lo que viva ahí no hay que vestirlo a mano. En oscuro se separa del fondo
por 1,05:1, así que sigue leyéndose como franja en vez de desaparecer. Detalle
en `.claude/docs/log/v6-crema-oro.md` §3.

**El tema oscuro NO cambió con la v6**, y **se audita aparte**: los criterios
de contraste se comprueban por tema, nunca una vez para los dos.

⚠️ **Al cambiar la temperatura o la claridad de la rampa cambia la luminancia, y
un ratio firmado deja de valer.** Ya ha costado tres veces: en la v4 el filo de
la placa de logo era `--n-400` y al pasar a cálido cayó a 2,81:1 (hubo que
añadir `--n-450`); en la v5 esos mismos cuatro números volvieron a moverse y
hubo que recalcularlos otra vez. **La v6 NO tocó la placa de logo** —vive en
`--n-*`, la rampa oscura, que no cambió— así que esos cuatro números se
quedan como estaban en la v5. **Ningún valor entra sin recalcular.**

✅ **`--text-3` y `--gold-700` sobre la superficie más honda**: reprobaban AA
en la v4 (4,18:1 y 4,21:1), se cerró en la v5 (4,59:1 y 4,58:1 sobre blanco
puro) y con la v6 se recalculó otra vez sobre el crema: **6,35:1 y 4,58:1**.
`--text-3` ganó margen (ahora tiene valor propio, ya no comparte token con la
rampa oscura); `--gold-700` se quedó en el mismo número exacto — no es
casualidad, fue el par que decidió dónde calibrar el crema. El margen sigue
siendo corto, así que **`--w-100` no puede oscurecerse** sin recalcular.

---

## Tipografía: DOS familias

⚠️ **ESTO DEROGA «UNA SOLA FAMILIA» DE LA v5.** Encargo literal de la guía de
marca del cliente: **Playfair Display** para títulos, **Montserrat** para
texto. No es un vaivén de gusto de sesión — es una identidad de marca
entregada por el cliente, con las dos familias nombradas por archivo.

**Montserrat** viste todo lo que no es titular ceremonial: nav, botones,
formularios, tablas, cuerpo de párrafo. Reemplaza a Plus Jakarta Sans en el
mismo rol exacto. Se carga con `next/font/google`, subconjunto latino,
`display: swap`, variable en `wght` (el sistema consume 400–800).

**Playfair Display** entra por primera vez desde que la v5 retiró a Fraunces.
Serif de contraste alto, con cursiva real (`style: ['normal', 'italic']`) —
los acentos en cursiva dorada del héroe y los títulos de sección dependen de
que sea un corte auténtico, no una oblicua sintética. Pesos 500–800.

| Token | Valor | Dónde |
|---|---|---|
| `--font-sans` | Montserrat | Todo lo que NO es titular ceremonial |
| `--font-display` | Playfair Display | Héroe, «así funciona», `Cifra`, la ficha de comercio, el carnet del socio, `TituloSeccion` y —desde el rediseño del panel, 04/10/2026— el `h1` de `PageHeader` |

`--font-display` sigue siendo la ÚNICA puerta por la que un serif puede
entrar a una pantalla. La lista de consumidores creció UNA vez, y por
encargo: `PageHeader` con un `title` de texto pinta el titular de la
fachada (`TituloSeccion tamano="pagina"`, 28–36px, estrella y última
palabra en cursiva dorada). Lo usan el Panel de Administración entero y
`/novedades`. Un titular en serif nuevo entra por ahí, no con su propio
`font-family`.

**Lo que sigue DEROGADO de la v4** (no vuelve con la v6): «nunca en
Administración», «nunca por debajo de 28px», «un acento por pantalla». Lo que
SÍ vuelve, porque la familia física es otra vez un serif de contraste alto:

- **Un serif de display necesita MENOS peso y tracking más abierto que un
  sans geométrico** — es el motivo inverso al que subió el peso en la v5. Un
  serif crea presencia con la modulación de sus astas; a 72px, 600 le basta.
  `hero-1` baja de 800 a **600** y su tracking se abre de −0,040 a **−0,032em**
  — de vuelta a los valores de la v4. `hero-2` y `hero-cifra` bajan igual, de
  700 a **600**.
- ⚠️ **`display-1` (48px) NO baja de peso.** Es la trampa fácil de esta
  versión: `.t-display-1` vive en `--font-sans` (Montserrat), no en
  `--font-display` — sigue siendo un sans geométrico, así que el motivo de la
  v5 para subirlo a 700 sigue siendo cierto. Se queda en 700 / −0,030em.
- **De `display-2` (36px) hacia abajo el peso 600 no se toca**: subirlo
  engordaría los encabezados de todas las páginas de Administración.
- **`hero` sigue separado de `display`.** La frontera sigue siendo de escala
  (72px contra 48px) Y ahora también de familia otra vez, pero son la MISMA
  frontera: lo que pide `--font-display` es lo que sube a `hero`.
- **El rango no cambia**: `hero-1` llega a 72px contra 15 de cuerpo, 4,8x.
- **`-webkit-font-smoothing: auto` vuelve** en `.t-hero-1/.t-hero-2/.t-hero-cifra`:
  Playfair Display pierde sus astas finas con `antialiased` en Chrome/macOS,
  el mismo motivo que en la v4. Los módulos que ya usaban `--font-display`
  (héroe público, `Cifra`, la ficha de comercio, el carnet) YA tenían esta
  propiedad escrita desde antes de la v5 — nunca se limpió al retirarla del
  sistema global, así que vuelve a ser correcta sin tocar esos archivos.
- **Coste medido** (`.next/static/media` tras `build`): **364 KB** de woff2 en
  total (todos los cortes de `unicode-range`), de los que aproximadamente
  **110 KB** están marcados para precarga. La v5 había bajado el presupuesto a
  57,6 KB / 26,6 KB con una sola familia; la v6 lo sube de vuelta al tener dos
  — es un costo aceptado por mandato explícito del cliente, no un descuido.

---

## Estado de membresía

Un solo eje, binario. Derivado **siempre** con `derivarEstadoMembresia`:

```ts
esActiva = estado === 'activa' && fecha_fin >= hoy
```

**Nunca leas `membresias.estado` en crudo.** Esa columna tiene default `'activa'` y
nada la actualiza al vencer: mostrarías "Activa" en verde a quien lleva meses sin
pagar.

- **Activa** → verde, punto lleno
- **Inactiva** → rojo atenuado, punto **hueco** (la forma cambia, no solo el color),
  con el motivo como texto secundario
- **"Vence en N días"** no es un estado: sigue activa. Señal ámbar secundaria.

**Cortesía** (22/10/2026): una membresía puede ser de cortesía
(`membresias.es_cortesia`, siempre con `precio_pagado` 0; lo exige un CHECK).
Existe y da acceso, pero NO es una venta: no suma al ingreso ni al conteo de
«membresías vendidas» de Métricas (`agruparMembresiasPorEmpleado` la salta),
la ficha del miembro dice «Cortesía» en vez de «$0» y la bitácora también. Se
marca con la casilla de «Registrar miembro» y de «Renovar membresía»
(`es_cortesia`); con ella marcada el campo del precio no se pinta
(`salvoCortesia`) y el servidor ignora cualquier precio. Poner 0 sin casilla ya
no es la forma de regalar una membresía: sigue siendo un descuento total.
**Métricas las cuenta aparte** (04/12/2026: «ver el número de miembros que
se registraron con membresías de cortesía»): la cifra «Registrados con
cortesía» (miembros distintos con una cortesía `tipo 'nueva'`, y en la nota
cuántas se dieron al renovar) y la tabla «Membresías de cortesía» de a 10
(`?pk=`; `TablaCortesias`, en `metricas/_components/`): miembro y número,
cómo la recibió, cuándo se dio, plan y hasta cuándo vale; cada fila lleva a
la ficha. El periodo es CUÁNDO SE DIO (`created_at`), no `fecha_inicio`: los
días añadidos detrás de lo pagado empiezan a valer después. Lógica pura y
probada en `lib/metricas/cortesias.ts`. Vista previa:
`/dev/panel-movil?f=cortesias-metricas` (y `-vacio`).

**Una cortesía dura lo que decida el administrador, en DÍAS** (12/11/2026:
«por el tiempo que él decida […] o directamente en un calendario; y conserva
las cortesías de los planes normales»; y el mismo día: «dejemos únicamente
por días, descarta horas»). Con la casilla marcada aparece «¿Por cuánto
tiempo?» (`DuracionCortesia`, en `miembros/_components/`): «Lo que dura el
plan» (por defecto: la cortesía de siempre, la anual un año y la mensual un
mes) · Días · Semanas · Meses · «Hasta una fecha» (calendario, ese día
incluido), y una línea dice hasta cuándo vale. Lógica pura y probada en
`lib/miembros/cortesia.ts` (`leerDuracionCortesia`, `calcularFinCortesia`,
topes en `MAXIMOS`); días, semanas y meses cuentan como un plan (hasta la
misma fecha). Todo es `fecha_fin`: la vigencia no cambia en ninguna parte.
Al renovar con una vigente, empieza al día siguiente de su fin (la página le
pasa `inicio` al formulario). Solo se aplica a las CORTESÍAS: una membresía
pagada dura siempre lo del plan. La bitácora dice cuánto («cortesía por 2
semanas», «hasta el 24 dic 2026»). ⚠️ **Sin horas**: se hicieron con una
columna `vence_at` y el propietario las descartó antes de aplicar la
migración; no las vuelvas a poner sin que las pida. Vista previa:
`/dev/panel-movil?f=renovar`, `?f=renovar-vigente`, `?f=miembro-nuevo`.

**«Añadir días de cortesía» DETRÁS de lo pagado** (13/11/2026: «pagaron la
membresía mensual, pero el cliente quiere ampliarlo hasta el 31 de diciembre;
mantener que pagaron el plan mensual para no afectar las métricas; y poder
ponerlo cuando ya se creó el usuario»). Solo `super_admin`: botón «Añadir
cortesía» en la ficha (secundario, junto a «Renovar») y en el menú «…» de
la lista, que abren `miembros/[id]/cortesia` encima (+ su gemela de
`@modal`). Lo pagado NO se toca: `anadirCortesia` crea OTRA membresía
(`tipo 'renovada'`, `es_cortesia`, $0, el MISMO plan) que empieza el día
siguiente al fin de la vigente —u hoy si no hay— y dura días, semanas,
meses o hasta una fecha (`DuracionCortesia sinPlan`, que abre en «Hasta
una fecha»). Métricas sigue contando la venta mensual; la cortesía no suma.
Renovar y esto comparten `encadenarMembresia` (la anterior pasa a
`'vencida'` porque la base admite UNA `'activa'` por miembro, y se revierte
si la nueva no entra). ⚠️ Ese `'vencida'` quiere decir «ya tiene quien la
siga», no «se acabó»: el historial de la ficha lo lee con
`estadoEnHistorial` (pura y probada): mientras su `fecha_fin` no pase y su
sucesora siga activa, el mes pagado se ve ACTIVO, y la cortesía que espera
dice «Empieza el …». El estado de arriba dice «Vigente hasta el 31 dic,
con días de cortesía desde el 13 dic». La bitácora: «Días de cortesía
añadidos hasta el 31 dic 2026 — plan Mensual, desde …» (`cortesia_tras_plan`).
Vista previa: `/dev/panel-movil?f=cortesia`.

**Revocar** (29/10/2026: «que el administrador pueda revocar membresías»).
Solo `super_admin`, desde la ficha del miembro («Revocar membresía», en
secundario y antes de «Renovar», solo si hay una vigente), en una ventana
encima (`admin/miembros/[id]/revocar` + su gemela de `@modal`) que dice
primero qué va a pasar y pide un motivo de una lista y, con «Otro motivo»,
una nota (`lib/miembros/revocacion.ts`, puro y probado). La membresía pasa a
`cancelada` —el valor que el esquema ya tenía; sin migración—: no se borra
ni devuelve dinero, la caja la rechaza (`fn_validar_venta` exige `activa`)
y el socio ve su pantalla de membresía cancelada. Renovar crea una nueva
desde hoy. Cuándo y por qué quedan en la bitácora (`accion: 'revocacion'`,
con su pestaña «Revocaciones»), y la ficha lo dice en el estado y en el
historial («Revocada el … · motivo»). Vista previa: `/dev/revocar`.

**La ficha del miembro enseña sus COMPRAS** (11/11/2026: «cuántas
compras ha realizado, en qué comercio y toda la información importante de
la venta; cuánto se ha ahorrado en el mes, semana, año y más filtros, y
cuánto se ha gastado»). Sección «Compras en comercios»
(`admin/miembros/[id]/_components/compras-miembro.tsx`), entre los datos y
el historial de membresías: el periodo en `Pestanas` (Todo · Esta semana
—desde el LUNES de Bogotá— · Este mes · Últimos 30 días · Este año) y
«Ver entre fechas» (`?desde=&hasta=`); cuatro cifras —Compras (en N
comercios) · Gastó (`valor_final`) · Se ahorró (`valor_descuento`, con su
% de lo que habría pagado) · Sin ORUM habría pagado (`valor_compra`)—;
«Dónde compra» (un renglón por comercio, enlaza a su ficha) y «Todas las
compras» de a 25 (fecha y hora, comercio y sede con cómo lo encontró la
caja, beneficio, ahorro, y lo pagado con el precio debajo). La tabla tiene
CINCO columnas a propósito: con siete se cortaban a 1024 px con la barra
lateral. Lógica pura y probada en `lib/miembros/compras-miembro.ts`
(`leerPeriodoCompras`, `resumirCompras`, `comprasPorComercio`); lectura en
`compras-miembro-datos.ts` (clave de servicio, por páginas de 1000, también
las compras de comercios ya retirados). Las cifras, el ranking y la tabla
salen de las MISMAS filas. Vista previa: `/dev/panel-movil?f=compras`.

**El número del carné se elige con DOBLE VERIFICACIÓN** (24/11/2026: «se
está equivocando sobre el número a veces»). En «Registrar miembro»
(`NumeroCarnet`, `miembros/_components/numero-carnet.tsx`): una advertencia
pide tener en la mano la tarjeta que se va a entregar; el número se BUSCA
escribiéndolo (la lista de libres se filtra al teclear, sin nada elegido de
antemano —antes salía marcado el primero—; el número completo y libre queda
elegido, y uno que no está libre lo dice); y debajo se escribe OTRA VEZ,
mirando la tarjeta. En todo el apartado NO SE PUEDE COPIAR NI PEGAR
(24/11/2026): `copy`/`cut`/`paste`/`drop` bloqueados en el bloque,
`beforeinput` de pegado rechazado, y dos cifras o más de golpe —el
portapapeles del teclado del teléfono, que no dispara `paste`— se rechazan
(`pareceTextoPegado`); la ayuda lo dice. Ojo al probarlo: la automatización
escribe el texto de golpe y también se rechaza; se prueba tecla a tecla. Si no coinciden, no se envía
(`igualA`), y el servidor lo vuelve a comprobar (`numero_confirmacion` en
`registrarMiembro`). Lógica pura y probada en `lib/miembros/numeros-registro.ts`
(`buscarNumeros`, `numerosCoinciden`, `soloCifras`). «Reasignar número» de la
ficha sigue con su lista: no se tocó. Vista previa: `/dev/panel-movil?f=miembro-nuevo`.

**Los planes ya no se crean ni se retiran** (29/10/2026: «quitar la
funcionalidad de añadir o quitar planes de membresía»). `/admin/planes`
solo los lista y edita su DESCRIPCIÓN (07/11/2026: «al administrador
únicamente le permitamos editar la descripción»; el nombre, el precio y la
duración se ven en la ventana pero no se tocan, y `editarPlan` solo escribe
`descripcion`); se borraron
`planes/nuevo`, su gemela, `crearPlan`, `cambiarEstadoPlan` y sus accesos
en la portada y el buscador del panel. No los vuelvas a poner.

---

## Movimiento

Curvas y duraciones en `tokens.css`; resortes en `src/lib/shared/motion.ts`.

### Regla cero: la FRECUENCIA decide si algo anima

Antes de elegir duración o curva, cuenta cuántas veces al día alguien va a ver
esto. Es lo que la v4 añade al marco anterior, y manda sobre todo lo demás.

| Frecuencia | Decisión | En ORUM |
|---|---|---|
| Cientos de veces al día | **No animar nunca** | Abrir el carnet desde la barra inferior |
| Decenas | Al mínimo | Hover de tarjeta, chips de filtro |
| Ocasional | Estándar | Overlay de ficha, toast, hoja |
| Rara / primera vez | Se puede deleitar | Alta de socio, primer favorito |

Una animación preciosa en algo que se hace 200 veces al día son 200 esperas, y
se percibe como lentitud mucho antes de que alguien la llame bonita.

### Duraciones y curvas (v4: bajan las unas, suben las otras)

| Banda | Valor | Token |
|---|---|---|
| Pulsación | 100–160 ms | `--dur-instant` 100 · `--dur-press` 90 · `--dur-rebote` 200 |
| Desplegable, chip | 150–250 ms | `--dur-fast` 140 · `--dur-base` 220 |
| Overlay, hoja | 200–500 ms | `--dur-slow` 320 · `--dur-page` 420 |
| **Salida** | ~0,65x de la entrada | `--dur-salida` 150 · `salidaDe()` en JS |
| Escalonado | 30–80 ms | `--escalonado` 40 · `retardoEscalonado()` |

```
--ease-out:    cubic-bezier(0.23, 1, 0.32, 1)      /* entradas */
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)     /* movimiento en pantalla */
--ease-hero:   cubic-bezier(0.645, 0.045, 0.355, 1)/* recorridos largos */
```

Las de CSS son flojas; estas están medidas en las referencias. **`--ease-in` se
eliminó del sistema**, no se dejó «por si acaso»: una curva que empieza lenta
arranca justo en el instante en que el usuario más mira, y hace que 300 ms se
sientan como 500.

### Cinco correcciones de la v4 que son bugs si se incumplen

1. **Nada entra desde `scale(0)`.** En el mundo real nada aparece de la nada.
   Desde `0.95`–`0.92` con `opacity: 0` haciendo el trabajo de ocultar.
2. **`transition: all` es un bug de rendimiento.** Enumera las propiedades. Y
   ojo con declarar **la misma propiedad dos veces** en una lista separada por
   comas: gana la última y la primera no se aplica nunca — sin aviso.
3. **La salida más rápida que la entrada.** Lento donde el usuario decide,
   rápido donde el sistema responde: cerrar ya está decidido.
4. **Escalonado de 30–80 ms, y con tope.** El tope importa más que el paso: sin
   él, la fila 25 llega casi un segundo tarde.
5. **Transiciones, no `@keyframes`, en lo que se dispara rápido.** Una
   transición se reencamina a media animación; un keyframe reinicia desde cero.
   Excepción legítima: cuando el elemento se **intercambia** (React desmonta uno
   y monta otro) no hay valor de partida que transicionar, y ahí el keyframe es
   lo correcto.

**Para animar un número** (un desplazamiento, un progreso) la forma correcta de
`motion` es la de valor único:

```ts
animate(desde, hasta, { ...SPRING_SHEET, onUpdate: (v) => colocar(v) })
```

`animate(callback, [desde, hasta], opciones)` **no existe** en motion 12: no lanza
excepción, simplemente no anima. La hoja inferior se abría y se quedaba en su
posición cerrada —asomando solo el tirador— y nada en consola lo delataba.

### Las siete reglas, y ninguna es opcional

El encargo pide explícitamente movimiento de estilo Apple. Traducido a reglas
ejecutables (todas salen de *Designing Fluid Interfaces*, WWDC 2018):

1. **Responder en `pointerdown`, no en `click`.** En cuanto aparece latencia, la
   sensación de manipulación directa se cae por un precipicio. En CSS puro el
   equivalente exacto es **`:active`**, que el navegador enciende al APRETAR.
   El recuadro azul del navegador al tocar está quitado UNA vez, en `html`
   (`globals.css` §2, 14/12/2026): no hace falta repetirlo en cada módulo.
2. **Resortes, no duraciones.** Por defecto **críticamente amortiguado**
   (`bounce: 0`, respuesta 0,3–0,4 s). El rebote se gana — ver abajo.
3. **Interrumpible siempre.** Una animación en curso se puede agarrar y
   revertir, y se anima **desde el valor en pantalla**, nunca desde el lógico.
   Arrancar del lógico hace saltar el elemento al destino antes de volver, y ese
   salto se ve por bueno que sea el resorte. Para eso está
   **`leerTransformEnPantalla`**.
4. **Entrada y salida por el mismo camino, y ancladas al origen.** Lo que nace de
   una tarjeta crece **desde esa tarjeta** (`transform-origin`), no desde el
   centro de la pantalla. Para calcularlo, **`origenDesde`** (función pura: recibe
   cajas, no elementos).
5. **Materializar, no fundir.** Una superficie translúcida entra animando
   **desenfoque y escala a la vez**, para que se lea como un material que llega y
   no como una opacidad que sube. `SPRING_MATERIAL` y `pasosMaterial`. Aplicado
   hoy en el velo del modal y en la tarjeta de acceso. **Es la única excepción
   viva a «solo transform y opacity» fuera de las View Transitions**, y se
   sostiene porque son UNA capa, UNA vez, y ya promocionadas por su
   `backdrop-filter` en reposo. **No se copia a nada que se repita.**
6. **Solo `transform` y `opacity`** en todo lo demás.
7. **`prefers-reduced-motion` ≠ sin feedback**: es el equivalente no vestibular
   (fundido corto en vez de viaje, sin rebote, sin paralaje). Lo que debe seguir
   animando —spinner, esqueleto, progreso— lleva `data-motion-esencial`.
   **`transicionSegunPreferencia(preset)`** elige por ti, y existe para que nadie
   vuelva a escribir dos llamadas a `animate` duplicadas: la rama de
   accesibilidad se queda sin actualizar cuando se toca la otra, y el fallo solo
   lo ve quien tiene la preferencia puesta.

- Gestos: seguimiento 1:1, resistencia elástica en los bordes
  (`amortiguarBorde`), y al soltar se decide por **dónde iba** el gesto
  (`proyectarMomento`), no por dónde se soltó.

Presets disponibles: `SPRING_UI` (por defecto), `SPRING_MOVE`, `SPRING_SHEET`,
`SPRING_POP`, `SPRING_FLICK`, `SPRING_MATERIAL`, `SPRING_PRESS`, `sinRebote()`
para derivar uno amortiguado de otro, y **`salidaDe()`** para derivar la versión
de salida de un preset de entrada: mismo carácter, 0,65x de duración y **sin
rebote** —un sobreimpulso al salir deja el objeto pasándose de su destino justo
antes de desaparecer, y el ojo lo lee como un tirón—.

Curvas en la forma que espera `motion`: `EASE_OUT`, `EASE_IN_OUT`, `EASE_HERO`.
Si cambias una, **cambia su gemela de `tokens.css` en el mismo commit**: que la
misma animación se sienta distinta según la escriba CSS o JS es el peor tipo de
incoherencia, porque no se ve en el código, solo en pantalla.

### Presionar hunde, apuntar levanta

Un botón que al pulsarse baja 2px y se queda solo con el contacto de su sombra
—pierde el halo— comunica **físicamente** lo que un cambio de color solo comunica
por convención. Y ocurre en `:active`, que es la regla 1 en CSS puro.

- **Pulsación**: `translate: 0 2px` + `--shadow-press`. En `:active`.
- **Hover**: `translate: 0 -2px` + **`--filo-activo`** + el escalón siguiente de
  sombra, **solo bajo `@media (hover: hover)`**. En táctil el hover se queda
  pegado tras el toque.
- Se anima `translate`, que es propiedad independiente de `transform`: así no
  pisa las transformaciones que ya use el componente y ambas se componen solas.
  Y **no se acumula con `scale`**: quien use `translate` repone `scale: 1`, que
  además desactiva la regla global de `globals.css` §4b.
- **Solo se levanta lo que ya estaba elevado.** `Button secondary` y `ghost` son
  tinta sobre papel: darles sombra al pulsar los haría subir justo cuando se les
  empuja.
- **Techo, y no es negociable**: nada de sombra ni desplazamiento animados en
  filas de lista largas. Ahí el feedback es **opacidad**, porque el que paga la
  factura es un móvil de gama media y es donde más filas hay.

### El rebote

Por defecto `bounce: 0`. **`bounce: 0.2` está permitido** en entradas de
overlay, confirmaciones y aparición de tarjetas. **Sigue prohibido** en
navegación y en cambios de estado de datos: ahí el rebote se lee como juguete.

La vuelta del acuse de presión —`--dur-rebote` / `--ease-rebote`, la que pasa
por `globals.css` §4b y alcanza a todo lo pulsable— vale **200 ms con ~+4 % de
sobreimpulso**. Estuvo en 440 ms y +12 %, luego en 320, y la v4 la baja a 200:
la banda de **pulsación** es 100–160 ms —Podia mide 120— y 320 era el resto de
una escala calibrada para resortes de overlay, no para el acuse de un botón.
Es el gesto más frecuente de la aplicación, y la regla cero manda hacia abajo.
`--ease-spring` **sí** conserva el 1.56 — ese es el rebote de lo que se gana.

### Suave siempre, seco una vez

Las dos peticiones conviven así, y el orden importa:

- **Todo lo continuo es suave.** Lo que responde mientras el dedo está ahí
  —hundir, levantar, abrir, mover— usa entrada rápida y salida decelerada
  (`--ease-out`) o un resorte sin rebote. Sin excepciones.
- **El único gesto seco es el acento puntual de la selección** (`Agitar`). No
  acompaña un gesto: celebra un resultado, ocurre una vez y se acaba.

No es un compromiso entre dos estilos: **el acento funciona porque todo lo demás
es suave.** Sobre un fondo igual de seco desaparecería en el ruido. Por eso se
aplica al **icono**, nunca a la superficie que lo contiene, y al **encender**,
nunca al apagar.

### Entrada escalonada de listas y rejillas

**`--escalonado`, que vale 40 ms**, con **tope de 8**. La banda es 30–80 y el
tope es la parte importante, no el paso: a partir de ahí el último llega tarde y
se percibe como lentitud, no como elegancia. El paso **sale del token**, no se
escribe a mano: estaba escrito siete veces en `layout.module.css` y otra vez,
distinto (22 ms), en el menú.

Ya resuelto y listo para usar: prop `escalonado` en `Stack` y `Grid`, y por
filas en `DataList` (`PASO_MS` / `MAX_ESCALONADAS`). Úsalo en la **primera
pintura** de una rejilla, no en cada actualización: escalonar una lista que el
usuario ya tenía delante le hace esperar otra vez por algo que ya había leído.

### Transiciones de elemento compartido — la excepción a «no animes la caja»

Aquí arriba está escrito que animar `width`, `height`, `top`, `left` o `margin`
es un bug. Una View Transition interpola exactamente eso: el navegador lleva la
caja del elemento de su geometría vieja a la nueva. **Es la única excepción, y
está acotada.**

Por qué no es la misma factura: lo que se interpola no es el elemento, es una
**instantánea** suya. El navegador saca una foto del estado viejo y otra del
nuevo, las coloca en una capa propia fuera del árbol de layout y las anima en el
compositor, sin recalcular nada en el hilo principal en ningún fotograma. Animar
`width` a mano, en cambio, obliga al motor a rehacer layout y pintado sesenta
veces por segundo, arrastrando a los hermanos. **Sigue prohibido a mano.**

**Dónde SÍ se usan, y hoy es un solo sitio:** rejilla del catálogo de miembros ↔
ficha del comercio. La placa del logotipo y el bloque nombre+marca son el mismo
objeto en las dos pantallas, con la misma disposición —placa a la izquierda,
texto a la derecha—, y solo cambian de tamaño y de posición.

**Dónde NO**, y no es una lista provisional:

- **Catálogo → carnet** y **ficha → carnet**. No hay ningún objeto en común: el
  carnet es el documento del socio, no el comercio. Ver volar la placa de un
  aliado hacia el carnet inventaría un parentesco que no existe.
- **Carrusel de portada → ficha** y **estanterías (`ComercioCardCompacta`) →
  ficha**. Un comercio puede salir a la vez en la portada, en una estantería y
  en la rejilla, y **dos elementos con el mismo `view-transition-name` vivos en
  el mismo documento anulan la transición entera, en silencio**. El nombre lo
  lleva solo la rejilla, que es la única lista exhaustiva.
- **Filtrar o cambiar de categoría dentro del catálogo** como elemento
  compartido: morfar tarjetas que se reordenan produce vuelos cruzados. Las
  TARJETAS no llevan nombre al filtrar. ⚠️ Lo que SÍ hay desde el 20/10/2026
  («quiero animación para las subcategorías y que se sienta más fluido»): al
  poner o quitar una categoría o subcategoría, `DirectorioInteractivo` envuelve
  el cambio en una View Transition propia, con reglas que solo valen bajo
  `html[data-filtrando]` (`globals.css` §4c): cada grupo de subcategorías
  (`subcategorias-<id>`) entra y sale, la rejilla entera
  (`directorio-resultados`) se desliza como UNA pieza y funde su contenido,
  todo en `--dur-base`, y la capa de la transición deja pasar los toques
  (`pointer-events: none`). No es un par de elemento compartido: es la misma
  pantalla reacomodándose sin animar alturas. Los filtros que se pintan viven
  en estado del componente (`vista`) y la URL se escribe a la vez: el toque
  ya no espera a que Next sincronice `useSearchParams`.
- **Cualquier cruce de la frontera de sesión** (acceso → portal).

La regla que decide: **continuidad de objeto real**. El mismo objeto persiste y
se transforma. Un cambio de pantalla no basta. Una transición de elemento
compartido donde no hay continuidad se lee como un error de la aplicación, y eso
es peor que no tener ninguna.

**El mecanismo es nuestro, no del framework.** `experimental.viewTransition`
**no se consume en ninguna parte de Next 16.2.11**: existe en `config-schema.js`
y en el default, y ningún módulo del router lo lee. `<ViewTransition>` de React
—que el canary vendorizado sí exporta— se monta y no dispara nada: compila,
tipa, pasa lint y build, y `document.startViewTransition` no se llama ni una vez.
Es el mismo fallo mudo que `animate(callback, [desde, hasta])` en motion 12.

Por eso el nombre lo escriben los propios elementos con `style`
(`transicionComercio()` genera el valor desde el `id`, nunca desde el índice de
la lista, que cambia al filtrar) y quien llama a `document.startViewTransition`
es `TransicionesDeRuta`: **un solo componente de cliente por portal, con un
escuchador delegado**. Envolver cada tarjeta habría hidratado cien raíces en el
catálogo.

Detalle que no es obvio: `router.push` no espera a que React pinte, así que el
callback devuelve una promesa que solo se resuelve cuando `usePathname` cambia —
y con un plazo máximo, porque sin él una navegación fallida dejaría la página
congelada bajo la instantánea vieja.

**No se puede verificar desde la automatización de esta máquina.** Su Chrome
reporta `document.visibilityState === 'hidden'` incluso con foco, y la
especificación aborta toda View Transition en ese estado
(`Transition was aborted because of invalid state`). Es la misma causa de fondo
que la nota de «Antes de dar algo por hecho» sobre medir transiciones aquí. Se
comprueba en un navegador de verdad, mirando.

**Cómo se escriben.** Nunca un `view-transition-name` suelto en un
`.module.css`: en navegación de cliente, quien llama a
`document.startViewTransition` es React, y solo si hay un `<ViewTransition>` en
el árbol que cambia. Un nombre suelto compila, pasa el lint y no anima jamás
—y además el hash del módulo CSS lo renombraría—. La puerta única es
`<TransicionCompartida>` (`src/components/ui/transicion-compartida.tsx`), y el
nombre se deriva del **`id` del dato**, nunca del índice de la lista: el índice
cambia al filtrar y el par deja de casar justo cuando el usuario ha filtrado.

**Movimiento reducido**: resuelto en `globals.css` §4c y §5, no en el
componente. El morfo de la caja se anula y queda un fundido cruzado — equivalente
no vestibular, nunca ausencia de feedback. No puede resolverse en el componente
porque estas pantallas son Server Components y detectarlo exigiría hidratar cien
tarjetas para escribir un atributo.

**Ojo**: la red de seguridad de `prefers-reduced-motion` de `globals.css` §5 usa
`*`, que **no casa con un pseudoelemento** `::view-transition-*`. Cualquier
transición nueva necesita su tratamiento accesible escrito a mano; no lo hereda.

---

## Formularios: overlay, no página

Un formulario **no navega**. Se abre por encima. **Sin excepciones**: también
cambiar la contraseña, que durante un tiempo tuvo página propia porque "no era
un formulario de una lista". Sí lo era.

Corolario: si una acción se hace y se cierra, **no merece un sitio fijo en la
barra lateral**. La barra es para los lugares donde se trabaja. "Mi contraseña"
ocupaba un grupo entero, con encabezado, para algo que se hace una vez cada
muchos meses — y encima ya estaba en el menú del avatar: la misma acción listada
dos veces en la misma pantalla.

Al sacar algo de la barra de opciones, **comprueba el móvil**: allí no hay menú
de la cuenta (en el teléfono no se pinta), así que la hoja "Más" es la única
puerta. Si el destino salía de `navegacionPara`, hay que listarlo a mano en esa
hoja o desaparece del teléfono.

Los dos modos:

- **Escritorio** → diálogo centrado
- **Móvil** → hoja inferior con detents (`medium` si el contenido cabe y conviene
  ver el fondo; `large` si solo sirve a pantalla completa)

⚠️ **Con el teclado abierto, una hoja `medium` sube a `large`** (04/12/2026,
«Renovar membresía» en Android: solo se veía el título y el campo quedaba
tras el teclado). Su desplazamiento se medía con la pantalla entera y no se
corregía al encogerse el diálogo al área visible. `Sheet` lo hace al notar el
teclado (`tecladoAbierto`, por `visualViewport`) y, con él, no ofrece el
detent medio al arrastrar.

Ambos salen del mismo componente: `<Overlay>`.

⚠️ **En React, `cancel` y `close` BURBUJEAN** (en el DOM no). Llegan al
`<dialog>` de fuera el `cancel` de un `<input type="file">` cuyo selector se
cerró sin elegir (Chrome 113+) y el `cancel`/`close` de un diálogo anidado
(la confirmación de «Quitar», el visor de fotos dentro de la ficha). Hasta el
04/10/2026 eso cerraba la ventana entera. `Modal`, `Sheet` y la paleta solo
atienden los suyos (`e.target === e.currentTarget`); **un `<dialog>` nuevo
hace lo mismo**.

Se montan como **rutas interceptadas** (`@modal/(.)ruta`). Eso da gratis: el botón
atrás cierra, un enlace directo abre a pantalla completa, y la lista de detrás
conserva scroll y estado.

### La ranura `@modal` vive en `app/admin/layout.tsx`. Solo ahí.

Una ruta interceptada **solo intercepta si el layout que declara su ranura ya está
montado**. Cuando cada sección tenía la suya, el mismo formulario se comportaba de
dos maneras según de dónde vinieras: desde `/admin/miembros` se abría encima, pero
desde el panel de inicio —o la pestaña "Vender" del móvil— navegaba a la página
completa, porque `miembros/layout.tsx` todavía no existía en el árbol.

Por eso hay **una sola ranura**, en el layout del panel, y todos los formularios
cuelgan de ella:

```
app/admin/@modal/(.)miembros/nuevo/page.tsx
app/admin/@modal/(.)comercios/[id]/sucursales/nueva/page.tsx
```

Al añadir un formulario nuevo: crea la página real **y** su gemela bajo `@modal`.
Importa el formulario con el alias `@/app/admin/...`, nunca con `../../../..`:
esas páginas están cuatro niveles por debajo de la sección que las usa.

**Compruébalo en el navegador desde DOS orígenes** —su propia lista y el panel de
inicio—. La firma de que intercepta es `document.querySelector('dialog[open]')` con
el contenido anterior todavía montado detrás.

La ranura necesita **su propio `loading.tsx`**. Sin él, Next cae al `loading.tsx` de
la sección y dibuja el esqueleto de la tabla dentro del hueco del modal.

⚠️ **Y en la RAÍZ de la ranura ese `loading.tsx` no pinta nada** (`return null`);
la ventana de carga va en cada grupo interceptado (`@modal/(.)miembros/loading.tsx`,
`(.)comercios/…`). Hasta el 04/10/2026 la raíz del panel pintaba la ventana, y
como el comodín `[...resto]` vacía la ranura en cada navegación, **cualquier
clic a una sección enseñaba un instante una ventana cargando**. Solo pasa en
producción: allí `<Link>` precarga hasta la primera carga de cada ranura y la
pinta al pulsar; en desarrollo no se precarga y no se ve. Miembros y el
Público ya seguían este reparto.

⚠️ **La ventana de carga y la del formulario son LA MISMA ventana** (21/10/2026:
«lo abre, hace como si cargara, se cierra y lo vuelve a abrir»). Son dos
`<dialog>` distintos —`OverlayCargando` es el `fallback` y `OverlayRuta` el
contenido— y React retira uno y monta el otro en el mismo `commit`: el
segundo repetía la entrada entera y el fondo se volvía a fundir.
`continuidad-ventana.ts` cuenta las ventanas de carga en pantalla; la que
llega a sustituirla lo pregunta al montarse (`Overlay continua` →
`Modal`/`Sheet sinEntrada`) y aparece ya abierta, sin entrada y con el fondo
quieto (`.sinEntrada`). El aviso vale hasta el primer cierre, no una pasada
del efecto (React lo repite). Una ventana de carga nueva se registra con
`registrarVentanaDeCarga()`. **Y el cambio de tamaño se suaviza** (mismo día):
la ventana de carga anota su caja (`anotarCajaDeCarga`, sobre el
`[data-superficie]`) y la del formulario hace FLIP desde ella —solo
`transform`, `SPRING_MOVE`— mientras su contenido entra con un fundido algo
después, para que no se vea deformado. En el teléfono la hoja mide siempre
lo mismo: solo el fundido del contenido.

Tras mover o añadir rutas paralelas, **reinicia el servidor de desarrollo**: el
manifiesto de rutas queda obsoleto y la interceptación falla en silencio, lo que
parece un bug de código y no lo es.

---

## Componentes: usa los que hay

Todo vive en `src/components/ui/`, en **kebab-case**. Antes de crear uno, mira si ya existe.

Lo que es de un DOMINIO en vez de una primitiva de interfaz, pero lo comparten varias
rutas o varios portales, vive en `src/components/<dominio>/` — mismo principio que
`src/lib/`, aplicado a componentes: `novedades/` (`AvisoNovedad` y `ListaNovedades`, portal público y de
miembros) y `comercios/` (`CategoriasDirectorio`, directorio público y catálogo de
miembros: nació en `(publico)/explorar` y se movió aquí cuando el catálogo de
miembros dejó de tener su propia fila de chips para usar el mismo componente).
Si algo bajo la `_components/` de una ruta empieza a importarlo una segunda ruta,
esa es la señal de moverlo aquí — nunca duplicarlo.
`pie/` (`PieSitio`) es el pie de las puertas de socio y comercio (la de administración se retiró el 29/09/2026: el pie es público y no anuncia el panel): lo montan el Portal Público y,
desde el rediseño del 27/09/2026, el Portal de Miembros. Las puertas («Soy socio», «Tengo un comercio») salen
SOLO en la fachada pública: el Portal de Miembros y la Herramienta de
Comercios lo montan con `puertas={false}` (04/12/2026: «no tiene sentido que
estén ahí»). Las clases de revelado al
desplazar (`REVELAR`, `revelarEscalonado`…) viven en `src/lib/shared/revelado.ts`
por la misma razón.

**Las categorías del directorio van A LA VISTA, en dos filas** (09/10/2026,
encargo del propietario; antes eran un botón «Categorías: Todas» que abría
una ventana). `CategoriasDirectorio` pinta dentro del panel de filtros,
DEBAJO del recuento y los filtros y separada de ellos por una línea fina
(`--border-subtle`; pedido así el mismo día), una tira de los círculos de siempre en DOS FILAS —una
sola lista en orden de lectura, con `--columnas` calculado— que se desplaza
de lado con desplazamiento nativo (dedo, rueda, panel táctil) y, con ratón,
con dos flechas en los cantos. La última ficha es «Ver más» («Ver todas»
mientras quepan): abre la ventana con TODAS y un campo para buscar por
nombre, sin tildes ni mayúsculas. La tira enseña hasta `LIMITE_TIRA` (24,
`lib/comercios/tira-categorias.ts`, probado), más cualquier ELEGIDA que caiga
después del corte. Favoritos, Ciudad y Ordenar siguen siendo píldoras, arriba.
No vuelvas al botón que las escondía. **En el TELÉFONO, una fila de
píldoras** (12/11/2026: «se ven muy grandes; que ocupen el menor espacio
posible, pero que se sepa de qué es la categoría»): bajo 768 px de
contenedor, cada categoría es una píldora (icono dorado a la izquierda,
SIN aro desde el 10/12/2026, y el NOMBRE ENTERO en un renglón, sin
partir), en UNA sola fila que se desliza; la elegida, con filo
`--gold-600` en la píldora, peso 700 y el acento de `Agitar`. Solo la tira: la ventana «Ver todas» y el ordenador siguen con
los círculos en dos filas. **«Hay más si deslizas»** (12/11/2026):
además del desvanecido del canto, la primera vez que la tira entra en
pantalla con fichas más allá del borde, las fichas se ASOMAN a la izquierda
y vuelven (`data-insinua`, solo `translate`, ~1,3 s): una vez por SESIÓN
(`sessionStorage`), se corta si la persona toca o desliza la tira y no
ocurre con movimiento reducido.

**Las SUBCATEGORÍAS afinan la categoría elegida** (20/10/2026: «se
agregaron más, son categorías y subcategorías; ajusta el diseño»). No van en
la tira de círculos: al elegir una categoría que tiene subcategorías aparece
DEBAJO una fila de píldoras (`SubcategoriasDirectorio`) con «Todo» y cada
subcategoría con su icono; en el teléfono la fila se desliza de lado. En la
URL van en `subcategoria_id` (lista con comas, como las categorías) y la
lógica es pura y probada (`lib/publico/directorio.ts`): una subcategoría
elegida restringe SOLO su categoría —con «Gastronomía» y «Belleza» y
«Pizzerías» elegida, Belleza se ve entera—; apagar una categoría se lleva sus
subcategorías (`quitarSubcategoriasDe`). Solo salen las subcategorías con
algún comercio activo (`CatalogoPublico.categorias[].subcategorias`), y el
buscador de «Ver todas» encuentra la categoría por el nombre de una
subcategoría.

**«Comercios destacados» del Inicio del socio: un DESFILE DE LOGOS, no un
top** (`TopComerciosSocio`, 12/11/2026: «no me gusta el diseño, ni que sea un
top; como un carrusel, que vayan pasando los logos, para no tener
preferencias; pero que sí sean los 5 más vendidos, y lo mismo con los más
calificados; podría ser únicamente el logo»). Las listas se arman igual
(`armarTopVentas`: las cinco con más ventas en 30 días; `armarTopCalificados`:
las cinco mejores desde 3 reseñas), pero llegan MEZCLADAS del servidor
(`mezclarTop`, en `leerTopComercios`) y la pantalla no enseña posición,
número de ventas ni estrellas: SOLO EL LOGO, con el nombre en el enlace y en
un rótulo que aparece al apuntar o enfocar. Una cinta por lista («Donde más
se usa ORUM», «Los mejor calificados»; la segunda al revés), y una lista
vacía no pinta su cinta. La cinta es la lista repetida hasta llenar media
(`repeticionesDesfile`, `LOGOS_POR_MITAD`) y dos veces esa mitad.
**Desde el 10/12/2026 SE ARRASTRA** («en celular se traba cuando le doy
clic a algún logo, no se muestra la información y no para la animación;
que el usuario pueda desplazarlo con el dedo para adelante o atrás, igual
en PC con el mouse»): la posición la lleva `useDesfile`
(`components/comercios/use-desfile.ts`; cuentas puras y probadas en
`lib/comercios/desfile.ts`), no una animación CSS. Pasa sola a
`--dur-paso-logo` por logo (`transform`, un `requestAnimationFrame` que se
apaga fuera de pantalla), se arrastra 1:1 con el dedo o el ratón con
impulso al soltar, la rueda o el panel táctil DE LADO la mueven, un gesto
vertical baja la página (`touch-action: pan-y`), y un arrastre no abre el
comercio. Se para con el dedo encima, al apuntarla y con un logo enfocado
con el TECLADO, y vuelve a pasar a los `ESPERA_REANUDAR_MS`. ⚠️ Las
repeticiones son `aria-hidden` + `tabIndex={-1}`, **NUNCA `inert`**: en el
teléfono casi todos los logos que se ven son copias y con `inert` el toque
no hacía nada (era el «se traba»). **Sin botón de pausa** (el propietario no
lo quiso, 12/11/2026, a sabiendas de WCAG 2.2.2); con movimiento reducido no
pasa sola, pero se arrastra; con menos de 3 logos (`MINIMO_DESFILE`) queda
quieta. La tarjeta lleva `margin-block` como las demás bajo el banner (sin
él quedaba pegada al negro). Vista previa con el directorio entero y logos
reales: `/dev/directorio-socio` (`?top=0` lo quita). **No vuelvas a
las pestañas, al podio numerado ni a enseñar ventas o promedios.**
Vista previa: `/dev/top-comercios` (`?caso=logos` con los logotipos reales,
`?caso=vacio-calificados`, `?caso=uno`).

**El directorio del SOCIO filtra por BENEFICIO** (12/11/2026: «para el
portal de miembros, un filtro para que puedan filtrar por beneficio»). Una
píldora más, «Beneficio: Todos», entre Ciudad y Ordenar, SOLO con `socio`
(la fachada pública no la enseña): Descuento en % · Descuento fijo · 2x1 ·
Regalo (`BENEFICIOS_FILTRO`, los cuatro de `tipos_beneficio`), y solo los
tipos que tiene algún comercio. Un comercio cuenta para un tipo si tiene una
promoción VIGENTE de él (`ComercioVitrina.tiposBeneficio`, que calcula
`leerCatalogoPublico`; clave de caché `publico-catalogo-v5`). En la URL va
en `?beneficio=` y se combina con Y con los demás filtros
(`lib/publico/directorio.ts`, probado). Vista previa con el catálogo real y
sin sesión: `/dev/directorio-socio`.
**Desde el 07/12/2026 se eligen VARIOS tipos y hay «Disponible ahora»**
(«un filtro para que les aparezcan los comercios que cuentan con beneficios
en ese momento; y poder aplicar 2: 2x1, regalo, %…»). El menú «Beneficio»
marca y desmarca cada tipo SIN cerrarse (`MenuItem marcado`,
`menuitemcheckbox`; «Todos» limpia y cierra), entre tipos va O, y el
disparador dice «2x1 y Regalo» o «3 tipos» (`etiquetaBeneficios`); en la URL,
`?beneficio=dos_por_uno,regalo` (el de un solo tipo sigue valiendo).
«Disponible ahora» es un interruptor junto a Favoritos (`?ahora=1`,
`aria-pressed`): deja los comercios con una promoción que vale EN ESTE
MINUTO —fechas, días y franja horaria, hora de Colombia, la misma regla que
la caja (`aplicaAhora`)—, y con tipos elegidos tiene que ser uno de ESOS el
que vale ahora (se mira promoción a promoción, `usoDisponibleAhora`). El
catálogo trae para eso `usosBeneficio` (lee `promociones` con `select('*')`
por `franjas_horarias`); el Portal Público lo recibe vacío (`sinUsos`). El
catálogo sale de caché, así que la hora la pone el navegador
(`useInstanteAlMinuto`): en el servidor «ahora» aún no filtra.
**Desde el 09/12/2026 mira también el HORARIO DE LA SEDE** («que también
tenga en cuenta el horario de la sede»): además del beneficio, alguna sede
del comercio tiene que estar atendiendo (`sedeAbiertaAhora`, con
`estadoAhora`; el almuerzo cuenta como cerrado), y con una ciudad elegida
solo cuentan las sedes de esa ciudad. ⚠️ **Desde el 12/12/2026 una sede SIN
horario cargado NO cuenta como abierta** (`sedeAbiertaAhora(…, 'cerrada')`):
antes se daba por abierta y 37 de 75 comercios salían a cualquier hora,
restaurantes a las 3 a. m. incluidos (lo reportó un socio). Un comercio sin
horario sigue en el directorio; solo no sale con «Disponible ahora» hasta que
se le cargue. Los AVISOS de beneficios siguen dándola por abierta (el valor
por defecto, `'abierta'`): no se cambió sin que se pidiera. **Y el primer
pintado ya sale filtrado** (12/12/2026): el Inicio pasa `ahoraServidor` (la
hora de la petición) y el navegador sigue con la suya; antes, al abrir con
`?ahora=1` salían un instante todos los comercios. `useInstanteAlMinuto`
avisa justo al cambiar el minuto y al VOLVER a la app (`visibilitychange`,
`pageshow`). El catálogo trae `sedes` (ciudad +
horario, `leerHorariosDeSucursales`; clave `publico-catalogo-v5`) y el
Portal Público también las recibe vacías.

**El directorio busca MIENTRAS SE ESCRIBE** (14/12/2026: «que no sea
necesario que le dé a la lupa»; `BuscadorDirectorio`, los dos portales).
Filtra 120 ms después de cada tecla; la lupa y «Buscar» del teclado siguen:
aplican ya y cierran el teclado. Con texto se esconden el aviso y los
destacados y, en el teléfono, las categorías si no hay ninguna puesta; y al
empezar, el buscador sube bajo la cabecera: sin eso los resultados quedaban
detrás del teclado. ⚠️ La URL se escribe en cada cambio y Next la devuelve
TARDE: `vista.propias` ignora esos ecos. Sin eso se borraban letras.
**Cada palabra se busca por separado** y tienen que estar todas, aunque en
campos distintos («pizza en Tuluá»; las de enlace no cuentan; `palabrasDe`).

**La píldora del directorio es UNA** (12/11/2026: «que el apartado de
filtros esté todo alineado, con el mismo estilo y efectos»). Los filtros
(`.disparador`), las categorías del teléfono (`.pista .opcion`) y las
subcategorías (`.pildora`) miden 44 px, llevan el mismo filo (tinta al
15 %), fondo blanco y `--shadow-card`, texto `--t-footnote-size` en 600 e
icono dorado de 17 px SIN aro (10/12/2026); al apuntar suben 1px con
`--shadow-raised` (SIN filo dorado), al presionar bajan con
`--shadow-press`, y la elegida —también un filtro con valor, «Tuluá»— lleva
filo `--gold-600` y 700. Sus tres filas del teléfono comparten relleno y
`scroll-padding-inline` (`--space-3`): empiezan Y TERMINAN en la misma
línea (con 8 px la tira de categorías se corría 4; y la de filtros, con
`width: 100%` y margen negativo, acababa 24 px antes: su ancho es
`calc(100% + --space-3 * 2)`). Las tres se DESVANECEN hacia el canto por el
que siguen: `useDesborde` (`components/comercios/use-desborde.ts`, la de la
tira, ahora compartida) pone `data-antes`/`data-despues` y la máscara es
`[data-desliza]` en `globals.css` (la tira conserva sus propias reglas). La regla está escrita en
`subcategorias-directorio.module.css`: si cambias una, cambia las tres.
⚠️ **Desde el 10/12/2026 los iconos de las PÍLDORAS van sin aro**
(«no quiero que los iconos estén en ese círculo; añade animaciones para cada
uno, interactivas y vistosas»). Favoritos, Disponible ahora, Ciudad, Beneficio
y Ordenar llevan el icono dorado suelto (17 px) y cada uno su gesto al apuntar:
el corazón late, las manecillas del reloj dan la vuelta, el pin brinca, la
etiqueta se balancea de su agujero y las flechas de ordenar se separan; la
flecha del menú gira con el menú abierto. Al ELEGIR, `Agitar` da el acento
(el corazón con `eje="latido"`, nuevo). Todo fuera con movimiento reducido.
El mismo día («también este»), las categorías del teléfono y las
subcategorías: icono suelto que «saluda» al apuntar (se inclina, crece y
vuelve), se encoge al tocarlo y se agita al elegirlo; la píldora de
categoría del teléfono ya no lleva la marca ✓ (sin aro no hay canto donde
montarla: lo dicen el filo, el peso y «(elegida)»). Los CÍRCULOS de 52 px
de las categorías en el ordenador y en «Ver todas» no cambian.

**En el teléfono los filtros van en UNA fila** (12/11/2026: «ocupan
demasiado espacio; solamente una fila si es posible»; antes cada uno iba en
su fila y a todo el ancho). Favoritos · Ciudad · Beneficio · Ordenar en
fila, con texto CORTO (`.textoCorto`: el nombre del filtro o lo elegido,
«Ciudad» → «Tuluá»; el orden, «A-Z») y sin la flecha; si no caben, la fila
se desliza de lado. El aire de la fila (16 px arriba y abajo, 12 a los
lados, con margen negativo) es el de la sombra de una píldora: con menos,
el `overflow` la cortaba en una franja gris de cantos rectos. En el
ordenador, el texto entero de siempre (`.textoLargo`).

**Un comercio tiene de 1 a 3 categorías, cada una con su subcategoría
opcional** (21/10/2026; antes era una sola). La fuente de verdad es la tabla
`comercio_categorias` (`supabase/migrations/20261021130000_comercio_categorias.sql`;
comprobación en `supabase/verificacion/comercio_categorias_verificacion.sql`).
La base garantiza el tope de 3 y que la subcategoría sea de su categoría; el
mínimo de 1 lo exigen las server actions (`lib/comercios/categorias-comercio.ts`,
puro y probado). Se escribe SOLO con la función `reemplazar_categorias_comercio`
(transacción única, `service_role`): borra y reinserta las filas y copia la
primera (`orden = 0`) a `comercios.categoria_id`/`subcategoria_id`, que ya
nadie lee y se conservan para poder volver atrás. `authenticated` solo lee las
filas de comercios activos (la ficha del socio lee con su sesión). En el
directorio un comercio sale bajo CADA una de sus categorías, una sola vez, y
una subcategoría afina únicamente SU categoría: mirando fila a fila, afinar
«Gastronomía» no esconde lo que el comercio es en «Belleza»
(`filtrarDirectorio`, `ComercioFiltrable.categorias`). Tarjetas y fichas
muestran todas en una línea (`detalleComercio`: «Gastronomía (Pizzerías),
Belleza · Bogotá»). El formulario del panel es `CamposCategoria`: hasta 3
filas categoría + subcategoría.

**Cada categoría y subcategoría tiene SU icono, sin repetir** (mismo día:
«quiero que cada icono sea alusivo, no quiero nada repetido»). Las de hoy van
por nombre exacto en `EXACTOS` (`lib/comercios/iconos-categoria.ts`) y la
prueba falla si dos comparten clave; ningún glifo de `GLIFOS`
(`components/ui/icono-categoria.tsx`) se usa dos veces. Las palabras clave
quedan para las que se creen después. **Al crear una categoría o
subcategoría nueva en la base, añádela a `EXACTOS` con un glifo libre.**

**Un comercio elige DÓNDE SE VE** (07/11/2026: «que pueda ponerlo visible
en el portal inicial, en el de miembros o en ambos, para registrarlos pero
tenerlos no visibles hasta que se tengan todos los recursos»). Columnas
`comercios.visible_publico` / `visible_miembros`, `true` por defecto
(`supabase/migrations/20261107120000_comercios_visibilidad.sql`, SE APLICA A
MANO; comprobación en `supabase/verificacion/comercios_visibilidad_verificacion.sql`).
Van ENCIMA de `activo` (un aliado retirado no sale en ninguna parte) y NO
tocan la caja ni las políticas RLS: lo filtra la aplicación.

- **Lógica pura y probada** en `lib/comercios/visibilidad.ts`:
  `leerVisibilidad` (sin la columna = se ve), `catalogoPara(catalogo,
  portal)` (deja los comercios del portal y quita las ciudades y
  subcategorías que se quedan sin ninguno), los textos y
  `faltaColumnaVisibilidad`.
- **El catálogo sigue siendo UNO** (`leerCatalogoPublico`, con `select('*')`
  para traer las columnas si existen; clave de caché `publico-catalogo-v2`)
  y cada portal toma lo suyo: `obtenerVitrinaPublica` y
  `obtenerDirectorioPublico` → `publico`; **`obtenerDirectorioMiembros`** →
  `miembros` (el Inicio del socio; el top y los favoritos se cruzan con él).
  La ficha pública devuelve `null` si `visible_publico` es falso, la del
  socio también con `visible_miembros`, y el sitemap no anuncia los ocultos
  del público. **Una pantalla nueva que liste comercios a un portal pasa por
  `catalogoPara`.**
- **Se cambia en la ficha del panel** (pestaña Datos, tarjeta «Dónde se ve»,
  `VisibilidadComercio`): un interruptor por portal que se aplica al
  tocarlo (`useOptimistic`; `cambiarVisibilidadComercio`, suelta
  `publico` y el sitemap). La cabecera de la ficha lo dice si no se ve en
  los dos. **Al CREAR un comercio arranca OCULTO** (los dos interruptores
  apagados en «Crear comercio»): aún no tiene logotipo, fotos ni
  promociones.
- ⚠️ **El código aguanta la base sin la migración**: se ve todo, la tarjeta
  sale con los interruptores apagados y un aviso, y crear uno que se pidió
  oculto lo crea visible y lo dice.
- Vista previa: `/dev/panel-movil?f=visibilidad`.

**El horario de atención es de CADA sucursal** (24/10/2026; la dirección sigue
siendo opcional, no se hizo obligatoria). Vive en `sucursal_horarios`
(`supabase/migrations/20261024120000_sucursal_horarios.sql`; comprobación en
`supabase/verificacion/sucursal_horarios_verificacion.sql`): una fila por
sucursal y «día», 1 = lunes … 7 = domingo y **8 = festivos** (UNA regla para
todos los festivos; sin fechas sueltas). `abre` nulo = cerrado; **sin filas =
«sin horario cargado» y las fichas no dicen nada** (no «Cerrado»). Un `cierra`
menor o igual a `abre` es pasada la medianoche. El almuerzo es opcional y cae
dentro de la jornada. NADIE escribe con la sesión del navegador: solo la
función `reemplazar_horario_sucursal` (`service_role`), que además toca
`sucursales.updated_by` para que la bitácora anote la edición.

- **Lógica pura y probada** en `src/lib/comercios/`: `horario.ts` (validar,
  `estadoAhora`, `textoEstado`, `resumenHorario`), `festivos-colombia.ts`
  (Ley Emiliani + Pascua, calculados: no hay tabla de festivos que mantener),
  `horario-formulario.ts` y `horario-datos.ts` (lectura tolerante: sin la
  tabla devuelve vacío, nunca lanza). **TODO es hora de Colombia**
  (`ahoraEnBogota`), nunca la del navegador ni la del servidor. Un festivo usa
  la fila 8; sin esa fila, se rige por su día de la semana. Y entonces
  la ficha y la ventana avisan «Hoy es festivo: el horario puede cambiar.»
  (`festivoSinHorario`, 12/12/2026): casi ninguna sede tiene su regla de
  festivos.
- **Se edita solo en el panel** (`EditorHorario`, dentro de `SucursalForm`, que
  manda el JSON en el campo oculto `horario`). El comercio NO lo edita desde
  «Mi negocio» (decisión del propietario; posible fase posterior). El editor
  ofrece UNA franja de almuerzo para todos los días abiertos.
- **Se ve en la ficha** (`HorarioSede`, de CLIENTE): las fichas salen de caché
  (`updateTag('publico')`) y un «abierto ahora» calculado en el servidor se
  quedaría viejo. `useInstanteAlMinuto` (`components/comercios/use-minuto.ts`,
  `useSyncExternalStore` con `getServerSnapshot` en `null`): el servidor
  pinta la semana y el navegador añade el estado y el día de hoy. Punto
  lleno/hueco **y** texto, nunca color solo. **Cuarta versión, 29/10/2026,
  MINIMALISTA** («todo muy exagerado, con tanta negrita, y ese círculo rojo
  se ve muy feo; algo minimalista que se entienda a la primera»). Es una
  fila más de la sede, como la dirección y el teléfono: el reloj dorado y
  una frase, «Cerrado ahora · abre hoy a las 6:00 p. m.», donde SOLO la
  palabra del estado lleva color (de texto: verde, ámbar o rojo, los tres
  AA sobre blanco) y peso 600; debajo, la semana en dos columnas, todo en
  peso normal. Con varias filas, la de hoy en tinta plena con «· hoy»
  discreto y el resto un paso más claro; con una sola, nada. **No vuelvas
  a la píldora con punto, al «HOY» negro, al título en versales, al
  recuadro hundido ni a la negrita.** De la tercera se conserva: los días
  con su nombre completo (`nombreDias`), las horas completas, un turno por
  renglón (`jornadaLegible`, `rangoCompleto`) y el almuerzo dicho con
  palabras. Todo texto con horas se pinta con
  `sinCortarHoras` (no parte «a. m.» ni un rango).
  **Quinta versión, 09/12/2026: la semana YA NO va en la ficha** («ocupan
  demasiado espacio y dañan el diseño; que se vea solo si está abierto o
  no, y un "ver más" que abra una ventana encima con el horario completo»).
  En la ficha queda UNA fila: «Abierto ahora · cierra a las 2:00 p. m. ·
  Ver horario ›» (antes de saber la hora, «Horario de atención · Ver
  horario»). «Ver horario» abre un `Overlay` (diálogo en el ordenador,
  hoja en el teléfono; funciona también encima de la ficha que ya abre
  encima) con la dirección de la sede, el estado de ahora arriba y CADA
  DÍA por su nombre, de lunes a domingo, y los festivos al final
  (`semanaCompleta`, pura y probada): un turno por renglón a la derecha,
  el almuerzo corto debajo («Almuerzo 12:00 – 2:00 p. m.») y hoy con peso
  y la palabra «Hoy» debajo del día, nunca con un relleno. Un día sin fila
  se lee «Cerrado». **No vuelvas a pintar la semana en la ficha.** Vale
  para las dos fichas (la del socio y la pública), que son la misma.
- **La sede, una fila por dato** (28/10/2026): dirección, teléfono y horario,
  cada uno con su icono DORADO a la izquierda y el texto en TINTA. **El
  teléfono va como la dirección** —enlace en tinta con el subrayado fino,
  agrupado con `telefonoLegible` («300 132 5756»)—, no en oro y negrita (el
  cliente no lo quiso así). Con varias sedes, su nombre encima y un filo
  fino entre ellas.
- Vista previa con datos falsos, solo fuera de producción: `/dev/horarios`
  (`?caso=vacio`, `?caso=noche`).

**Una promoción puede valer SOLO EN CIERTAS HORAS** (28/10/2026: «si los
descuentos aplican únicamente en horarios fijos, que también se pueda poner»).
Columna `promociones.franjas_horarias` (jsonb,
`supabase/migrations/20261028120000_promociones_franjas_horarias.sql`, SE
APLICA A MANO): `null` = todo el día, como antes; si no, franjas
`{dias, desde, hasta}`, CADA UNA CON SUS DÍAS («martes y miércoles de 8:00 a
9:30 y de 6:00 a 7:00 p. m.; sábado y domingo de 8:00 a 9:00» son cuatro
franjas), hora de Colombia, `desde < hasta` (no cruza la medianoche; «hasta
el cierre» es 23:59), hasta `MAX_FRANJAS` (6) y sin cruzarse el mismo día.

- **Lógica pura y probada** (`lib/comercios/franjas-promocion.ts`):
  `normalizarFranjas` (lee lo que venga, incluido `undefined` sin la
  migración), `validarFranjas`, `estadoPromocion`/`aplicaAhora` («Aplica
  ahora · hasta las 9:30 a. m.», «Hoy aplica desde las 6:00 p. m.», «Hoy no
  aplica»), `lineasFranjas` y `cuandoAplica`. Con franjas, `dias_semana` se
  guarda como la UNIÓN de sus días: lo que ya sabía de días sigue diciendo la
  verdad.
- **Se edita en el panel** (`EditorFranjas`, en `PromocionForm`, bloque
  «¿Cuándo se puede usar?», segunda versión del 29/10/2026: la primera
  escondía los días tras un interruptor y hablaba de «franjas», y no se
  entendía). Dos opciones: «Todos los días, a cualquier hora» o «Solo
  algunos días u horas». En la segunda, GRUPOS: unos días (píldoras) con
  «Todo el día» o «Solo en estas horas» («De [08:00] a [09:30]», «Añadir
  otra hora para estos días»), y «Añadir otros días con otro horario».
  Debajo, «Así lo verá el socio». Lo que viaja: nada (siempre); solo días →
  las casillas `dias_semana`; con horas → el JSON `franjas_horarias`, donde
  un grupo «todo el día» va como 00:00–23:59 (`esTodoElDia`, que todas las
  vistas leen como «Todo el día»). Los `name` de sus radios salen de
  `useId()`: con las `clave` de las filas, el HTML del servidor y el del
  navegador no coincidían.
- **Se cumple tres veces**: la caja apaga la promoción que no toca AHORA y
  dice por qué (`ahoraTexto`), la acción de la venta la rechaza
  (`aplicaAhora`) y `fn_validar_venta` también (la migración lo añade).
- ⚠️ **El código aguanta la base sin la migración**: las lecturas de
  `promociones` van con `select('*')` (trae la columna si existe, no falla si
  no) y la escritura (`escribirConFranjas`) reintenta sin ella; solo si la
  promoción LLEVA franjas avisa de que falta aplicarla.

**En «Monto fijo», el valor es LO QUE SE DESCUENTA** (12/12/2026). Las seis
promociones de ese tipo en producción tenían el precio final («$110.000» en
un masaje de $150.000): el socio leía «$110.000 de descuento» y la caja
habría cobrado $40.000. Se corrigieron los valores, y el formulario
(`CampoMontoFijo`) ya no dice «Monto del beneficio» sino «Cuánto se
descuenta», con un «Precio normal» opcional al lado que NO se guarda (sin
`name`): debajo dice qué leerá y cuánto pagará el socio, y si se descuenta
más de la mitad pregunta si se escribió el precio final y ofrece el
descuento correcto. Avisa, no bloquea. Lógica pura y probada en
`lib/comercios/monto-fijo.ts`. Vista previa: `/dev/panel-movil?f=promocion-monto`.
**Y el administrador elige QUÉ VE EL SOCIO** (13/12/2026: «no quiere que
aparezca el valor del beneficio, por ejemplo 9.100; que se vea el descuento o
el valor final que pagará el socio»): «El descuento» («$9.100 de descuento»)
o «El precio final» («$22.900 *precio de socio*»; en la tarjeta del
directorio, «A $22.900», porque sin la «A» se leería como un descuento).
Columna `promociones.precio_socio`
(`supabase/migrations/20261213120000_promociones_precio_socio.sql`, SE APLICA
A MANO): `null` = el descuento. Con el precio final se escriben el precio
normal y el del socio, y el descuento sale de la resta (`cuentaPrecio`); al
cambiar de opción, lo escrito se convierte. **`valor` es SIEMPRE el
descuento**: es lo que restan la caja, `fn_validar_venta` y Métricas, que no
miran `precio_socio`. La caja dice «El socio paga $22.900» y que en la compra
va el precio NORMAL, y avisa si se teclea menos (se restaría dos veces). Se
pinta con `formatearBeneficio`/`formatearBeneficioCorto(tipo, valor,
precio_socio)`: **una pantalla nueva que enseñe un beneficio les pasa los
tres**. Sin la migración el código aguanta (`escribirConOpcionales`): solo
avisa al guardar con el precio final. Vistas previas:
`/dev/panel-movil?f=promocion-precio`, `?f=venta-precio` y
`/dev/beneficios?caso=precio`. Sin probar con sesión real.
Un precio ocupa más que «10%», y al revisarlo salieron fallos que ya estaban:
en la tarjeta del directorio el beneficio no se parte (en el teléfono uno
largo, `data-largo`, usa el sitio del icono) y hasta ~375 px de pantalla el
logotipo va ENCIMA del nombre (al lado, los nombres se partían por la mitad);
en «Tus promociones» de la caja, si una cifra pasa de 7 caracteres todas van
encima de su título (`data-apilada`); las opciones largas de `SelectMenu`
bajan de renglón en vez de sacar una barra horizontal.

**El administrador ORDENA los beneficios de cada comercio** (13/12/2026:
«elegir la importancia: cuál es el principal, el secundario y demás; el
principal aparece en todo lado; si en el día solo hay uno, que se muestre ese
uno»). La regla: se enseña EL MÁS IMPORTANTE DE LOS QUE VALEN HOY; si hoy no
vale ninguno, el principal. Columna `promociones.importancia` (1 = principal;
`null` = sin ordenar, detrás y por antigüedad;
`supabase/migrations/20261213140000_promociones_importancia.sql`, SE APLICA A
MANO; sin ella todo sigue por antigüedad y el orden no se puede guardar).

- **Lógica pura y probada** en `lib/comercios/importancia.ts`
  (`porImportancia`, `beneficioDelDia`, `semanaDelPrincipal`,
  `ordenAGuardar`). **Una pantalla nueva que liste beneficios ordena con
  `porImportancia`**; nunca con `.order('importancia')` (la columna puede no
  existir).
- **La tarjeta con filtros** (`beneficioDeTarjeta`, `lib/publico/directorio.ts`;
  lo eligió el propietario): filtrar por un tipo sigue sacando a todo comercio
  que lo tenga, y la tarjeta dice el más importante DE ESE TIPO (quien filtra
  por «%» no lee «2x1»); con «Disponible ahora», uno que valga en este minuto.
  El beneficio de hoy se calcula FUERA de la caché (`catalogoDe`).
- También van en ese orden la ficha (las dos), la caja y los avisos: de un
  comercio ordenado solo se anuncia su principal, o el siguiente si el
  principal no vale o ya se mandó (`soloElPrincipal`).
- **Se ordena en la ficha del panel**, pestaña Promociones («Cuál se ve
  primero», `ImportanciaBeneficios`), solo con dos activos o más: «Hacer
  principal» y flechas, se guarda al tocar, y debajo dice qué se verá cada día.
  Vista previa: `/dev/panel-movil?f=importancia`. Sin probar con sesión real.

**Los beneficios del Portal Público SE LEEN** (27/11/2026: «que los
usuarios que no son miembros también puedan ver los beneficios, pero no las
reseñas ni nada de eso que pueda perjudicar al negocio; guarda la lógica de
los beneficios ocultos por si el cliente quiere volver a ponerlo»). La
tarjeta del directorio dice el beneficio («20%») y la ficha pública enseña
los mismos que el socio con `BeneficiosSocio` (por días, ver abajo) bajo
«Beneficio(s) para socios», con «Hazte socio para
usarlo» (a `#membresias`). Las dos fichas arman la lista con la MISMA
función, `armarBeneficiosFicha` (`lib/comercios/beneficios-ficha.ts`, pura y
probada); la pública la guarda en `FichaPublica.detalleBeneficios` (clave de
caché `publico-ficha-v3`). **El interruptor es UNA línea**:
`BENEFICIOS_EN_EL_PORTAL_PUBLICO` en `lib/publico/beneficios-publicos.ts`
(`'a-la-vista'` · `'oculto'`); con `'oculto'` vuelve la versión desenfocada
con el candado e «Inicia sesión para verlo», que se conserva entera en la
tarjeta y en la ficha. El Portal Público NUNCA enseña reseñas, calificación
ni ventas, sea cual sea el interruptor. Comprobado con los comercios reales
(lectura) a 390 y 1280 px, en la ficha completa y en la que abre encima, y
con el interruptor en los dos valores.

**LA FICHA DEL COMERCIO, rediseñada** (13/12/2026; opción «G mejorada» del
lienzo, aprobada por el propietario: «se tendrán varios beneficios en cada
comercio; algo elegante y lujoso», «ver únicamente el título con el subtítulo
y el disponible, y si quiere verlo completo, ver más», «que puedan poner
textos muy largos», «no me gusta cómo se ve en PC»). Es UNA (`FichaComercio`)
para los dos portales, completa o encima.

- **Los beneficios van POR DÍAS** (`BeneficiosSocio`, de cliente): «Tus
  *beneficios*» y «¿Qué día vas?» (en el Público, «Beneficios para
  *socios*»); una tarjeta blanca con los siete días desde hoy —el elegido en
  un aro fino dorado, los que no tienen nada, en gris y
  TACHADOS desde el 14/12/2026 («no se diferencian los días muy bien»)—, que abre SIEMPRE en
  hoy. Si todos los días son iguales, no hay tira.
  ⚠️ **En el Portal Público NO hay tira** (15/12/2026: «que se muestren
  todos los beneficios sin importar el día; para los posibles compradores de
  la membresía»): `BeneficiosSocio todos` los enseña TODOS a la vez y, en el
  sitio de «Disponible ahora», qué días y horas vale cada uno (el reloj del
  local no cuenta); «Ver más» solo si hay descripción o condiciones. La del
  socio sigue por días. Vista previa: `/dev/beneficios?portal=publico`. Cada beneficio CERRADO
  (`<details>`) dice tres cosas: el valor en el serif dorado («20% *de
  descuento*»), en qué (Montserrat, dos renglones como mucho; entero al
  abrir) y si se puede usar; «Ver más» enseña la descripción, los días con
  sus horas y las condiciones, una por renglón. **«Ver más» va SIEMPRE en su
  renglón, el último, alineado con los textos** (13/12/2026: «que se mantenga
  al final para que nunca se desalinee»), y abierto, «Ver menos» al final de
  todo: no lo vuelvas a poner a la derecha del estado.
- **Fuera de hora no es una mala noticia**: nunca «no disponible» ni rojo.
  «Disponible ahora», «Hoy desde las 5:00 p. m.», «Mañana a las 8:00 a. m.»;
  si ya terminaron todos, «Vuelven mañana a las 5:00 p. m.»; un día sin
  nada, cuándo vuelve y un botón a ese día. **Cada mensaje tiene su color,
  siempre el mismo** (14/12/2026; `TonoBeneficio`, probado; antes, un punto
  hueco gris en todo lo que no fuera «ahora»): verde, se puede usar ya o todo
  ese día; naranja, ojo con la hora (empieza más tarde, acaba en una hora o
  menos, o ese día son solo unas horas); azul, vuelve otro día; gris, ya pasó
  y no vuelve esta semana. El texto lo dice todo sin el color.
- **Qué vale cada día lo decide `lib/comercios/semana-beneficios.ts`** (puro
  y probado; sustituye a `disponibilidad-ficha.ts`): cruza vigencia, días y
  franjas de la promoción con el horario de las sedes. Una sede sin horario
  cuenta como abierta, y un beneficio que no coincide con el horario ningún
  día se enseña igual: la ficha no lo esconde. La caja sigue con su texto
  corto (`textoEstadoPromocion`).
- **En el ordenador, dos columnas** (contenedor `ficha` ≥ 820 px): fotos,
  descripción y sedes a la izquierda; logotipo, nombre, beneficios, WhatsApp
  y reseñas a la derecha. Es con `float`, no con rejilla, para que el orden
  del HTML sea el del teléfono. Un nombre de 26 letras o más baja un paso
  (`data-largo`). La ventana encima mide 1120 px y su X flota en un círculo
  (`Overlay cerrarFlotante`). `--relleno-cuerpo` lo dicen `Modal` y `Sheet`
  para que la tira de fotos llegue al canto.
- **Las fotos se deslizan en el teléfono** (`GaleriaFicha`: «que el cliente
  pueda desplazar a los lados»): desde tres, una tira con encaje que asoma
  la siguiente, la del centro a su tamaño y las demás un poco más atrás
  (`animation-timeline: view`; sin soporte, o con movimiento reducido, todas
  iguales), una línea dorada de avance y «1 de 7». También con el ratón;
  arrastrar no abre la foto, tocarla sí (el visor de siempre). El visor
  (`VisorImagenes`), mientras una foto CARGA, guarda su sitio (4:3, o
  cuadrado para el logotipo) con un indicador: sin él la imagen medía 0 y la
  X caía encima de la flecha «siguiente» (16/12/2026, captura del cliente). Una foto va a
  lo ancho y dos, lado a lado. En dos columnas, dos miniaturas y «+N».
  Cuentas puras en `lib/comercios/galeria.ts`.
- **No vuelvas** a la lista con todo abierto, al subrayado dorado, al icono
  por tipo, al rótulo «Tus beneficios ORUM» en versales ni a la negrita. El
  título de una promoción se sigue escribiendo CORTO («Brunch»).
- ⚠️ `.marco` es un contenedor medido (`container-type`) y no aporta ancho:
  lleva `width: 100%`. Sin él, dentro de un flex en columna (el Portal de
  Miembros) la ficha medía 0.
- Vista previa con datos falsos y el editor de franjas: `/dev/beneficios`
  (`?caso=iguales|ocho|largo|dias|vacio`, `?fotos=0` a `8`). Sin probar con una
  sesión de socio real.

`Button` `Spinner` · `Field` `Input` `Select` `SelectMenu` `SelectorFecha` `Textarea` `Switch` `Checkbox` `Radio`
`SegmentedControl` · `Card` `FormCard` `Stack` `Grid` `Section` `PageHeader` `Divider` ·
`Badge` `StatusBadge` `VenceEn` `Avatar` `Cifra` `CifraAnimada` · `Alert` `Toast` · `Modal` `Sheet`
`Overlay` `DropdownMenu` `MenuItem` · `Skeleton` `ProgressBar` `EmptyState` `ErrorState` ·
`DataList` `AccionEstado` `Copiar` · `PantallaAuth` `ComercioLogo` `QrCode` `WhatsAppButton`
· `Agitar`

**`Button pildora iconOnly` es un círculo** (10/12/2026: la campana y el
engranaje del socio salían VACÍOS en el ordenador). `.pildora.sm` ponía
20 px de relleno por lado dentro de un círculo de 36 y el icono quedaba a
0 px; ahora `.pildora.iconOnly` quita ese relleno (va después y con el
mismo peso). Si un botón redondo sale vacío, mide su `svg` antes de nada.

**`SegmentedControl` habla como `Pestanas`** (29/10/2026: «no me gusta el
diseño de este tipo de opciones»; antes era un carril con trazo y la
elegida con filo dorado). Franja gris suave (`--surface-hueco`) sin borde,
radio `--radius-lg`, y la elegida en una píldora blanca con
`--shadow-card` (SIN `--filo-activo`) que se desliza, con el texto en 700.
Lo usan «Nuevo usuario» (Empleado / Administrador), el editor de imágenes
(Imagen completa / Llenar el marco) y las vistas previas. No le vuelvas a
poner el trazo ni el filo dorado.

**`SelectMenu`** (04/10/2026) es un desplegable CON DISEÑO: el campo se ve
como un `Input` y la lista que abre es el `DropdownMenu` del sitio, no la del
sistema (en Windows, un recuadro gris que el CSS no puede vestir). Nació para
la sucursal de la venta en la caja («ponle diseño a la lista desplegable»).
Va dentro de un `Field` y el valor viaja en un campo oculto con su `name`.
**No valida solo** —un campo oculto no admite `required`—: quien lo usa
comprueba el valor al enviar y le pasa el error al `Field`. ⚠️ **Desde el
15/10/2026 SÍ sustituye a `Select` en los formularios del panel** (encargo:
«las listas desplegables no tienen diseño»; antes esta línea decía lo
contrario). Sin `value` guarda su propio estado desde `defaultValue`, como un
`<select>`, y al cambiar su campo oculto avisa con un `input` que burbujea:
así lo oye `useValidacion`. `DropdownMenu` ganó para esto la prop
`igualarAncho` (la lista mide lo que su campo).

**`SelectorFecha`** (12/11/2026, «ponle diseño al calendario») es a
`<input type="date">` lo que `SelectMenu` a `<select>`: el calendario del
navegador (un recuadro gris con el día en azul) no se puede vestir. El campo
es el de `SelectMenu` con un calendario dorado a la derecha, y lo que abre
es la capa del menú (`DropdownMenu como="dialogo"`, que además se recoloca
cuando su panel cambia de tamaño): el mes en el serif de la marca con sus
flechas, la semana de LUNES a domingo, el elegido en relleno `--gold-500`
con el número en tinta, hoy en peso y con un punto (nunca solo color),
fuera de `min`/`max` apagado, y «Hoy» al pie. Sin tinte al apuntar: el día
sube 1px. Teclado de la cuadrícula de fechas de ARIA (flechas, Inicio/Fin,
RePág/AvPág, Intro), con tabindex itinerante. El valor viaja en un campo
oculto 'YYYY-MM-DD' que avisa con un `input` que burbujea, y no valida
solo. La lógica es pura y probada (`lib/shared/calendario.ts`). Hoy lo usa
«Hasta una fecha» de la cortesía y, desde el 26/11/2026, los «Desde /
Hasta» de las compras del miembro, las ventas del comercio, las
membresías vendidas por empleado, Métricas y la Bitácora (en el iPhone el `type="date"` nativo no baja de su ancho y se
salía de la pantalla; `id` para un `<label htmlFor>` propio); **un campo de
fecha nuevo del panel usa este, no `type="date"`**. Los `date`/`time`
nativos que quedan (novedades, promociones, horarios) van sin aspecto
nativo (`input.module.css`), que es lo que los hace caber.

**`Agitar`** envuelve un icono y lo agita **una vez** cuando su prop `activo`
pasa de `false` a `true` — el acento de «seleccionado» en un filtro. Se le pasa
el mismo booleano que ya pinta el estado; no hay que disparar nada. No se agita
al montar ni al apagarse. Lee su cabecera antes de usarlo: una agitación
significa «error» en casi todas las interfaces, y lo que la convierte aquí en
«seleccionado» es que sea corta, pequeña y **sin repetición**. Y **nunca es el
único portador**: `prefers-reduced-motion` la retira entera, así que el estado
tiene que verse igual con color, texto y `aria-pressed`.

**Las reseñas de comercios** (20/10/2026). El socio puntúa de 1 a 5 estrellas
enteras, con mensaje opcional (≤500 caracteres, sin enlaces ni marcado): una por
socio y comercio, que él edita o borra. Solo reseña quien tiene una venta en
ese comercio y una membresía vigente (crear y editar; borrar no exige
vigencia). Cada reseña admite una respuesta del comercio y una de ORUM (columnas
en la misma fila); la del admin se muestra como «ORUM».

- **Tabla `resenas`** (`supabase/migrations/20261020150000_resenas.sql`;
  comprobación en `supabase/verificacion/resenas_verificacion.sql`). NADIE
  escribe con la sesión del navegador: `anon`/`authenticated` no tienen
  privilegios. Las server actions escriben con `service_role` tomando socio y
  comercio de la SESIÓN, y el trigger `trg_resenas_validar` es la barrera
  real. Los socios leen con `resenas_resumen`, `resenas_de_comercio` y
  `puedo_resenar` (autor «María G.»); comercio y admin, con el cliente de
  administración filtrado (el comercio de la sesión / un id validado tras
  `requireRol('super_admin')`).
- **Dónde viven**: reglas puras en `src/lib/resenas/` (`resenas.ts`, `mapeo.ts`,
  `datos.ts`), estrellas en `components/ui/estrellas*.tsx`, el resto en
  `components/resenas/`. Acciones del socio
  (`miembros/(portal)/comercios/resenas-actions.ts`), del comercio
  (`comercios/(portal)/resenas-actions.ts`) y del panel
  (`admin/comercios/resenas-actions.ts`: pestaña «Reseñas» de la ficha, de a 25,
  solo `super_admin`). Eliminar y responder del admin se anotan en
  `bitacora_actividad` (entidad `resena`, sin el texto de la reseña).
- Vistas previas con datos falsos, solo fuera de producción: `/dev/resenas`,
  `/dev/resenas-comercio`, `/dev/resenas-admin`.
- **El diseño, unificado** (29/10/2026: «se implementó la funcionalidad pero
  no se detalló el diseño»). Los tres portales pintan con las MISMAS piezas
  de `components/resenas/` y UNA hoja (`resenas.module.css`; las dos copias
  de la caja y del panel se borraron): `ResumenResenas` (el título con
  `TituloSeccion` de bloque y el promedio en el serif de la marca con sus
  estrellas), `TarjetaResena` (avatar con iniciales, decorativo; nombre y
  fecha; las estrellas con lo que significan —`etiquetaEstrellas`: Malo ·
  Regular · Bueno · Muy bueno · Excelente—; las respuestas colgando de un
  filo fino, la del comercio con su tienda y la de ORUM con la estrella),
  `ZonaAviso` (el `role="status"` y el error) y `FormularioRespuesta` (el
  comercio y ORUM responden con el mismo; cada portal pasa su acción). Peso
  normal en casi todo; **nada en crema**: la reseña propia y la invitación
  son tarjetas BLANCAS con su sombra, y la cita de la ventana de responder
  es un filo dorado de 1px.
- **Calificar es tocar una estrella**: el socio que puede reseñar ve «¿Cómo
  te fue en X?» con las cinco estrellas A LA VISTA (`EstrellasAccion`,
  botones, no radios: elegir abre una ventana), y la ventana abre con esa
  nota puesta. Su reseña lleva «Editar» y «Borrar» en la cabecera. Quien no
  puede reseñar lee una línea que dice cuándo podrá.
- **El movimiento**: en el selector las estrellas se llenan de la primera a
  la elegida (30 ms entre una y otra), la elegida da un salto corto SOLO al
  tocarla (no al montar), y el significado cambia con un fundido; la lista
  entra escalonada en la primera pintura (`--escalonado`, tope de 8); el
  aviso y la tarjeta propia aparecen con un fundido y un desliz de 6px. Todo
  `transform`/`opacity`, y fuera con movimiento reducido.

**`ComercioLogo` pinta un CÍRCULO** en sus tres variantes (`tarjeta` 72px,
`hero` 144px, `portada` responsiva). `object-fit` se queda en **`contain`**: un
logotipo apaisado deja aire arriba y abajo, y eso es preferible a recortar la
marca. Si alguien propone `cover` «para llenar el círculo», el porqué de que no
está escrito en `comercio-logo.module.css`.

**El carnet del socio en el ordenador: el nombre manda** (02/12/2026,
reportado en la rama de pagos: «Ju / an / Se / ba / stián», una sílaba por
línea). La fila tenía siete columnas con huecos de 40 px y el nombre era la
única que cedía: le quedaban 45 px aun con el carnet a su ancho máximo, con
CUALQUIER nombre. Ahora (`perfil.module.css`) la fila es una rejilla desde
800 px de tarjeta: foto | nombre (mínimo 12rem, se lleva lo que sobra) |
datos | QR, y «Ampliar» y la foto van DEBAJO del QR, no en una columna
propia. Por debajo de 800, apilado, como en el teléfono. El nombre lleva
`overflow-wrap: break-word`, nunca `anywhere`: `anywhere` deja que el
mínimo de la columna sea una letra. Vista previa sin sesión: `/dev/carnet`
(`?nombre=`, `?plan=`, `?foto=1`). Medido: a 1440 px el nombre ocupa
332 px en una línea; a 1024, 293 px en dos.

**`DataList` sustituye a toda tabla.** Es una tabla semántica que CSS convierte en
una LISTA AGRUPADA bajo 768px. Nunca scroll horizontal en móvil. **Desde el
25/11/2026 no es una tarjeta por fila** («el móvil no tiene un buen diseño»:
cada miembro medía ~240 px y una página de 25 eran seis pantallas): el marco
conserva su sombra y las filas van dentro, separadas por un filo fino y sin
sombra propia (~145 px). La fila es una rejilla: el nombre arriba y, si las
acciones son solo el menú «…» o un botón suelto, a su derecha en la misma
línea; si llevan un formulario (Activar/Desactivar), al pie de la fila. Los
demás datos, en renglones de nota apretados (etiqueta a la izquierda, valor a
la derecha). No vuelvas a las tarjetas por fila.

**`<Card principal>`** sube un escalón de sombra (de `--shadow-card` a
`--shadow-raised`). Una por pantalla, y solo la que de verdad es el elemento
principal. No lo pongas «porque queda bien»: si dos tarjetas lo llevan, ninguna
lo lleva. Ya no es un trazo de 2px — ese lenguaje se retiró con la v3.

**`<Card sunk>`** se hunde con `--shadow-hundida` (una sombra `inset`) más un
hairline. No se tiñe: `--surface-sunk` es el mismo papel que todo lo demás.

**`escalonado` en `Stack` y `Grid`** da la entrada escalonada sin plumbing:
`--escalonado` de paso y tope de 8, resuelto con `nth-child`, así que funciona
con cualquier hijo sin clonar elementos.

**`Cifra`** para todo número de negocio (etiqueta + valor tabular + nota). No la
reimplementes en la página: el panel de inicio ya lo hizo y hubo que extraerla.
`size="display"` la pone en el peldaño ceremonial a 36–52px (peso 700).

**`<Section tono>`** es la herramienta tonal: `crema`, `honda` o `negro`. ⚠️ `crema` y
`honda` son nombres heredados de la v4 y ya no describen su color:
`crema` = gris claro, `honda` = gris hondo, `negro` = **negro** (antes `cacao`).
Es lo que da estructura a una pantalla ancha sin dibujar una línea. La franja `negro` remapea
sus tokens de texto hacia dentro y es el único sitio del sistema donde el oro
brillante (`--gold-400`, `--gold-300`) es legal.

**`PageHeader` reparte título y acciones** (12/11/2026, reportado por el
cliente: en la ficha de un miembro, con sus seis botones, el nombre quedaba
aplastado a una letra por renglón y «Renovar» se salía de la pantalla). El
título nunca baja de 20rem (`--titulo-min`); si las acciones no caben a su
lado, BAJAN a la fila de abajo (alineadas a la izquierda) y parten en
varias filas. Una pantalla con muchas acciones no necesita nada especial.
Vista previa: `/dev/panel-movil?f=cabecera-miembro`.

**`<PageHeader display>`** pone el `h1` en el peldaño `hero` a 44–72px (peso
800). Ya no es una cuestión de familia: es una cuestión de que 72px de titular en
una pantalla de caja es espacio robado a la tabla.

**`MenuItem submit`** cuando la acción del menú es una server action: renderiza un
`<button type="submit">` dentro del `<form>` que envuelve al menú, así funciona sin
JavaScript. `MenuItem href` renderiza un `<Link>` — nunca un `<a>` dentro de un `<button>`.

**`PantallaAcceso`** (`src/components/ui/pantalla-acceso.tsx`) es la envoltura de
TODA pantalla de acceso: socios, comercios, administración, recuperar contraseña y
activar cuenta. Tiene el estilo del Portal Público (encargo del propietario,
03/10/2026: primero la puerta del socio, y el mismo día «el mismo estilo a todos
los logins, pero que cada uno tenga un mensaje diferente»): la foto de marca del
héroe con el logotipo en plata a un lado y el formulario sobre blanco al otro,
siempre en claro (`data-theme="light"`), con `TituloSeccion` y el botón en píldora
en el oro de marca (`--gold-500` como RELLENO, con texto en tinta). Son puertas al
mismo club y cambian siempre a la vez; lo que las distingue es la prop **`puerta`**
(`socio` · `comercio` · `admin` · `activar` · `recuperar`), que elige el mensaje
sobre la foto (`MENSAJES`, en el propio componente), más el titular, el apoyo y
los campos. La pantalla mide lo que la ventana y no desplaza: se adapta por alto
y ancho con `@media` (no hay contenedor `contenido` fuera de los portales).

La antigua **`PantallaAuth`** (tarjeta oscura con halo) se retiró ese día. De su
módulo queda `estilosAuth` (`pantalla-auth.tsx`), de donde los formularios siguen
tomando sus clases — la sacudida al fallar usa `:has(.alerta)` y ambas clases
deben salir del mismo módulo CSS.

**El Panel de Administración** (`AppShell`, `src/components/shell/`,
tercer rediseño, 15/10/2026). El propietario rechazó la barra de opciones
negra y la paleta de comandos («los atajos, el diseño y en general todo no
me gusta; quiero algo muy profesional, agradable a la vista y sencillo»).
La propuesta aprobada es el artifact «ORUM — Rediseño Panel de
Administración». No vuelvas a la barra de opciones horizontal ni a la
paleta:

- **La barra lateral, negra, a la izquierda** (≥768 px): logotipo en
  plata, las secciones en grupos (sin título, «Análisis», «El club») y la
  cuenta al pie (círculo PLATEADO con las iniciales y su menú). La sección
  activa la dice un **filo PLATEADO muy sutil** con un brillo apenas
  visible, el texto blanco y el icono en plata — nunca oro, nunca relleno
  (pedido así: «un borde muy sutil y que sea plateado»; el oro y el punto se
  probaron y no gustaron). Al pasar, el texto se aclara y el icono se
  desliza. **El plateado es el acento del cromo negro** («juega mucho más
  con el plateado»); el oro queda para la acción principal.
- ⚠️ **EL PANEL VIVE EN `/OrumAdminLogin`, NO EN `/admin`** (11/11/2026,
  encargo del propietario: «cuando se inicie no sirva tampoco /admin sino
  /OrumAdminLogin»). La carpeta es `src/app/OrumAdminLogin` (antes
  `src/app/admin`) y los imports `@/app/OrumAdminLogin/...`; `/admin` da 404.
  **Donde este documento diga `admin/...` o `/admin`, léase
  `OrumAdminLogin/...`**: se renombró la carpeta y sus 392 referencias, no
  cada mención histórica de aquí. Las direcciones distinguen mayúsculas:
  `rutaPanelCanonica` (`lib/auth/ruta-panel.ts`) lleva `/orumadminlogin/...`
  a la forma correcta con un 308. Sin sesión, `/OrumAdminLogin` da 404
  igual que antes `/admin`; y `robots.txt` no la lista.
- **La puerta del panel NO es `/login`** (11/11/2026: «la gente puede ver
  cluborum.com/login; que la ruta del administrador sea más segura y
  difícil de encontrar»). Vive en una dirección LARGA Y ALEATORIA
  (`lib/auth/ruta-panel.ts`, `RUTA_PANEL_POR_DEFECTO`; se cambia sin tocar
  código con la variable `ORUM_RUTA_PANEL` en Vercel) que el `proxy`
  reescribe por dentro a la página real (`app/login`); `/login` escrita a
  mano da 404. Para que nada la delate: `requireRol` da 404 (`notFound()`)
  sin sesión o sin permiso —antes redirigía a `/login`, y escribir `/admin`
  enseñaba la puerta—, las acciones del panel sin permiso mandan a `/`,
  `robots.txt` no la lista, `activar-cuenta` no enlaza la del equipo y el
  módulo NUNCA se importa desde un componente de cliente (comprobado: la
  dirección no aparece en `.next/static`).
- **La APP INSTALADA del panel siempre abre** (25/11/2026, reporte del
  propietario: «se usa, se cierra y al volver a abrirla da error; instalada
  debería funcionar siempre»). Abría en `/OrumAdminLogin` y, sin sesión, eso
  es 404; dentro de la app no hay barra de direcciones para ir a la puerta.
  Ahora el dispositivo que ya pasó por la puerta (o entró, o tenía la sesión
  abierta: `RecordarDispositivo` en el layout) guarda una marca
  (`lib/auth/marca-equipo.ts`: cookie `orum_equipo`, `httpOnly`, 400 días,
  HMAC de la dirección de la puerta — si la puerta cambia, todas caducan). Con
  la marca y sin sesión, el `proxy` REESCRIBE `/OrumAdminLogin/...` por dentro
  a la página de entrada: el formulario sale en la misma dirección, dentro
  del ámbito de la app, sin enseñar la puerta. Sin la marca, 404 como antes.
  **Cerrar sesión vuelve a `/OrumAdminLogin`** (antes, a la puerta, que
  queda fuera del ámbito de la app). Si Auth ya no reconoce una sesión que
  el `proxy` dio por buena (se cerró en otro equipo), `requireRol` manda a
  la puerta en un dispositivo marcado. ⚠️ En un equipo COMPARTIDO, tras
  cerrar sesión cualquiera que abra `/OrumAdminLogin` ahí verá la entrada
  (no el panel). **Sin probar en un teléfono real ni con sesión real**: se
  comprobó en local que sin marca da 404, que la puerta pone la marca, que
  con ella `/OrumAdminLogin/miembros` enseña la entrada y que el formulario
  responde desde esa dirección.
  ⚠️ **Y la app TRAE SU LLAVE** (26/11/2026: «la cerré, intenté volver a
  entrar y me volvió a aparecer el mensaje»). La marca sola no bastaba: una
  app instalada antes, o la de un iPhone —que guarda sus cookies aparte de
  Safari—, nunca la tenía y no podía conseguirla. Ahora la app abre en
  `/OrumAdminLogin?app=<llave>` (`lib/auth/app-panel.ts`, otro HMAC de la
  puerta): el `proxy` deja la marca y redirige sin el parámetro (303; una
  llave mala recibe la misma redirección, sin marca). El manifiesto del
  panel ya no es `/manifest-admin.webmanifest` (retirado): vive en
  `/app-panel/<llave>.webmanifest`, y lo enlazan SOLO el panel con sesión
  del equipo (el `generateMetadata` del layout lo comprueba: los metadatos
  se resuelven aunque `requireRol` dé 404, y sin eso el 404 lo enlazaba) y
  la página de entrada. **Las apps instaladas antes del 26/11 se
  desinstalan y se instalan otra vez desde el panel**: su arranque es un
  404 y no pueden leer el manifiesto nuevo. Comprobado en local con la
  compilación de producción (sin llave, 404 y sin manifiesto; con ella,
  marca y entrada); sin probar en un teléfono real.
  **No la escribas en un enlace, un correo, un documento ni este archivo.**
  Esconde la puerta; lo que la cierra sigue siendo la cuenta del equipo,
  Turnstile y el límite de intentos (`limitador`).
- ⚠️ **EL EMPLEADO SOLO REGISTRA, RENUEVA POR NÚMERO Y VE SUS VENTAS**
  (04/12/2026, encargo del administrador: «únicamente pueden registrar
  clientes, ver cuántas y cuáles membresías han vendido y venderlas;
  renovar únicamente poniendo el número, para evitar que conozcan
  información de los miembros; esa es exclusiva del administrador»).
  **Los datos de un miembro son SOLO del `super_admin`**: la lista de
  Miembros, la ficha, editar, la foto, renovar desde la ficha, el reenvío
  de activación y los miembros del buscador piden `super_admin` (página
  Y acción; sin permiso, 404 como el resto del panel). Lo del empleado:
  - **Su portada es otra** (`InicioEmpleado`): sus tres puertas
    (Registrar miembro · Renovar membresía · Mis ventas) y lo que vendió
    hoy y en el mes. Ni cifras del club ni «Vencen esta semana» (eran
    nombres); `page.tsx` ni siquiera las consulta para él. Sus puertas
    (`.puertas`, 04/12/2026: «no me gusta esa negrita; algo más orientado al
    diseño de ORUM») son tarjetas blancas con el nombre en el serif de la
    marca y en peso normal, el icono en un aro fino dorado —un solo oro, sin
    colores por puerta—, una nota gris y una flecha que avanza al apuntar;
    tres en fila en el ordenador y en lista en el teléfono. No vuelvas a los
    iconos de colores ni a la negrita.
  - **Renovar por número** (`/OrumAdminLogin/renovar` + su gemela de
    `@modal`, `RenovarPorNumero`): escribe el número del carnet (los ceros
    de delante los pone `normalizarNumeroMembresia`), ve SOLO el nombre de
    pila y la inicial («Juan V.», `nombreDiscreto`), si está vigente y desde
    cuándo cuenta la renovación, elige plan y precio, y un acuse. El paso 2
    NO lleva el id del miembro: `renovarPorNumero` vuelve a resolver el
    número en el servidor. Cada búsqueda gasta cupo
    (`renovarPorNumeroPorCuenta`, 60 por hora): probar números en serie es
    justo lo que se quiere evitar. Sin cortesías (esas, el administrador
    desde la ficha). Lógica pura y probada en
    `lib/miembros/renovar-por-numero.ts`. El administrador también puede
    usarla.
  - **Mis ventas** (`/OrumAdminLogin/mis-ventas`, solo `empleado`): la
    misma vista que el administrador ve de cada empleado en Usuarios
    (`VentasMembresias`, que se movió a `OrumAdminLogin/_components/`),
    con `conSocio={false}`: la tabla dice el NÚMERO de la membresía, sin el
    nombre ni el enlace a la ficha. El empleado sale de la sesión, nunca de
    la URL.
  - **Navegación**: barra lateral Inicio · Renovar · Mis ventas; en el
    teléfono Inicio · Vender · Renovar · Mis ventas · Más; el buscador solo
    ofrece acciones (`conMiembros` exige `super_admin`).
  - **No le vuelvas a abrir a un empleado nada que enseñe un miembro.**
    Una pantalla o acción nueva sobre miembros pide `requireRol('super_admin')`.
  - Vista previa: `/dev/shell` (rol Empleado) y
    `/dev/panel-movil?f=renovar-numero`, `?f=renovar-numero-confirmar`,
    `?f=renovar-numero-vencida`, `?f=renovar-numero-acuse`, `?f=mis-ventas`.
- **«Volver» arriba de CADA pantalla del panel** salvo la portada
  (07/11/2026: «la funcionalidad para ir atrás, en todos los apartados»;
  `VolverPanel`, que monta `AppShell` encima del contenido). No es el atrás
  del navegador —las pestañas y los filtros viven en la URL y lo
  recorrería paso a paso—: lleva al LUGAR de donde se vino TAL COMO SE DEJÓ
  (filtros, pestaña, página) y dice adónde («Volver a Comercios», «Volver
  al comercio»). La pila de lugares es pura y probada
  (`lib/shared/volver-panel.ts`: `anotarVisita` corta al volver a un lugar
  ya visitado, así cerrar una ventana encima no la deja como «anterior»;
  `rutaPadre` sube al lugar que contiene un formulario, y lo de la ficha del
  comercio vuelve a SU pestaña) y vive en `sessionStorage`. **Solo se anotan
  LUGARES** (11/11/2026, visto en producción: el detalle de ventas de
  Métricas, que abre encima, quedaba como «anterior» y «Volver» lo reabría a
  pantalla completa): una ventana encima no entra en la pila, y desde un
  formulario a pantalla completa «Volver» va al último lugar. Sin pila (enlace
  directo), sube al lugar de arriba; el servidor pinta ese enlace. **Una
  sección o ficha nueva del panel se añade a `LUGARES` y a `NOMBRES`.**
- **La barra de arriba, blanca y pegada**: «Panel / sección», el
  **buscador** y «Registrar miembro» en oro. En el teléfono, el logotipo en
  oro a la izquierda y la barra inferior con la hoja «Más». ⚠️ **La barra
  inferior es BLANCA desde el 26/11/2026** («no me gusta que sea de color
  negro o tan sobrio»): translúcida, con su sombra hacia arriba, y la
  pestaña activa con el icono en una PÍLDORA en el oro claro `--gold-300`
  (icono en tinta; «el amarillo más claro», mismo día) y el nombre en
  tinta y 700. **Sin «Buscar»** («ya está arriba, no es
  necesario ponerlo dos veces»): Inicio · Miembros · Comercios · Más
  (empleado: Inicio · Miembros · Vender · Más). La barra LATERAL del
  ordenador sigue negra. «Registrar miembro» va también en `--gold-300`,
  como todos los botones dorados del panel. En el teléfono es un círculo
  con su icono, y su regla va con DOS clases (`.barra .registrar`): con una,
  en producción ganaba el relleno de `.pildora` y el icono quedaba a 0 px
  («un círculo amarillo sin nada»).
- **El buscador (`BuscadorPanel`) sustituye a la paleta**: un campo normal
  que, al escribir, despliega debajo los miembros (con su estado y
  «Renovar» al lado si está vencido o por vencer) y las acciones que casan
  (`acciones-panel.ts`). **No se enseña ningún atajo** («no quiero que
  aparezcan comandos»): Ctrl/⌘+K y «/» siguen llevando al campo, en
  silencio. `enfocarBuscador()` (un evento) lo pide desde fuera (la pestaña
  «Buscar» del teléfono que lo usaba se retiró el 26/11/2026). **Nada sale marcado al abrir la lista** (29/10/2026:
  «no me gusta que se vea como señalada esa opción»): solo las FLECHAS
  marcan, con un filo dorado fino; el ratón no marca, la fila se desliza
  3px; Enter sin nada marcado abre la primera.
- **Los botones secundarios del panel no tienen borde**: píldora blanca con
  sombra que sube al pasar y se hunde al pulsar. Los ganchos
  `--boton-secundario-*` de `button.module.css` los pone el shell; fuera
  del panel no cambia nada. Los **campos donde se escribe sí conservan su
  filo** (accesibilidad).
- **La portada** (`admin/_components/inicio-panel.tsx`; `page.tsx` solo
  consulta): saludo con el nombre del empleado, cuatro cifras centradas,
  «Vencen esta semana» con «Renovar» y el vencimiento **con color según la
  urgencia** (rojo hoy, naranja mañana, ámbar ≤3 días, azul el resto;
  siempre con texto), los botones de «Crear» sueltos (sin panel ni título)
  cada uno con su icono y color, y la actividad reciente de la bitácora.
  En el ordenador (contenedor ≥900 px) la actividad va JUSTO DEBAJO de
  «Vencen esta semana» y los botones de crear a la derecha, ocupando las dos
  filas (24/11/2026: «para aprovechar mejor el espacio»; antes la actividad
  iba bajo los botones y dejaba un hueco bajo «Vencen»). En el teléfono, una
  columna: vencen, crear y actividad. Vista previa: `/dev/shell` («Nadie
  vence» simula la semana sin vencimientos).
  **La actividad dice QUIÉN del equipo lo hizo** (04/12/2026): el nombre
  de su ficha de empleado y, si no la tiene —la cuenta del administrador no
  la tiene—, el correo de su cuenta (`quienDelEquipo`,
  `lib/bitacora/bitacora.ts`); «Alguien del equipo» solo si no hay ninguno.
  **Y debajo de todo, «Ventas de hoy»** (mismo día: «cada venta que se
  hace: la persona, el comercio, la hora, el valor y el número de
  membresía; solo las del día, de a 10 y paginado»): las compras de los
  socios en los comercios desde las 0:00 de Colombia, la más reciente
  primero, una por línea —hora · socio con su Nº · comercio con su sede ·
  lo pagado con lo ahorrado—, y arriba cuántas y cuánto suman. La página
  va en `?pv=` con el ancla `#ventas-hoy` y se pide a la base con
  `.range` (10 filas); el total sale de leer solo los montos del día. Cada
  fila lleva a la ficha del socio. En el teléfono, tres líneas (el número
  entero, nunca cortado). Lógica pura y probada en
  `lib/metricas/ventas-hoy.ts`. Solo `super_admin`. Vista previa:
  `/dev/shell` (`?pv=2`, `?ventas=0`).
- **Las listas del panel** llevan `Pestanas` (`components/ui/pestanas.tsx`:
  franja gris suave, la elegida en píldora blanca con sombra, punto de color
  y recuento; son enlaces; la píldora SE DESLIZA a la pulsada en el acto
  —FLIP con `element.animate`, solo `transform`, `--dur-page`/`--ease-out`—
  sin esperar a la página; y desde el 03/11/2026 el CONTENIDO de debajo
  también se desplaza, como la rejilla del directorio de los socios: va en
  `ContenidoPestana` con la pestaña elegida como `clave` y la MISMA
  `etiqueta` que sus pestañas, y la lista nueva entra deslizándose 32 px
  desde el lado hacia el que se movió la píldora, con un fundido
  (`--dur-page`, 420 ms; con 16 px y 220 ms «no se veía bien», así que no
  lo vuelvas a acortar); nada se anima en la primera carga, y con movimiento
  reducido solo se funde. Lo llevan Miembros, Comercios, Usuarios,
  Bitácora, Novedades, Reseñas y la ficha del comercio; una lista nueva con
  `Pestanas` envuelve su contenido igual), herramientas (buscador GET, filtros como
  `DropdownMenu` con `MenuItem href`, orden) y `Paginacion` (25 por página,
  `lib/shared/paginacion.ts`). Todo en la URL. La primera es Miembros
  (`ListaMiembros`; pestañas Todos / Vigentes / Vencidas —la membresía
  tiene DOS estados; «Vencen pronto» se quitó porque se leía como un
  tercero, y «Sin membresía» solo sale si hay alguno—; la lógica pura en `lib/miembros/listado.ts`, la carga en
  `cargar-listado.ts`, que pide las tablas por páginas de 1000 porque
  PostgREST corta ahí). Las tablas (`DataList`) toman en el panel la
  cabecera en banda gris y títulos en minúscula por los ganchos
  `--tabla-*` que pone el shell.
  Comercios sigue el mismo patrón (`lib/comercios/listado-admin.ts`, puro y
  probado): pestañas Todos / Activos / **Sin promociones** / Inactivos,
  buscador sin tildes, categoría, y en cada fila el logotipo y cuántas
  sucursales y promociones ACTIVAS tiene, cuántas FOTOS (portada + galería,
  sin el logotipo; `contarImagenes`) y dónde se ve («Se ve en»: Ambos ·
  Solo inicial · Solo miembros · Oculto). Desde el 07/11/2026 hay pestaña
  **Ocultos** (activos que no se ven en NINGÚN portal). Las hojas de las listas son una
  sola, `src/styles/lista-panel.module.css` (antes vivía dentro de
  miembros y Comercios se quedó sin estilo al rehacerla). Usuarios lleva
  pestañas Todos / Administradores / Empleados / Sin acceso (`?ver=`), y la
  Bitácora filtra la acción con pestañas (Todas / Altas / Ediciones /
  Renovaciones) en vez del desplegable del sistema.
- **La ficha del comercio es UNA página con pestañas** (`?pestana=`
  datos · sucursales · promociones · imagenes, con recuento): cabecera con
  su logotipo y su estado, y cada parte debajo. «Datos» se edita AHÍ MISMO
  (`EditarComercioForm enPagina`), con un pie pegado que dice «Tienes
  cambios sin guardar» (lo calcula `useValidacion`: `sinGuardar`) y
  «Descartar»; a la derecha, las dos decisiones de estado (visible para los
  socios / acceso a su herramienta), cada una en su tarjeta. Las acciones de
  sucursales y promociones vuelven a SU pestaña, y todas las del comercio
  sueltan la caché `publico`. Nuevo/editar sucursal o promoción siguen
  abriéndose encima. WhatsApp e Instagram del boceto NO están: la tabla
  `comercios` no tiene esas columnas.
- **La ficha del comercio tiene pestaña «Ventas»** (11/11/2026: «esos
  datos para los comercios: cuánto han vendido, cuánto dinero ha entrado,
  cuánto ha sido de descuento»), la otra cara de las compras del miembro:
  el MISMO periodo (`lib/shared/periodo.ts`, que comparten las dos), cuatro
  cifras —Ventas (a N socios) · Dinero que entró (`valor_final`, con la
  venta promedio) · Descuento entregado (`valor_descuento`, con su %) ·
  Valor sin descuento (`valor_compra`)—, «Por sede», «Por beneficio» y
  todas las ventas de a 10 (`?pv=`), con el socio enlazado a su ficha.
  Lógica pura y probada en `lib/comercios/ventas-comercio.ts`; lectura por
  lotes en `ventas-comercio-datos.ts` (todas sus sedes, también las dadas de
  baja). Las dos vistas comparten la hoja `src/styles/periodo-panel.module.css`.
  Sin `.panel` alrededor: sus cifras ya son tarjetas.
- **El PUNTAJE de las reseñas, solo en el panel** (11/11/2026: «una media
  y una clasificación en estrellas, para darle perspectiva al
  administrador»). `PuntajeResenas` (`components/resenas/`): el promedio en
  el serif de la marca, sus estrellas, lo que significa —las palabras del
  selector del socio: Malo · Regular · Bueno · Muy bueno · Excelente,
  `clasificacionPromedio`— y cuántas hay de cada estrella, de 5 a 1, con
  barras en `--gold-600` (una ESCALA, no un ancho). Sale en la pestaña
  «Reseñas» de la ficha del comercio, arriba de `/admin/resenas` (todo el
  club), en la cabecera de la ficha («★ 4,3 · Muy bueno · 12 reseñas»,
  enlaza a la pestaña) y como columna «Calificación» en la lista de
  comercios. Lógica pura y probada en `lib/resenas/puntaje.ts`; las
  estrellas se leen con `leerEstrellas` (`datos-panel.ts`, por lotes, `null`
  sin tabla). Los portales de socios y comercios NO lo llevan: siguen con
  `ResumenResenas`.
- **Los formularios del panel VALIDAN campo a campo** (15/10/2026: «sus
  formularios no tienen excepciones»). Las reglas son puras y probadas
  (`lib/validacion/reglas.ts`: obligatorio, largo, nombre de persona, cédula,
  teléfono y correo —los mismos de «Quiero ser aliado»—, entero, precio,
  porcentaje, fecha, «no antes de», contraseña…), y cada formulario declara
  las suyas en un `REGLAS` arriba. `useValidacion(REGLAS)`
  (`components/ui/validacion.tsx`) se extiende sobre el `<form>`: al enviar
  revisa todo, NO envía si algo falla, marca cada `Field` con su `error` y
  lleva el foco al primero; al salir de un campo escrito lo revisa ya; al
  corregir, el aviso se va (y se revisan otra vez todos los avisados, porque
  hay reglas que dependen de otro campo). `ResumenErrores` pone arriba
  «Revisa N campos» con un botón a cada uno. El servidor sigue validando: es
  quien decide. Los importes se escriben como la gente los escribe
  («$ 120.000») y el servidor los lee con `leerPesos`, nunca `Number()`.
  Un formulario nuevo del panel lleva sus `REGLAS`; nada de `type="number"`
  para dinero (en Chrome rechaza los puntos de miles en silencio).
- `/dev/shell` la enseña con datos falsos (rol, sección simulada, portada y
  la lista de miembros).
- **Las reseñas tienen su apartado** (`/admin/resenas`, 29/10/2026: «un
  apartado completo de reseñas, donde aparezcan todas y de qué comercio
  fue»), en la barra junto a Comercios; solo `super_admin`. Pestañas Todas ·
  Por revisar · Calificación baja (`?ver=`), 25 por página, y cada reseña
  con su comercio (enlace a la pestaña «Reseñas» de su ficha) y la misma
  moderación que en la ficha (`ResenasAdmin conComercio`). **POR REVISAR**
  = menos de 4 estrellas (`UMBRAL_REVISION`) y sin revisar
  (`lib/resenas/moderacion.ts`, puro y probado). «Marcar como revisada» —o
  responder como ORUM— la da por revisada. Columnas `revisada_at` /
  `revisada_por` (`supabase/migrations/20261029120000_resenas_revisadas.sql`,
  SE APLICA A MANO): un trigger las vacía si el socio cambia estrellas o
  mensaje, así que vuelve a pedir revisión. ⚠️ Sin la migración el código
  aguanta (`datos-panel.ts`): «por revisar» es «baja y sin respuesta de
  ORUM» y el botón de marcar no sale.
- **La portada avisa de las reseñas bajas**: arriba de todo, una tarjeta
  con «N reseñas por revisar», las tres más recientes (estrellas, comercio,
  el mensaje en una línea) y «Revisar» (a `?ver=por_revisar`). Solo sale
  si hay alguna; el icono se balancea una vez al entrar.
- **Métricas pagina sus tablas de a 10** y lee el periodo entero por
  lotes (11/11/2026): ver «Ninguna consulta pasa de 1000 filas» en
  Arquitectura.
- **Métricas tiene gráficas** (29/10/2026: «gráficas simples para ver
  gráficamente todos los datos»), sin librería y pintadas en el servidor
  (`components/ui/graficas.tsx`): las ventas por día —por semana si el
  periodo pasa de 45 días— en columnas con el detalle en un globo al
  apuntar O enfocar, y dos rankings en barras (quién vendió más
  membresías, qué comercios vendieron más; 7 + «Otros»). UN tono
  (`--gold-600`), el texto en tinta, nada crece desde cero. La lógica es
  pura y probada (`lib/metricas/graficas.ts`: `serieVentas` en día de
  Colombia, `primerosYOtros`). Las tablas se quedan debajo: son la vista
  exacta. Vista previa: `/dev/graficas`.
- **El panel también se instala desde el celular** con el botón redondo de
  descarga, como el portal de miembros (`AvisoInstalar sobre="barra"` en
  `AppShell`: va encima de la barra inferior, no hay WhatsApp).
- **En el teléfono** (29/10/2026: «se ven opciones corridas en el celular,
  por ejemplo las búsquedas»): el buscador de arriba dice solo «Buscar» (la
  frase entera se cortaba) y su LISTA se coloca contra la barra entera, de
  lado a lado (bajo 768 px `.buscador` es `position: static`; antes se
  anclaba al borde derecho del campo y se salía por la izquierda), con los
  nombres en dos líneas y un solo aviso cuando nada coincide; las `Pestanas` van en una rejilla de dos
  columnas iguales bajo 520 px —y con CINCO o más (los periodos), en UNA
  fila que se desliza de lado, con la elegida puesta a la vista (25/11/2026:
  en rejilla eran tres filas)—; y los filtros de las listas (plan, orden,
  categoría) esconden su prefijo a la vista para caber en una fila
  (`.prefijoFiltro` de `lista-panel.module.css`; el lector lo sigue
  diciendo).
- **Repaso del teléfono, 25/11/2026** («el web está correcto pero el móvil
  no tiene un buen diseño; rendimiento, facilidad de uso y diseño»): las
  listas son una lista agrupada (ver `DataList`); la portada pone sus cuatro
  cifras en 2 × 2, cada vencimiento en UNA fila (vencimiento bajo el nombre,
  «Renovar» a la derecha) y crear en una fila de tres; las acciones de
  `PageHeader` dejan la principal (la ÚLTIMA) arriba y a lo ancho y reparten
  las demás en filas de dos (la ficha del miembro eran seis botones
  apilados); y las rejillas de cuatro cifras compactas (compras del
  miembro, ventas del comercio, Métricas) van de dos en dos, con el monto un
  paso menor (`Grid min="140px"`, `cifra.module.css`). Nada cambia en el
  ordenador. Y una rejilla `auto-fit`/`auto-fill` con mínimo fijo se escribe
  `minmax(min(200px, 100%), 1fr)` (26/11/2026: la de las novedades pedía 300
  px y en 320 no cabía).

**La Herramienta de Comercios** (`src/app/comercios/(portal)/`, rediseño del
04/10/2026) es la tercera cara de la fachada. El layout pone la cabecera del
Portal de Miembros (importada, no copiada), **el banner** —la foto de marca
con el logotipo y el nombre del comercio, que es el `h1`: dice quién opera la
caja— y el pie del sitio. El banner vive en el layout y no en la página
porque el portal tiene UN destino: así el esqueleto de carga y la frontera de
error se pintan debajo de él y nada salta. La página monta sus tarjetas
SOBRE el canto del banner (`--monta`): a la izquierda la tarjeta de buscar
(escanear o teclear el número) y a la derecha las promociones vigentes y la
ayuda por WhatsApp; en el teléfono, una sola columna. Sus superficies son
`.tarjeta` de `verificar.module.css` (radio `--radius-lg`, como los paneles
de la fachada), no `Card`. `obtenerMiComercio` (`lib/comercios/comercio-sesion.ts`)
es el comercio de la sesión, con `cache`: lo piden el layout y la página.
⚠️ **La herramienta y el lateral van en su propia caja (`.columnas`), y las
reseñas DEBAJO, fuera de ella** (29/10/2026: «el apartado de reseñas se
sobreponía a los otros componentes»). El lateral es `sticky`, y un `sticky`
se pega dentro de su bloque contenedor —el grid ENTERO, no su celda—:
cuando las reseñas eran la segunda fila del mismo grid, al desplazar el
lateral seguía bajando y se montaba ~240 px sobre ellas. Un bloque nuevo
de la página va en `.cuerpo`, nunca dentro de `.columnas`. La regla vale
para todo `sticky`: su contenedor tiene que acabar donde debe acabar su
recorrido. Se comprueba en `/dev/resenas-comercio?caso=pagina` a ≥900 px.

**El resultado de buscar llega en una VENTANA encima, no debajo** (encargo del
04/10/2026: «quiero que sea una ventana encima; no quiero que vaya debajo»).
`VentanaVeredicto` es un `Modal desnudo` —la ventana ES la tarjeta, como el
carnet—: su cabeza es la franja del veredicto (color sólido, punto lleno /
hueco, pegada arriba al desplazar), debajo el socio —con **su foto del
carnet** para cotejar la cara (05/10/2026; sin foto, las iniciales): la
función `buscar_miembro_comercio` no la trae, así que `buscarMiembro` la pide
aparte con la `service_role`, solo esa columna y solo del miembro ya
resuelto—, y si la membresía vale,
el formulario de venta; al registrar, la ventana entera pasa a ser el acuse.
Tres cosas que no son obvias:

- **El estado de la búsqueda vive en `VerificacionTool`, no en la tarjeta de
  buscar.** La tarjeta se remonta al cerrar la ventana (para volver al
  reposo) y la ventana tiene que seguir pintando al socio mientras se anima
  su salida. Cerrar no borra el resultado: lo marca como descartado por su
  `consultaId`, que el servidor renueva en cada búsqueda.
- **No se cierra al pulsar fuera** (`Modal cerrarAlPulsarFuera={false}`): hay
  un importe a medio teclear. La cierran su X, Escape y «Verificar otro socio».
- **El foco inicial va a la X por el atributo `autofocus`**, puesto con un
  `ref`. La ventana desplaza por dentro, Chrome hace enfocables los
  contenedores con desplazamiento, y `showModal()` le daba el foco a la
  tarjeta entera. La prop `autoFocus` de React no sirve aquí: enfoca al
  montar, con el diálogo todavía cerrado.

**El acuse de la venta es un RECIBO** (`acuse-venta.tsx`, 04/10/2026). Es la
tercera versión, y las dos primeras están descartadas por el propietario: el
acuse negro y oro con estallido de estrellas («no me gusta que sea de color
negro») y el mismo sobre blanco («no me gusta el diseño ni la animación;
busca referencias de 2026; debe ser elegante»). **No vuelvas a ninguna de las
dos**: ni fondo negro, ni disco de oro macizo, ni estallido, ni olas de color.
Lo que hay, y viene de las referencias de pantallas de pago (contención antes
que adorno; marca ligera, monto grande, a quién y cuándo):

- Una tarjeta **blanca, entera**. Arriba, el logotipo de ORUM en oro (pequeño,
  como membrete), la marca y el monto. Abajo, los renglones —socio, membresía,
  compra y descuento si lo hubo, hora— bajo una línea de corte discontinua.
  **El talón NO va en crema**: se probó y el propietario no quiso ese color.
- **Cabe en la ventana, sin desplazar** («que no me tenga que desplazar para
  abajo, que se vea todo»). Las medidas verticales son `clamp()` contra el
  alto de la ventana (`dvh`): a 1366 × 635 con descuento mide 557 px. Si
  añades un renglón o subes un relleno, vuelve a medirlo a esa altura.
- **La marca es de LÍNEA**: un anillo fino que se cierra y la ✓ que se dibuja
  dentro. Un solo oro (`--brand` / `--brand-edge`), nada relleno salvo el botón.
- **Las estrellas de ORUM** (`EstrellaOrum`, la imagen del cliente) van como
  una constelación a los lados de la marca: salen del centro cuando el anillo
  se cierra y se quedan titilando, cada una a su ritmo. Pedidas expresamente
  («añade las estrellas de ORUM y anímalas para que tenga más dinamismo»). No
  son el estallido descartado: son pocas, a los lados, y no tapan nada.
- **El monto RUEDA** dígito a dígito, como un odómetro, en el serif de display
  y en tinta. No cuenta de cero al total.
- Dura algo más de un segundo. Es **solo `transform` y `opacity`** (el anillo
  son dos medias lunas que giran; la ✓, dos traslaciones opuestas), **no hace
  esperar** («Verificar otro socio» está enfocado y pulsable desde el primer
  fotograma) y con **movimiento reducido** cada pieza queda en su estado
  final. En su CSS el estado BASE es el final y los `@keyframes` solo dicen de
  dónde viene cada pieza; las duraciones salen de los tokens.

El monto, la compra y el descuento del recibo los dice el servidor
(`RegistrarVentaState`), no lo que había tecleado el cajero.

El formulario de venta: la promoción y la sucursal son dos `SelectMenu` que
arrancan vacíos a propósito —preelegir una sucursal atribuiría la venta a una
sede que nadie eligió— y se comprueban al enviar. **No existe «Sin
promoción»** (propietario, 05/10/2026; antes eran radios de un toque con esa
opción marcada): con promociones vigentes hay que elegir una, y solo un
comercio sin ninguna registra la venta sin promoción. El importe tampoco
lleva `required`: los tres campos se comprueban en `alEnviar` y se marcan a
la vez con el mismo aviso del sitio (el globo del navegador cortaba el envío
antes de marcar los otros dos). El total
con el botón de cobrar van en un pie pegado abajo, siempre a la vista. El
monto del acuse lo dice el servidor (`valorFinal`), no lo tecleado.

**El comercio cambia su logotipo y sus fotos** («Mi negocio», 04/10/2026,
`_components/mi-negocio.tsx`). Un botón en la cabecera abre una ventana
encima —no una página— con el logotipo y las fotos del negocio, y cada
imagen se AJUSTA antes de subirla, como la foto del socio:

- **Ocho fotos como máximo, contando la portada** (`portada_url` + filas de
  `comercio_imagenes`). La primera es la portada. El tope vive en
  `lib/comercios/fotos-negocio.ts` y lo comprueban la interfaz y el servidor.
- **El editor es `EditorEncuadre`** (`components/imagenes/`): arrastrar,
  acercar (barra, rueda, pellizco), girar y restablecer, para cualquier marco.
  Su geometría es `lib/imagenes/marco.ts` (probada aparte); el editor del
  socio y su `encuadre.ts` NO se tocaron. Las fotos van a 16:9 (la portada de
  la ficha); el logotipo, a un círculo en el que puede verse ENTERO —cabe su
  diagonal, no solo el cuadrado— sobre blanco, que es como lo pinta la placa.
- **Las acciones** (`comercios/(portal)/imagenes-actions.ts`) toman el
  comercio de la SESIÓN, nunca del formulario, y buscan cada foto con
  `comercio_id = el mío`: usan la `service_role`, así que esa comprobación es
  la política. Al guardar sueltan la caché pública con `updateTag('publico')`
  para que la ficha enseñe la imagen nueva al momento.
- Las imágenes de un comercio quedan fuera de la declaración de derechos del
  socio (spec de derechos de imagen, §3): no se pide aquí.
- **Las FOTOS se pueden poner ENTERAS** (23/10/2026, petición del
  cliente: «que las imágenes que suben los comercios y el administrador no
  se corten automáticamente; tener la opción de ponerla completa»). Los
  marcos rectangulares —fotos del negocio en «Mi negocio» y en el panel,
  publicidad de la portada e imagen de una novedad— llevan `completa: true`
  (`Marco`, `lib/imagenes/marco.ts`, probado): un archivo nuevo ARRANCA
  entero y un selector «Imagen completa / Llenar el marco» cambia entre los
  dos (solo sale si la foto no tiene ya la proporción del marco,
  `mismaProporcion`). **Entera, el marco es el de la PROPIA foto**
  (`marcoDeLaImagen`): se ve y se guarda tal cual, con su proporción y SIN
  BORDES —el lado largo mide `anchoSalida`, `medidaDeSalida`—, y no se
  acerca ni se arrastra (girarla la deja entera). ⚠️ Primero se rellenó el
  hueco con la misma foto difuminada y el cliente no lo quiso («que se vea
  completa y ya, sin esos bordes»): **no lo vuelvas a poner**. Una foto ya
  publicada se abre como se guardó (si tiene la proporción del marco,
  llenándolo; si no, entera). El logotipo no cambia: ya podía verse entero.
  ⚠️ **Al MOSTRARLAS, las fotos LLENAN su caja (`cover`)** y solo se ven
  enteras al tocarlas, en el visor (propietario, 23/10/2026: «me gusta
  mejor que rellenen el espacio faltante; que se vean completas si le doy
  clic, como antes; pero cuando se suba la imagen, que se vea completa»).
  Se probó pintarlas enteras en todas partes (tarjetas del directorio y de
  destacados, galería, carrusel, novedades) con la foto difuminada de
  relleno, y no gustó: **no lo vuelvas a poner**. Lo entero vive en el
  EDITOR, al subirla, y en el visor.
- **«Editar» abre la imagen que YA está**, no el selector de archivos
  (`useImagenElegida().abrirActual`: la descarga como datos, porque pintarla
  desde su URL contaminaría el `canvas`). Desde el editor, «Elegir otra» la
  reemplaza. Una imagen ya publicada arranca **como se ve**
  (`encuadreInicialEnMarco(…, comoSeVe)`): abrir y guardar sin tocar no la
  encoge. Si no se puede descargar, el aviso ofrece elegir un archivo.
- **El ajuste es un paso, no la ventana**: su X, «Cancelar» y Escape
  (`Modal onAtras`) vuelven a la rejilla sin guardar. Lo mismo en «Mi foto»
  del socio. Un editor de imagen nuevo sigue esta regla.

**El socio cambia su foto UNA VEZ AL MES** (29/10/2026, encargo del
cliente: «subir o cambiar su foto una vez al mes, y eliminarla cuando
quiera; pero si la puso y la eliminó en el mismo mes, no puede volver a
subirla»). Mes del CALENDARIO en hora de Colombia
(`lib/miembros/foto-mensual.ts`, puro y probado): quien la cambió el 30 de
octubre vuelve a poder el 1 de noviembre. Lo que gasta el cambio es SUBIR;
«Quitar mi foto» (nuevo, `quitarMiFoto`, con confirmación en la misma
tarjeta) se puede siempre y no lo devuelve. **No hay columna nueva**: la
fuente es la bitácora, donde cada foto que sube el socio ya quedaba anotada
(`entidad 'miembro'`, `datos_nuevos.origen = 'portal_miembro'`, `foto_url`
no nulo; `fotoDelMes`, `lib/miembros/foto-socio.ts`). Si la bitácora no se
puede leer, no se bloquea a nadie. Los cambios del panel (administrador y
empleados) llevan otro origen y NO cuentan: la regla es solo del socio. La
acción `guardarMiFoto` es quien decide; el editor lo dice antes (foto
quieta y «Podrás cambiarla de nuevo el 1 de …»). Vista previa con datos
falsos: `/dev/foto` (`?caso=bloqueada`, `?caso=sinfoto`).

**El panel edita las imágenes de un comercio igual que el comercio**
(13/10/2026; `admin/comercios/[id]/imagenes`, `GestorImagenes`). Antes eran
tres subidas de archivo y una lista con «orden» numérico: no se podía
encuadrar ni quitar el logotipo o la portada. Ahora es la rejilla de «Mi
negocio» con lo que añade el administrador: el logotipo en su círculo
(«Editar», «Quitar»); la portada primero y la galería detrás, cada foto con
sus acciones DEBAJO (mover con flechas, editar, quitar); y el ajuste en una
ventana encima con `EditorEncuadre` (y la descripción, en las de galería).
Las opciones del marco son LAS MISMAS que en «Mi negocio» (círculo que deja
ver el logotipo entero; fotos a 16:9): las dos puertas producen la misma
imagen. Respeta el mismo tope de ocho fotos, y sus acciones
(`admin/comercios/imagenes-actions.ts`) sueltan la caché `publico`.
`ordenTrasMover` (`lib/shared/orden.ts`) es el de la publicidad.
**Cualquier foto de la galería puede ser la portada** (la estrella;
`usarFotoComoPortada`): es un INTERCAMBIO, la portada que había ocupa el
puesto de la elegida. ⚠️ La portada subida vive en una ruta de nombre fijo
(`portada.ext`) que la siguiente subida pisa: antes de bajarla a la galería
el archivo se MUEVE a una ruta de galería. Y por lo mismo, al subir una
portada nueva se borra la anterior si vivía en otra ruta (también en las
acciones del comercio).

**TRES aplicaciones instalables, una por portal con sesión** (29/10/2026,
encargo del propietario: «descargar la aplicación en todos los portales
excepto el inicial; comercios, usuarios y administrador, cada uno con su
logo»). Todas llevan la «O» con la estrella del cliente, cada una en su
color: **socio** dorada sobre BLANCO (abre en `/miembros`, `scope: '/'`),
**comercio** dorada sobre NEGRO (`/comercios`) y **panel** plateada sobre
NEGRO (`/admin`, la de antes abría en `/miembros`). Cada una tiene su
manifiesto (`manifest-miembros|comercios.webmanifest` y, el del panel,
`/app-panel/<llave>.webmanifest` desde el 26/11/2026 —ver «La APP
INSTALADA del panel siempre abre»—; Route Handlers que salen de
`lib/shared/manifiesto-app.ts`: nombres, colores, iconos, atajos) y su `id`, así que son aplicaciones distintas en el
teléfono. Las enlaza el layout de cada portal y de su acceso
(`miembros/layout.tsx` y `comercios/layout.tsx`, que no pintan nada;
`admin/layout.tsx`; `login/page.tsx`, servida en la dirección secreta), con su `apple-icon.png` en la misma
carpeta (iOS). ⚠️ **Ya no existe `app/manifest.ts`**: lo enlazaba TODO el
sitio, también la portada pública, que NO se instala; no lo vuelvas a
crear. El socio conserva su `id` (`/miembros`): las instaladas siguen
siendo la misma app. Los iconos (`public/icons/{socio,comercio,admin}-*`)
son PNG opacos generados desde `marca/monograma.png` y
`monograma-plata.png`; si cambia el monograma, se regeneran. Los botones:
`AvisoInstalar` y el icono del pie en miembros y comercios; en el panel,
el menú de la cuenta (escritorio) y la hoja «Más» (teléfono). Los
`public/icons/orum-*` viejos ya no los usa ningún manifiesto.

**La marca del cliente son imágenes, no texto.** Logotipo «ORUM» (plata,
dorado, blanco, negro), monograma y estrella viven recortados en
`src/components/ui/marca/` y se usan con `LogoOrum`, `MonogramaOrum`,
`EstrellaOrum` y `AdornoEstrella` (`marca.tsx`), que solo piden el ALTO por
clase. Vive en `components/ui` y no bajo `(publico)` porque ya la consumen
los cuatro portales, no solo la fachada. No se vuelve a escribir «✦ ORUM» con
la tipografía: los originales de Supabase (`recursos-sitio/`) traen lienzos
de 1280×720 casi vacíos, por eso se recortaron. **Sobre negro, plata; sobre
blanco, oro** (propietario, 26/09/2026): el dorado del cliente casi no se
veía sobre la banda negra, así que cabecera, pie, cierre y héroe del público
y las seis pantallas de acceso usan las piezas `-plata`
(`tono="plata"`/`variante="plata"`). El carnet volvió a `dorado` con la Z2
(ver «El carnet, Z2» más abajo): su fondo ya no es negro. La estrella se repite como acento con
`AdornoEstrella` AL LADO de los títulos de sección (dentro del `<h2>`, nunca
encima); siempre decorativa (`aria-hidden`). La imagen para compartir en
redes es `(publico)/opengraph-image.jpg` (logo dorado sobre negro, el JPG con
fondo incrustado: solo ahí).

**La foto de marca es UN archivo** (`src/components/ui/marca/foto-hero.webp`,
1672×940) y la usan cuatro sitios: el héroe de la portada, el banner del
directorio (público y miembros), el banner de comercios y las pantallas de
acceso. Desde el 04/10/2026 es una **familia en el café** que ocupa todo el
ancho (antes, una socia sola a la derecha): al cambiarla hay que revisar el
`object-position` de los cuatro, no solo el archivo. Hoy: héroe `72%` en el
teléfono y centrada en escritorio (el velo izquierdo sostiene el titular
sobre el padre y el hijo); banners `60%` en el teléfono y `center 8%` en
escritorio (las caras están en el tercio superior: con `35%` quedaban tras
la cabecera); acceso `86%` (más al centro, el padre sale cortado por la
mitad).

**El carrusel de la portada es PUBLICIDAD del administrador** (13/10/2026;
antes eran las portadas de los comercios y nadie podía cambiarlas). Vive en
la tabla `publicidad` (`supabase/migrations/20261013120000_publicidad.sql`)
y se gestiona en `/admin/publicidad` (solo super administrador, en la barra
junto a Novedades): `GestorPublicidad` es una rejilla con cada imagen en su
puesto y sus acciones debajo —mover antes/después (botones, no arrastre),
ocultar sin borrar, editar y quitar— y el ajuste en una ventana encima con
`EditorEncuadre` y la descripción (su texto alternativo). Cuatro cosas:

- **El marco es 4:3, y el carrusel también, en todos los anchos**
  (`que-es-orum.module.css`): lo que se encuadra es lo que se ve. Si cambia
  una proporción, cambia la otra.
- **Tope de 10** (`lib/publicidad/publicidad.ts`, puro y probado), que
  comprueban la interfaz y el servidor. Las imágenes van al bucket
  `imagenes-anuncios`, carpeta `portada/`, con clave nueva en cada subida.
- ⚠️ **Nada que llegue al navegador se llama «publicidad», «ads», «banner»
  ni «anuncio»** (esta última, desde el 21/10/2026: el aviso de novedades se
  llamaba `anuncio-banner` y su enlace no respondía en el navegador del
  propietario; ahora es `aviso-novedad`, y la hoja del formulario,
  `novedad-form`): ni la carpeta de Storage ni un módulo CSS (su nombre acaba en
  las clases). Los bloqueadores de anuncios ocultan esas direcciones y
  clases: el primer día la carpeta se llamó `publicidad/` y la imagen no se
  veía en el navegador del propietario, ni en el panel ni en la portada. Por
  eso el componente vive en `gestor-portada.tsx`. La ruta del panel y la
  tabla sí pueden llamarse así.
- **`obtenerPublicidadPublica` devuelve `null` si la tabla no existe** y la
  portada cae a las portadas de los comercios: el esquema se aplica a mano y
  el código puede llegar antes. Con la tabla creada manda solo lo que ponga
  el administrador; vacía = sin carrusel.
- Las acciones sueltan la caché con `updateTag('publico')`: el cambio se ve
  al momento, no al minuto.

**Las NOVEDADES, rediseñadas** (21/10/2026: «el fondo negro no me agrada;
"Ver más" se ve muy vacío; editar novedad está feo y complicado, y no me deja
borrar la imagen»). Tres piezas:

- **El aviso de la portada** (`AvisoNovedad`) es una TARJETA BLANCA con su
  sombra —no la franja negra de antes, ni degradado o resplandor: blanca y
  sus sombras—, **SIN imagen** y **COMPACTA en todos los tamaños**
  («al fin y al cabo es un anuncio», 21/10/2026; una versión anterior era
  grande y se pasó de presencia): una franja baja (~112px en escritorio)
  con el megáfono en su aro dorado, «Novedad» y la fecha en una línea, el
  título en el serif de la marca con la estrella de ORUM AL LADO
  (`AdornoEstrella`, como los títulos de sección), UNA línea del texto y
  una flecha en un círculo dorado. No lo vuelvas a agrandar. **Al
  apuntarlo NO sale el filo dorado** («se ve feo y cortado», 21/10/2026):
  sube 3px con la sombra flotante, el megáfono se inclina, la estrella gira
  y la flecha avanza — transiciones de `transform`, nada de `@keyframes`. **La tarjeta ENTERA es el `<a>`** a `/novedades`, que
  abre ARRIBA con su titular (no al ancla: «que aparezca desde el inicio»).
  Sin «Ver más» ni enlace estirado (el clic no llegaba en el navegador del
  propietario). **Se puede quitar, pero solo por ahora**: una X ENCIMA de la
  tarjeta (`CerrarAviso`, no dentro: un botón dentro de un enlace no vale)
  lo oculta mientras la página siga abierta; al recargar vuelve. Se recuerda
  en el estado del componente y en NINGÚN otro sitio —nada de
  `localStorage`, que lo dejaba quitado para siempre y no se quería—. La
  tarjeta se pinta en el servidor; solo la X es de cliente. No vuelvas al
  fondo negro ni a la miniatura.
  **En el teléfono** («la distribución está mal, ocupa demasiado
  espacio», 21/10/2026): megáfono de 40px a la izquierda, sin flecha,
  «Novedad» y la fecha CORTA («26 sept 2026», `formatearFechaNovedadCorta`)
  en UNA línea, título y dos líneas de texto; mide ~124px. Y en la portada
  no suma margen propio (`--aviso-margen: 0`, que pone
  `publico.module.css`): las franjas de alrededor ya traen su relleno. En
  el Inicio del socio conserva su margen.
- **Y TAMBIÉN EN EL PORTAL DE MIEMBROS** (21/10/2026: «no lo veo en el
  portal de miembros»; desde el 29/09 el Inicio del socio no enseñaba
  ninguna novedad). El Inicio pasa el mismo `AvisoNovedad` al directorio
  (`DirectorioComercios aviso`, entre el banner y los filtros), con las
  novedades marcadas para miembros, y lleva a **`/miembros/novedades`**, que
  vuelve: la misma página que la pública (`ListaNovedades`, la hoja
  compartida `components/novedades/pagina-novedades.module.css`) pero con
  las del socio, leídas con su sesión. Se retiró la redirección vieja a
  `/miembros#novedades` de `next.config.ts`.
- **`/novedades`** va a lo ancho de la fachada: cabecera con
  `TituloSeccion`, la más reciente EN GRANDE (imagen y texto lado a lado),
  las anteriores en rejilla, y al final dos accesos (comercios y
  membresías). Sin imagen sale una lámina con la estrella de ORUM, no un
  hueco. La que señala el ancla lleva el filo dorado (`:target`).
- **El formulario del panel es UNO** (`AnuncioForm`): la imagen arriba, como
  se verá (16:9) —vacía, un recuadro donde soltarla o elegirla; con imagen,
  «Ajustar», «Cambiar» y «Quitar» (que se puede deshacer)—; el ajuste es un
  PASO con `EditorEncuadre` (Escape vuelve al formulario); los textos con su
  recuento; dónde se muestra con dos interruptores; y UN «Guardar» que lleva
  todo. La imagen viaja en un `<input type="file" name="archivo">` oculto
  (asignado con `DataTransfer`) y la acción la sube DESPUÉS de guardar los
  textos; `quitar_imagen=1` la borra (fila y archivo). Ya no existe
  `imagen-actions.ts` ni el segundo formulario con «Subir imagen». Las
  acciones sueltan la caché `publico` (antes la portada tardaba hasta un
  minuto en enterarse).
- **Una novedad se puede PROGRAMAR** (21/10/2026: «un rango de fechas con
  una hora de salida y una de finalización»). Columnas `publicar_desde` y
  `publicar_hasta` (`20261021120000_anuncios_programados.sql`), las dos
  opcionales: sin la primera sale al guardar; sin la segunda, se ve hasta
  retirarla. En el formulario, cada extremo tiene su interruptor con día y
  hora, y una línea dice en palabras qué va a pasar. **La hora es SIEMPRE la
  de Colombia** (`instanteBogota`, `partesBogota`; la del navegador no
  cuenta). La lógica es pura y probada (`lib/anuncios/programacion.ts`):
  `estadoNovedad` (publicada · programada · finalizada · retirada) da el
  estado y las pestañas de la lista del panel, y `vigentesAhora` decide qué
  ven los portales —ordenadas por cuándo SALIERON—. La política de lectura
  pública también filtra por la ventana: una programada no se lee por
  adelantado. Por la caché de la fachada, una novedad puede tardar hasta un
  minuto en aparecer o irse tras su hora. ⚠️ **El código aguanta la base sin
  la migración** (`faltanColumnasDeProgramacion`): lee sin fechas y guarda
  sin ellas si no se programó nada; si se programa, avisa de que falta
  aplicarla.

**VIDEOS en las novedades y en el carrusel de la portada** (13/11/2026:
«que el administrador pueda subir videos de máximo 5 minutos, con el visor
para recortarlo y ajustar la duración, para que se vea correctamente en los
portales»). Una novedad o una pieza del carrusel puede ser un video en vez
de una imagen.

- **VISTA PREVIA AJUSTADA, VISUALIZACIÓN COMPLETA** (13/11/2026: «la
  visualización completa con el formato original, pero la previsualización
  con un formato ajustado, que al editar se pueda ajustar»). El video se
  sube ENTERO (sin recortar). Lo que se elige es qué parte enseña la VISTA
  PREVIA —la pieza del carrusel, la tarjeta de la novedad—, y se GUARDA
  aparte: `video_encuadre` (jsonb, `{x,y,w,h}` en fracciones del video;
  `supabase/migrations/20261114120000_videos_encuadre.sql`, SE APLICA A
  MANO; sin ella se guarda sin encuadre y sale centrada). Los portales lo
  pintan con CSS (`CLASE_PREVIA` + `estiloPrevia`, `components/videos/previa.ts`:
  `object-fit: cover` + `object-position` + `scale` con su origen; la cuenta
  es pura y probada, `presentacionPrevia`), dentro de una caja con `overflow:
  hidden`. Al agrandarlo (`VisorVideo`, la ventana encima que comparten el
  carrusel y las novedades), el video COMPLETO en su formato original. En
  `/novedades` la tarjeta enseña la vista previa con un botón de reproducir
  (`VideoNovedad`) y no carga el video hasta tocarla. Volver a editar un
  video abre con su encuadre (`encuadreInicial`, `encuadreDesdePrevia`). Los
  videos subidos ANTES de esto ya venían recortados: se ven igual hasta que
  se suban otra vez desde el original.
- **El editor es `EditorVideo`** (`components/videos/`): «Vista previa» (el
  marco del destino, 16:9 novedades o 4:3 carrusel: arrastrar, flechas y
  «Acercar» eligen el encuadre) o «Video completo» (cómo se verá al
  agrandarlo); la LÍNEA DE TIEMPO con miniaturas y dos tiradores (ratón,
  dedo o flechas; Mayús salta 10 s), que reproduce solo el tramo; y «Usar
  este video», que saca la portada, PREPARA y SUBE con una barra que dice qué
  hace. Lo publicado dura como mucho 5 minutos (`DURACION_MAXIMA`): un video
  más largo abre recortado a sus primeros 5 y el tirador que se pase
  arrastra al otro. El sonido SE CONSERVA en los dos destinos (desde el
  13/11/2026); «Quitar el sonido» es opcional.
- **Se prepara EN EL NAVEGADOR con Mediabunny** (WebCodecs, cargado con
  `import()` solo al abrir el editor; `exportar-video.ts`): recorta el TRAMO
  (no el encuadre: el video va entero), baja a 720p como mucho, 30 cuadros, MP4 H.264 + AAC con
  `fastStart`, y la tasa justa para no pasar de 48 MB (`tasaVideo`). Lo que se
  sube es lo que se ve: los portales solo lo reproducen. Si el codificador del
  equipo se queda QUIETO 10 s (algunas tarjetas de video, pestaña en segundo
  plano), se cancela y se repite por software. La cuenta es pura y probada
  (`lib/videos/video.ts`: tramo, recorte, medidas, tasa, rutas).
- **CUÁNTO FALTA** (13/11/2026: «un contador para que el usuario sepa más o
  menos cuánto falta»). Bajo la barra: «Paso 1 de 2 · Preparando el video» /
  «Paso 2 de 2 · Subiendo el video», el porcentaje y «Faltan unos 35 s» /
  «Faltan unos 2,5 min» / «Ya casi termina» («Calculando cuánto falta…» los
  primeros segundos). Se estima con el RITMO de los últimos 6 s
  (`estimarRestante`) y se SUAVIZA cada segundo de forma asimétrica
  (`suavizarRestante`: baja deprisa si se acelera, sube con calma si se
  frena); al cambiar de paso o al reintentar por software, empieza de cero.
  ⚠️ La preparación avisa de su avance CIENTOS de veces por segundo: las
  muestras se guardan espaciadas (`agregarMuestra`, una cada 0,25 s, las 120
  últimas); guardarlas todas dejaba menos de medio segundo de historia y el
  contador nunca salía de «Calculando». Puro y probado en
  `lib/videos/estimacion.ts`. El lector oye solo el paso, no cada segundo.
  `/dev/video?segundos=120` fabrica un video largo para verlo.
- **Se sube DIRECTO a Storage** (un video no cabe en el cuerpo de una acción):
  `pedirSubidaVideo` (`OrumAdminLogin/videos-actions.ts`, solo `super_admin`)
  da una dirección firmada con una ruta que elige el servidor, el navegador
  sube con `XMLHttpRequest` (para la barra) —la dirección se pide ANTES de
  preparar (`pedirSubida`), así un permiso o una migración que falte se dice
  al instante; sin el bucket, Supabase contesta «The related resource does not
  exist» (404), no «Bucket not found»— y la acción que guarda comprueba
  que la ruta sea de su destino (`esRutaVideo`) y que exista
  (`lib/videos/servidor.ts`). Sustituir o quitar borra el video anterior.
- **La PORTADA del video es la imagen de siempre** (`imagen_url`; el primer
  fotograma del tramo, en JPEG): todo lo que enseñaba imágenes sigue igual y
  el video carga solo cuando hace falta. La dirección del video va en
  `video_url` (`anuncios` y `publicidad`).
- **Base**: `supabase/migrations/20261113120000_videos.sql`, SE APLICA A MANO
  (columnas `video_url`, bucket `videos-orum` público de 50 MB solo MP4 y sus
  políticas; comprobación en `supabase/verificacion/videos_verificacion.sql`).
  ⚠️ El código aguanta sin ella: las lecturas van con `select('*')` y solo
  guardar un video avisa (`MENSAJE_FALTA_MIGRACION_VIDEOS`). El bucket y sus
  carpetas (`novedades/`, `portada/`) no dicen «publicidad» ni «anuncio»: los
  bloqueadores los ocultarían.
- **En la portada** (`CarruselFotos`): se ve la portada hasta que le toca;
  entonces se reproduce EN SILENCIO (un navegador no deja arrancar solo un
  video con sonido), y el carrusel espera a que TERMINE para pasar (las
  fotos siguen a 4,5 s). Solo el que está a la vista y con el carrusel en
  pantalla (`IntersectionObserver`); la pausa también lo pausa; con
  movimiento reducido no arranca solo y lleva sus controles.
  **Arriba a la derecha, dos botones** (13/11/2026: «los usuarios pueden
  activar el audio del video y agrandarlo para verlo completo»): ACTIVAR EL
  SONIDO (`aria-pressed`; vale para los videos siguientes; si el navegador
  no deja sonar, vuelve a silencio; no sale si se SABE que el video no tiene
  audio —Firefox y Safari lo dicen—) y VER EN GRANDE. **En grande es una
  VENTANA ENCIMA, como los formularios** (mismo día: «cuando le dan clic al
  video para verlo más grande, que se ponga encima de todo con el efecto de
  los formularios, y que se pueda cerrar»): `Modal desnudo` con su velo
  difuminado y su entrada; se abre con el botón o TOCANDO el video (un
  toque; arrastrar sigue pasando de pieza: `arrastro`), y se cierra con su
  X, Escape o tocando fuera. Dentro, el video entero (`contain`) con sus
  controles, CON SONIDO y desde donde iba (`alAbrirVisor`); la pantalla
  completa queda en el botón del reproductor. Mientras está abierta, el
  carrusel se queda quieto. **No uses la pantalla completa del navegador al
  tocar**: se hizo primero y no era lo pedido.
- **En `/novedades`** (y la de miembros): el video con sus controles y su
  portada, que no carga hasta darle a reproducir, entero sobre negro (se
  mira; no se recorta como una foto). El aviso compacto de la portada no
  cambia: no lleva imagen ni video.
- **En el panel**: el formulario de la novedad ofrece «Elegir imagen» o
  «Elegir video» (y acepta uno soltado), y el video se ajusta como un PASO de
  la misma ventana; el gestor del carrusel tiene «Añadir video» y marca sus
  piezas con «Video». «Ajustar»/«Editar» uno publicado lo descarga y lo
  vuelve a abrir.
- Vista previa con un video FABRICADO en el navegador (12 s), solo en
  desarrollo: `/dev/video` (`?destino=portada` para el 4:3), con «Solo
  preparar» que enseña el MP4 resultante y el carrusel con él. Subir pide la
  dirección a la acción real, que sin sesión contesta con un error.
- ⚠️ **No se ha probado con sesión real** (subir y publicar de verdad, verlo
  en la portada y en `/novedades` de producción, un video de iPhone). En esta
  máquina el panel del navegador está oculto: el codificador del equipo no
  responde (por eso existe el reintento) y `IntersectionObserver` no avisa,
  así que el video del carrusel no arranca solo aquí; en un navegador normal
  sí. Un `.mov` en HEVC del iPhone no lo abren todos los navegadores: el
  editor lo dice y pide otro archivo.

**AVISOS DE BENEFICIOS en el teléfono del socio** (09/12/2026: «enviar
notificaciones diarias de los beneficios a quien tenga la app de ORUM
instalada, sobre todo en iOS; mensajes personalizados por beneficio; que
la app pregunte primero y que no se sature»). Notificaciones Web Push a la
app instalada del Portal de Miembros, con `web-push` y llaves VAPID.

- **Cuántos y cuándo**: el socio elige **2, 3, 5, 8 o 10 al día**, y por
  defecto **2** (16/12/2026: «por defecto 2 para que no sean tantos envíos;
  si la persona quiere, en configuración»; del 14/12 al 16/12 eran 10, y
  antes 5). Es un máximo: si a una hora no hay beneficio disponible, ese no
  sale (medido con el catálogo real, 14 días seguidos: con 10 salen de 8 a
  10; con 8, 5 y 3, todos). A horas AL AZAR entre las 8:00 a. m. y las 9:00
  p. m. de Colombia, mañana / tarde / noche: 3/4/3, 2/3/3, 1/2/2, 0/2/1 y
  0/1/1 (`REPARTO`); la tarde alterna comida y servicio y la noche es solo
  comida. Separación mínima de 1 h con 10 y 8, y 1 h 30 min con 5, 3 y 2.
  Lógica pura y probada en `lib/avisos/tramos.ts`. En la base, `cantidad`
  guarda `normal` = EL DEFECTO (hoy 2: así el defecto nuevo no necesita
  migración y las filas que no eligieron nada lo siguen), `diez`, `ocho`,
  `cinco` y `pocos` = 3 (`leerCantidad`/`guardarCantidad`); 8 y 5 necesitan
  `20261214120000_avisos_cantidad.sql` y 10, `20261216120000_avisos_dos.sql`,
  SE APLICAN A MANO: sin ellas, elegir esa cantidad dice que todavía no se
  puede, y ACTIVAR con ella activa con 2. Los elige en `OpcionesCantidad`
  (la tarjeta del Inicio y los ajustes).
- **Qué beneficio**: uno que valga AHORA (o dentro de 45–90 min) con la
  sede atendiendo (`disponibleCerca`: `usoDisponibleAhora` +
  `sedeAbiertaAhora`); nunca el mismo comercio el mismo día ni dos días
  seguidos, ni la misma promoción en 7 días (30 si es de frecuencia baja);
  primero los favoritos, luego el plan del fin de semana (viernes y sábado
  en la tarde, servicio), luego los que valen pocos días, luego el resto
  (`lib/avisos/elegir.ts`). Comida o servicio sale de las categorías
  (`grupos.ts`).
- **El texto**: cada promoción tiene su mensaje propio
  (`mensajes-propios.ts`, por id) y solo se usa si la promoción sigue
  siendo la misma (tipo, valor, días y franjas: `mensajeSigueValiendo`); si
  cambió, o es nueva, va una plantilla por tipo y categoría
  (`mensajes.ts`). La mimosa de cumpleaños (26) y el chocolate cuando
  llueve (85) nunca se anuncian (`PROMOCIONES_SIN_AVISO`). **Una promoción
  nueva no necesita nada**: sale con plantilla; si se quiere un mensaje
  propio, se añade a `MENSAJES_PROPIOS` con su `segun`.
- **El freno** (`freno.ts`): dos días de avisos seguidos sin tocar ninguno
  (20 con la cantidad de 10, 4 con la de 2…) → baja a 2 al día; una semana
  más (14) → se pausa hasta que el socio pulse «Reanudar» en los ajustes.
  Tocar un aviso lo anota el service worker (`/api/avisos/tocado`), y
  abrirlo desde la campana también cuenta (`anotarAvisoAbierto`, 15/12/2026).
- **SOLO EN EL TELÉFONO** (10/12/2026, tras ver un error al activarlos en
  un PC: «avisos solo en el teléfono; en el ordenador no se ofrecen»). En
  un ordenador no sale la tarjeta, Configuración no lista «Ajustes de
  avisos», la bandeja no ofrece activarlos ni ajustarlos (sí enseña lo que
  llegó al teléfono) y `suscribir` no suscribe nada. Teléfono = iPhone,
  iPad o Android (`esTelefono`, `avisosEnEsteAparato` en `push-cliente.ts`;
  `useEnTelefono` en `estado-aqui.ts`, `false` en el servidor). No vuelvas
  a ofrecerlos en el ordenador sin que el propietario lo pida.
- **Pregunta ORUM antes que el teléfono** (texto aprobado el 09/12/2026):
  la tarjeta «¿Te avisamos de tus beneficios?» (`PreguntaAvisos`) va en el
  Inicio, encima del aviso de la novedad, desde la SEGUNDA visita, con la
  app que admite avisos y el permiso sin rechazar; «Ahora no» la calla 30
  días y, a la segunda, para siempre (`debePreguntar`, puro y probado). El
  permiso del sistema se pide DENTRO del toque de «Sí, avísame»
  (`suscribir`, primera línea): en el iPhone, rechazado una vez ya no se
  vuelve a preguntar. «Ajustes de avisos» (`VentanaAvisos`; hasta el
  10/12/2026 la abría la campana, hoy Configuración y el pie de la
  bandeja) enciende, apaga, cambia
  cuántos (desde mañana), reanuda y manda uno de prueba (3 por hora); a un
  iPhone sin la app instalada le explica cómo instalarla.
  **ABRIR LOS AJUSTES YA ACTIVA** (09/12/2026, primera prueba en un
  teléfono: «le doy a activar y no aparece nada; que de una el celular me
  pida activar»): si el teléfono aún no ha preguntado, el permiso se pide
  en el mismo toque que abre la ventana; si ya dio permiso y ese teléfono no está
  suscrito, se suscribe solo. Solo se queda quieta si el socio los apagó a
  mano o el permiso está rechazado. Todo pasa por `activarEnEsteTelefono`
  (`push-cliente.ts`), que usan los ajustes, el interruptor y la tarjeta, y
  **ningún fallo es mudo**: cada motivo tiene su texto (`textoDelFallo`),
  con código para los que tiene que ver el equipo (A1 sin llave pública en
  la compilación, A2 el service worker no llegó —ahora se registra ahí
  mismo si faltaba—, A3 el navegador rechazó la suscripción).
  **El texto dice el aparato y la causa** (10/12/2026, primer reporte desde
  un PC: «Tu teléfono no dejó activar los avisos (código A3)»; desde ese día
  el PC ya no los ofrece, pero los textos siguen sabiendo hablar de «este
  navegador»), y el error de
  `pushManager.subscribe` se clasifica (`lib/avisos/fallo-suscripcion.ts`,
  puro y probado): `AbortError` = no llegó a su servicio de avisos (A3-S;
  en Brave, que lo trae apagado, dice qué activar; en un PC, la VPN, el
  antivirus o la red de trabajo), `NotAllowedError` = bloqueado (dice cómo
  permitirlo), `InvalidStateError` = suscripción vieja con otra llave (se
  borra y se reintenta sola); cualquier otro lleva su nombre en el código
  («A3 · TypeError»).
- **LA CAMPANA ES LA BANDEJA** (10/12/2026: «que en la campana aparezcan
  las notificaciones que no he visto y poder limpiarlas, con animaciones»).
  `BotonNotificaciones`, al lado del carnet en todos los anchos, lleva el
  NÚMERO de las sin ver (oro claro sobre la cabecera negra, «9+» desde 10;
  su nombre accesible lo dice) y abre
  `VentanaBandeja` (`components/avisos/bandeja.tsx`): los avisos que de
  verdad se le mandaron (`enviado` y `prueba`) de los últimos 14 días,
  hasta 30, agrupados en Hoy · Ayer · Antes, cada uno con su hora; tocar uno
  lleva a la ficha del comercio. Abrirla (o «Limpiar todo») retira también
  los avisos de la barra del teléfono (`quitarAvisosDelTelefono`,
  14/12/2026): en Android el número del icono de la app son esos. Nunca
  porque el servidor diga «0»: borraría uno recién llegado. Y los da por
  vistos (`visto_at`),
  pero DENTRO siguen diciendo «Nuevo» (punto + palabra + peso) hasta
  cerrarla. «Limpiar» uno (la X) o «Limpiar todo» los esconde
  (`oculto_at`); NO se borran: el freno y el «no repetir» los necesitan.
  Movimiento: entrada escalonada; la limpiada sale de lado y las de debajo
  suben (FLIP, solo `transform`); «Limpiar todo» en cascada; vacía, «Estás
  al día» con la campana que se balancea una vez. El número se pide al
  montar, al volver a la app y cuando el service worker avisa de que llegó
  uno (`postMessage` `orum-aviso`; `bandeja-estado.ts`): entonces suma EN EL
  ACTO y confirma a los 4 s, porque el aviso se anota justo después de salir
  (14/12/2026; preguntar enseguida daba el número viejo). Lógica pura y
  probada en `lib/avisos/bandeja.ts`; acciones en `avisos-actions.ts`
  (`leerBandeja`, `contarAvisosSinVer`, `marcarBandejaVista`,
  `limpiarAvisos`, filtradas por el socio de la sesión). Columnas en
  `20261210120000_avisos_bandeja.sql`, SE APLICA A MANO; sin ella la bandeja
  se lee, «sin ver» es «sin tocar» y «Limpiar» no sale.
- **El envío**: Vercel Cron llama a `/api/avisos` cada 10 minutos
  (`vercel.json`, con `CRON_SECRET`). Cada corrida sortea el día de quien
  aún no lo tiene (una fila por aviso en `avisos_envios`, `programado`) y
  envía lo que ya tocó: lo reclama con un cambio atómico
  `programado → enviando`, elige el beneficio EN ESE MOMENTO y lo manda a
  todos los teléfonos del socio. Más de 40 min tarde = `vencido` (no se
  manda un «hoy hasta las 12» a las 12:30). Una suscripción que contesta
  404/410 se borra. Al activar a media tarde, el resto del día se sortea
  en el acto. **Cerrar sesión borra la suscripción de ese teléfono**
  (cookie `orum_aviso`, solo la clave de la suscripción).
- **El interruptor general son variables de Vercel**: `AVISOS_MODO`
  (`apagado` por defecto · `piloto` · `todos`), `AVISOS_PILOTO` (números de
  carnet) y `AVISOS_EN_SECO=1` (la tarea calcula y anota, no envía; el de
  prueba SÍ sale, desde el 14/12/2026). Más las llaves
  `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.
  Todas en `.env.example`. Apagado, el portal no enseña nada.
- **Base**: `supabase/migrations/20261209120000_avisos_beneficios.sql`, SE
  APLICA A MANO (`avisos_preferencias`, `avisos_suscripciones`,
  `avisos_envios`; RLS sin políticas, solo `service_role`); comprobación en
  `supabase/verificacion/avisos_beneficios_verificacion.sql`. Sin ella, el
  portal no enseña nada y la tarea responde «Falta la migración».
- **El service worker** (`public/sw.js`, hoy `orum-v4`) pinta el aviso
  (`push`, y avisa a la app abierta para el número de la campana) y al tocarlo abre la ficha del comercio en la app
  (`notificationclick`). Sigue siendo ES2017 a mano.
- Vista previa sin enviar nada, con el catálogo real en solo lectura:
  `/dev/avisos` (la tarjeta `?tarjeta=`, la ventana `?ventana=` y lo que
  recibiría un socio varios días seguidos: `?dias=7`, `?cantidad=pocos`,
  `?semilla=`).
- ⚠️ **Sin probar en un teléfono real** (ver «Deuda conocida» #20).

**Una contraseña NUEVA tiene que ser segura** (27/10/2026: «que el
usuario no pueda poner una contraseña insegura»; con las fuentes oficiales:
NIST SP 800-63B-4 §3.1.1.2 y el Authentication Cheat Sheet de OWASP). Hay
DOS puertas por las que se crea una, y las dos usan lo mismo: activar la
cuenta o restablecerla (`/activar-cuenta`, socios, comercios y personal) y
«Cambiar contraseña» del panel.

- **La política es pura y probada** (`lib/auth/contrasena-segura.ts`):
  **12 caracteres o más** (NIST pide 15 sin segundo factor; el propietario
  ELIGIÓ 12 el 27/10/2026, con esa diferencia sobre la mesa: no lo subas sin
  que lo pida; subirlo es cambiar `LONGITUD_MINIMA`), contados como los cuenta una persona; **SIN
  reglas de mezcla** —nada de «una mayúscula, un número y un símbolo»: NIST
  prohíbe exigirlas—; acepta espacios, tildes y emojis; tope de **72 bytes**
  porque bcrypt (Supabase) trunca en silencio a partir de ahí; y rechaza,
  DICIENDO POR QUÉ, las repeticiones («abcabc…»), las series del teclado o
  del alfabeto, las comunes y las palabras del servicio aunque las decoren
  («Colombia2024!», «ClubOrum2026») y las que salen de los datos de la
  persona (correo, nombres, cédula: `palabrasDeContexto`). Una frase que
  solo MENCIONA una de esas palabras pasa.
- **Las filtradas, contra Pwned Passwords** (`contrasena-filtrada.ts`,
  servidor): se manda solo el prefijo de 5 del SHA-1 (anonimato k), con
  `Add-Padding`. **Si el servicio no responde en 2,5 s, no se bloquea a
  nadie**: pasa con las demás reglas.
- **Decide el servidor** (`lib/auth/contrasena-nueva.ts`:
  `contextoDeLaCuenta` + `motivoParaRechazar`). Al activar, la contraseña
  se revisa ANTES de canjear el enlace (`revisarAntesDeCanjear`: un rechazo
  no lo quema) y se guarda DESPUÉS con la sesión del enlace
  (`guardarContrasenaNueva`), ya con el nombre y la cédula de la cuenta; si
  ese segundo paso la rechaza, el reintento no vuelve a canjear. Antes el
  navegador la guardaba directamente con `updateUser` y solo miraba 8
  caracteres. ⚠️ `guardarContrasenaNueva` cambia la contraseña SIN pedir la
  actual, así que solo acepta una sesión abierta por el ENLACE hace menos de
  15 minutos (`amr` del token, `vieneDeUnEnlace`): si no, sería una puerta
  para quien se llevara una cookie. Y si el servidor no reconoce la sesión
  recién canjeada, el navegador la guarda como antes (respaldo: no se puede
  probar aquí sin un enlace real, y dejar a alguien sin activar su cuenta
  sería peor). **Pendiente de verificar con una invitación y una
  recuperación reales.**
- **El campo es UNO** (`components/auth/campo-contrasena-nueva.tsx`): debajo,
  siempre a la vista, cuatro segmentos que se llenan (solo `transform`) con
  su nombre —Insegura · Aceptable · Buena · Excelente, en colores
  SEMÁNTICOS, no oro— y los tres requisitos con su marca. El medidor premia
  el LARGO y las frases, no la mezcla; si el servidor la rechaza, marca
  «Insegura» y el motivo va en el campo. Se puede pegar y lo rellenan los
  gestores (`autoComplete="new-password"`). La regla `contrasena` de
  `lib/validacion/reglas.ts` es esta misma política. Un formulario nuevo
  que cree una contraseña usa este campo y `motivoParaRechazar`.

**Los enlaces de activación y recuperación valen 24 HORAS** (04/12/2026:
«al pasar el tiempo límite toca reenviarlo, y al socio le dice que el
enlace ya expiró»). Lo decide Supabase, no el código: «Email OTP
Expiration» (Authentication → Sign In / Providers → Email) valía `3600`
(1 hora; ningún socio se activaba con un enlace de más de 27 minutos) y el
propietario lo subió a `86400`, el máximo. `HORAS_VIGENCIA_ENLACE`
(`lib/auth/activacion.ts`) solo lo ENSEÑA: si cambia allí, cámbialo aquí.
Tres cosas más:

- **Cada enlace nuevo ANULA el anterior** del mismo tipo (Supabase guarda
  UN token de recuperación por cuenta; la invitación original es otro y
  vale hasta vencer). Dos reenvíos seguidos dejaban el primer correo
  diciendo «ya expiró». `reenviarActivacion` no genera otro si el último
  salió hace menos de 2 minutos (`reenvioReciente`, sobre
  `recovery_sent_at`) y lo dice como aviso, no como fallo; el botón no
  dispara dos veces. Los correos y el aviso de éxito dicen cuánto vale el
  enlace y que se use el correo MÁS RECIENTE (`AVISO_VIGENCIA_ENLACE`).
- **Quien llega con un enlace vencido lo pide él mismo**: la pantalla de
  `/activar-cuenta` ofrece «Pedir un enlace nuevo» (la recuperación de su
  portal, por número de membresía o por correo), que también activa una
  cuenta sin activar. El equipo no tiene ese botón (su puerta es secreta):
  lee «Pídele al administrador de ORUM que te envíe uno nuevo».
- **También a la cuenta confirmada SIN contraseña** (04/12/2026, lo vio el
  desarrollador: «con abrirlo ya confirma… y ahí muere»). Abrir el enlace no
  gasta nada —la página lo canjea al enviar—, pero canjearlo CONFIRMA el
  correo y la contraseña se guarda después: quien se va entre los dos queda
  confirmado, sin contraseña y con el enlace gastado, y el panel lo veía
  «activado». Ahora «Reenviar correo de activación» sale si
  `necesitaActivacion` (sin confirmar, o sin contraseña). Lo dice la función
  `cuentas_sin_contrasena` (`20261205120000_cuentas_sin_contrasena.sql`, SE
  APLICA A MANO, solo `service_role`; comprobación en
  `supabase/verificacion/cuentas_sin_contrasena_verificacion.sql`), leída
  con `leerCuentasSinContrasena`: sin la migración devuelve vacío y todo
  sigue como antes. Hubo casos y se arreglaron a mano.
- **Cada reenvío fallido deja su causa en el registro del servidor**
  (`[reenviar-activacion]` en Vercel → Logs); antes no quedaba rastro.

**El formulario «Quiero ser aliado» valida con EXIGENCIA** (05/10/2026: «es
el portal público; no quiero que pongan datos que no son»). Las reglas viven
en `lib/aliados/solicitud-aliado.ts` (puro, probado; el servidor es quien
decide) y cada campo tiene su `revisar…`, que devuelve el mensaje de lo que
falla: nombre y apellido solo con letras; teléfono COLOMBIANO de 10 dígitos
(celular 3…, fijo 60X…; se rechazan repetidos y escaleras); correo con forma
entregable, sin dominios desechables ni mal escritos; dirección con número;
descripción de 20–280 caracteres, sin enlaces ni marcado; enlace solo web
pública; y en todos, sin relleno (carácter repetido, teclas al azar). Comprueba
que el dato sea VEROSÍMIL, no que sea verdadero. Si se añade un campo, lleva
su `revisar…` y sus pruebas.

**El menú de móvil del Portal Público** (`menu-movil-publico.tsx`,
rediseñado el 05/10/2026) va en tres bloques: «En esta página» (las anclas,
con icono), el directorio en una tarjeta BLANCA aparte (negra se probó y el
propietario no la quiso) y las acciones como botones —«Únete a ORUM» en
`--gold-500`, no en el `--gold-600` de serie, que se veía «muy oscuro»—.
«Alíate con ORUM» abre el formulario ENCIMA, igual que el botón de la página:
se lo pide por evento al disparador (`pedirFormularioAliados()`), y si la
página no tiene ninguno, navega a `/aliados`.

**Las anclas de la fachada VIAJAN hasta su sección** (`DesplazamientoSuave`,
un escuchador delegado en el layout público, 05/10/2026). En fase de CAPTURA:
`<Link>` decide si navega mirando `defaultPrevented` en su `onClick`, que
corre después. Solo actúa si el destino está en la página actual; con
movimiento reducido, salta como antes.

**Los formularios enseñan su barra de desplazamiento, CON DISEÑO**
(`[data-barra]`, en `globals.css`, 09/10/2026: «que tengan la barra para
desplazar, pero con diseño»). Los portales siguen escondiendo toda barra
interior SALVO la de lo que lleva `data-barra`: el cuerpo de `Modal` y de
`Sheet` (todos los formularios en overlay), las ventanas desnudas (veredicto,
«Mi negocio», «Mi foto»), la lista de `SelectMenu` y la de la paleta. Es un
pulgar fino en píldora, GRIS y tenue, que se oscurece un poco al apuntarlo. Un contenedor nuevo que desplace un formulario pone `data-barra`.
**La barra de la PÁGINA también** (regla sobre `html`, mismo día, «en todos
los portales»): GRIS Y DISCRETA —carril blanco, pulgar gris claro, barra
fina—. Las dos barras se probaron en oro (y la de la página en negro y oro)
y el propietario volvió al gris: «algo simple y discreto, que no se note
tanto». **No las vistas de marca otra vez.** Usa tokens CRUDOS porque el
`<html>` sigue el tema del sistema. **Solo en equipos con ratón** (`hover: hover` y
`pointer: fine`); en táctil la página NO enseña barra («los móviles no deben
tenerla»), y la de los formularios sí se queda. **Va con `scrollbar-color`,
no con `::-webkit-scrollbar`**: los pseudoelementos los pinta Chrome en el
hilo principal y el pulgar se quedaba atrás al desplazar rápido («trabada»);
con la propiedad estándar la barra sigue siendo la nativa, que mueve el
compositor. La forma la pone el sistema; no la cambies a costa de eso.
**Lo que desplaza se DESVANECE hacia sus bordes con una máscara**
(`[data-desvanece]`, en `globals.css`; cuarta y última versión, 09/10/2026).
Las tres anteriores ponían una CAPA encima del contenido —un degradado
negro, luego uno del color de la ventana— y una capa siempre tiene un canto
en algún sitio (la esquina redondeada, la columna de la barra, la sombra de
un botón tapada a medias); el propietario fue encontrando cada costura. La
máscara no pone nada encima: el contenido se vuelve transparente hacia el
borde y se ve el fondo real. Dos animaciones ligadas al desplazamiento
mueven `--desvanece-arriba/abajo` (registradas con `@property`): arriba se
funde tras bajar 24px, abajo deja de fundirse al llegar al final. Lo llevan
el cuerpo de `Modal` y de `Sheet`, la lista de `SelectMenu` y la de la
paleta. **No en una ventana que desplaza entera** (se fundiría su fondo)
**ni con algo `sticky` abajo.** No vuelvas a un degradado superpuesto.
⚠️ **Y no se queda pegada** (04/12/2026, «Crear usuario»: tras crear, el
primer aviso salía con el canto de arriba borrado). Cuando el contenido
deja de desbordar —un formulario largo, bajado hasta el botón, que se
cambia por un acuse corto—, la línea de tiempo pasa a inactiva y Chrome
CONSERVA el último valor de la máscara. `useDesvanecidoVivo`
(`components/ui/use-desvanecido.ts`, el `ref` del cuerpo de `Modal` y de
`Sheet`) vuelve a crear las animaciones cuando el contenedor se queda sin
recorrido. Un contenedor nuevo con `data-desvanece` cuyo contenido cambie
lleva ese `ref`.

**La X de los buscadores es la del navegador, VESTIDA** (`globals.css`,
«La X de los buscadores», 29/10/2026: «no me gusta la X de color azul; un
gris oscuro o un negro, que se vea mejor y con animación»). Todo
`<input type="search">` del sitio la lleva: una X de trazo grueso pintada
con una máscara en `--tinta-2` (tinta CRUDA, no `--text-2`: el campo es
blanco aunque viva en el banner oscuro del directorio, que aclara los
textos); aparece girando y creciendo, al apuntarla se oscurece a `--tinta-1`
y gira un cuarto, y se encoge al pulsarla. Sigue borrando el campo sin
JavaScript. Quien tenga su propia X la esconde con `display: none` (el
buscador del panel). Firefox no tiene esta X. No vuelvas a la azul.

**`.marcoCuerpo` (Modal) RECORTA a la forma de la ventana** (`overflow:
clip` con el radio interior, abajo si no hay pie y arriba si no hay
cabecera). El `<dialog>` no puede recortar —perdería su sombra—, y sin esto
asomaban por la curva el borde de un campo o el final de la barra.
⚠️ **`clip`, nunca `hidden`, en lo que recorta una ventana** (21/10/2026:
«cuando activo una opción se daña la ventana»). `hidden` deja que el
navegador DESPLACE la caja: al tocar un interruptor, su `<input>` oculto
tomaba el foco, Chrome desplazaba el marco para enseñarlo y el formulario
se corría hacia arriba dejando media ventana en blanco. La hoja lo había
cerrado el 02/10; la ventana de escritorio seguía con `hidden`. Y la fila
de `Switch`/`Checkbox`/`Radio` es `position: relative`: su `<input>` oculto
vive dentro de ella, no contra un antepasado lejano.

**Una ventana con cabecera de color no desplaza ENTERA** (veredicto de
comercios): desplaza su cuerpo (`.ventanaCuerpo`, que lleva el `data-barra`).
Si desplaza la ventana, la barra le quita ancho a la franja y deja una tira
blanca a su derecha.

⚠️ **`scrollbar-color` SE HEREDA.** El del `<html>` bajaba hasta los
`[data-barra]` y les apagaba los pseudoelementos: salía la barra del sistema,
con flechas y fuera de la esquina redondeada. Por eso `[data-barra]` declara
`scrollbar-color: auto`. No lo quites.
⚠️ En Chrome, `scrollbar-width`/`scrollbar-color` APAGAN los
`::-webkit-scrollbar`: las propiedades estándar van solo bajo
`@supports not selector(::-webkit-scrollbar)`.

**`LogoOrumTema`** (hoy sin consumidores: la cabecera de miembros pasó a dos
variantes fijas, oro y plata, elegidas por `.cabeceraInicio` al fijarse el
portal en claro) es la excepción a «una variante por superficie fija»: monta
plata y oro superpuestos y CSS elige por `data-theme`, con el mismo selector
de tres ramas que `globals.css` usa para todo lo que sigue al tema (explícito
por atributo, o la preferencia del sistema mientras el script anti-flash no lo
haya estampado). Existe porque la cabecera del Portal de Miembros —a
diferencia de una franja fija— cambia de fondo con el tema del propio portal:
ahí ninguna variante única sirve a los dos casos. No la copies a una
superficie que no cambie de fondo con el tema — ahí una variante fija basta y
sobra.

**En Inicio (`/miembros`) la cabecera del portal va en NEGRO** (rediseño del
27/09/2026, `Miembros.dc.html`): `CabeceraPortal` le pone `data-theme="dark"`
solo en esa ruta, para que continúe el héroe negro del catálogo; en el resto del
portal sigue siendo el material claro. El logo es `LogoOrum` dorado + plata y
CSS enseña uno u otro según `.cabeceraInicio`. La navegación de escritorio ya **no marca
la ruta activa** (encargo: «que no se resalten ni se subrayen»); la dice
`aria-current`, y la barra inferior de móvil la sigue marcando.

**En el TELÉFONO la cabecera del socio lleva TRES botones: el carnet, la
campana y la hamburguesa** (10/12/2026: «mejor un icono de hamburguesa que
abra el menú como en cluborum.com, para evitar saturación»; y el mismo día,
«la campana no en el menú, sino al lado del carnet, para que sea más fácil
su acceso»). Bajo 768px: logo, carnet (lo que se usa en la caja, a un
toque), la campana con su número (`BotonNotificaciones`) y
`BotonMenuPortal`; el engranaje y «Cerrar sesión» pasan al menú
(`.soloEscritorio`). Caben a 320px. El menú (`MenuPortal`,
`miembros/(portal)/_components/menu-portal.tsx`) es una `Sheet` FUERA de la
cabecera negra (un `<dialog>` hereda sus tokens) y usa LA HOJA del menú de la
fachada (`menu-movil-publico.module.css`): misma fila, tarjeta destacada,
rótulos y entrada escalonada. Arriba, el carnet en la tarjeta destacada («Mi
carnet, Daniela · Nº 0042»); «Navegar» (Comercios y Movimientos, con «Estás
aquí»; **sin «Inicio»**, 10/12/2026: «no es necesario»); «Configuración»
(«Ajustes de avisos» y «Cambiar contraseña»); y «Cerrar sesión» como botón.
**Las notificaciones NO van en el menú**: no le vuelvas a poner la fila ni
el punto en la hamburguesa. Abrir algo desde el menú ocurre en el mismo
toque (los ajustes de avisos piden el permiso del teléfono). **Hasta 1024px
los botones de la cabecera van solo con icono** (con texto, a 768 «Cerrar
sesión» se salía); desde 1024, «Carnet» y «Cerrar sesión» con su palabra. En
el ordenador: la navegación, Carnet, la campana con su número, el engranaje
y «Cerrar sesión». Vista previa: `/dev/avisos` (cabecera, menú, bandeja de
ejemplo —`?bandeja=vacia`—, Configuración y contraseña).

**CONFIGURACIÓN DEL SOCIO** (10/12/2026: «un apartado de configuración para
cambio de contraseña y ajustes de notificaciones»;
`miembros/(portal)/_components/configuracion.tsx`). Dos ajustes, cada uno
ENCIMA: «Ajustes de avisos» (`VentanaAvisos`) y «Cambiar contraseña»
(`VentanaContrasena`, con acuse al guardar). En el teléfono van directos
en el menú; en el ordenador, el engranaje abre `VentanaConfiguracion` con
las mismas filas (`FilasConfiguracion`). La contraseña usa el formulario y
la lógica del panel, compartidos: `FormularioCambiarContrasena`
(`components/auth/`, recibe la acción y qué hacer al guardar) y
`cambiarContrasenaConSesion` (`lib/auth/cambiar-contrasena.ts`: pide la
actual, gasta el cupo del acceso, rechaza las inseguras); la acción del
socio es `cambiarMiContrasena` (`cuenta-actions.ts`). **Sin probar con una
sesión de socio real.**

**`QrCode` va en negro sobre blanco en los dos temas.** No es estética: invertirlo en
oscuro rompe el escaneo en algunos lectores, y el fallo ocurre en la caja del comercio
delante del cliente. Ese es el único sitio del sistema con colores literales.

---

## Arquitectura que no cambia

- Páginas = **Server Components** con `requireRol`. `'use client'` solo en hojas interactivas.
- Mutaciones = **server actions**, con verificación de rol al entrar.
- Estado externo (tema, preferencias, media queries) = `useSyncExternalStore`,
  **nunca** `useState` + `useEffect` (dispara renders en cascada y el linter lo marca).
- Pruebas automatizadas **solo de funciones puras**. El resto se verifica a mano.

### Dónde va cada cosa

`src/lib/` está organizado **por dominio**: `auth/` `miembros/` `comercios/` `metricas/`
`bitacora/` `shared/` `supabase/`. Nada suelto en la raíz de `lib`.

Los formularios de una ruta viven en su `_components/`. Los que comparten varias rutas
—`formulario.module.css`— viven en `src/styles/`: si una hoja compartida se guarda dentro
de una ruta, la primera reorganización rompe las otras ocho que la importaban.

### Adaptación al ancho: `@container`, no `@media`

`.main` del shell y el `<main>` del portal declaran `container-type: inline-size` con
`container-name: contenido`. Las páginas se adaptan preguntando por **ese** contenedor:

```css
@container contenido (max-width: 900px) { … }
```

El ancho útil del contenido no es el del viewport — cambia según la barra lateral esté
abierta o en rail. Un `@media` se equivoca en ~200px justo donde importa. Un `@container`
sin contenedor ancestro **nunca casa**: si escribes uno, comprueba que hay contenedor.

### Navegadores antiguos: desde Chromium 59 (2017)

Un cliente mandó la foto de la fachada rota en un Samsung de 2017 (01/12/2026:
«todas las interfaces fallarían en este tipo de dispositivos; hagamos los
arreglos y validaciones»): el logotipo gigante, sin márgenes, la letra
finísima. Reproducido idéntico en **Chromium 59**, el motor de Samsung
Internet 7. Había algo peor que la foto no enseñaba: **el JavaScript no
arrancaba** (Next compila por defecto para Chrome 111) y no respondía ni un
botón. Cuatro piezas, en `src/lib/compat` (puras y probadas):

- **El mínimo está en `browserslist`** (`package.json`): baja la sintaxis.
- **`runAfterProductionCompile`** (`next.config.ts` → `compilacion.ts`)
  adapta el CSS y el JS YA COMPILADOS de los cuatro portales y **hace FALLAR
  la compilación** si un archivo quedara en una sintaxis posterior a ES2017
  (salvo Mediabunny, el motor del editor de video). Si falla tras actualizar
  una librería, no lo silencies: arregla ese archivo.
- **LO MODERNO NO SE TOCA.** Cada reserva de CSS (`css.ts`) va detrás de su
  regla, dentro de `@supports not (…)` o colgada de `html[data-sin-gap]`.
  Cubre `clamp`/`min`/`max`, `color-mix`, `env`, `dvh`, `cqi`, `@container`
  (→ `@media`), `gap` en flexbox (→ márgenes), `aspect-ratio`,
  `translate`/`scale`/`rotate`, `inset` y las lógicas, `overflow: clip`,
  `:focus-visible`, `:is()` y los botones en rejilla. **Si no sabe cómo se
  reparte un contenedor (su `display` está en otro archivo o su dirección
  llega por variable), no adivina.** `Stack` es ese caso: sus márgenes van a
  mano en `layout.module.css`. Lo que no sale de una regla, en
  `src/styles/compat.css`.
- **Las funciones que faltan se cargan solo donde faltan** (`js.ts`, al
  principio del archivo que arranca la página y con una petición SÍNCRONA:
  los archivos de Next son `async`). `public/compat/core-js-3.51.0.min.js`
  (el lenguaje; MIT) y `public/compat/antiguo.js` (menús `popover`, que
  faltan hasta en Chrome 113, Safari 16 y Firefox 124; ventanas `<dialog>`;
  `ResizeObserver`; precios…). Un navegador moderno no pide nada.
  `antiguo.js` y `public/sw.js` **no pasan por el compilador**: ES5 y ES2017
  a mano, y una prueba lo comprueba.

⚠️ Lo que no se ve y rompe el sitio si se quita:

- **`w.setImmediate` con temporizador** (`antiguo.js`). Sin él LA PÁGINA SE
  CONGELA: si a React le falta un archivo por llegar, reintenta sin pausa
  (34.382 veces en 14 s) y en Chromium 59 ese archivo no entra nunca. Era
  intermitente: no se ve probando una vez. Prueba VARIAS y con red lenta.
- **`outputHashSalt: huellaCompat()`**. Vercel comparte
  `/_next/static/immutable/*` entre despliegues, y la app instalada los
  guarda por su nombre, que se calcula ANTES de adaptarlos. Mismo nombre =
  mismo contenido: por eso **cada archivo se adapta solo**, con los tokens de
  `HOJAS_DE_TOKENS`, y la huella incluye todo lo que decide el resultado. Un
  archivo nuevo en `lib/compat` se añade a `FUENTES`.
- **Las marcas de `<html>` se reponen** (`MutationObserver`). Un texto
  distinto entre servidor y navegador (una fecha que el antiguo escribe de
  otra forma) hace que React rehaga la página y las borre: sin espacios y
  sin menús.
- **Los precios**: `maximumFractionDigits: 0` con una moneda LANZA un error
  (visto en Chromium 72), y sin los datos de Colombia sale «120.000 COP».
  `antiguo.js` corrige `Intl.NumberFormat`.
- **El QR se cuadra** (`antiguo.js`, por `data-qr`): sin `aspect-ratio`
  (antes de Chrome 88) un `<svg>` con `height: auto` toma el alto de su
  atributo (256 px) y no el de su ancho; la placa del QR del carnet salía
  estirada. Se mide con `getComputedStyle` y no con
  `getBoundingClientRect`: el carnet ampliado entra a escala 0,96.
- **La hora de Colombia se calcula restando 5 horas, nunca con
  `hourCycle`** (se ignora antes de Chrome 73: las 15 se leían como las 3).

⚠️ **Un hijo de un flexbox que cambia de dirección o pasa a rejilla pierde su
propio margen en ese lado** en un navegador sin `gap`: la reserva que deshace
los márgenes del `gap` (`html[data-sin-gap] .x > * + *`) pesa más que
`.x > .hijo`. Si ese margen importa, la clase va dos veces
(`.fila > .acciones.acciones`, en el carnet).

Y al escribir código: **un estado (marcado, elegido) no depende de
`:has()`** —falta en Chrome 104, Firefox 120 e iOS 15.3, y la casilla se
marcaba sin verse—: va con el selector `+` desde el `<input>`
(`toggle.module.css`) o con un `data-*` (`segmented`). `:has()` queda para
adornos. Un aviso («Tu navegador es muy antiguo…») sale solo sin `clamp()`
(antes de Chrome 79) y se cierra por sesión.

**Comprobado** con Chromium 59, 63 y 72 de verdad, a 360 px y sin internet:
22 pantallas en cada uno (públicas, accesos y las vistas previas de los
portales), todas dentro de los 360 px y sin errores, salvo una diferencia de
fecha en el formulario de novedad que React resuelve; el menú, el filtro de
ciudad, abrir un comercio, el formulario de aliados, la hoja «Más», el
calendario y las casillas; las ventanas sin `<dialog>` nativo (simulado en
Chromium 72); 32 de 32 cargas seguidas sin congelarse en el 59 y 18 de 18
con red lenta en los tres. En un Chromium moderno, 66 capturas antes y
después: 55 idénticas, 8 que varían solas (carruseles y tiempos de carga) y
3 accesos con ~250 px de la foto distintos, con las medidas y los degradados
iguales a producción. Cuesta unos 23–28 KB más por página (comprimido).
**Sin probar**: ver «Deuda conocida» #18.

### Nada se sale de su caja en un teléfono de 320 px

Auditoría del 29/10/2026 («hay componentes que están mal en este portal»: el
pie «Descartar / Guardar cambios» de la ficha del comercio se salía). Las
causas, y sus reglas:

- **Una columna de rejilla es `minmax(0, 1fr)`, nunca `1fr` a secas.** `1fr`
  vale `minmax(auto, 1fr)`: la columna no baja de lo que mide su contenido, y
  un desplegable con «Membresía anual · $ 120.000» empujaba el campo 58 px
  fuera. Lo mismo en `grid-auto-columns` y en una rejilla SIN columnas
  declaradas (pon `grid-template-columns: minmax(0, 1fr)`).
- **Un `minmax(260px, 1fr)` en `auto-fill`** se escribe
  `minmax(min(260px, 100%), 1fr)`: en 320 px no caben 260 de mínimo.
- **Los botones no parten su texto** (`white-space: nowrap`): dos botones en
  una fila estrecha van en flex con `flex-wrap`, `min-width: 0` y sin
  columnas fijas; un nombre largo («Añadir otros días con otro horario») se
  acorta en la vista y el largo queda en `aria-label` (empezando por lo
  visible, WCAG 2.5.3).
- **Una palabra larga en un control estrecho** («Administrador» en un
  `SegmentedControl` de dos) pide menos relleno o letra un paso menor, no
  partir la palabra.

**Cómo se comprueba**: `/dev/panel-movil` monta TODOS los formularios y
piezas del panel con datos falsos (`?f=` para uno); se mira a 320, 360, 375,
414 y 1280 px, y se mide —con `getBoundingClientRect`, contra la caja de
CONTENIDO del padre, no contra su borde— que nada pase de su caja ni de la
pantalla. Las páginas de servidor del panel no se pueden montar sin sesión:
lo nuevo que vaya en ellas se lleva a esta vista previa.

### Ninguna consulta pasa de 1000 filas sin darse cuenta

**PostgREST corta CADA respuesta en 1000 filas, en silencio** (revisión de
rendimiento del 11/11/2026: «la página puede hacerse demasiado grande y
Métricas puede ser muy larga»). Métricas sumaba las ventas y las membresías
del periodo con UNA consulta cada una: con un club grande, sus cifras, la
gráfica y los rankings habrían salido cortos sin avisar. Las reglas:

- **Lo que se SUMA o se AGRUPA se lee entero, por lotes**, con
  `leerEnPaginas` (`lib/shared/leer-en-paginas.ts`, probado): de 1000 en
  1000, ordenado por `id` (sin orden, dos lotes repiten o saltan filas), y
  LANZA si la base falla o si pasa de 50.000 filas (a esa escala la cuenta
  la hace la base, con una función). Lo usan Métricas, el detalle de ventas
  de un comercio y la lista de miembros.
- **Lo que se MUESTRA se pide por páginas a la base** (`.range` +
  `count: 'exact'`, `rangoDePagina`), no se trae todo para enseñar 25.
  Así van la Bitácora (de a 25; antes, 200 de una vez y lo anterior no se
  podía ver) y el detalle de ventas de un comercio (de a 10; antes, las 100
  más recientes).
- **Las tablas de Métricas van de a 10** (`POR_PAGINA_METRICAS`): «Membresías
  por empleado», «Ventas por comercio» y «Uso de la membresía» (antes cortada
  en 20). Cada una con su página en la URL (`?pe=`, `?pc=`, `?pu=`) que
  conserva el periodo y las otras dos, y un ancla para que pasar de página
  lleve a SU tabla. Las listas del panel siguen en 25.
- **No se pide una tabla entera para poner nombres**: Métricas pedía TODOS
  los miembros para nombrar 20 filas; ahora solo los de la página que se ve.

### Rápido, y sin quedarse mudo con mala señal

Encargo del 14/12/2026: «que no se vea trabado si no hay conexión o está
lenta; respuesta rápida de cada clic; que las imágenes carguen rápido». Medido
en un teléfono lento (1,6 Mbps, CPU ×4): `/explorar` pasó de 39 s y 6,6 MB de
fotos a 4,4 s y 0,5 MB.

- **Una foto pública se pinta con `foto(url, uso)`**
  (`lib/imagenes/miniatura.ts`, puro y probado): `<img {...foto(url,
  'tarjeta')} />` pide la misma foto reducida y en WebP por `/_next/image`.
  Solo los buckets públicos de comercios y novedades; la foto de un socio y
  los logotipos de otra web pasan sin tocar, y un EDITOR recibe siempre la
  original. Si el optimizador falla, `instrumentation-client.ts` pone la
  original. Los anchos salen de ese archivo (los lee `next.config.ts`).
- **Toda server action llamada desde el navegador va protegida**
  (`lib/shared/accion-segura.ts`): `useActionState(protegerAccion(accion),
  inicial)` en un formulario, `await conRed(() => accion(…))` a mano. Sin red
  antes caía la pantalla entera y se perdía lo escrito; ahora el error va en
  el formulario y los campos se conservan (se anula el vaciado de React).
  **Nunca se reintenta sola**: si la red se corta a medias, el servidor pudo
  guardarlo. La venta dice cómo comprobarlo (las últimas visitas del socio).
  Por eso NO se usa `experimental.useOffline` de Next, que repite las acciones.
- **`AvisoConexion`** (layout raíz, los cuatro portales): píldora «Sin
  conexión a internet» mientras dure, «Conexión lenta. Seguimos cargando…» a
  los 5 s de algo que pidió la persona, y «Ya hay conexión». Sin conexión, un
  enlace a otra página no navega (se perdería la que sí hay) y la píldora se
  sacude. Estado en `lib/shared/conexion.ts`.
- **La barra dorada de navegación está en todo el sitio** (`RouteProgress`, en
  el layout raíz): sale a los 120 ms. Un `<form action>` de un solo botón usa
  `BotonEnviar` (gira) y lleva `data-directo` (no se envía sin conexión).
- **Las fronteras de error usan `retry`, no `reset`**: `reset` solo repinta el
  mismo fallo, sin volver a pedir nada al servidor.
- **El service worker (v4)** pone `public/sin-conexion.html` cuando una página
  no llega o tarda más de 25 s: un archivo que se basta solo y recarga la
  dirección pedida al volver la señal (sustituye a `/offline`). Guarda las
  fotos reducidas (250). Sigue sin guardar HTML con datos.

Sin probar en un teléfono real ni con sesiones reales.

### La sesión no se cierra sola

Reporte del 10/12/2026: «en las aplicaciones, aunque haya iniciado, si me
salgo o pasa un tiempo se cierra la sesión». Dos causas, y sus reglas:

- **Una renovación que llega tarde no borra la sesión** (`lib/auth/sesion-proxy.ts`,
  puro y probado, usado en `lib/supabase/middleware.ts`). Al reabrir la app
  con el token vencido, varias peticiones renuevan a la vez con la misma
  llave; Supabase la gira, una que llega tarde recibe «ya usada» y
  `@supabase/ssr` respondía BORRANDO las cookies, pisando la sesión recién
  renovada. Ahora la respuesta del `proxy` que solo borra la sesión se
  retiene y deja la marca `orum_sesion_fallida` con la hora; solo se borra si
  sigue fallando pasados 15 s (`MARGEN_MS`): entonces la sesión murió de
  verdad. «Cerrar sesión» no pasa por aquí (es una acción del servidor).
- **Y esa primera vez se vuelve a pedir la página** (14/12/2026: «se está
  cerrando la sesión en la aplicación de miembros»). Retenerla no bastaba: la
  petición seguía sin sesión por dentro y el portal enseñaba la pantalla de
  entrar. El `proxy` redirige un GET a su MISMA dirección (307), una sola vez
  (`decision.primera`): el teléfono vuelve con las llaves que la otra petición
  acaba de guardar.
- **«Cerrar sesión» cierra SOLO ese equipo** (14/12/2026). `signOut()` sin
  argumentos es GLOBAL en Supabase: salir en el ordenador sacaba al socio de
  la app del teléfono, hasta una hora después (y una caja a las demás cajas
  del comercio). Todo `signOut` lleva `SOLO_ESTE_EQUIPO`
  (`lib/auth/cierre-sesion.ts`).
- **No poder comprobar la sesión no es «no hay sesión»** (`leerPerfilActual`,
  `lib/auth/auth.ts`). Un tropiezo de red o de Auth (5xx, 429, `fetch` que no
  llegó) se reintenta una vez; si sigue, `requireRolMiembro`,
  `requireRolComercio` y `requireRol` LANZAN (pantalla de error con
  «Reintentar») en vez de mandar a la entrada o dar 404. `getPerfilActual`
  sigue devolviendo `null` en los dos casos, para quien no necesita
  distinguirlos. **No envuelvas esa lectura en `try/catch`**: se tragaba la
  señal de Next que marca las páginas como dinámicas.
- Las cookies de la sesión duran 400 días (lo pone `@supabase/ssr`). Si aun
  así se cierra, mira en Supabase → Authentication → Sessions que «Time-box
  user sessions» e «Inactivity timeout» estén apagados.
- Los avisos de beneficios NO dependen de la sesión: la suscripción vive en
  el servidor. Solo «Cerrar sesión» a propósito la borra.

Sin probar con una sesión real en un teléfono: se comprobó en local con una
sesión falsa y vencida que el primer fallo no borra y el de pasados 15 s sí.

### Fechas

Dos casos distintos, y confundirlos desplaza un día:

- **`timestamptz` de la base** (`fecha_hora`): formatear en `America/Bogota`.
- **`'YYYY-MM-DD'` civil** (`fecha_fin`, rangos de filtro): construir con `Date.UTC(...)`
  y formatear en **`timeZone: 'UTC'`**. Leerla en Bogotá (UTC−5) la retrasa al día
  anterior; el carnet llegó a anunciar el vencimiento un día antes de tiempo.

Y al **consultar** un rango contra una columna `timestamptz`, nunca una cadena suelta:

```ts
.gte('fecha_hora', inicioDiaBogota(desde))   // NO `${desde} 00:00:00`
.lte('fecha_hora', finDiaBogota(hasta))      // src/lib/shared/fecha.ts
```

Sin offset explícito Postgres la interpreta en la zona de la sesión (UTC), y todo lo
ocurrido después de las **7pm hora Colombia** cae en el día siguiente y desaparece del
filtro. No falla ruidosamente: devuelve menos filas. Estuvo vivo en seis sitios.

---

## Accesibilidad: mínimos no negociables

- Contraste AA en todo texto (4.5:1; 3:1 en texto grande). Auditado: 0 fallos.
- `:focus-visible` visible en todo interactivo.
- Objetivos táctiles ≥44px. **Lo que se ve y lo que se toca son cosas distintas**: si
  el control debe verse pequeño (el ojo de la contraseña, el botón de copiar), amplía
  el área con un `::after` centrado de `var(--tap-min)` en vez de agrandar el botón.
  Para filas anchas —menús, interruptores— sube el `min-height` bajo
  `@media (pointer: coarse)`: en escritorio la densidad es una virtud.
- **Un botón dentro de un campo no debe robarle el foco.** `onPointerDown` con
  `preventDefault`. Sin eso, en un móvil el teclado se cierra al tocarlo y parece que
  el control está roto.
- **Nunca `tabIndex={-1}` en algo accionable.** No lo "mueve al final" del orden de
  tabulación: lo saca por completo. El ojo de la contraseña estuvo así, y con teclado
  no había forma de revelarla.
- Un `<h1>` por pantalla, sin saltos de nivel.
- Un avatar junto a un nombre visible va `decorativo` (si no, el lector lo repite).

---

## Antes de dar algo por hecho

```bash
pnpm exec tsc --noEmit && pnpm exec eslint . && pnpm test && pnpm build
```

**`next lint` ya no existe en Next 16.** El comando es `pnpm exec eslint .` —el
script `lint` de `package.json` ya apunta a `eslint`, pero sin la ruta no
recorre el proyecto entero, así que el `.` no es opcional—.

Si `pnpm` no está en el `PATH` (es el caso en la máquina de desarrollo actual),
los cuatro binarios se invocan desde `node_modules`:

```powershell
.\node_modules\.bin\tsc.cmd --noEmit
.\node_modules\.bin\eslint.cmd .
.\node_modules\.bin\vitest.cmd run --reporter=dot
.\node_modules\.bin\next.cmd build
```

Y **míralo renderizado**. En esta sesión, medir con `getComputedStyle` durante una
transición dio tres diagnósticos falsos seguidos: en una pestaña que el navegador no
pinta, las transiciones no avanzan y siempre se lee el valor inicial. Una captura
fuerza el pintado; una medición, no.

## Configuración de herramientas

`.claude/settings.json` **se comparte con todo el equipo**, así que no puede contener
rutas de una máquina concreta. Los hooks invocan `graphify` por nombre, resolviéndolo
desde el `PATH`; antes apuntaban a `C:/Users/<usuario>/.local/bin/graphify.EXE`, que
solo existía en un portátil y fallaba en cualquier otro clon del repositorio.

Lo que sea propio de tu máquina va en **`.claude/settings.local.json`**, que está en
`.gitignore`. Es la convención de Claude Code: `settings.json` compartido,
`settings.local.json` personal.

---

## Requisitos de entorno

Node **≥22.13** (declarado en `.nvmrc` y `engines`). pnpm 11 usa `node:sqlite`, que no
existe antes. Con Node 20 el instalador falla con `No such built-in module`.

---

## Deuda conocida

1. ~~Las transiciones de elemento compartido entre lista y ficha están
   habilitadas pero sin aplicar.~~ **Cerrado (M5)**: el par rejilla ↔ ficha ya
   las lleva. Queda **sin verificar en navegador**: esta máquina no pinta.
   Y un dato incómodo de recordar: en Next 16.2.11 la bandera
   `experimental.viewTransition` **no hace nada** —solo existe en el esquema de
   configuración—. Lo que hace que funcione es que Next vendoriza un React
   canary que ya exporta `ViewTransition`. No la quites sin comprobarlo, pero
   tampoco cuentes con ella.
2. Sin pruebas automatizadas de interfaz.
3. Sin verificar en dispositivo real: vista móvil, gestos de la hoja, instalación
   de la PWA y Core Web Vitals. La automatización de navegador de esta máquina
   **no consigue redimensionar la ventana** — no lo intentes, ya falló cinco veces;
   pide al usuario una captura o usa un dispositivo real.
4. El Portal de Miembros solo se ha visto en su pantalla de acceso: el resto exige un
   miembro con membresía vigente y esas credenciales no están disponibles aquí.
   Lo mismo la **Herramienta de Comercios**: su rediseño del 04/10/2026 se miró
   en una vista previa local con datos de ejemplo (1366, 820 y 390 px), no con
   una sesión de comercio real. Falta verlo en producción y en la caja: el
   escaneo con cámara, una venta de punta a punta y un comercio con logotipo.
   Tampoco se ha guardado de verdad una imagen desde «Mi negocio»: la vista
   previa probó la rejilla, el editor y que al guardar se exporta y se llama
   a la acción, pero sin sesión de comercio la acción redirige al acceso.
   El **Panel de Administración** rediseñado (04/10/2026) tampoco se ha visto
   con sesión: se miró en `/dev/shell` (1366, 1024, 820, 768 y 390 px) con
   datos falsos. Las pantallas de cada sección heredan el cromo, los tokens y
   el titular nuevo, pero no se han recorrido una a una.
   Y **instalar la app del comercio en un teléfono real** (Android e iPhone):
   se comprobó que `/comercios` enlaza su manifiesto y que este se sirve bien,
   no que el sistema la instale y abra en `/comercios`.
5. **La v6 solo se ha visto en el Portal Público** (landing y `/explorar`,
   24/09/2026, en el navegador del panel, a 1280px y emulando 390px). El resto
   de portales sigue sin mirarse: entraron por tokens, `tsc`, `eslint`, las
   pruebas y `next build` pasan, y los pares de contraste están calculados con
   la fórmula WCAG 2.1 desde los hex. En esta máquina las capturas con la
   página desplazada salen corridas; se mide con `getBoundingClientRect` o se
   agranda el viewport para capturar sin desplazar. Lo que hay que juzgar a ojo de la v6 está
   listado en
   [`.claude/docs/log/v6-crema-oro.md`](.claude/docs/log/v6-crema-oro.md) §8;
   el historial de la v5 sigue en
   [`.claude/docs/log/v5-negro-oro.md`](.claude/docs/log/v5-negro-oro.md).
6. ~~Los tokens `--cacao-*` se llamaban así y eran NEGROS.~~ **Cerrado el
   16/10/2026**: los tres crudos son `--negro-900/800/700` y los semánticos
   `--franja-bg|surface|hover|fg|fg-2|fg-3|brand|edge|scheme`; la clase
   `.tonoCacao` es `.tonoNegro` y `<Section tono="cacao">` es `tono="negro"`.
   Renombrado mecánico, sin cambio de valor. Los registros históricos de
   `.claude/docs/log/` conservan el nombre viejo a propósito.
7. ~~En tema oscuro `--border` reprobaba WCAG 1.4.11 en el borde de los
   controles.~~ **Cerrado**: existe `--border-control`, separado de `--border`.
   En claro vale lo mismo; en oscuro sube a `--n-500` (3,19:1 sobre la tarjeta,
   3,58 sobre el fondo, 3,39 sobre la banda). Lo usan `Input`/`Select`/
   `Textarea`, `Checkbox`/`Radio`, `SegmentedControl` y `Button secondary`. Un
   control de entrada nuevo **pide `--border-control`, no `--border`**.
8. ~~Tres copias a mano de la paleta seguían en los colores de la v4.~~
   **Cerrado desde la v5, y verificado que sigue cerrado en la v6**:
   `manifest.ts` (hoy `lib/shared/manifiesto-app.ts`) fija su color a propósito al del TEMA OSCURO (es lo que se ve
   en la pantalla de arranque antes de resolver la preferencia real), que no
   cambió con la v6, así que no necesitó tocarse. Los iconos ya no son
   copias de la paleta: desde el 29/09/2026 son PNG del monograma DORADO del
   cliente, sin fondo (`src/app/icon.png`, `favicon.ico`, `apple-icon.png`,
   `public/icons/orum-*.png`), generados desde
   `src/components/ui/marca/monograma.png`. Si cambia el monograma, se
   regeneran desde ahí. Si la paleta vuelve
   a cambiar, revisar los tres a mano — ninguno puede leer una variable CSS.
9. ~~`--cacao-bg` en tema claro mapeaba a un marfil claro en vez de negro,
   contradiciendo `CLAUDE.md`.~~ **Cerrado en la v6**: era un bloque de
   `globals.css` con un comentario sin versión que citaba un encargo posterior
   nunca recogido aquí. Confirmado con el propietario, corregido. Detalle en
   `.claude/docs/log/v6-crema-oro.md` §3.
10. ~~Los comentarios de los módulos que consumen `--font-display` citaban
    «Fraunces».~~ **Cerrado**: ya no queda ninguna mención a Fraunces en
    `src/` salvo la histórica de `layout.tsx` («desde que la v5 retiró a
    Fraunces»), que es correcta.
11. **Falta una Content-Security-Policy completa.** `next.config.ts` solo
    manda `frame-ancestors 'none'` (anti-clickjacking); no limita qué
    scripts, imágenes o conexiones puede cargar la página, así que no frena
    un XSS si algún día se cuela. Se dejó fuera a propósito: Next inyecta
    scripts en línea y una CSP estricta rompe la aplicación en producción
    sin avisar en desarrollo (anotado el 13/10/2026 tras la auditoría de la
    publicidad). Cómo hacerla:
    - **Con nonces**, generados por petición en `proxy.ts`. Cuesta que las
      páginas pasen a dinámicas (se pierde caché estática), así que se mide
      antes y después.
    - **Empezar en `Content-Security-Policy-Report-Only`**: no bloquea nada,
      solo registra qué se habría bloqueado, y la lista se ajusta con tráfico
      real antes de activarla.
    - **Lo que tiene que permitir**: imágenes del bucket de Supabase **y**
      de dominios externos (la columna de logos admite URLs de la web del
      comercio), la cámara del escáner QR (`camera=(self)`), Cloudflare
      Turnstile en los logins y las fuentes de `next/font` (locales).
    - Se prueba **desplegada**, en los cuatro portales y en los logins, no
      solo en `pnpm dev`.
13. **Las columnas `comercios.categoria_id` / `subcategoria_id` están en
    desuso** desde el 21/10/2026 (varias categorías por comercio): solo
    guardan una copia de la primera fila. Se retiran en una migración aparte
    cuando todo esté probado en producción. Tampoco se han probado las
    categorías múltiples con sesiones reales (alta y edición desde el panel,
    ficha del socio con su sesión).
12. **Las reseñas no se han probado de punta a punta con sesiones reales.**
    Crear, editar y borrar del socio, responder del comercio y moderar del
    admin se verificaron con datos falsos (`/dev/resenas*`), el script SQL de
    verificación y lectura de código; falta recorrerlo con un socio, un
    comercio y un admin reales.
15. **Las franjas horarias de las promociones no se han probado con sesión
    real** (28/10/2026). Se miraron en `/dev/beneficios` (1024 y 375 px) con
    datos falsos; falta aplicar la migración `20261028120000`, guardar una
    promoción con franjas desde el panel, verla en la ficha del socio y
    cobrarla en la caja dentro y fuera de su franja.
19. **Los permisos del empleado (04/12/2026) no se han probado con una
    sesión de empleado real**: se miraron en `/dev/shell` y
    `/dev/panel-movil` con datos falsos, y se comprobó que sin sesión las
    rutas nuevas dan 404 y la acción de buscar niega el permiso. Falta
    entrar como empleado, registrar, renovar por número, ver «Mis ventas» y
    comprobar que `/OrumAdminLogin/miembros` le da 404. ⚠️ **La BASE sí
    dejaba a su sesión leer y escribir miembros por fuera del panel**
    (comprobado el 04/12/2026: las políticas de `miembros`, `membresias`,
    `ventas`, `perfiles` y `empleados` usaban `es_admin()`, que incluye al
    empleado). Lo cierra
    `supabase/migrations/20261204120000_datos_miembros_solo_super_admin.sql`
    (también favoritos, reseñas, la foto del socio y `comercios_mas_usados`),
    que SE APLICA A MANO; hasta entonces sigue abierto. Comprobación, antes
    y después: `supabase/verificacion/permisos_empleado_verificacion.sql`
    (su última consulta tiene que salir vacía). **Una política nueva sobre
    datos de socios usa `es_super_admin()`, nunca `es_admin()` ni
    `es_administracion()`.**
20. **Los avisos de beneficios (09/12/2026) no se han probado en un
    teléfono real** ni con sesión: falta aplicar la migración
    `20261209120000`, crear las llaves VAPID y `CRON_SECRET` en Vercel,
    encender `AVISOS_MODO=piloto` con unos pocos carnets (primero con
    `AVISOS_EN_SECO=1`), y comprobar en un iPhone con la app instalada
    (iOS 16.4+) y en un Android que la tarjeta pregunta, que el permiso sale,
    que el de prueba llega y que tocarlo abre la ficha. Se miró en
    `/dev/avisos` (1280 y 375 px) con datos falsos y el catálogo real.
18. **Los navegadores antiguos no se han probado en un teléfono real**
    (01/12/2026), ni con sesión: entrar, vender en la caja, guardar en el
    panel y escanear con la cámara. Tampoco en un iPhone antiguo (Safari 12
    a 15): sus ventanas se simularon en Chromium. ⚠️ **La verificación
    anti-robots de los accesos (Cloudflare Turnstile) no se pudo comprobar**
    en un navegador de 2017: la carga Cloudflare y las pruebas iban sin
    internet. Si no lo admite, ahí NO SE PUEDE iniciar sesión aunque la
    pantalla se vea bien; por eso el aviso nombra el inicio de sesión. No se
    quita la verificación para arreglarlo.
16. **La visibilidad por portal no se ha probado con sesión real**
    (07/11/2026). Se miró en `/dev/panel-movil?f=visibilidad` y el
    formulario de alta con datos falsos; falta aplicar la migración
    `20261107120000`, ocultar un comercio desde su ficha y comprobar que
    desaparece de la portada, del directorio y del Inicio del socio (y que
    su ficha da «no disponible»), y mirar la lista con las columnas nuevas
    a 1366 y 390 px.
14. **Los horarios de sucursal no se han probado con sesión real.** El editor
    y la ficha se miraron en `/dev/horarios` (~490 px) con datos falsos; falta
    guardar un horario de verdad desde el panel, verlo en la ficha pública y
    en la del socio, y mirarlo a 1366 y 820 px. La migración
    `20261024120000_sucursal_horarios.sql` se aplica a mano: hasta entonces
    el código se comporta como «sin horarios».
