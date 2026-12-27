"""Decode the shipped main-menu timelines and compare the R12 source baseline."""
from pathlib import Path
import argparse,base64,hashlib,json,struct,sys,zlib
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'authoring'))
from swf import Movie,tags
import main_sunlight_r13 as main
import loading_sunlight_r11 as light
import ultra_sunlight_animation_r9 as old
from check_dynamic_sunlight_r10 import placement
from check_loading_presentation_r9 import wallpaper_presentation,bitmap,parse_placement,assert_source_pixels

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def definitions(m):return {int.from_bytes(d[:2],'little'):(c,d) for c,d in m.tags if c in light.DEFINITIONS}
def save_bitmap(m,cid,path):
 d=bitmap(m,cid);w,h=struct.unpack('<HH',d[3:7]);a=np.frombuffer(zlib.decompress(d[7:]),dtype='uint8').reshape(h,w,4);rgb=np.rint(a[:,:,1:].astype(float)*255/np.maximum(a[:,:,:1],1)).clip(0,255).astype('uint8');Image.fromarray(np.concatenate([rgb,a[:,:,:1]],axis=2)).save(path)
def run(baseline,out):
 out.mkdir(parents=True,exist_ok=True);spec=light.load_spec();rows=light.state_rows(spec);report={'result':'passed','editions':{},'skyrim_executed':False};unchanged=0
 for name,value in json.loads((baseline/'source-hashes.json').read_text()).items():
  if name.startswith(('runtime/','installer/options/','native/')) and not name.startswith('runtime/00-Documentation/') and name not in main.EDITIONS.values():assert sha(ROOT/name)==value,name;unchanged+=1
 for edition,name in main.EDITIONS.items():
  movie=Movie.read(ROOT/name);meta=main.metadata(movie);canopy=light.metadata(movie);defs=definitions(movie)
  assert len(defs)==sum(c in light.DEFINITIONS for c,d in movie.tags)
  assert meta['states_sha256']==canopy['states_sha256']==spec['statesSha256'] and canopy['duration_seconds']==12
  assert len(spec['glints'])==60 and 'sunStops' not in spec
  header=defs[800][1];extra=[placement(d) for c,d in tags(header[4:]) if c==70];assert len(extra)==1 and extra[0]['blend']==8
  assert extra[0]['character']==meta['isolated_sprite']
  isolated=defs[meta['isolated_sprite']][1];assert int.from_bytes(isolated[2:4],'little')==1
  isolate_place=next(placement(d) for c,d in tags(isolated[4:]) if c==70);assert isolate_place['blend']==2 and isolate_place['character']==meta['receiver_sprite']
  receiver=defs[meta['receiver_sprite']][1];assert int.from_bytes(receiver[2:4],'little')==1
  receiver_places=[placement(d) for c,d in tags(receiver[4:]) if c==70]
  assert receiver_places[0]['clip']==5 and receiver_places[-1]['blend']==3 and receiver_places[-1]['character']==meta['light_sprite']
  for i,fog_id in enumerate(meta['fog_sprites']):
   assert receiver_places[2+i]['character']==fog_id and receiver_places[2+i]['multiply']==[round(main.CONFIG['scatterRGB']*256)]*3+[256]
   fog=defs[fog_id][1];assert int.from_bytes(fog[2:4],'little')==[660,930][i]
  field=defs[meta['light_sprite']][1];assert int.from_bytes(field[2:4],'little')==360
  current={};f=0
  for c,d in tags(field[4:]):
   if c==70:
    p=placement(d);current.setdefault(p['depth'],{}).update(p)
   elif c==1:
    row=rows[f]
    for plane in range(2):
     p=current[3+plane];off=plane*6
     assert p['blend']==3 and p['matrix']==list(row[off:off+4])+[round(row[off+4]*20),round(row[off+5]*20)]
     if f==0:
      bid,_=old._bitmap_fill(defs[p['character']][1]);raw=base64.b64decode(spec['canopyFields'][plane]['gray8']);assert zlib.decompress(defs[bid][1][7:])==bytes(v for a in raw for v in [255,a,a,a])
    for i in range(len(spec['leaves'])):
     p=current[5+i];off=spec['leafOffset']+i*7
     assert p['matrix']==list(row[off:off+4])+[round(row[off+4]*20),round(row[off+5]*20)] and p['multiply'][3]==round(224*256/255)
    f+=1
  assert f==360
  stripped=Movie(movie.version,movie.header,list(movie.tags));main.strip_animation(stripped)
  original=Movie.read(baseline/name);main.strip_animation(original)
  assert original.header==stripped.header and original.tags==stripped.tags,'Original controls, material, artwork or fog changed'
  repeat=Movie(movie.version,movie.header,list(movie.tags));main.animate_main(repeat,canopy['base_rgb'],edition);assert repeat.tags==movie.tags,'Rebuild not idempotent'
  _,_,_,bid=wallpaper_presentation(stripped,main_menu=True);save_bitmap(stripped,bid,out/(edition+'-main-source.png'))
  fog=defs[meta['fog_sprites'][0]][1];fog_shape=next(parse_placement(d)['character'] for c,d in tags(fog[4:]) if c==26);fog_bitmap,_=old._bitmap_fill(defs[fog_shape][1])
  source=ROOT/'authoring/approved-art-source'/main.MIST_ASSET
  assert_source_pixels(defs[fog_bitmap][1],source)
  report['editions'][edition]={'light_frames_checked':360,'same_light_states_as_loading':True,'glints':60,'original_navigation_and_mist_exact':True,'independent_fog_periods':[22,31],'spatial_fog_receiver':True,'idempotent_rebuild':True}
 report['other_native_and_runtime_files_unchanged']=unchanged
 (out/'native-checks.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--baseline',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();run(a.baseline,a.output)
