"""Check source bounds, uniform fitting and native detail at 3840 output."""
from pathlib import Path
import sys,json,math
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'authoring'))
from build_clarity_r41 import parts,artwork_spec,SPECS,INK,FRAME_CONFIG

report=[]
for kind in SPECS:
    for w,h in [(1280,720),(1232,664),(480,300),(443,190),(324,32),(180,44),(56,27)]:
        asset,patches=parts(kind,w,h,.8)
        iw,ih=Image.open(INK/asset).size
        worst=0
        for p in patches:
            xscale=p['w']/p['sw'];yscale=p['h']/p['sh']
            assert math.isclose(xscale,yscale,abs_tol=1e-10),(kind,p)
            assert p['sx']>=0 and p['sy']>=0 and p['sx']+p['sw']<=iw+.001 and p['sy']+p['sh']<=ih+.001,(kind,p)
            assert p['x']>=-.001 and p['y']>=-.001 and p['x']+p['w']<=w+.001 and p['y']+p['h']<=h+.001,(kind,p)
            assert xscale*3<=1,'A source pixel is enlarged at 3840 output'
            worst=max(worst,xscale*3)
        report.append({'kind':kind,'box':[w,h],'asset':asset,'patches':len(patches),'maximum_source_pixel_scale_at_3840':worst})

data={'revision':'R41','masters':json.loads(FRAME_CONFIG.read_text()),'cases':report,'uniform_axes':True,'source_bounds_valid':True,'no_native_frame_upsampling_at_3840':True}
out=ROOT/'docs/qa-r41/clarity-fit-geometry.json';out.parent.mkdir(parents=True,exist_ok=True)
out.write_text(json.dumps(data,indent=2)+'\n')
print(f'PASS: {len(report)} real builder cases preserve source bounds and aspect; every new frame sample downsamples at 4K.')
