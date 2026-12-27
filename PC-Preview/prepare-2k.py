"""Finalize the editable, offline preview after regenerating artwork or HTML."""
import argparse
import base64
import hashlib
import io
import json
import os
import posixpath
import re
import tempfile
from pathlib import Path

from PIL import Image

PREVIEW = Path(__file__).resolve().parent
LIMIT = (2560, 1440)
RASTER = {'.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp'}
TEXT = {'.html', '.css', '.js', '.svg', '.json'}
DATA_IMAGE = re.compile(rb'data:image/(?:png|jpe?g|webp|gif);base64,([A-Za-z0-9+/=]+)')
SIZES = re.compile(r'(/\* logical-sizes \*/ )(.+?)( /\* end-logical-sizes \*/)')
ADAPTER = 'coordinate-sources-2k.js'
HEAD_TAG = '<script src="' + ADAPTER + '"></script>'
SUBDOCUMENT = "return page.replace('<head>','<head><meta"
ADAPTED_SUBDOCUMENT = """return page.replace('<head>','<head><script src="'+new URL('coordinate-sources-2k.js',document.baseURI).href+'"><\\/script><meta"""
INLINE_SOURCE = re.compile(r'(<script data-preview-source="([^"]+)" data-sha256=")[a-f0-9]{64}(">)')

def write(path, data):
    if path.is_file() and path.read_bytes() == data:
        return
    with tempfile.NamedTemporaryFile(mode='wb', dir=path.parent, delete=False) as temp:
        temp.write(data)
    os.chmod(temp.name, path.stat().st_mode & 0o777 if path.exists() else 0o644)
    os.replace(temp.name, path)

def fit(image):
    w, h = image.size
    scale = min(1, LIMIT[0] / w, LIMIT[1] / h)
    return (max(1, round(w * scale)), max(1, round(h * scale)))

def encode(image, size, fmt):
    if image.size != size:
        if getattr(image, 'n_frames', 1) != 1:
            raise ValueError('Oversized animated image needs a frame-aware conversion')
        if image.mode not in ('RGB', 'RGBA', 'L', 'LA'):
            image = image.convert('RGBA' if 'transparency' in image.info else 'RGB')
        image = image.resize(size, Image.Resampling.LANCZOS, reducing_gap=2.5)
    options = {}
    if fmt == 'JPEG': options = dict(quality=95, subsampling=0, optimize=True)
    elif fmt == 'WEBP': options = dict(lossless=True, exact=True, method=3)
    elif fmt == 'PNG': options = dict(compress_level=6)
    buffer = io.BytesIO()
    image.save(buffer, format=fmt, **options)
    return buffer.getvalue()

def adapt_inner(html):
    if ADAPTED_SUBDOCUMENT in html:
        return html
    if html.count(SUBDOCUMENT) != 1:
        raise ValueError('Could not locate the HUD/dialogue frame loader')
    return html.replace(SUBDOCUMENT, ADAPTED_SUBDOCUMENT)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--game-size-map', type=Path, help='Optional mapping of game art paths to original width, height and new width, height')
    parser.add_argument('--compact-svg', action='store_true', help='Losslessly encode repeated SVG bitmaps as WebP when smaller')
    args = parser.parse_args()

    adapter = PREVIEW / ADAPTER
    script = adapter.read_text()
    registered = json.loads(SIZES.search(script)[2])
    if args.game_size_map:
        for path, bounds in json.loads(args.game_size_map.read_text()).items():
            if bounds[:2] != bounds[2:]:
                registered[posixpath.relpath(path, 'PC-Preview')] = bounds[:2]
    embedded = {}
    downsampled = 0
    inputs = sorted(p for p in PREVIEW.rglob('*') if p.is_file() and not any(x.startswith('.') or x == '__pycache__' for x in p.relative_to(PREVIEW).parts))
    for path in inputs:
        if path == adapter or path.name == 'PREVIEW-MANIFEST.json':
            continue
        ext = path.suffix.lower()
        if ext in RASTER:
            with Image.open(path) as image:
                size = fit(image)
                if image.size == size:
                    continue
                old = list(image.size)
                data = encode(image, size, image.format)
            registered.setdefault(path.relative_to(PREVIEW).as_posix(), old)
            write(path, data)
            downsampled += 1
        if ext not in TEXT:
            continue

        def replace_inline(match):
            svg = ext == '.svg' and args.compact_svg
            key = (hashlib.sha256(match[0]).digest(), svg)
            if key not in embedded:
                raw = base64.b64decode(match[1])
                with Image.open(io.BytesIO(raw)) as image:
                    size = fit(image)
                    fmt = image.format
                    if svg and fmt != 'WEBP' and getattr(image, 'n_frames', 1) == 1:
                        webp = encode(image, size, 'WEBP')
                        if len(webp) < len(raw):
                            embedded[key] = b'data:image/webp;base64,' + base64.b64encode(webp)
                    if key not in embedded:
                        if size != image.size:
                            data = encode(image, size, fmt)
                            embedded[key] = match[0].split(b',', 1)[0] + b',' + base64.b64encode(data)
                        else:
                            embedded[key] = None
            return embedded[key] or match[0]

        original = path.read_bytes()
        updated = DATA_IMAGE.sub(replace_inline, original)
        if path.name == 'preview-core-r45.js' or path.name in {
            'Ouroboros_Silver_Fix62_PC_Preview.html', 'Ouroboros_Crimson_Fix62_PC_Preview.html'
        }:
            text = adapt_inner(updated.decode())
            if ext == '.html':
                if HEAD_TAG not in text:
                    text = text.replace('<head>', '<head>' + HEAD_TAG, 1)
            updated = text.encode()
        if updated != original:
            write(path, updated)
    # The publisher records the editable source fingerprint before applying
    # finish-specific colours to the code embedded in its HTML preview.
    for theme in ('Silver', 'Crimson'):
        page = PREVIEW / f'Ouroboros_{theme}_Fix62_PC_Preview.html'
        def source_hash(match):
            source = PREVIEW / match[2]
            digest = hashlib.sha256(source.read_text().encode()).hexdigest()
            return match[1] + digest + match[3]
        write(page, INLINE_SOURCE.sub(source_hash, page.read_text()).encode())
    updated = SIZES.sub(lambda m: m[1] + json.dumps(registered, sort_keys=True, separators=(',', ':')) + m[3], script)
    write(adapter, updated.encode())
    manifest_file = PREVIEW / 'PREVIEW-MANIFEST.json'
    manifest = json.loads(manifest_file.read_bytes())
    manifest['source_resolution_limit'] = 'Raster artwork fits 2560 × 1440. Source-pixel coordinates for older sprite atlases are preserved.'
    manifest['release_display_resolution'] = list(LIMIT)
    manifest['files'] = [
        dict(path=path.relative_to(PREVIEW).as_posix(), bytes=path.stat().st_size, sha256=hashlib.sha256(path.read_bytes()).hexdigest())
        for path in inputs if path != manifest_file
    ]
    write(manifest_file, (json.dumps(manifest, indent=2, ensure_ascii=False) + '\n').encode())
    print(f'{downsampled} local rasters resized; {len(registered)} logical image coordinates registered; {len(inputs)} preview files checked.')

if __name__ == '__main__':
    main()
