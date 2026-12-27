"""Verify the complete material without substituting fake game binaries."""
from pathlib import Path
import argparse, hashlib, json, re, struct, sys, zlib
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'authoring'))
from swf import Movie,tags
from build_ultra_silver_r12 import BOOK_NAMES,book_mask,material_mask

def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def rgba(path):
    with Image.open(path) as im:return np.array(im.convert('RGBA'))

def compare_movie(old,new):
    a,b=Movie.read(old),Movie.read(new)
    assert (a.version,a.header)==(b.version,b.header)
    changes=[]
    def compare(aa,bb):
        aa,bb=list(aa),list(bb);assert len(aa)==len(bb)
        for (c,d),(e,f) in zip(aa,bb):
            assert c==e
            if d==f:continue
            if c==39:
                assert d[:4]==f[:4];compare(tags(d[4:]),tags(f[4:]))
            else:
                assert c==36,(old,c)
                assert d[:7]==f[:7] and d[2]==5
                x=np.frombuffer(zlib.decompress(d[7:]),dtype='uint8').reshape(-1,4)
                y=np.frombuffer(zlib.decompress(f[7:]),dtype='uint8').reshape(-1,4)
                assert np.array_equal(x[:,0],y[:,0]),(old,'alpha')
                assert np.all(y[:,1:]<=y[:,0:1]),(old,'premultiplication')
                changes.append(struct.unpack_from('<H',d)[0])
    compare(a.tags,b.tags)
    return changes

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--baseline',type=Path,required=True)
    ap.add_argument('--report',type=Path,required=True);args=ap.parse_args()
    report=json.loads((ROOT/'authoring/ULTRA-SILVER-R12-MATERIALS.json').read_text())
    ultra=ROOT/'installer/options/material-ultra-silver';checked=[]
    for item in report['textures']:
        source=ROOT/item['source_path'];target=ultra/item['path']
        assert sha(source)==item['source_sha256']
        assert sha(target)==item['sha256']
        a,b=rgba(source),rgba(target)
        assert a.shape==b.shape and np.array_equal(a[:,:,3],b[:,:,3])
        assert np.any(a!=b)
        if source.name in BOOK_NAMES:
            mask=book_mask(a)==0
            assert np.array_equal(a[mask],b[mask]),source
        if source.name.startswith('hud-statue-'):
            original=ROOT/'runtime/41-Ouroboros-HUD'/item['path']
            if original.exists():
                mask=material_mask(a,rgba(original),source.name)==0
                assert np.array_equal(a[mask],b[mask]),source
        checked.append(item['path'])
    movies={}
    for old in sorted((args.baseline/'material-ultra-silver').rglob('*.swf')):
        relative=old.relative_to(args.baseline/'material-ultra-silver')
        changed=compare_movie(old,ultra/relative)
        if changed:movies[str(relative)]=changed
    assert len(checked)>=125 and len(movies)>=40
    assert any(n.startswith('PrismaUI/views/OuroborosHUD/') for n in checked)
    assert any(n.startswith('PrismaUI/views/OuroborosDialogue/') for n in checked)
    assert any(n.startswith('SKSE/Plugins/GridInventory_ink/') for n in checked)
    assert sha(args.baseline/'material-ultra-silver/Interface/Ouroboros/loading_backdrop_r7.swf')==sha(ultra/'Interface/Ouroboros/loading_backdrop_r7.swf')
    old_hashes=json.loads((args.baseline/'source-hashes.json').read_text());standard=0
    for name,value in old_hashes.items():
        if name.startswith('installer/options/material-crimson-silver/') or name.startswith('runtime/') and not name.startswith('runtime/00-Documentation/'):
            assert sha(ROOT/name)==value,name;standard+=1
    # Every excluded resource/icon and unmapped physical asset remains exact.
    changed=set(checked)
    for old in (args.baseline/'material-ultra-silver').rglob('*.png'):
        name=old.relative_to(args.baseline/'material-ultra-silver').as_posix()
        if name not in changed: assert sha(old)==sha(ultra/name),name
    html=(ROOT/'PC-Preview/Ouroboros_Ultra_Silver_Fix62_PC_Preview.html').read_text()
    data=json.loads(re.search(r'<script id="embedded" type="application/json">(.*?)</script>',html,re.S)[1])
    assert data['previewBuild']['material']=='ultra-silver'
    assert data['previewBuild']['ultra_silver_full_ui'] is True
    resolved=0
    for group,prefix in [(data['assets'],'SKSE/Plugins/GridInventory_ink'),
                         (data['hud']['assets'],'PrismaUI/views/OuroborosHUD/assets'),
                         (data['dialogue']['assets'],'PrismaUI/views/OuroborosDialogue/assets')]:
        for name,url in group.items():
            if isinstance(url,str) and not url.startswith('data:'):
                assert (ROOT/'PC-Preview'/url).is_file(),url
            if prefix+'/'+name in changed:
                assert sha(ROOT/'PC-Preview'/url)==sha(ultra/prefix/name),(name,url)
                resolved+=1
    for key in ['hud','dialogue']:
        assert "'ultra-silver'" in data[key]['js']['material-option.js']
    result={'result':'passed','textures_verified':len(checked),'movies_with_material_changes':len(movies),
            'swf_geometry_controls_animations_and_alpha_unchanged':True,
            'central_leather_and_statue_pixels_preserved':True,'standard_edition_files_unchanged':standard,
            'preview_material_assets_resolved':resolved,'loading_canopy_backdrop_unchanged':True,
            'windows_built':False,'skyrim_executed':False}
    args.report.parent.mkdir(parents=True,exist_ok=True);args.report.write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps(result))

if __name__=='__main__':main()
