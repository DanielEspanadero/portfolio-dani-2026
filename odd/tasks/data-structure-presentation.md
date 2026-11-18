# Data structures presentation
Create an educational presentation at `/presentaciones/data-structure`. Branch: feat/data-structure-presentation (from dev); delivery: ask-on-risk, no publishing.
Checks: structural and browser checks where available; no build (project policy). Forecast: 900–1400 authored changed lines across design, content, route and checks; separate design/content/integration work units.

## Specs
S1. User request: «Buenas, quiero crear una nueva presentación animada y pulida que explique detalladamente todas las estructuras de datos. Quiero que sea en esta ruta: /presentaciones/data-structure».
S2. Audience: «Principiantes».
S3. Usage: «Para explicar en vivo o grabar».
S4. Scope: «Fundamentos y estructuras habituales». Accepted option covers arrays, linked lists, stacks, queues, hash tables, trees, heaps and graphs; operations, complexity and uses.
S5. Design reference: «Sí, sincronizar primero (recomendado)». Synchronize design/system.md and design/system.html from current sources without editing existing presentations.

## Tasks
- T1 | S5 | gentle-ai-worker | done | Synchronized design/system.md and design/system.html; 66 exact tokens and 48 swatches structurally verified; no production sources changed; commit pending.
- T2 | S1–S4 | gentle-ai-worker | blocked | Three artboards and manifest created and checked; canvas opened; awaiting human visual direction choice; commit pending.
- T3 | S1–S4 | gentle-ai-worker (three sequential units) | in_progress | Hybrid Órbita digital + Mapa estructural diagrams; unit 1 foundation + arrays + linked lists under way.
- T4 | S1–S4 | gentle-ai-worker unit 2 | pending | Stacks, queues, hash tables.
- T5 | S1–S4 | gentle-ai-worker unit 3 | pending | Trees, heaps, graphs, closing, decks index card and download route.
- T6 | S1–S5 | inline + gentle-ai-verify only for a named high risk | pending | Functional and visual checks, evidence, commits.

## Log
L1. Original request: «Buenas, quiero crear una nueva presentación animada y pulida que explique detalladamente todas las estructuras de datos. Quiero que sea en esta ruta: /presentaciones/data-structure».
L2. Questionnaire result: «Principiantes»; «Para explicar en vivo o grabar»; «Fundamentos y estructuras habituales».
L3. Accepted synchronization: «Sí, sincronizar primero (recomendado)».
L4. Explorer mwm8bxhg-1-hvu5 failed due to quota; no repository evidence returned. Do not retry the same exploration. Existing catalog reports stale design/system.md relative to patrones-diseno and software-factory CSS. Branch dev contains unrelated user edits; preserve all of them, including preexisting untracked design files. No build, dependencies or deployment authorized by the presentation workflow.
L5. Engram mirror unavailable: HTTP 404 runtime contract engram.pi-http-runtime/v1; local document is canonical. Three visual alternatives must be presented before full deck expansion. Assumption: Spanish content and Java examples fit existing project conventions; final integration conventions still need bounded readback.
L6. T1 completed by mwmaho1i-2-2cso: inventory 66 tokens (48 color, 10 typography, 4 layout, 3 radii, 1 shadow) across five sources. Structural check and source-preservation check exit 0. Global git diff --check exit 2 solely for preexisting whitespace in home pages; changed system files pass. Browser visual inspection pending. Parent readback confirms current deck namespaces and corrected fonts. Post-writer ASSESS unavailable because untracked files need explicit declaration; no reviewDue or review approval inferred. Its fallback plan requires writer self-verification, no independent verifier. T2 starts; mirror remains unavailable.
L7. T2 artifacts completed by mwmasms8-3-xsn4: design/data-structure/{01-terminal-lab.html,02-orbita-digital.html,03-mapa-estructural.html,design.json}. Worker reports structural, contrast (minimum 5.69:1 across 11 pairs), mocked scale and offline Chrome checks exit 0; screenshots inspected at 1280×720, 390×844 and reduced motion. C SVG marker corrected and all three final states rechecked. Fonts are system fallbacks, not final font metrics. Phone supporting text scales down with fixed 16:9. Parent read manifest and opened canvas. Post-writer ASSESS remains unavailable because of undeclared untracked files; no approval inferred. T2 waits for the human to choose a direction before T3. Mirror remains unavailable.
L8. Human decision (verbatim): «Yo creo que para crear contenido me gusta orbita digital ya que es llamativa, pero agregando los gráficos de mapa estructural adaptados al estilo de orbita digital.» Chosen direction: Órbita digital as the visual system, with Mapa estructural's diagrams re-expressed in the orbit palette. gentle_design implement/handoff recorded 02-orbita-digital.html as the chosen artboard and reported in_progress. T3 split into three sequential writer units against the same file surfaces because the deck is one coherent artifact; running them in parallel would collide. Speaker notes are deck-local (data-notes + notes.mjs) because src/presentations/shared/player.js supports no notes and must stay unchanged.
