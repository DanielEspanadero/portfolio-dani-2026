import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { renderPresentation } from './render.mjs';
import { inlineModules } from '../software-factory/inline-modules.mjs';

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const scratch = mkdtempSync(join(tmpdir(), 'data-structure-browser-'));
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const assets = {
  slides: read('../../content/data-structure/slides.html'),
  css: read('./deck.css'),
  controller: inlineModules(read('../shared/player.js'), read('./notes.mjs'), read('./motion.mjs'), read('./progress.mjs')),
  offline: true,
};
console.log(`Browser scratch (removed in teardown): ${scratch}`);
// Shared synchronous orientation contract: also runs before any reveal in immersive mode.
function checkProgressRail() {
  const slide = document.querySelector('.slide.active');
  const rails = document.querySelectorAll('.structure-progress');
  if (rails.length !== 1) return ['expected one progress rail'];
  const rail = rails[0];
  const failures = [];
  const names = ['Array', 'Lista enlazada', 'Pila', 'Cola', 'Tabla hash', 'Árbol BST', 'Heap mínimo', 'Grafo'];
  const shortNames = ['Array', 'Lista', 'Pila', 'Cola', 'Hash', 'BST', 'Heap', 'Grafo'];
  const chapters = ['01 / Array', '02 / Lista enlazada', '03 / Pila', '04 / Cola', '05 / Tabla hash', '06 / Árbol', '07 / Heap', '08 / Grafo'];
  const index = chapters.indexOf(slide.dataset.chapter);
  const segments = [...rail.querySelectorAll('[data-structure]')];
  const stage = slide.getBoundingClientRect();
  const scale = stage.width / 1920;
  const rect = rail.getBoundingClientRect();
  const painted = element => {
    for (let node = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility !== 'visible' || Number(style.opacity) === 0) return false;
    }
    return true;
  };
  if (rail.getAttribute('aria-hidden') !== 'true' || !painted(rail)) failures.push('rail hidden or exposed to AT');
  if (segments.length !== 8 || segments.some((segment, i) => segment.dataset.structure !== names[i] || segment.textContent !== (i === index ? names[i] : shortNames[i]))) failures.push('rail taxonomy/current full name');
  const currents = segments.filter(segment => segment.dataset.state === 'current');
  if (currents.length !== (index < 0 ? 0 : 1) || (index >= 0 && currents[0] !== segments[index])) failures.push('rail current chapter drift');
  const covered = index >= 0 ? index : slide.dataset.chapter === 'Cierre' ? 8 : slide.dataset.chapter === '04b / Cola de prioridad' ? 4 : 0;
  segments.forEach((segment, i) => {
    const expected = i === index ? 'current' : i < covered ? 'done' : 'pending';
    const box = segment.getBoundingClientRect();
    const style = getComputedStyle(segment);
    if (segment.dataset.state !== expected) failures.push('rail done/pending drift');
    // CSS font sizes are local (untransformed stage units), not viewport pixels.
    if (parseFloat(style.fontSize) < 22) failures.push('rail label font below 22 stage px');
    if (!painted(segment) || box.width <= 0 || box.height / scale < 20 || segment.scrollWidth > segment.clientWidth + 1 || style.borderBottomStyle === 'none') failures.push('rail segment not painted/legible');
    if (box.left < rect.left - 1 || box.right > rect.right + 1) failures.push('rail label outside rail');
    if (i && box.left < segments[i - 1].getBoundingClientRect().right) failures.push('rail labels collide');
  });
  if (rail.querySelector('.progress-remaining') || rail.textContent.includes('por ver')) failures.push('rail noisy remaining count');
  // Probe all three real computed states even on overview/closing slides, where
  // not every state occurs. Restore the segment before measuring collisions.
  const sample = segments[0];
  const savedState = sample.dataset.state;
  const signatures = ['done', 'current', 'pending'].map(state => {
    sample.dataset.state = state;
    const style = getComputedStyle(sample);
    return [style.color, style.fontWeight, style.textDecorationLine, style.borderBottomStyle, style.borderBottomWidth, style.backgroundColor].join('|');
  });
  sample.dataset.state = savedState;
  if (new Set(signatures).size !== 3) failures.push('rail states visually identical');
  const distribution = segments.map(segment => segment.dataset.state).join('|');
  const midDeckDistribution = ['done', 'done', 'done', 'done', 'current', 'pending', 'pending', 'pending'].join('|');
  if (slide.id === 'closing' && (distribution === midDeckDistribution || segments.some(segment => segment.dataset.state !== 'done'))) failures.push('closing rail indistinguishable from mid-deck');
  if ((rect.top - stage.top) / scale < 8 - .5 || (rect.bottom - stage.top) / scale > 44 + .5 || (rect.left - stage.left) / scale < 64 - .5) failures.push('rail outside top strip');
  const badge = slide.querySelector('.structure-badge')?.getBoundingClientRect();
  if (slide.id === 'decision-networks' && (!badge || (badge.left - rect.right) / scale < 100)) failures.push('rail badge clearance below 100 stage px');
  for (const selector of ['.structure-badge', '.eyebrow', '.slide-heading', '.motion-scene', '.slide-footer', '.folio', 'h1']) {
    const other = slide.querySelector(selector)?.getBoundingClientRect();
    if (other && Math.min(rect.right, other.right) > Math.max(rect.left, other.left) + .5 && Math.min(rect.bottom, other.bottom) > Math.max(rect.top, other.top) + .5) failures.push('rail overlaps ' + selector);
  }
  if (document.getElementById('chapter-label').textContent !== slide.dataset.chapter) failures.push('real toolbar chapter lost');
  return failures;
}
// S11: inspect actual text paint and glyph bounds, including the unopened gate.
function checkShopThread() {
  const slide = document.querySelector('.slide.active');
  const thread = slide.querySelector('.running-case, .case-answer');
  if (!thread) return [];
  const failures = [];
  const stage = slide.getBoundingClientRect();
  const scale = stage.width / 1920;
  const footer = slide.querySelector('.slide-footer').getBoundingClientRect();
  const style = getComputedStyle(thread);
  const range = document.createRange(); range.selectNodeContents(thread);
  const glyphs = [...range.getClientRects()];
  const rect = range.getBoundingClientRect();
  for (let node = thread; node; node = node.parentElement) {
    const paint = getComputedStyle(node);
    if (paint.visibility !== 'visible' || paint.display === 'none' || Number(paint.opacity) < 1) failures.push('shop thread not painted');
  }
  if (parseFloat(style.fontSize) < 27 || glyphs.length !== 1 || rect.height / scale < 25) failures.push('shop thread below caption legibility / wraps');
  if (rect.left < footer.left || rect.right > footer.right || rect.top < footer.top - scale || rect.bottom > footer.bottom + scale || (rect.top - stage.top) / scale < 975 || (rect.bottom - stage.top) / scale > 1028) failures.push('shop thread outside footer lane');
  const luminance = rgb => {
    const channels = rgb.map(n => { n /= 255; return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4; });
    return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
  };
  const color = luminance(style.color.match(/\d+/g).slice(0, 3).map(Number));
  const bg = luminance(getComputedStyle(slide).backgroundColor.match(/\d+/g).slice(0, 3).map(Number));
  if ((Math.max(color, bg) + .05) / (Math.min(color, bg) + .05) < 4.5) failures.push('shop thread low contrast');
  for (const selector of ['.folio', '.slide-footer > span:not(.folio)', '.motion-script', '.explanation', '.diagram-caption', '.structure-badge', '.structure-progress']) {
    for (const other of slide.querySelectorAll(selector)) {
      const box = other.getBoundingClientRect();
      if (Math.min(rect.right, box.right) > Math.max(rect.left, box.left) + scale && Math.min(rect.bottom, box.bottom) > Math.max(rect.top, box.top) + scale) failures.push('shop thread collides with ' + selector);
    }
  }
  // Opacity-zero immersive controls still receive pointer hits, but cannot
  // occlude paint. Inspect the first actually painted layer in the stack.
  const hit = document.elementsFromPoint((rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2).find(element => {
    for (let node = element; node; node = node.parentElement) {
      const paint = getComputedStyle(node);
      if (paint.visibility !== 'visible' || paint.display === 'none' || Number(paint.opacity) === 0) return false;
    }
    return true;
  });
  if (!hit || !thread.contains(hit)) failures.push('shop thread occluded');
  return failures;
}
// S14: measure the correspondence a beginner sees, not wrapper presence.
function checkBeginnerDiagrams() {
  const slide = document.querySelector('.slide.active');
  const failures = [];
  if (slide.id === 'heap-layout') {
    const tree = [...slide.querySelectorAll('.heap-tree-node')];
    const cells = [...slide.querySelectorAll('.heap-array-cell')];
    const values = ['1', '3', '5', '8', '7'];
    if (tree.length !== 5 || cells.length !== 5) return ['heap needs five tree nodes AND five contiguous array cells'];
    const scale = slide.getBoundingClientRect().width / 1920;
    for (let i = 0; i < 5; i++) {
      for (const element of [tree[i], cells[i]]) {
        if (element.querySelector('.heap-value')?.textContent !== values[i] || element.querySelector('.heap-index')?.textContent !== 'índice ' + i) failures.push('heap value/index order mismatch at ' + i);
        const value = element.querySelector('.heap-value').getBoundingClientRect();
        const label = element.querySelector('.heap-index').getBoundingClientRect();
        if (Math.abs(value.x + value.width / 2 - label.x - label.width / 2) > scale) failures.push('heap index not horizontally aligned with its value');
        if (parseFloat(getComputedStyle(element.querySelector('.heap-index')).fontSize) < 24) failures.push('heap index too small');
      }
      const visited = tree[i].classList.contains('is-visiting');
      if (visited !== cells[i].classList.contains('is-visiting')) failures.push('heap tree/array highlights disagree');
      for (const element of [tree[i], cells[i]]) {
        const style = getComputedStyle(element.querySelector('rect'));
        if (style.stroke !== (visited ? 'rgb(255, 42, 133)' : 'rgb(148, 201, 210)') || (visited && parseFloat(style.strokeWidth) < 7)) failures.push('heap shared highlight not visibly distinct');
      }
      const box = cells[i].querySelector('rect').getBoundingClientRect();
      if (i && Math.abs(box.left - cells[i - 1].querySelector('rect').getBoundingClientRect().right) > scale) failures.push('heap array is not contiguous');
    }
    const array = slide.querySelector('.heap-array-strip').getBoundingClientRect();
    const drawing = slide.querySelector('.heap-storage').getBoundingClientRect();
    if (array.width < drawing.width * .7 || Math.abs(array.left + array.width / 2 - drawing.left - drawing.width / 2) > scale) failures.push('heap strip not substantial/centered under tree');
    if (array.top <= Math.max(...tree.map(node => node.getBoundingClientRect().bottom))) failures.push('heap array not below complete tree');
  }
  if (slide.id === 'queue-model') {
    const scene = slide.querySelector('[data-motion]');
    const items = [...scene.querySelectorAll('.queue-item')];
    const members = items.filter(item => !item.classList.contains('is-removed') && (!item.classList.contains('queue-incoming') || item.classList.contains('is-moved')));
    const boundary = scene.querySelector('.queue-drawing > .place-outline').getBoundingClientRect();
    const inside = box => box.left >= boundary.left && box.right <= boundary.right && box.top >= boundary.top && box.bottom <= boundary.bottom;
    for (const item of items) {
      const box = item.querySelector('rect').getBoundingClientRect();
      if (members.includes(item) && !inside(box)) failures.push('live queue item outside container: ' + item.textContent.trim());
      if (item.classList.contains('is-removed')) {
        if (box.right > boundary.left) failures.push('departed queue item still inside container');
        const style = getComputedStyle(item);
        if (Number(style.opacity) > .35 || getComputedStyle(item.querySelector('rect')).strokeDasharray === 'none') failures.push('departed queue item looks live');
      }
      if (item.classList.contains('queue-incoming') && !members.includes(item) && box.left < boundary.right) failures.push('pending arrival already inside queue');
    }
    const markers = [...scene.querySelectorAll('.queue-extreme')];
    if (markers.length !== 2 || members.length < 2) return ['queue needs two independent position markers'];
    const scale = slide.getBoundingClientRect().width / 1920;
    for (const [i, target] of [members[0], members.at(-1)].entries()) {
      const marker = markers[i];
      if (marker.closest('.queue-item')) failures.push('queue extreme attached to an item');
      const box = marker.getBoundingClientRect(), item = target.querySelector('rect').getBoundingClientRect();
      if (Math.abs(box.left + box.width / 2 - item.left - item.width / 2) > scale || box.bottom >= item.top) failures.push('queue extreme not pointing at current extreme');
      for (const removed of items.filter(item => item.classList.contains('is-removed'))) {
        if (removed.contains(marker)) failures.push('removed item retained extreme');
      }
    }
    for (const selector of ['.queue-entry-arrow', '.queue-exit-arrow']) {
      const arrow = scene.querySelector(selector);
      if (!arrow || !arrow.getAttribute('d').match(/^M(\d+) (\d+) L(\d+) /) || arrow.getBoundingClientRect().width / scale < 80) failures.push('queue lacks substantial directional flow');
      else {
        const [, start, , end] = arrow.getAttribute('d').match(/^M(\d+) (\d+) L(\d+) /);
        if (Number(start) <= Number(end)) failures.push('queue flow points away from FIFO direction');
      }
    }
  }
  for (const array of slide.querySelectorAll('.array')) {
    const cursor = array.closest('[data-motion]').querySelector('.motion-cursor');
    if (!cursor) continue;
    const pointer = cursor.getBoundingClientRect();
    const scale = slide.getBoundingClientRect().width / 1920;
    for (const cell of array.querySelectorAll('[data-index]')) {
      // Pseudo-elements have no DOMRect API. Reconstruct their painted label
      // lane from the actual computed font/offset and centered cell geometry.
      const style = getComputedStyle(cell, '::before');
      const box = cell.getBoundingClientRect();
      const fontSize = parseFloat(style.fontSize);
      const width = cell.dataset.index.length * fontSize * .7 * scale;
      const left = box.left + box.width / 2 - width / 2;
      const top = box.top + (parseFloat(style.top) + parseFloat(getComputedStyle(cell).borderTopWidth)) * scale;
      const height = (parseFloat(style.lineHeight) || fontSize * 1.4) * scale;
      if (Math.min(pointer.right, left + width) > Math.max(pointer.left, left) && Math.min(pointer.bottom, top + height) > Math.max(pointer.top, top)) failures.push('array cursor obscures index ' + cell.dataset.index);
      if (style.visibility !== 'visible' || Number(style.opacity) === 0 || fontSize < 28) failures.push('array index not legible');
    }
  }
  return failures;
}
// Foundations: visible definitions must survive the unopened prediction gate,
// and every new layout keeps actual glyphs inside its authored stage.
function checkFoundationCopy() {
  const slide = document.querySelector('.slide.active');
  const failures = [];
  const definition = slide.querySelector('.structure-definition');
  const stage = slide.getBoundingClientRect();
  const scale = stage.width / 1920;
  if (definition) {
    for (let node = definition; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.visibility !== 'visible' || style.display === 'none' || Number(style.opacity) < 1) failures.push('definition not painted before prediction');
    }
    const range = document.createRange(); range.selectNodeContents(definition);
    const box = range.getBoundingClientRect();
    if (parseFloat(getComputedStyle(definition).fontSize) < 27 || box.left < stage.left || box.right > stage.right) failures.push('definition not legible/in stage');
    for (const selector of ['h2', '.eyebrow', '[data-prediction-prompt]', '.motion-scene', '.structure-badge']) {
      const other = slide.querySelector(selector).getBoundingClientRect();
      if (Math.min(box.right, other.right) > Math.max(box.left, other.left) + scale && Math.min(box.bottom, other.bottom) > Math.max(box.top, other.top) + scale) failures.push('definition overlaps ' + selector);
    }
  }
  if (slide.classList.contains('foundation-extension') || definition || slide.id === 'array-end') {
    const heading = slide.querySelector('.slide-heading').getBoundingClientRect();
    const scene = slide.querySelector('.motion-scene').getBoundingClientRect();
    if (heading.bottom > scene.top + scale) failures.push('foundation heading overlaps drawing');
    for (const element of slide.querySelectorAll('.structure-definition, .explanation, .diagram-caption, .lead')) {
      if (element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1) failures.push('foundation text overflows: ' + element.className);
      const range = document.createRange(); range.selectNodeContents(element);
      const box = range.getBoundingClientRect();
      if (box.left < stage.left || box.right > stage.right || box.bottom > stage.bottom) failures.push('foundation glyph outside stage');
    }
  }
  if (slide.id === 'array-end') {
    const code = slide.querySelector('.scene-code').getBoundingClientRect();
    for (const element of slide.querySelectorAll('.diagram-caption, .costs')) {
      const box = element.getBoundingClientRect();
      if (Math.min(code.right, box.right) > Math.max(code.left, box.left) + scale && Math.min(code.bottom, box.bottom) > Math.max(code.top, box.top) + scale) failures.push('array-end code overlaps size/capacity evidence');
    }
  }
  if (slide.id === 'array-java-dimensions') {
    const building = slide.querySelector('[data-motion-id="dimension-building"] path').getBoundingClientRect();
    const floor = slide.querySelector('[data-motion-id="dimension-floor"] path').getBoundingClientRect();
    const room = slide.querySelector('[data-motion-id="dimension-room"] rect').getBoundingClientRect();
    if (room.top <= building.top || room.bottom >= floor.top || room.left <= building.left || room.right >= building.right) failures.push('room 2 outside selected floor 1');
  }
  return failures;
}
const foundationProbe = `failures.push(...(${checkFoundationCopy.toString()})());`;
const diagramProbe = `failures.push(...(${checkBeginnerDiagrams.toString()})());`;
const shopProbe = `failures.push(...(${checkShopThread.toString()})());`;
const progressProbe = `failures.push(...(${checkProgressRail.toString()})());`;
// Composition/cursor changes affect every teaching beat: retain each for visual inspection.
const screenshotIds = [...assets.slides.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(match => match[1]);
const screenshots = mkdtempSync(join(tmpdir(), 'data-structure-visual-proof-'));
console.log(`Retained visual evidence: ${screenshots}`);
// Resolve positions from source: inserting a teaching beat cannot silently retarget a check.
const slideIds = [...assets.slides.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(match => match[1]);
// Explicit named cases guard coverage even if a scene is accidentally removed.
const foundationIds = ['memory-cells', 'array-dimensions', 'array-java-dimensions', 'list-variants', 'list-circular'];
const requiredMotionCases = [...foundationIds, 'tree-phonebook', 'tree-order', 'tree-insert', 'tree-inorder', 'tree-height', 'heap-tournament', 'heap-layout', 'heap-insert', 'heap-extract', 'heap-build', 'heap-search-error', 'graph-metro', 'graph-storage', 'graph-bfs', 'graph-path', 'graph-dfs', 'graph-shortest-error', 'graph-visited-error', 'decision-positions', 'decision-networks', 'decision-guide', 'closing'];
const failedCases = [];
const virtualTimeBudget = 20000;
let passedCases = 0;
let selectedCases = 0;
try {
for (const id of requiredMotionCases) assert.ok(slideIds.includes(id), `missing motion case ${id}`);
const openerIds = [...assets.slides.matchAll(/<section class="slide chapter-opener"[^>]+id="([^"]+)"/g)].map(match => match[1]);
const interactionCases = [
  ['record-repeat', 'array-search'], ['record-gate', 'array-drawers'],
  ['record-freeze', 'array-search'], ['record-keys', 'array-search'],
  ['record-reduced', 'array-search'],
  ['decision-positions-key', 'decision-positions'], ['decision-networks-key', 'decision-networks'],
  ['decision-mouse', 'decision-positions'], ['decision-reduced', 'decision-networks'],
  ['decision-cursor', 'decision-positions'],
  ['queue-dequeue', 'queue-model'], ['queue-final', 'queue-model'],
];
for (const [name, slide, reduced, immersive, size, predictionView] of [...slideIds.flatMap((id, index) => [
  ...[false, true].flatMap(immersive => [false, true].map(reduced => [
    id + (immersive ? '-immersive' : '') + (reduced ? '-reduced' : ''),
    index + 1, reduced, immersive, '1280,720', false,
  ])),
  // Desktop headless Chrome clamps innerWidth to 500; narrower screenshots crop,
  // so use an actual 500px phone-sized viewport rather than claiming 390px proof.
  ...((id.startsWith('complexity') || foundationIds.includes(id) || openerIds.includes(id) || id === 'array-end') ? [[id + '-phone', index + 1, false, false, '500,844', false]] : []),
  ...(openerIds.includes(id) ? [false, true].map(reduced => [
    id + '-prediction' + (reduced ? '-reduced' : ''), index + 1, reduced, false, '1280,720', true,
  ]) : []),
]), ...interactionCases.map(([name, id]) => [name, slideIds.indexOf(id) + 1, ['decision-reduced', 'record-reduced'].includes(name), false, '1280,720', false])]) {
  if (process.env.ONLY_CASE && name !== process.env.ONLY_CASE) continue;
  selectedCases++;
  // Keep this branch entirely synchronous: immersive motion can starve Chrome's
  // virtual-time timers. Windowed cases below own the temporal behaviour checks.
  const interaction = interactionCases.some(([candidate]) => candidate === name);
  const probe = interaction ? `
const failures = [];
try {
  await document.fonts.ready;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const key = (key, extra = {}) => {
    const event = new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...extra});
    document.dispatchEvent(event); return event;
  };
  const slide = document.querySelector('.slide.active');
  const scene = slide.querySelector('[data-motion]');
  const chips = () => [...scene.querySelectorAll('[data-motion-step]')];
  const nodes = [...scene.querySelectorAll('[data-motion-id]')];
  const beat = () => chips().findIndex(chip => chip.classList.contains('is-current'));
  const snapshot = () => nodes.map(node => node.className.baseVal ?? node.className).join('|') + '/' + beat();
  const check = (condition, message) => { if (!condition) failures.push(message); };
  const hash = location.hash, historyLength = history.length;
  const name = ${JSON.stringify(name)};
  const replay = document.getElementById('motion-replay');
  check(replay?.textContent === 'Repetir animación' && replay.getAttribute('aria-keyshortcuts') === 'R' && !document.getElementById('deck').contains(replay), 'missing accessible external replay button');
  if (name === 'record-reduced') {
    const final = snapshot();
    check(beat() === chips().length - 1, 'reduced entry not final');
    replay.click(); key('r'); await wait(3000);
    check(snapshot() === final, 'reduced replay changed final state');
    check(!slide.getAnimations({subtree:true}).some(a => a.playState === 'running'), 'reduced replay animating');
    check(nodes.every(node => getComputedStyle(node).transitionDuration === '0s') && getComputedStyle(scene.querySelector('.motion-cursor')).transitionDuration === '0s', 'reduced transitions not disabled');
  }
  if (name === 'record-repeat' || name === 'record-gate') {
    if (name === 'record-gate') {
      check(replay.disabled, 'prediction replay available before reveal');
      replay.click();
      key('r'); await wait(1800);
      check(beat() === -1 && !scene.querySelector('.is-visiting, .is-active, .is-moved'), 'R bypassed unanswered prediction');
      check(getComputedStyle(scene.querySelector('[data-prediction-answer]')).visibility === 'hidden', 'R painted gated answer');
      key(' '); await wait(0);
    }
    key('r'); await wait(0);
    const sequence = [snapshot()];
    check(beat() === 0, 'R did not start at first beat');
    for (let i = 1; i < chips().length; i++) { await wait(810); sequence.push(snapshot()); check(beat() === i, 'first sequence out of order'); }
    const final = snapshot();
    await wait(3000);
    check(snapshot() === final && beat() === chips().length - 1, 'completed run looped instead of holding final state');
    slide.classList.add('playback-observer-probe'); await wait(0);
    Object.defineProperty(document, 'hidden', {configurable:true, value:true}); document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', {configurable:true, value:false}); document.dispatchEvent(new Event('visibilitychange'));
    await wait(900); check(snapshot() === final, 'observer/visibility restarted completed run');
    check(!replay.disabled && getComputedStyle(replay).visibility === 'visible' && replay.getBoundingClientRect().height >= 44, 'revealed replay not visible/usable');
    replay.click(); await wait(0);
    check(snapshot() === sequence[0], 'button did not restore initial visible pose');
    for (let i = 1; i < chips().length; i++) { await wait(810); check(snapshot() === sequence[i], 'repeat sequence differs at beat ' + i); }
    check(location.hash === hash && history.length === historyLength, 'R touched navigation/history');
  }
  if (name === 'record-freeze') {
    key('r'); await wait(300); key('p');
    const frozen = snapshot();
    const painted = () => nodes.map(node => getComputedStyle(node).transform).join('|') + scene.querySelector('.motion-cursor').getBoundingClientRect().x;
    const pose = painted();
    await wait(1800);
    check(snapshot() === frozen && painted() === pose, 'P failed to freeze visible scene in place');
    key('p'); await wait(510);
    check(beat() === 1, 'release did not resume remaining beat time');
    await wait(800); check(beat() === 2, 'release did not continue sequence');
    check(location.hash === hash && history.length === historyLength, 'P touched navigation/history');
  }
  if (name === 'record-keys') {
    const returnToSlide = async () => { history.replaceState(null, '', hash); window.dispatchEvent(new HashChangeEvent('hashchange')); await wait(0); };
    const counter = document.getElementById('slide-counter');
    const initialCounter = counter.textContent;
    key(' '); check(counter.textContent !== initialCounter && location.hash === hash, 'Space no longer reveals');
    key('ArrowLeft'); check(counter.textContent === initialCounter, 'Left no longer reverses reveal');
    key('ArrowRight'); check(counter.textContent !== initialCounter, 'Right no longer reveals');
    await returnToSlide();
    key('i'); check(document.getElementById('slide-index').open, 'I no longer opens index');
    key('Escape'); check(!document.getElementById('slide-index').open, 'Escape no longer closes index');
    key('n'); check(document.getElementById('presenter-notes').open, 'N no longer opens notes');
    key('Escape'); check(!document.getElementById('presenter-notes').open, 'Escape no longer closes notes');
    let fullscreenCalls = 0;
    document.documentElement.requestFullscreen = async () => { fullscreenCalls++; };
    key('f'); check(fullscreenCalls === 1, 'F no longer requests fullscreen');
    for (const value of ['ArrowRight', 'ArrowLeft', ' ', 'PageDown', 'PageUp', 'Home', 'End', 'i', 'f', 'n', 'Escape']) {
      // A capture listener sees the key before either player; no deck-local
      // handler may stop it reaching the shared player's document listener.
      let delivered = false;
      const listener = event => { if (event.key === value) delivered = true; };
      document.addEventListener('keydown', listener);
      key(value); document.removeEventListener('keydown', listener);
      check(delivered, 'shared key shadowed: ' + value);
      document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
    }
    history.replaceState(null, '', hash); window.dispatchEvent(new HashChangeEvent('hashchange')); await wait(0);
    const before = snapshot();
    check(!key('p', {ctrlKey: true}).defaultPrevented, 'modified P captured');
    check(!key('r', {isComposing: true}).defaultPrevented, 'composing R captured');
    document.getElementById('index-toggle').click();
    check(!key('r').defaultPrevented && snapshot() === before, 'R captured inside dialog');
    document.querySelector('dialog[open]').close();
    const button = document.getElementById('next-slide');
    const event = new KeyboardEvent('keydown', {key:'p', bubbles:true, cancelable:true}); button.dispatchEvent(event);
    check(!event.defaultPrevented, 'P captured from focused control');
  }
  if (name.startsWith('queue-')) {
    key('r'); await wait(0);
    const sequence = [];
    // Check both the membership cut and the settled pose at EVERY beat, then
    // the held final state. Do not finish transitions before the first check:
    // that used to hide a live-looking departed item behind correct markers.
    for (let i = 0; i < 5; i++) {
      check(beat() === Math.min(i, 3), 'queue beat/final out of order: ' + i);
      failures.push(...(${checkBeginnerDiagrams.toString()})());
      const live = [...scene.querySelectorAll('.queue-item')].filter(item => !item.classList.contains('is-removed') && (!item.classList.contains('queue-incoming') || item.classList.contains('is-moved'))).map(item => item.textContent.trim());
      sequence.push(live.join(','));
      await wait(700);
      failures.push(...(${checkBeginnerDiagrams.toString()})());
      if (i < 4) await wait(i === 3 ? 1310 : 110);
    }
    check(sequence.join('|') === '8,3,5|3,5|3,5|3,5,7|3,5,7', 'queue contents across one run/final disagree');
    // Leave the requested public beat frozen for the 1280x720 screenshot.
    key('r'); await wait(name === 'queue-dequeue' ? 810 : 2410); key('p');
    failures.push(...(${checkBeginnerDiagrams.toString()})());
    check(beat() === (name === 'queue-dequeue' ? 1 : 3), 'wrong queue screenshot beat');
  }
  if (name.startsWith('decision-')) {
    if (${reduced}) {
      check(beat() === chips().length - 1 && nodes.every(node => getComputedStyle(node.querySelector('small')).visibility === 'visible'), 'reduced initial final state lost');
    }
    const checkSelection = index => {
      const selected = scene.querySelectorAll('.motion-node.is-selected');
      check(selected.length === 1 && selected[0] === nodes[index], 'expected exactly one selected option');
      const style = getComputedStyle(nodes[index]);
      const cursor = scene.querySelector('.motion-cursor');
      check(style.outlineStyle === 'double' && parseFloat(style.outlineWidth) >= 8 && style.outlineColor !== getComputedStyle(cursor).color, 'selection shares cursor colour/shape or is too weak');
      check(getComputedStyle(nodes[index], '::before').content === '"elegida"', 'selection lacks explicit elegida tag');
      for (const node of nodes.filter((_, i) => i !== index)) {
        const inactive = getComputedStyle(node);
        check(!node.classList.contains('is-selected') && inactive.outlineStyle === 'none' && inactive.borderColor !== style.borderColor && inactive.backgroundColor !== style.backgroundColor, 'inactive option looks selected');
      }
    };
    if (name === 'decision-cursor') {
      // Land the tour on Lista, then choose Pila while the unchanged cursor
      // is still departing Lista. Pause through the public recording control.
      key('r'); await wait(810);
      for (const animation of scene.getAnimations({subtree:true})) if (animation.effect.getTiming().iterations !== Infinity) animation.finish();
      check(beat() === 1, 'tour did not reach Lista');
      key('3'); key('p'); await wait(0);
      checkSelection(2);
      const cursor = scene.querySelector('.motion-cursor').getBoundingClientRect();
      const visitor = nodes.reduce((nearest, node) => Math.abs(node.getBoundingClientRect().x + node.getBoundingClientRect().width / 2 - (cursor.x + cursor.width / 2)) < Math.abs(nearest.getBoundingClientRect().x + nearest.getBoundingClientRect().width / 2 - (cursor.x + cursor.width / 2)) ? node : nearest);
      check(visitor === nodes[1] && !visitor.classList.contains('is-selected'), 'unselected cursor visitor marked selected / reproduction lost');
    }
    const select = async index => {
      if (name === 'decision-mouse') chips()[index].click(); else key(String(index + 1));
      await wait(0);
      for (const animation of slide.getAnimations({subtree:true})) if (animation.playState !== 'paused' && animation.effect.getTiming().iterations !== Infinity) animation.finish();
      check(beat() === index, 'choice did not select existing reveal step ' + index);
      checkSelection(index);
      chips().forEach((chip, i) => {
        check(chip.tagName === 'BUTTON' && chip.getAttribute('aria-pressed') === String(i === index), 'chip not accessible/exclusive ' + i);
        const node = nodes.find(node => node.dataset.motionId === chip.dataset.motionStep);
        check(node.classList.contains('is-visiting') === (i === index), 'other option selected ' + i);
        const consequence = node.querySelector('small');
        check((getComputedStyle(consequence).visibility === 'visible') === (i === index), 'consequence paint not exclusive ' + i);
        if (i === index) {
          const box = consequence.getBoundingClientRect(), stage = slide.getBoundingClientRect();
          check(box.height > 8 && parseFloat(getComputedStyle(consequence).fontSize) >= 23 && box.left >= stage.left && box.right <= stage.right, 'selected consequence not legible/in stage');
        }
      });
    };
    if (name !== 'decision-cursor') for (const index of [0, 3, 1, 2]) await select(index);
    const chosen = snapshot(); await wait(1800); check(snapshot() === chosen, 'choice overwritten by automatic loop');
    check(location.hash === hash && history.length === historyLength, 'selection touched navigation/history');
    document.getElementById('next-slide').click(); await wait(0);
    check(!slide.querySelector('.explanation').classList.contains('step-pending'), 'existing step reveal broken');
    check(snapshot() === chosen, 'ordinary reveal cleared choice');
    if (${reduced}) check(!slide.getAnimations({subtree:true}).some(a => a.playState === 'running'), 'reduced selection animating');
    if (name !== 'decision-cursor') {
      key('r'); await wait(0);
      check(!scene.querySelector('.is-selected') && chips().every(chip => chip.getAttribute('aria-pressed') === 'false'), 'repeat retained audience choice');
      check(beat() === (${reduced} ? chips().length - 1 : 0), 'repeat lost ordinary tour / reduced final state');
      // Restore the key-selected pose for visual evidence.
      await select(2);
    }
  }
} catch (error) { failures.push(error.stack); }
Object.defineProperty(document, 'hidden', {configurable:true, value:true}); document.dispatchEvent(new Event('visibilitychange'));
for (const animation of document.querySelector('.slide.active').getAnimations({subtree:true})) if (animation.playState !== 'paused' && animation.effect.getTiming().iterations !== Infinity) animation.finish();
const proof = document.createElement('output'); proof.id = 'browser-proof'; proof.hidden = true;
proof.textContent = failures.length ? failures.join(', ') : 'PASS ${name}'; document.body.append(proof);
` : immersive ? `
const failures = [];
try {
  document.body.classList.add('immersive');
  window.dispatchEvent(new Event('resize'));
  const activeSlide = document.querySelector('.slide.active');
  const steps = activeSlide.querySelectorAll('[data-step]').length;
  for (let i = 0; i < steps; i++) document.getElementById('next-slide').click();
  ${slide === 1 ? "history.replaceState(null, '', '#1'); window.dispatchEvent(new HashChangeEvent('hashchange'));" : ''}
  for (const animation of activeSlide.getAnimations({subtree: true})) {
    if (animation.effect.getTiming().iterations !== Infinity) animation.finish();
  }
  ${progressProbe}
  ${shopProbe}
  ${diagramProbe}
  ${foundationProbe}
  const bounds = activeSlide.getBoundingClientRect();
  const stageScale = bounds.width / 1920;
  if (Math.abs(bounds.width / bounds.height - 16/9) > .001) failures.push('aspect ratio');
  if (bounds.left < -1 || bounds.right > innerWidth + 1 || bounds.top < -1 || bounds.bottom > innerHeight + 1) failures.push('stage outside viewport');
  if (document.querySelectorAll('.slide.active').length !== 1) failures.push('active slide count');
  if (activeSlide !== document.querySelectorAll('.slide')[${slide - 1}]) failures.push('wrong slide');
  if (activeSlide.querySelector('.step-pending')) failures.push('incomplete final state');
  const badge = activeSlide.querySelector('.structure-badge');
  if (!badge) failures.push('missing structure badge');
  else {
    const badgeRect = badge.getBoundingClientRect();
    const badgeStyle = getComputedStyle(badge);
    const badgeToken = badge.querySelector('span')?.textContent.trim() || '';
    if (badgeStyle.display === 'none' || badgeStyle.visibility !== 'visible' || Number(badgeStyle.opacity) < 1) failures.push('structure badge not visible');
    // All badge dimensions and anchor tolerances are expressed in stage units.
    if (badgeRect.width / stageScale < 80 || badgeRect.height / stageScale < 18) failures.push('structure badge has no painted size');
    if (Math.abs((bounds.right - badgeRect.right) / stageScale - 64) > 1) failures.push('structure badge left the top-right anchor');
    if (badgeRect.left < bounds.left - stageScale || badgeRect.top < bounds.top - stageScale || badgeRect.right > bounds.right + stageScale || badgeRect.bottom > bounds.bottom + stageScale) failures.push('structure badge outside the stage');
    if ((badgeRect.bottom - bounds.top) / stageScale > 52) failures.push('structure badge crosses the top rule');
    if (!badge.textContent.replace(badgeToken, '').trim()) failures.push('structure badge names no structure');
    for (const selector of ['.slide-heading', '.eyebrow', '.composition']) {
      const box = activeSlide.querySelector(selector)?.getBoundingClientRect();
      if (box && badgeRect.bottom > box.top + stageScale) failures.push('structure badge overlaps ' + selector);
    }
    for (let ancestor = badge.parentElement; ancestor; ancestor = ancestor.parentElement) {
      const style = getComputedStyle(ancestor);
      if (Number(style.opacity) < 1) failures.push('structure badge has faded ancestor: ' + ancestor.tagName + '.' + ancestor.className);
      if (style.visibility !== 'visible' || style.display === 'none') failures.push('structure badge has hidden ancestor: ' + ancestor.tagName);
    }
    const badgeChapter = (activeSlide.dataset.chapter || '').split('/')[0].trim();
    if (/^\\d+b?$/.test(badgeChapter) && badgeToken !== badgeChapter) failures.push('structure badge chapter drift');
  }
  for (const child of activeSlide.querySelectorAll('h1, h2, pre, .composition, .slide-footer, figure, table, .rule p')) {
    const rect = child.getBoundingClientRect();
    if (rect.left < bounds.left - 1 || rect.right > bounds.right + 1 || rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1) failures.push('content bounds: ' + child.tagName + '.' + child.className);
  }
  for (const motion of activeSlide.querySelectorAll('[data-motion]')) {
    const scene = motion.getBoundingClientRect();
    if (scene.width * scene.height < bounds.width * bounds.height * .40) failures.push('scene area below 40%: ' + Math.round(scene.width * scene.height / (bounds.width * bounds.height) * 100) + '%');
  }
} catch (error) {
  failures.push('probe exception: ' + error.name + ': ' + error.message);
}
const proof = document.createElement('output');
proof.id = 'browser-proof';
proof.hidden = true;
proof.textContent = failures.length ? failures.join(', ') : 'PASS ${name}';
document.body.append(proof);
` : `
// Bind the host-side mode for the experimental timing/pause gates below.
const immersive = false;
const started = document.createElement('output');
started.id = 'browser-probe-start';
started.hidden = true;
started.textContent = ${JSON.stringify(name)};
document.body.append(started);
const failures = [];
try {
// Headless Chrome cannot enter the real Fullscreen API; the player's
// fullscreenchange body-class toggle plus resize is our immersive-mode proxy.
if (${immersive}) {
  document.body.classList.add('immersive');
  window.dispatchEvent(new Event('resize'));
}
started.textContent = 'waiting for fonts';
await document.fonts.ready;
started.textContent = 'checking geometry';
// --window-size includes platform chrome; require the intended width and portrait
// geometry, not an exact innerHeight equal to the outer screenshot height.
if (${JSON.stringify(name)}.endsWith('-phone') && (innerWidth !== 500 || innerHeight <= innerWidth)) failures.push('phone viewport mismatch: ' + innerWidth + 'x' + innerHeight);
// Paint assertions inspect the settled frame, not the player's entry fade.
for (const animation of document.querySelector('.slide.active').getAnimations({subtree: true})) {
  if (animation.effect.getTiming().iterations !== Infinity) animation.finish();
}
${progressProbe}
const opener = document.querySelector('.slide.active.chapter-opener');
if (opener) {
  const scene = opener.querySelector('[data-motion]');
  const prompt = opener.querySelector('[data-prediction-prompt]');
  const snapshot = () => [...scene.querySelectorAll('[data-motion-id]')].map(node => node.className.baseVal ?? node.className).join('|');
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const assertClosed = () => {
    // Entry fades are finite; inspect their settled paint on every re-entry.
    for (const animation of opener.getAnimations({subtree: true})) {
      if (animation.effect.getTiming().iterations !== Infinity) animation.finish();
    }
    ${shopProbe}
    ${foundationProbe}
    if (!prompt || getComputedStyle(prompt).visibility !== 'visible') failures.push('prediction prompt missing');
    const painted = element => {
      for (let node = element; node && node !== opener; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.display === 'none' || style.visibility !== 'visible' || Number(style.opacity) === 0) return false;
      }
      return true;
    };
    const drawing = scene.querySelector('svg.everyday-scene');
    const band = scene.getBoundingClientRect();
    const stage = opener.getBoundingClientRect();
    if (!painted(scene) || !drawing || !painted(drawing)) failures.push('prediction place not painted');
    if (band.width * band.height < stage.width * stage.height * .40 || !drawing || drawing.getBoundingClientRect().height < band.height * .70) failures.push('prediction place below teaching size');
    // Inspect real painted geometry, not only an SVG wrapper with empty space.
    const shapes = drawing ? [...drawing.querySelectorAll('path, rect, circle, ellipse')].filter(painted).map(el => el.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0) : [];
    if (shapes.length < 3 || Math.max(...shapes.map(r => r.right)) - Math.min(...shapes.map(r => r.left)) < band.width * .50 || Math.max(...shapes.map(r => r.bottom)) - Math.min(...shapes.map(r => r.top)) < band.height * .35) failures.push('prediction place has no substantial painted drawing');
    const answers = [...scene.querySelectorAll('[data-prediction-answer], .motion-script, .motion-cursor')];
    if (!answers.length || answers.some(painted)) failures.push('answer visible before prediction reveal');
    if (scene.querySelector('.is-current, .is-moved, .is-removed, .is-visiting, .is-active, .is-compared')) failures.push('prediction resolved before reveal');
    for (const selector of ['.explanation', '.slide-footer > span:not(.folio)']) {
      if (getComputedStyle(opener.querySelector(selector)).visibility !== 'hidden') failures.push('explanation/takeaway spoils prediction');
    }
  };
  assertClosed();
  const initial = snapshot();
  await wait(1800);
  assertClosed();
  if (snapshot() !== initial) failures.push('prediction loop ran while waiting');
  const box = prompt?.getBoundingClientRect();
  if (box) for (const selector of ['.structure-badge', '.eyebrow', 'h2', '.motion-scene']) {
    const other = opener.querySelector(selector).getBoundingClientRect();
    if (Math.min(box.right, other.right) > Math.max(box.left, other.left) + 1 && Math.min(box.bottom, other.bottom) > Math.max(box.top, other.top) + 1) failures.push('prediction overlaps ' + selector);
  }
  document.dispatchEvent(new KeyboardEvent('keydown', {key: ' ', bubbles: true}));
  await wait(0);
  if (getComputedStyle(scene).visibility !== 'visible' || scene.querySelector('.motion-script').getAttribute('aria-hidden') !== 'false' || [...scene.querySelectorAll('[data-prediction-answer]')].some(el => getComputedStyle(el).visibility !== 'visible')) failures.push('first Space did not reveal answer');
  for (const selector of ['.explanation', '.slide-footer > span:not(.folio)']) {
    if (getComputedStyle(opener.querySelector(selector)).visibility !== 'visible') failures.push('first reveal did not explain answer');
  }
  const chips = [...scene.querySelectorAll('[data-motion-step]')];
  if (!chips[${reduced} ? chips.length - 1 : 0].classList.contains('is-current')) failures.push('first reveal started at wrong beat');
  await wait(1700);
  if (!chips.at(-1).classList.contains('is-current')) failures.push('prediction answer did not resolve');
  if (${reduced} && opener.getAnimations({subtree:true}).some(a => a.playState === 'running')) failures.push('prediction reduced motion running');
  document.getElementById('previous-slide').click();
  await wait(0);
  assertClosed();
  document.getElementById('next-slide').click();
  await wait(0);
  if (!chips[${reduced} ? chips.length - 1 : 0].classList.contains('is-current')) failures.push('prediction repeat not deterministic');
  history.replaceState(null, '', '#1'); window.dispatchEvent(new HashChangeEvent('hashchange'));
  await wait(0);
  history.replaceState(null, '', '#${slide}'); window.dispatchEvent(new HashChangeEvent('hashchange'));
  await wait(0);
  assertClosed();
}
const steps = document.querySelector('.slide.active').querySelectorAll('[data-step]').length;
for (let i = 0; i < steps; i++) document.getElementById('next-slide').click();
// Reset cover; diagram stays on its final step, not the next slide.
${slide === 1 ? "history.replaceState(null, '', '#1'); window.dispatchEvent(new HashChangeEvent('hashchange'));" : ''}
// Let the reveal observer install its normal first / reduced final pose before
// sampling stability. The closed prediction gate was asserted separately above.
await new Promise(resolve => setTimeout(resolve, 0));
const activeSlide = document.querySelector('.slide.active');
// Measure settled entry geometry, not the 22px entrance translate.
for (const animation of activeSlide.getAnimations({subtree: true})) {
  if (animation.effect.getTiming().iterations !== Infinity) animation.finish();
}
${shopProbe}
${foundationProbe}
if (activeSlide.id.startsWith('complexity')) {
  for (const card of activeSlide.querySelectorAll('.motion-node')) {
    if (card.scrollWidth > card.clientWidth || card.scrollHeight > card.clientHeight) failures.push('Big O text overflows its card');
  }
}
const bounds = activeSlide.getBoundingClientRect();
const deckBounds = document.getElementById('deck').getBoundingClientRect();
if (Math.abs(bounds.width / bounds.height - 16/9) > .001) failures.push('aspect ratio');
if (bounds.left < deckBounds.left - 1 || bounds.right > deckBounds.right + 1 || bounds.top < deckBounds.top - 1 || bounds.bottom > deckBounds.bottom + 1) failures.push('stage outside viewport');
if (document.querySelectorAll('.slide.active').length !== 1) failures.push('active slide count');
if (activeSlide.querySelector('.step-pending')) failures.push('incomplete final state');
if (activeSlide !== document.querySelectorAll('.slide')[${slide - 1}]) failures.push('wrong slide');
if (getComputedStyle(document.querySelector('.slide:not(.active)')).visibility !== 'hidden') failures.push('inactive visibility');
const badge = activeSlide.querySelector('.structure-badge');
if (!badge) failures.push('missing structure badge');
else {
  const badgeRect = badge.getBoundingClientRect();
  const badgeStyle = getComputedStyle(badge);
  const badgeToken = badge.querySelector('span')?.textContent.trim() || '';
  if (badgeStyle.visibility !== 'visible' || badgeStyle.opacity === '0') failures.push('structure badge not visible');
  // The stage is scaled to the viewport: measure the badge in stage units, not viewport pixels.
  const stageScale = bounds.width / 1920;
  if (badgeRect.width / stageScale < 80 || badgeRect.height / stageScale < 18) failures.push('structure badge has no painted size');
  if (Math.abs((bounds.right - badgeRect.right) / stageScale - 64) > 1) failures.push('structure badge left the top-right anchor');
  if (badgeRect.left < bounds.left - 1 || badgeRect.top < bounds.top - 1 || badgeRect.right > bounds.right + 1 || badgeRect.bottom > bounds.bottom + 1) failures.push('structure badge outside the stage');
  if ((badgeRect.bottom - bounds.top) / bounds.height * 1080 > 52) failures.push('structure badge crosses the top rule');
  if (!badge.textContent.replace(badgeToken, '').trim()) failures.push('structure badge names no structure');
  for (const selector of ['.slide-heading', '.eyebrow', '.composition']) {
    const box = activeSlide.querySelector(selector)?.getBoundingClientRect();
    if (box && badgeRect.bottom > box.top + 1) failures.push('structure badge overlaps ' + selector);
  }
  if (${immersive}) {
    for (let ancestor = badge.parentElement; ancestor; ancestor = ancestor.parentElement) {
      if (Number(getComputedStyle(ancestor).opacity) < 1) failures.push('structure badge has faded ancestor: ' + ancestor.tagName + '.' + ancestor.className);
    }
  }
  const badgeChapter = (activeSlide.dataset.chapter || '').split('/')[0].trim();
  if (/^\\d+b?$/.test(badgeChapter) && badgeToken !== badgeChapter) failures.push('structure badge chapter drift');
}
for (const child of activeSlide.querySelectorAll('h1, h2, pre, .composition, .slide-footer, figure, table, .rule p')) {
  const rect = child.getBoundingClientRect();
  if (rect.left < bounds.left - 1 || rect.right > bounds.right + 1 || rect.bottom > bounds.bottom + 1) failures.push('content bounds: ' + child.tagName + '.' + child.className + ' / bottom=' + Math.round((rect.bottom - bounds.top) / bounds.height * 1080));
}
const contentBottom = Math.max(...[...activeSlide.querySelectorAll('.composition > *, .composition > div > *')].filter(el => getComputedStyle(el).display !== 'contents').map(el => el.getBoundingClientRect().bottom));
if (activeSlide.querySelector('[data-motion]') && bounds.bottom - contentBottom > bounds.height * .15) failures.push('unused bottom exceeds 15%');
const footer = activeSlide.querySelector('.slide-footer').getBoundingClientRect();
// Measure painted teaching text/chips, not a wrapper's reserved empty height.
const teachingBottom = Math.max(...[...activeSlide.querySelectorAll('.motion-script, .composition h3, .composition p, .composition pre, .composition table')].map(el => el.getBoundingClientRect().bottom));
if (activeSlide.querySelector('[data-motion]') && (footer.top - teachingBottom) / bounds.height * 720 > 18) failures.push('empty band above footer exceeds 18px');
if (activeSlide.querySelector('[data-motion]') && footer.bottom >= bounds.bottom - bounds.height * 52 / 1080) failures.push('footer crosses bottom rule');
const composition = activeSlide.querySelector('.composition');
const evidenceWalker = composition && document.createTreeWalker(composition, NodeFilter.SHOW_TEXT);
while (evidenceWalker?.nextNode()) {
  const node = evidenceWalker.currentNode;
  if (!node.textContent.trim() || node.parentElement.closest('.motion-cursor, .sr-only')) continue;
  const range = document.createRange(); range.selectNodeContents(node);
  for (const rect of range.getClientRects()) {
    if (rect.width && rect.height && rect.bottom > footer.top - bounds.height * 6 / 1080) failures.push('evidence crowds footer: ' + node.textContent.trim());
  }
}
for (const rail of activeSlide.querySelectorAll('.motion-rail, .array')) {
  if (getComputedStyle(rail).flexWrap !== 'nowrap') failures.push('rail can wrap');
}
document.dispatchEvent(new KeyboardEvent('keydown', {key: 'n', bubbles: true}));
if (!document.getElementById('presenter-notes').open) failures.push('N did not open notes');
document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
if (document.getElementById('presenter-notes').open) failures.push('Escape did not close notes');
if (matchMedia('(prefers-reduced-motion: reduce)').matches !== ${reduced}) failures.push('motion preference');
if (${reduced} && activeSlide.getAnimations({subtree: true}).some(a => a.playState === 'running')) failures.push('running reduced animation');
if (${JSON.stringify(requiredMotionCases)}.includes(${JSON.stringify(slideIds[slide - 1])}) && !activeSlide.querySelector('[data-motion]')) failures.push('required scene missing motion');
for (const motion of activeSlide.querySelectorAll('[data-motion]')) {
    started.textContent = 'checking motion ' + motion.dataset.motion;
    const snapshot = () => [...motion.querySelectorAll('[data-motion-id]')].map(node => node.className.baseVal ?? node.className).join('|');
    const before = snapshot();
    await new Promise(resolve => setTimeout(resolve, 950));
    const wasFinal = motion.querySelector('[data-motion-step]:last-child')?.classList.contains('is-current');
    if (${reduced} ? snapshot() !== before : snapshot() === before && !wasFinal) failures.push('motion class timing');
    const scene = motion.getBoundingClientRect();
    if (motion.matches('.motion-scene')) {
      const drawing = motion.querySelector('svg, .array, .motion-rail, .branch-scene, .descent-rail, .inorder-scene, .degenerate-chain, .build-states, .index-tree, .swap-tree, .metro-map, .wave-levels, .decision-rail, table');
      if (!drawing || drawing.getBoundingClientRect().height < scene.height * .70) failures.push('drawing height below 70% of hero band');
      const observedBeats = new Set();
      const checkLabels = () => {
      observedBeats.add([...motion.querySelectorAll('[data-motion-step]')].findIndex(step => step.classList.contains('is-current')));
      // Settle finite transitions before comparing actual painted label lanes.
      for (const animation of motion.getAnimations({subtree: true})) {
        if (animation.effect.getTiming().iterations !== Infinity) animation.finish();
      }
      ${diagramProbe}
      const panel = motion.getBoundingClientRect();
      const cursor = motion.querySelector('.motion-cursor')?.getBoundingClientRect();
      if (cursor && (cursor.top <= panel.top + 1 || cursor.bottom >= panel.bottom - 1 || cursor.left <= panel.left || cursor.right >= panel.right)) failures.push('cursor crosses panel rule');
      const labels = [];
      const walker = document.createTreeWalker(motion, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.textContent.trim() || node.parentElement.closest('.motion-cursor, .sr-only')) continue;
        let visible = true;
        for (let parent = node.parentElement; parent && parent !== motion; parent = parent.parentElement) {
          const style = getComputedStyle(parent);
          if (style.visibility === 'hidden' || Number(style.opacity) === 0) visible = false;
        }
        if (!visible) continue;
        const range = document.createRange(); range.selectNodeContents(node);
        for (const rect of range.getClientRects()) if (rect.width && rect.height) labels.push({rect, text: node.textContent.trim()});
      }
      for (const label of labels) {
        if (label.rect.top <= panel.top + 1 || label.rect.bottom >= panel.bottom - 1) failures.push('label on panel rule: ' + label.text);
      }
      for (let a = 0; a < labels.length; a++) for (let b = a + 1; b < labels.length; b++) {
        const x = labels[a], y = labels[b];
        if (Math.min(x.rect.right, y.rect.right) - Math.max(x.rect.left, y.rect.left) > 1 && Math.min(x.rect.bottom, y.rect.bottom) - Math.max(x.rect.top, y.rect.top) > 1) failures.push('text collision: ' + x.text + ' / ' + y.text);
      }
      };
      // Replay explicitly so geometry still covers EVERY beat after one-run
      // playback; prior timing checks may already have reached the final state.
      if (!${reduced}) {
        document.getElementById('motion-replay').click();
        await new Promise(resolve => setTimeout(resolve, 0));
      }
      checkLabels();
      if (!${reduced}) {
        // Visit one complete run, including retained moves and final-state hold.
        // Timed motion sampling is also a per-slide behaviour, already covered by the
        // windowed case. Under immersive mode Chrome stops advancing virtual time while
        // this scene animates, so the samples never fire; the immersive concern here is
        // geometry and paint, which the static checks below still cover.
        if (!immersive) {
        for (let beat = 0; beat < motion.querySelectorAll('[data-motion-step]').length + 2; beat++) {
          await new Promise(resolve => setTimeout(resolve, 800));
          checkLabels();
        }
        }
      }
      if (!${reduced} && (activeSlide.matches('#heap-layout, #queue-model') || motion.querySelector('.array')) && observedBeats.size !== motion.querySelectorAll('[data-motion-step]').length) failures.push('beginner checks did not observe every scripted beat');
    }
    if (scene.width * scene.height < bounds.width * bounds.height * .40) failures.push('scene area below 40%: ' + Math.round(scene.width * scene.height / (bounds.width * bounds.height) * 100) + '%');
    const current = motion.querySelector('[data-motion-step].is-current');
    if (current) {
      const text = current.textContent.trim();
      const occurrences = motion.innerText.split(text).length - 1;
      if (occurrences !== 1) failures.push('visible narration repeated: ' + text + ' (' + occurrences + ')');
    }
    if (motion.querySelector('[data-motion-status]')) failures.push('duplicate status node');
    started.textContent = 'after motion checks ' + Math.round(performance.now()) + 'ms';
    // Pause/replay is a per-slide timing contract, not a layout one: this slide's
    // windowed case already asserts it, and duplicating it under immersive mode
    // stalled virtual-time timers on array-end without testing anything new.
    if (!immersive) {
    started.textContent = 'checking pause/replay ' + motion.dataset.motion;
    history.replaceState(null, '', '#1');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    started.textContent = 'waiting for hidden-slide mutations';
    await new Promise(resolve => setTimeout(resolve, 0));
    const paused = snapshot();
    started.textContent = 'waiting for pause sample';
    await new Promise(resolve => setTimeout(resolve, 950));
    if (snapshot() !== paused) failures.push('hidden motion still running');
    history.replaceState(null, '', '#${slide}');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    started.textContent = 'waiting for replay mutations';
    await new Promise(resolve => setTimeout(resolve, 0));
    // A chapter opener re-enters at its question, never an unsolicited answer.
    if (activeSlide.matches('.chapter-opener')) {
      document.getElementById('next-slide').click();
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    const replay = snapshot();
    started.textContent = 'waiting for replay sample at ' + Math.round(performance.now()) + 'ms; hidden=' + document.hidden;
    await new Promise(resolve => setTimeout(resolve, 950));
    if (!${reduced} && snapshot() === replay) failures.push('replay did not restart');
    }
}
// Replay resets manual reveals; restore them for the screenshot, not the next slide.
const replaySteps = activeSlide.querySelectorAll('[data-step]').length;
for (let i = 0; i < replaySteps; i++) {
  if (activeSlide.querySelector('.step-pending')) document.getElementById('next-slide').click();
}
if (${predictionView}) {
  history.replaceState(null, '', '#${slide}');
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  await new Promise(resolve => setTimeout(resolve, 0));
}
// Freeze only AFTER the public timing/pause/replay assertions. This prevents
// another loop tick between the probe and Chrome's screenshot from combining
// a new chip with the previous cursor's in-flight transition.
Object.defineProperty(document, 'hidden', { configurable: true, value: true });
document.dispatchEvent(new Event('visibilitychange'));
// Headless virtual time does not reliably advance compositor animations.
// Capture the settled finite state, without disabling the tested motion contract.
for (const animation of activeSlide.getAnimations({subtree: true})) {
  if (animation.effect.getTiming().iterations !== Infinity) animation.finish();
}
// Re-entry through public navigation must update the same singleton rail.
${progressProbe}
} catch (error) {
  failures.push('probe exception: ' + error.name + ': ' + error.message);
}
started.textContent = 'writing proof ' + Math.round(performance.now()) + 'ms';
const proof = document.createElement('output');
proof.id = 'browser-proof';
proof.hidden = true;
proof.textContent = failures.length ? failures.join(', ') : 'PASS ${name}';
document.body.append(proof);
// The DOM dump can freeze on the last write under immersive virtual time; the title
// is serialised early and reliably, so the verdict travels on both channels.
document.title = proof.textContent;
`;
  const html = join(scratch, `${name}.html`);
  writeFileSync(html, renderPresentation({ ...assets, controller: assets.controller + probe }));
  const output = execFileSync(chrome, [
    '--headless', '--disable-gpu', '--no-sandbox', '--disable-background-networking',
    '--no-first-run', '--no-default-browser-check', `--user-data-dir=${join(scratch, `profile-${name}`)}`,
    `--window-size=${size}`, '--hide-scrollbars', `--virtual-time-budget=${virtualTimeBudget}`,
    ...(reduced ? ['--force-prefers-reduced-motion=reduce'] : []),
    `--screenshot=${join(scratch, `${name}.png`)}`, '--dump-dom',
    `${pathToFileURL(html).href}#${slide}`,
  ], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  const passed = output.includes(`id="browser-proof" hidden="">PASS ${name}</output>`)
    || output.includes(`<title>PASS ${name}</title>`);
  if (!passed) {
    const finalProof = output.match(/<output id="browser-proof"[^>]*>(.*?)<\/output>/)?.[1]
      || output.match(/<title>(.*?)<\/title>/)?.[1];
    const diagnostic = output.includes('id="browser-probe-start"')
      ? `probe did not finish within the budget (${virtualTimeBudget}ms); ${output.match(/<output id="browser-probe-start"[^>]*>(.*?)<\/output>/)?.[1] || 'started'}`
      : 'probe did not execute';
    const failure = `${name}: ${finalProof || diagnostic}`;
    failedCases.push(failure);
    console.error(`FAIL ${failure}`);
  }
  if (!reduced && screenshotIds.includes(slideIds[slide - 1])) {
    const retained = join(screenshots, `${name}.png`);
    copyFileSync(join(scratch, `${name}.png`), retained);
    console.log(`SCREENSHOT ${retained}`);
  }
  if (passed) {
    passedCases++;
    console.log(`PASS ${name}: ${interaction ? 'public interaction, visible beat/consequence and navigation preservation' : 'screenshot, fixed 16:9 fit, active visibility, content bounds'}, ${immersive ? 'synchronous immersive badge paint/anchor, scene area' : 'N/Escape, motion timing/pause/replay' + (reduced ? ', static final state' : '')}`);
  }
}
console.log(`Browser cases: ${passedCases} passed, ${failedCases.length} failed, ${selectedCases} selected`);
assert.ok(selectedCases > 0, `ONLY_CASE matched no case: ${process.env.ONLY_CASE}`);
assert.equal(failedCases.length, 0, failedCases.join('\n'));
} finally {
  // This checker owns only its freshly-created system-temp subtree.
  rmSync(scratch, { recursive: true, force: true });
}
