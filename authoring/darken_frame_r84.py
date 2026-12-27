#!/usr/bin/env python3
"""R84: make the black parts of the user-supplied thin frame 30% blacker.

Input  : authoring/frame-thickness-review-r83/frame-thickness-candidate-2k.png
         (byte-identical to the frame the user supplied on 2026-11-15,
          SHA256 8e37b868...af1e).
Output : authoring/frame-darkened-r84/frame-darkened-2k.png, then installed as
         authoring/original-assets-r82/menu-frame.png and both runtime copies.

This is a tonal edit only. Alpha, geometry, size and optical bounds are
untouched, so rail thickness and banner mounting measurements do not change.
Pixels at or below luminance 40 (blackened recesses, charcoal bottom, drips)
have their RGB multiplied by 0.70. The effect fades smoothly to nothing at
luminance 90, so silver highlights and mid-tone metal keep their values.
No blur, sharpening, crop, resample or recolour is applied.
"""
from pathlib import Path
import hashlib
import json
import re
import shutil

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'authoring/frame-thickness-review-r83/frame-thickness-candidate-2k.png'
OUT_DIR = ROOT / 'authoring/frame-darkened-r84'
OUT = OUT_DIR / 'frame-darkened-2k.png'
INSTALL = [
    ROOT / 'authoring/original-assets-r82/menu-frame.png',
    ROOT / 'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r82/menu-frame.png',
    ROOT / 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r82/menu-frame.png',
]
# Metadata files that record the displayed frame's hash.
HASH_OWNERS = [
    ROOT / 'PC-Preview/original-assets-r81.js',
    ROOT / 'authoring/original-assets-r82.json',
    ROOT / 'authoring/original-assets-r81.json',
]
FULL, NONE, AMOUNT = 40.0, 90.0, 0.30


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    source_hash = digest(SOURCE)
    rgba = np.asarray(Image.open(SOURCE).convert('RGBA')).astype(np.float64)
    rgb, alpha = rgba[..., :3], rgba[..., 3]
    lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    t = np.clip((NONE - lum) / (NONE - FULL), 0.0, 1.0)
    weight = t * t * (3.0 - 2.0 * t)            # smoothstep: 1 in blacks, 0 in silver
    out = rgba.copy()
    out[..., :3] = rgb * (1.0 - AMOUNT * weight[..., None])
    result = np.clip(np.rint(out), 0, 255).astype(np.uint8)
    assert (result[..., 3] == alpha.astype(np.uint8)).all()
    OUT_DIR.mkdir(exist_ok=True)
    Image.fromarray(result, 'RGBA').save(OUT, optimize=True)
    new_hash = digest(OUT)
    for target in INSTALL:
        shutil.copyfile(OUT, target)
        assert digest(target) == new_hash
    for owner in HASH_OWNERS:
        text = owner.read_text(encoding='utf-8')
        # Only the displayed-frame "sha256" field changes; "exportSha256" keeps
        # describing the undarkened R83 export it refers to. Idempotent.
        text = re.sub(r'("sha256"\s*:\s*")' + source_hash, r'\g<1>' + new_hash, text)
        owner.write_text(text, encoding='utf-8')
    opaque = alpha >= 128
    black = opaque & (lum <= FULL)
    record = {
        'revision': 84,
        'status': 'user-requested tonal edit of the user-supplied thin frame; awaiting visual review',
        'instruction': 'Use the frame I am giving you but make the black parts 30% blacker.',
        'source': SOURCE.relative_to(ROOT).as_posix(), 'sourceSha256': source_hash,
        'output': OUT.relative_to(ROOT).as_posix(), 'sha256': new_hash,
        'size': list(Image.open(OUT).size),
        'method': 'RGB x0.70 where luminance<=40, smoothstep fade to x1.00 at luminance>=90; alpha unchanged',
        'alphaChanged': False,
        'opaquePixels': int(opaque.sum()), 'fullyDarkenedPixels': int(black.sum()),
        'meanLuminanceOfBlackPartsBefore': round(float(lum[black].mean()), 2),
        'meanLuminanceOfBlackPartsAfter': round(float(lum[black].mean() * (1 - AMOUNT)), 2),
        'installed': [p.relative_to(ROOT).as_posix() for p in INSTALL],
        'hashOwnersUpdated': [p.relative_to(ROOT).as_posix() for p in HASH_OWNERS],
        'notUpdated': 'texture-exports-r82.json, generation-provenance-r82.json, R83 review-contract and docs/qa-r82-render still describe the undarkened R83 export; SWF image libraries are not rebuilt',
    }
    (OUT_DIR / 'edit.json').write_text(json.dumps(record, indent=2) + '\n')
    print(json.dumps({k: record[k] for k in ('sha256', 'fullyDarkenedPixels', 'opaquePixels', 'meanLuminanceOfBlackPartsBefore', 'meanLuminanceOfBlackPartsAfter')}))


if __name__ == '__main__':
    main()
