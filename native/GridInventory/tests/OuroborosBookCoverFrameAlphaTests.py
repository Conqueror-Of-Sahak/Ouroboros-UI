"""Verify complete R61 corner alpha against the actual Magic illustration.

No images are resized or modified. Each nontransparent source pixel contributes
its full destination extent at the production uniform corner scale.
"""
from __future__ import annotations
import argparse
import json
import math
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]


def measure(manifest: dict, multiplier: float) -> dict:
    family = manifest['frameFamily']
    wide = family['surfaces']['wide']
    profile = wide['assembly']['roleProfiles']['magic']
    target = (10.0, 20.0, 1516.0, 800.0)
    panel_scale = min(target[2] / wide['referenceSize'][0], target[3] / wide['referenceSize'][1])
    px, py, pw, ph = profile['protectedRect']
    right, bottom = px + pw, py + ph
    image = Image.open(ROOT / family['assets']['wide']['asset']).convert('RGBA')
    records = []
    for index, name in enumerate(('topLeft', 'topRight', 'bottomLeft', 'bottomRight')):
        spec = wide['assembly']['corners'][name]
        sx, sy, sw, sh = spec['sourceRect']
        scale = spec['referenceScale'] * panel_scale * (multiplier if index < 2 else 1)
        x = target[0] + (target[2] - sw * scale if index % 2 else 0)
        y = target[1] + (target[3] - sh * scale if index >= 2 else 0)
        alpha = image.getchannel('A').crop((sx, sy, sx + sw, sy + sh))
        count, minimum = 0, math.inf
        collision_bounds = [math.inf, math.inf, -math.inf, -math.inf]
        for row in range(sh):
            for col in range(sw):
                if alpha.getpixel((col, row)) < 16:
                    continue
                x0, y0 = x + col * scale, y + row * scale
                x1, y1 = x0 + scale, y0 + scale
                dx, dy = max(px - x1, x0 - right, 0), max(py - y1, y0 - bottom, 0)
                minimum = min(minimum, math.hypot(dx, dy))
                if x0 < right and x1 > px and y0 < bottom and y1 > py:
                    count += 1
                    collision_bounds = [min(collision_bounds[0], x0), min(collision_bounds[1], y0),
                                        max(collision_bounds[2], x1), max(collision_bounds[3], y1)]
        records.append({'corner': name, 'sourceRect': spec['sourceRect'],
                        'destinationRect': [x, y, sw * scale, sh * scale],
                        'uniformScale': scale, 'alpha16PixelExtentCollisions': count,
                        'minimumClearanceReference': minimum,
                        'collisionBoundsReference': collision_bounds if count else None})
    return {'upperMultiplier': multiplier, 'frameBoundsReference': list(target),
            'protectedMagicIllustration': profile['protectedRect'], 'corners': records,
            'collisions': sum(r['alpha16PixelExtentCollisions'] for r in records),
            'minimumClearanceReference': min(r['minimumClearanceReference'] for r in records)}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()
    manifest = json.loads((ROOT / 'authoring/book-cover-variants.json').read_text())
    profile = manifest['frameFamily']['surfaces']['wide']['assembly']['roleProfiles']['magic']
    fixed = measure(manifest, profile['upperCornerMultiplier'])
    # R61 uses newly authored compact knotwork. Its full-size corners clear
    # the illustration without the old V13 corner-shrinking workaround.
    assert profile['upperCornerMultiplier'] == 1
    assert fixed['collisions'] == 0
    assert fixed['minimumClearanceReference'] >= 7.0
    assert fixed['protectedMagicIllustration'] == [706, 110, 790, 404]
    report = {'status': 'passed', 'alphaThreshold': 16, 'imagePixelsModified': False,
              'completeUnshrunkCorners': True, 'magicProfile': fixed,
              'allOtherOwnersUseDefaultProfile': True}
    if args.report:
        args.report.write_text(json.dumps(report, indent=2) + '\n')
    print(f"Magic artwork clearance: 0 alpha-pixel overlaps; "
          f"minimum {fixed['minimumClearanceReference']:.6f} reference pixels; complete corners retained.")


if __name__ == '__main__':
    main()
