"""Check source-coordinate shell retirement shared by Scaleform and preview.

This verifies mask coverage and preserved content/side rails. It is not a
Skyrim rendering test and does not modify source art or compiled assets.
"""
from pathlib import Path
import hashlib
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'authoring'))
from build_concept_inventory_r62 import intervals


def inside(polygons, point):
    x, y = point
    return any(a <= x < b for a, b in intervals(polygons, [], y))


manifest = json.loads((ROOT / 'authoring/reference-navigation-r63.json').read_text())
profiles = manifest['profiles']
js = (ROOT / 'PC-Preview/concept-art-r62.js').read_text()
preview = json.loads(re.search(r'const referenceNavigationProfiles63=(.*?);const referencePerimeters64=', js).group(1))
assert preview == profiles, 'Browser and generated geometry disagree'
source = (ROOT / 'authoring/theme/OuroborosReferenceEdges64.as').read_text()
native = source.split('static function retired(scene:String):Array {', 1)[1].split('static function preserved', 1)[0]
native_masks = {scene: json.loads(value) for scene, value in re.findall(r'if\(scene=="([^"]+)"\)return (.*?);', native)}
for scene, profile in profiles.items():
    if scene != '02_Inventory':
        assert native_masks[scene] == profile['rim']['retired'], scene

# Actual fragments visible in the supplied screenshots, in atlas coordinates.
fragments = {
    '06_Journal': [(119,132), (1550,132)],
    '07_General_Stats': [(164,137), (1507,143), (1521,182)],
    '08_System_Load': [(181,140), (1491,145)],
    '09_Mod_Configuration': [(191,145), (1480,145)],
}
preserved = {
    '06_Journal': [(96,175), (1575,175), (256,150), (140,184), (800,120)],
    '07_General_Stats': [(136,200), (1536,200), (456,153), (1010,165)],
    '08_System_Load': [(152,200), (1525,200), (300,150), (600,151)],
    '09_Mod_Configuration': [(162,200), (1511,200), (800,130), (463,169)],
}
for scene, points in fragments.items():
    rim = profiles[scene]['rim']
    for point in points:
        assert inside(rim['retired'], point), (scene, 'old fragment exposed', point)
        assert not inside(rim['protected'], point), (scene, 'old fragment re-enabled', point)
        assert inside(rim['ground'], point), (scene, 'retired corner has a transparent hole', point)
    for point in preserved[scene]:
        visible = not inside(rim['retired'], point) or inside(rim['protected'], point)
        assert visible, (scene, 'inner art or continuation rail removed', point)
        assert not inside(rim['ground'], point) or inside(rim['groundHoles'], point), (scene, 'ground covers preserved art', point)

# Original scene pixels and the shared replacement rim remain untouched.
baseline = json.loads((ROOT / 'SOURCE-MANIFEST.json').read_text())
originals = [entry for entry in baseline['files'] if entry['path'].startswith('authoring/reference-concepts-v2/') and entry['path'].endswith('.png')]
for entry in originals:
    assert hashlib.sha256((ROOT / entry['path']).read_bytes()).hexdigest() == entry['sha256'], entry['path']
for scene, profile in profiles.items():
    assert profile['sourceScene'] == '02_Inventory'
    if scene=='04_Perk_Tree':
        assert profile['rim']['pieces']==[]
        continue
    assert profile['rim']['pieces'][0]['sourceRect'] == [44,77,165,74]
    assert profile['rim']['pieces'][1]['sourceRect'] == [1463,77,165,74]
assert "get('backdrop')==='grey'" in (ROOT / 'PC-Preview/edge-review-r64.js').read_text()
print('PASS: all four obsolete corner pairs retired, side rails/inner frames preserved, native/browser masks match, original art unchanged, world backdrop default')
