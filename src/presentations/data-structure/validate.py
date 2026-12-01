"""Deterministic source contracts; run from the repository root."""
from html.parser import HTMLParser
from pathlib import Path
import re
import sys

ROOT = Path('src/presentations/data-structure')
# S8: a slide inside a single-structure chapter must keep naming that structure.
STRUCTURE_BY_CHAPTER = {
    '01 / Array': 'Array',
    '02 / Lista enlazada': 'Lista enlazada',
    '03 / Pila': 'Pila',
    '04 / Cola': 'Cola',
    '04b / Cola de prioridad': 'Cola de prioridad',
    '05 / Tabla hash': 'Tabla hash',
    '06 / Árbol': 'Árbol',
    '07 / Heap': 'Heap',
    '08 / Grafo': 'Grafo',
}
APPENDED_CHAPTERS = {
    '03 / Pila': 2,
    '04 / Cola': 2,
    '04b / Cola de prioridad': 1,
    '05 / Tabla hash': 3,
    '06 / Árbol': 5,
    '07 / Heap': 6,
    '08 / Grafo': 7,
    'Cierre': 4,
}


class Slides(HTMLParser):
    def __init__(self):
        super().__init__()
        self.slides = []
        self.ids = []
        self.headings = []
        self.current = None
        self.diagrams = []
        self.motions = []
        self.motion = None

    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        if 'id' in attrs:
            self.ids.append(attrs['id'])
        if tag == 'section':
            assert 'slide' in attrs.get('class', '').split(), 'section lacks slide class'
            for key in ('data-slide', 'id', 'aria-labelledby', 'data-title', 'data-chapter', 'data-notes'):
                assert key in attrs, f'missing {key}'
            count = len(attrs['data-notes'].split())
            assert 60 <= count <= 110, f"{attrs['id']}: {count} note words"
            self.slides.append(attrs)
            self.current = attrs
        if 'motion-scene' in attrs.get('class', '').split():
            assert 'data-motion' in attrs, 'scene missing ordered motion script'
            assert attrs.get('data-motion-final'), 'scene missing final state'
        if 'data-motion' in attrs:
            assert self.motion is None, 'nested motion block'
            assert attrs.get('aria-label'), 'motion needs final state and operation label'
            assert attrs.get('data-motion-final'), 'missing reduced-motion final state'
            self.motion = {'slide': self.current, 'ids': [], 'steps': [], 'tag': tag}
            self.motions.append(self.motion)
        if self.motion:
            if 'data-motion-id' in attrs:
                self.motion['ids'].append(attrs['data-motion-id'])
            if 'data-motion-step' in attrs:
                self.motion['steps'].append(attrs['data-motion-step'].split())
        if tag in ('figure', 'svg') and attrs.get('aria-label') and self.current:
            self.diagrams.append(self.current)
        if tag in ('h1', 'h2'):
            self.headings.append((tag, attrs.get('id'), self.current))
        assert tag != 'script', 'slide content must not contain scripts'
        for key in ('src', 'href'):
            assert not re.match(r'(https?:)?//', attrs.get(key, '')), 'external resource'


    def handle_endtag(self, tag):
        if self.motion and tag == self.motion['tag']:
            self.motion = None


def structure():
    parser = Slides()
    source = Path('src/content/data-structure/slides.html').read_text()
    parser.feed(source)
    assert len(parser.slides) >= 52, 'expected split beginner teaching beats'
    assert 'data-motion-status' not in source, 'chips must be the only narration: duplicate status node'
    assert 'data-motion-status' not in (ROOT / 'motion.mjs').read_text(), 'motion must update chips only'
    sections = re.findall(r'<section\b[^>]*>[\s\S]*?</section>', source)
    for section in sections:
        badges = re.findall(r'<p class="structure-badge" aria-hidden="true"><span>([^<]+)</span>([^<]+)</p>', section)
        assert len(badges) == 1, 'every slide states its concrete structure exactly once'
        token, name = (part.strip() for part in badges[0])
        assert name, 'structure badge needs a structure name'
        chapter = re.search(r'data-chapter="([^"]+)"', section).group(1)
        assert name != chapter, f'badge repeats the chapter instead of the structure: {chapter}'
        number = chapter.split('/')[0].strip()
        if re.fullmatch(r'\d+b?', number):
            assert token == number, f'badge chapter drift: {token} vs {chapter}'
        expected = STRUCTURE_BY_CHAPTER.get(chapter)
        if expected:
            assert name.startswith(expected), f'badge must name {expected}, got {name}'
        if 'chapter-opener' in section:
            assert re.search(r'<p class="lead prediction-prompt" data-prediction-prompt>¿[^<]+\?</p>', section), 'opener missing prediction prompt'
            assert 'data-notes="Predicción: leo la pregunta y espero respuestas.' in section, 'notes must cue the prediction pause'
            first_reveal = re.search(r'<[^>]+\bdata-step\b[^>]*>', section)
            assert first_reveal and re.match(r'<figcaption class="motion-script" data-step>', first_reveal.group()), 'first reveal must gate the answer script, never the place'
            assert not re.search(r'<figure[^>]+data-step', section), 'everyday place must stay present before reveal'
            assert 'class="motion-scene' in section, 'analogy missing scene'
            assert 'data-motion-final=' in section and 'data-motion-step=' in section, 'analogy missing final state or steps'
            assert re.search(r'<svg class="everyday-scene(?: [^"]+)?"', section), 'analogy must draw an everyday place'
        if re.search(r'data-chapter="(?:06|07|08) /', section):
            assert not re.search(r'class="(?:branch-scene|descent-rail|inorder-scene|build-states)"', section), 'legacy miniature scene'
        if 'id="heap-build"' in section:
            assert 'class="everyday-scene build-tree"' in section, 'build-heap must move tree values, not state cards'
    for chapter in ('Fundamentos', *STRUCTURE_BY_CHAPTER, 'Cierre'):
        members = [s for s in sections if f'data-chapter="{chapter}"' in s]
        lines = re.findall(r'<p class="running-case">([^<]+)</p>', ''.join(members))
        assert len(lines) == 1, f'{chapter}: exactly one running-case line'
        assert 'class="running-case"' in members[0], f'{chapter}: missing opening requirement'
        assert 'class="case-answer"' in members[-1], f'{chapter}: missing closing answer'
        assert 10 <= len(lines[0].split()) <= 14, f'{chapter}: short beginner line'
        for member in members:
            if re.search(r'class="(?:running-case|case-answer)"', member):
                assert 'mostrador' in re.search(r'data-notes="([^"]+)"', member).group(1).lower(), 'notes missing shop callback'
    folios = re.findall(r'class="folio">(\d+)', source)
    assert [int(folio) for folio in folios] == list(range(1, len(parser.slides) + 1)), 'folio drift'
    catalog = Path('src/pages/presentaciones/index.astro').read_text()
    card = re.search(r"href: '/presentaciones/data-structure/',(.*?)accent:", catalog, re.S).group(1)
    assert f"'{len(parser.slides)} diapositivas'" in card, 'stale catalog count'
    assert len(parser.ids) == len(set(parser.ids)), 'duplicate id'
    assert sum(tag == 'h1' for tag, _, _ in parser.headings) == 1, 'exactly one h1'
    for index, slide in enumerate(parser.slides):
        heading = [h for h in parser.headings if h[2] is slide]
        assert len(heading) == 1 and heading[0][0] == ('h1' if index == 0 else 'h2')
        assert slide['aria-labelledby'] == heading[0][1], 'heading target missing'
    chapters = [slide['data-chapter'] for slide in parser.slides]
    previous = chapters.index('02 / Lista enlazada')
    for chapter, minimum in APPENDED_CHAPTERS.items():
        members = [slide for slide in parser.slides if slide['data-chapter'] == chapter]
        assert len(members) >= minimum, f'{chapter}: expected at least {minimum} diagram slides'
        assert all(any(diagram is slide for diagram in parser.diagrams) for slide in members), f'{chapter}: missing labelled diagram'
        first = chapters.index(chapter)
        assert first > previous, f'{chapter}: chapter order'
        previous = max(i for i, value in enumerate(chapters) if value == chapter)
    motion_chapters = {'Fundamentos', '01 / Array', '02 / Lista enlazada', '03 / Pila', '04 / Cola', '04b / Cola de prioridad', '05 / Tabla hash', '06 / Árbol', '07 / Heap', '08 / Grafo', 'Cierre'}
    for slide in parser.slides:
        if slide['data-chapter'] in motion_chapters:
            assert any(motion['slide'] is slide for motion in parser.motions), f"{slide['id']}: missing motion"
    for motion in parser.motions:
        assert len(motion['steps']) >= 3, 'motion needs at least three ordered steps'
        assert len(motion['ids']) == len(set(motion['ids'])), 'duplicate motion id'
        assert all(target in motion['ids'] for step in motion['steps'] for target in step), 'unknown motion target'
    css = (ROOT / 'deck.css').read_text()
    base = Path('src/presentations/software-factory/viewport-base.css').read_text()
    assert base in css, 'complete viewport base missing'
    for value in ('#08060b', '#ff2a85', '#94c9d2', '.step-pending', 'prefers-reduced-motion'):
        assert value in css, value
    assert not re.search(r'https?://', source), 'external URL in slides'
    for path in ('document.ts', 'render.mjs', 'notes.mjs', 'motion.mjs', 'progress.mjs'):
        assert (ROOT / path).is_file(), path
    route = Path('src/pages/presentaciones/data-structure')
    assert 'export const prerender = true' in (route / 'index.astro').read_text()
    download = (route / 'descargar.html.ts').read_text()
    assert 'presentationDocument(true)' in download and 'estructuras-de-datos.html' in download
    assert '[data-step]' in css or 'data-step' in css
    assert 'data-step' in source
    print(f'PASS structure: {len(parser.slides)} slides, unique headings, notes 60–110 words, offline content, viewport and routes')


def fonts():
    source = Path('src/presentations/patrones-diseno/deck.css').read_bytes()
    target = (ROOT / 'deck.css').read_bytes()
    blocks = lambda data: re.findall(rb'@font-face\s*\{[^}]+\}', data)
    assert len(blocks(source)) == 2
    assert blocks(source) == blocks(target), 'font blocks differ byte-for-byte'
    banner = source[:source.index(b'@font-face')]
    assert target.startswith(banner), 'SIL OFL banner differs'
    print('PASS fonts: 2 complete @font-face blocks and SIL OFL banner byte-identical')


if __name__ == '__main__':
    {'structure': structure, 'fonts': fonts}[sys.argv[1]]()
