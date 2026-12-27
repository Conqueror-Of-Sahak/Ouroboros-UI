"""Inspect actual SWF animation frames, texture references, clipping and loop.

No game/runtime rendering is claimed. This independently decodes PlaceObject3
records and checks every displayed alpha against the shared browser/SWF table.
"""
from pathlib import Path
import argparse
import base64
import hashlib
import json
import struct
import sys
import tempfile
import shutil

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'authoring'))
from swf import Bits, Movie, read_matrix, read_rect, tags
from ultra_sunlight_animation_r9 import animate_loading, animate_main, load_spec

MARKER = b'<ouroboros-frame-light-r9>'
END = b'</ouroboros-frame-light-r9>\0'
EDITIONS = {
    'Crimson': ('runtime/20-Main-Menu/Interface/startmenu.swf',
                'runtime/30-Loading-Menu/Interface/Ouroboros/loading_backdrop_r7.swf', 159),
    'Silver': ('installer/options/material-crimson-silver/Interface/startmenu.swf',
               'installer/options/material-crimson-silver/Interface/Ouroboros/loading_backdrop_r7.swf', 159),
    'Ultra Silver': ('installer/options/material-ultra-silver/Interface/startmenu.swf',
                     'installer/options/material-ultra-silver/Interface/Ouroboros/loading_backdrop_r7.swf', 256),
}


def metadata(movie):
    found = [json.loads(data[len(MARKER):-len(END)]) for code, data in movie.tags
             if code == 77 and data.startswith(MARKER)]
    assert len(found) == 1
    return found[0]


def parse_place3(data):
    flags, extra = data[:2]
    assert not flags & 0xf0 and extra in (0, 2), 'Unexpected filters/name/clip or blend flag'
    depth, offset = int.from_bytes(data[2:4], 'little'), 4
    result = {'depth': depth}
    if flags & 2:
        result['character'] = int.from_bytes(data[offset:offset+2], 'little'); offset += 2
    if flags & 4:
        result['matrix'], count = read_matrix(data[offset:]); offset += count
    if flags & 8:
        bits = Bits(data[offset:])
        additions, multipliers, count = bits.u(1), bits.u(1), bits.u(4)
        result['multiply'] = [bits.s(count) for _ in range(4)] if multipliers else [256]*4
        result['add'] = [bits.s(count) for _ in range(4)] if additions else [0]*4
        offset += bits.offset
    if extra & 2:
        result['blend'] = data[offset]; offset += 1
    assert offset == len(data)
    return result


def bitmap_fill(data):
    bounds, count = read_rect(data[2:]); offset = 2 + count
    assert data[offset:offset+2] == b'\x01\x41'
    bitmap_id = int.from_bytes(data[offset+2:offset+4], 'little')
    transform, _ = read_matrix(data[offset+4:])
    return bounds, bitmap_id, transform


def marker_sets_true(actions):
    """Execute the tiny observed AVM1 marker instead of trusting its label."""
    root, stack, offset = {}, [], 0
    variables = {'_root': root}
    while offset < len(actions):
        code = actions[offset]; offset += 1
        if code == 0:
            break
        size = int.from_bytes(actions[offset:offset+2], 'little') if code >= 0x80 else 0
        if code >= 0x80: offset += 2
        data = actions[offset:offset+size]; offset += size
        if code == 0x96:
            at = 0
            while at < len(data):
                kind = data[at]; at += 1
                if kind == 0:
                    end = data.index(0, at); stack.append(data[at:end].decode('ascii')); at = end+1
                elif kind == 5:
                    stack.append(bool(data[at])); at += 1
                else:
                    raise AssertionError(('Unexpected push', kind))
        elif code == 0x1c:
            stack.append(variables[stack.pop()])
        elif code == 0x4f:
            value, key, owner = stack.pop(), stack.pop(), stack.pop(); owner[key] = value
        else:
            raise AssertionError(('Unexpected action', code))
    assert not stack and root == {'__OuroborosAnimatedBackdrop': True}


def in_frame(x, y, spec):
    return any(left <= x <= left+width and top <= y <= top+height
               for left, top, width, height in spec['frameBands'])


def validate():
    spec = load_spec()
    js = (ROOT/'PC-Preview/frame-light-spec-r9.js').read_text()
    assert json.loads(js.split('window.OuroborosFrameLightSpecR9=', 1)[1].rstrip().removesuffix(';')) == spec
    values = base64.b64decode(spec['alphaU8Base64'])
    assert hashlib.sha256(values).hexdigest() == spec['alphaSha256']
    assert len(values) == spec['frameCount']*spec['stride']
    assert spec['frameCount'] == 840 and spec['fps'] == 30 and spec['durationSeconds'] == 28
    assert len(spec['patches']) == 120 and len(spec['glints']) == 8 and spec['stride'] == 128
    rects = [patch['rect'] for patch in spec['patches']]
    for left, top, width, height in rects:
        assert width > 0 and height > 0
        assert all(in_frame(x, y, spec) for x, y in [(left,top),(left+width,top),(left,top+height),(left+width,top+height)])
        assert left+width <= 40 or left >= 1240 or top+height <= 40 or top >= 680
    for i, (x,y,w,h) in enumerate(rects):
        for xx,yy,ww,hh in rects[i+1:]:
            assert min(x+w,xx+ww) <= max(x,xx) or min(y+h,yy+hh) <= max(y,yy)
    assert sum(w*h for x,y,w,h in rects) == 153600
    for glint in spec['glints']:
        assert all(in_frame(x,y,spec) for x,y in glint['vertices'])
        assert max(glint['radii']) <= 6 and min(glint['radii']) <= 1.6
    rows = [values[i*128:(i+1)*128] for i in range(840)]
    assert max(sum(alpha > 0 for alpha in row[:120]) for row in rows) <= 24
    assert max(sum(alpha > 0 for alpha in row[120:]) for row in rows) <= 1
    assert max(max(row[:120]) for row in rows) <= 118
    assert max(max(row[120:]) for row in rows) <= 128
    assert max(abs(a-b) for a,b in zip(rows[0],rows[-1])) <= 8
    report = {'spec_alpha_sha256': spec['alphaSha256'], 'loop_seconds': 28,
              'maximum_simultaneous_glints': 1, 'maximum_active_light_patches': max(sum(a>0 for a in row[:120]) for row in rows),
              'empty_centre_untouched': True, 'shared_browser_data_exact': True, 'editions': {}}
    for material, (main_path, loading_path, rgb) in EDITIONS.items():
        edition = {}
        for role, relative in [('main', main_path), ('loading', loading_path)]:
            path = ROOT/relative; movie = Movie.read(path); meta = metadata(movie)
            assert meta['role'] == role and meta['spec_alpha_sha256'] == spec['alphaSha256']
            assert struct.unpack('<H', movie.header[-4:-2])[0] == 30*256
            definitions = {int.from_bytes(data[:2], 'little'): (code,data) for code,data in movie.tags if code in (2,22,32,36,39,83)}
            assert len(meta['definitions']) == len(set(meta['definitions']))
            assert all(character in definitions for character in meta['definitions'])
            assert not any(definitions[character][0] == 36 for character in meta['definitions']), 'Animation duplicated/edited a bitmap'
            code, sprite = definitions[meta['animation_sprite']]
            assert code == 39 and int.from_bytes(sprite[2:4], 'little') == 840
            state, frame, shape_ids = {}, 0, []
            for code, data in tags(sprite[4:]):
                if code == 70:
                    item = parse_place3(data); depth = item['depth']
                    assert 1 <= depth <= 128
                    state.setdefault(depth, {}).update(item)
                    current = state[depth]
                    assert current['blend'] == 8 and current['matrix'] == [1,0,0,1,0,0]
                    assert current['multiply'][:3] == [rgb]*3 and current['add'] == [0]*4
                elif code == 1:
                    assert len(state) == 128
                    assert bytes(state[i+1]['multiply'][3] for i in range(128)) == rows[frame]
                    if frame == 0: shape_ids = [state[i+1]['character'] for i in range(128)]
                    frame += 1
                else:
                    assert code == 0, 'Unexpected per-frame scripts, filters or particles'
            assert frame == 840
            texture, mapping = None, None
            for index, character in enumerate(shape_ids):
                code,data = definitions[character]; assert code == 32
                bounds, bitmap_id, transform = bitmap_fill(data)
                if texture is None: texture,mapping = bitmap_id,transform
                assert bitmap_id == texture and transform == mapping
                assert bitmap_id not in meta['definitions']
                if index < 120:
                    x,y,w,h = rects[index]
                    assert bounds == [x*20,(x+w)*20,y*20,(y+h)*20]
                else:
                    assert all(in_frame(x/20,y/20,spec) for x,y in [(bounds[0],bounds[2]),(bounds[1],bounds[3])])
            if role == 'loading':
                before_show = []
                for code,data in movie.tags:
                    if code == 1: break
                    if code == 12: before_show.append(data)
                marker = bytes.fromhex(meta['root_marker_action_hex'])
                assert before_show.count(marker) == 1 and hashlib.sha256(marker).hexdigest() == meta['root_marker_action_sha256']
                marker_sets_true(marker)
            else:
                code,wrapper = definitions[meta['main_wrapper']]; assert code == 39
                children = [(int.from_bytes(data[1:3],'little'),int.from_bytes(data[3:5],'little'))
                            for code,data in tags(wrapper[4:]) if code == 26]
                assert children == [(1,meta['original_character']),(2,meta['animation_sprite'])]
            repeated = Movie.read(path)
            (animate_main if role == 'main' else animate_loading)(repeated,rgb/256)
            assert repeated.tags == movie.tags and repeated.header == movie.header, 'Animation rebuild duplicated or altered its base'
            edition[role] = {'frames': frame, 'bitmap_reused': texture, 'table_parity': True,
                             'perimeter_only': True, 'idempotent': True, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}
        report['editions'][material] = edition
    # Run the actual wallpaper authoring entry points on temporary outputs too;
    # this catches stale animation IDs when the Ultra bitmap is rebuilt first.
    import build_loading_backdrop_r7 as builder
    from check_loading_presentation_r9 import EDITIONS as source_editions
    old_root = builder.ROOT
    reproduction = {}
    try:
        with tempfile.TemporaryDirectory(prefix='frame-light-r9-') as folder:
            builder.ROOT = Path(folder)
            for material, (main_path, loading_path, image_path) in source_editions.items():
                source = ROOT/image_path
                output = Path(folder)/(material.replace(' ','-')+'-loading.swf')
                builder.build(source,output,authored_lighting=material=='Ultra Silver')
                assert output.read_bytes() == (ROOT/loading_path).read_bytes(), (material,'Loading authoring drift')
                result = {'loading_builder_reproduces_shipped_bytes': True,
                          'main_animation_rebuild_idempotent': True}
                if material == 'Ultra Silver':
                    output = Path(folder)/'ultra-main.swf'
                    shutil.copy2(ROOT/main_path,output)
                    builder.build_ultra_main(source,output)
                    assert output.read_bytes() == (ROOT/main_path).read_bytes(), 'Ultra full artwork rebuild duplicated animation'
                    result['full_main_builder_reproduces_shipped_bytes'] = True
                reproduction[material] = result
    finally:
        builder.ROOT = old_root
    report['builder_reproduction'] = reproduction
    report['skyrim_executed'] = False
    return report


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--report',type=Path)
    args = parser.parse_args()
    report = validate()
    if args.report:
        args.report.parent.mkdir(parents=True,exist_ok=True)
        args.report.write_text(json.dumps(report,indent=2)+'\n')
    print('PASS: six 840-frame timelines match shared browser data; frame-only original-relief lighting, one glint maximum, root playback markers, unchanged base mapping and idempotent rebuilds.')
