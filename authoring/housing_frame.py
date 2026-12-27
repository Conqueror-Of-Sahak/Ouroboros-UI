"""R25 thin hooked-scroll housing, shared with the native renderer."""
from frame_system_r25 import frame as draw,inset
def interior(bounds,px=19):
 x0,x1,y0,y1=bounds;d=inset(x1-x0,y1-y0,px*1.55)
 return x0+d,x1-d,y0+d,y1-d
def frame(art,bounds,px=19):return draw(art,bounds,'panel',px*1.55)
