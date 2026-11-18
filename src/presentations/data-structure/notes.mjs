/** Optional enhancement: no markup or hidden content is required without JavaScript. */
export function initPresenterNotes(doc = document) {
  const host = doc.querySelector('.toolbar-actions');
  const deck = doc.querySelector('#deck');
  if (!host || !deck || doc.getElementById('presenter-notes')) return;
  const panel = doc.createElement('dialog');
  panel.id = 'presenter-notes';
  panel.setAttribute('aria-labelledby', 'presenter-notes-title');
  const header = doc.createElement('div');
  header.className = 'index-header';
  const title = doc.createElement('h2');
  title.id = 'presenter-notes-title';
  const close = doc.createElement('button');
  close.type = 'button';
  close.textContent = 'Cerrar notas ×';
  const copy = doc.createElement('p');
  copy.id = 'presenter-notes-copy';
  header.append(title, close);
  panel.append(header, copy);
  doc.body.append(panel);
  const toggle = doc.createElement('button');
  toggle.type = 'button';
  toggle.id = 'notes-toggle';
  toggle.textContent = 'Notas N';
  toggle.title = 'Notas del presentador (N)';
  toggle.setAttribute('aria-haspopup', 'dialog');
  toggle.setAttribute('aria-controls', panel.id);
  host.append(toggle);
  let opener = null;

  function updateNotes() {
    const slide = deck.querySelector('[data-slide].active');
    title.textContent = `Notas: ${slide?.dataset.title || 'Diapositiva'}`;
    copy.textContent = slide?.dataset.notes?.trim() || 'Esta diapositiva no tiene notas.';
  }
  function toggleNotes() {
    if (panel.open) { panel.close(); return; }
    if (doc.querySelector('dialog[open]')) return;
    updateNotes();
    opener = doc.activeElement;
    panel.showModal();
    close.focus();
  }
  toggle.addEventListener('click', toggleNotes);
  close.addEventListener('click', () => panel.close());
  panel.addEventListener('close', () => opener?.focus({ preventScroll: true }));
  // Capture Escape before the shared player can also exit fullscreen.
  doc.addEventListener('keydown', event => {
    if (event.key === 'Escape' && panel.open) {
      event.preventDefault();
      event.stopImmediatePropagation();
      panel.close();
      return;
    }
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key.toLowerCase() !== 'n') return;
    if (event.target?.closest?.('input, select, textarea, [contenteditable]')) return;
    if (doc.querySelector('dialog[open]') && !panel.open) return;
    event.preventDefault();
    toggleNotes();
  }, true);
  // Navigation through history or the player can update the active slide while open.
  const observer = new MutationObserver(() => { if (panel.open) updateNotes(); });
  observer.observe(deck, { subtree: true, attributes: true, attributeFilter: ['class', 'data-notes'] });
}

if (typeof document !== 'undefined') initPresenterNotes();
