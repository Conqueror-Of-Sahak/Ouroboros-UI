"""Validate actual R43 builder patches and locked source/assets against R42."""
from pathlib import Path
import sys,json,math,hashlib
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'authoring'))
import nordic_frame_r43 as frame
rows=[]
for kind in ('shared','control'):
 for w,h in [(1280,720),(1232,664),(480,300),(443,190),(324,32),(180,44),(56,27)]:
  name,patches,scale=frame.parts(kind,w,h,36,1.7);iw,ih=Image.open(frame.INK/name).size
  for item in patches:
   l,r,t,b=item['src'];x,z,y,v=item['dst']
   assert math.isclose((z-x)/(r-l),(v-y)/(b-t),abs_tol=1e-10),(kind,item)
   assert 0<=l<r<=iw+.001 and 0<=t<b<=ih+.001,(kind,item)
   assert -.001<=x<z<=w+.001 and -.001<=y<v<=h+.001,(kind,item)
   assert scale*3<=1,'Generated frame is enlarged at3840px'
  rows.append({'kind':kind,'box':[w,h],'patches':len(patches),'maximum_source_scale_at3840':scale*3})
report={'revision':'R43','cases':rows,'uniform_axes':True,'source_bounds_valid':True,'rectangle_corners_preserve_aspect':True,'no_frame_upsampling_at3840':True}
baseline_path=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT.parent/'r42-baseline-hashes.json'
if baseline_path.is_file():
 baseline=json.loads(baseline_path.read_text());protected=[p for p in baseline if p.startswith(('runtime/40-Slim-HUD/','runtime/41-Ouroboros-HUD/')) or '/PrismaUI/views/OuroborosHUD/' in p]
 protected+=['authoring/theme/OuroborosReferenceFitR41.as','authoring/theme/OuroborosWaterClock39.as','authoring/theme/OuroborosCausticsMovie37.as','authoring/theme/OuroborosFrameLight39.as','authoring/theme/OuroborosTitleScreen.as','authoring/theme/OuroborosMainMenu.as','authoring/theme/OuroborosEngravedLabels.as']
 for p in protected:
  assert (ROOT/p).is_file(),p
  with (ROOT/p).open('rb') as f:actual=hashlib.file_digest(f,'sha256').hexdigest()
  assert actual==baseline[p]['sha256'],p+' changed'
 report['unchanged_locked_hud_and_controller_files']=len(protected)
# Non-HUD hint resources are intentionally empty: controls and glyphs remain
# native, while clickable buttons retain their R43 perimeter artwork.
from swf import Movie
prompt_count=0
for base in ['runtime/15-Ouroboros-Menu-Theme','installer/options/material-crimson-silver','installer/options/material-ultra-silver']:
 for name in ['prompt_plate','dialogue_exit']:
  movie=Movie.read(ROOT/base/'Interface/Ouroboros'/(name+'_r43.swf'))
  assert not any(code in (2,4,6,20,21,22,26,32,35,36,37,39,70,83) for code,data in movie.tags),(base,name)
  prompt_count+=1
report['plain_hint_movies_without_artwork']=prompt_count
out=ROOT/'docs/qa-r43/frame-geometry.json' ;out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(report,indent=2)+'\n')
print('PASS:',len(rows),'uniform native frame geometries; locked files:',report.get('unchanged_locked_hud_and_controller_files','baseline not supplied'))
