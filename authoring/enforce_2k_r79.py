"""Make the approved frame a 2560x1440 asset without changing authored UVs.

Existing meshes and preview crops use a 3840x2160 logical reference. Keeping
that coordinate system while reducing the physical bitmap preserves geometry.
ImageMagick performs one Lanczos downsample; it does not repaint the material.
"""
from pathlib import Path
import hashlib,json,shutil,subprocess
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
MASTER=ROOT/'authoring/approved-silver-r79/frame-inner.png'
OWNERS=[ROOT/p for p in (
 'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r77/frame-inner.png',
 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r77/frame-inner.png',
 'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/assets/r77/frame-inner.png')]

def main():
 with Image.open(MASTER) as im:before=list(im.size)
 if before!=[2560,1440]:
  if before!=[3840,2160]:raise ValueError('Unexpected source dimensions: '+str(before))
  temp=MASTER.with_name('frame-inner-2k.tmp.png')
  subprocess.run(['magick',str(MASTER),'-filter','Lanczos','-resize','2560x1440',
                  '-define','png:color-type=6',str(temp)],check=True)
  temp.replace(MASTER)
 for path in OWNERS:shutil.copyfile(MASTER,path)
 sha=hashlib.sha256(MASTER.read_bytes()).hexdigest()
 path=ROOT/'authoring/shared-frame-r79.json';data=json.loads(path.read_text())
 data['sourcePixelsUnmodified']=False
 data['materialRepainted']=False
 data['resampling']='Single Lanczos downsample from approved 3840x2160 to 2560x1440'
 plain=data['styles']['Plain'];plain['physicalSize']=[2560,1440]
 plain['logicalSourceSize']=[3840,2160];plain['sha256']=sha
 data['notes']=[n for n in data['notes'] if '4K' not in n]
 data['notes'].append('Plain source rectangles retain their logical reference coordinates. All physical textures are at most 2560 pixels; no 4K upload exemption remains.')
 path.write_text(json.dumps(data,indent=2)+'\n')
 # The SWF compiler must map logical source coordinates to physical pixels.
 path=ROOT/'authoring/material-source/texture-metrics.json';metrics=json.loads(path.read_text())
 metrics['r77/frame-inner.png']=[3840,2160]
 path.write_text(json.dumps(metrics,indent=2)+'\n')
 print(json.dumps({'physicalSize':[2560,1440],'logicalSourceSize':[3840,2160],
                   'copies':len(OWNERS)+1,'sha256':sha}))
if __name__=='__main__':main()
