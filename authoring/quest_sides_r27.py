"""Paired quest side frames from the unchanged approved hooked-scroll masters.

Only the two vertical sides and their original curled ends are sampled.
Uniform scaling preserves the carving; no new outline or top/bottom rail.
"""
from frame_system_r25 import NAME,scale
CAP=16
PARTS={'TL':(42,44,40,48),'TR':(1024,44,40,48),
       'BL':(42,1332,40,48),'BR':(1024,1332,40,48),
       'L':(42,92,40,1240),'R':(1024,92,40,1240)}
def patches(bounds,cap=CAP):
    x0,x1,y0,y1=bounds;w,h=x1-x0,y1-y0
    s=scale(w,h,cap);t,d=40*s,48*s
    for right in (False,True):
        side='R' if right else 'L';x=x1-t if right else x0
        for bottom in (False,True):
            key=('B' if bottom else 'T')+side;u,v,sw,sh=PARTS[key];y=y1-d if bottom else y0
            yield key,(x,x+t,y,y+d),(u,u+sw,v,v+sh)
        u,v,sw,sh=PARTS[side];y=y0+d
        while y<y1-d-.001:
            n=min(sh*s,y1-d-y)
            yield side,(x,x+t,y,y+n),(u,u+sw,v,v+n/s)
            y+=n

def frame(art,bounds):
    return [art.picture(dst,NAME,src) for _,dst,src in patches(bounds)]
