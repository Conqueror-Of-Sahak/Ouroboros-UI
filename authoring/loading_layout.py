"""Place Ouroboros loading labels inside the safe frame; retain every mask tween."""
import re, struct
from swf import tags, tag, matrix, read_rect, rect
from startmenu_layout import placement, style_edittext

# Coordinates are local movie pixels, on the supplied 1280 x 720 stage.
PLACEMENTS = {
 # Native LocationFader.Lock("TR") replaces the authored parent coordinates.
 # Both artwork and text carry the inset relative to that safe-area anchor.
 179: {11: {'x':820,'y':276},12: {'x':48,'y':62}, 13: {'x':1280,'y':0},
       15: {'x':1360},16:{'x':1158,'y':628,'sx':.5,'sy':.5}},
 164: {1:{'x':0,'y':0,'sx':1,'sy':1},3:{'x':-322,'y':64}},
 178: {13:{'x':22,'y':-2},14:{'x':148,'y':-3}},
 # Fix17: 12px backing/fill centered on the same Y14.5. The original animated
 # mask still starts at Y8.3 and keeps every horizontal progress position.
 174: {2:{'y':8.5},8:{'y':8.5},6:{'y':8.3}},
 # The tip is nested beneath the unchanged 0.54-scale LoadingTextFader.
 # 32 local pixels now yield 17.28 stage pixels, rather than ~10 pixels.
 157: {2:{'y':-190}},
}

def apply_loading_layout(items):
 changed={}
 def rewrite(items,parent=None):
  result=[]
  for c,d in items:
   if c==39:
    cid=int.from_bytes(d[:2],'little')
    d=d[:4]+b''.join(tag(k,v) for k,v in rewrite(tags(d[4:]),cid))
   elif c==71:
    d=d.replace(b'$SkyrimBooks\0',b'$EverywhereMediumFont\0')
   elif c==37:
    cid=int.from_bytes(d[:2],'little')
    if cid==3:
     d=d.replace(b'face="$SkyrimBooks"',b'face="$EverywhereFont"')
     bounds,n=read_rect(d[2:]);bounds[3]=210*20
     d=d[:2]+rect(bounds)+d[2+n:]
    if cid in (3,163,175,177):
     bounds,n=read_rect(d[2:]);off=2+n;flags=int.from_bytes(d[off:off+2],'big');pos=off+2
     if flags&0x100:pos+=2
     if flags&0x80:pos=d.index(0,pos)+1
     height={3:32,163:20,175:18,177:24}[cid]
     if flags&0x100:d=d[:pos]+struct.pack('<H',height*20)+d[pos+2:]
     # Text heights and inline HTML agree; no stale font size can win.
     d=re.sub(rb'size="\d+"',f'size="{height}"'.encode(),d)
    d=style_edittext(d, {3:32,163:20,175:18,177:24}.get(cid))
   else:
    p=placement(c,d)
    if p and p[0] in PLACEMENTS.get(parent,{}) and p[1] is not None:
     dep,off,n,old=p;v=PLACEMENTS[parent][dep]
     assert old[1]==old[2]==0
     new=matrix(v.get('sx',old[0]),v.get('sy',old[3]),round(v['x']*20) if 'x' in v else old[4],round(v['y']*20) if 'y' in v else old[5])
     d=d[:off]+new+d[off+n:];changed[f'{parent}:{dep}']=changed.get(f'{parent}:{dep}',0)+1
   result.append((c,d))
  return result
 result=rewrite(items)
 for parent,deps in PLACEMENTS.items():
  for dep in deps:assert f'{parent}:{dep}' in changed,(parent,dep)
 return result,changed

def location_frame_action():
 """AVM1 for loading_location_frame.as, attached to background artwork only.

 SetLocationText moves background._x by the name's length. Reassert the
 fixed origin before drawing, retaining native text, visibility and TR lock.
 """
 def action(code,data=b''):
  return bytes([code])+(struct.pack('<H',len(data))+data if code>=128 else b'')
 def string(s):return action(0x96,b'\x00'+s.encode()+b'\0')
 body=b''
 for prop in ('_x','_y'):
  body+=string('this')+action(0x1c)+string(prop)+action(0x96,b'\x07'+struct.pack('<i',0))+action(0x4f)
 body+=b'\0'
 # DefineFunction's ActionLength covers its header, not the nested code.
 function=action(0x9b,b'\0\0\0'+struct.pack('<H',len(body)))+body
 return string('onEnterFrame')+function+action(0x1d)+b'\0'


def loading_tip_frame_action():
 """Art-only AVM1 for loading_tip_frame.as, attached to sprite 1217.

 The source movie places the tip frame beside LoadingTextFader, so the native
 SetLoadingText(undefined) hides the text but leaves an empty frame. Mirror
 the native text owner's visibility and alpha without touching its timeline,
 labels, model, navigation buttons or handlers. Whitespace is not a tip.
 """
 def action(code,data=b''):
  return bytes([code])+(struct.pack('<H',len(data))+data if code>=128 else b'')
 def string(s):return action(0x96,b'\x00'+s.encode()+b'\0')
 def number(n):return action(0x96,b'\x07'+struct.pack('<i',n))
 def path(*names):
  code=string(names[0])+action(0x1c)
  for name in names[1:]:code+=string(name)+action(0x4e)
  return code
 def method(receiver,name,argument):
  # AVM1 CallMethod consumes args, argc, object, method (in that order).
  return string(argument)+number(1)+receiver+string(name)+action(0x52)
 fader=('this','_parent','LoadingTextFader')
 tip=fader+('LoadingText',)
 clean=path(*tip,'textField','text')
 for whitespace in (' ','\t','\r','\n'):
  clean=method(method(clean,'split',whitespace),'join','')
 visible=(path(*fader,'_visible')+path(*tip,'_visible')+action(0x10)+
          clean+string('length')+action(0x4e)+number(0)+action(0x67)+action(0x10))
 body=path('this')+string('_visible')+visible+action(0x4f)
 body+=path('this')+string('_alpha')+path(*fader,'_alpha')+path(*tip,'_alpha')+action(0x0c)+number(100)+action(0x0d)+action(0x4f)+b'\0'
 function=action(0x9b,b'\0\0\0'+struct.pack('<H',len(body)))+body
 # Hidden before the first frame as well; initialization uses a blank label.
 return path('this')+string('_visible')+number(0)+action(0x4f)+string('onEnterFrame')+function+action(0x1d)+b'\0'


def loading_art_action(parent, data):
 """Exact allowlist for added actions; original game actions stay unchanged."""
 return ((parent==162 and data==location_frame_action()) or
         (parent==1217 and data==loading_tip_frame_action()))
