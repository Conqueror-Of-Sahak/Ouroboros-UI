"""Check backing coverage and border preservation numerically, not a screenshot."""
from pathlib import Path
import copy
import hashlib
import importlib.util
import json
import re
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
data = json.loads((ROOT / 'authoring/reference-tooltips-r63.json').read_text())
js = (ROOT / 'PC-Preview/concept-tooltip-r63.js').read_text()
embedded = json.loads(re.search(r'/\* tooltip-reference-r63:start \*/(.*?)/\* tooltip-reference-r63:end \*/', js, re.S)[1])
assert data == embedded, 'Browser card masks must match the authoring record'


def verify_r79():
    """R79 uses alpha frames, so historical screenshot masks are inactive."""
    spec = importlib.util.spec_from_file_location('tooltip_builder_r79', ROOT/'authoring/build_reference_tooltips_r63.py')
    builder = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(builder)
    verified = builder.validate_reference_sources(data)
    records = []
    for tier, record in data['frames'].items():
        approved = ROOT/record['approvedAsset']
        original = ROOT/record['originalAsset']
        assert hashlib.sha256(original.read_bytes()).hexdigest() == record['originalSha256']
        assert hashlib.sha256(approved.read_bytes()).hexdigest() == record['sha256']
        assert record['sha256'] != record['originalSha256']
        assert record['alphaOnly'] is True
        with Image.open(approved) as image:
            assert image.mode == 'RGBA' and image.size == tuple(record['sourceSize'])
            assert image.width*data['reference'][1] == image.height*data['reference'][0]
            alpha = np.asarray(image.getchannel('A'))
            assert alpha.min() == 0 and alpha.max() == 255
            ys, xs = np.nonzero(alpha > 32)
            physical = [int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)]
            logical = [physical[0]*1536/image.width,physical[1]*1152/image.height,
                       physical[2]*1536/image.width,physical[3]*1152/image.height]
        x,y,w,h = record['bounds']
        error = max(abs(a-b) for a,b in zip(logical,[x,y,x+w,y+h]))
        assert error <= 6, (tier,'logical frame boundary changed',error)
        for owner in record['shippingOwners']:
            assert (ROOT/owner).read_bytes() == approved.read_bytes()
        records.append({'tier':tier,'approvedSha256':record['sha256'],
                        'originalSha256':record['originalSha256'],
                        'sourceSize':record['sourceSize'],'logicalSize':data['reference'],
                        'shippingCopies':len(record['shippingOwners']),
                        'maximumBoundaryDifferenceLogicalPixels':round(error,4),
                        'approvedBytesUnmodified':True,'originalBytesPreserved':True})
    rejected = []
    for field in ['sha256','originalSha256']:
        broken = copy.deepcopy(data)
        broken['frames']['common'][field] = '0'*64
        try:
            builder.validate_reference_sources(broken)
        except ValueError:
            rejected.append(field)
        else:
            raise AssertionError('Builder failed to reject changed '+field)
    assert len(rejected) == 2
    report = {'revision':'R79','passed':True,'validation':verified,'tiers':records,
              'independentDigestGuards':rejected,'rendering':'direct PNG alpha',
              'browserRendered':False,'skyrimTested':False}
    out = ROOT/'docs/qa-r79/tooltip-artwork-check.json'
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report))


if int(str(data['revision']).removeprefix('R')) >= 79:
    verify_r79()
    raise SystemExit(0)


def polygons(values):
    mask = Image.new('1', (1536, 1152))
    draw = ImageDraw.Draw(mask)
    for value in values:
        draw.polygon([tuple(p) for p in value], fill=1)
    return np.asarray(mask)


def rectangle(value):
    x, y, w, h = value
    return [[x, y], [x+w, y], [x+w, y+h], [x, y+h]]


records = []
for tier, record in data['frames'].items():
    source = ROOT / 'authoring/reference-tooltips-r63' / (tier + '.png')
    original = source.read_bytes()
    assert hashlib.sha256(original).hexdigest() == record['sha256']
    for owner in ['PC-Preview/preview-assets',
                  'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink']:
        assert (ROOT / owner / record['asset']).read_bytes() == original
    with Image.open(source) as image:
        assert image.size == (1536, 1152)
    mask = polygons(record['borderHoles'])
    patches = polygons([rectangle(p['dest']) for p in record['patches']])
    assert not np.any(mask & ~patches), tier + ': every removed glyph/model pixel needs backing'
    footer = polygons(record['retiredFooterHoles'])
    interior = polygons([record['inner']])
    assert not np.any(footer & ~interior), tier + ': footer mask must not touch original metal'
    for key in ['rarity', 'weightCaption', 'valueCaption']:
        assert not np.any(footer & polygons([rectangle(record[key])])), (tier, key)
    for patch in record['patches']:
        sx, sy, sw, sh = patch['sample']
        assert sx >= 0 and sy >= 0 and sx+sw <= data['material']['size'][0] and sy+sh <= data['material']['size'][1]
        assert patch['dest'][2:] == [sw, sh], 'Backing texture must retain its original pixel scale'
    records.append({'tier': tier, 'sha256': record['sha256'], 'originalBytesRestored': True,
                    'unbackedMaskPixels': 0, 'footerBorderPixelsRemoved': 0})

report = {'passed': True, 'tiers': records, 'browserRendered': False, 'skyrimTested': False}
out = ROOT / 'docs/qa-r74/tooltip-mask-check.json'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report))
