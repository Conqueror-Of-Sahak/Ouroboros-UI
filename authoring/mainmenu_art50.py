"""Fix 50: subdued frame-coloured frieze and two independent mist timelines.

Approved PNGs and original Dragon_script contours remain untouched. Colour
multipliers are authored into movie fills; the mist shares one embedded bitmap.
No filters, particle simulation, new input code or per-frame script callbacks.
"""
import math
import struct
from swf import Writer, matrix, nbits, place, tag
from mainmenu_art49 import TOP, BOTTOM, FRIEZE_SCALE, INSCRIPTION, inscription

FRIEZE_TINTS = {
    'silver': (160, 150, 154, 255),
    'crimson': (170, 158, 159, 255),
}
MIST_ASSET = 'ouroboros_main_mist_v049.png'
MIST_LAYERS = (
    dict(name='near', width=1504, top=290, seconds=22, travel=86,
         lift=8, phase=0, direction=1, opacity=.13, pulse=.018, mirror=False),
    dict(name='far', width=1552, top=325, seconds=31, travel=118,
         lift=12, phase=.35, direction=-1, opacity=.075, pulse=.012, mirror=True),
)


def frieze(art):
    from build_movies import ART
    material = 'silver' if 'material-crimson-silver' in ART.as_posix() else 'crimson'
    name = f'ouroboros_main_frieze_{material}_v049.png'
    tint = FRIEZE_TINTS[material]
    _, width, height = art.bitmap(name, tint=tint)
    sy0 = 245
    sy1 = sy0 + (BOTTOM-TOP)/FRIEZE_SCALE
    sw = 640/FRIEZE_SCALE
    ids = [art.picture((0,640,TOP,BOTTOM),name,(width-sw,width,sy0,sy1),tint=tint),
           art.picture((640,1280,TOP,BOTTOM),name,(width,width-sw,sy0,sy1),tint=tint)]
    text, report = inscription(art, face_strength=.85, light_strength=.76)
    ids.append(text)
    report.update(material=material, source=name, source_size=[width,height],
                  source_y=[sy0,sy1], uniform_scale=FRIEZE_SCALE,
                  colour_multiplier_rgba=list(tint), source_png_unchanged=True)
    return ids, report


def mist_state(layer, seconds):
    phase = 2*math.pi*(seconds/layer['seconds'] + layer['phase'])
    return (layer['direction']*layer['travel']*math.sin(phase),
            layer['lift']*math.sin(2*phase),
            layer['opacity']+layer['pulse']*math.sin(phase+math.pi/3))


def alpha_transform(opacity):
    values = (256,256,256,round(opacity*256))
    n = nbits(*values)
    bits = Writer().u(0,1).u(1,1).u(n,4)
    for value in values:
        bits.s(value,n)
    return bits.data()


def mist(art, fps=30):
    _, w, h = art.bitmap(MIST_ASSET)
    ids = []
    for layer in MIST_LAYERS:
        width = layer['width']; left = (1280-width)/2
        height = width*h/w
        assert -left > layer['travel']  # No texture side crosses the stage.
        crop = (w,0,0,h) if layer['mirror'] else (0,w,0,h)
        shape = art.picture((left,left+width,layer['top'],layer['top']+height),
                            MIST_ASSET,crop)
        frames = round(fps*layer['seconds']); body = []
        for i in range(frames):
            dx,dy,opacity = mist_state(layer,i/fps)
            flags = 0x0e if i == 0 else 0x0d
            payload = bytes([flags])+struct.pack('<H',1)
            if i == 0:
                payload += struct.pack('<H',shape)
            payload += matrix(tx=round(dx*20),ty=round(dy*20))
            payload += alpha_transform(opacity)
            body.extend((tag(26,payload),tag(1)))
        cid = art.id()
        art.defs.append(tag(39,struct.pack('<HH',cid,frames)+b''.join(body)+tag(0)))
        ids.append(cid)
    return ids


def background(art):
    rail,report = frieze(art)
    return [art.rect((0,1280,0,720),(0,0,0,255)),*mist(art),*rail,
            art.picture_contain((420,860,2,180),'ouroboros_main_title_v050.png')],report
