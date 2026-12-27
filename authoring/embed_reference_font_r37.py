"""Embed the custom TTF as DefineFont2 with the live compatibility names."""
import struct
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from swf import Movie,Writer,rect,tag,nbits
ROOT=Path(__file__).resolve().parents[1]

def shape_for(glyph,glyphset,scale):
    commands=[]
    class Pen(BasePen):
        def point(self,p):return (round(p[0]*scale),round(-p[1]*scale))
        def _moveTo(self,p):commands.append(('m',self.point(p)))
        def _lineTo(self,p):commands.append(('l',self.point(p)))
        def _qCurveToOne(self,a,b):commands.append(('q',self.point(a),self.point(b)))
        def _closePath(self):commands.append(('z',))
    glyph.draw(Pen(glyphset));w=Writer().u(1,4).u(0,4);cur=(0,0);start=cur;points=[]
    def line(p):
        nonlocal cur
        dx,dy=p[0]-cur[0],p[1]-cur[1]
        if not(dx or dy):return
        n=max(2,nbits(dx,dy));w.u(1,1).u(1,1).u(n-2,4)
        if dx and dy:w.u(1,1).s(dx,n).s(dy,n)
        else:w.u(0,1).u(dx==0,1).s(dy if dx==0 else dx,n)
        cur=p
    for c in commands:
        if c[0]=='m':
            cur=start=c[1];n=nbits(*cur);w.u(0,1).u(5,5).u(n,5).s(cur[0],n).s(cur[1],n).u(1,1);points.append(cur)
        elif c[0]=='l':line(c[1]);points.append(c[1])
        elif c[0]=='q':
            a,b=c[1:];d=(a[0]-cur[0],a[1]-cur[1],b[0]-a[0],b[1]-a[1]);n=max(2,nbits(*d));w.u(1,1).u(0,1).u(n-2,4)
            for v in d:w.s(v,n)
            cur=b;points.extend((a,b))
        else:line(start)
    w.u(0,6)
    bounds=(min(x for x,y in points),max(x for x,y in points),min(y for x,y in points),max(y for x,y in points)) if points else (0,0,0,0)
    return w.data(),bounds

def build(destination,source=None):
    source=source or ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/concepts-v2/ConceptRoman-Regular.ttf'
    font=TTFont(source);glyphset=font.getGlyphSet();cmap=font.getBestCmap();codes=sorted(c for c in cmap if c<=0xffff)
    scale=1024/font['head'].unitsPerEm
    shapes=[shape_for(glyphset[cmap[c]],glyphset,scale) for c in codes]
    offset=(len(codes)+1)*4;offsets=[]
    for raw,_ in shapes:offsets.append(offset);offset+=len(raw)
    table=b''.join(struct.pack('<I',o) for o in offsets+[offset])+b''.join(raw for raw,_ in shapes)
    table+=b''.join(struct.pack('<H',c) for c in codes)
    layout=struct.pack('<hhh',round(font['hhea'].ascent*scale),round(-font['hhea'].descent*scale),round(font['hhea'].lineGap*scale))
    layout+=b''.join(struct.pack('<h',round(glyphset[cmap[c]].width*scale)) for c in codes)
    layout+=b''.join(rect(bounds) for _,bounds in shapes)+struct.pack('<H',0)
    entries=[]
    for cid,name in enumerate(('Ouroboros Reference',),1):
        name=name.encode();entries.append((48,struct.pack('<HBB',cid,0x8c,0)+bytes([len(name)])+name+struct.pack('<H',len(codes))+table+layout))
    entries.extend(((1,b''),(0,b'')))
    Movie(8,rect((0,20,0,20))+struct.pack('<HH',256,1),entries).write(destination)
    return {'embedded_faces':1,'glyphs_per_face':len(codes)}

if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
