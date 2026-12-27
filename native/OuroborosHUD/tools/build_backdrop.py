"""Package the existing ring PNG as a static, clipped Scaleform backdrop.

No Skyrim assets, code, fonts, imports or marker drawings are embedded. The
Prisma layer supplies the rims. This bitmap sits underneath native symbols,
because Prisma composites above Skyrim's HUD and would otherwise cover them.
SWF 8: DefineBitsLossless2, smoothed clipped bitmap, two static ring shapes.
"""
from pathlib import Path
import math, struct, zlib
from PIL import Image

class Bits:
    def __init__(self): self.bits=[]
    def u(self,v,n):
        assert n>=0 and 0<=v<(1<<n)
        self.bits.extend((v>>i)&1 for i in range(n-1,-1,-1))
    def s(self,v,n): self.u(v&((1<<n)-1),n)
    def bytes(self):
        self.bits.extend([0]*((-len(self.bits))%8))
        return bytes(sum(self.bits[i+j]<<(7-j) for j in range(8)) for i in range(0,len(self.bits),8))

def size(*vs): return max(2,max(abs(v).bit_length()+1 for v in vs))
def rect(x0,x1,y0,y1):
    b=Bits();n=size(x0,x1,y0,y1);b.u(n,5)
    for v in (x0,x1,y0,y1): b.s(v,n)
    return b.bytes()
def matrix(scale=1,tx=0,ty=0):
    b=Bits();b.u(scale!=1,1)
    if scale!=1:
        n=size(round(scale*65536));b.u(n,5)
        b.s(round(scale*65536),n);b.s(round(scale*65536),n)
    b.u(0,1);n=size(tx,ty);b.u(n,5);b.s(tx,n);b.s(ty,n)
    return b.bytes()
def tag(code,payload=b''):
    return struct.pack('<HI',(code<<6)|63,len(payload))+payload
def ring_records():
    b=Bits();b.u(1,4);b.u(0,4) # one fill, no outlines
    x=y=0
    for index,radius in enumerate((443,-204)):
        points=[(round((700+abs(radius)*math.cos((1 if radius>0 else -1)*i*2*math.pi/192))*20),
                 round((700+abs(radius)*math.sin((1 if radius>0 else -1)*i*2*math.pi/192))*20)) for i in range(193)]
        x,y=points[0];n=size(x,y)
        b.u(0,1);b.u(5 if index==0 else 1,5);b.u(n,5);b.s(x,n);b.s(y,n)
        if index==0:b.u(1,1) # FillStyle1 = bitmap/solid
        for px,py in points[1:]:
            dx,dy=px-x,py-y;n=size(dx,dy);assert n<=17
            b.u(1,1);b.u(1,1);b.u(n-2,4);b.u(1,1);b.s(dx,n);b.s(dy,n);x,y=px,py
    b.u(0,6)
    return b.bytes()
def shape(identifier,fill):
    return tag(32,struct.pack('<H',identifier)+rect(257*20,1143*20,257*20,1143*20)+b'\x01'+fill+b'\x00'+ring_records())
def place(identifier,depth):return tag(26,b'\x06'+struct.pack('<HH',depth,identifier)+matrix())

def build(root):
    image=Image.open(root.parents[1]/'runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/assets/compass-ring.png').convert('RGBA')
    rgba=image.tobytes();argb=bytearray(len(rgba))
    for i in range(0,len(rgba),4):
        r,g,b,a=rgba[i:i+4];argb[i:i+4]=bytes((a,(r*a+127)//255,(g*a+127)//255,(b*a+127)//255))
    bitmap=tag(36,struct.pack('<HBHH',1,5,image.width,image.height)+zlib.compress(argb,9))
    fill=b'\x41'+struct.pack('<H',1)+matrix(20*920/image.width,240*20,240*20)
    body=rect(0,1400*20,0,1400*20)+struct.pack('<HH',24*256,1)
    body+=tag(69,struct.pack('<I',0))+bitmap+shape(2,fill)
    body+=shape(3,b'\x00\x02\x06\x09\x48')+place(2,1)+place(3,2)+tag(1)+tag(0)
    swf=b'FWS\x08'+struct.pack('<I',8+len(body))+body
    out=root.parents[1]/'runtime/41-Ouroboros-HUD/Interface/OuroborosHUD/compass-backdrop.swf';out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(swf)
    print(out,len(swf))
    return out

if __name__=='__main__':build(Path(__file__).resolve().parents[1])
