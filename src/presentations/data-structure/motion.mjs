/** Deck-local, import-free scripts: DOM order is execution order (800 ms per beat).
 * Transient markers travel; moved/removed nodes retain their completed operation.
 * Markup is the readable final state even before this enhancement mounts.
 * Opener scenes reuse the player's first data-step reveal as a prediction gate.
 */
export function initDiagramMotion(doc = document, win = window) {
  const deck = doc.querySelector('#deck');
  if (!deck || deck.dataset.motionMounted) return;
  deck.dataset.motionMounted = 'true';
  const preference = win.matchMedia('(prefers-reduced-motion: reduce)');
  const states = ['is-visiting', 'is-active', 'is-compared', 'is-moved', 'is-removed'];
  const motions = [...deck.querySelectorAll('[data-motion]')].map(block => {
    const slide = block.closest('[data-slide]');
    const nodes = [...block.querySelectorAll('[data-motion-id]')];
    const steps = [...block.querySelectorAll('[data-motion-step]')];
    // A scene whose active node already carries an explicit outline opts out:
    // a marker would double the signal and can straddle the panel rule.
    const wantsCursor = block.dataset.motionCursor !== 'none';
    const cursor = doc.createElement('span');
    if (wantsCursor) {
      cursor.className = 'motion-cursor';
      cursor.textContent = '▼';
      cursor.setAttribute('aria-hidden', 'true');
      block.append(cursor);
    }
    block.dataset.motionReady = 'true';
    const reveal = block.querySelector('.motion-script[data-step]');
    let timer = null;
    let running = false;
    let index = 0;
    function apply(end) {
      nodes.forEach(node => node.classList.remove(...states));
      steps.forEach((step, offset) => step.classList.toggle('is-current', offset === end));
      for (let offset = 0; offset <= end; offset++) {
        const step = steps[offset];
        const state = step.dataset.state || 'is-visiting';
        if (!states.includes(state)) continue;
        if (offset !== end && !['is-moved', 'is-removed'].includes(state)) continue;
        const targets = step.dataset.motionStep.split(/\s+/);
        nodes.filter(node => targets.includes(node.dataset.motionId)).forEach(node => node.classList.add(state));
      }
      const target = nodes.find(node => node.dataset.motionId === steps[end].dataset.motionStep.split(/\s+/)[0]);
      if (target) {
        const outer = block.getBoundingClientRect();
        const inner = target.getBoundingClientRect();
        const scale = outer.width / block.offsetWidth || 1;
        let x = (inner.left - outer.left + inner.width / 2) / scale - 24;
        let y = (inner.top - outer.top) / scale - 50;
        // A root near the upper rule has no lane above it. Point beside it
        // instead of straddling the rule or covering the value inside it.
        if (y < 14) {
          x = (inner.right - outer.left) / scale + 16;
          y = (inner.top - outer.top + inner.height / 2) / scale - 24;
        }
        x = Math.max(14, Math.min(x, block.offsetWidth - 62));
        // Keep the glyph clear of the scene's upper rule on every slide.
        y = Math.max(56, y);
        cursor.style.transform = `translate(${x}px, ${y}px)`;
      }
    }
    function tick() {
      apply(index);
      const last = index === steps.length - 1;
      index = last ? 0 : index + 1;
      timer = win.setTimeout(tick, last ? 2000 : 800);
    }
    function sync() {
      const visible = slide?.classList.contains('active') && !slide.hidden && !doc.hidden;
      // The player owns reveal state, including Space, Previous and URL re-entry.
      // Keep the everyday place drawn; only the answer script owns the reveal.
      if (reveal?.classList.contains('step-pending')) {
        win.clearTimeout(timer);
        timer = null;
        running = false;
        index = 0;
        nodes.forEach(node => node.classList.remove(...states));
        steps.forEach(step => step.classList.remove('is-current'));
        return;
      }
      if (!visible || preference.matches) {
        win.clearTimeout(timer);
        timer = null;
        running = false;
        if (preference.matches && steps.length) apply(steps.length - 1);
        return;
      }
      if (!running && steps.length) {
        running = true;
        index = 0;
        tick();
      }
    }
    return { sync, slide };
  });
  const syncMotion = () => motions.forEach(motion => motion.sync());
  // Observe only player-owned slide/reveal classes, never our own node classes.
  const motionObserver = new MutationObserver(records => {
    if (records.some(record => record.target.hasAttribute('data-slide') ||
      record.target.matches('.motion-script[data-step]'))) syncMotion();
  });
  motionObserver.observe(deck, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
  preference.addEventListener('change', syncMotion);
  doc.addEventListener('visibilitychange', syncMotion);
  syncMotion();
}

if (typeof document !== 'undefined') initDiagramMotion();
