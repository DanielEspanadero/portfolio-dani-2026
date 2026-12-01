# Design system — portfolio-dani-2026

Sincronizado desde las fuentes del proyecto para T1 / S5 de `odd/tasks/data-structure-presentation.md`. Inventario observado, no propuesta de un sistema nuevo. Las presentaciones existentes no se modifican.

## Fuentes leídas

| Namespace | Fuente | Qué aporta |
| --- | --- | --- |
| sitio | `src/styles/tokens.css` | Color, tipografía, contenedores, radios y sombra globales. |
| patrones-diseno | `src/presentations/patrones-diseno/deck.css` | Dirección fucsia cinética, fuentes embebidas, escala, retículas y player. |
| odd | `src/presentations/odd/deck.css` | Dirección Filament, serif editorial, fucsia y fuentes embebidas. |
| software-factory | `src/presentations/software-factory/deck.css` | Dirección Blueprint, cian/ámbar, diagramas y anotaciones. |
| sdd | `src/presentations/sdd/deck.css` | Registros anteriores verificados: paleta, fuentes y escenario Neo-grid. |

Los nombres originales se conservan en las tablas. Cada sección identifica su namespace y ruta: `--bg`, `--panel`, `--muted`, `--sans`, `--mono`, `--stage-bg`, `--paper`, `--ink`, `--line` y `--font-display` no son contratos compartidos. Nunca mezclar raíces de decks ni interpretar un nombre repetido como un valor global.

## Color — sitio

Fuente de todas las filas: `src/styles/tokens.css`, `:root`.

| Token | Valor | Uso |
| --- | --- | --- |
| `--color-bg` | `#05070d` | Fondo base. |
| `--color-bg-soft` | `#090e19` | Fondo alterno. |
| `--color-surface` | `#0d1322` | Tarjetas. |
| `--color-surface-strong` | `#121b2d` | Superficie elevada. |
| `--color-text` | `#f8fafc` | Texto principal. |
| `--color-text-muted` | `#9ba8bd` | Texto secundario. |
| `--color-border` | `rgba(148, 163, 184, 0.18)` | Bordes. |
| `--color-primary` | `#34d399` | Acento verde. |
| `--color-primary-soft` | `rgba(52, 211, 153, 0.14)` | Acento de superficie. |
| `--color-accent` | `#a7f3d0` | Acento claro. |
| `--color-warm` | `#f8c77e` | Acento cálido. |

## Color — patrones-diseno

Fuente de todas las filas: `src/presentations/patrones-diseno/deck.css`, primer `:root` (pantalla).

| Token | Valor | Uso |
| --- | --- | --- |
| `--bg` | `#08060b` | Fondo de diapositiva. |
| `--panel` | `#0e0a12` | Superficie base y skip-link. |
| `--text` | `#fdf6fa` | Texto principal. |
| `--muted` | `#b9a6b2` | Notas y etiquetas secundarias. |
| `--accent` | `#ff2a85` | Acento fucsia. |
| `--accent-dim` | `#b81e6e` | Selección y acento profundo. |
| `--accent-soft` | `rgba(255, 42, 133, .14)` | Resultados y etiquetas. |
| `--accent-line` | `rgba(255, 42, 133, .34)` | Filetes y bordes de código. |
| `--warm` | `#ffa8c8` | Cierre de concepto y código inline. |
| `--green` | `#9ae1bd` | Strings en código. |
| `--border` | `rgba(255, 255, 255, .1)` | Separadores. |
| `--border-strong` | `rgba(255, 255, 255, .18)` | Declarado; no confundir con `--border`. |

Valores literales observados en la misma fuente (no nuevos tokens): `#0a0710` para barras del player, `#0c0810` para índice, `#dcc7d3` para el último párrafo de concepto, `rgba(14, 10, 18, .82)` para `pre` y libro, `#ffc7dc` para salida. Resaltado: keywords `#ff7ab3`, tipos `#cfe0ea`, comentarios `#93828e`, números/literales `#ffc27a`, anotaciones `#ffa8c8`, strings `var(--green)`.

Los antiguos registros cian `#79dded`, fondos `#080d15`/`#101b29`, selección `#24536c` y borde `#47756c` estaban obsoletos y no pertenecen al sistema actual de Patrones.

## Color — odd

Fuente de todas las filas: `src/presentations/odd/deck.css`, `:root`.

| Token | Valor | Uso |
| --- | --- | --- |
| `--stage-bg` | `#07040a` | Fondo del escenario. |
| `--bg` | `#07040a` | Fondo de diapositiva; token distinto aunque coincida. |
| `--ink` | `#fbf6fa` | Texto principal. |
| `--ink-soft` | `#d6cbdc` | Prosa. |
| `--muted` | `#9a8fa4` | Anotaciones. |
| `--fuchsia` | `#ff2a85` | Acento. |
| `--magenta` | `#b81e6e` | Acento profundo. |
| `--fuchsia-soft` | `rgba(255, 42, 133, .1)` | Superficie de acento. |
| `--line` | `rgba(255, 255, 255, .1)` | Filetes. |
| `--line-strong` | `rgba(255, 255, 255, .18)` | Controles. |
| `--panel` | `rgba(255, 255, 255, .035)` | Tarjetas y polos. |

## Color — software-factory

Fuente de todas las filas: `src/presentations/software-factory/deck.css`, `:root`.

| Token | Valor | Uso |
| --- | --- | --- |
| `--stage-bg` | `#101719` | Fondo declarado del escenario. |
| `--slide-bg` | `#172127` | Fondo declarado de diapositiva. |
| `--paper` | `#e9eeeb` | Texto, no fondo: colisión semántica con SDD. |
| `--cyan` | `#94c9d2` | Rutas y estaciones. |
| `--amber` | `#ffc36a` | Excepciones, puertas y foco. |

Literales de la misma fuente: retícula `#87c6d00c` con paso `48px`, borde de controles `#819da5`, detalle mono `#b3ced4`, lead `#c4d7da`, anotación `.plain` `#a9c3c9` con borde `#6e919b`, riesgo `#efb1a8` sobre `#382b2b`. No se elevan a tokens.

## Color — sdd (registros retenidos y verificados)

Fuente de todas las filas: `src/presentations/sdd/deck.css`, `:root`.

| Token | Valor | Uso |
| --- | --- | --- |
| `--stage-bg` | `#070809` | Escenario. |
| `--bg` | `#0e0f12` | Diapositiva. |
| `--paper` | `#16181d` | Superficie (no texto como en software-factory). |
| `--panel-alt` | `#1f2229` | Superficie alternativa declarada. |
| `--ink` | `#f0f2f5` | Texto. |
| `--line` | `#2e323b` | Bordes. |
| `--pink` | `#ff2a85` | Acento. |
| `--pink-glow` | `rgba(255, 42, 133, 0.18)` | Superficie de acento. |
| `--muted` | `#9aa0a6` | Texto secundario. |

## Tipografía — sitio

Fuente de todas las filas: `src/styles/tokens.css`.

| Token | Valor | Uso |
| --- | --- | --- |
| `--font-sans` | `Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` | Texto. |
| `--font-display` | `"Syne", ui-sans-serif, system-ui, sans-serif` | Display. |
| `--font-mono` | `"SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace` | Código. |

## Tipografía — patrones-diseno

Fuente de todas las filas: `src/presentations/patrones-diseno/deck.css`.

| Token | Valor | Uso |
| --- | --- | --- |
| `--sans` | `'Instrument Sans', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` | Texto y titulares. |
| `--mono` | `'JetBrains Mono', ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", Menlo, monospace` | Rótulos y código. |

La fuente embebe Instrument Sans y JetBrains Mono, normales, peso 400–700, en WOFF2 con `font-display: block`; comentario SIL OFL 1.1. No embebe Instrument Serif. Ya no es un deck basado solo en `system-ui`.

## Tipografía — odd

Fuente de todas las filas: `src/presentations/odd/deck.css`.

| Token | Valor | Uso |
| --- | --- | --- |
| `--serif` | `'Instrument Serif', Georgia, 'Times New Roman', serif` | Titulares, definiciones, citas. |
| `--sans` | `'Instrument Sans', ui-sans-serif, system-ui, sans-serif` | Prosa. |
| `--mono` | `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` | Anotaciones. |

Embebe Instrument Serif normal e itálica (400), Instrument Sans y JetBrains Mono normales (400–700), en WOFF2, `font-display: block`, comentario SIL OFL 1.1.

## Tipografía — sdd

Fuente de todas las filas: `src/presentations/sdd/deck.css`.

| Token | Valor | Uso |
| --- | --- | --- |
| `--font-display` | `'Space Grotesk', -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` | Display y texto. |
| `--font-mono` | `'JetBrains Mono', ui-monospace, SFMono-Regular, monospace` | Código. |

Fuentes embebidas: Space Grotesk (300–700) y JetBrains Mono (300–800), normales, `font-display: block`. Corrección del registro anterior: los data URI son `font/ttf` y declaran `format('truetype')`, no WOFF2.

Software-factory declara familias directamente, sin tokens tipográficos ni `@font-face` en `src/presentations/software-factory/deck.css`: `'Instrument Sans', sans-serif` en body; `'JetBrains Mono', monospace` en rótulos/código; `'Instrument Serif'` en lead de portada, citas y taller. Este archivo por sí solo no demuestra cómo se cargan esas fuentes.

## Divergencia entre decks y política del tablero

Ninguno de los cuatro CSS de deck importa `src/styles/tokens.css`. Comparten algunos valores pero no una raíz unificada. ODD y Patrones comparten fucsia, no escala ni serif. SDD usa Space Grotesk. Software-factory mantiene cian/ámbar y retícula Blueprint.

`design/system.html` representa cada namespace por separado y documenta familias originales como texto. Renderiza exclusivamente con sus fallbacks de sistema: sans con `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`, serif con `Georgia, 'Times New Roman', serif`, mono con `ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", Menlo, monospace`. No copia payloads, no descarga fuentes y no promete fidelidad de métricas a las familias embebidas. Los tamaños de las muestras compactas no sustituyen la escala original.

## Escalas observadas (no tokens)

Todos los tamaños siguientes son de pantalla; cada fila cita su fuente. El tablero los etiqueta y reduce algunas muestras explícitamente para comparación.

| Namespace / selector | Tamaño / línea | Fuente |
| --- | --- | --- |
| patrones / `[data-slide]` | `30px / 1.45` | `src/presentations/patrones-diseno/deck.css` |
| patrones / `h1` | `116px / .94`, tracking `-.055em` | `src/presentations/patrones-diseno/deck.css` |
| patrones / `.cover h1` | `172px / .86`, tracking `-.058em` | `src/presentations/patrones-diseno/deck.css` |
| patrones / `h2` | `70px / 1.02`, tracking `-.045em`; span `.58em` | `src/presentations/patrones-diseno/deck.css` |
| patrones / `h3` | `16px / 1.2`, mono, tracking `.22em` | `src/presentations/patrones-diseno/deck.css` |
| patrones / `.lead` | `42px / 1.3`, max `1550px` | `src/presentations/patrones-diseno/deck.css` |
| patrones / `.note` | `24px / 1.5`; en code-grid `21px` | `src/presentations/patrones-diseno/deck.css` |
| patrones / `.eyebrow` | `17px / 1.3`, mono, tracking `.24em` | `src/presentations/patrones-diseno/deck.css` |
| patrones / `pre` | `22px / 1.46`, tab-size `2` | `src/presentations/patrones-diseno/deck.css` |
| patrones / `pre.result` | `25px`, hereda línea `1.46` | `src/presentations/patrones-diseno/deck.css` |
| patrones / `dt`, `dd` | `19px` mono / `26px` | `src/presentations/patrones-diseno/deck.css` |
| odd / `h1`, `h2`, `h3` | `184px / .88`, `92px / 1.02`, `44px / 1.12`, serif | `src/presentations/odd/deck.css` |
| odd / `.cover h1 .acronym` | `340px / .8`; subtítulo itálico `78px / 1` | `src/presentations/odd/deck.css` |
| odd / prosa, `.lede`, `.eyebrow` | `28px / 1.5`, `36px / 1.42`, `15px` mono | `src/presentations/odd/deck.css` |
| software-factory / `h1`, `.slide h2` | `88px / 1.04`, peso `650`, tracking `-3px` | `src/presentations/software-factory/deck.css` |
| software-factory / `.kind-hero h1` | `96px / .98`, tracking `-4px` | `src/presentations/software-factory/deck.css` |
| software-factory / `.lead`, `.plain` | `36px / 1.3`, `29px / 1.32` | `src/presentations/software-factory/deck.css` |
| software-factory / `.eyebrow`, `.code-panel` | `23px` mono, `28px / 1.5` mono | `src/presentations/software-factory/deck.css` |
| sdd / `h1`, `h2`, `h3` | `110px / .98`, `64px / 1.05`, `32px / 1.1` | `src/presentations/sdd/deck.css` |
| sdd / prosa, `pre` | `26px / 1.45`, `24px / 1.5` | `src/presentations/sdd/deck.css` |

## Espaciado y layout — sitio

Fuente de todas las filas: `src/styles/tokens.css`.

| Token | Valor | Uso |
| --- | --- | --- |
| `--container` | `1180px` | Ancho de contenido. |
| `--container-gutter` | `clamp(1.5rem, 5vw, 2.25rem)` | Margen lateral fluido. |
| `--section-space` | `clamp(4rem, 8vw, 6rem)` | Separación de sección. |
| `--section-space-sm` | `clamp(3rem, 7vw, 4.5rem)` | Separación compacta. |

## Radios y sombras — sitio

Fuente de todas las filas: `src/styles/tokens.css`.

| Token | Valor | Uso |
| --- | --- | --- |
| `--radius-sm` | `0.75rem` | Radio pequeño. |
| `--radius-md` | `1rem` | Radio medio. |
| `--radius-lg` | `1.5rem` | Radio grande. |
| `--shadow-soft` | `0 24px 80px rgba(0, 0, 0, 0.28)` | Elevación suave. |

## Reglas de componentes y layout — patrones-diseno

Fuente: `src/presentations/patrones-diseno/deck.css`.

- **Diapositiva**: `[data-slide]`, flujo legible sin player y mejora `.deck-ready`. Los selectores de CSS no prueban por sí solos todos los atributos de contenido ni una pareja de diapositivas por cada patrón GoF; no se registran esas convenciones como tokens verificados.
- **Escenario**: `1920 × 1080`; padding de flujo `64px 72px`, padding interactivo `76px 96px 60px`. Retículas ocupan el alto restante con `flex: 1`.
- **Conceptos**: `.grid` y `.concept-grid`, dos columnas `minmax(0, 1fr)`, gap `0 72px`. Artículos con borde superior y padding `32px 0 28px`. El último ocupa todas las columnas, borde `--accent-line`, h3 `--warm` y párrafo `#dcc7d3`. `.concept-pilot` anula ese span final.
- **Código**: `.code-grid` usa `1.92fr / 1fr`, gap `56px`; `pre` con radio `16px`, borde `--accent-line`, fondo `rgba(14, 10, 18, .82)`, padding `20px 28px 20px 22px`, scroll horizontal y filete lateral. Sombra `0 30px 90px rgba(255, 42, 133, .1), inset 0 1px 0 rgba(255, 255, 255, .05)`.
- **Salida**: `pre.result` conserva borde, fondo `--accent-soft`, texto `#ffc7dc`, padding `16px 22px`, sombra `0 18px 60px rgba(255, 42, 133, .16)`; no es verde ni transparente.
- **Player**: botones/select/marca con radio `999px`; índice `20px`, enlaces `10px`. Foco fucsia `3px`, offset `4px`.
- **Adaptación**: breakpoint de lectura `1000px`, columnas únicas, texto base `18px`, `pre` `14px` y radio `12px`; no escalar el escenario fijo en ese modo.
- **Movimiento e impresión**: reduce apaga animaciones/transiciones y scroll animado; print cambia a tinta sobre papel. Su `:root` de impresión redefine nueve colores y no sustituye la paleta de pantalla.

## Reglas de componentes — odd, software-factory y sdd

- **ODD**, `src/presentations/odd/deck.css`: escenario `1920 × 1080`, padding `132px`, gap `26px`. `.card` con radio `16px`, padding `34px 36px`, borde `--line`, fondo `--panel`; `.callout` radio `12px`, borde izquierdo fucsia `5px`. Titulares serif y rótulos mono. Revelados manuales `[data-step]`; reduced-motion desactiva animación y acorta transición. Print conserva color y tamaño fijo.
- **Software-factory**, `src/presentations/software-factory/deck.css`: geometría centrada por margen `-540px 0 0 -960px` y retícula `48px`; encabezado a `120px` de los laterales y `66px` del techo; composición `top: 430px`, `height: 480px`. `.plain` explica jerga con borde izquierdo `4px`. Estaciones y conectores mantienen geometría reservada; tabla de límites alineada; `.code-panel` texto literal con wrap. Controles mínimo `44 × 44px`, radio `4px`, foco ámbar `3px`; diálogo radio `6px`. Movimiento reducido anula animaciones y transiciones; lectura sin JS usa flujo visible. El CSS utiliza variables de conteo `--count` y `--i` como parámetros de instancia, no tokens de raíz.
- **SDD**, `src/presentations/sdd/deck.css`: escenario `1920 × 1080`, padding `64px 80px`, gap `24px`, bordes `2px --line`; tarjetas `.card` con padding `28px 32px`, sin radio declarado. H2 con borde izquierdo rosa `14px`; pre con scroll horizontal y wrap. Reduced-motion reduce duración a `0.01ms`; print pasa a blanco/negro.

## Conteo y comprobación de sincronización

Se cuentan declaraciones únicas del primer `:root` de pantalla de cada fuente, no literales de selectores, parámetros de instancia ni overrides de print. Son **66 tokens**:

| Namespace | Color | Tipografía | Layout | Radio | Sombra | Total |
| --- | --- | --- | --- | --- | --- | --- |
| sitio | 11 | 3 | 4 | 3 | 1 | 22 |
| patrones-diseno | 12 | 2 | 0 | 0 | 0 | 14 |
| odd | 11 | 3 | 0 | 0 | 0 | 14 |
| software-factory | 5 | 0 | 0 | 0 | 0 | 5 |
| sdd | 9 | 2 | 0 | 0 | 0 | 11 |
| Total | 48 | 10 | 4 | 3 | 1 | 66 |

Self-check del tablero: paletas renderizadas desde estas raíces, colores literales de componentes trazados a sus selectores, familias renderizadas solo con fallbacks documentados. Swatches translúcidos y bordes se muestran como muestras, no como colores recomendados para texto. Tablero estático sin JS, fuentes, imágenes ni red; ancho objetivo `1440px` con reflow estrecho. Las escalas originales son etiquetas de referencia, no medidas de la miniatura. No se ha hecho build ni se ha verificado visualmente en navegador durante esta sincronización.
