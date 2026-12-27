"""R11 canopy light on the main menu, including spatially lit drifting fog.

A black-backed fog receiver is composited additively. Two multiplied canopy
fields and leaf shadows modulate its actual fog pixels. The original 22/31 s
fog clips stay independent of the 12 s light clip; no fog bitmap is altered.
Uses normal/layer/multiply/add blends, no alpha/erase masks or script callbacks.
"""
from pathlib import Path
import base64,hashlib,json,struct,zlib
from swf import Movie,tag,tags,shape,solid,matrix,read_matrix
import loading_sunlight_r11 as light
import ultra_sunlight_animation_r9 as old
from mainmenu_art50 import MIST_LAYERS,MIST_ASSET
ROOT=Path(__file__).resolve().parents[1]
PREFIX=b'<ouroboros-main-fog-light-r13>';SUFFIX=b'</ouroboros-main-fog-light-r13>\0'
CONFIG={'revision':'R13 main canopy and fog light','fogAsset':MIST_ASSET,'fogLayers':list(MIST_LAYERS),
        'scatterRGB':2.6015625,'leafOpacity':224/255,'canopyRevision':'R11','lightSeconds':12,
        'fogSeconds':[22,31],'sameLightAsLoading':True,'blendModes':[1,2,3,8]}
EDITIONS={'crimson':'runtime/20-Main-Menu/Interface/startmenu.swf',
          'silver':'installer/options/material-crimson-silver/Interface/startmenu.swf',
          'ultraSilver':'installer/options/material-ultra-silver/Interface/startmenu.swf'}

def metadata(movie):
 found=[json.loads(d[len(PREFIX):-len(SUFFIX)]) for c,d in movie.tags if c==77 and d.startswith(PREFIX)]
 assert len(found)<=1
 return found[0] if found else None

def strip_animation(movie):
 meta=metadata(movie)
 if meta:
  ids=set(meta['definitions']);out=[]
  for c,d in movie.tags:
   if c==77 and d.startswith(PREFIX):continue
   if c in light.DEFINITIONS and int.from_bytes(d[:2],'little') in ids:continue
   if c==39 and int.from_bytes(d[:2],'little')==800:
    d=d[:4]+b''.join(tag(k,v) for k,v in tags(d[4:]) if not(k==70 and int.from_bytes(v[2:4],'little')==meta['depth']))
   out.append((c,d))
  movie.tags=out
 light.strip_animation(movie)
 return meta

def light_field(art,spec):
 # This opaque field runs separately, so looping it never restarts the mist.
 white=art.id();light.definition(art,solid(white,[0,25600,0,14400],(255,255,255,255)))
 fields=[]
 for field in spec['canopyFields']:
  pixels=bytes(v for gray in base64.b64decode(field['gray8']) for v in [255,gray,gray,gray])
  bid=art.id();light.definition(art,tag(36,struct.pack('<HBHH',bid,5,field['width'],field['height'])+zlib.compress(pixels,9)))
  cid=art.id();light.definition(art,shape(cid,[-20480,20480,-14080,14080],b'\x41'+struct.pack('<H',bid)+matrix(80,80,-20480,-14080)));fields.append(cid)
 shadow=light.gradient(art,True,[(ratio,[0,0,0,round(v*255)]) for ratio,v in spec['shadowStops']],(-100,100,-100,100),100)
 body=[light.placement(white,1,clip=4+len(spec['leaves'])),light.placement(white,2)]
 for frame,row in enumerate(light.state_rows(spec)):
  first=frame==0
  for i,cid in enumerate(fields):body.append(light.placement(cid,3+i,row[i*6:i*6+6],blend=3 if first else None,first=first))
  for i in range(len(spec['leaves'])):
   off=spec['leafOffset']+i*7;body.append(light.placement(shadow,5+i,row[off:off+6],alpha=224,blend=3 if first else None,first=first))
  body.append(tag(1))
 return light.sprite(art,b''.join(body),spec['frameCount'])

def fog_receiver(art,spec,fog_ids):
 black=art.id();light.definition(art,solid(black,[0,25600,0,14400],(0,0,0,255)))
 mask=art.id();light.definition(art,solid(mask,[0,25600,0,14400],(255,255,255,255)))
 projection=light_field(art,spec)
 body=light.placement(mask,1,clip=5)+light.placement(black,2)
 for i,cid in enumerate(fog_ids):body+=light.placement(cid,3+i,rgb=CONFIG['scatterRGB'])
 body+=light.placement(projection,5,blend=3)+tag(1)
 receiver=light.sprite(art,body)
 isolated=light.sprite(art,light.placement(receiver,1,blend=2)+tag(1))
 return isolated,receiver,projection

def animate_main(movie,base_rgb,material_name='silver'):
 strip_animation(movie)
 main=light.animate_main(movie,base_rgb,material_name)
 host=next(d for c,d in movie.tags if c==39 and int.from_bytes(d[:2],'little')==800)
 placements=[d for c,d in tags(host[4:]) if c==26 and d[0]&2]
 assert [int.from_bytes(d[1:3],'little') for d in placements]==[1,2,3]
 assert all(d[0]==6 and d[5:]==placements[0][5:] for d in placements)
 fog_ids=[int.from_bytes(d[3:5],'little') for d in placements[1:]]
 spec=light.load_spec();art=old._new_art(movie);isolated,receiver,projection=fog_receiver(art,spec,fog_ids)
 a,b,c,d,x,y=read_matrix(placements[0][5:])[0]
 placement=light.placement(isolated,4,[a,b,c,d,x/20,y/20],blend=8)
 definitions=list(tags(b''.join(art.defs)));out=[]
 meta={'material':material_name,'depth':4,'definitions':[int.from_bytes(d[:2],'little') for c,d in definitions],
       'isolated_sprite':isolated,'receiver_sprite':receiver,'light_sprite':projection,'fog_sprites':fog_ids,
       'states_sha256':spec['statesSha256'],'scatter_rgb':CONFIG['scatterRGB'],'light_frames':360,
       'fog_timelines_preserved':True,'independent_fog_clocks':True,'original_texture_pixels_preserved':True,
       'navigation_unchanged':True,'spatial_light_not_whole_fog_pulse':True}
 for c,d in movie.tags:
  if c==39 and int.from_bytes(d[:2],'little')==800:
   out.extend(definitions);children=[]
   for k,v in tags(d[4:]):
    if k==1:children.append(placement)
    children.append(tag(k,v))
   d=d[:4]+b''.join(children)
  if c==0:out.append((77,PREFIX+json.dumps(meta,separators=(',',':')).encode()+SUFFIX))
  out.append((c,d))
 movie.tags=out
 return {'canopy':main,'fog':meta}

def main():
 report={}
 for edition,name in EDITIONS.items():
  path=ROOT/name;movie=Movie.read(path)
  report[edition]=animate_main(movie,1 if edition=='ultraSilver' else round(.62*256)/256,edition);movie.write(path)
  report[edition]['sha256']=hashlib.sha256(path.read_bytes()).hexdigest()
 (ROOT/'PC-Preview/main-sunlight-config-r13.js').write_text('/* Native and preview main-menu fog parameters. */\nwindow.OuroborosMainSunlightConfigR13='+json.dumps(CONFIG,separators=(',',':'))+';\n')
 (ROOT/'authoring/MAIN-SUNLIGHT-R13-BUILD.json').write_text(json.dumps(report,indent=2)+'\n')
 print(json.dumps({'editions':list(report),'light_seconds':12,'fog_seconds':[22,31],'spatial_fog_light':True}))
if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
