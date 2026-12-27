#!/usr/bin/env python3
"""Generate native crops for the regenerated, divider-free tooltip frames."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'authoring/slim-tooltip-frames-r79.json'
TARGET = ROOT / 'native/GridInventory/src/ui/OuroborosSlimTooltipFrames79.h'
NAMES = ('common', 'uncommon', 'rare', 'exquisite', 'gold')


def num(v):
    return f'{float(v):.6f}f'


def values(v):
    return '{' + ','.join(num(n) for n in v) + '}'


def ground_quads(points):
    """Even/odd polygon spans preserve concave inner corners and edge knots."""
    if points and points[0] == points[-1]:
        points = points[:-1]
    edges = list(zip(points, points[1:] + points[:1]))
    ys = sorted(set(float(p[1]) for p in points))
    quads = []
    for top, bottom in zip(ys, ys[1:]):
        if bottom - top < .001:
            continue
        mid = (top + bottom) / 2
        active = [(a, b) for a, b in edges if min(a[1], b[1]) < mid < max(a[1], b[1])]
        def at(edge, y):
            a, b = edge
            return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])
        active.sort(key=lambda edge: at(edge, mid))
        if len(active) % 2:
            raise ValueError('Inner contour is not a simple closed polygon')
        for left, right in zip(active[::2], active[1::2]):
            quads.append([at(left, top), at(right, top), at(left, bottom), at(right, bottom), top, bottom])
    return quads


def main():
    data = json.loads(DATA.read_text())
    lines = ['#pragma once', '#include "ui/OuroborosTooltipLayout.h"', '#include <array>', '#include <span>',
             '// Generated from the measured, regenerated divider-free PNGs. Do not hand edit.',
             'namespace FUI::OuroborosSlimTooltipFrames79 {',
             'using Rect=OuroborosTooltipLayout::Rect;',
             'struct Quad{float tl,tr,bl,br,top,bottom;};',
             'struct Accent{bool bottom;Rect source;float centerOffset;};',
             'struct Frame{const char* asset;std::array<float,2> size;Rect bounds;std::array<float,4> insets;std::array<Rect,4> corners;std::array<Rect,4> rails;std::array<Accent,2> accents;unsigned accentCount;std::array<float,4> safeInsets;std::span<const Quad> ground;};']
    frames = []
    for name in NAMES:
        r = data['tiers'][name]
        label = name.title()
        qs = ground_quads(r['innerContour'])
        if not qs:
            raise ValueError(f'No interior material polygon for {name}')
        lines.append(f'inline constexpr std::array<Quad,{len(qs)}> {label}Ground{{{{' + ','.join(values(q) for q in qs) + '}};')
        corners = [r['corners'][key] for key in ('topLeft', 'topRight', 'bottomLeft', 'bottomRight')]
        rails = [r['rails'][key] for key in ('top', 'bottom', 'left', 'right')]
        accents = []
        for a in r.get('centerOrnaments', []):
            accents.append('{' + str(a['edge'] == 'bottom').lower() + ',' + values(a['source']) + ',' + num(a.get('centerOffset', 0)) + '}')
        count = len(accents)
        if count > 2:
            raise ValueError('At most one preserved center ornament per horizontal edge is supported')
        accents += ['{false,{0,0,0,0},0}'] * (2 - count)
        frames.append('{' + json.dumps(r['asset']) + ',' + values(r['physicalSize']) + ',' + values(r['frameBounds']) + ',' + values(r['cornerInsets']) + ',{{' + ','.join(values(v) for v in corners) + '}},{{' + ','.join(values(v) for v in rails) + '}},{{' + ','.join(accents) + '}},' + str(count) + ',' + values(r['textSafeInsets']) + ',' + label + 'Ground}')
    lines += ['inline constexpr std::array<Frame,5> Frames{{' + ','.join(frames) + '}};',
              'inline const Frame& For(unsigned tier){return Frames[(std::min)(tier,4u)];}', '}']
    TARGET.write_text('\n'.join(lines) + '\n')
    print(TARGET.relative_to(ROOT))


if __name__ == '__main__':
    main()
