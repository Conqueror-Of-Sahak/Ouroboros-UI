"""Validate the shared R54 panel against the published R53 Journal artwork."""
import argparse
import hashlib
from pathlib import Path
import struct
import sys
import zlib

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'authoring'))
from swf import Movie, read_rect, read_matrix

COVER = Path('PC-Preview/art-r54/pause-cover.png')
SOURCE = Path('PC-Preview/art-r53/journal.jpg')
PANEL = Path('Interface/Ouroboros/journal_panel.swf')
THEMES = ('runtime/15-Ouroboros-Menu-Theme', 'installer/options/material-crimson-silver',
          'installer/options/material-ultra-silver')

def rgb(path):
    with Image.open(path) as im:
        return np.array(im.convert('RGB'))

def assert_panel(folder, expected):
    movie = Movie.read(ROOT / folder / PANEL)
    assert [kind for kind, _ in movie.tags] == [36, 32, 26, 1, 0]
    bitmap, shape, paint, _, _ = [data for _, data in movie.tags]
    bitmap_id, fmt, width, height = struct.unpack_from('<HBHH', bitmap)
    assert fmt == 5 and (width, height) == (expected.shape[1], expected.shape[0])
    argb = np.frombuffer(zlib.decompress(bitmap[7:]), dtype=np.uint8).reshape(height, width, 4)
    assert np.all(argb[:, :, 0] == 255) and np.array_equal(argb[:, :, 1:], expected)
    bounds, n = read_rect(shape[2:])
    assert bounds == [0, 24640, 0, 13280]
    fill = shape[2+n:]
    assert fill[:4] == b'\x01\x41'+struct.pack('<H',bitmap_id)
    transform, _ = read_matrix(fill[4:])
    np.testing.assert_allclose(transform, [24640/width, 0, 0, 13280/height, 0, 0], atol=1/65536)
    assert paint[0] == 6 and paint[3:5] == shape[:2] and read_matrix(paint[5:])[0] == [1, 0, 0, 1, 0, 0]
    return movie

def verify(original_root=None):
    original = rgb((original_root or ROOT) / SOURCE)
    expected = ((original.astype(np.uint16)+2)//5).astype(np.uint8)
    assert np.array_equal(expected, rgb(ROOT / COVER))
    releases = set()
    for f in THEMES:
        result = assert_panel(f,expected)
        releases.add(hashlib.sha256((ROOT/f/PANEL).read_bytes()).hexdigest())
        if original_root:
            assert result.header == Movie.read(original_root/f/PANEL).header
    assert len(releases)==1
    print(f'All {expected.shape[0]*expected.shape[1]:,} RGB pixels match the R53 Journal at 20% brightness. Three identical passive game panels verified.')

def browser_images(path):
    for skin in ('Ultra_Silver','Silver','Crimson'):
        original = rgb(path/(skin+'-before-JOURNAL-cover.png')).astype(np.uint16)
        after = rgb(path/(skin+'-after-JOURNAL-cover.png')).astype(np.int16)
        # Fractional screenshot bounds include up to two pixels of the
        # surrounding window. Check the printed paper separately from that lip.
        delta = np.abs(((original+2)//5).astype(np.int16)-after)[2:-2,2:-2]
        assert delta.max()<=2 and delta.mean()<.8,(skin,delta.max(),delta.mean())
        for tab in ('JOURNAL','GENERAL_STATS','SYSTEM','JOURNAL_return'):
            assert np.array_equal(after,rgb(path/(skin+'-after-'+tab+'-cover.png'))),(skin,tab)
        for tab in ('JOURNAL','GENERAL_STATS','SYSTEM'):
            a=rgb(path/(skin+'-before-'+tab+'-foreground.png'))
            b=rgb(path/(skin+'-after-'+tab+'-foreground.png'))
            if tab=='SYSTEM':
                # R55 changed the right-hand Save controls. Compare the stationary
                # navigation side and use inventory_journal_r55 for the Save list.
                a,b=a[:,:a.shape[1]//4],b[:,:b.shape[1]//4]
            assert np.array_equal(a,b),(skin,tab,np.count_nonzero(np.any(a!=b,axis=2)))
        print(f'{skin}: four matching live cover captures, Journal, Stats and the System navigation retain their R53 foreground; mean brightness error {delta.mean():.3f}/255.')

if __name__ == '__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--r53',type=Path);parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args();verify(args.r53)
    if args.screenshots:browser_images(args.screenshots)
