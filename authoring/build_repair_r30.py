"""Rebuild R30 presentation from approved material masters; inputs stay native."""
from pathlib import Path
import argparse,json,hashlib,shutil,struct
import build_movies,build_theme,build_fix52,backdrop_frame_r25,main_buttons_r14
from build_fix51 import compile_movie
from swf import place,Writer,nbits,rect,tag,matrix
ROOT=Path(__file__).resolve().parents[1]
EDITIONS=[('Crimson','runtime/10-Ouroboros-Inventory','runtime/15-Ouroboros-Menu-Theme','runtime/41-Ouroboros-HUD'),('Silver',*(['installer/options/material-crimson-silver']*3)),('Ultra_Silver',*(['installer/options/material-ultra-silver']*3))]
# R70 rail: original menu-vine band. Terminals: unchanged potion housing.
PIECES={'rail':(814,20,(0,814,24,44)),
        'left':(24,42,(50,210,54,334)),
        'right':(24,42,(210,50,54,334)),
        'crest':(16,20,(446,526,135,235))}
def compass(dest,potion):
 for name,(w,h,crop) in PIECES.items():
  a=build_movies.Art()
  if name=='rail':
   # R70 uses the approved menu vine at one uniform scale. Exclude the old
   # heavy stacked bevel and pendant teeth rather than repeating shrine seams.
   cid=a.picture((0,w,0,h),'ouroboros_vine_rail.png',crop)
  else:cid=a.picture((0,w,0,h),str(potion),crop)
  children=[place(cid,1)]
  if name=='crest':
   points=[(8,0),(10,6),(16,10),(12,14),(8,20),(4,14),(0,10),(6,6),(8,0)]
   bits=Writer().u(1,4).u(0,4);x,y=[v*20 for v in points[0]]
   n=nbits(x,y);bits.u(0,1).u(5,5).u(n,5).s(x,n).s(y,n).u(1,1)
   for px,py in points[1:]:
    px*=20;py*=20;dx,dy=px-x,py-y;n=max(2,nbits(dx,dy))
    bits.u(1,1).u(1,1).u(n-2,4).u(1,1).s(dx,n).s(dy,n);x,y=px,py
   bits.u(0,6);mask=a.id();a.defs.append(tag(32,struct.pack('<H',mask)+rect((0,w*20,0,h*20))+b'\x01\x00\xff\xff\xff\xff\x00'+bits.data()))
   children=[tag(26,b'\x46'+struct.pack('<HH',1,mask)+matrix()+struct.pack('<H',2)),place(cid,2)]
  build_theme.movie(a,w,h,children).write(dest/f'compass_{name}_r30.swf')

def build(mtasc,std):
 report=[]
 for edition,assets,base,hud in EDITIONS:
  build_movies.ART=ROOT/assets/'SKSE/Plugins/GridInventory_ink'
  dest=ROOT/base/'Interface/Ouroboros';build_theme.OUT=dest
  build_theme.build_engraved_assets()
  compile_movie(mtasc,std,dest/'ouroboros_theme.swf','OuroborosTheme.as',True)
  for name,w,h in [('dialogue_exit',160,36),('prompt_plate',180,36)]:
   p=dest/(name+'.swf');build_fix52.library(build_movies.Art(),'plaque',True,w,h).write(p)
   compile_movie(mtasc,std,p,'OuroborosFit52PlaqueFilled.as')
  potion=ROOT/hud/'PrismaUI/views/OuroborosHUD/assets/hud-potion-shrine-v22.png'
  compass(dest,potion)
  backdrop_frame_r25.build(edition,build_movies.ART,base)
  report.append({'edition':edition,'potion_housing_sha256':hashlib.sha256(potion.read_bytes()).hexdigest()})
  print(edition+': theme, controls, compass and outer frame rebuilt',flush=True)
 main_buttons_r14.main()
 out=ROOT/'docs/qa-repair-r30';out.mkdir(exist_ok=True)
 (out/'compiled.json').write_text(json.dumps({'revision':'R30','editions':report,'windows_built':False,'skyrim_tested':False},indent=2)+'\n')
if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
