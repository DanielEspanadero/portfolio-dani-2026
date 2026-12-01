import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderPresentation } from './render.mjs';
import { inlineModules } from '../software-factory/inline-modules.mjs';
import { initPresenterNotes } from './notes.mjs';
import { initStructureProgress } from './progress.mjs';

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
    assert.match(html, /N notas · R repetir · P pausar · 1–4 elegir en el cierre/);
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

test('each reworked teaching slide has a looping diagram', () => {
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
