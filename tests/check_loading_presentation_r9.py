"""Compare shipped loading wallpaper presentation with each actual main menu.

Read the SWF display lists independently of the authoring builder. With a
baseline, remove only the explicitly declared frame-light animation and prove
the original menu content is preserved. Standard loading copies its main
wallpaper treatment; Ultra replaces only its wallpaper with the approved
sunlight artwork at identity. Original geometry, mist, PNGs and model code stay fixed.
This does not execute Skyrim or claim an in-game screenshot comparison.
"""
from pathlib import Path
from fractions import Fraction
import argparse
import hashlib
import json
import sys
import zlib
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'authoring'))
from swf import Bits, Movie, read_matrix, read_rect, tags

EDITIONS = {
    'Crimson': (
        'runtime/20-Main-Menu/Interface/startmenu.swf',
        'runtime/30-Loading-Menu/Interface/Ouroboros/loading_backdrop_r7.swf',
        'authoring/approved-art-source/ouroboros_loading_main_crimson_r7.png'),
    'Silver': (
        'installer/options/material-crimson-silver/Interface/startmenu.swf',
        'installer/options/material-crimson-silver/Interface/Ouroboros/loading_backdrop_r7.swf',
        'authoring/approved-art-source/ouroboros_loading_main_nologo_r7.png'),
    'Ultra Silver': (
        'installer/options/material-ultra-silver/Interface/startmenu.swf',
        'installer/options/material-ultra-silver/Interface/Ouroboros/loading_backdrop_r7.swf',
        'authoring/approved-art-source/ouroboros_loading_main_ultra-silver_sunlight_r9.png'),
}
ULTRA_ORIGINAL_IMAGE = 'authoring/approved-art-source/ouroboros_loading_main_ultra-silver_r7.png'
ULTRA_SOURCE_SHA256 = 'c5398e4136970f122e2d46ea033bd6347c86d4e34fa487cdd7ee07e8d74136cb'
ANIMATION_PREFIX = b'<ouroboros-frame-light-r9>'
ANIMATION_SUFFIX = b'</ouroboros-frame-light-r9>\0'
DEFINITION_KINDS = (2, 22, 32, 36, 37, 39, 83)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def first_frame(items):
    for kind, data in items:
        if kind == 1:
            break
        yield kind, data


def parse_placement(data):
    """Decode the observed PlaceObject2 format, including its RGBA CXFORM."""
    flags = data[0]
    offset = 3
    character = None
    if flags & 2:
        character = int.from_bytes(data[offset:offset + 2], 'little')
        offset += 2
    transform = [1, 0, 0, 1, 0, 0]
    if flags & 4:
        transform, count = read_matrix(data[offset:])
        offset += count
    multipliers, additions = [256] * 4, [0] * 4
    colour_span = None
    if flags & 8:
        bits = Bits(data[offset:])
        has_add, has_mult, width = bits.u(1), bits.u(1), bits.u(4)
        if has_mult:
            multipliers = [bits.s(width) for _ in range(4)]
        if has_add:
            additions = [bits.s(width) for _ in range(4)]
        colour_span = offset, offset + bits.offset
        offset += bits.offset
    if flags & 16:
        offset += 2
    name = None
    if flags & 32:
        end = data.index(0, offset)
        name = data[offset:end].decode('utf-8')
    return {
        'character': character,
        'depth': int.from_bytes(data[1:3], 'little'),
        'matrix': transform,
        'multipliers': multipliers,
        'additions': additions,
        'colour_span': colour_span,
        'name': name,
    }


def placements(items):
    result = []
    for kind, data in first_frame(items):
        assert kind not in (4, 70), 'Unexpected placement format on wallpaper path'
        if kind == 26:
            result.append(parse_placement(data))
    return result


def wallpaper_presentation(movie, *, main_menu):
    definitions = {int.from_bytes(data[:2], 'little'): (kind, data)
                   for kind, data in movie.tags if kind in (2, 22, 32, 36, 39, 83)}
    root = placements(movie.tags)
    choices = ([entry for entry in root if entry['character'] == 800] if main_menu
               else [entry for entry in root if entry['depth'] == 1])
    assert len(choices) == 1, 'Expected one wallpaper placement'
    current = choices[0]
    multiplier, addition, path = [Fraction(1)] * 4, [Fraction(0)] * 4, []
    for _ in range(10):
        # Parent transform is applied after the child's transform.
        addition = [addition[i] + multiplier[i] * current['additions'][i] for i in range(4)]
        multiplier = [multiplier[i] * Fraction(current['multipliers'][i], 256) for i in range(4)]
        character = current['character']
        path.append(character)
        kind, data = definitions[character]
        if kind == 32:
            _, count = read_rect(data[2:])
            offset = 2 + count
            assert data[offset:offset + 2] == b'\x01\x41', 'Wallpaper must be a bitmap fill'
            bitmap_id = int.from_bytes(data[offset + 2:offset + 4], 'little')
            assert definitions[bitmap_id][0] == 36, 'Expected a losslessly embedded wallpaper'
            return multiplier, addition, path, bitmap_id
        assert kind == 39, ('Unexpected wallpaper symbol', character, kind)
        choices = [entry for entry in placements(tags(data[4:])) if entry['depth'] == 1]
        assert len(choices) == 1, 'Missing or ambiguous wallpaper child'
        current = choices[0]
    raise AssertionError('Wallpaper symbol path is cyclic or unexpectedly deep')


def assert_presentation_parity(main, loading, material):
    main_mult, main_add, main_path, main_bitmap = wallpaper_presentation(main, main_menu=True)
    load_mult, load_add, load_path, load_bitmap = wallpaper_presentation(loading, main_menu=False)
    assert (main_mult, main_add) == (load_mult, load_add), (material, 'Main/loading colour mismatch')
    expected = [Fraction(1)] * 4 if material == 'Ultra Silver' else [Fraction(159, 256)] * 3 + [Fraction(1)]
    assert main_mult == expected and main_add == [0] * 4, (material, 'Accepted main presentation changed')
    return {
        'main_symbol_path': main_path,
        'loading_symbol_path': load_path,
        'main_bitmap_id': main_bitmap,
        'loading_bitmap_id': load_bitmap,
        'rgba_multipliers': [float(value) for value in load_mult],
        'rgba_additions': [float(value) for value in load_add],
        'presentation_matches_main_menu': True,
    }


def without_colour_transform(data):
    span = parse_placement(data)['colour_span']
    if span is None:
        return data
    start, end = span
    return bytes([data[0] & ~8]) + data[1:start] + data[end:]


def animation_metadata(movie):
    entries = [data for kind, data in movie.tags if kind == 77 and data.startswith(ANIMATION_PREFIX)]
    assert len(entries) == 1, 'Expected exactly one declared frame-light animation'
    data = entries[0]
    assert data.endswith(ANIMATION_SUFFIX), 'Malformed animation metadata'
    metadata = json.loads(data[len(ANIMATION_PREFIX):-len(ANIMATION_SUFFIX)])
    added = metadata['definitions']
    assert added and all(type(value) is int for value in added) and len(added) == len(set(added))
    assert metadata['animation_sprite'] in added
    if metadata.get('main_wrapper'):
        assert metadata['main_wrapper'] in added and metadata['original_character'] not in added
        assert metadata['host_sprite'] == 800
    defined = [int.from_bytes(payload[:2], 'little') for kind, payload in movie.tags if kind in DEFINITION_KINDS]
    assert all(defined.count(character) == 1 for character in added), 'Missing or duplicate animation definition'
    return metadata


def without_frame_animation(movie):
    """Remove only metadata-declared additions before exact baseline checks."""
    metadata = animation_metadata(movie)
    added = set(metadata['definitions'])
    wrapper = metadata.get('main_wrapper')
    marker = bytes.fromhex(metadata['root_marker_action_hex'])
    assert hashlib.sha256(marker).hexdigest() == metadata['root_marker_action_sha256']
    assert b'__OuroborosAnimatedBackdrop' in marker and b'_root' in marker
    result, restored, removed_animation, removed_marker = [], 0, 0, 0
    for kind, data in movie.tags:
        if kind == 77 and data.startswith(ANIMATION_PREFIX):
            continue
        if kind in DEFINITION_KINDS and int.from_bytes(data[:2], 'little') in added:
            continue
        if not wrapper and kind == 26 and parse_placement(data)['depth'] == 2:
            placement = parse_placement(data)
            assert placement['character'] == metadata['animation_sprite']
            assert placement['name'] == '__OuroborosFrameLightR9'
            removed_animation += 1
            continue
        if not wrapper and kind == 12 and data == marker:
            removed_marker += 1
            continue
        if wrapper and kind == 39 and int.from_bytes(data[:2], 'little') == metadata['host_sprite']:
            children = []
            for code, child in tags(data[4:]):
                if code == 26 and parse_placement(child)['depth'] == 1:
                    assert parse_placement(child)['character'] == wrapper
                    child = child[:3] + int(metadata['original_character']).to_bytes(2, 'little') + child[5:]
                    restored += 1
                children.append((code, child))
            from swf import tag
            data = data[:4] + b''.join(tag(code, child) for code, child in children)
        result.append((kind, data))
    assert (restored, removed_animation, removed_marker) == ((1, 0, 0) if wrapper else (0, 1, 1))
    return Movie(movie.version, movie.header, result), metadata


def assert_same_movie_content(old, updated, message):
    assert old.version == updated.version and old.header == updated.header, message
    assert old.tags == updated.tags, message


def bitmap(movie, character):
    return next(data for kind, data in movie.tags
                if kind == 36 and int.from_bytes(data[:2], 'little') == character)


def assert_source_pixels(data, source):
    with Image.open(source) as image:
        rgba = np.array(image.convert('RGBA'), dtype=np.uint16)
    expected = np.empty_like(rgba, dtype=np.uint8)
    expected[:, :, 0] = rgba[:, :, 3]
    expected[:, :, 1:] = (rgba[:, :, :3] * rgba[:, :, 3:4] + 127) // 255
    assert data[2] == 5
    assert int.from_bytes(data[3:5], 'little') == rgba.shape[1]
    assert int.from_bytes(data[5:7], 'little') == rgba.shape[0]
    assert zlib.decompress(data[7:]) == expected.tobytes(), 'Generated pixels changed during embedding'


def assert_ultra_main_scope(old, updated, wallpaper_bitmap):
    """Only the wallpaper bitmap and its presentation may change."""
    assert old.version == updated.version and old.header == updated.header
    assert len(old.tags) == len(updated.tags)
    changed_bitmaps = 0
    for (old_kind, old_data), (kind, data) in zip(old.tags, updated.tags):
        assert old_kind == kind
        if kind == 39 and int.from_bytes(data[:2], 'little') == 800:
            assert old_data[:4] == data[:4]
            old_children, children = list(tags(old_data[4:])), list(tags(data[4:]))
            assert len(old_children) == len(children)
            for (old_code, old_child), (code, child) in zip(old_children, children):
                assert old_code == code
                if code == 26 and parse_placement(child)['depth'] == 1:
                    assert without_colour_transform(old_child) == without_colour_transform(child), 'Ultra wallpaper geometry or character changed'
                else:
                    assert old_child == child, 'Ultra mist or other background child changed'
        elif kind == 36 and int.from_bytes(data[:2], 'little') == wallpaper_bitmap:
            assert old_data[:7] == data[:7], 'Ultra bitmap identity, format or dimensions changed'
            changed_bitmaps += old_data != data
        else:
            assert old_data == data, ('Ultra main definition or non-wallpaper content changed', kind)
    assert changed_bitmaps == 1, 'Expected exactly one new Ultra main wallpaper bitmap'


def validate(baseline=None):
    report = {}
    for material, (main_path, loading_path, image_path) in EDITIONS.items():
        main = Movie.read(ROOT / main_path)
        loading = Movie.read(ROOT / loading_path)
        result = assert_presentation_parity(main, loading, material)
        base_main, main_animation = without_frame_animation(main)
        base_loading, loading_animation = without_frame_animation(loading)
        assert main_animation['spec_alpha_sha256'] == loading_animation['spec_alpha_sha256']
        result['declared_frame_animation_in_main_and_loading'] = True
        assert_source_pixels(bitmap(loading, result['loading_bitmap_id']), ROOT / image_path)
        if material == 'Ultra Silver':
            assert digest(ROOT / image_path) == ULTRA_SOURCE_SHA256, 'Approved sunlight PNG bytes changed'
            main_bitmap = bitmap(main, result['main_bitmap_id'])
            load_bitmap = bitmap(loading, result['loading_bitmap_id'])
            assert_source_pixels(main_bitmap, ROOT / image_path)
            assert main_bitmap[2:7] == load_bitmap[2:7]
            assert zlib.decompress(main_bitmap[7:]) == zlib.decompress(load_bitmap[7:])
            result.update({'main_and_loading_use_same_approved_sunlight_pixels': True,
                           'generated_png_sha256': ULTRA_SOURCE_SHA256,
                           'generated_lighting_unmodified': True})
        if baseline:
            old = Movie.read(baseline / loading_path)
            assert old.version == base_loading.version and old.header == base_loading.header
            assert len(old.tags) == len(base_loading.tags)
            changed_placements = 0
            changed_bitmaps = 0
            for (old_kind, old_data), (kind, data) in zip(old.tags, base_loading.tags):
                assert old_kind == kind
                if kind == 26:
                    assert without_colour_transform(old_data) == without_colour_transform(data), (material, 'Placement geometry changed')
                    changed_placements += old_data != data
                elif kind == 36 and material == 'Ultra Silver':
                    assert old_data[:7] == data[:7], 'Ultra loading bitmap identity, format or dimensions changed'
                    changed_bitmaps += old_data != data
                else:
                    assert old_data == data, (material, 'Non-placement bytes changed', kind)
                if kind == 36 and material != 'Ultra Silver':
                    assert zlib.decompress(old_data[7:]) == zlib.decompress(data[7:])
            assert changed_placements == (0 if material == 'Ultra Silver' else 1)
            assert changed_bitmaps == (1 if material == 'Ultra Silver' else 0)
            if material == 'Ultra Silver':
                assert_ultra_main_scope(Movie.read(baseline / main_path), base_main, result['main_bitmap_id'])
                assert digest(ROOT / ULTRA_ORIGINAL_IMAGE) == digest(baseline / ULTRA_ORIGINAL_IMAGE), 'Original Ultra PNG changed'
            else:
                assert_same_movie_content(Movie.read(baseline / main_path), base_main, (material, 'Original standard main content changed'))
                assert digest(ROOT / image_path) == digest(baseline / image_path), (material, 'PNG source changed')
            result.update({
                'changed_placements': changed_placements,
                'changed_wallpaper_bitmaps': changed_bitmaps,
                'nonwallpaper_definition_bytes_unchanged': True,
                'original_bitmap_bytes_unchanged': material != 'Ultra Silver',
                'geometry_unchanged': True,
                'main_menu_geometry_and_nonwallpaper_content_unchanged': True,
                'original_main_content_preserved_except_approved_ultra_bitmap': True,
                'original_pngs_unchanged': True,
            })
        report[material] = result
    if baseline:
        for relative in (
                'native/GridInventory/src/ui/OuroborosLoadingBackdrop.h',
                'native/GridInventory/src/game/OuroborosLoadingScale.h'):
            assert digest(ROOT / relative) == digest(baseline / relative), ('Native model/backdrop change', relative)
        report['native_backdrop_header_and_model_code_unchanged'] = True
    report['skyrim_executed'] = False
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--baseline', type=Path)
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()
    report = validate(args.baseline)
    text = json.dumps(report, indent=2) + '\n'
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(text)
    print('PASS: actual main/loading presentation parity; Ultra sunlight pixels at identity; standard bitmap bytes, geometry and model code preserved')
    print(text, end='')


if __name__ == '__main__':
    main()
