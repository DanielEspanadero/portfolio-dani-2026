import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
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
  controller: inlineModules(read('../shared/player.js'), read('./notes.mjs')),
  offline: true,
};
console.log(`Browser scratch (screenshots retained for inspection): ${scratch}`);
for (const [name, slide, reduced, size] of [
  ['cover', 1, false, '1280,720'], ['diagram', 11, false, '1280,720'],
  ['reduced', 11, true, '1280,720'],
  ...Array.from({ length: 8 }, (_, i) => [
    [`chapter-${i + 13}`, i + 13, false, '1280,720'],
    [`chapter-${i + 13}-reduced`, i + 13, true, '1280,720'],
  ]).flat(),
  ...[
    ['tree', 21], ['tree-height', 22], ['heap', 23], ['heap-insert', 24],
    ['heap-extract', 25], ['graph', 26], ['graph-bfs', 27], ['graph-dfs', 28],
    ['summary', 29], ['closing', 30],
  ].flatMap(([name, slide]) => [
    [name, slide, false, '1280,720'],
    [`${name}-reduced`, slide, true, '1280,720'],
  ]),
]) {
  const probe = `
await document.fonts.ready;
const steps = document.querySelector('.slide.active').querySelectorAll('[data-step]').length;
for (let i = 0; i < steps; i++) document.getElementById('next-slide').click();
// Reset cover; diagram stays on its final step, not the next slide.
${slide === 1 ? "history.replaceState(null, '', '#1'); window.dispatchEvent(new HashChangeEvent('hashchange'));" : ''}
const activeSlide = document.querySelector('.slide.active');
const bounds = activeSlide.getBoundingClientRect();
const deckBounds = document.getElementById('deck').getBoundingClientRect();
const failures = [];
if (Math.abs(bounds.width / bounds.height - 16/9) > .001) failures.push('aspect ratio');
if (bounds.left < deckBounds.left - 1 || bounds.right > deckBounds.right + 1 || bounds.top < deckBounds.top - 1 || bounds.bottom > deckBounds.bottom + 1) failures.push('stage outside viewport');
if (document.querySelectorAll('.slide.active').length !== 1) failures.push('active slide count');
if (activeSlide.querySelector('.step-pending')) failures.push('incomplete final state');
if (activeSlide !== document.querySelectorAll('.slide')[${slide - 1}]) failures.push('wrong slide');
if (getComputedStyle(document.querySelector('.slide:not(.active)')).visibility !== 'hidden') failures.push('inactive visibility');
for (const child of activeSlide.querySelectorAll('h1, h2, pre, .composition, .slide-footer, figure, table, .rule p')) {
  const rect = child.getBoundingClientRect();
  if (rect.left < bounds.left - 1 || rect.right > bounds.right + 1 || rect.bottom > bounds.bottom + 1) failures.push('content bounds');
}
document.dispatchEvent(new KeyboardEvent('keydown', {key: 'n', bubbles: true}));
if (!document.getElementById('presenter-notes').open) failures.push('N did not open notes');
document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
if (document.getElementById('presenter-notes').open) failures.push('Escape did not close notes');
if (matchMedia('(prefers-reduced-motion: reduce)').matches !== ${reduced}) failures.push('motion preference');
if (${reduced} && activeSlide.getAnimations({subtree: true}).some(a => a.playState === 'running')) failures.push('running reduced animation');
// Headless virtual time does not reliably advance compositor animations.
// Capture the finite final state explicitly, without disabling the motion contract.
for (const animation of activeSlide.getAnimations({subtree: true})) animation.finish();
const proof = document.createElement('output');
proof.id = 'browser-proof';
proof.hidden = true;
proof.textContent = failures.length ? failures.join(', ') : 'PASS ${name}';
document.body.append(proof);
`;
  const html = join(scratch, `${name}.html`);
  writeFileSync(html, renderPresentation({ ...assets, controller: assets.controller + probe }));
  const output = execFileSync(chrome, [
    '--headless', '--disable-gpu', '--no-sandbox', '--disable-background-networking',
    '--no-first-run', '--no-default-browser-check', `--user-data-dir=${join(scratch, `profile-${name}`)}`,
    `--window-size=${size}`, '--hide-scrollbars', '--virtual-time-budget=2200',
    ...(reduced ? ['--force-prefers-reduced-motion=reduce'] : []),
    `--screenshot=${join(scratch, `${name}.png`)}`, '--dump-dom',
    `${pathToFileURL(html).href}#${slide}`,
  ], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  assert.ok(output.includes(`id="browser-proof" hidden="">PASS ${name}</output>`), `${name}: ${output.match(/<output[^>]*>.*?<\/output>/)?.[0] || 'probe did not execute'}`);
  console.log(`PASS ${name}: screenshot, fixed 16:9 fit, active visibility, content bounds, N/Escape${reduced ? ', no running motion' : ''}`);
}
