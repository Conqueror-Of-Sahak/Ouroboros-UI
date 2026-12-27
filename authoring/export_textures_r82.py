#!/usr/bin/env python3
"""Export approved menu art to the requested 2K texture tier.

Creative edits are independent ImageGen PNGs, preserved byte-for-byte in
their revision's generated-assets folder. This export is only resolution conversion;
it never crops, recolours, sharpens, repairs or reconstructs artwork.
Both original dimensions and exported dimensions are recorded honestly.
"""
from pathlib import Path
import hashlib
import json
import shutil
import subprocess
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'authoring/generated-assets-r82'
OUTPUT = ROOT / 'authoring/original-assets-r82'
R85_KEYS = ('grid-cell', 'equipment-slot', 'sculpted-divider')
FRAME84 = 'authoring/frame-darkened-r84/frame-darkened-2k.png'
FRAME84_SHA256 = '541562e02089bffd95a3d035991755489b4a0a125c0269733f4b3b3093f6d314'

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def collect_sources(root=ROOT):
    sources = {p.name: p for p in (root / 'authoring/original-assets-r81').glob('*.png')}
    sources.update({p.name: p for p in (root / 'authoring/generated-assets-r82').glob('*.png')})
    # The R83 working copy retains the approved R82 master independently.
    # Its thickness candidate is an explicit review override, never a new
    # approval of the master or permission to change any other texture.
    frame_review = root / 'authoring/frame-thickness-review-r83/frame-thickness-candidate-master.png'
    if frame_review.exists():
        sources['menu-frame.png'] = frame_review
    # The approved tonal edit wins after the thickness candidate. A missing or
    # changed approval input must fail rather than silently restore the old frame.
    frame84 = root / FRAME84
    if frame84.parent.exists() or (root / 'authoring/generated-assets-r85').exists():
        if not frame84.is_file() or digest(frame84) != FRAME84_SHA256:
            raise ValueError('Approved R84 frame is missing or its SHA256 has changed')
        sources['menu-frame.png'] = frame84
    for key in R85_KEYS:
        master = root / 'authoring/generated-assets-r85' / (key + '.png')
        if master.is_file():
            sources[master.name] = master
    return sources


def preserve_legacy_masters(root=ROOT):
    source = root / 'authoring/generated-assets-r82'
    source.mkdir(parents=True, exist_ok=True)
    # New exports are derived outputs, never evidence of an older R82 master.
    overrides = {'menu-frame.png', *(key + '.png' for key in R85_KEYS)}
    for path in (root / 'authoring/original-assets-r82').glob('*.png'):
        master = source / path.name
        if path.name not in overrides and not master.exists():
            shutil.copy2(path, master)


def export_texture(name, source, root=ROOT):
    with Image.open(source) as im:
        size = im.size
        alpha = im.mode == 'RGBA'
    target = root / 'authoring/original-assets-r82' / name
    target.parent.mkdir(parents=True, exist_ok=True)
    # Frame and field are landscape 2K canvases. Fit preserves their ratio;
    # a one-pixel transparent/black margin absorbs rounding differences.
    canvas = (2048, 1152) if name in ('menu-frame.png', 'menu-leather.png') else None
    temporary = target.with_name(target.stem + '.exporting.png')
    if source == root / FRAME84 and digest(source) != FRAME84_SHA256:
        raise ValueError('Approved R84 frame SHA256 changed before export')
    if canvas and size == canvas:
        shutil.copy2(source, temporary)
        conversion = 'byte-identical 2K copy; no resampling or re-encoding'
    else:
        args = ['convert', str(source), '-filter', 'Lanczos', '-resize',
                '2048x1152' if canvas else '2048x2048']
        if canvas:
            args += ['-background', 'none' if alpha else '#101211', '-gravity', 'center',
                     '-extent', '2048x1152']
        args += ['-depth', '8', '-define', 'png:color-type=6' if alpha else 'png:color-type=2', str(temporary)]
        subprocess.run(args, check=True)
        conversion = 'uniform Lanczos resolution export; no crop or recolour'
    with Image.open(temporary) as im:
        exported_size = im.size
        if max(exported_size) != 2048 or (im.mode == 'RGBA') != alpha:
            raise ValueError(f'Unexpected export dimensions or alpha: {name}')
    temporary.replace(target)
    row = {'key': target.stem, 'source': source.relative_to(root).as_posix(),
           'sourceSize': list(size), 'sourceSha256': digest(source),
           'export': target.relative_to(root).as_posix(),
           'size': list(exported_size), 'sha256': digest(target),
           'conversion': conversion, 'native2KSource': max(size) >= 2048,
           'transparent': alpha}
    if source == root / FRAME84:
        # This ready-size tonal edit descends from a smaller generated master;
        # its 2K canvas does not give it new native image detail.
        row['native2KSource'] = False
        master = root / 'authoring/frame-thickness-review-r83/frame-thickness-candidate-master.png'
        if master.is_file():
            with Image.open(master) as im:
                row['generationSourceSize'] = list(im.size)
            row['generationSource'] = master.relative_to(root).as_posix()
            row['generationSourceSha256'] = digest(master)
    return row


def main():
    collect_sources()  # Validate the frame before writing any archive or export.
    preserve_legacy_masters()
    target = ROOT / 'authoring/texture-exports-r82.json'
    previous = {row['key']: row for row in json.loads(target.read_text()).get('files', [])} if target.exists() else {}
    rows = []
    for name, source in sorted(collect_sources().items()):
        cached = previous.get(Path(name).stem)
        output = OUTPUT / name
        # Retain already verified exports when the master and output bytes are
        # unchanged. Re-encoding unrelated art is not part of this revision.
        if (cached and cached.get('source') == source.relative_to(ROOT).as_posix()
                and cached.get('sourceSha256') == digest(source)
                and output.is_file() and cached.get('sha256') == digest(output)):
            rows.append(cached)
        else:
            rows.append(export_texture(name, source))
    target.write_text(json.dumps({'revision': 85, 'textureLongEdge': 2048,
        'note': '2K delivery dimensions do not imply that a lower-resolution generated master gained new native detail.',
        'files': rows}, indent=2) + '\n')
    print(f'Exported {len(rows)} approved menu textures; every exported long edge is 2048 pixels.')

if __name__ == '__main__':
    main()
