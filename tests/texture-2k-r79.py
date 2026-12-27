"""Check physical raster/SWF limits and the compiled frame's normalized UVs."""
from pathlib import Path
import hashlib,json,struct,sys
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'authoring'))
from swf import Movie,read_rect,read_matrix
from build_book_cover_backgrounds import bitmap_sizes
LIMIT=2560
OUTER_HASH="f6465be015b5e241743a51170b3303ea4d4953a834f816f23e2705c47ca8b37b"

def main():
 counts={};rasters=[];swfs=[]
 for base in ('runtime','installer','PC-Preview','authoring'):
  count=0
  for p in (ROOT/base).rglob('*'):
   if p.suffix.lower() not in ('.png','.jpg','.jpeg','.webp','.dds'):continue
   with Image.open(p) as im:
    assert max(im.size)<=LIMIT,(p,im.size)
    count+=1
  counts[base]=count
 for base in ('runtime','installer'):
  for p in (ROOT/base).rglob('*.swf'):
   sizes=bitmap_sizes(p)
   assert all(max(s)<=LIMIT for s in sizes),(p,sizes)
   swfs.append(p.relative_to(ROOT).as_posix())
 owners=[ROOT/p for p in (
  'authoring/approved-silver-r79/frame-inner.png',
  'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r77/frame-inner.png',
  'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r77/frame-inner.png',
  'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/assets/r77/frame-inner.png')]
 hashes={hashlib.sha256(p.read_bytes()).hexdigest() for p in owners};assert len(hashes)==1
 for p in owners:
  with Image.open(p) as im:assert im.size==(2560,1440) and im.mode=='RGBA'
 outer_owners=[ROOT/p for p in (
  'authoring/approved-silver-r79/approved-outer-frame.png',
  'PC-Preview/preview-assets/r79/approved-outer-frame.png',
  'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r79/approved-outer-frame.png',
  'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r79/approved-outer-frame.png',
  'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/assets/r79/approved-outer-frame.png')]
 for p in outer_owners:
  assert hashlib.sha256(p.read_bytes()).hexdigest()==OUTER_HASH,('outer source pixels changed',p)
  with Image.open(p) as im:assert im.size==(2048,1152) and im.mode=='RGBA',(p,im.size,im.mode)
 spec=json.loads((ROOT/'authoring/shared-frame-r79.json').read_text())
 assert spec['styles']['Plain']['physicalSize']==[2560,1440]
 assert spec['styles']['Outer']['physicalSize']==[2048,1152]
 assert spec['styles']['Outer']['runtimeFile']=='r79/approved-outer-frame.png'
 assert spec['styles']['Outer']['sha256']==OUTER_HASH
 path=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r77/metal-library.swf'
 bitmaps={};shapes=[]
 for code,data in Movie.read(path).tags:
  if code==36:
   ident,fmt,w,h=struct.unpack_from('<HBHH',data);bitmaps[ident]=[w,h]
  if code==32:
   bounds,offset=read_rect(data[2:]);offset+=2
   assert data[offset]==1 and data[offset+1]==0x41
   bitmap=struct.unpack_from('<H',data,offset+2)[0]
   matrix,_=read_matrix(data[offset+4:]);shapes.append((bounds,bitmap,matrix))
 assert len(shapes)==24
 checked=[]
 for index,(bounds,bitmap,matrix) in enumerate(shapes):
  style=('Plain','Outer','Message')[index//8];record=spec['styles'][style]
  logical=record.get('logicalSourceSize',record['physicalSize']);physical=bitmaps[bitmap]
  assert physical==record['physicalSize'],(style,'compiled bitmap must retain its approved resolution',physical)
  x,y,w,h=record['sourceRectangles'][index%8];a,rx,ry,d,tx,ty=matrix
  assert rx==0 and ry==0
  actual=[(bounds[0]-tx)/a/physical[0],(bounds[2]-ty)/d/physical[1],
          (bounds[1]-tx)/a/physical[0],(bounds[3]-ty)/d/physical[1]]
  expected=[x/logical[0],y/logical[1],(x+w)/logical[0],(y+h)/logical[1]]
  # SWF transforms quantize translation to integer twips and scale to 16.16.
  # Allow at most one eighth of a physical texel, independent of atlas size.
  error=[abs(a-b)*physical[i%2] for i,(a,b) in enumerate(zip(actual,expected))]
  assert max(error)<0.125,(style,index,actual,expected,error)
  checked.append({'style':style,'slice':index%8,'normalizedUV':actual})
 report={'revision':'R79 all-2K','passed':True,'textureLimit':LIMIT,
  'framePhysicalSize':[2560,1440],'rasterCounts':counts,'rasterFilesChecked':sum(counts.values()),
  'compiledMoviesChecked':len(swfs),'frameCopiesHashMatched':len(owners),
  'frameSha256':next(iter(hashes)),'normalizedFrameSlicesChecked':len(checked),
  'approvedOuterPhysicalSize':[2048,1152],'approvedOuterCopiesHashMatched':len(outer_owners),'approvedOuterSha256':OUTER_HASH,
  'maximumPermittedUVErrorTexels':0.125,
  'materialRepainted':False,'layoutValidatedByThisTest':False,'nativeWindowsBuilt':False,
  'browserRendered':False,'skyrimTested':False,'slices':checked}
 out=ROOT/'docs/qa-r79-2k';out.mkdir(exist_ok=True)
 (out/'texture-audit.json').write_text(json.dumps(report,indent=2)+'\n')
 print(f"PASS: {sum(counts.values())} rasters, {len(swfs)} SWFs, four matching existing 2K frames, five exact2048x1152 outer copies, 24 validated normalized slices.")
if __name__=='__main__':main()
