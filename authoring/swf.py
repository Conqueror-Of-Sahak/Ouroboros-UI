import struct,zlib,math
from dataclasses import dataclass
class Bits:
 def __init__(self,d):self.d=d;self.p=0
 def u(self,n):
  v=0
  for _ in range(n):v=(v<<1)|((self.d[self.p//8]>>(7-self.p%8))&1);self.p+=1
  return v
 def s(self,n):
  x=self.u(n);return x-(1<<n) if n and x&(1<<(n-1)) else x
 def align(self):self.p=(self.p+7)//8*8
 @property
 def offset(self):return (self.p+7)//8
class Writer:
 def __init__(self):self.bits=[]
 def u(self,v,n):self.bits.extend((v>>i)&1 for i in range(n-1,-1,-1));return self
 def s(self,v,n):return self.u(v&((1<<n)-1),n)
 def data(self):
  b=self.bits+[0]*((-len(self.bits))%8);return bytes(sum(b[i+j]<<(7-j) for j in range(8)) for i in range(0,len(b),8))
def nbits(*v):return max(1,max((abs(int(x)).bit_length()+1 for x in v),default=1))
def rect(v):
 v=[round(x) for x in v];n=nbits(*v);w=Writer().u(n,5)
 for x in v:w.s(x,n)
 return w.data()
def read_rect(d):
 b=Bits(d);n=b.u(5);return [b.s(n) for _ in range(4)],b.offset
def matrix(sx=1.,sy=1.,tx=0,ty=0,r0=0,r1=0):
 b=Writer();scale=sx!=1 or sy!=1;b.u(scale,1)
 if scale:
  x,y=round(sx*65536),round(sy*65536);n=nbits(x,y);b.u(n,5).s(x,n).s(y,n)
 b.u(r0!=0 or r1!=0,1)
 if r0!=0 or r1!=0:
  x,y=round(r0*65536),round(r1*65536);n=nbits(x,y);b.u(n,5).s(x,n).s(y,n)
 n=nbits(tx,ty);b.u(n,5).s(round(tx),n).s(round(ty),n);return b.data()
def read_matrix(d):
 b=Bits(d);sx=sy=1.;r0=r1=0.
 if b.u(1):
  n=b.u(5);sx=b.s(n)/65536;sy=b.s(n)/65536
 if b.u(1):
  n=b.u(5);r0=b.s(n)/65536;r1=b.s(n)/65536
 n=b.u(5);tx=b.s(n);ty=b.s(n)
 return [sx,r0,r1,sy,tx,ty],b.offset
def tags(d):
 o=0
 while o<len(d):
  h=struct.unpack_from('<H',d,o)[0];o+=2;c=h>>6;n=h&63
  if n==63:n=struct.unpack_from('<I',d,o)[0];o+=4
  assert o+n<=len(d),(c,n,len(d)-o)
  yield c,d[o:o+n];o+=n
  if c==0:assert o==len(d) or not any(d[o:]);break
def tag(c,d=b''):
 return struct.pack('<H',c<<6|min(63,len(d)))+(struct.pack('<I',len(d)) if len(d)>=63 else b'')+d
@dataclass
class Movie:
 version:int
 header:bytes
 tags:list
 @classmethod
 def read(cls,p):
  raw=p.read_bytes();data=raw[8:];data=zlib.decompress(data) if raw[:3]==b'CWS' else data
  assert len(data)+8==struct.unpack_from('<I',raw,4)[0]
  _,o=read_rect(data);o+=4
  return cls(raw[3],data[:o],list(tags(data[o:])))
 def write(self,p):
  data=self.header+b''.join(tag(c,d) for c,d in self.tags);p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b'CWS'+bytes([self.version])+struct.pack('<I',len(data)+8)+zlib.compress(data,9))
def walk(ts,parent=None):
 for c,d in ts:
  yield parent,c,d
  if c==39:yield from walk(tags(d[4:]),struct.unpack_from('<H',d)[0])
def place(cid,depth=1,sx=1,sy=1,tx=0,ty=0):return tag(26,bytes([6])+struct.pack('<HH',depth,cid)+matrix(sx,sy,tx,ty))
def shape(cid,bounds,fill):
 x0,x1,y0,y1=[round(v) for v in bounds];w=Writer().u(1,4).u(0,4)
 w.u(0,1).u(5,5);n=nbits(x0,y0);w.u(n,5).s(x0,n).s(y0,n).u(1,1)
 for dx,dy in [(x1-x0,0),(0,y1-y0),(x0-x1,0),(0,y0-y1)]:
  n=max(2,nbits(dx,dy));assert n<=17;w.u(1,1).u(1,1).u(n-2,4).u(0,1).u(dx==0,1).s(dy if dx==0 else dx,n)
 w.u(0,6)
 return tag(32,struct.pack('<H',cid)+rect(bounds)+bytes([1])+fill+bytes([0])+w.data())
def solid(cid,bounds,rgba):return shape(cid,bounds,b'\0'+bytes(rgba))
def bitmap_shape(cid,bounds,bid,sx,sy,tx=0,ty=0):return shape(cid,bounds,b'\x41'+struct.pack('<H',bid)+matrix(sx,sy,tx,ty))
