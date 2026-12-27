"""Verify the SWF embeds the exact approved Outer pixels and canonical seal."""
from pathlib import Path
import hashlib
import json
import re
import struct
import subprocess
import sys
import zlib
import numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'authoring'))
from swf import Movie

spec=json.loads((ROOT/'authoring/outer-frame-r79.json').read_text())
asset=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'/spec['runtimeFile']
assert hashlib.sha256(asset.read_bytes()).hexdigest()==spec['sha256']
with Image.open(asset) as image:
    assert list(image.size)==spec['physicalSize']
    rgba=np.array(image.convert('RGBA'),dtype=np.uint16)
argb=np.empty_like(rgba,dtype=np.uint8)
argb[:,:,0]=rgba[:,:,3]
argb[:,:,1:]=(rgba[:,:,:3]*rgba[:,:,3:4]+127)//255
expected=argb.tobytes()
bitmaps=[]
for code,data in Movie.read(ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r77/metal-library.swf').tags:
    if code!=36:continue
    ident,fmt,w,h=struct.unpack_from('<HBHH',data)
    if [w,h]==spec['physicalSize']:
        assert fmt==5
        assert zlib.decompress(data[7:])==expected
        bitmaps.append(ident)
assert len(bitmaps)==1
source=(ROOT/'authoring/theme/OuroborosOuterFrame79.as').read_text()
for name,key in [('X','x'),('Y','y')]:
    values=json.loads(re.search(r'static var '+name+r':Array=(.*?);',source).group(1))
    assert values==spec['sourceCuts'][key]
contour=json.loads(re.search(r'static var Ground:Array=(.*?);',source).group(1))
assert contour==spec['groundContour']
assert spec['sealInsetSourcePixels']==3
assert spec['sealValidation']['outsideFilledOuterContour']==0
renderer=(ROOT/'authoring/theme/OuroborosNordicFrame71.as').read_text()
assert 'OuroborosOuterFrame79.seal(seal,' in renderer and 'ground.setMask(seal)' in renderer
tiling=json.loads(subprocess.check_output(['node',str(ROOT/'tests/scaleform-outer-tiles-r79.cjs')],text=True))
assert tiling['passed'] and tiling['proportionalRails']
out=ROOT/'docs/qa-r79-ui-fixes';out.mkdir(exist_ok=True)
(out/'scaleform-outer-frame.json').write_text(json.dumps({
    'passed':True,'physicalSize':spec['physicalSize'],
    'approvedPngSha256':spec['sha256'],
    'embeddedPremultipliedArgbPixelsExact':True,
    'canonicalSealPoints':len(contour),'sealInsetSourcePixels':3,
    'sourceGroundBoundaryMinimumAlpha':spec['sealValidation']['boundaryAlphaMinimum'],
    'proportionalRails':True,'tiling':tiling,
    'metalLibrarySha256':hashlib.sha256((ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r77/metal-library.swf').read_bytes()).hexdigest(),
    'scaleformRendered':False,
},indent=2)+'\n')
print('PASS: exact approved Outer bitmap, canonical seal, whole-period rails, and actual AS2 crop transforms match preview.')
