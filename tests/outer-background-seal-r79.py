"""Independent PNG-alpha oracle for recorded native ground at seven viewport sizes.

Builds the production inventory header with a draw recorder, then projects the
actual approved2048x1152 alpha through recorded source UVs. The expected closed
silhouette comes from raster connectivity, never the generated seal contour.
No browser, GPU or Skyrim execution is implied.
"""
from pathlib import Path
import hashlib,json,subprocess,tempfile
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import binary_fill_holes,binary_dilation,binary_erosion,label

ROOT=Path(__file__).resolve().parents[1]
ASSET=ROOT/'authoring/approved-silver-r79/approved-outer-frame.png'
SOURCE_HASH='f6465be015b5e241743a51170b3303ea4d4953a834f816f23e2705c47ca8b37b' # Pinned below from the exact user attachment, never a generated mask.

def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()

def project(source,parts,size):
    """Nearest source-pixel centers through actual source UV/target rectangles."""
    w,h=size;out=np.zeros((h,w),dtype=bool);sh,sw=source.shape
    for part in parts:
        x0,y0,x1,y1=part['rect'];u0,v0,u1,v1=part['uv']
        xlo=max(0,int(np.ceil(x0-.5)));xhi=min(w,int(np.ceil(x1-.5)))
        ylo=max(0,int(np.ceil(y0-.5)));yhi=min(h,int(np.ceil(y1-.5)))
        if xhi<=xlo or yhi<=ylo:continue
        xs=np.floor((u0+(np.arange(xlo,xhi)+.5-x0)/(x1-x0)*(u1-u0))*sw).astype(int)
        ys=np.floor((v0+(np.arange(ylo,yhi)+.5-y0)/(y1-y0)*(v1-v0))*sh).astype(int)
        out[ylo:yhi,xlo:xhi]|=source[np.clip(ys,0,sh-1)[:,None],np.clip(xs,0,sw-1)[None,:]]
    return out

def record():
    with tempfile.TemporaryDirectory(prefix='ouroboros-alpha-oracle-') as temp:
        binary=Path(temp)/'native-geometry'
        subprocess.run(['g++','-std=c++23','-O2','-UNDEBUG','-I',str(ROOT/'tests/fixtures/sculpted-imgui'),'-I',str(ROOT/'native/GridInventory/src'),str(ROOT/'tests/approved-reference-chrome-r79.cpp'),'-o',str(binary)],check=True,cwd=ROOT)
        return json.loads(subprocess.check_output([str(binary),'--geometry'],cwd=ROOT,text=True))

def main():
    im=Image.open(ASSET);assert im.size==(2048,1152) and im.mode=='RGBA'
    assert digest(ASSET)==SOURCE_HASH,'the alpha oracle must use the exact original pixels'
    alpha=np.asarray(im)[:,:,3]
    closed=binary_fill_holes(alpha>=128)
    # Independently identify the large enclosed transparent opening. Small
    # distressed-metal holes are not mistaken for the card's interior.
    regions,count=label(closed&(alpha<8));areas=np.bincount(regions.ravel());areas[0]=0
    interior=regions==int(areas.argmax());assert interior.sum()>1_000_000
    outside_safe=~binary_dilation(closed,iterations=2)
    corner_zone=np.zeros_like(closed)
    for ys in (slice(0,300),slice(852,None)):
        for xs in (slice(0,350),slice(1698,None)):corner_zone[ys,xs]=True
    required_corner=binary_erosion(interior,iterations=3)&corner_zone
    assert required_corner.sum()>15_000
    records=record();assert len(records)==7
    reports=[]
    for entry in records:
        size=tuple(map(int,entry['viewport']));w,h=size;parts=list(entry['outer']);assert 8<len(parts)<=256
        # Read the four intact corner commands from the actual render stream.
        # Repeated rails project their actual UVs; no stretched virtual rails
        # can conceal a gap or spill introduced by a changed repeat pattern.
        def corner(x,y):
            matches=[p for p in parts if abs(p['uv'][0]*2048-x)<.003 and abs(p['uv'][1]*1152-y)<.003 and abs((p['uv'][3]-p['uv'][1])*1152-163)<.003]
            assert len(matches)==1
            return matches[0]
        tl,tr,bl,br=corner(30,79),corner(1856,79),corner(30,906),corner(1856,906)
        # The center is intentionally unpainted. Its expected empty interior
        # is bounded by the four real corner joins, independent of GroundQuads.
        parts.append({'rect':[tl['rect'][2],tl['rect'][3],tr['rect'][0],bl['rect'][1]],'uv':[tl['uv'][2],tl['uv'][3],tr['uv'][0],bl['uv'][1]]})
        ground_image=Image.new('1',size);painter=ImageDraw.Draw(ground_image)
        for polygon in entry['underlay']:painter.polygon([tuple(p) for p in polygon],fill=1)
        ground=np.asarray(ground_image,dtype=bool)
        envelope=project(~outside_safe,parts,size)
        # One device pixel covers rasterization rounding of float vertices.
        leaks=ground&~binary_dilation(envelope,iterations=1)
        assert not leaks.any(),f'{size}: {int(leaks.sum())} ground pixels outside approved alpha silhouette'
        corners=binary_erosion(project(required_corner,parts,size),iterations=1)
        gaps=corners&~binary_dilation(ground,iterations=1)
        assert not gaps.any(),f'{size}: {int(gaps.sum())} clear interior corner pixels lack ground'
        assert corners.sum()>200,'corner probes must remain meaningful at each viewport'
        # Verify that the oracle would reject a rectangular background: all
        # four rounded source corners contain a substantial clear exterior.
        raw=Image.new('1',size);ImageDraw.Draw(raw).rectangle([tl['rect'][0],tl['rect'][1],br['rect'][2],br['rect'][3]],fill=1)
        rectangular_spill=np.asarray(raw,dtype=bool)&~binary_dilation(envelope,iterations=1)
        assert rectangular_spill.sum()>10,'the alpha oracle must detect the original rectangular-spill regression'
        reports.append({'viewport':list(size),'actualOuterTiles':len(entry['outer']),'underlayQuads':len(entry['underlay']),'groundPixels':int(ground.sum()),'sealedCornerPixels':int(corners.sum()),'exteriorSpillPixels':int(leaks.sum()),'unfilledCornerPixels':int(gaps.sum()),'rectangularRegressionPixelsDetected':int(rectangular_spill.sum())})
    sources=['tests/approved-reference-chrome-r79.cpp','tests/outer-background-seal-r79.py','native/GridInventory/src/ui/OuroborosConceptInventory62.h','native/GridInventory/src/ui/OuroborosOuterFrame79.h','native/GridInventory/src/ui/OuroborosLayout.h']
    result={'passed':True,'referenceSha256':SOURCE_HASH,'oracle':'closed PNG-alpha topology projected through recorded native UVs; no generated seal contour reused','sources':{p:digest(ROOT/p) for p in sources},'viewports':reports,'gpuRendered':False,'browserRendered':False,'skyrimTested':False}
    out=ROOT/'docs/qa-r79-outer-frame';out.mkdir(parents=True,exist_ok=True);(out/'background-seal-alpha.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps({'passed':True,'viewports':len(reports),'cornerPixelsChecked':sum(x['sealedCornerPixels'] for x in reports),'spillPixels':sum(x['exteriorSpillPixels'] for x in reports),'gapPixels':sum(x['unfilledCornerPixels'] for x in reports)}))
if __name__=='__main__':main()
