import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderPresentation } from './render.mjs';
import { inlineModules } from '../software-factory/inline-modules.mjs';
import { initPresenterNotes } from './notes.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('online and offline preserve identical inline assets and shared shell SEO', () => {
  const slides = read('../../content/data-structure/slides.html');
  const css = read('./deck.css');
  const controller = inlineModules(read('../shared/player.js'), read('./notes.mjs'));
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
    assert.match(html, /N notas/);
  }
  assert.match(online, /download="estructuras-de-datos.html"/);
  assert.doesNotMatch(offline, /class="download-link"/);
  assert.match(offline, /Versión sin conexión/);
});

// Each added chapter must carry its own labelled, value-bearing teaching diagrams.
for (const [chapter, minimum] of [
  ['03 / Pila', 2], ['04 / Cola', 2],
  ['04b / Cola de prioridad', 1], ['05 / Tabla hash', 3],
  ['06 / Árbol', 2], ['07 / Heap', 3], ['08 / Grafo', 3], ['Cierre', 2],
]) {
  test(`${chapter}: appended slides preserve diagram and presenter contracts`, () => {
    const source = read('../../content/data-structure/slides.html');
    const sections = [...source.matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/g)].map(match => match[0]);
    const members = sections.filter(section => section.includes(`data-chapter="${chapter}"`));
    assert.ok(members.length === minimum, `expected ${minimum} slides for ${chapter}, got ${members.length}`);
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

test('catalog card declares the real final slide total and audience', () => {
  const source = read('../../content/data-structure/slides.html');
  const count = [...source.matchAll(/\bdata-slide\b/g)].length;
  const catalog = read('../../pages/presentaciones/index.astro');
  const card = catalog.match(/\{\s*href: '\/presentaciones\/data-structure\/',[\s\S]*?\n  \}/)?.[0];
  assert.ok(card, 'missing data-structure catalog card');
  assert.ok(card.includes(`meta: ['${count} diapositivas', 'Principiantes', 'En vivo']`));
  assert.ok(card.includes("title: 'Estructuras de datos'"));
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

test('notes safely skip a page without a player host', () => {
  assert.doesNotThrow(() => initPresenterNotes({ querySelector: () => null }));
});
