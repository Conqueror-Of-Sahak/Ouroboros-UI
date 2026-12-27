#!/usr/bin/env python3
"""R85 static proof of the shipping menu owners; no browser or local server.

This extends the existing storage-DOM source painter for the actual R85 font
selection and the simple CSS gradients/rounded colour faces used by this pass.
It does not emulate a browser event loop, full CSS cascade, live game models,
animation, text shadows or box shadows. Source PNGs are referenced intact.
"""
from contextlib import contextmanager
from hashlib import sha256
from pathlib import Path
import json
import math
import re
import sys

from fontTools.ttLib import TTFont
import render_source_layout_r82 as source
import render_menu_contents_r82 as menus

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/qa-r85-render'
FONT_ROOT = ROOT / 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2'
FONTS = {
    'regular': FONT_ROOT / 'ConceptSystemRoman-Regular.ttf',
    'italic': FONT_ROOT / 'ConceptSystemRoman-Italic.ttf',
    'control': Path('/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'),
}


class ReferenceCanvas85(source.SourceCanvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.font_faces85 = {}
        for name, path in FONTS.items():
            font = TTFont(path)
            self.font_faces85[name] = (font, font.getGlyphSet(), font.getBestCmap(), font['head'].unitsPerEm)
        self.use_font85('regular')

    def use_font85(self, face):
        self.font, self.fontset, self.cmap, self.upem = self.font_faces85[face]
        self.face85 = face

    @contextmanager
    def face(self, name):
        previous = self.face85
        self.use_font85(name)
        try:
            yield
        finally:
            self.use_font85(previous)

    def font_for(self, char):
        font, glyphs, cmap, upem, family = super().font_for(char)
        return font, glyphs, cmap, upem, 'r85-' + self.face85 if family == 'shipping' else family

    def command(self, parent, node, unwrap=False):
        if node and node['tag'] == 'text':
            family = node.get('style', {}).get('font-family', node['attrs'].get('font-family', ''))
            if 'Arial' in family or 'sans-serif' in family:
                with self.face('control'):
                    return super().command(parent, node, unwrap)
        return super().command(parent, node, unwrap)


class ReferenceDOM85(menus.SourceDOM):
    def state(self, node, old):
        result = super().state(node, old)
        style = node['style']
        family = style.get('font-family', old.get('fontFamily85', 'OuroborosConceptSystemRoman'))
        for _ in range(3):
            if not family.startswith('var('):
                break
            family = result['variables'].get(family[4:-1], 'OuroborosConceptSystemRoman')
        result['fontFamily85'] = family
        result['fontStyle85'] = style.get('font-style', old.get('fontStyle85', 'normal'))
        return result

    @staticmethod
    def font_face(state):
        if 'Arial' in state.get('fontFamily85', '') or 'sans-serif' in state.get('fontFamily85', ''):
            return 'control'
        return 'italic' if state.get('fontStyle85') == 'italic' else 'regular'

    def intrinsic(self, node, old):
        state = self.state(node, old)
        with self.c.face(self.font_face(state)):
            return super().intrinsic(node, old)

    def draw_text(self, group, node, rect, state):
        with self.c.face(self.font_face(state)):
            return super().draw_text(group, node, rect, state)

    def background(self, group, rect, style):
        x, y, w, h = rect
        background = style.get('background-color', style.get('background', 'none'))
        rounded = min(w, h) / 2 if style.get('border-radius') == '50%' else self.length(style.get('border-radius'), w, {}, 0)
        if background.startswith('linear-gradient('):
            body = background[len('linear-gradient('):-1]
            parts = [part.strip() for part in body.split(',')]
            angle = 180.0
            if re.fullmatch(r'[+-]?[\d.]+deg', parts[0]):
                angle = float(parts.pop(0)[:-3])
            elif parts[0].startswith('to '):
                angle = {'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270}.get(parts.pop(0), 180)
            stops = []
            for i, part in enumerate(parts):
                match = re.fullmatch(r'(#[\da-fA-F]{3,8}|transparent)(?:\s+([\d.]+)%)?', part)
                if match:
                    colour, alpha = self.ink(match[1])
                    position = float(match[2]) / 100 if match[2] else i / max(1, len(parts) - 1)
                    stops.append((position, '#000000' if colour == 'none' else colour, alpha))
            if stops:
                key = 'dom-gradient85-' + str(self.c.serial)
                self.c.serial += 1
                dx, dy = math.sin(math.radians(angle)) / 2, -math.cos(math.radians(angle)) / 2
                gradient = self.c.el(self.c.defs, 'linearGradient', id=key, x1=.5-dx, y1=.5-dy, x2=.5+dx, y2=.5+dy)
                for position, colour, alpha in stops:
                    self.c.el(gradient, 'stop', offset=position, stop_color=colour, stop_opacity=alpha)
                self.c.el(group, 'rect', x=x, y=y, width=w, height=h, rx=rounded, fill='url(#' + key + ')')
        elif background.startswith('#'):
            colour, alpha = self.ink(background)
            self.c.el(group, 'rect', x=x, y=y, width=w, height=h, rx=rounded, fill=colour, fill_opacity=alpha)
        rest = dict(style)
        rest['background'] = 'none'
        rest.pop('background-color', None)
        super().background(group, rect, rest)


def main():
    modes = sys.argv[1:] or ['magic', 'journal', 'system', 'stats']
    if any(mode not in ('magic', 'journal', 'system', 'stats') for mode in modes):
        raise SystemExit('Usage: render_menu_contents_r85.py [magic journal system stats]')
    source.OUT = OUT
    menus.OUT = OUT
    menus.SourceCanvas = ReferenceCanvas85
    menus.SourceDOM = ReferenceDOM85
    menus.main()
    for mode in modes:
        old = OUT / ('static-' + mode + '-r82')
        target = OUT / ('static-' + mode + '-r85')
        for suffix in ('.svg', '.png', '.json'):
            old.with_suffix(suffix).replace(target.with_suffix(suffix))
        report = json.loads(target.with_suffix('.json').read_text())
        report['revision'] = 85
        report['sources']['authoring/render_menu_contents_r85.py'] = sha256(Path(__file__).read_bytes()).hexdigest()
        report['fonts85'] = {name: {'file': str(path.relative_to(ROOT)) if path.is_relative_to(ROOT) else str(path), 'sha256': sha256(path.read_bytes()).hexdigest()} for name, path in FONTS.items()}
        report['limitations'] += ' R85 reads the installed Liberation Serif regular/italic faces; Arial controller text uses local Liberation Sans. Text and box shadows remain omitted. Simple linear-gradient direction and round button backgrounds are represented.'
        report['pngSha256'] = sha256(target.with_suffix('.png').read_bytes()).hexdigest()
        target.with_suffix('.json').write_text(json.dumps(report, indent=2) + '\n')
        print(target.with_suffix('.png'), flush=True)


if __name__ == '__main__':
    main()
