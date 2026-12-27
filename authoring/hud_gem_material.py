"""Shared blue-silver XP artwork for real menu SWFs; no HUD assets are edited."""
from swf import tag, matrix, shape

def experience(art, bounds):
    x0, x1, y0, y1 = bounds
    w, h = x1-x0, y1-y0
    name = 'hud-energy-liquid-v20.png'
    _, iw, ih = art.bitmap(name)
    scale = max(w/iw, h/ih)
    sw, sh = w/scale, h/scale
    source = ((iw-sw)/2, (iw+sw)/2, (ih-sh)/2, (ih+sh)/2)
    parts = [art.picture(bounds, name, source, tint=(177,212,234,255))]
    stops = [(0,(4,13,24,190)),(31,(225,244,255,110)),
             (56,(245,251,255,145)),(89,(235,246,255,0)),
             (184,(2,7,16,0)),(255,(2,7,16,170))]
    cid = art.id()
    transform = matrix(sx=0, sy=0, r0=h*20/32768, r1=w*20/32768,
                       tx=(x0+x1)*10, ty=(y0+y1)*10)
    fill = b'\x10'+transform+bytes([len(stops)])+b''.join(
        bytes([ratio])+bytes(rgba) for ratio,rgba in stops)
    art.defs.append(shape(cid,[round(v*20) for v in bounds],fill))
    parts.append(cid)
    return parts
