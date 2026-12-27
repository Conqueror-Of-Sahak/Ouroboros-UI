"""Decode shipped SWFs, check the moving lighting and preserve unrelated UI."""
from pathlib import Path
import argparse,base64,hashlib,json,math,struct,sys,zlib
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'authoring'))
from swf import Bits,Movie,read_matrix,read_rect,tags
import dynamic_sunlight_r10 as light
import ultra_sunlight_animation_r9 as previous
from check_loading_presentation_r9 import wallpaper_presentation,assert_source_pixels,bitmap,assert_ultra_main_scope
from check_frame_light_animation_r9 import marker_sets_true

EDITIONS={
 'crimson':('runtime/20-Main-Menu/Interface/startmenu.swf','runtime/30-Loading-Menu/Interface/Ouroboros/loading_backdrop_r7.swf','ouroboros_loading_main_crimson_r7.png'),
 'silver':('installer/options/material-crimson-silver/Interface/startmenu.swf','installer/options/material-crimson-silver/Interface/Ouroboros/loading_backdrop_r7.swf','ouroboros_loading_main_nologo_r7.png'),
 'ultraSilver':('installer/options/material-ultra-silver/Interface/startmenu.swf','installer/options/material-ultra-silver/Interface/Ouroboros/loading_backdrop_r7.swf','ouroboros_loading_main_ultra-silver_r7.png')}


def placement(data):
 flags,extra=data[:2];o=4;result={'depth':int.from_bytes(data[2:4],'little')}
 assert extra in (0,2) and flags&~(1|2|4|8|64)==0
 if flags&2:result['character']=int.from_bytes(data[o:o+2],'little');o+=2
 if flags&4:
  result['matrix'],n=read_matrix(data[o:]);o+=n
 if flags&8:
  b=Bits(data[o:]);add,mult,n=b.u(1),b.u(1),b.u(4)
  result['multiply']=[b.s(n) for _ in range(4)] if mult else [256]*4
  result['add']=[b.s(n) for _ in range(4)] if add else [0]*4;o+=b.offset
 if flags&64:result['clip']=int.from_bytes(data[o:o+2],'little');o+=2
 if extra&2:result['blend']=data[o];o+=1
 assert o==len(data)
 return result


def gradient(data):
 _,n=read_rect(data[2:]);o=2+n
 assert data[o]==1;o+=1;kind=data[o];o+=1;assert kind in (0x10,0x12)
 transform,n=read_matrix(data[o:]);o+=n;count=data[o]&15;o+=1
 stops=[(data[o+i*5],list(data[o+i*5+1:o+i*5+5])) for i in range(count)]
 return kind,transform,stops


def validate(baseline=None):
 spec=light.load_spec();rows=light.state_rows(spec);material_names=set(EDITIONS)
 assert set(spec['materials'])==material_names and spec['centreSpill']
 assert spec['frameCount']==1200 and spec['durationSeconds']==40 and spec['fps']==30
 assert len(rows)==1200 and all(len(r)==spec['stride'] for r in rows)
 assert all(m['metal']['sun']==1 for m in spec['materials'].values()),'Sunlight must retain full strength'
 assert all(m['leather']['ambient']<m['leather']['sun'] for m in spec['materials'].values())
 assert max(r[4] for r in rows)-min(r[4] for r in rows)>900,'Sunlight must travel, not just pulse'
 assert max(abs(a-b) for a,b in zip(rows[0][:6],rows[-1][:6]))<4,'Loop boundary must be continuous'
 assert len({tuple(r[6:12]) for r in rows})>1100,'Foliage shadow transforms must actually move'
 assert all(x<40 or x>=1240 or y<40 or y>=680 for x,y in (g['centre'] for g in spec['glints']))
 js=(ROOT/'PC-Preview/dynamic-sunlight-spec-r10.js').read_text()
 assert json.loads(js.split('window.OuroborosSunlightSpecR10=',1)[1].strip().removesuffix(';'))==spec
 report={'result':'passed','editions':{},'native_game_executed':False,'native_4k_texture':False}
 for edition,(main_path,load_path,source) in EDITIONS.items():
  entries={}
  for role,relative in [('main',main_path),('loading',load_path)]:
   movie=Movie.read(ROOT/relative);meta=light.metadata(movie)
   assert meta and meta['material']==edition and meta['role']==role and meta['states_sha256']==spec['statesSha256']
   ids=[int.from_bytes(d[:2],'little') for c,d in movie.tags if c in light.DEFINITIONS]
   assert len(ids)==len(set(ids)),'Duplicate definition IDs'
   definitions={int.from_bytes(d[:2],'little'):(c,d) for c,d in movie.tags if c in light.DEFINITIONS}
   assert all(definitions[i][0]!=36 for i in meta['definitions']),'Lighting must not duplicate source textures'
   animated=[d for i,(c,d) in definitions.items() if i in meta['definitions'] and c==39 and int.from_bytes(d[2:4],'little')==1200]
   assert len(animated)==2,'Exactly two independently clipped material surfaces'
   for index,data in enumerate(animated):
    surface='leather' if index==0 else 'metal';state={};f=0
    for code,payload in tags(data[4:]):
     if code==70:
      p=placement(payload);state.setdefault(p['depth'],{}).update(p)
     elif code==1:
      row=rows[f];assert state[1]['clip']==3+len(spec['leaves'])+(len(spec['glints']) if surface=='metal' else 0)
      assert state[2]['matrix']==[1,0,0,1,0,0] and state[2]['multiply']==[256]*4,'Material texture must stay fixed and unfiltered'
      expected=list(row[:4])+[round(row[4]*20),round(row[5]*20)]
      assert state[3]['matrix']==expected and state[3]['blend']==3
      shade=definitions[state[3]['character']][1];kind,_,stops=gradient(shade)
      assert kind==0x10 and max(s[1][0] for s in stops)==255,'Sunlight gradient must reach undimmed white'
      response=spec['materials'][edition][surface]
      expected_stops=[(ratio,[round(255*(response['ambient']+(response['sun']-response['ambient'])*strength))]*3+[255]) for ratio,strength in spec['sunStops']]
      assert stops==expected_stops,'Native shade and sunlight must match preview exactly'
      for i in range(len(spec['leaves'])):
       p=state[4+i];offset=6+7*i
       expected=list(row[offset:offset+4])+[round(row[offset+4]*20),round(row[offset+5]*20)]
       assert p['matrix']==expected and p['blend']==3
       expected_alpha=round(light.leaf_alpha(spec['materials'][edition],surface,row[offset+6])*256/255)
       assert p['multiply'][3]==expected_alpha
      if surface=='metal':
       for i in range(len(spec['glints'])):
        p=state[4+len(spec['leaves'])+i]
        a=round(row[spec['glintOffset']+i]*spec['materials'][edition]['glint'])
        assert p['blend']==8 and p['multiply'][3]==round(a*256/255)
      f+=1
     else:assert code==0
    assert f==1200
   if role=='loading':
    actions=[d for c,d in movie.tags if c==12]
    assert actions.count(previous.marker_action())==1;marker_sets_true(previous.marker_action())
   stripped=Movie(movie.version,movie.header,list(movie.tags));light.strip_animation(stripped)
   _,_,_,bid=wallpaper_presentation(stripped,main_menu=role=='main')
   if role=='loading' or edition=='ultraSilver':assert_source_pixels(bitmap(stripped,bid),ROOT/'authoring/approved-art-source'/source)
   if baseline and edition!='ultraSilver':
    old=Movie.read(baseline/relative);previous.strip_animation(old)
    assert stripped.header==old.header and stripped.tags==old.tags,(edition,role,'unrelated movie content changed')
   elif baseline:
    old=Movie.read(baseline/relative);previous.strip_animation(old)
    if role=='main':assert_ultra_main_scope(old,stripped,bid)
    else:
     assert old.header==stripped.header and len(old.tags)==len(stripped.tags)
     for (a,b),(c,d) in zip(old.tags,stripped.tags):
      assert a==c
      if a!=36:assert b==d,'Ultra loading geometry changed'
   again=Movie(movie.version,movie.header,list(movie.tags))
   light.animate(again,meta['base_rgb'],role,edition)
   assert again.tags==movie.tags and again.header==movie.header,'Rebuild must be idempotent'
   entries[role]={'frames_per_surface':1200,'static_masks':2,'full_sun_strength':True,'moving_shadows':True,'stationary_texture':True,'leather_spill':True,'centre_has_no_glints':True,'idempotent_rebuild':True,'sha256':hashlib.sha256((ROOT/relative).read_bytes()).hexdigest()}
  report['editions'][edition]=entries
 if baseline:
  for name in ['native/GridInventory/src/ui/OuroborosLoadingBackdrop.cpp','native/GridInventory/src/main.cpp','native/GridInventory/src/ui/UIRoot.cpp','native/GridInventory/src/ui/UIRoot.h','native/GridInventory/src/ui/OuroborosMenuController.cpp']:
   assert (ROOT/name).read_bytes()==(baseline/name).read_bytes(),name
  report['native_model_input_and_playback_unchanged']=True
 return report


if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--baseline',type=Path);p.add_argument('--report',type=Path);args=p.parse_args()
 report=validate(args.baseline)
 if args.report:args.report.parent.mkdir(parents=True,exist_ok=True);args.report.write_text(json.dumps(report,indent=2)+'\n')
 print('PASS: six compiled movies; full-strength moving sunlight, moving foliage shadows, faint leather spill, stationary texture, two masks, unchanged model/input hooks, baseline preservation and idempotent rebuilds.')
