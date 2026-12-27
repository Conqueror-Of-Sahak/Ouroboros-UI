from pathlib import Path
import struct,zlib,math
from PIL import Image,ImageChops,ImageStat
root=Path(__file__).resolve().parents[1]
base=root/'mod' if (root/'mod').exists() else root.parents[2]
p=base/'Interface/OuroborosHUD/compass-backdrop.swf';data=p.read_bytes()
assert data[:4]==b'FWS\x08' and struct.unpack_from('<I',data,4)[0]==len(data)
class Reader:
 def __init__(self,d,pos=0):self.d=d;self.p=pos*8
 def u(self,n):
  v=0
  for _ in range(n):v=(v<<1)|((self.d[self.p//8]>>(7-self.p%8))&1);self.p+=1
  return v
 def s(self,n):
  v=self.u(n);return v-(1<<n) if v>>(n-1) else v
 def align(self):self.p=(self.p+7)//8*8
 def rect(self):
  n=self.u(5);r=[self.s(n) for _ in range(4)];self.align();return r
 def matrix(self):
  scale=[65536,65536]
  if self.u(1):
   n=self.u(5);scale=[self.s(n),self.s(n)]
  assert not self.u(1)
  n=self.u(5);pos=[self.s(n),self.s(n)];self.align();return scale,pos
r=Reader(data,8);assert r.rect()==[0,28000,0,28000];at=r.p//8
assert struct.unpack_from('<HH',data,at)==(6144,1);at+=4;tags=[];payloads={}
while at<len(data):
 short=struct.unpack_from('<H',data,at)[0];at+=2;code,n=short>>6,short&63
 if n==63:n=struct.unpack_from('<I',data,at)[0];at+=4
 body=data[at:at+n];assert len(body)==n;at+=n;tags.append(code);payloads.setdefault(code,[]).append(body)
assert at==len(data) and tags==[69,36,32,32,26,26,1,0],tags
b=payloads[36][0];identifier,fmt,w,h=struct.unpack_from('<HBHH',b);assert (identifier,fmt)==(1,5) and w==h and 0<w<=1440
raw=zlib.decompress(b[7:]);assert len(raw)==w*h*4
art=Image.open(base/'PrismaUI/views/OuroborosHUD/assets/compass-ring.png').convert('RGBA')
assert art.width==art.height
a,r,g,blue=Image.frombytes('RGBA',(w,h),raw).split()
decoded=Image.merge('RGBA',(r,g,blue,a))
if art.size==(w,h):
 assert decoded.tobytes()==art.convert('RGBa').tobytes()
else:
 # The packaged 1254px movie predates the separate high-density compass source.
 # Compare in premultiplied space at the same size, including the clock aperture.
 assert (w,h)==(1254,1254)
 expected=art.resize((w,h),Image.Resampling.LANCZOS).convert('RGBa')
 expected=Image.frombytes('RGBA',(w,h),expected.tobytes())
 errors=ImageStat.Stat(ImageChops.difference(decoded,expected)).mean
 assert max(errors[:3])<2.0 and errors[3]<.2,errors
for i,body in enumerate(payloads[32]):
 r=Reader(body,2);assert r.rect()==[5140,22860,5140,22860];assert r.u(8)==1
 kind=r.u(8)
 if i==0:
  assert kind==0x41;assert r.u(8)==1 and r.u(8)==0
  scale,pos=r.matrix();assert abs(scale[0]/65536-20*920/w)<1/65536;assert pos==[4800,4800]
 else:
  assert kind==0;assert [r.u(8) for _ in range(4)]==[2,6,9,72]
 assert r.u(8)==0;fillbits,linebits=r.u(4),r.u(4);assert (fillbits,linebits)==(1,0)
 contours=[];x=y=0
 while True:
  edge=r.u(1)
  if not edge:
   flags=r.u(5)
   if not flags:break
   assert flags in (1,5)
   n=r.u(5);x,y=r.s(n),r.s(n);contours.append([(x/20,y/20)])
   if flags&4:assert r.u(fillbits)==1
  else:
   assert r.u(1)==1;n=r.u(4)+2;assert r.u(1)==1
   x+=r.s(n);y+=r.s(n);contours[-1].append((x/20,y/20))
 assert len(contours)==2
 signed=[]
 for points,radius in zip(contours,[443,204]):
  assert len(points)==193 and points[0]==points[-1]
  assert all(abs(math.hypot(x-700,y-700)-radius)<.04 for x,y in points)
  signed.append(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(points,points[1:]))/2)
 assert signed[0]>0 and signed[1]<0 # transparent centre, no engraving behind clock
print('SWF8 structure, compass bitmap and opacity, smoothed mapping, opposite-winding annulus and transparent clock aperture passed')
