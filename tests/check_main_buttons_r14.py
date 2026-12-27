"""Inspect delivered SWF bytes and preserve the exact R13 menu/input baseline."""
from pathlib import Path
import argparse,base64,hashlib,json,math,struct,sys
ROOT=Path(__file__).resolve().parents[1];sys.path[:0]=[str(ROOT/'authoring'),str(ROOT/'tests')]
from swf import Movie,tags,read_matrix,read_rect
import main_buttons_r14 as button
import main_sunlight_r13 as main13
import loading_sunlight_r11 as light
from check_dynamic_sunlight_r10 import placement
from check_main_sunlight_r13 import save_bitmap
from PIL import Image

def save_verified_bitmap(movie,cid,path):
 temp=path.with_suffix('.writing.png');save_bitmap(movie,cid,temp)
 with Image.open(temp) as image:image.load()
 temp.replace(path)

def children(defs,cid):return list(tags(defs[cid][1][4:]))
def names(defs,cid):
 out={}
 for c,d in children(defs,cid):
  if c==26 and d[0]&32:
   m,n=read_matrix(d[5:]);out[d[5+n:-1].decode()]={'character':int.from_bytes(d[3:5],'little'),'matrix':m}
 return out

def initialise(raw):
 stack=[];target={};offset=0
 while offset<len(raw):
  op=raw[offset];offset+=1
  if op==0:break
  data=b''
  if op>=128:n=int.from_bytes(raw[offset:offset+2],'little');offset+=2;data=raw[offset:offset+n];offset+=n
  if op==0x96:
   kind=data[0]
   stack.append(data[1:-1].decode() if kind==0 else struct.unpack('<f',data[1:])[0] if kind==1 else bool(data[1]) if kind==5 else struct.unpack('<i',data[1:])[0])
  elif op==0x1c:assert stack.pop()=='this';stack.append(target)
  elif op==0x43:
   count=stack.pop();obj={}
   for _ in range(count):v=stack.pop();k=stack.pop();obj[k]=v
   stack.append(obj)
  elif op==0x4f:v=stack.pop();k=stack.pop();obj=stack.pop();obj[k]=v
  else:raise AssertionError(('Unexpected initialization opcode',op))
 assert not stack
 return target

def run(baseline,out):
 out.mkdir(parents=True,exist_ok=True);spec=light.load_spec();rows=light.state_rows(spec);config=button.button_config(spec)
 report={'result':'passed','skyrim_executed':False,'editions':{}}
 hashes=json.loads((baseline/'source-hashes.json').read_text());unchanged=0
 for name,digest in hashes.items():
  if name.startswith(('runtime/','installer/options/','native/')) and not name.startswith('runtime/00-Documentation/') and name not in main13.EDITIONS.values():
   assert hashlib.sha256((ROOT/name).read_bytes()).hexdigest()==digest,name;unchanged+=1
 for edition,path in main13.EDITIONS.items():
  movie=Movie.read(ROOT/path);meta=button.metadata(movie);assert meta and meta['states_sha256']==spec['statesSha256']
  defs={int.from_bytes(d[:2],'little'):(c,d) for c,d in movie.tags if c in light.DEFINITIONS}
  assert len(defs)==sum(c in light.DEFINITIONS for c,d in movie.tags),'Duplicate symbol IDs'
  old=Movie.read(baseline/path);stripped=Movie(movie.version,movie.header,list(movie.tags));button.strip_buttons(stripped)
  assert old.header==stripped.header and old.tags==stripped.tags,'Changes escaped the four decorative plate symbols'
  repeat=Movie(movie.version,movie.header,list(movie.tags));button.decorate(repeat,edition);assert repeat.tags==movie.tags,'Rebuild is not idempotent'
  for index,b in enumerate(meta['buttons']):
   conf=config['buttons'][index];n=names(defs,b['plate']);assert set(n)=={'__OuroborosEngraved','__OuroborosBookSelect'}
   assert n['__OuroborosEngraved']['character']==b['holder'] and n['__OuroborosEngraved']['matrix']==[1,0,0,1,168,0]
   holder=names(defs,b['holder']);assert holder['art']['character']==b['component']
   actions=b''.join(d for c,d in children(defs,b['holder']) if c==12);assert initialise(actions)['__crLoaded'] is True
   assert set(names(defs,b['component']))=={'Surface','Idle','Pressed','Glow'}
   selector=initialise(b''.join(d for c,d in children(defs,b['selector']) if c==12));assert selector['__crLoaded'] is True
   assert set(selector['__crBox'])=={'x','y','w','h','nativeW','nativeH'} and abs(selector['__crBox']['w']-97.3)<.0001
   for cid,piece in zip(b['frame_shapes'],config['pieces']):
    data=defs[cid][1];bounds,n=read_rect(data[2:]);assert data[2+n:4+n]==b'\x01\x41'
    assert int.from_bytes(data[4+n:6+n],'little')==b['wallpaper_bitmap'],'Frame must reuse actual main-menu bitmap'
    x,y,w,h=piece['dst'];assert bounds==[round(x*20),round((x+w)*20),round(y*20),round((y+h)*20)]
   for s,cid in zip(['leather','metal'],b['light_surfaces']):
    assert int.from_bytes(defs[cid][1][2:4],'little')==360;current={};f=0
    for c,d in children(defs,cid):
     if c==70:
      p=placement(d);current.setdefault(p['depth'],{}).update(p)
     elif c==1:
      row=rows[f]
      for i in range(2):
       p=current[3+i];o=i*6;assert p['blend']==3
       assert p['matrix']==list(row[o:o+4])+[round((row[o+4]-conf['x'])*20),round((row[o+5]-conf['y'])*20)]
      for j,i in enumerate(conf['leafIndices']):
       o=spec['leafOffset']+i*7;assert current[5+j]['matrix']==list(row[o:o+4])+[round((row[o+4]-conf['x'])*20),round((row[o+5]-conf['y'])*20)]
      for i in set(range(len(spec['leaves'])))-set(conf['leafIndices']):
       o=spec['leafOffset']+i*7;a,b0,c0,d0,x,y=row[o:o+6];rx=100*(abs(a)+abs(c0))+2;ry=100*(abs(b0)+abs(d0))+2
       assert x+rx<conf['x'] or x-rx>conf['x']+conf['width'] or y+ry<conf['y'] or y-ry>conf['y']+conf['height']
      if s=='metal':
       alphas=base64.b64decode(conf['glintAlphaU8']);ng=len(conf['glints'])
       for i in range(ng):
        p=current[5+len(conf['leafIndices'])+i];expected=round(round(alphas[f*ng+i]*spec['materials'][edition]['glint'])*256/255)
        assert p['blend']==8 and p['multiply'][3]==expected
      f+=1
    assert f==360
   save_verified_bitmap(movie,b['label_bitmap'],out/f'{edition}-{conf["key"]}-label.png')
  save_verified_bitmap(movie,meta['buttons'][0]['wallpaper_bitmap'],out/f'{edition}-main-source.png')
  report['editions'][edition]={'plates_checked':4,'light_surfaces':8,'frames_per_surface':360,'button_glints':48,'world_space_canopy_matches_backdrop':True,'same_frame_bitmap':True,'loaded_theme_contract':True,'all_original_navigation_and_R13_fog_byte_exact':True,'idempotent_rebuild':True}
 report['other_native_runtime_files_byte_identical']=unchanged
 (out/'native-checks.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--baseline',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();run(a.baseline,a.output)
