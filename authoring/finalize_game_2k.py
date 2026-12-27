"""Maintain the 2560 x 1440 artwork ceiling without changing menu layouts.

R72 retains current authored geometry and normalizes oversized raster/embedded
bitmap data only. Run before packaging after an approved asset change. It never
rebuilds historical quest-journal layout or endpieces.
"""
import hashlib
import json
import os
from pathlib import Path
from PIL import Image
from swf_2k import normalize

ROOT = Path(__file__).resolve().parents[1]

def fit(path, size):
    width, height = size
    if width <= 2560 and height <= 1440:
        return size
    rel = path.as_posix()
    fixed = {
        '/r60/window-wide.png': (2266, 1040),
        '/r60/housing.png': (2266, 1196),
        '/r60/window.png': (1971, 1040),
        '/r58/window.png': (1971, 1040),
    }
    for ending, target in fixed.items():
        if rel.endswith(ending):
            return target
    if '/caustics-r' in rel and size == (2048, 1728):
        return (1664, 1404)
    scale = min(2560 / width, 1440 / height)
    return (max(1, round(width * scale)), max(1, round(height * scale)))

def fit_bitmap(path):
    with Image.open(path) as source:
        target = fit(path, source.size)
        if target == source.size:
            return False
        if source.mode == 'P':
            source = source.convert('RGBA' if 'transparency' in source.info else 'RGB')
        if '/caustics-r' in path.as_posix() and source.size == (2048, 1728):
            image = Image.new(source.mode, target)
            for row in range(6):
                for column in range(4):
                    left, top = 512 * column, 288 * row
                    tile = source.crop((left, top, left + 512, top + 288))
                    tile = tile.resize((416, 234), Image.Resampling.LANCZOS)
                    image.paste(tile, (416 * column, 234 * row))
        else:
            image = source.resize(target, Image.Resampling.LANCZOS, reducing_gap=3)
        temporary = path.with_suffix('.2k-work')
        image.save(temporary, 'PNG', compress_level=7)
    os.replace(temporary, path)
    return True

def update_sequence(path):
    text = path.read_text(encoding='utf-8')
    data = json.loads(text)
    for atlas in data['atlases']:
        image = path.parent / atlas['file']
        with Image.open(image) as sheet:
            assert sheet.width % 4 == sheet.height % 6 == 0
            data['frame_width'], data['frame_height'] = sheet.width // 4, sheet.height // 6
        payload = image.read_bytes()
        atlas.update(bytes=len(payload), sha256=hashlib.sha256(payload).hexdigest())
    if data != json.loads(text):
        temp = path.with_suffix('.2k-work')
        temp.write_text(json.dumps(data, indent=2) + '\n', encoding='utf-8')
        os.replace(temp, path)

def main():
    rasters = movies = 0
    for name in ('runtime', 'installer'):
        directory = ROOT / name
        for image in directory.rglob('*.png'):
            rasters += fit_bitmap(image)
        for movie in directory.rglob('*.swf'):
            movies += bool(normalize(movie))
        for sequence in directory.rglob('sequence.json'):
            if sequence.parent.name in ('caustics-r38', 'caustics-r39'):
                update_sequence(sequence)
    print(f'Normalized {rasters} game textures and {movies} Scaleform movies for 1440p.')

if __name__ == '__main__':
    main()
