import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderPresentation } from './render.mjs';
import { inlineModules } from '../software-factory/inline-modules.mjs';
import { initPresenterNotes } from './notes.mjs';
import { initStructureProgress } from './progress.mjs';
import { initDiagramMotion } from './motion.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('online and offline preserve identical inline assets and shared shell SEO', () => {
  const slides = read('../../content/data-structure/slides.html');
  const css = read('./deck.css');
  const controller = inlineModules(read('../shared/player.js'), read('./notes.mjs'), read('./motion.mjs'), read('./progress.mjs'));
  const online = renderPresentation({ slides, css, controller });
  const offline = renderPresentation({ slides, css, controller, offline: true });
  for (const html of [online, offline]) {
    assert.ok(html.includes(`<style>${css}</style>`));
    assert.ok(html.includes(`<script type="module">${controller}</script>`));
    assert.ok(html.includes(slides));
    assert.match(html, /rel="canonical" href="https:\/\/daniel-espanadero.com\/presentaciones\/data-structure\/"/);
    for (const key of ['og:title', 'og:description', 'og:url', 'twitter:title', 'twitter:description']) assert.ok(html.includes(key));
    assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+rel="stylesheet"/);
    assert.doesNotMatch(controller, /^import\b|^export\s/gm);
    assert.match(html, /N notas · R repetir animación · P pausar\/reanudar · 1–4 elegir en el cierre/);
    assert.match(html, /Una reproducción por entrada; conserva el estado final\. Sin reproducción automática con movimiento reducido\./);
  }
  assert.ok(controller.includes("rail.id = 'structure-progress'"), 'offline includes runtime progress module');
  const wiring = read('./document.ts');
  assert.match(wiring, /import progress from '\.\/progress\.mjs\?raw'/);
  assert.match(wiring, /inlineModules\(controller, notes, motion, progress\)/);
  // The download button was removed by request: neither document may offer it.
  assert.doesNotMatch(online, /class="download-link"/);
  assert.doesNotMatch(online, /Descargar HTML/);
  assert.doesNotMatch(offline, /class="download-link"/);
  assert.match(offline, /Versión sin conexión/);
});

// Each added chapter must carry its own labelled, value-bearing teaching diagrams.
for (const [chapter, minimum] of [
  ['03 / Pila', 2], ['04 / Cola', 2],
  ['04b / Cola de prioridad', 1], ['05 / Tabla hash', 3],
  ['06 / Árbol', 5], ['07 / Heap', 6], ['08 / Grafo', 7], ['Cierre', 4],
]) {
  test(`${chapter}: appended slides preserve diagram and presenter contracts`, () => {
    const source = read('../../content/data-structure/slides.html');
    const sections = [...source.matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/g)].map(match => match[0]);
    const members = sections.filter(section => section.includes(`data-chapter="${chapter}"`));
    assert.ok(members.length >= minimum, `expected at least ${minimum} slides for ${chapter}, got ${members.length}`);
    assert.ok(source.indexOf(`data-chapter="${chapter}"`) > source.lastIndexOf('data-chapter="02 / Lista enlazada"'));
    const ids = [...source.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, 'IDs must stay unique across appended chapters');
    for (const section of members) {
      assert.match(section, /<(?:figure|svg)\b[^>]*aria-label="[^"]*\d[^"]*"/);
      assert.match(section, /<h2\b/);
      assert.doesNotMatch(section, /<h1\b|https?:\/\/|<script\b/);
      const words = section.match(/data-notes="([^"]+)"/)[1].trim().split(/\s+/).length;
      assert.ok(words >= 60 && words <= 110, `${words} note words`);
      assert.match(section, /data-step/);
    }
  });
}

test('catalog count, folios and chapter numbering agree with the real deck', () => {
  const source = read('../../content/data-structure/slides.html');
  const count = [...source.matchAll(/\bdata-slide\b/g)].length;
  const catalog = read('../../pages/presentaciones/index.astro');
  const card = catalog.match(/\{\s*href: '\/presentaciones\/data-structure\/',[\s\S]*?\n  \}/)?.[0];
  assert.ok(card, 'missing data-structure catalog card');
  assert.ok(card.includes(`'${count} diapositivas'`), `catalog count must equal ${count}`);
  const sections = [...source.matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/g)].map(match => match[0]);
  sections.forEach((section, index) => assert.equal(Number(section.match(/class="folio">(\d+)/)[1]), index + 1, 'contiguous folios'));
  const chapters = [...new Set(sections.map(section => section.match(/data-chapter="([^"]+)"/)[1]))];
  assert.deepEqual(chapters, ['Estructuras de datos', 'Fundamentos', '01 / Array', '02 / Lista enlazada', '03 / Pila', '04 / Cola', '04b / Cola de prioridad', '05 / Tabla hash', '06 / Árbol', '07 / Heap', '08 / Grafo', 'Cierre']);
  assert.match(card, /'Principiantes', 'En vivo'/);
  assert.ok(card.includes("title: 'Estructuras de datos'"));
});

const motionSections = () => [...read('../../content/data-structure/slides.html').matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/g)].map(match => match[0]);
const motionChapters = ['Fundamentos', '01 / Array', '02 / Lista enlazada', '03 / Pila', '04 / Cola', '04b / Cola de prioridad', '05 / Tabla hash', '06 / Árbol', '07 / Heap', '08 / Grafo', 'Cierre'];

// S8: a learner must never wonder which structure the current slide is teaching.
const structureByChapter = {
  '01 / Array': 'Array', '02 / Lista enlazada': 'Lista enlazada', '03 / Pila': 'Pila', '04 / Cola': 'Cola',
  '04b / Cola de prioridad': 'Cola de prioridad', '05 / Tabla hash': 'Tabla hash', '06 / Árbol': 'Árbol',
  '07 / Heap': 'Heap', '08 / Grafo': 'Grafo',
};

test('every slide states the concrete structure it teaches', () => {
  const sections = motionSections();
  assert.ok(sections.length >= 52, 'expected the full deck');
  for (const section of sections) {
    const id = section.match(/id="([^"]+)"/)[1];
    const badges = [...section.matchAll(/<p class="structure-badge" aria-hidden="true"><span>([^<]+)<\/span>([^<]+)<\/p>/g)];
    assert.equal(badges.length, 1, `${id}: expected exactly one structure badge`);
    const [token, name] = badges[0].slice(1).map(part => part.trim());
    assert.ok(name, `${id}: badge names no structure`);
    const chapter = section.match(/data-chapter="([^"]+)"/)[1];
    assert.notEqual(name, chapter, `${id}: badge repeats the chapter instead of the structure`);
    const number = chapter.split('/')[0].trim();
    if (/^\d+b?$/.test(number)) assert.equal(token, number, `${id}: badge chapter drift`);
    const expected = structureByChapter[chapter];
    if (expected) assert.ok(name.startsWith(expected), `${id}: badge must name ${expected}`);
  }
});

test('all ten chapter openers ask for a prediction before the first scene reveal', () => {
  const openers = motionSections().filter(section => /class="slide chapter-opener"/.test(section));
  assert.equal(openers.length, 10);
  for (const section of openers) {
    const id = section.match(/id="([^"]+)"/)[1];
    assert.match(section, /<p class="lead prediction-prompt" data-prediction-prompt>¿[^<]+\?<\/p>/, id);
    assert.match(section, /data-notes="Predicción: leo la pregunta y espero respuestas\./, id);
    const firstReveal = section.match(/<[^>]+\bdata-step\b[^>]*>/)?.[0];
    assert.match(firstReveal || '', /^<figcaption class="motion-script" data-step>/, id);
    assert.doesNotMatch(section, /<figure[^>]+data-step/, `${id}: place must not be gated`);
    assert.match(section, /<svg class="everyday-scene(?: [^"]+)?"[^>]+viewBox="0 0 1600 440"/, `${id}: full-sized everyday place`);
  }
});

test('shop thread states one requirement per chapter and answers it on its closing beat', () => {
  const sections = motionSections();
  for (const chapter of motionChapters) {
    const members = sections.filter(section => section.includes(`data-chapter="${chapter}"`));
    const requirements = members.flatMap(section => [...section.matchAll(/<p class="running-case">([^<]+)<\/p>/g)]);
    assert.equal(requirements.length, 1, `${chapter}: exactly one running-case requirement`);
    assert.match(members[0], /class="running-case"/, `${chapter}: opens with requirement`);
    assert.match(members.at(-1), /class="case-answer"/, `${chapter}: closes with shop answer`);
    for (const section of members.filter(section => /class="(?:running-case|case-answer)"/.test(section))) {
      assert.match(section.match(/data-notes="([^"]+)"/)[1], /mostrador/i);
      assert.match(section, /<footer class="slide-footer">[\s\S]*class="(?:running-case|case-answer)"/);
    }
    assert.ok(requirements[0][1].split(/\s+/).length >= 10);
    assert.ok(requirements[0][1].split(/\s+/).length <= 14);
  }
});

test('each reworked teaching slide has a scripted diagram', () => {
  for (const section of motionSections().filter(section => motionChapters.some(chapter => section.includes(`data-chapter="${chapter}"`)))) {
    assert.match(section, /data-motion="[^"]+"/, section.match(/id="([^"]+)"/)[1]);
  }
});
test('each motion script has at least three ordered steps', () => {
  const blocks = motionSections().filter(section => section.includes('data-motion='));
  assert.ok(blocks.length > 0, 'no motion scripts');
  for (const section of blocks) {
    for (const match of section.matchAll(/<figure\b[^>]*class="[^"]*motion-scene[^>]*>[\s\S]*?<\/figure>/g)) {
      const scene = match[0];
      assert.match(scene, /data-motion="[^"]+"/);
      assert.match(scene, /data-motion-final="[^"]+"/);
      assert.ok([...scene.matchAll(/data-motion-step=/g)].length >= 3, 'scene has fewer than three steps');
    }
    assert.ok([...section.matchAll(/data-motion-step=/g)].length >= 3, 'fewer than three steps');
  }
});
test('motion steps reference semantic nodes in their own diagram', () => {
  const blocks = motionSections().filter(section => section.includes('data-motion='));
  assert.ok(blocks.length > 0, 'no motion scripts');
  for (const block of blocks) {
    const ids = [...block.matchAll(/data-motion-id="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const step of block.matchAll(/data-motion-step="([^"]+)"/g)) {
      for (const id of step[1].split(/\s+/)) assert.ok(ids.includes(id), `missing motion node ${id}`);
    }
  }
});
test('every motion diagram declares an understandable reduced-motion final state', () => {
  const blocks = motionSections().filter(section => section.includes('data-motion='));
  assert.ok(blocks.length > 0, 'no motion scripts');
  for (const block of blocks) assert.match(block, /data-motion-final="[^"]+"/);
});

test('chips are the only narration: no duplicated status node or writer', () => {
  assert.doesNotMatch(read('../../content/data-structure/slides.html'), /data-motion-status/);
  assert.doesNotMatch(read('./motion.mjs'), /data-motion-status|status\.textContent/);
});

test('every analogy is a scene; reworked analogies draw an everyday place', () => {
  for (const section of motionSections().filter(section => /class="slide chapter-opener"/.test(section))) {
    assert.match(section, /class="motion-scene/);
    assert.match(section, /data-motion-final="[^"]+"/);
    assert.ok([...section.matchAll(/data-motion-step=/g)].length >= 3);
    assert.match(section, /<svg class="everyday-scene(?: [^"]+)?"/);
  }
});

test('remaining hierarchy chapters remove miniature state-card scenes', () => {
  for (const section of motionSections().filter(section => /data-chapter="(?:06|07|08) /.test(section))) {
    assert.doesNotMatch(section, /class="(?:branch-scene|descent-rail|inorder-scene|build-states)"/);
  }
});

test('build-heap moves five tree values rather than switching array cards', () => {
  const section = motionSections().find(section => section.includes('id="heap-build"'));
  assert.match(section, /class="everyday-scene build-tree"/);
  assert.equal([...section.matchAll(/<circle /g)].length, 5);
  assert.equal([...section.matchAll(/data-state="is-moved"/g)].length, 3);
});

test('heap analogy draws four separate parent-child edges and branch minima, not matches', () => {
  const section = motionSections().find(section => section.includes('id="heap-tournament"'));
  const edges = [...section.matchAll(/<path class="heap-edge place-outline" d="([^"]+)"/g)].map(match => match[1]);
  // One edge per parent->child relationship. A tournament bracket would join the two
  // leaves with a horizontal segment; every real heap edge must drop vertically.
  assert.equal(edges.length, 4);
  for (const edge of edges) {
    const [, startY, endY] = edge.match(/M\d+ (\d+) L\d+ (\d+)/).map(Number);
    assert.ok(Math.abs(endY - startY) >= 5, `edge "${edge}" must drop to its child, not join siblings horizontally`);
  }
  assert.match(section, /cada casilla = el menor de su rama/);
  assert.doesNotMatch(section, /vence|vencer|ELIMINATORIAS|ganar a tus hijos/i);
});

test('hash model draws numbered niches, a landing entry and a read-back value', () => {
  const section = motionSections().find(section => section.includes('id="hash-model"'));
  assert.match(section, /<svg class="everyday-scene hash-wall"/);
  assert.equal([...section.matchAll(/class="hash-niche"/g)].length, 4);
  assert.match(section, /data-motion-id="bucket-one"/);
  assert.match(section, /data-motion-step="hash-value"/);
  assert.doesNotMatch(section, /class="motion-rail"/);
});

test('heap storage preserves level-order values, indices and the existing parent/children tour', () => {
  const section = motionSections().find(section => section.includes('id="heap-layout"'));
  const extract = kind => [...section.matchAll(new RegExp(`<g class="scene-object heap-${kind}"[^>]*>[\\s\\S]*?<\\/g>`, 'g'))].map(([group]) => [
    group.match(/class="heap-value"[^>]*>([^<]+)/)[1], group.match(/class="heap-index"[^>]*>([^<]+)/)[1],
  ]);
  const expected = ['1', '3', '5', '8', '7'].map((value, i) => [value, 'índice ' + i]);
  assert.deepEqual(extract('tree-node'), expected);
  assert.deepEqual(extract('array-cell'), expected);
  assert.deepEqual([...section.matchAll(/data-motion-step="([^"]+)"/g)].map(match => match[1]), ['hi-one ha-one', 'hi-zero ha-zero', 'hi-three ha-three hi-four ha-four']);
  for (const chip of ['i = 1', 'padre = 0', 'hijos = 3, 4']) assert.ok(section.includes('>' + chip + '</span>'));
});

test('queue preserves FIFO and original chips while demonstrating arrival at the opposite end', () => {
  const section = motionSections().find(section => section.includes('id="queue-model"'));
  assert.match(section, /FIFO, primero en entrar, primero en salir/);
  for (const chip of ['1 / peek → 8', '2 / dequeue → 8', '3 / nuevo frente', '4 / enqueue → 7']) assert.ok(section.includes('>' + chip + '</span>'));
  assert.equal([...section.matchAll(/class="queue-extreme /g)].length, 2);
  assert.match(section, /class="scene-object queue-item queue-incoming" data-motion-id="entering-seven"/);
});

test('array access and search retain contiguous indexed cells and their original values', () => {
  for (const id of ['array-access', 'array-search']) {
    const section = motionSections().find(section => section.includes('id="' + id + '"'));
    assert.deepEqual([...section.matchAll(/<li class="cell[^"]*"[^>]*data-index="(\d+)"[^>]*>(\d+)<\/li>/g)].map(match => match.slice(1)), [['0', '8'], ['1', '3'], ['2', '5'], ['3', '9']]);
  }
});

test('Big O foundation teaches four growth bounds before any structure', () => {
  const sections = motionSections();
  const ids = sections.map(section => section.match(/id="([^"]+)"/)[1]);
  const intro = ['complexity', 'complexity-constant', 'complexity-logarithmic', 'complexity-linear', 'complexity-quadratic', 'complexity-cautions'];
  assert.deepEqual(ids.slice(4, 10), intro);
  assert.equal(ids[10], 'memory-cells');
  assert.equal(ids[11], 'array-drawers');
  const text = id => sections[ids.indexOf(id)]?.replace(/<[^>]+>/g, ' ');
  for (const [notation, name] of [['O(1)', 'Constante'], ['O(log n)', 'Logarítmica'], ['O(n)', 'Lineal'], ['O(n²)', 'Cuadrática']]) {
    assert.ok(text('complexity').includes(notation));
    assert.ok(text('complexity').includes(name));
  }
  assert.match(text('complexity'), /límite superior.*crecimiento/);
  assert.match(text('complexity'), /n.*número de elementos/);
  assert.match(text('complexity-constant'), /10.*10\.000/);
  assert.match(text('complexity-constant'), /sin revisar los anteriores/);
  assert.match(text('complexity-logarithmic'), /ordenados.*acceso eficiente.*centro/);
  assert.match(text('complexity-logarithmic'), /1.*100/);
  assert.match(text('complexity-linear'), /principio.*final.*no aparece/s);
  assert.match(text('complexity-linear'), /peor caso.*O\(n\)/);
  assert.match(text('complexity-linear'), /para cada nombre en alumnos:[\s\S]*devolver «Encontrada»[\s\S]*devolver «No encontrada»/);
  assert.match(text('complexity-quadratic'), /100\s+10 × 10/);
  assert.match(text('complexity-quadratic'), /10\.000\s+100 × 100/);
  assert.match(text('complexity-quadratic'), /×10.*×100/);
  assert.match(text('complexity-cautions'), /O\(1\) no significa.*una sola operación/);
  assert.match(text('complexity-cautions'), /Insertar.*buscar.*estructura.*procedimiento/s);
  for (const id of intro) {
    const section = sections[ids.indexOf(id)];
    assert.match(section, /data-chapter="Fundamentos"/);
    const words = section.match(/data-notes="([^"]+)"/)[1].trim().split(/\s+/).length;
    assert.ok(words >= 60 && words <= 110, `${id}: ${words} note words`);
  }
});

test('introductory slide identities and the first five numeric hash positions remain stable', () => {
  const ids = motionSections().map(section => section.match(/id="([^"]+)"/)[1]);
  assert.deepEqual(ids.slice(0, 5), ['cover', 'foundation-backpack', 'why-structure', 'chapter-map', 'complexity']);
  // The shared player exposes numeric hashes, not section-ID deep links.
  assert.match(read('../shared/player.js'), /const value = \/\^#\\d\+\$\//);
});

// Foundations enhancement: source-visible teaching contracts, not presenter-only copy.
const foundationSlide = id => {
  const section = motionSections().find(section => section.includes(`id="${id}"`));
  assert.ok(section, `missing slide ${id}`);
  return section;
};
const teachingCopy = id => foundationSlide(id).replace(/data-notes="[^"]*"/, '').replace(/<[^>]+>/g, ' ');

test('foundations memory: bytes, illustrative addresses and Java reference caveat', () => {
  const text = teachingCopy('memory-cells');
  assert.match(text, /memoria.*direcciones/i);
  assert.match(text, /varios bytes/);
  assert.match(text, /int.*4 bytes/);
  for (const address of ['1000', '1004', '1008', '1012']) assert.ok(text.includes(address));
  for (const index of ['índice 0', 'índice 1', 'índice 2', 'índice 3']) assert.ok(text.includes(index));
  assert.match(text, /1000 \+ 2 × 4 = 1008/);
  assert.match(text, /simplificado.*ilustrativas/i);
  assert.match(text, /Java no expone.*direcciones/);
  assert.match(text, /referencia.*nodo/);
  assert.doesNotMatch(text, /stack|heap|recolector/i);
});

test('foundations dimensions: independent axes, Java rows and bounded-dimensional access', () => {
  const text = teachingCopy('array-dimensions');
  for (const term of ['1D', '2D', 'temperaturas', 'tablero', 'temperaturas[2]', 'tablero[1][2]', 'fijo 2D']) assert.ok(text.includes(term), term);
  assert.match(text, /dimensiones.*tamaño.*independientes/i);
  const java = teachingCopy('array-java-dimensions');
  for (const term of ['3D', 'edificio', 'planta', 'habitación', 'habitaciones[0][1][2]', 'arrays de arrays', 'distinta longitud', 'contigua', 'O(filas × columnas)', 'O(n²)', 'O(1)']) assert.ok(java.includes(term), term);
  assert.match(java, /cada índice.*dimensión/i);
  assert.match(java, /número fijo de dimensiones/);
  assert.match(java, /solo.*n × n/);
});

test('foundations size: fixed mutable int array versus managed dynamic backing array', () => {
  const text = teachingCopy('array-end');
  for (const term of ['int[]', 'longitud fija', 'valores mutables', 'ArrayList', 'array interno', 'copia', 'O(1)', 'O(n)', 'amortizado']) assert.ok(text.includes(term), term);
  const section = foundationSlide('array-end');
  assert.match(section, /values.add\(9\);[\s\S]*values.remove\(values.size\(\) - 1\);/);
  assert.match(section, /tamaño 3, capacidad 4/);
});

test('foundations links: simple, double and circular are distinct properties', () => {
  const variants = teachingCopy('list-variants');
  for (const term of ['Simple', 'Doble', 'next', 'prev', 'ambas direcciones', 'referencia extra', 'O(1)', 'O(n)', 'vecinos', 'extremos']) assert.ok(variants.includes(term), term);
  const circular = teachingCopy('list-circular');
  for (const term of ['simple o doble', 'cola', 'cabeza', 'null', 'parada explícita']) assert.ok(circular.includes(term), term);
  assert.match(foundationSlide('list-circular'), /<path[^>]+class="[^"]*circular-return/);
  // Preserve the singly-linked predecessor condition and primary lesson.
  assert.match(teachingCopy('list-costs'), /anterior conocido/);
  assert.match(foundationSlide('list-layout'), /Node next;/);
});

test('foundations definitions: nine concise visible sentences precede prediction gates', () => {
  const definitions = {
    'array-drawers': /posiciones.*índice/,
    'list-necklace': /nodos.*referencias/,
    'stack-plates': /LIFO.*mismo extremo/,
    'queue-supermarket': /FIFO.*extremos opuestos/,
    'priority-triage': /mayor prioridad.*llegada/,
    'hash-lockers': /clave.valor.*hash.*cubeta.*colisiones/,
    'tree-phonebook': /raíz.*padres.*hijos/,
    'heap-tournament': /árbol binario completo.*mínimo o máximo.*raíz.*ordenado/,
    'graph-metro': /vértices.*aristas/,
  };
  for (const [id, meaning] of Object.entries(definitions)) {
    const section = foundationSlide(id);
    const definition = section.match(/<p class="structure-definition">([^<]+)<\/p>/);
    assert.ok(definition, `${id}: visible definition missing`);
    assert.match(definition[1], meaning, id);
    assert.ok(definition[1].split(/\s+/).length <= 30, id);
    assert.ok(section.indexOf(definition[0]) < section.indexOf('data-prediction-prompt'), id);
    assert.doesNotMatch(definition[0], /data-step|data-prediction-answer/);
  }
  assert.match(teachingCopy('priority-bridge'), /heap.*implementación/i);
  assert.match(teachingCopy('tree-phonebook'), /BST.*subtipo/);
});

// Minimal public DOM facade: events and visible copy, not implementation storage.
class Element {
  constructor() { this.children = []; this.listeners = {}; this.open = false; this.dataset = {}; }
  setAttribute(name, value) { this[name] = value; }
  append(...children) { this.children.push(...children); }
  addEventListener(name, listener) { (this.listeners[name] ||= []).push(listener); }
  fire(name, event = {}) { for (const listener of this.listeners[name] || []) listener(event); }
  showModal() { this.open = true; }
  close() { this.open = false; this.fire('close'); }
  focus() { this.focused = true; }
}
function fixture() {
  const doc = new Element();
  doc.body = new Element();
  const host = new Element();
  const deck = new Element();
  const active = new Element();
  active.dataset = { title: 'Array', notes: 'Yo explico el acceso directo.' };
  deck.querySelector = () => active;
  const flatten = node => [node, ...node.children.flatMap(flatten)];
  doc.getElementById = id => flatten(doc.body).find(node => node.id === id);
  doc.querySelector = selector => selector === '.toolbar-actions' ? host : selector === '#deck' ? deck : flatten(doc.body).find(node => node.open);
  doc.createElement = () => new Element();
  doc.activeElement = new Element();
  return { doc, host, active };
}
const key = (value, target) => ({ key: value, target, preventDefault() { this.defaultPrevented = true; }, stopImmediatePropagation() { this.stopped = true; } });

test('notes open via N, reflect active slide, toggle and restore focus on Escape', () => {
  const original = globalThis.MutationObserver;
  let changed;
  globalThis.MutationObserver = class { constructor(callback) { changed = callback; } observe() {} };
  try {
    const { doc, host, active } = fixture();
    initPresenterNotes(doc);
    const panel = doc.getElementById('presenter-notes');
    const opener = doc.activeElement;
    assert.equal(panel['aria-labelledby'], 'presenter-notes-title');
    const event = key('n');
    doc.fire('keydown', event);
    assert.equal(panel.open, true);
    assert.equal(event.defaultPrevented, true);
    assert.equal(doc.getElementById('presenter-notes-copy').textContent, active.dataset.notes);
    active.dataset = { title: 'Sin notas' };
    changed();
    assert.equal(doc.getElementById('presenter-notes-title').textContent, 'Notas: Sin notas');
    assert.equal(doc.getElementById('presenter-notes-copy').textContent, 'Esta diapositiva no tiene notas.');
    const escape = key('Escape');
    doc.fire('keydown', escape);
    assert.equal(panel.open, false);
    assert.equal(escape.stopped, true);
    assert.equal(opener.focused, true);
    host.children[0].fire('click');
    assert.equal(panel.open, true);
    doc.fire('keydown', key('n'));
    assert.equal(panel.open, false);
    doc.fire('keydown', key('n', { closest: () => true }));
    assert.equal(panel.open, false);
    initPresenterNotes(doc);
    assert.equal(host.children.length, 1);
  } finally { globalThis.MutationObserver = original; }
});

test('progress keeps eight ordered labels, expands only the current name and distinguishes overview/bridge/closing', () => {
  const original = globalThis.MutationObserver;
  let changed;
  globalThis.MutationObserver = class { constructor(callback) { changed = callback; } observe() {} };
  try {
    const { doc, active } = fixture();
    doc.body.append(active);
    active.append = child => { active.children.push(child); child.parentElement = active; };
    active.matches = selector => selector === '[data-slide]';
    const short = ['Array', 'Lista', 'Pila', 'Cola', 'Hash', 'BST', 'Heap', 'Grafo'];
    const navigate = chapter => {
      active.dataset.chapter = chapter;
      if (changed) changed([{ target: active }]);
    };
    navigate('Estructuras de datos');
    initStructureProgress(doc);
    const rail = doc.getElementById('structure-progress');
    const labels = () => rail.children.map(segment => segment.textContent);
    const states = () => rail.children.map(segment => segment.dataset.state);
    assert.deepEqual(labels(), short);
    assert.deepEqual(states(), Array(8).fill('pending'));
    navigate('02 / Lista enlazada');
    assert.deepEqual(labels(), ['Array', 'Lista enlazada', ...short.slice(2)]);
    assert.deepEqual(states(), ['done', 'current', ...Array(6).fill('pending')]);
    navigate('07 / Heap');
    assert.equal(labels()[6], 'Heap mínimo');
    assert.deepEqual(states(), [...Array(6).fill('done'), 'current', 'pending']);
    navigate('04b / Cola de prioridad');
    assert.deepEqual(labels(), short);
    assert.deepEqual(states(), [...Array(4).fill('done'), ...Array(4).fill('pending')]);
    navigate('Fundamentos');
    assert.deepEqual(states(), Array(8).fill('pending'));
    navigate('Cierre');
    assert.deepEqual(labels(), short);
    assert.deepEqual(states(), Array(8).fill('done'));
    assert.equal(rail.children.length, 8, 'no counter');
    initStructureProgress(doc);
    assert.equal(active.children.filter(child => child.id === rail.id).length, 1, 'singleton preserved');
  } finally { globalThis.MutationObserver = original; }
});

test('notes safely skip a page without a player host', () => {
  assert.doesNotThrow(() => initPresenterNotes({ querySelector: () => null }));
});

// Deterministic browser-thread clock: exercise public keys, clicks, media and
// player-owned DOM mutations; inspect painted classes and pending timer work.
function motionFixture({ reduced = false, gated = false, decision = false } = {}) {
  const original = globalThis.MutationObserver;
  let observe;
  globalThis.MutationObserver = class { constructor(callback) { observe = callback; } observe() {} };
  const element = () => {
    const node = new Element();
    const classes = new Set();
    node.classList = {
      contains: name => classes.has(name),
      add: (...names) => names.forEach(name => classes.add(name)),
      remove: (...names) => names.forEach(name => classes.delete(name)),
      toggle(name, force) { if (force ?? !classes.has(name)) classes.add(name); else classes.delete(name); },
    };
    node.style = {};
    node.getBoundingClientRect = () => ({ left: 0, top: 100, right: 100, bottom: 200, width: 100, height: 100 });
    node.offsetWidth = 100;
    node.getAnimations = () => [];
    node.matches = () => false;
    node.hasAttribute = name => name === 'data-slide';
    return node;
  };
  const doc = element(), deck = element(), host = element(), slide = element(), block = element(), reveal = element();
  slide.id = decision ? 'decision-positions' : 'array-search';
  slide.classList.add('active');
  if (gated) reveal.classList.add('step-pending');
  const nodes = Array.from({ length: 4 }, (_, i) => { const n = element(); n.dataset.motionId = String(i); return n; });
  const steps = nodes.map((_, i) => { const s = element(); s.dataset.motionStep = String(i); s.textContent = 'Paso ' + i; s.replaceWith = button => { steps[i] = button; }; return s; });
  block.closest = () => slide;
  block.querySelector = () => gated ? reveal : null;
  block.querySelectorAll = selector => selector === '[data-motion-id]' ? nodes : steps;
  deck.querySelectorAll = () => [block];
  doc.querySelector = selector => selector === '#deck' ? deck : selector === '.toolbar-actions' ? host : doc.dialog;
  doc.createElement = () => element();
  let now = 0, serial = 0;
  const timers = new Map();
  const preference = element(); preference.matches = reduced;
  const win = {
    matchMedia: () => preference, performance: { now: () => now },
    setTimeout(callback, delay) { const id = ++serial; timers.set(id, { callback, at: now + delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
  };
  initDiagramMotion(doc, win);
  return {
    doc, host, slide, reveal, block, nodes, steps, preference,
    beat: () => steps.findIndex(step => step.classList.contains('is-current')),
    pending: () => timers.size,
    key(value, target) { const event = key(value, target); doc.fire('keydown', event); return event; },
    mutate() { observe([{ target: slide }]); },
    advance(ms) {
      const end = now + ms;
      for (;;) {
        const next = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
        if (!next || next[1].at > end) break;
        now = next[1].at; timers.delete(next[0]); next[1].callback();
      }
      now = end;
    },
    cleanup() { globalThis.MutationObserver = original; },
  };
}

test('motion one-run holds final state with no scheduled loop, including observer and visibility changes', () => {
  const f = motionFixture();
  try {
    assert.equal(f.beat(), 0);
    f.advance(2400);
    assert.equal(f.beat(), 3);
    assert.equal(f.pending(), 0, 'completed motion must not schedule a recurring loop');
    f.advance(10000); f.mutate();
    f.doc.hidden = true; f.doc.fire('visibilitychange');
    f.doc.hidden = false; f.doc.fire('visibilitychange');
    assert.equal(f.beat(), 3); assert.equal(f.pending(), 0);
  } finally { f.cleanup(); }
});

test('motion replay button and R restart only available active scenes; reentry runs fresh', () => {
  const f = motionFixture();
  try {
    const button = f.host.children.find(node => node.id === 'motion-replay');
    assert.ok(button, 'visible replay control belongs to external player chrome');
    assert.equal(button.textContent, 'Repetir animación');
    assert.equal(button['aria-keyshortcuts'], 'R');
    assert.equal(button.disabled, false);
    f.advance(2400); button.fire('click'); assert.equal(f.beat(), 0);
    f.advance(2400); assert.equal(f.key('r').defaultPrevented, true); assert.equal(f.beat(), 0);
    f.slide.classList.remove('active'); f.mutate();
    assert.equal(button.disabled, true); assert.equal(f.pending(), 0);
    assert.equal(f.key('r').defaultPrevented, undefined);
    button.fire('click'); assert.equal(f.pending(), 0);
    f.slide.classList.add('active'); f.mutate(); assert.equal(f.beat(), 0);
    f.advance(800); assert.equal(f.beat(), 1);
  } finally { f.cleanup(); }
});

test('motion prediction gate blocks replay until reveal and resets on player reverse', () => {
  const f = motionFixture({ gated: true });
  try {
    const button = f.host.children.find(node => node.id === 'motion-replay');
    assert.ok(button); assert.equal(button.disabled, true);
    assert.equal(f.key('r').defaultPrevented, undefined);
    button.fire('click'); f.advance(5000); assert.equal(f.beat(), -1); assert.equal(f.pending(), 0);
    f.reveal.classList.remove('step-pending'); f.mutate(); assert.equal(f.beat(), 0);
    assert.equal(button.disabled, false);
    f.advance(2400); assert.equal(f.beat(), 3);
    f.reveal.classList.add('step-pending'); f.mutate(); assert.equal(f.beat(), -1);
    f.reveal.classList.remove('step-pending'); f.mutate(); assert.equal(f.beat(), 0);
  } finally { f.cleanup(); }
});

test('motion reduced preference settles final state without timers, even on replay or preference changes', () => {
  const f = motionFixture({ reduced: true });
  try {
    assert.equal(f.beat(), 3); assert.equal(f.pending(), 0);
    f.key('r'); assert.equal(f.beat(), 3); assert.equal(f.pending(), 0);
    f.host.children.find(node => node.id === 'motion-replay').fire('click');
    assert.equal(f.beat(), 3); assert.equal(f.pending(), 0);
    f.preference.matches = false; f.preference.fire('change');
    assert.equal(f.beat(), 3); assert.equal(f.pending(), 0);
    f.key('r'); f.advance(800); assert.equal(f.beat(), 1);
    f.preference.matches = true; f.preference.fire('change');
    assert.equal(f.beat(), 3); assert.equal(f.pending(), 0);
  } finally { f.cleanup(); }
});

test('motion preserves P remaining time, visibility suspension and decision keys/clicks', () => {
  const f = motionFixture({ decision: true });
  try {
    f.advance(300); f.key('p'); f.advance(1800); assert.equal(f.beat(), 0); assert.equal(f.pending(), 0);
    f.key('p'); f.advance(500); assert.equal(f.beat(), 1);
    f.doc.hidden = true; f.doc.fire('visibilitychange'); f.advance(1800); assert.equal(f.beat(), 1);
    f.doc.hidden = false; f.doc.fire('visibilitychange'); f.advance(800); assert.equal(f.beat(), 2);
    f.key('2'); assert.equal(f.beat(), 1); assert.equal(f.steps[1]['aria-pressed'], 'true');
    assert.equal(f.nodes.filter(n => n.classList.contains('is-selected')).length, 1);
    f.advance(5000); assert.equal(f.beat(), 1); assert.equal(f.pending(), 0);
    f.steps[3].fire('click'); assert.equal(f.beat(), 3); assert.equal(f.steps[3]['aria-pressed'], 'true');
    f.key('r'); assert.equal(f.beat(), 0);
    assert.ok(f.steps.every(step => step['aria-pressed'] === 'false'));
    f.advance(2400); f.key('p'); f.key('p'); assert.equal(f.pending(), 0, 'P cannot restart a completed run');
    f.doc.dialog = { open: true }; assert.equal(f.key('r').defaultPrevented, undefined);
    f.doc.dialog = null;
    assert.equal(f.key('r', { closest: () => true }).defaultPrevented, undefined);
    assert.equal(f.beat(), 3);
  } finally { f.cleanup(); }
});
