"""Build only changed full-image libraries, leaving all tier frames untouched."""
from pathlib import Path
import argparse,json,re,tempfile
from build_movies import Art
from build_book_cover_backgrounds import (catalogue,native_metadata,as2_metadata,add_export,finish_exports,
    movie,compile_movie,bitmap_sizes,OUT,sha256,as2_literal)
ROOT=Path(__file__).resolve().parents[1]

def build(mtasc,std):
 value=catalogue();native_metadata(value);as2_metadata(value)
 p=ROOT/'PC-Preview/book-cover-backgrounds.js';s=p.read_text()
 s=re.sub(r'const catalogue=Object.freeze\([^\n]*\);',lambda _: 'const catalogue=Object.freeze('+json.dumps(value,separators=(',',':'))+');',s,count=1)
 p.write_text(s)
 protected={str(p):sha256(p) for p in ROOT.glob('**/r67/tooltips/*.png')}
 records=[]
 with tempfile.TemporaryDirectory(prefix='ouroboros-material-r75-') as work:
  for variant in value['variants']:
   art=Art();exports=[];material=variant['material']
   add_export(art,exports,material,material['sourceRect'],'Material')
   sizes={'material':material['sourceRect'][2:]}
   if 'crest' in variant:
    crest=variant['crest'];add_export(art,exports,crest,crest['sourceRect'],'Crest');sizes['crest']=crest['sourceRect'][2:]
   finish_exports(art,exports);target=OUT/'book-covers'/(variant['id']+'.swf')
   movie(art,material['width'],material['height']).write(target)
   name='OuroborosMaterial'+''.join(x.title() for x in variant['id'].split('-'));entry=Path(work)/(name+'.as')
   entry.write_text('class '+name+' { static function main(mc:MovieClip):Void { mc.__bookMaterial=new OuroborosBookCoverRaster(mc,'+as2_literal(sizes)+'); } }\n')
   compile_movie(mtasc,std,target,entry)
   records.append({'path':target.relative_to(ROOT).as_posix(),'sha256':sha256(target),'bitmaps':bitmap_sizes(target)})
 # Direct concept consumers use a symbol-only library, never a visible atlas root.
 art=Art();target=OUT/'concepts-v2/black-leather-r62.swf'
 shape=art.picture((0,1672,0,941),str(target.with_suffix('.png')))
 sprite=art.id();art.defs.append(art.sprite(sprite,[shape]));finish_exports(art,[(sprite,'ConceptAtlas')])
 movie(art,1672,941).write(target)
 records.append({'path':target.relative_to(ROOT).as_posix(),'sha256':sha256(target),'bitmaps':bitmap_sizes(target)})
 assert all(sha256(Path(p))==digest for p,digest in protected.items())
 report={'revision':75,'originalTierFramesUnchanged':True,'records':records}
 (ROOT/'docs/qa-r75/background-runtime.json').write_text(json.dumps(report,indent=2)+'\n')
 print(json.dumps(report,indent=2))

if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--mtasc',type=Path,required=True);ap.add_argument('--std',type=Path,required=True);args=ap.parse_args();build(args.mtasc,args.std)
