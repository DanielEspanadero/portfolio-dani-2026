import { renderPresentation as render } from '../shared/render.mjs';

const canonical = 'https://daniel-espanadero.com/presentaciones/data-structure/';
const title = 'Estructuras de datos desde cero: organizar para resolver | Daniel Españadero';
const description = 'Aprende estructuras de datos con diagramas animados, operaciones y ejemplos Java para principiantes. Presentación en español con notas y descarga sin conexión.';

/** Pure composition shared by the public route and the self-contained download. */
export function renderPresentation({ slides, css, controller, offline = false }) {
  return render({
    slides: `<div class="deck-viewport"><div class="deck-stage">${slides}</div></div>`,
    css,
    controller,
    offline,
    canonical,
    title,
    description,
    chapterDefault: 'Estructuras de datos',
    keyboardHelp: '← → navegar · Espacio revelar · I índice · F pantalla completa · N notas · R repetir animación · P pausar/reanudar · 1–4 elegir en el cierre. Una reproducción por entrada; conserva el estado final. Sin reproducción automática con movimiento reducido.',
    noscriptDetail: 'puedes leer todas las diapositivas; las explicaciones y los diagramas se muestran completos.',
  });
}
