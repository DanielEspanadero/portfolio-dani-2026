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
    const decision = ['decision-positions', 'decision-networks'].includes(slide?.id);
    // Enhance the existing chips, preserving their text, order and step targets.
    const steps = [...block.querySelectorAll('[data-motion-step]')].map(step => {
      if (!decision) return step;
      const button = doc.createElement('button');
      button.type = 'button';
      button.dataset.motionStep = step.dataset.motionStep;
      if (step.dataset.state) button.dataset.state = step.dataset.state;
      button.textContent = step.textContent;
      button.setAttribute('aria-pressed', 'false');
      step.replaceWith(button);
      return button;
    });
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
    let completed = false;
    let index = 0;
    let frozen = false;
    let chosen = false;
    let deadline = 0;
    let remaining = 800;
    let pausedAnimations = [];
    function apply(end) {
      nodes.forEach(node => node.classList.remove(...states));
      steps.forEach((step, offset) => {
        step.classList.toggle('is-current', offset === end);
        if (decision) step.setAttribute('aria-pressed', String(chosen && offset === end));
      });
      if (decision) nodes.forEach(node => node.classList.toggle('is-selected', chosen && node.dataset.motionId === steps[end].dataset.motionStep));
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
        // Arrays reserve their upper lane for the index. Point upwards from
        // below the cell, so both the index and its value remain readable.
        const arrayCell = target.matches('.array .cell');
        cursor.textContent = arrayCell ? '▲' : '▼';
        if (arrayCell) y = (inner.bottom - outer.top) / scale + 20;
        // A root near the upper rule has no lane above it. Point beside it
        // instead of straddling the rule or covering the value inside it.
        if (!arrayCell && y < 14) {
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
      timer = null;
      apply(index);
      completed = index === steps.length - 1;
      if (!completed) {
        index++;
        schedule(800);
      }
    }
    function schedule(delay) {
      remaining = delay;
      deadline = win.performance.now() + delay;
      timer = win.setTimeout(tick, delay);
    }
    function stop() {
      win.clearTimeout(timer);
      timer = null;
    }
    function settle() {
      pausedAnimations.forEach(animation => animation.finish());
      pausedAnimations = [];
      block.getAnimations({ subtree: true }).forEach(animation => {
        if (animation.effect.getTiming().iterations !== Infinity) animation.finish();
      });
    }
    function available() {
      return slide?.classList.contains('active') && !slide.hidden && !doc.hidden &&
        !reveal?.classList.contains('step-pending') && steps.length > 0;
    }
    function restart() {
      if (!available()) return;
      stop();
      settle();
      chosen = false;
      block.classList.remove('decision-chosen');
      nodes.forEach(node => node.classList.remove('is-selected'));
      steps.forEach(step => { if (decision) step.setAttribute('aria-pressed', 'false'); });
      index = 0;
      running = true;
      completed = preference.matches || steps.length === 1;
      // A repeat is a cut to the first pose, not a backwards cursor journey.
      block.classList.add('motion-restarting');
      apply(preference.matches ? steps.length - 1 : 0);
      index = Math.min(1, steps.length - 1);
      remaining = 800;
      if (!frozen && !completed) schedule(remaining);
      block.getBoundingClientRect();
      block.classList.remove('motion-restarting');
      sync();
    }
    function freeze() {
      frozen = !frozen;
      if (frozen) {
        if (timer !== null) remaining = Math.max(0, deadline - win.performance.now());
        stop();
        pausedAnimations = block.getAnimations({ subtree: true }).filter(animation => animation.playState === 'running');
        pausedAnimations.forEach(animation => animation.pause());
      } else {
        pausedAnimations.forEach(animation => animation.play());
        pausedAnimations = [];
        if (running && !completed && !chosen && available() && !preference.matches) schedule(remaining);
        else sync();
      }
    }
    function choose(offset) {
      if (!available() || !steps[offset]) return;
      stop();
      settle();
      chosen = true;
      block.classList.add('decision-chosen');
      running = true;
      apply(offset); // The tour, keyboard and pointer all use the same reveal.
    }
    if (decision) steps.forEach((step, offset) => step.addEventListener('click', () => choose(offset)));
    function sync() {
      const active = slide?.classList.contains('active') && !slide.hidden;
      // The player owns reveal state, including Space, Previous and URL re-entry.
      // Keep the everyday place drawn; only the answer script owns the reveal.
      if (reveal?.classList.contains('step-pending')) {
        stop();
        running = false;
        completed = false;
        index = 0;
        nodes.forEach(node => node.classList.remove(...states));
        steps.forEach(step => step.classList.remove('is-current'));
        return;
      }
      if (!active || doc.hidden || preference.matches) {
        if (timer !== null) remaining = Math.max(0, deadline - win.performance.now());
        stop();
        if (!active) {
          running = false;
          completed = false;
          frozen = false;
          chosen = false;
          block.classList.remove('decision-chosen');
          nodes.forEach(node => node.classList.remove('is-selected'));
          steps.forEach(step => { if (decision) step.setAttribute('aria-pressed', 'false'); });
          settle();
        }
        if (active && preference.matches && steps.length && !chosen) {
          running = true;
          completed = true;
          settle();
          apply(steps.length - 1);
        }
        return;
      }
      if (frozen || chosen || completed) return;
      if (!running && steps.length) {
        running = true;
        index = 0;
        tick();
      } else if (running && timer === null) schedule(remaining);
    }
    return { sync, slide, available, restart, freeze, choose: decision ? choose : null };
  });
  // Deck-local enhancement of the existing external chrome; no stage content
  // or shared player markup/controller changes. Native button supports AT/touch.
  const replay = doc.createElement('button');
  replay.id = 'motion-replay';
  replay.type = 'button';
  replay.textContent = 'Repetir animación';
  replay.setAttribute('aria-keyshortcuts', 'R');
  replay.title = 'Repetir animación (R)';
  doc.querySelector('.toolbar-actions')?.append(replay);
  replay.addEventListener('click', () => motions.filter(motion => motion.available()).forEach(motion => motion.restart()));
  const syncMotion = () => {
    motions.forEach(motion => motion.sync());
    replay.disabled = !motions.some(motion => motion.available());
  };
  // Observe only player-owned slide/reveal classes, never our own node classes.
  const motionObserver = new MutationObserver(records => {
    if (records.some(record => record.target.hasAttribute('data-slide') ||
      record.target.matches('.motion-script[data-step]'))) syncMotion();
  });
  motionObserver.observe(deck, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
  doc.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      doc.querySelector('dialog[open]') || event.target?.closest?.('input, select, textarea, button, a, summary, [contenteditable]')) return;
    const key = event.key.toLowerCase();
    const active = motions.filter(motion => motion.available());
    const targets = /^[1-4]$/.test(key) ? active.filter(motion => motion.choose) : active;
    if (!targets.length || !['r', 'p', '1', '2', '3', '4'].includes(key)) return;
    event.preventDefault();
    targets.forEach(motion => {
      if (key === 'r') motion.restart();
      else if (key === 'p') motion.freeze();
      else motion.choose(Number(key) - 1);
    });
  });
  preference.addEventListener('change', syncMotion);
  doc.addEventListener('visibilitychange', syncMotion);
  syncMotion();
}

if (typeof document !== 'undefined') initDiagramMotion();
