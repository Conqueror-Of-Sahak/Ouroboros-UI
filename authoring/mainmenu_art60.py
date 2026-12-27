"""Imagegen-repositioned emblem; existing mist timelines and uniform cover."""
from mainmenu_art50 import mist, MIST_LAYERS
from pathlib import Path
import struct
from swf import tag,tags
from loading_lake import color_transform
ASSET = 'ouroboros_book_main_2k_v062r3.png'
STANDARD_WALLPAPER_BRIGHTNESS = .62

def wallpaper_color_transform():
    """Existing standard main-menu presentation; keep the bitmap unchanged."""
    return color_transform(1, STANDARD_WALLPAPER_BRIGHTNESS)

def background(art):
    source=Path(__file__).resolve().parent/'approved-art-source'/ASSET
    picture=art.picture_cover((0,1280,0,720),str(source))
    cid=art.id()
    # Match the quieter approved cover; a display colour transform preserves
    # pixels and avoids baked sharpening or a new brightened texture.
    from swf import matrix
    body=tag(26,b'\x0e'+struct.pack('<HH',1,picture)+matrix()+wallpaper_color_transform())
    def push(text):
        raw=b'\0'+text.encode()+b'\0';return b'\x96'+struct.pack('<H',len(raw))+raw
    mark=push('this')+b'\x1c'+push('__OuroborosBackdrop')+b'\x96\x02\0\x05\x01\x4f\0'
    art.defs.append(tag(39,struct.pack('<HH',cid,1)+body+tag(12,mark)+tag(1)+tag(0)))
    # Mark the containing wallpaper sprite too, so its ambient mist is stable.
    return [cid,*mist(art)], {
        'asset':ASSET,'frieze':False,'separate_title_and_logo':False,
        'emblem_position':'above left column','mist_layers':len(MIST_LAYERS)}
