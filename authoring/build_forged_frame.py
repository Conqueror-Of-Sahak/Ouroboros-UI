"""Publish the wide R60 rim and the independent Scaleform journal registration."""
import shutil
import struct
from pathlib import Path

import numpy as np
from PIL import Image

from build_menu_art_r46 import packed_image
from swf import Movie, bitmap_shape, place, rect, tag, tags
from wide_frame_art import render

ROOT = Path(__file__).resolve().parents[1]
INK = Path('SKSE/Plugins/GridInventory_ink/r60')
BASE = ROOT / 'runtime/10-Ouroboros-Inventory'
CRIMSON = ROOT / 'installer/options/material-crimson'
JOURNAL = Path('Interface/Ouroboros/journal_frame_r43.swf')
PANEL_WIDTH, HEIGHT = 3032, 1600
WIDTH_FACTOR = 1.15
GRAIN = BASE / INK / 'board-leather.png'


def backed_rim(finish, width):
    rim = render(finish, width)
    if rim.mode != 'RGBA' or rim.size != (width, HEIGHT):
        raise ValueError(f'Unexpected {finish} rim at {rim.size}, {rim.mode}')
    # Continue the empty book margins using actual texels from the shared leather.
    # The original content panel and the opening onto the live player remain clear.
    gutter = round((width - width / WIDTH_FACTOR) / 2)
    fade = 24
    inset = 4
    extent = gutter + fade
    with Image.open(GRAIN) as source:
        # The board is the menu's unadorned leather. Its established .42 exposure
        # goes back to the housing's .63 here. Reflect its short ends without scaling.
        pixels = np.asarray(source.convert('L')).astype(float)
        leather = Image.fromarray(np.pad(np.clip(np.rint(pixels * 1.5),0,255).astype('uint8'),
            ((HEIGHT,HEIGHT),(0,0)), mode='reflect'))
        y = (leather.height-HEIGHT)//2
        backing = Image.new('RGBA', rim.size)
        for right in (False, True):
            start = width - extent if right else inset
            end = width - inset if right else extent
            # The 24-texel feather lies in blank leather ahead of either content panel.
            # Keep the neutral luminance and original grain of each source texel.
            x = source.width-extent if right else 0
            grain = leather.crop((x,y+inset,x+end-start,y+HEIGHT-inset))
            alpha = bytes(
                round(255 * min(1, max(0, (extent - (width-1-xx if right else xx)) / fade)))
                for xx in range(start,end)
            )
            mask = Image.frombytes('L', grain.size, alpha * grain.height)
            backing.paste(Image.merge('RGBA',(grain,grain,grain,mask)), (start,inset))
    backing.alpha_composite(rim)
    return backing


def journal_movie(rim):
    # The unchanged loader maps 1232×664 authored units to the 1232×652 book.
    # A negative shape origin widens the nested artwork about that book's center.
    original_width = 1232 * 20
    height = 664 * 20
    width = round(original_width * WIDTH_FACTOR)
    left = (original_width-width) // 2
    bounds = (left,left+width,0,height)
    bitmap = struct.pack('<HBHH',1,5,*rim.size) + packed_image(rim)
    parts = (tag(36,bitmap)
             + bitmap_shape(2,bounds,1,width/rim.width,height/rim.height,tx=left)
             + place(2) + tag(1) + tag(0))
    return Movie(8,rect(bounds)+struct.pack('<HH',30*256,1),list(tags(parts)))


def inventory_rim(finish):
    # Keep the 1440p rail thickness. A 66px knot leaves room at the bottom panels.
    # Render the unbacked rim; its housing now reaches both edges itself.
    rim = render(finish, round(PANEL_WIDTH * WIDTH_FACTOR), round(HEIGHT * WIDTH_FACTOR), knot_size=102)
    return rim.resize((2266, 1196), Image.Resampling.LANCZOS)


def build():
    for finish, root in (('silver', BASE), ('crimson', CRIMSON)):
        inventory_rim(finish).save(root / INK / 'window-inventory-2k.png', compress_level=9)
        png = root / INK / 'window-wide.png'
        frame = backed_rim(finish, round(PANEL_WIDTH * WIDTH_FACTOR))
        frame.resize((2266,1040), Image.Resampling.LANCZOS).save(png.with_suffix('.tmp'),format='PNG',compress_level=9)
        png.with_suffix('.tmp').replace(png)
        # Match the final Scaleform display aspect. No second resize of an existing rim.
        journal = backed_rim(finish, round(1232*WIDTH_FACTOR*HEIGHT/652))
        path = (ROOT/'runtime/15-Ouroboros-Menu-Theme' if finish=='silver' else root) / JOURNAL
        journal = journal.resize((2266,round(journal.height*2266/journal.width)), Image.Resampling.LANCZOS)
        journal_movie(journal).write(path.with_suffix('.tmp'))
        path.with_suffix('.tmp').replace(path)
        if finish == 'silver':
            shutil.copyfile(path, ROOT/'installer/options/material-ultra-silver'/JOURNAL)


if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
