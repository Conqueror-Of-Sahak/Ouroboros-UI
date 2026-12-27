"""Validate compiled frame symbols against the AS2 layout's logical sizes.

Source crop pixels and exported logical bounds are deliberately different.
This checks the actual SWF bytes; it does not run Skyrim's Scaleform renderer.
"""
from pathlib import Path
import json
import re
import struct
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'authoring'))
from swf import Movie, read_rect, read_matrix, tags


def main():
    source = (ROOT / 'authoring/theme/OuroborosNordicFrame71.as').read_text()
    size_line = re.search(r'var sizes:Array=(.*?);', source).group(1)
    values = [json.loads(v) for v in re.findall(r'\[\[.*?\]\]', size_line)]
    assert len(values) == 3
    active_sizes = dict(zip(('Message', 'Outer', 'Plain'), values))
    assert 'var exportStyle:String=g.style=="Message"?"Message":g.style=="Outer"?"Outer":"Plain";' in source
    assert 'lib.attachMovie(exportStyle+i,' in source
    spec = json.loads((ROOT / 'authoring/shared-frame-r79.json').read_text())
    sizes = {name: data['scaleformLogicalExportSizes'] for name, data in spec['styles'].items()}
    for name, value in active_sizes.items():
        assert value == sizes[name], (name, value, sizes[name])
    movie = Movie.read(ROOT / 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r77/metal-library.swf')
    shapes, sprites, exports = {}, {}, {}
    for code, data in movie.tags:
        if code == 32:
            ident = struct.unpack_from('<H', data)[0]
            shapes[ident] = read_rect(data[2:])[0]
        elif code == 39:
            ident = struct.unpack_from('<H', data)[0]
            placed = [(c, d) for c, d in tags(data[4:]) if c == 26]
            assert len(placed) == 1, 'Frame export must own exactly one bitmap shape'
            placement = placed[0][1]
            assert placement[0] == 6
            shape_id = struct.unpack_from('<H', placement, 3)[0]
            transform, _ = read_matrix(placement[5:])
            assert transform == [1., 0., 0., 1., 0, 0]
            sprites[ident] = shape_id
        elif code == 56:
            count = struct.unpack_from('<H', data)[0]
            offset = 2
            for _ in range(count):
                ident = struct.unpack_from('<H', data, offset)[0]
                offset += 2
                end = data.index(0, offset)
                exports[data[offset:end].decode('ascii')] = ident
                offset = end + 1
    assert len(exports) == 24
    checked = []
    for style, bounds in sizes.items():
        assert len(bounds) == 8
        for i, (width, height) in enumerate(bounds):
            name = style + str(i)
            actual = shapes[sprites[exports[name]]]
            assert actual == [0, width * 20, 0, height * 20], (name, actual, width, height)
            checked.append({'symbol': name, 'logicalSize': [width, height]})
    report = {'revision': 79, 'passed': True, 'exportsChecked': len(checked),
              'compiledBoundsMatchAS2': True, 'menuShellExportStyle': 'Outer', 'smallFrameExportStyle': 'Plain', 'messageExportStyle': 'Message', 'sourceCropIndependentOfLogicalBounds': True,
              'symbols': checked, 'scaleformRuntimeRendered': False}
    (ROOT / 'docs/qa-r79/scaleform-frame-contract.json').write_text(json.dumps(report, indent=2) + '\n')
    print('24 compiled frame symbols match AS2 logical dimensions; crop density remains independent.')


if __name__ == '__main__':
    main()
