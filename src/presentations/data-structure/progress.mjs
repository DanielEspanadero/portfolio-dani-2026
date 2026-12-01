/** S10(b): one optional orientation element, inside the active scaled slide.
 * Short labels stay visible; only the current structure uses its full name.
 * Solid cyan = covered, boxed bold pink = current, dashed muted = upcoming.
 * The priority-queue bridge is not a ninth structure (nor a heap chapter).
 */
export function initStructureProgress(doc = document) {
  const deck = doc.querySelector('#deck');
  if (!deck || doc.getElementById('structure-progress')) return;
  const structures = [
    ['01 / Array', 'Array'], ['02 / Lista enlazada', 'Lista enlazada'],
    ['03 / Pila', 'Pila'], ['04 / Cola', 'Cola'],
    ['05 / Tabla hash', 'Tabla hash'], ['06 / Árbol', 'Árbol BST'],
    ['07 / Heap', 'Heap mínimo'], ['08 / Grafo', 'Grafo'],
  ];
  const rail = doc.createElement('div');
  rail.id = 'structure-progress';
  rail.className = 'structure-progress';
  rail.setAttribute('aria-hidden', 'true');
  const shortNames = ['Array', 'Lista', 'Pila', 'Cola', 'Hash', 'BST', 'Heap', 'Grafo'];
  const segments = structures.map(([, name]) => {
    const segment = doc.createElement('span');
    segment.dataset.structure = name;
    segment.textContent = name;
    rail.append(segment);
    return segment;
  });
  function updateProgress() {
    const slide = deck.querySelector('[data-slide].active');
    if (!slide) return;
    const chapter = slide.dataset.chapter;
    const current = structures.findIndex(([key]) => key === chapter);
    const covered = current >= 0 ? current : chapter === 'Cierre' ? 8 : chapter === '04b / Cola de prioridad' ? 4 : 0;
    segments.forEach((segment, index) => {
      segment.dataset.state = index === current ? 'current' : index < covered ? 'done' : 'pending';
      segment.textContent = index === current ? structures[index][1] : shortNames[index];
    });
    if (rail.parentElement !== slide) slide.append(rail);
  }
  updateProgress();
  const observer = new MutationObserver(records => {
    if (records.some(record => record.target.matches('[data-slide]'))) updateProgress();
  });
  observer.observe(deck, { subtree: true, attributes: true, attributeFilter: ['class', 'data-chapter'] });
}

if (typeof document !== 'undefined') initStructureProgress();
