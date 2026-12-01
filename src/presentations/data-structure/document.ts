import slides from '../../content/data-structure/slides.html?raw';
import css from './deck.css?raw';
import controller from '../shared/player.js?raw';
import notes from './notes.mjs?raw';
import motion from './motion.mjs?raw';
import progress from './progress.mjs?raw';
import { inlineModules } from '../software-factory/inline-modules.mjs';
import { renderPresentation } from './render.mjs';

/** Dependency order: player establishes active slides, then local enhancements observe them. */
export function presentationDocument(offline = false): string {
  return renderPresentation({
    slides,
    css,
    controller: inlineModules(controller, notes, motion, progress),
    offline,
  });
}
