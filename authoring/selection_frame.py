"""R25 hooked-scroll controls at their native detail scale."""
from frame_system_r25 import NAME,SIZE,PARTS,patches as parts,frame as draw
WIDTH,HEIGHT=SIZE;CUT=CAP_H=48
CUTS=PARTS;RAIL=40;RUN=926;SIDE=1240
def patches(bounds,cap=16):
 for _,dst,src in parts(bounds,'control',cap):yield dst,src
def frame(art,bounds,cap=16):return draw(art,bounds,'control',cap)
def selector_movie(art):
 import struct
 from swf import tag
 from build_theme import movie
 exports=[]
 for name,(x,y,w,h) in CUTS.items():
  shape=art.picture((0,w,0,h),NAME,(x,x+w,y,y+h));cid=art.id()
  art.defs.append(art.sprite(cid,[shape]));exports.append((cid,'Control'+name))
 art.defs.append(tag(56,struct.pack('<H',len(exports))+b''.join(struct.pack('<H',cid)+name.encode()+b'\0' for cid,name in exports)))
 return movie(art,324,32,[])
