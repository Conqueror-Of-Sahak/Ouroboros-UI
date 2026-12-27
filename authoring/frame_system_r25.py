"""Thin hooked-scroll frames: one sampling contract for native, SWF and preview.

Masters are generated at 1105 x 1424. Each carving is uniformly scaled;
long runs repeat and only the last run is clipped. We never enlarge a whole
portrait image to fit a menu or label it as native 4K artwork.
"""
from pathlib import Path
import json
import math
import shutil

ROOT = Path(__file__).resolve().parents[1]
NAME = 'ouroboros_hooked_frame_r25.png'
SIZE = (1105, 1424)
CORNER = 48
RAIL = 40
PARTS = {
    'TL': (42, 44, 48, 48), 'TR': (1016, 44, 48, 48),
    'BL': (42, 1332, 48, 48), 'BR': (1016, 1332, 48, 48),
    'T': (90, 44, 926, 40), 'B': (90, 1340, 926, 40),
    'L': (42, 92, 40, 1240), 'R': (1024, 92, 40, 1240),
}
EDITIONS = {
    'Crimson': 'runtime/10-Ouroboros-Inventory',
    'Silver': 'installer/options/material-crimson-silver',
    'Ultra_Silver': 'installer/options/material-ultra-silver',
}


def scale(w, h, cap, kind='panel'):
    return min(cap * .4 / RAIL, w / (CORNER * 2.5), h / (CORNER * 2.5))


def inset(w, h, cap):
    return RAIL * scale(w, h, cap) * .80


def patches(bounds, kind='panel', cap=29.45, footer=False):
    x0, x1, y0, y1 = bounds
    w, h = x1-x0, y1-y0
    if not all(math.isfinite(n) for n in (*bounds, cap)) or min(w, h, cap) <= 0:
        return
    s = scale(w, h, cap)
    d, t = CORNER*s, RAIL*s
    if not footer:
        for key, bottom in [('T', False), ('B', True)]:
            u, v, sw, sh = PARTS[key]
            at = d
            while at < w-d-.001:
                n = min(sw*s, w-d-at)
                y = y1-t if bottom else y0
                yield key, (x0+at, x0+at+n, y, y+t), (u, u+n/s, v, v+sh)
                at += n
        for key, right in [('L', False), ('R', True)]:
            u, v, sw, sh = PARTS[key]
            at = d
            while at < h-d-.001:
                n = min(sh*s, h-d-at)
                x = x1-t if right else x0
                yield key, (x, x+t, y0+at, y0+at+n), (u, u+sw, v, v+n/s)
                at += n
    # Original corners are drawn last; no solid infill or straight trim added.
    for right in (False, True):
        for bottom in ((True,) if footer else (False, True)):
            key = ('B' if bottom else 'T') + ('R' if right else 'L')
            u, v, sw, sh = PARTS[key]
            x, y = (x1-d if right else x0), (y1-d if bottom else y0)
            yield key, (x, x+d, y, y+d), (u, u+sw, v, v+sh)


def frame(art, bounds, kind='panel', cap=29.45, footer=False):
    return [art.picture(dst, NAME, src) for _, dst, src in patches(bounds, kind, cap, footer)]


def install():
    metrics = ROOT/'authoring/material-source/texture-metrics.json'
    data = json.loads(metrics.read_text())
    data[NAME] = list(SIZE)
    metrics.write_text(json.dumps(data, indent=2)+'\n')
    for edition, base in EDITIONS.items():
        folder = ROOT/base/'SKSE/Plugins/GridInventory_ink'
        shutil.copyfile(ROOT/f'authoring/frame-art-r25/{edition}-master.png', folder/NAME)
    spec = {'revision': 'R25', 'asset': NAME, 'size': SIZE, 'corner': CORNER,
            'rail': RAIL, 'cap_factor': .4, 'parts': PARTS,
            'master_resolution_is_native': True, 'native_4k': False}
    (ROOT/'authoring/frame-art-r25/frame-spec.json').write_text(json.dumps(spec, indent=2)+'\n')


if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
