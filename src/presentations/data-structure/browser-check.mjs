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
  controller: inlineModules(read('../shared/player.js'), read('./notes.mjs'), read('./motion.mjs')),
  offline: true,
};
console.log(`Browser scratch (removed in teardown): ${scratch}`);
// Composition/cursor changes affect every teaching beat: retain each for visual inspection.
const screenshotIds = [...assets.slides.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(match => match[1]);
const screenshots = mkdtempSync(join(tmpdir(), 'data-structure-visual-proof-'));
console.log(`Retained visual evidence: ${screenshots}`);
// Resolve positions from source: inserting a teaching beat cannot silently retarget a check.
const slideIds = [...assets.slides.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(match => match[1]);
// Explicit named cases guard coverage even if a scene is accidentally removed.
const requiredMotionCases = ['tree-phonebook', 'tree-order', 'tree-insert', 'tree-inorder', 'tree-height', 'heap-tournament', 'heap-layout', 'heap-insert', 'heap-extract', 'heap-build', 'heap-search-error', 'graph-metro', 'graph-storage', 'graph-bfs', 'graph-path', 'graph-dfs', 'graph-shortest-error', 'graph-visited-error', 'decision-positions', 'decision-networks', 'decision-guide', 'closing'];
const failedCases = [];
try {
for (const id of requiredMotionCases) assert.ok(slideIds.includes(id), `missing motion case ${id}`);
for (const [name, slide, reduced, size] of slideIds.flatMap((id, index) => [
  [id, index + 1, false, '1280,720'], [id + '-reduced', index + 1, true, '1280,720'],
])) {
  const probe = `
await document.fonts.ready;
const steps = document.querySelector('.slide.active').querySelectorAll('[data-step]').length;
for (let i = 0; i < steps; i++) document.getElementById('next-slide').click();
// Reset cover; diagram stays on its final step, not the next slide.
${slide === 1 ? "history.replaceState(null, '', '#1'); window.dispatchEvent(new HashChangeEvent('hashchange'));" : ''}
const activeSlide = document.querySelector('.slide.active');
// Measure settled entry geometry, not the 22px entrance translate.
for (const animation of activeSlide.getAnimations({subtree: true})) {
  if (animation.effect.getTiming().iterations !== Infinity) animation.finish();
}
const bounds = activeSlide.getBoundingClientRect();
const deckBounds = document.getElementById('deck').getBoundingClientRect();
const failures = [];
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
  if (badgeRect.left < bounds.left + bounds.width / 2) failures.push('structure badge left the top-right anchor');
  if (badgeRect.top < bounds.top - 1 || badgeRect.right > bounds.right + 1) failures.push('structure badge outside the stage');
  if ((badgeRect.bottom - bounds.top) / bounds.height * 1080 > 52) failures.push('structure badge crosses the top rule');
  if (!badge.textContent.replace(badgeToken, '').trim()) failures.push('structure badge names no structure');
  const headingBox = activeSlide.querySelector('.slide-heading')?.getBoundingClientRect();
  if (headingBox && badgeRect.bottom > headingBox.top) failures.push('structure badge overlaps the heading');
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
if (${JSON.stringify(requiredMotionCases)}.includes('${name}'.replace(/-reduced$/, '')) && !activeSlide.querySelector('[data-motion]')) failures.push('required scene missing motion');
for (const motion of activeSlide.querySelectorAll('[data-motion]')) {
    const snapshot = () => [...motion.querySelectorAll('[data-motion-id]')].map(node => node.className.baseVal ?? node.className).join('|');
    const before = snapshot();
    await new Promise(resolve => setTimeout(resolve, 950));
    if (${reduced} ? snapshot() !== before : snapshot() === before) failures.push('motion class timing');
    const scene = motion.getBoundingClientRect();
    if (motion.matches('.motion-scene')) {
      const drawing = motion.querySelector('svg, .array, .motion-rail, .branch-scene, .descent-rail, .inorder-scene, .degenerate-chain, .build-states, .index-tree, .swap-tree, .metro-map, .wave-levels, .decision-rail, table');
      if (!drawing || drawing.getBoundingClientRect().height < scene.height * .70) failures.push('drawing height below 70% of hero band');
      const checkLabels = () => {
      // Settle finite transitions before comparing actual painted label lanes.
      for (const animation of motion.getAnimations({subtree: true})) {
        if (animation.effect.getTiming().iterations !== Infinity) animation.finish();
      }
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
      checkLabels();
      if (!${reduced}) {
        // Visit a complete loop, including retained move states and backtracking.
        for (let beat = 0; beat < motion.querySelectorAll('[data-motion-step]').length + 2; beat++) {
          await new Promise(resolve => setTimeout(resolve, 800));
          checkLabels();
        }
      }
    }
    if (scene.width * scene.height < bounds.width * bounds.height * .40) failures.push('scene area below 40%: ' + Math.round(scene.width * scene.height / (bounds.width * bounds.height) * 100) + '%');
    const current = motion.querySelector('[data-motion-step].is-current');
    if (current) {
      const text = current.textContent.trim();
      const occurrences = motion.innerText.split(text).length - 1;
      if (occurrences !== 1) failures.push('visible narration repeated: ' + text + ' (' + occurrences + ')');
    }
    if (motion.querySelector('[data-motion-status]')) failures.push('duplicate status node');
    history.replaceState(null, '', '#1');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await new Promise(resolve => setTimeout(resolve, 0));
    const paused = snapshot();
    await new Promise(resolve => setTimeout(resolve, 950));
    if (snapshot() !== paused) failures.push('hidden motion still running');
    history.replaceState(null, '', '#${slide}');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await new Promise(resolve => setTimeout(resolve, 0));
    const replay = snapshot();
    await new Promise(resolve => setTimeout(resolve, 950));
    if (!${reduced} && snapshot() === replay) failures.push('replay did not restart');
}
// Replay resets manual reveals; restore them for the screenshot, not the next slide.
const replaySteps = activeSlide.querySelectorAll('[data-step]').length;
for (let i = 0; i < replaySteps; i++) {
  if (activeSlide.querySelector('.step-pending')) document.getElementById('next-slide').click();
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
    `--window-size=${size}`, '--hide-scrollbars', '--virtual-time-budget=20000',
    ...(reduced ? ['--force-prefers-reduced-motion=reduce'] : []),
    `--screenshot=${join(scratch, `${name}.png`)}`, '--dump-dom',
    `${pathToFileURL(html).href}#${slide}`,
  ], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  const passed = output.includes(`id="browser-proof" hidden="">PASS ${name}</output>`);
  if (!passed) {
    const failure = `${name}: ${output.match(/<output[^>]*>.*?<\/output>/)?.[0] || 'probe did not execute'}`;
    failedCases.push(failure);
    console.error(`FAIL ${failure}`);
  }
  if (!reduced && screenshotIds.includes(name)) {
    const retained = join(screenshots, `${name}.png`);
    copyFileSync(join(scratch, `${name}.png`), retained);
    console.log(`SCREENSHOT ${retained}`);
  }
  if (passed) console.log(`PASS ${name}: screenshot, fixed 16:9 fit, active visibility, content bounds, N/Escape, motion timing/pause/replay${reduced ? ', static final state' : ''}`);
}
assert.equal(failedCases.length, 0, failedCases.join('\n'));
} finally {
  // This checker owns only its freshly-created system-temp subtree.
  rmSync(scratch, { recursive: true, force: true });
}
