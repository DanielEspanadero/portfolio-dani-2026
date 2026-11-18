"""Deterministic source contracts; run from the repository root."""
from html.parser import HTMLParser
from pathlib import Path
import re
import sys

ROOT = Path('src/presentations/data-structure')
APPENDED_CHAPTERS = {
    '03 / Pila': 2,
    '04 / Cola': 2,
    '04b / Cola de prioridad': 1,
    '05 / Tabla hash': 3,
    '06 / Árbol': 2,
    '07 / Heap': 3,
    '08 / Grafo': 3,
    'Cierre': 2,
}


class Slides(HTMLParser):
    def __init__(self):
        super().__init__()
        self.slides = []
        self.ids = []
        self.headings = []
        self.current = None
        self.diagrams = []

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
        if tag in ('figure', 'svg') and attrs.get('aria-label') and self.current:
            self.diagrams.append(self.current)
        if tag in ('h1', 'h2'):
            self.headings.append((tag, attrs.get('id'), self.current))
        assert tag != 'script', 'slide content must not contain scripts'
        for key in ('src', 'href'):
            assert not re.match(r'(https?:)?//', attrs.get(key, '')), 'external resource'


def structure():
    parser = Slides()
    source = Path('src/content/data-structure/slides.html').read_text()
    parser.feed(source)
    assert len(parser.slides) >= 8, 'expected speaker-led introduction and two chapters'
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
        assert len(members) == minimum, f'{chapter}: expected at least {minimum} diagram slides'
        assert all(any(diagram is slide for diagram in parser.diagrams) for slide in members), f'{chapter}: missing labelled diagram'
        first = chapters.index(chapter)
        assert first > previous, f'{chapter}: chapter order'
        previous = max(i for i, value in enumerate(chapters) if value == chapter)
    css = (ROOT / 'deck.css').read_text()
    base = Path('src/presentations/software-factory/viewport-base.css').read_text()
    assert base in css, 'complete viewport base missing'
    for value in ('#08060b', '#ff2a85', '#94c9d2', '.step-pending', 'prefers-reduced-motion'):
        assert value in css, value
    assert not re.search(r'https?://', source), 'external URL in slides'
    for path in ('document.ts', 'render.mjs', 'notes.mjs'):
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
