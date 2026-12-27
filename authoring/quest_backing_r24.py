"""Quest leather backing with the approved R27 paired side frames."""
import struct
from swf import tag,place,matrix
from approved_background import surface_action
def backing(art,bounds):
    name='ouroboros_housing_surface_v035.png'
    _,iw,ih=art.bitmap(name);x0,x1,y0,y1=bounds;w=x1-x0;h=y1-y0
    image=art.picture((100,iw-100,100,ih-100),name,(100,iw-100,100,ih-100))
    image_clip=art.id();art.defs.append(art.sprite(image_clip,[image]))
    mask=art.rect(bounds,(255,255,255,255));mask_clip=art.id();art.defs.append(art.sprite(mask_clip,[mask]))
    scale=max(w/(iw-200),h/(ih-200))
    x=x0+(w-(iw-200)*scale)/2-100*scale
    y=y0+(h-(ih-200)*scale)/2-100*scale
    masked=tag(26,b'\x66'+struct.pack('<HH',1,mask_clip)+matrix()+b'Clip\0'+struct.pack('<H',2))
    placed=tag(26,b'\x26'+struct.pack('<HH',2,image_clip)+matrix(scale,scale,tx=x*20,ty=y*20)+b'Image\0')
    ident=art.id();art.defs.append(tag(39,struct.pack('<HH',ident,1)+masked+placed+
        tag(12,surface_action(x0,y0,w,h,iw,ih,False))+tag(1)+tag(0)))
    from quest_sides_r27 import frame
    return [ident]+frame(art,bounds)
