"""Keep the original title pixels; derive only vector visibility/placement.

This writes no raster image. Browser, intro SWF and native menu share the exact
same mask geometry and center axis, so the transition cannot move the title.
"""
from pathlib import Path
import json,re,hashlib
from build_reference_tooltips_r63 import glyph_holes
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'authoring/reference-concepts-v2/01_Main_Menu_Load.png'
def build():
 data={'revision':75,'axis':177.5,'source':'01_Main_Menu_Load','sourceSha256':hashlib.sha256(SOURCE.read_bytes()).hexdigest(),'sourcePixelsUnmodified':True,'parts':[]}
 for key,rect in [('letters',[67,154,296,86]),('brand',[101,247,230,58])]:
  regions=[[82,154,260,29],[67,185,296,55]] if key=="letters" else [rect]
  polys=glyph_holes(SOURCE,regions,dilation=1,threshold=68)
  assert polys
  data['parts'].append({'key':key,'source':rect,'destination':[177.5-rect[2]/2,rect[1],rect[2],rect[3]],'keep':polys})
 (ROOT/'authoring/title-alignment-r75.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
 for filename in ['PC-Preview/concept-system-r62.js','PC-Preview/load-portal-r51.js']:
  p=ROOT/filename;s=p.read_text();literal='/* TITLE75_BEGIN */const titleArtwork75='+json.dumps(data,separators=(',',':'))+';/* TITLE75_END */'
  if '/* TITLE75_BEGIN */' in s:s=re.sub(r'/\* TITLE75_BEGIN \*/.*?/\* TITLE75_END \*/',lambda _:literal,s,flags=re.S)
  else:
   marker='const plaqueOuter=' if 'concept-system' in filename else "const intro=document.getElementById('titleReference35')"
   s=s.replace(marker,literal+'\n'+marker,1)
  p.write_text(s)
 lines=['// Original wordmark pixels; geometry and placement only.','class OuroborosTitleArtwork75 {',' static var axis:Number=177.5;']
 for part in data['parts']:
  lines.append(' static function '+part['key']+'():Array {return '+json.dumps(part['keep'],separators=(',',':'))+';}')
 lines.append('}')
 (ROOT/'authoring/theme/OuroborosTitleArtwork75.as').write_text('\n'.join(lines)+'\n')
 print('Original wordmark centered at source x=177.5; masks:',[len(p['keep']) for p in data['parts']])
 return data
if __name__=='__main__':build()
