"""Check shipped container materials. Pass --previous with the previous source for pixel and movie comparisons."""
import argparse
from pathlib import Path
import sys

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'authoring'))
from knotwork_frames import bitmap
from swf import Movie

INK = Path('SKSE/Plugins/GridInventory_ink')
BASE = Path('runtime/10-Ouroboros-Inventory')
MENU = Path('runtime/15-Ouroboros-Menu-Theme')
SILVER = Path('installer/options/material-ultra-silver')
CRIMSON = Path('installer/options/material-crimson')
WELL = Path('Interface/Ouroboros/journal_well_r43.swf')
WIRE = INK / 'ouroboros_wire_atlas_r44.png'


def rgba(path):
    with Image.open(path) as image:
        return np.array(image.convert('RGBA'))


def tint_check(im, crimson):
    # Ignore AA fringes and deep patina when sampling the exposed metal.
    rgb = im[:, :, :3].astype(int)
    face = (im[:, :, 3] > 200) & (rgb[:, :, 0] > 75) & (rgb[:, :, 0] < 215)
    assert face.sum() > 100
    if crimson:
        assert np.median(rgb[face, 0] - rgb[face, 1]) > 60
    else:
        assert np.percentile(np.ptp(rgb[face], axis=1), 95) < 14


def check_socket_edges(image, crimson):
    # A 27-texel socket slice occupies 9 layout pixels. At a fractional
    # screen scale, thin bright ridges can fall between the pixel centers.
    alpha = image[:, :, 3] / 255.0
    luma = (image[:, :, :3] @ [0.2126, 0.7152, 0.0722]) * alpha
    # Bright faces keep their wear and specular relief without becoming a white
    # or pink outline around the equipment. Sample only substantial coverage.
    face = luma[alpha > .5]
    median, highlight = np.percentile(face, [50, 95])
    assert (40 <= median <= 62 and 95 <= highlight <= 135) if crimson else (
            95 <= median <= 135 and 155 <= highlight <= 198)
    for side in (luma, luma[::-1], luma.T, luma.T[::-1]):
        for scale in (.38, .5, .58, .66, .9, 1, 1.5, 2):
            for phase in np.arange(20) / 20:
                pixels = np.arange(np.ceil(4 * scale)) + phase
                texels = (pixels * 3 / scale).astype(int)
                contrast = side[texels, 4:-4].max(axis=0).min()
                assert contrast >= (32 if crimson else 74), (scale, phase, contrast)


def inventory(previous):
    panel = ROOT / BASE / INK / 'r60/panel.png'
    for name in ('panel', 'socket', 'housing'):
        rel = INK / 'r60' / (name + '.png')
        silver, red = (rgba(ROOT / root / rel) for root in (BASE, CRIMSON))
        assert np.array_equal(silver[:, :, 3], red[:, :, 3])
        if name != 'housing':
            tint_check(silver, False)
            tint_check(red, True)
        if name == 'socket':
            check_socket_edges(silver, False)
            check_socket_edges(red, True)
        if not previous:
            continue
        allowed = silver[:, :, 3] > 0
        if name == 'housing':
            # Defend leather, the arch, the outer knot frames and character region,
            # including the leather that sits inside the panel placement bounds.
            allowed[:] = False
            matte = Image.open(panel).getchannel('A')
            for x, width in ((84, 980), (2186, 760)):
                allowed[136:1556, x:x+width] = np.asarray(matte.resize((width, 1420), Image.Resampling.BICUBIC)) != 0
        for root, current in ((BASE, silver), (CRIMSON, red)):
            prior = rgba(previous / root / rel)
            changed = np.any(prior != current, axis=2)
            assert np.array_equal(prior[:, :, 3], current[:, :, 3])
            assert not np.any(changed & ~allowed), (root, name)
            assert np.count_nonzero(changed) > 1000
    af = rgba(ROOT / BASE / WIRE)
    bf = rgba(ROOT / CRIMSON / WIRE)
    assert af.shape == bf.shape == (1440, 1440, 4)
    scale = af.shape[0] / 2048
    mask = np.zeros(af.shape[:2], dtype=bool)
    for x, y, w, h in ((1460, 8, 370, 370), (8, 1460, 850, 32), (1460, 406, 51, 1416)):
        # Coordinates were registered on the original 2048 atlas. The 2K build
        # samples it at 1440 square, including a three-pixel filter footprint.
        left, top, right, bottom = (round(n*scale) for n in (x, y, x+w, y+h))
        mask[top-3:bottom+3, left-3:right+3] = True
        for image, crimson in ((af, False), (bf, True)):
            tint_check(image[top:bottom, left:right], crimson)
    assert np.array_equal(af[~mask], bf[~mask])
    assert np.array_equal(af[:, :, 3], bf[:, :, 3])
    if previous:
        prior = rgba(previous / BASE / WIRE)
        assert np.array_equal(af[~mask], prior[~mask])
        assert np.array_equal(af[:, :, 3], prior[:, :, 3])


def journal(previous):
    for target in (MENU, SILVER, CRIMSON):
        new = Movie.read(ROOT / target / WELL)
        images = [i for i, (code, data) in enumerate(new.tags) if code == 36]
        assert len(images) == 1
        i = images[0]
        assert int.from_bytes(new.tags[i][1][:2], 'little') == 30001
        image = np.asarray(bitmap(new.tags[i][1]))
        assert image.shape == (1254, 1254, 4)
        tint_check(image, target == CRIMSON)
        if previous:
            prior = previous / target / WELL
            if target == CRIMSON and not prior.exists():
                prior = previous / MENU / WELL
            old = Movie.read(prior)
            assert new.version == old.version and new.header == old.header
            assert new.tags[:i] == old.tags[:i] and new.tags[i+1:] == old.tags[i+1:]
            assert new.tags[i][1][:7] == old.tags[i][1][:7]
            old_image = np.asarray(bitmap(old.tags[i][1]))
            assert np.array_equal(image[:, :, 3], old_image[:, :, 3])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--previous', type=Path)
    previous = parser.parse_args().previous
    inventory(previous)
    journal(previous)
    print('PASS: Silver/Crimson container finish and frame coverage')
