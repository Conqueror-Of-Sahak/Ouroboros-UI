"""Compare browser paths to the unmodified game vector records, edge for edge."""
from collections import Counter, defaultdict
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'authoring'))
from build_quest_tracking42 import shape_parts
from quest_vector_paths import shape_paths
from swf import Movie


def game_edges(records):
    bucket = defaultdict(Counter)
    x = y = left = right = line = 0
    layer = -1
    for kind, *args in records:
        if kind == 'widths':
            layer += 1
            continue
        if kind == 'style':
            values = iter(args[1:])
            for member in values:
                if member == 'move':
                    _, x, y = next(values), next(values), next(values)
                elif member == 'fill0':
                    left = next(values)
                elif member == 'fill1':
                    right = next(values)
                elif member == 'line':
                    line = next(values)
            continue
        first = x,y
        control = None
        if kind == 'axis':
            if args[1]: y += args[2]
            else: x += args[2]
        elif kind == 'line':
            x,y = x+args[1],y+args[2]
        else:
            assert kind == 'curve'
            _, dx1, dy1, dx2, dy2 = args
            control = x+dx1,y+dy1
            x,y = control[0]+dx2,control[1]+dy2
        last = x,y
        if right and left != right:
            bucket[layer, 'fill', right][first, control, last] += 1
        if left and left != right:
            bucket[layer, 'fill', left][last, control, first] += 1
        if line:
            bucket[layer, 'stroke', line][first, control, last] += 1
    return bucket


def rendered_edges(paths):
    all_edges = defaultdict(Counter)
    for path in paths:
        if path.get('role') == 'stroke-cap':
            # CNO's black backing has a pair of asymmetric cap styles in these
            # categories. SVG needs an explicit round endpoint over the butt line.
            assert path['d'].count('a') == 2
            continue
        bucket = all_edges[path['layer'], path['kind'], path['style']]
        commands = iter(re.findall(r'[MLQZ]|-?\d+', path['d']))
        start = point = None
        for cmd in commands:
            if cmd == 'M':
                assert path['kind'] != 'fill' or point is None
                start = point = (int(next(commands)), int(next(commands)))
                continue
            if cmd == 'Z':
                assert point == start, 'SVG implicit closure would introduce a false chord'
                point = None
                continue
            assert cmd in ('L', 'Q') and point is not None
            coords = int(next(commands)), int(next(commands))
            control = coords if cmd == 'Q' else None
            end = (int(next(commands)), int(next(commands))) if control else coords
            bucket[point, control, end] += 1
            point = end
        assert path['kind'] != 'fill' or point is None
    return all_edges


def test_sources():
    count = 0
    for filename in ['quest_emblems_source.swf', 'cno_2_2_0_quest_list.swf']:
        movie = Movie.read(ROOT / 'authoring/upstream' / filename)
        for code, body in movie.tags:
            if code not in (2, 22, 32, 83):
                continue
            cid = int.from_bytes(body[:2], 'little')
            _, raw_records, _ = shape_parts(code, body)
            _, paths = shape_paths(movie, cid)
            assert rendered_edges(paths) == game_edges(json.loads(raw_records)), (filename, cid)
            count += 1
    assert count == 32


if __name__ == '__main__':
    test_sources()
    print('32 native Journal/CNO shapes preserve every directed fill edge, curve, stroke and closure.')
