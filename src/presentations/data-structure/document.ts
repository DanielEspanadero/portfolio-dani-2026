import slides from '../../content/data-structure/slides.html?raw';
import css from './deck.css?raw';
import controller from '../shared/player.js?raw';
import notes from './notes.mjs?raw';
import { inlineModules } from '../software-factory/inline-modules.mjs';
import { renderPresentation } from './render.mjs';

/** Initialize the player first; local notes then observe its active-slide state. */
export function presentationDocument(offline = false): string {
  return renderPresentation({
    slides,
    css,
    controller: inlineModules(controller, notes),
    offline,
  });
}
