"""Unchanged weathered endcaps plus approved hooked top/bottom rails.

Geometry is sampled at uniform scale. The rune-bearing strips are excluded.
Shorter visible plates retain the native controls' input bounds.
"""
from frame_system_r25 import NAME as RAIL_NAME
NAME='ouroboros_control_ends_r27.png'
PARTS={'EndL':(NAME,(48,240,80,600)),'EndR':(NAME,(1810,2002,80,600)),
       'ScrollT':(RAIL_NAME,(90,1016,44,84)),'ScrollB':(RAIL_NAME,(90,1016,1340,1380))}
def geometry(w,h):
    width=min(w,h*3.6);return ((w-width)/2,width,h/520)
def patches(bounds,cap=16):
    x0,x1,y0,y1=bounds;w,h=x1-x0,y1-y0;offset,width,s=geometry(w,h);x0+=offset;x1=x0+width
    for right in (False,True):
        key='EndR' if right else 'EndL';name,src=PARTS[key];x=x1-192*s if right else x0
        yield name,(x,x+192*s,y0,y1),src
    for bottom in (False,True):
        name,(u0,u1,v0,v1)=PARTS['ScrollB' if bottom else 'ScrollT'];x=x0+182*s;y=y1-64*s if bottom else y0+16*s
        while x<x1-182*s-.001:
            n=min(926*s*1.4,x1-182*s-x)
            yield name,(x,x+n,y,y+56*s),(u0,u0+n/(s*1.4),v0,v1);x+=n

def frame(art,bounds,cap=16):
    return [art.picture(dst,name,src) for name,dst,src in patches(bounds,cap)]
