"""Shared, texture-derived frame light animation for all three materials.

The source PNG remains the opaque identity wallpaper (or its existing standard
presentation). Only additional, perimeter-clipped copies of its own relief are
added at low opacity. No pixels are rewritten and no star/sparkle texture is used.
"""
from pathlib import Path
import base64
import hashlib
import json
import math
import struct
from swf import Bits, Movie, Writer, bitmap_shape, matrix, nbits, place, read_matrix, read_rect, rect, tag, tags

ROOT = Path(__file__).resolve().parents[1]
SPEC_PATH = ROOT / 'authoring/frame_light_animation_r9.json'
JS_PATH = ROOT / 'PC-Preview/frame-light-spec-r9.js'
MARKER = b'<ouroboros-frame-light-r9>'
MARKER_END = b'</ouroboros-frame-light-r9>\0'


def make_spec():
    """Quantize motion once so both runtimes play precisely the same frames."""
    width, height, band, step = 1280, 720, 40, 32
    path_length = 3840
    patches = []
    for x in range(0, width, step):
        w = min(step, width - x)
        patches.append({'rect': [x, 0, w, band], 'arc': max(0, min(1240, x + w / 2 - 20))})
    for y in range(band, height - band, step):
        h = min(step, height - band - y)
        patches.append({'rect': [width - band, y, band, h], 'arc': 1240 + y + h / 2 - 20})
    for x in reversed(range(0, width, step)):
        w = min(step, width - x)
        patches.append({'rect': [x, height - band, w, band], 'arc': 1920 + max(0, min(1240, 1260 - x - w / 2))})
    for y in reversed(range(band, height - band, step)):
        h = min(step, height - band - y)
        patches.append({'rect': [0, y, band, h], 'arc': 3160 + 700 - y - h / 2})

    def point(arc):
        if arc < 1240: return [20 + arc, 20], [6, 1.6]
        if arc < 1920: return [1260, 20 + arc - 1240], [1.6, 6]
        if arc < 3160: return [1260 - (arc - 1920), 700], [6, 1.6]
        return [20, 700 - (arc - 3160)], [1.6, 6]

    glints = []
    for arc in [94, 470, 942, 1360, 1850, 2220, 2820, 3420]:
        centre, radii = point(arc)
        glints.append({'arc': arc, 'centre': centre, 'radii': radii,
                       'vertices': [[round(centre[0] + radii[0] * math.cos(2 * math.pi * i / 20), 5),
                                     round(centre[1] + radii[1] * math.sin(2 * math.pi * i / 20), 5)]
                                    for i in range(20)]})
    lobes = [dict(phase=.05, radius=150, peak=.42, wobble=.010, harmonic=2),
             dict(phase=.57, radius=110, peak=.10, wobble=.007, harmonic=3)]
    duration, fps, glint_duration = 28, 30, 1.1
    frame_count = duration * fps
    alpha = bytearray()
    for frame in range(frame_count):
        t = frame / frame_count
        for patch in patches:
            arc = patch['arc']; intensity = 0
            for lobe in lobes:
                centre = ((t + lobe['phase'] + lobe['wobble'] * math.sin(2 * math.pi * t * lobe['harmonic'])) % 1) * path_length
                distance = abs((arc - centre + path_length / 2) % path_length - path_length / 2)
                if distance < lobe['radius']:
                    intensity += lobe['peak'] * (.5 + .5 * math.cos(math.pi * distance / lobe['radius'])) ** 2
            dapple = .70 + .30 * (.5 + .5 * math.cos(2 * math.pi * (arc / 110 + 2 * t)))
            alpha.append(round(min(.46, intensity * dapple) * 256))
        for glint in glints:
            peak_time = ((glint['arc'] / path_length - lobes[0]['phase']) % 1) * duration
            delta = ((t * duration - peak_time + duration / 2) % duration) - duration / 2
            value = .50 * math.cos(math.pi * delta / glint_duration) ** 4 if abs(delta) < glint_duration / 2 else 0
            alpha.append(round(value * 256))
    return {
        'revision': 'Fix62 R9 frame light animation',
        'stage': [width, height], 'fps': fps, 'durationSeconds': duration,
        'frameCount': frame_count, 'alphaScale': 256,
        'blend': 'add', 'swfBlendMode': 8, 'cssBlendMode': 'plus-lighter',
        'source': 'original wallpaper relief; same contain mapping and base presentation',
        'frameBands': [[0, 0, width, band], [0, height-band, width, band],
                       [0, band, band, height-2*band], [width-band, band, band, height-2*band]],
        'path': [[20, 20], [1260, 20], [1260, 700], [20, 700]],
        'pathLength': path_length, 'lobes': lobes,
        'glintDurationSeconds': glint_duration, 'glintPeakAlpha': .50,
        'patches': patches, 'glints': glints, 'stride': len(patches) + len(glints),
        'alphaU8Base64': base64.b64encode(alpha).decode('ascii'),
        'alphaSha256': hashlib.sha256(alpha).hexdigest(),
    }


def write_spec():
    spec = make_spec()
    text = json.dumps(spec, separators=(',', ':'))
    SPEC_PATH.write_text(text + '\n')
    JS_PATH.write_text('/* Generated from authoring/frame_light_animation_r9.json. */\n'
                       'window.OuroborosFrameLightSpecR9=' + text + ';\n')
    return spec


def load_spec():
    return json.loads(SPEC_PATH.read_text())


def marker_action():
    """Set the root boolean before native playback inspects the first frame."""
    def push_string(value):
        data = b'\0' + value.encode('ascii') + b'\0'
        return b'\x96' + struct.pack('<H', len(data)) + data
    return (push_string('_root') + b'\x1c' + push_string('__OuroborosAnimatedBackdrop') +
            b'\x96\x02\0\x05\x01' + b'\x4f\0')


def animation_metadata(movie):
    found = [json.loads(data[len(MARKER):-len(MARKER_END)])
             for kind, data in movie.tags if kind == 77 and data.startswith(MARKER)]
    assert len(found) <= 1, 'Duplicate frame-light metadata'
    return found[0] if found else None


def _metadata_tag(data):
    return (77, MARKER + json.dumps(data, separators=(',', ':')).encode('ascii') + MARKER_END)


def strip_animation(movie):
    """Restore the exact pre-animation movie; used before every rebuild."""
    metadata = animation_metadata(movie)
    if metadata is None:
        return None
    ids = set(metadata['definitions'])
    output = []
    for kind, data in movie.tags:
        if kind == 77 and data.startswith(MARKER):
            continue
        if kind in (2, 22, 32, 36, 39, 83) and int.from_bytes(data[:2], 'little') in ids:
            continue
        if metadata['role'] == 'loading':
            if kind == 12 and data == marker_action():
                continue
            if kind == 26 and data[0] & 2 and int.from_bytes(data[1:3], 'little') == 2 and int.from_bytes(data[3:5], 'little') == metadata['animation_sprite']:
                continue
        elif kind == 39 and int.from_bytes(data[:2], 'little') == 800:
            children = []
            for code, child in tags(data[4:]):
                if code == 26 and child[0] & 2 and int.from_bytes(child[1:3], 'little') == 1:
                    assert int.from_bytes(child[3:5], 'little') == metadata['main_wrapper']
                    child = child[:3] + struct.pack('<H', metadata['original_character']) + child[5:]
                children.append(tag(code, child))
            data = data[:4] + b''.join(children)
        output.append((kind, data))
    movie.tags = output
    return metadata


def _bitmap_fill(shape_data):
    _, count = read_rect(shape_data[2:])
    offset = 2 + count
    assert shape_data[offset:offset + 2] == b'\x01\x41', 'Expected one clipped bitmap fill'
    bitmap_id = int.from_bytes(shape_data[offset + 2:offset + 4], 'little')
    transform, count = read_matrix(shape_data[offset + 4:])
    return bitmap_id, transform


def _polygon_shape(character, points, bitmap_id, transform):
    points = [(round(x * 20), round(y * 20)) for x, y in points]
    x0, y0 = points[0]
    bits = Writer().u(1, 4).u(0, 4).u(0, 1).u(5, 5)
    count = nbits(x0, y0)
    bits.u(count, 5).s(x0, count).s(y0, count).u(1, 1)
    for (x, y), (nx, ny) in zip(points, points[1:] + points[:1]):
        dx, dy = nx - x, ny - y
        count = max(2, nbits(dx, dy))
        assert count <= 17
        bits.u(1, 1).u(1, 1).u(count - 2, 4)
        if dx and dy:
            bits.u(1, 1).s(dx, count).s(dy, count)
        else:
            bits.u(0, 1).u(dx == 0, 1).s(dy if dx == 0 else dx, count)
    bits.u(0, 6)
    sx, r0, r1, sy, tx, ty = transform
    fill = b'\x41' + struct.pack('<H', bitmap_id) + matrix(sx, sy, tx, ty, r0, r1)
    bounds = [min(x for x, _ in points), max(x for x, _ in points),
              min(y for _, y in points), max(y for _, y in points)]
    return tag(32, struct.pack('<H', character) + rect(bounds) + b'\x01' + fill + b'\0' + bits.data())


def _colour_transform(base_rgb, alpha):
    values = [round(base_rgb * 256)] * 3 + [alpha]
    count = nbits(*values)
    bits = Writer().u(0, 1).u(1, 1).u(count, 4)
    for value in values:
        bits.s(value, count)
    return bits.data()


def _additive_placement(character, depth, base_rgb, alpha, *, first):
    # PlaceObject3: HasBlendMode is bit1 of its second flags byte; mode8=add.
    # Later records modify alpha only, retaining the original blend and matrix.
    if first:
        payload = b'\x0e\x02' + struct.pack('<HH', depth, character) + matrix()
        payload += _colour_transform(base_rgb, alpha) + b'\x08'
    else:
        payload = b'\x09\0' + struct.pack('<H', depth) + _colour_transform(base_rgb, alpha)
    return tag(70, payload)


def build_sprite(art, wallpaper_shape, base_rgb):
    """Reuse the original bitmap fill for every local frame-light patch."""
    spec = load_spec()
    values = base64.b64decode(spec['alphaU8Base64'])
    assert hashlib.sha256(values).hexdigest() == spec['alphaSha256']
    assert len(values) == spec['stride'] * spec['frameCount']
    bitmap_id, transform = _bitmap_fill(wallpaper_shape)
    sx, r0, r1, sy, tx, ty = transform
    assert r0 == r1 == 0 and sx == sy, 'Wallpaper must keep its uniform fit'
    shapes = []
    for patch in spec['patches']:
        x, y, width, height = patch['rect']
        character = art.id()
        art.defs.append(bitmap_shape(character, [x * 20, (x + width) * 20, y * 20, (y + height) * 20],
                                     bitmap_id, sx, sy, tx, ty))
        shapes.append(character)
    for glint in spec['glints']:
        character = art.id()
        art.defs.append(_polygon_shape(character, glint['vertices'], bitmap_id, transform))
        shapes.append(character)
    body, previous = [], None
    for frame in range(spec['frameCount']):
        current = values[frame * spec['stride']:(frame + 1) * spec['stride']]
        for index, (character, alpha) in enumerate(zip(shapes, current)):
            if previous is None or previous[index] != alpha:
                body.append(_additive_placement(character, index + 1, base_rgb, alpha, first=previous is None))
        body.append(tag(1))
        previous = current
    sprite = art.id()
    art.defs.append(tag(39, struct.pack('<HH', sprite, spec['frameCount']) + b''.join(body) + tag(0)))
    return sprite


def _definitions(movie):
    return {int.from_bytes(data[:2], 'little'): (kind, data)
            for kind, data in movie.tags if kind in (2, 22, 32, 36, 39, 83)}


def _wallpaper_shape(movie, original_character):
    definitions = _definitions(movie)
    character = original_character
    for _ in range(10):
        kind, data = definitions[character]
        if kind == 32:
            return data
        assert kind == 39
        children = [child for code, child in tags(data[4:])
                    if code == 26 and child[0] & 2 and int.from_bytes(child[1:3], 'little') == 1]
        assert len(children) == 1
        character = int.from_bytes(children[0][3:5], 'little')
    raise AssertionError('Wallpaper path too deep')


def _new_art(movie):
    from build_movies import Art
    art = Art()
    art.next = max(_definitions(movie))
    return art


def _metadata(art, sprite, role, base_rgb):
    spec = load_spec()
    marker = marker_action()
    return dict(role=role, definitions=[int.from_bytes(data[:2], 'little') for kind, data in tags(b''.join(art.defs))],
                animation_sprite=sprite, spec_alpha_sha256=spec['alphaSha256'], fps=spec['fps'],
                frame_count=spec['frameCount'], duration_seconds=spec['durationSeconds'], base_rgb=float(base_rgb),
                root_marker_action_hex=marker.hex(), root_marker_action_sha256=hashlib.sha256(marker).hexdigest())


def animate_loading(movie, base_rgb):
    strip_animation(movie)
    shapes = [data for kind, data in movie.tags if kind == 32]
    assert len(shapes) == 1
    art = _new_art(movie)
    sprite = build_sprite(art, shapes[0], base_rgb)
    metadata = _metadata(art, sprite, 'loading', base_rgb)
    output = []
    inserted = False
    for kind, data in movie.tags:
        if not inserted and kind in (26, 1):
            output.extend(tags(b''.join(art.defs)))
            inserted = True
        if kind == 1:
            output.append((26, b'\x26' + struct.pack('<HH', 2, sprite) + matrix() + b'__OuroborosFrameLightR9\0'))
            output.append((12, marker_action()))
        if kind == 0:
            output.append(_metadata_tag(metadata))
        output.append((kind, data))
    assert inserted
    movie.tags = output
    return metadata


def animate_main(movie, base_rgb):
    strip_animation(movie)
    host = next(data for kind, data in movie.tags if kind == 39 and int.from_bytes(data[:2], 'little') == 800)
    child = next(data for kind, data in tags(host[4:]) if kind == 26 and data[0] & 2 and int.from_bytes(data[1:3], 'little') == 1)
    original_character = int.from_bytes(child[3:5], 'little')
    art = _new_art(movie)
    sprite = build_sprite(art, _wallpaper_shape(movie, original_character), base_rgb)
    wrapper = art.id()
    body = place(original_character, 1) + place(sprite, 2) + tag(1) + tag(0)
    art.defs.append(tag(39, struct.pack('<HH', wrapper, 1) + body))
    metadata = _metadata(art, sprite, 'main', base_rgb)
    metadata.update(main_wrapper=wrapper, original_character=original_character, host_sprite=800, host_depth=1)
    output = []
    for kind, data in movie.tags:
        if kind == 39 and int.from_bytes(data[:2], 'little') == 800:
            output.extend(tags(b''.join(art.defs)))
            children = []
            for code, item in tags(data[4:]):
                if code == 26 and item[0] & 2 and int.from_bytes(item[1:3], 'little') == 1:
                    item = item[:3] + struct.pack('<H', wrapper) + item[5:]
                children.append(tag(code, item))
            data = data[:4] + b''.join(children)
        if kind == 0:
            output.append(_metadata_tag(metadata))
        output.append((kind, data))
    movie.tags = output
    return metadata


if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
