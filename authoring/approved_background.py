"""The user-edited Fix47 book cover is the authoritative shared surface."""
from pathlib import Path
import hashlib, json
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT/'authoring/approved-art-source/ouroboros_background_approved_v047.png'
SHA256 = '5e5aa46fcc7f7a451d892f780d0144b31ee7125bf3346b0a20b0856617ebed1a'
ALIASES = ('ouroboros_housing_surface_v035.png', 'ouroboros_menu_carved_v030.png',
           'ouroboros_carved_brown.png', 'ouroboros_equipment_rune_brown.png',
           'ouroboros_folio_leather_v033.png', 'ouroboros_panel_grit.png',
           'ouroboros_nordic_brown_translucent.png', 'ouroboros_constellation_iron_v033.png',
           'ouroboros_tab_face_v023.png')
FOLDERS = ('runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink',
           'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/assets',
           'installer/options/material-crimson-silver/SKSE/Plugins/GridInventory_ink',
           'installer/options/material-crimson-silver/PrismaUI/views/OuroborosDialogue/assets')

def install():
    raw=SOURCE.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=SHA256:
        raise ValueError('Shared background differs from the user-approved Fix47 image.')
    size=list(Image.open(SOURCE).size)
    for folder in FOLDERS:
        for name in ALIASES:
            target=ROOT/folder/name
            if target.is_file(): target.write_bytes(raw)
    path=ROOT/'authoring/material-source/texture-metrics.json'
    metrics=json.loads(path.read_text())
    metrics.update({name:size for name in ALIASES})
    path.write_text(json.dumps(metrics,indent=2)+'\n')
    return raw

def cover(image, size):
    """Crop proportionally. Never tile the book border or distort the grain."""
    return ImageOps.fit(image, size, Image.Resampling.LANCZOS, centering=(.5,.5))

def surface_action(x,y,w,h,iw,ih,book_border=True):
    """Register a masked cover once the root controller is ready."""
    import struct
    def push(value):
        if isinstance(value,str):raw=b'\0'+value.encode()+b'\0'
        else:raw=b'\x01'+struct.pack('<f',value)
        return b'\x96'+struct.pack('<H',len(raw))+raw
    name='_root.__OuroborosFitSurface'
    get=push(name)+b'\x1c'
    call=b''.join(push(v) for v in [1 if book_border else 0,ih,iw,h,w,y,x])+push('this')+b'\x1c'+push(8)+push(name)+b'\x3d\x17'
    remove=push('this')+b'\x1c'+push('onEnterFrame')+b'\x3a\x17'
    body=get+b'\x96\x01\x00\x03'+b'\x49'+b'\x9d\x02\x00'+struct.pack('<h',len(call+remove))+call+remove+b'\0'
    header=b'onEnterFrame\0'+b'\0\0'+struct.pack('<H',len(body))
    # DefineFunction length excludes its nested bytecode (SWF action format).
    return b'\x9b'+struct.pack('<H',len(header))+header+body+b'\0'
