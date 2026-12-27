"""Export authored skin SWFs to SVG for an offline HTML layout proof.

Reads the compiled geometry and premultiplied bitmaps, not a second drawing.
"""
import base64, io, struct, zlib
from pathlib import Path
from PIL import Image
import numpy as np
from swf import Bits, Movie, read_rect, read_matrix, tags


def unpremultiply_argb(raw, width, height):
    """Exact scalar round/clamp behavior without a Python loop per pixel."""
    argb=np.frombuffer(raw,dtype=np.uint8).reshape(height,width,4)
    alpha=argb[:,:,0]
    nonzero=alpha!=0
    rgba=np.empty((height,width,4),dtype=np.uint8)
    rgba[:,:,3]=alpha
    # One float64 channel is reused, keeping peak memory below a three-channel
    # float image. r*255 and r*255/a use the same precision as the old scalar
    # Python expression; rint, like round, uses ties-to-even.
    values=np.empty((height,width),dtype=np.float64)
    for channel in range(3):
        np.multiply(argb[:,:,channel+1],255.0,out=values)
        np.divide(values,alpha,out=values,where=nonzero)
        np.rint(values,out=values)
        np.minimum(values,255.0,out=values)
        np.multiply(values,nonzero,out=values)
        rgba[:,:,channel]=values
    return rgba


def skin_svg(path):
    movie=Movie.read(Path(path)); parts=[]; uses=[];bitmap_sizes={}
    bounds,_=read_rect(movie.header)
    def placements(entries):
        result=[];mask=None
        for code,data in entries:
            if code!=26: continue
            # Authored meter.swf names its Fill child (0x26). The name follows
            # the same character/matrix fields and does not change drawing.
            # Continue rejecting move/color/mask/clip-action placements here.
            assert data[0] in (0x06,0x26,0x66), ('unsupported placement',data[0])
            cid=int.from_bytes(data[3:5],'little'); mat,used=read_matrix(data[5:])
            if data[0] & 0x20:
                name=data[5+used:]
                if data[0]&0x40:name=name[:-2]
                assert name and name.endswith(b'\0') and b'\0' not in name[:-1], 'invalid authored instance name'
            use='<use href="#s%d" transform="matrix(%s)"/>'%(cid,' '.join(map(str,mat)))
            if data[0]&0x40:
                mask='mask'+str(cid);result.append('<defs><clipPath id="'+mask+'">'+use+'</clipPath></defs>');continue
            result.append('<g clip-path="url(#'+mask+')">'+use+'</g>' if mask else use)
        return ''.join(result)
    for code,data in movie.tags:
        if code==36:
            cid,fmt,w,h=struct.unpack_from('<HBHH',data); assert fmt==5
            bitmap_sizes[cid]=(w,h)
            raw=zlib.decompress(data[7:]); rgba=unpremultiply_argb(raw,w,h)
            out=io.BytesIO();Image.fromarray(rgba).save(out,format='PNG')
            parts.append('<image id="b%d" width="%d" height="%d" href="data:image/png;base64,%s"/>'%(cid,w,h,base64.b64encode(out.getvalue()).decode()))
        elif code==32:
            cid=int.from_bytes(data[:2],'little'); _,off=read_rect(data[2:]);off+=2
            assert data[off]==1;off+=1;kind=data[off];off+=1
            bitmap=None
            if kind==0:
                r,g,b,a=data[off:off+4];off+=4;fill='fill="rgb(%d,%d,%d)" fill-opacity="%s"'%(r,g,b,a/255)
            else:
                assert kind in (64,65,66,67)
                bitmap=int.from_bytes(data[off:off+2],'little');off+=2;mat,n=read_matrix(data[off:]);off+=n
            assert data[off]==0;off+=1
            bits=Bits(data[off:]);fb=bits.u(4);lb=bits.u(4);x=y=0;cmd=[]
            while True:
                edge=bits.u(1)
                if not edge:
                    flags=bits.u(5)
                    if not flags:break
                    if flags&1:
                        n=bits.u(5);x=bits.s(n);y=bits.s(n);cmd.append(f'M{x} {y}')
                    if flags&2:bits.u(fb)
                    if flags&4:bits.u(fb)
                    if flags&8:bits.u(lb)
                    assert not flags&16
                else:
                    straight=bits.u(1);n=bits.u(4)+2
                    if straight:
                        if bits.u(1):dx=bits.s(n);dy=bits.s(n)
                        elif bits.u(1):dx=0;dy=bits.s(n)
                        else:dx=bits.s(n);dy=0
                        x+=dx;y+=dy;cmd.append(f'L{x} {y}')
                    else:
                        cx=x+bits.s(n);cy=y+bits.s(n);x=cx+bits.s(n);y=cy+bits.s(n);cmd.append(f'Q{cx} {cy} {x} {y}')
            path=' '.join(cmd)
            if bitmap is not None:
                if kind in (64,66):
                    bw,bh=bitmap_sizes[bitmap]
                    parts.append(f'<pattern id="p{cid}" patternUnits="userSpaceOnUse" width="{bw}" height="{bh}" patternTransform="matrix({" ".join(map(str,mat))})"><use href="#b{bitmap}"/></pattern><path id="s{cid}" d="{path}" fill="url(#p{cid})" fill-rule="evenodd"/>')
                else:
                    parts.append(f'<clipPath id="c{cid}"><path d="{path}"/></clipPath><g id="s{cid}" clip-path="url(#c{cid})"><use href="#b{bitmap}" transform="matrix({" ".join(map(str,mat))})"/></g>')
            else:parts.append(f'<path id="s{cid}" d="{path}" {fill} fill-rule="evenodd"/>')
        elif code==39:
            cid=int.from_bytes(data[:2],'little')
            parts.append(f'<g id="s{cid}">'+placements(tags(data[4:]))+'</g>')
    w,h=bounds[1]-bounds[0],bounds[3]-bounds[2]
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w/20}" height="{h/20}" viewBox="0 0 {w} {h}" preserveAspectRatio="none"><defs>'+''.join(parts)+'</defs>'+placements(movie.tags)+'</svg>'
