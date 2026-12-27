"""Regression geometry for the actual Magic/Perk/navigation compositors.

No reconstructed UI image is produced: these assertions exercise the masks
and source-material coordinates consumed by the browser and native renderer.
"""
from pathlib import Path
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'authoring'))
from reference_menu_edges_r64 import MAGIC_CONTOURS71, MAGIC_PREVIEW73

def inside(poly, point):
    x, y = point
    result = False
    for (ax, ay), (bx, by) in zip(poly, poly[1:] + poly[:1]):
        if (ay > y) != (by > y) and x < (bx-ax)*(y-ay)/(by-ay)+ax:
            result = not result
    return result

world = json.loads((ROOT/'authoring/concept-world-r62.json').read_text())['components']
js = (ROOT/'PC-Preview/concept-world-r62.js').read_text()
native = (ROOT/'native/GridInventory/src/ui/OuroborosConceptWorld62.h').read_text()
assert world['MagicPreviewAperture']['keep'] == [MAGIC_PREVIEW73]
assert json.loads(re.search(r'const magicPreview73=(.*?);', js).group(1)) == MAGIC_PREVIEW73
assert json.loads(re.search(r'const magicContours71=(.*?);', js).group(1)) == MAGIC_CONTOURS71

# Bright inner bevel points visible in the original supplied Magic artwork.
# The old model aperture covered these; the old outer crop also lost its tips.
for point in [(1043,190),(1052,180),(1078,160),(1490,150),(1524,170),(1540,190)]:
    assert inside(MAGIC_CONTOURS71['info'], point), ('cropped arch', point)
    assert not inside(MAGIC_PREVIEW73, point), ('model covers arch', point)
for point in [(1290,220),(1015,280),(1570,280),(1290,450)]:
    assert inside(MAGIC_PREVIEW73, point), ('lost model space', point)

# Every source-row pixel and the baked selection's lower glow are retired.
for point in [(440,230),(700,630),(970,675),(696,680),(970,710)]:
    assert any(inside(p, point) for p in world['MagicList']['holes']), ('source row leak', point)
assert "[12,105,553,511],'black-leather-r62',[0,0,1672,941]" in js
assert 'const sy=519,src=[434,sy,544,77]' in js
assert 'ReferenceWell(dl,l,{426,211,553,511},"black-leather-r62",{0,0,1672,941})' in native

profiles = json.loads((ROOT/'authoring/reference-navigation-r63.json').read_text())['profiles']
for scene in ['03_Magic','06_Journal','07_General_Stats','08_System_Load','09_Mod_Configuration']:
    p = profiles[scene]
    rim = p['rim']
    assert not rim['pieces'], ('retired shoulders returned', scene)
    assert rim['groundSource'] == 'black-leather-r62'
    for x in [400,835,1270]:
        for y in range(81, int(rim['sourceBody'][1])+1):
            assert any(inside(poly,(x,y)) for poly in rim['ground']), ('world gap below rail', scene,x,y)
for scene in ['02_Inventory','04_Perk_Tree','05_World_Map']:
    assert not profiles[scene]['rim']['ground'], ('opaque bridge over world owner', scene)
assert world['PerkFooter']['nordicFrame71'] == 'perkFooter'
print('R73 world edges: arch, live aperture, full spell cavity, clean grain, shared header bridge and Perk footer ownership passed.')
