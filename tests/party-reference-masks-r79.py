"""Approved party-frame fidelity: immutable atlas, original bounds and empty faces.

This inspects the production polygon masks and generated draw mesh. It does not
claim browser or in-game rendering coverage.
"""
from pathlib import Path
import hashlib
import json
import struct
import unittest

ROOT = Path(__file__).resolve().parents[1]
SHA256 = '3cd25649893f34a0071bc8856d10734b6a3290fcfc4269cfca3340d0faeeedf1'
SOURCE = ROOT/'authoring/reference-approved/20_inventory_tooltip.png'
COMPILED = json.loads((ROOT/'authoring/approved-reference-chrome-r79.json').read_text())
BOUNDS = [(173,178,71,86),(246,197,65,67),(311,197,65,67),(377,197,64,67),(442,197,65,67)]
RIM_POINTS = [
    [(208,181),(177,230),(239,230),(207,261)],
    [(276,201),(250,233),(304,233),(276,261)],
    [(342,201),(315,233),(370,233),(342,261)],
    [(407,201),(381,233),(435,233),(394,261)],
    [(473,201),(446,233),(502,233),(486,261)],
]


def inside(poly, x, y):
    result = False
    for (ax,ay),(bx,by) in zip(poly,poly[1:]+poly[:1]):
        if (ay > y) != (by > y) and x < (bx-ax)*(y-ay)/(by-ay)+ax:
            result = not result
    return result


def sampled(component, x, y):
    return any(inside(p,x,y) for p in component['keep']) and not any(inside(p,x,y) for p in component['holes'])


def mesh_samples(component, x, y):
    for left0,right0,left1,right1,top,bottom in component['quads']:
        if top <= y < bottom:
            t = (y-top)/(bottom-top)
            if left0+(left1-left0)*t <= x < right0+(right1-right0)*t:
                return True
    return False


def on_edge(component, x, y):
    # The generated mesh rounds source coordinates to five decimal places.
    # Points exactly on a shared polygon edge have no stable raster ownership.
    for polygon in component['keep']+component['holes']:
        for (ax,ay),(bx,by) in zip(polygon,polygon[1:]+polygon[:1]):
            length2 = (bx-ax)**2+(by-ay)**2
            t = max(0,min(1,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/length2))
            if (x-ax-t*(bx-ax))**2+(y-ay-t*(by-ay))**2 < 1e-8:
                return True
    return False


class ApprovedPartyFrames(unittest.TestCase):
    def test_atlas_is_the_unchanged_authoritative_reference(self):
        paths = [SOURCE,
                 ROOT/'PC-Preview/preview-assets/r79/approved-inventory-reference.png',
                 ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r79/approved-inventory-reference.png',
                 ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r79/approved-inventory-reference.png']
        for path in paths:
            with self.subTest(path=path.relative_to(ROOT)):
                blob = path.read_bytes()
                self.assertEqual(hashlib.sha256(blob).hexdigest(), SHA256)
                self.assertEqual(struct.unpack('>II',blob[16:24]), (1585,992))
        self.assertEqual(COMPILED['sha256'], SHA256)
        self.assertTrue(COMPILED['sourcePixelsUnmodified'])

    def test_original_frames_keep_the_tall_selected_and_four_short_sources(self):
        for i,bounds in enumerate(BOUNDS):
            with self.subTest(slot=i):
                source = json.loads((ROOT/f'authoring/approved-reference-chrome-r79/party{i}.json').read_text())
                compiled = COMPILED['components'][f'Party{i}']
                self.assertEqual(tuple(source['bounds']), bounds)
                self.assertEqual(source['sourcePose'], 'selected' if i == 0 else 'normal')
                self.assertEqual(source['sourceSize'], [1585,992])
                self.assertFalse(source['pixelModification'])
                for field in ('bounds','keep','holes'):
                    self.assertEqual(compiled[field], source[field], 'generated masks must match their authoring source')
                x,y,w,h = bounds
                for polygon in source['keep']+source['holes']:
                    self.assertTrue(all(x <= px <= x+w and y <= py <= y+h for px,py in polygon))

    def test_live_portrait_openings_are_clear_and_the_original_rim_survives(self):
        for i,(x,y,w,h) in enumerate(BOUNDS):
            with self.subTest(slot=i):
                component = COMPILED['components'][f'Party{i}']
                self.assertEqual(len(component['holes']), 1)
                # Faces and torsos sit behind the frame and must never be baked
                # into its draw mesh. Use interior samples clear of antialiasing.
                for py in range(y+32,y+h-9):
                    for px in range(x+14,x+w-14):
                        self.assertFalse(sampled(component,px+.5,py+.5))
                        self.assertFalse(mesh_samples(component,px+.5,py+.5))
                for px,py in RIM_POINTS[i]:
                    self.assertTrue(sampled(component,px+.5,py+.5), (i,px,py))
                    self.assertTrue(mesh_samples(component,px+.5,py+.5), (i,px,py))
                for py in range(y,y+h):
                    for px in range(x,x+w):
                        if on_edge(component,px+.5,py+.5):
                            continue
                        self.assertEqual(mesh_samples(component,px+.5,py+.5),
                                         sampled(component,px+.5,py+.5),
                                         f'Party{i}: generated mesh changed mask coverage at {px},{py}')


if __name__ == '__main__':
    unittest.main(verbosity=2)
