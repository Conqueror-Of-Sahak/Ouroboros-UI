"""Restore original tier PNGs and compile non-destructive live-content masks.

The R67 bitmap cleanup changed lower-border pixels while removing the retired
enchantment score. Restore the untouched references and remove that label with
the same geometry/clean-material method used for names and live facts. Raster
files are copied unchanged, never repainted or regenerated.
"""
from pathlib import Path
import hashlib
import json
import shutil
from build_reference_tooltips_r63 import glyph_holes, patch_for, write_native

ROOT = Path(__file__).resolve().parents[1]
FOOTERS = {
    'common': [194, 841, 610, 83],
    'uncommon': [427, 851, 690, 94],
    'rare': [458, 904, 642, 80],
    'exquisite': [416, 886, 705, 87],
    'gold': [399, 900, 744, 84],
}


def main():
    metadata = ROOT / 'authoring/reference-tooltips-r63.json'
    data = json.loads(metadata.read_text())
    data.update(revision=74, sourcePixelsUnmodified=True)
    owners = [ROOT / 'PC-Preview/preview-assets/r67/tooltips',
              ROOT / 'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r67/tooltips']
    for tier, record in data['frames'].items():
        source = ROOT / 'authoring/reference-tooltips-r63' / (tier + '.png')
        digest = hashlib.sha256(source.read_bytes()).hexdigest()
        assert record['sha256'] == digest, 'Approved source changed: ' + tier
        for owner in owners:
            owner.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source, owner / source.name)
        record['asset'] = 'r67/tooltips/' + source.name
        previous = record.get('retiredFooterHoles', [])
        holes = glyph_holes(source, [FOOTERS[tier]], dilation=8)
        # A footer number can exactly match an older number-only mask. Keep
        # each polygon once, in the same order on the first and later runs.
        record['borderHoles'] = [hole for hole in record['borderHoles']
                                 if hole not in previous and hole not in holes]
        record['retiredFooterHoles'] = holes
        record['borderHoles'].extend(holes)
        record['patches'] = [p for p in record['patches'] if p.get('purpose') != 'retired-footer']
        record['patches'].append(dict(patch_for(FOOTERS[tier]), purpose='retired-footer'))
        record['maskGeometry'].update(polygons=len(record['borderHoles']),
            vertices=sum(len(p) for p in record['borderHoles']))
    write_native(data)
    metadata.write_text(json.dumps(data, indent=2) + '\n')
    js = ROOT / 'PC-Preview/concept-tooltip-r63.js'
    start, end = '/* tooltip-reference-r63:start */', '/* tooltip-reference-r63:end */'
    before, rest = js.read_text().split(start, 1)
    _, after = rest.split(end, 1)
    js.write_text(before + start + json.dumps(data, separators=(',', ':')) + end + after)
    print(json.dumps({'restored': list(data['frames']), 'rasterEdits': False,
                      'sourceCopies': len(owners), 'footerMasks': True}))


if __name__ == '__main__':
    main()
