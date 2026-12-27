#!/usr/bin/env python3
"""Extract mutable glyph masks from untouched System-family reference pixels.

Only geometric masks are written. No source art is recoloured, tiled, filtered
or regenerated. The consumer places real native/browser text in these wells.
"""
from pathlib import Path
import hashlib,json
from build_reference_tooltips_r63 import glyph_holes
from PIL import Image,ImageDraw
import numpy as np
from scipy import ndimage
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'authoring/reference-concepts-v2'
Y_STATS=[278,337,394,450,506,561,616,669]
GROUPS={
'mainRows':('01_Main_Menu_Load',[[728,y,283,h] for y,h in [(303,23),(334,22),(359,23),(405,23),(436,22),(461,22),(504,23),(535,22),(560,22),(602,23),(632,22),(657,22)]]),
'mainFacts':('01_Main_Menu_Load',[[1235,y,203,25]for y in [484,515,546,577,608,639]]),
'mainTitle':('01_Main_Menu_Load',[[891,224,243,32]]),
'mainFooter':('01_Main_Menu_Load',[[770,706,496,37]]),
'mainActions':('01_Main_Menu_Load',[[79,393,174,34],[81,453,180,33],[87,513,115,29],[87,579,190,34],[90,638,118,35]]),
'statsIdentity':('07_General_Stats',[[810,220,400,34]]),
'statsTitle':('07_General_Stats',[[880,170,241,36]]),
'statsValues':('07_General_Stats',[[1329,y,132,40]for y in Y_STATS]),
'statsLabels':('07_General_Stats',[[541,y,788,40]for y in Y_STATS]),
'statsCategories':('07_General_Stats',[[198,y,247,42]for y in [205,272,337,404,472,539]]),
'statsFooter':('07_General_Stats',[[650,821,397,37]]),
'systemRows':('08_System_Load',[[579,216+i*41.5,854,36]for i in range(12)]),
'systemTitle':('08_System_Load',[[808,146,364,32]]),
'systemCount':('08_System_Load',[[921,749,170,39]]),
'systemCategories':('08_System_Load',[[196,y,278,40]for y in [227,285,347,406,466,526,586]]),
'systemFooter':('08_System_Load',[[638,839,410,37]]),
'mcmTitle':('09_Mod_Configuration',[[618,120,446,32],[814,208,334,34]]),
'mcmLabels':('09_Mod_Configuration',[[545,y,610,43]for y in [303,369,435,501,590]]),
'mcmCategory':('09_Mod_Configuration',[[217,239,230,39]]),
'mcmValue':('09_Mod_Configuration',[[983,585,70,42]]),
'mcmFooter':('09_Mod_Configuration',[[665,822,357,39]]),
'loadingTitle':('11_Loading',[[820,315,694,59]]),
'loadingBody':('11_Loading',[[850,413,654,145]]),
'loadingLevel':('11_Loading',[[169,54,153,31]]),
'loadingLocation':('11_Loading',[[1231,69,320,32]]),
'loadingFooter':('11_Loading',[[836,603,672,55]]),
'messageTitle':('12_Confirmation',[[568,359,542,61]]),
'messageBody':('12_Confirmation',[[566,421,544,42]]),
'messageChoices':('12_Confirmation',[[670,485,91,45],[925,485,88,43]]),
'messageUnderline':('12_Confirmation',[[893,527,149,22]])
}
def main():
 out={'revision':'R63','stage':[1672,941],'sourcePixelsUnmodified':True,'dilation':3,'groups':{}}
 for key,(scene,wells) in GROUPS.items():
  wells=[[int(round(v)) for v in w] for w in wells]
  source=SOURCE/(scene+'.png');holes=glyph_holes(source,wells,dilation=3,threshold=85)
  # Small punctuation has fewer than5 connected pixels at this source size.
  # The generic tooltip extractor drops that noise; System labels need their
  # dots/colons removed too so a live string cannot leave a double separator.
  pixels=np.array(Image.open(source).convert('RGB'));coverage=Image.new('1',(pixels.shape[1],pixels.shape[0]));draw=ImageDraw.Draw(coverage)
  for poly in holes:draw.polygon([tuple(pt) for pt in poly],fill=1)
  covered=np.array(coverage,dtype=bool)
  for x,y,w,h in wells:
   left=(pixels[y:y+h,x:x+w].max(2)>85)&~covered[y:y+h,x:x+w]
   labels,count=ndimage.label(left)
   for item in ndimage.find_objects(labels):
    if item is None:continue
    yy,xx=item;xa=max(x,x+xx.start-3);xb=min(x+w,x+xx.stop+3);ya=max(y,y+yy.start-3);yb=min(y+h,y+yy.stop+3)
    holes.append([[xa,ya],[xb,ya],[xb,yb],[xa,yb]])
  out['groups'][key]={'scene':scene,'wells':wells,'holes':holes,'sha256':hashlib.sha256(source.read_bytes()).hexdigest()}
 dest=ROOT/'authoring/concept-system-glyph-masks-r63.json';dest.write_text(json.dumps(out,separators=(',',':'))+'\n')
 # Both targets consume exactly the same generated geometry.
 js=ROOT/'PC-Preview/concept-system-r62.js';text=js.read_text();beg='/* SYSTEM63_GLYPHS_BEGIN */';end='/* SYSTEM63_GLYPHS_END */'
 literal=beg+'const systemGlyphs63='+json.dumps(out['groups'],separators=(',',':'))+';'+end
 if beg in text:text=text[:text.index(beg)]+literal+text[text.index(end)+len(end):]
 else:text=text.replace("function referencePlate(",literal+'\nfunction referencePlate(',1)
 js.write_text(text)
 native=['// Generated geometry only; decoded arrays are cached by scene.', 'class OuroborosSystemGlyphs63 {',
 '    static function decode(raw:String):Array {var out:Array=[],paths:Array=raw.split("|");for(var i:Number=0;i<paths.length;++i){var poly:Array=[],p:String=paths[i];for(var n:Number=0;n<p.length;n+=2)poly.push([(p.charCodeAt(n)-256)/2,(p.charCodeAt(n+1)-256)/2]);out.push(poly);}return out;}']
 classes={}
 for key,g in out['groups'].items():
  prefix=next(k for k in ['main','stats','system','mcm','loading','message'] if key.startswith(k))
  cls='OuroborosSystemMask'+prefix.capitalize()+'63'
  if cls not in classes:classes[cls]=['// Generated source glyph geometry, no source pixels modified.','class '+cls+' {','    static var cached:Object;']
  encoded='|'.join(''.join(chr(256+round(x*2))+chr(256+round(y*2)) for x,y in poly) for poly in g['holes'])
  classes[cls].append('    static function '+key+'():Array{if(cached==undefined)cached={};if(cached.'+key+'==undefined)cached.'+key+'=OuroborosSystemGlyphs63.decode("'+encoded+'");return cached.'+key+';}')
  native.append('    static function '+key+'():Array{return '+cls+'.'+key+'();}')
  native.append('    static function '+key+'Wells():Array{return '+json.dumps(g['wells'],separators=(',',':'))+';}')
 native.append('}')
 (ROOT/'authoring/theme/OuroborosSystemGlyphs63.as').write_text('\n'.join(native)+'\n')
 for cls,lines in classes.items():
  lines.append('}');(ROOT/'authoring/theme'/(cls+'.as')).write_text('\n'.join(lines)+'\n')
 print(json.dumps({k:{'polygons':len(g['holes']),'vertices':sum(map(len,g['holes']))}for k,g in out['groups'].items()}))
if __name__=='__main__':main()
