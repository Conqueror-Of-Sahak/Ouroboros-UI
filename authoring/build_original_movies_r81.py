#!/usr/bin/env python3
"""Compile R81 whole-image assets and current AS2 controllers; no old generators."""
from pathlib import Path
import argparse,json,subprocess,sys
from build_movies import Art
from build_book_cover_backgrounds import movie,finish_exports,compile_movie
R=Path(__file__).resolve().parents[1]
OUT=R/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'
def library(target,items):
 art=Art();exports=[]
 for name,key in items:
  a=DATA['assets'][key];w,h=a['size'];shape=art.picture((0,w,0,h),a['asset']);cid=art.id();art.defs.append(art.sprite(cid,[shape]));exports.append((cid,name))
 finish_exports(art,exports);target.parent.mkdir(parents=True,exist_ok=True);movie(art,1672,941).write(target)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--mtasc',type=Path,required=True);p.add_argument('--std',type=Path,required=True);a=p.parse_args()
 DATA=json.loads((R/'authoring/original-assets-r81.json').read_text())
 library(OUT/'r81/menu-assets.swf',[('OuterWhole81','menu-frame'),('MenuLeather81','menu-leather')])
 library(OUT/'r81/menu-material.swf',[('ConceptAtlas','menu-leather')])
 for key in DATA['assets']:
  if key.startswith('quest-') and key!='quest-book':library(OUT/f'r81/{key}.swf',[('Original81',key)])
 # Existing standalone auxiliary frame artwork is used only by small dialogs,
 # not by the five approved menu shells. No retired outer-frame bitmap embeds.
 art=Art();exports=[]
 plain=[[360,154,3120,300],[360,1699,3120,300],[60,454,300,1245],[3480,454,300,1245],[60,154,300,300],[3480,154,300,300],[60,1699,300,300],[3480,1699,300,300]]
 message=[[213,9,1245,200],[213,731,1245,200],[13,209,200,522],[1458,209,200,522],[13,9,200,200],[1458,9,200,200],[13,731,200,200],[1458,731,200,200]]
 for style,name,regions,sizes in [('Plain','r77/frame-inner.png',plain,[[1404,100],[1404,100],[100,646],[100,646]]+[[100,100]]*4),('Message','r77/frame-message.png',message,[[1132,250],[1132,250],[250,425],[250,425]]+[[260,250]]*4)]:
  for i,((x,y,w,h),(ow,oh)) in enumerate(zip(regions,sizes)):
   shape=art.picture((0,ow,0,oh),name,(x,x+w,y,y+h));cid=art.id();art.defs.append(art.sprite(cid,[shape]));exports.append((cid,style+str(i)))
 finish_exports(art,exports);movie(art,1672,941).write(OUT/'r81/auxiliary-chrome.swf')
 target=OUT/'book-covers/ash-silver.swf';library(target,[('Material','menu-leather')])
 entry=R/'authoring/theme/OuroborosMaterial81.as'
 entry.write_text('class OuroborosMaterial81 {static function main(mc:MovieClip):Void {mc.__bookMaterial=new OuroborosBookCoverRaster(mc,{material:[1672,941]});}}\n')
 compile_movie(a.mtasc,a.std,target,entry)
 subprocess.run([str(a.mtasc),'-cp',str(a.std),'-cp',str(a.std.parent/'std8'),'-cp',str(R/'authoring/theme'),'-swf',str(OUT/'ouroboros_theme.swf'),'-header','1280:720:30','-version','8','-main',str(R/'authoring/theme/OuroborosTheme.as')],check=True)
 # Lock only the successfully authored movies. The native/package preflight
 # verifies this manifest and must never regenerate it from altered inputs.
 sys.path.insert(0,str(R/'build-tools'))
 from r81_runtime_assets import write_movie_manifest
 write_movie_manifest(R)
 print('Compiled R81 whole-image libraries, ten quest illustrations, fixed material and current menu controller.')
