"""Main-menu relief buttons, lit by the existing world-space canopy.

Use the original carved border with proportional corners and cropped rails.
Keep the wallpaper, lettering bitmap, native plate slots, input and theme code.
The embedded holder implements loadArt's existing loaded-component contract,
so the theme animates this artwork instead of loading an older frame over it.
"""
from pathlib import Path
import base64, hashlib, json, math, re, shutil, struct, zlib
from swf import Movie, bitmap_shape, matrix, place, read_matrix, solid, tag, tags
import loading_sunlight_r11 as light
import main_sunlight_r13 as main13
import ultra_sunlight_animation_r9 as old
import build_movies, control_frame_r27 as selection_frame

ROOT=Path(__file__).resolve().parents[1]
PREFIX=b'<ouroboros-main-buttons-r14>';SUFFIX=b'</ouroboros-main-buttons-r14>\0'
BUTTON_IDS=[801,29001,29002,29003]
KEYS=['continue','new_game','load','quit']
# Existing 111.2 x 128 inner art box under the unchanged native plate scales.
WIDTH=round(111.2*1.2870025634765625*20)/20
HEIGHT=round(128*.2794952392578125*20)/20
LEFT=round((124+8.4*1.2870025634765625)*20)/20
CORNER=HEIGHT*118/284;BAND=HEIGHT*.10;SOURCE_BAND=40

def metadata(movie):
 found=[json.loads(d[len(PREFIX):-len(SUFFIX)]) for c,d in movie.tags if c==77 and d.startswith(PREFIX)]
 assert len(found)<=1
 return found[0] if found else None

def strip_buttons(movie):
 meta=metadata(movie)
 if not meta:return
 ids=set(meta['definitions']);originals={int(k):base64.b64decode(v) for k,v in meta['originals'].items()}
 movie.tags=[(c,originals.get(int.from_bytes(d[:2],'little'),d) if c==39 else d)
             for c,d in movie.tags if not(c==77 and d.startswith(PREFIX))
             and not(c in light.DEFINITIONS and int.from_bytes(d[:2],'little') in ids)]

def strip_animation(movie):
 strip_buttons(movie);return main13.strip_animation(movie)

def named(cid,depth,name,m=None):
 a,b,c,d,x,y=m or [1,0,0,1,0,0]
 return tag(26,b'\x26'+struct.pack('<HH',depth,cid)+matrix(a,d,x*20,y*20,b,c)+name.encode()+b'\0')

def set_property(name,value):
 def push(s):
  data=b'\0'+s.encode()+b'\0';return b'\x96'+struct.pack('<H',len(data))+data
 val=b'\x05'+bytes([value]) if isinstance(value,bool) else b'\x07'+struct.pack('<i',value)
 return push('this')+b'\x1c'+push(name)+b'\x96'+struct.pack('<H',len(val))+val+b'\x4f'

def selector_box():
 # popArt also visits unselected preloaded selectors before loadArt has fitted
 # them. Give the empty selector the same initial box as the legacy component.
 def push(value):
  raw=b'\0'+value.encode()+b'\0' if isinstance(value,str) else b'\x07'+struct.pack('<i',value) if isinstance(value,int) else b'\x01'+struct.pack('<f',value)
  return b'\x96'+struct.pack('<H',len(raw))+raw
 values={'x':8.4+111.2*50/800,'y':128*16/200,'w':111.2*700/800,'h':128*168/200,'nativeW':324,'nativeH':32}
 return push('this')+b'\x1c'+push('__crBox')+b''.join(push(k)+push(v) for k,v in values.items())+push(len(values))+b'\x43\x4f'

def patch(art,bid,source_matrix,src,dst):
 x,y,w,h=dst;u,v,sw,sh=src;a,b,c,d,tx,ty=source_matrix
 assert b==c==0
 sx=w/sw;sy=h/sh;cid=art.id()
 light.definition(art,bitmap_shape(cid,[round(x*20),round((x+w)*20),round(y*20),round((y+h)*20)],bid,
    a*sx,d*sy,round(x*20-u*20*sx+tx*sx),round(y*20-v*20*sy+ty*sy)))
 return cid

def pieces():
 return [{'asset':name,'src':[u0,v0,u1-u0,v1-v0],'dst':[x0,y0,x1-x0,y1-y0]}
         for name,(x0,x1,y0,y1),(u0,u1,v0,v1) in selection_frame.patches((0,WIDTH,0,HEIGHT),CORNER)]

def button_config(spec):
 rows=light.state_rows(spec);buttons=[]
 for index,key in enumerate(KEYS):
  x,y=LEFT,382+54*index
  glints=[{'centre':[round(WIDTH*t*20)/20,1.8 if edge==0 else HEIGHT-1.8],
           'radii':[4.6,1.15],'phase':index*.73+t*8+edge*1.7}
          for edge in (0,1) for t in (.10,.30,.50,.70,.90)]
  glints += [{'centre':[1.8,HEIGHT*.5],'radii':[1.15,3.8],'phase':index+1.2},
             {'centre':[WIDTH-1.8,HEIGHT*.5],'radii':[1.15,3.8],'phase':index+2.7}]
  alphas=[]
  for f,row in enumerate(rows):
   for g in glints:
    sun=light.visible_sun(spec,row,x+g['centre'][0],y+g['centre'][1])
    pulse=max(0,math.cos(4*math.tau*f/spec['frameCount']+g['phase']))**6
    alphas.append(round(255*max(0,(sun-.16)/.84)**.65*pulse))
  # Conservatively omit leaves that cannot intersect this small plate at any
  # point in the loop. Retained leaves keep the exact original states.
  leaf_indices=[]
  for i in range(len(spec['leaves'])):
   off=spec['leafOffset']+i*7
   for row in rows:
    a,b,c,d,lx,ly=row[off:off+6];rx=100*(abs(a)+abs(c))+2;ry=100*(abs(b)+abs(d))+2
    if lx+rx>=x and lx-rx<=x+WIDTH and ly+ry>=y and ly-ry<=y+HEIGHT:leaf_indices.append(i);break
  buttons.append({'key':key,'x':x,'y':y,'width':WIDTH,'height':HEIGHT,'glints':glints,'leafIndices':leaf_indices,
                  'glintAlphaU8':base64.b64encode(bytes(alphas)).decode()})
 return {'revision':'R28 foreground sunlight; unchanged background','band':BAND,'sourceBand':SOURCE_BAND,
         'pieces':pieces(),'buttons':buttons,'labelCrop':[55,34,690,132],'frameAsset':selection_frame.NAME,'interiorAmbient':.76,'metalAmbient':.62,
         'statesSha256':spec['statesSha256'],'embeddedThemeContract':True,'materialOrder':['ultraSilver','silver','crimson']}

def surface(art,content,spec,material,name,button,config,shared):
 w,h=WIDTH,HEIGHT;b=BAND
 bounds=[(x,x+ww,y,y+hh) for x,y,ww,hh in (p['dst'] for p in config['pieces'])] if name=='metal' else [(b,w-b,b,h-b)]
 masks=[]
 for box in bounds:
  cid=art.id();light.definition(art,solid(cid,[round(v*20) for v in box],(255,255,255,255)));masks.append(cid)
 mask=light.sprite(art,b''.join(place(cid,i+1) for i,cid in enumerate(masks))+tag(1))
 response=dict(material[name]);response['ambient']=config['metalAmbient'] if name=='metal' else config['interiorAmbient']
 key=response['ambient']
 if key not in shared:
  fields=[]
  for field in spec['canopyFields']:
   raw=base64.b64decode(field['gray8']);minimum=math.sqrt(key)
   pixels=bytes(v for gray in raw for v in [255]+[round(255*(minimum+(1-minimum)*gray/255))]*3)
   bid=art.id();light.definition(art,tag(36,struct.pack('<HBHH',bid,5,field['width'],field['height'])+zlib.compress(pixels,9)))
   cid=art.id();light.definition(art,bitmap_shape(cid,[-20480,20480,-14080,14080],bid,80,80,-20480,-14080));fields.append(cid)
  shadow=light.gradient(art,True,[(ratio,[0,0,0,round(v*255)]) for ratio,v in spec['shadowStops']],(-100,100,-100,100),100)
  shared[key]=(fields,shadow)
 fields,shadow=shared[key]
 glint=light.gradient(art,True,[(r,[242,247,255,round(a*255)]) for r,a in spec['glintStops']],(-100,100,-100,100),100) if name=='metal' else None
 alpha=base64.b64decode(button['glintAlphaU8']);ng=len(button['glints']) if glint else 0
 leaves=button['leafIndices']
 body=[light.placement(mask,1,clip=4+len(leaves)+ng),light.placement(content,2)]
 adjusted=dict(material);adjusted[name]=response
 for f,row in enumerate(light.state_rows(spec)):
  first=f==0
  def local(m):return [*m[:4],round((m[4]-button['x'])*20)/20,round((m[5]-button['y'])*20)/20]
  for i,cid in enumerate(fields):body.append(light.placement(cid,3+i,local(row[i*6:i*6+6]),blend=3 if first else None,first=first))
  for j,i in enumerate(leaves):
   off=spec['leafOffset']+i*7;body.append(light.placement(shadow,5+j,local(row[off:off+6]),alpha=light.leaf_alpha(adjusted,name,row[off+6]),blend=3 if first else None,first=first))
  for i,g in enumerate(button['glints'] if glint else []):
   x,y=g['centre'];rx,ry=g['radii'];body.append(light.placement(glint,5+len(leaves)+i,light.transform(x,y,rx/100,ry/100),alpha=round(alpha[f*ng+i]*material['glint']),blend=8 if first else None,first=first))
  body.append(tag(1))
 return light.sprite(art,b''.join(body),spec['frameCount'])

def decorate(movie,material_name):
 strip_buttons(movie);spec=light.load_spec();config=button_config(spec);art=old._new_art(movie);shared={}
 build_movies.ART=ROOT/({'crimson':'runtime/10-Ouroboros-Inventory','silver':'installer/options/material-crimson-silver','ultraSilver':'installer/options/material-ultra-silver'}[material_name])/'SKSE/Plugins/GridInventory_ink'
 defs={int.from_bytes(d[:2],'little'):(c,d) for c,d in movie.tags if c in light.DEFINITIONS}
 canopy=light.metadata(movie);assert canopy and main13.metadata(movie)
 wallpaper=old._wallpaper_shape(movie,canopy['original_character']);bid,bm=old._bitmap_fill(wallpaper)
 originals={str(cid):base64.b64encode(defs[cid][1]).decode() for cid in BUTTON_IDS};replacements={};reports=[]
 for index,cid in enumerate(BUTTON_IDS):
  button=config['buttons'][index];children=[d for c,d in tags(defs[cid][1][4:]) if c==26]
  label_shape=defs[int.from_bytes(children[-1][3:5],'little')][1];label_bid,label_matrix=old._bitmap_fill(label_shape)
  # Original label occupies the full 800x200 art plate; crop away only old rails.
  label_source=[v for v in config['labelCrop']]
  label_matrix=[WIDTH/800*20,0,0,HEIGHT/200*20,0,0]
  label=patch(art,label_bid,label_matrix,[55/800*WIDTH,34/200*HEIGHT,690/800*WIDTH,132/200*HEIGHT],
               [(.5+(55/800-.5)*.86)*WIDTH,(.5+(34/200-.5)*.86)*HEIGHT,690/800*WIDTH*.86,132/200*HEIGHT*.86])
  interior=patch(art,bid,bm,[button['x']+BAND,button['y']+BAND,WIDTH-2*BAND,HEIGHT-2*BAND],[WIDTH*.075,BAND,WIDTH*.85,HEIGHT-2*BAND])
  inner=light.sprite(art,place(interior,1)+place(label,2)+tag(1))
  frame_ids=selection_frame.frame(art,(0,WIDTH,0,HEIGHT),CORNER)
  frame=light.sprite(art,b''.join(place(i,j+1) for j,i in enumerate(frame_ids))+tag(1))
  leather=surface(art,inner,spec,spec['materials'][material_name],'leather',button,config,shared)
  metal=surface(art,frame,spec,spec['materials'][material_name],'metal',button,config,shared)
  lit=light.sprite(art,named(leather,1,'Leather')+named(metal,2,'Frame')+tag(1))
  empty=light.sprite(art,tag(1));pressed_shape=art.id();light.definition(art,solid(pressed_shape,[round(v*20) for v in (BAND,WIDTH-BAND,BAND,HEIGHT-BAND)],(0,0,0,24)))
  pressed=light.sprite(art,place(pressed_shape,1)+tag(12,set_property('_alpha',0)+b'\0')+tag(1))
  glow=light.sprite(art,place(label,1)+tag(12,set_property('_alpha',0)+b'\0')+tag(1))
  # Public component remains 800x200, exactly as the existing theme expects.
  scale=[800/WIDTH,0,0,200/HEIGHT,0,0]
  component=light.sprite(art,named(lit,1,'Surface',scale)+named(empty,2,'Idle')+named(pressed,3,'Pressed',scale)+named(glow,4,'Glow',scale)+tag(1))
  holder=light.sprite(art,named(component,1,'art',[111.2/800,0,0,128/200,0,0])+tag(12,set_property('__crLoaded',True)+set_property('__OuroborosComponent',True)+b'\0')+tag(1))
  # Selection already has the 20% pop and letter glow. Do not load a second,
  # unrelated book border inside the new relief frame on mouse/keyboard focus.
  selector=light.sprite(art,named(empty,1,'art')+tag(12,set_property('__crLoaded',True)+selector_box()+b'\0')+tag(1))
  replacements[cid]=struct.pack('<HH',cid,1)+named(holder,1,'__OuroborosEngraved',[1,0,0,1,8.4,0])+tag(1)+tag(0)
  reports.append({'key':button['key'],'plate':cid,'holder':holder,'component':component,'light_surfaces':[leather,metal],'frame_shapes':frame_ids,'wallpaper_bitmap':bid,'label_bitmap':label_bid,'selector':selector})
 definitions=list(tags(b''.join(art.defs)));out=[];inserted=False
 for c,d in movie.tags:
  if c==39 and int.from_bytes(d[:2],'little') in replacements:
   if not inserted:out.extend(definitions);inserted=True
   d=replacements[int.from_bytes(d[:2],'little')]
  if c==0:
   meta={'material':material_name,'definitions':[int.from_bytes(d[:2],'little') for c,d in definitions],'originals':originals,'buttons':reports,'states_sha256':spec['statesSha256'],'source_frame_bitmap_reused':False,'restored_frame_asset':selection_frame.NAME,'native_theme_unchanged':True}
   out.append((77,PREFIX+json.dumps(meta,separators=(',',':')).encode()+SUFFIX))
  out.append((c,d))
 movie.tags=out;return meta,config

def animate_main(movie,base_rgb,material_name='silver'):
 strip_buttons(movie);result=main13.animate_main(movie,base_rgb,material_name);result['buttons']=decorate(movie,material_name)[0];return result

def register_preview_button_assets():
 """Ship and register the exact native letter plates used by the compositor.

 The browser asset() resolver only reads embedded DATA.assets. Files existing
 elsewhere in the source kit do not make an unregistered name loadable.
 """
 folder=ROOT/'PC-Preview';report={}
 editions={'Ultra_Silver':'installer/options/material-ultra-silver',
           'Silver':'installer/options/material-crimson-silver',
           'Crimson':'runtime/10-Ouroboros-Inventory'}
 for edition,source in editions.items():
  page=folder/f'Ouroboros_{edition}_Fix62_PC_Preview.html';text=page.read_text()
  match=re.search(r'(<script id="embedded" type="application/json">)(.*?)(</script>)',text,re.S)
  if not match:raise ValueError(f'Missing preview asset manifest: {page.name}')
  data=json.loads(match[2]);registered=[]
  for key in KEYS:
   name=f'ouroboros_main_button_{key}_pc.png';src=ROOT/source/'SKSE/Plugins/GridInventory_ink'/name
   raw=src.read_bytes();digest=hashlib.sha256(raw).hexdigest()
   target=folder/'preview-assets'/f'button-r15-{digest[:24]}.png'
   target.parent.mkdir(parents=True,exist_ok=True)
   if not target.exists() or target.read_bytes()!=raw:shutil.copyfile(src,target)
   data['assets'][name]=target.relative_to(folder).as_posix();registered.append(name)
  data['previewBuild']['buttonAssetRevision']='R15'
  payload=json.dumps(data,separators=(',',':')).replace('</','<\\/')
  page.write_text(text[:match.start(2)]+payload+text[match.end(2):])
  report[edition]=registered
 return report

def main():
 report={}
 for edition,name in main13.EDITIONS.items():
  p=ROOT/name;movie=Movie.read(p);meta,config=decorate(movie,edition);movie.write(p)
  report[edition]={'buttons':meta['buttons'],'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
 (ROOT/'PC-Preview/main-buttons-config-r14.js').write_text('/* Shared native and preview button geometry and glint states. */\nwindow.OuroborosMainButtonsConfigR14='+json.dumps(config,separators=(',',':'))+';\n')
 register_preview_button_assets()
 (ROOT/'authoring/MAIN-BUTTONS-R14-BUILD.json').write_text(json.dumps(report,indent=2)+'\n')
 print(json.dumps({'editions':list(report),'buttons_per_edition':4,'same_canopy_as_fog':True,'original_theme_and_inputs':True}))

if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
