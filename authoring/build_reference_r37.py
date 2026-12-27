"""Fit immutable supplied screen artwork and replace ambient light with caustics.

This changes decorative SWF definitions and independent web-view presentation.
Native game data, models, callbacks, input, and morph ownership stay in place.
"""
from pathlib import Path
import argparse,struct,json,hashlib,shutil,re,subprocess
from swf import Movie,tag,tags,place,matrix,rect
import build_movies
from build_movies import Art
from build_theme import movie,named
from build_fix51 import compile_movie
from main_buttons_r14 import metadata as button_metadata,set_property
from main_sunlight_r13 import strip_animation
from loading_frame52 import DEFINITIONS
ROOT=Path(__file__).resolve().parents[1]
SPECS={
 'journal':('journal',12,15,1645,926,35,12),'well':('journal',46,160,540,782,30,12),'tab':('journal',73,43,294,104,19,10),'selection':('journal',68,191,488,256,17,9),
 'loading':('loading',0,0,1672,927,85,17),'tip':('loading',1040,312,1618,563,40,13),'banner':('loading',1220,50,1618,116,23,11),
 'choices':('dialogue',1108,436,1616,709,29,13),'speech':('dialogue',176,642,1057,856,29,13),'modal':('modal',150,183,1287,823,62,21)
}
ED={'Crimson':('runtime/15-Ouroboros-Menu-Theme',0xB91E35),'Silver':('installer/options/material-crimson-silver',0x91A6B8),'Ultra_Silver':('installer/options/material-ultra-silver',0xAAC7DB)}
def frame(a,kind,w,h,scale=.75,x=0,y=0):
 image,l,t,r,b,c,e=SPECS[kind];dw=min(c*scale,w/3,h/3);de=e*scale
 parts=[((0,dw,0,dw),(l,l+c,t,t+c)),((w-dw,w,0,dw),(r-c,r,t,t+c)),((0,dw,h-dw,h),(l,l+c,b-c,b)),((w-dw,w,h-dw,h),(r-c,r,b-c,b)),
        ((dw,w-dw,0,de),(l+c,r-c,t,t+e)),((dw,w-dw,h-de,h),(l+c,r-c,b-e,b)),((0,de,dw,h-dw),(l,l+e,t+c,b-c)),((w-de,w,dw,h-dw),(r-e,r,t+c,b-c))]
 if kind=='loading':
  for dst,src in [(2,0),(3,1),(5,4)]:
   source=parts[src][1];parts[dst]=(parts[dst][0],(source[0],source[1],source[3],source[2]))
 if kind=='loading':
  trimmed=[]
  for i,(q,s) in enumerate(parts):
   if i>3:trimmed.append((q,s));continue
   cut=43;dc=dw*cut/c;right=i in (1,3);bottom=i in (2,3)
   sy=s[2];step=-1 if bottom else 1
   trimmed.append(((q[0],q[1],q[3]-dc if bottom else q[2],q[3] if bottom else q[2]+dc),(s[0],s[1],sy if not bottom else s[3]+cut,sy+cut if not bottom else s[3])))
   trimmed.append(((q[1]-dc if right else q[0],q[1] if right else q[0]+dc,q[2] if bottom else q[2]+dc,q[3]-dc if bottom else q[3]),(s[1]-cut if right else s[0],s[1] if right else s[0]+cut,sy+cut if not bottom else sy,s[3] if not bottom else s[3]+cut)))
  parts=trimmed
 return [a.picture((x+q[0],x+q[1],y+q[2],y+q[3]),f'reference_{image}_r37.png',s) for q,s in parts if q[1]>q[0] and q[3]>q[2]]
def surface(a,w,h,x=0,y=0):
 sw,sh=911,1216;s=max((w-8)/sw,(h-8)/sh);cw=(w-8)/s;ch=(h-8)/s
 return [a.picture((x+4,x+w-4,y+4,y+h-4),'ouroboros_housing_surface_v035.png',(100+(sw-cw)/2,100+(sw+cw)/2,100+(sh-ch)/2,100+(sh+ch)/2))]
def reflection_action(w,h,name='WaterCaustics37'):
 # Small AS2 action, assembled with the existing compiler through a scratch
 # controller; a loader's parent's scale establishes the intended aperture.
 return f'''var reflection = this.createEmptyMovieClip("{name}", 900);
reflection._xscale = {w/1280*100}; reflection._yscale = {h/720*100};
reflection.enabled = false; reflection.tabEnabled = false; reflection.hitTestDisable = true;
reflection.loadMovie("Ouroboros/water_caustics_r37.swf");'''
def load_actions(mtasc,std,w,h):
 path=ROOT/'authoring/theme/ReferenceLoader37.as';target=ROOT/'authoring/generated/reference_loader_r37.swf';target.parent.mkdir(exist_ok=True)
 path.write_text('class ReferenceLoader37 { static function main(mc:MovieClip):Void {\n'+reflection_action(w,h).replace('this.','mc.')+'\n}}\n')
 compile_movie(mtasc,std,target,'ReferenceLoader37.as',True)
 # Retain the compiled class initializer and frame actions together. A unique
 # loader class per dimensions prevents class sharing across distinct assets.
 m=Movie.read(target);return [(c,d) for c,d in m.tags if c in (12,59)]
def append_reflection(m,mtasc,std,w,h):
 # Include class actions with dimension-specific class names: loaded SWFs share
 # AVM1's global class table, so one generic class would retain the first size.
 name=f'ReferenceLoader37_{round(w)}_{round(h)}';source=ROOT/'authoring/theme'/f'{name}.as';source.write_text('class '+name+' { static function main(mc:MovieClip):Void {\n'+reflection_action(w,h).replace('this.','mc.')+'\n}}\n')
 temp=ROOT/'authoring/generated'/f'{name}.swf';temp.parent.mkdir(exist_ok=True);m.write(temp);compile_movie(mtasc,std,temp,source.name)
 return Movie.read(temp)
def static_buttons(m):
 meta=button_metadata(m)
 if not meta:return
 ids={i for b in meta['buttons'] for i in b['light_surfaces']}
 for idx,(c,d) in enumerate(m.tags):
  if c!=39 or int.from_bytes(d[:2],'little') not in ids:continue
  content=[]
  for k,v in tags(d[4:]):
   if k==1:break
   depth=int.from_bytes(v[2:4] if k==70 else v[1:3],'little') if k in (26,70) else -1
   if depth==2:content.append(tag(k,v))
  assert len(content)==1
  m.tags[idx]=(39,d[:2]+struct.pack('<H',1)+b''.join(content)+tag(1)+tag(0))
def native_main(path,mtasc,std):
 m=Movie.read(path);static_buttons(m);strip_animation(m)
 # Retire both standalone ambient fog timelines from the backdrop sprite.
 for idx,(c,d) in enumerate(m.tags):
  if c==39 and int.from_bytes(d[:2],'little')==800:
   children=list(tags(d[4:]));original=next(v for k,v in children if k==26 and v[0]&2 and int.from_bytes(v[1:3],'little')==1)
   a=Art();a.next=max(int.from_bytes(v[:2],'little') for k,v in m.tags if k in DEFINITIONS)
   # Ambient clip shares the wallpaper's exact transform and remains passive.
   holder=a.id();loader=movie(a,1280,720,[]);loader=append_reflection(loader,mtasc,std,1280,720)
   actions=[tag(k,v) for k,v in loader.tags if k in (12,59)]
   body=tag(26,original)+b''.join(actions)+tag(1)+tag(0)
   m.tags[idx]=(39,d[:2]+struct.pack('<H',1)+body);break
 m.write(path)
def native_loading(path):
 m=Movie.read(path);retired=set()
 for code,data in m.tags:
  if code==77 and data.startswith(b'<OuroborosReference37 '):retired.update(map(int,re.findall(rb'\d+',data.split(b'ids=')[1])))
 m.tags=[(c,d) for c,d in m.tags if not(c==77 and d.startswith(b'<OuroborosReference37 ')) and not(c in DEFINITIONS and int.from_bytes(d[:2],'little') in retired)]
 a=Art();a.next=max(int.from_bytes(v[:2],'little') for k,v in m.tags if k in DEFINITIONS)
 models={165:surface(a,244,46,-122,-42)+frame(a,'banner',244,46,.65,-122,-42),162:surface(a,280,45,-340,55)+frame(a,'banner',280,45,.65,-340,55),1217:surface(a,443,190,-26,-36)+frame(a,'tip',443,190,.75,-26,-36)}
 replacements={}
 for cid,ids in models.items():
  old=next(d for c,d in m.tags if c==39 and int.from_bytes(d[:2],'little')==cid)
  actions=[tag(c,d) for c,d in tags(old[4:]) if c in (12,59)]
  replacements[cid]=struct.pack('<HH',cid,1)+b''.join(place(i,j+1) for j,i in enumerate(ids))+b''.join(actions)+tag(1)+tag(0)
 result=[];inserted=False
 for c,d in m.tags:
  if c==39:
   cid=int.from_bytes(d[:2],'little')
   if cid in replacements:
    if not inserted:result.extend(tags(b''.join(a.defs)));inserted=True
    d=replacements[cid]
   elif cid==1004:
    # The hand and water loops stay. Only rising mist/scattered-light layers
    # are retired; their obsolete definitions become unreachable.
    d=d[:4]+b''.join(tag(k,v) for k,v in tags(d[4:]) if not(k in (26,70) and int.from_bytes(v[2:4] if k==70 else v[1:3],'little') in (7,8)))
  result.append((c,d))
 m.tags=result;ids=[int.from_bytes(d[:2],'little') for c,d in tags(b''.join(a.defs)) if c in DEFINITIONS];m.tags.insert(0,(77,('<OuroborosReference37 ids="'+','.join(map(str,ids))+'"/>').encode()+b'\0'));m.write(path)
def build(mtasc,std):
 build_movies.ART=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink';report={}
 for edition,(base,colour) in ED.items():
  dest=ROOT/base/'Interface/Ouroboros';dest.mkdir(parents=True,exist_ok=True)
  target=dest/'water_caustics_r37.swf'
  a=Art();pic=a.picture((-640,640,-360,360),'ouroboros_water_caustics_r37.png');cid=a.id();a.defs.append(a.sprite(cid,[pic]))
  movie(a,1280,720,[named(cid,1,'LayerA',640,360),named(cid,2,'LayerB',640,360)]).write(target)
  compile_movie(mtasc,std,target,'OuroborosCausticsMovie37.as')
  m=Movie.read(target);m.tags.insert(0,(12,set_property('__OuroborosCausticColour37',colour)+b'\0'));m.write(target)
  from embed_reference_font_r37 import build as embed_font
  embed_font(dest/'fonts_reference_r37.swf')
  config=dest.parent/'fontconfig.txt'
  if config.is_file():
   text=config.read_text();line='fontlib "Interface\\Ouroboros\\fonts_reference_r37.swf"'
   if line not in text:config.write_text(line+'\n'+text)
  outputs={}
  for name,kind,w,h,fill,reflect in [('journal_panel','journal',1232,664,True,False),('journal_frame','journal',1232,664,False,False),('journal_well','well',720,480,False,False),('journal_surface','journal',1178,648,True,False),('message_panel','modal',480,300,True,False),('dialogue_choices','choices',360,200,True,False),('selection_plate','selection',324,32,False,False),('dialogue_selection','selection',324,32,False,False)]:
   a=Art();ids=(surface(a,w,h) if fill else [])+([] if name in ('journal_panel','journal_surface') else frame(a,kind,w,h,.75 if h>60 else .5));m=movie(a,w,h,[place(cid,i+1) for i,cid in enumerate(ids)])
   if reflect:m=append_reflection(m,mtasc,std,w,h)
   m.write(dest/(name+'.swf'));outputs[name]=True
  # The footer joins the same narrow metal, without adding a second frame.
  a=Art();ids=[a.picture((0,1232,0,4),'reference_journal_r37.png',(35,1620,813,818))];movie(a,1232,18,[place(i,n+1) for n,i in enumerate(ids)]).write(dest/'journal_footer.swf')
  # Journal navigation gets a frame around its real text, so new translations
  # and native data remain readable instead of loading baked text labels.
  a=Art();ids=frame(a,'tab',180,44,.65);movie(a,180,44,[place(i,n+1) for n,i in enumerate(ids)]).write(dest/'reference_tab_r37.swf')
  a=Art();movie(a,160,36,[]).write(dest/'dialogue_exit.swf')
  # Loading backdrop is rendered under Skyrim's unchanged model pass.
  a=Art();ids=surface(a,1280,720)+frame(a,'loading',1280,720,.72);m=movie(a,1280,720,[place(i,n+1) for n,i in enumerate(ids)]);m=append_reflection(m,mtasc,std,1280,720)
  loading_base=ROOT/('runtime/30-Loading-Menu' if edition=='Crimson' else base)
  (loading_base/'Interface/Ouroboros').mkdir(parents=True,exist_ok=True);m.write(loading_base/'Interface/Ouroboros/loading_backdrop_r7.swf')
  native_loading(loading_base/'Interface/loadingmenu.swf')
  # Asset namespace is merged by the installer; retain one canonical caustic
  # movie in Menu Theme and each material option.
  mainpath=ROOT/('runtime/20-Main-Menu/Interface/startmenu.swf' if edition=='Crimson' else base+'/Interface/startmenu.swf');native_main(mainpath,mtasc,std)
  compile_movie(mtasc,std,dest/'ouroboros_theme.swf','OuroborosTheme.as',True)
  report[edition]={'caustic_colour':f'#{colour:06x}','decorations':list(outputs),'native_inputs_changed':False,'model_pass_changed':False}
 out=ROOT/'docs/qa-r37';out.mkdir(parents=True,exist_ok=True);(out/'native-reference-build.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report),flush=True)
if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
