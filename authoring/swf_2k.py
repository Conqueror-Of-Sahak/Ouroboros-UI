"""Normalize the oversized embedded ARGB assets of the authored Scaleform movies.

Existing shapes, placement, timeline, hitboxes and scripts remain unchanged.
Only the bitmap and its texture-to-shape matrix are replaced.
"""
from pathlib import Path
import struct
import zlib
from io import BytesIO
import numpy as np
from PIL import Image
from swf import Movie,matrix,read_matrix,read_rect,tag,tags,walk
from validate_movies import shape_refs

VERSIONS={2:1,22:2,32:3,83:4}

def dimensions(path, width, height):
    if width<=2560 and height<=1440:return width,height
    if path.name=='journal_frame_r43.swf':
        w=2266 if width==3477 else 1971 if width==3032 else 2560
        return w,round(height*w/width)
    ratio=min(2560/width,1440/height)
    return round(width*ratio),round(height*ratio)

def normalized_bits(data, old, new):
    code, fmt, w, h = struct.unpack_from('<HBHH',data)
    assert fmt==5 and (w,h)==old
    raw=np.frombuffer(zlib.decompress(data[7:]),np.uint8).reshape(h,w,4)
    # The bitmap is ARGB premultiplied, not straight RGBA. Resample channels
    # in premultiplied space so edges stay clean against either material.
    rgba=np.roll(raw,-1,axis=2)
    img=Image.frombytes('RGBa',old,rgba.tobytes())
    resized=np.asarray(img.resize(new,Image.Resampling.LANCZOS))
    argb=np.roll(resized,1,axis=2)
    np.minimum(argb[:,:,1:],argb[:,:,:1],out=argb[:,:,1:])
    return struct.pack('<HBHH',code,fmt,*new)+zlib.compress(argb.tobytes(),6)

def normalize(path):
    p=Path(path); movie=Movie.read(p); sizes={}
    for _,c,d in walk(movie.tags):
        if c in (6,21,35,90):
            payload=d[{6:2,21:2,35:6,90:8}[c]:]
            if payload.startswith(b'\xff\xd9\xff\xd8'):payload=payload[2:]
            try:
                with Image.open(BytesIO(payload)) as img: w,h=img.size
            except OSError:
                continue  # Old DefineBits with a separate JPEG tables tag.
            if w>2560 or h>1440:
                raise ValueError(f'Unsupported oversized JPEG bitmap in {p}: {w}x{h}')
        if c not in (20,36):continue
        ident,fmt,w,h=struct.unpack_from('<HBHH',d)
        new=dimensions(p,w,h)
        if new!=(w,h):
            if c!=36 or fmt!=5:raise ValueError(f'Unexpected oversized bitmap format in {p}: {c}, {fmt}')
            sizes[ident]=((w,h),new)
    if not sizes:return {}
    def rewrite(c,d):
        ident=int.from_bytes(d[:2],'little')
        if c in (20,36) and ident in sizes:return normalized_bits(d,*sizes[ident])
        if c==39:return d[:4]+b''.join(tag(kind,rewrite(kind,body)) for kind,body in tags(d[4:]))
        if c not in VERSIONS:return d
        # Supported releases reference oversized textures as a single fill
        # with no embedded new-style tables. Fail closed if this ever changes.
        wanted=shape_refs(d,VERSIONS[c]) & sizes.keys()
        if not wanted:return d
        _,n=read_rect(d[2:]); off=2+n
        if c==83:
            _,n=read_rect(d[off:]);off+=n+1
        assert d[off]==1 and 0x40<=d[off+1]<=0x43, (p,ident)
        bitmap=int.from_bytes(d[off+2:off+4],'little')
        assert wanted=={bitmap}
        pos=off+4; (sx,r0,r1,sy,tx,ty),n=read_matrix(d[pos:])
        (w,h),(dw,dh)=sizes[bitmap]
        new_matrix=matrix(sx*w/dw,sy*h/dh,tx,ty,r0*w/dw,r1*h/dh)
        new_values,_=read_matrix(new_matrix)
        assert all(abs(a-b)<0.000016 for a,b in zip(new_values,[sx*w/dw,r0*w/dw,r1*h/dh,sy*h/dh,tx,ty]))
        return d[:pos]+new_matrix+d[pos+n:]
    data=movie.header+b''.join(tag(c,rewrite(c,d)) for c,d in movie.tags)
    out=p.with_name(p.name+'.2k-work')
    out.write_bytes(b'CWS'+bytes([movie.version])+struct.pack('<I',len(data)+8)+zlib.compress(data,4))
    out.replace(p)
    return sizes
