"""Execute native-authoring and preview frame slicers and compare their output.

Geometry invariants catch stretched art, lost corner detail, border gaps, and
uncropped final rail pieces. Optional baseline archives prove HUD art is intact.
"""
from pathlib import Path
import argparse
import hashlib
import json
import math
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "authoring"))
from loading_book_frame import PROFILES, patches

NODE_HARNESS = r"""
const fs=require('node:fs'),vm=require('node:vm');
const input=JSON.parse(fs.readFileSync(0,'utf8'));
const ctx={window:{},URL,document:{
 baseURI:'file:///preview/',
 createElement:()=>({style:{}}),head:{append:()=>{}},getElementById:()=>({})
},MutationObserver:class{observe(){}},ResizeObserver:class{observe(){}},
 requestAnimationFrame:()=>{},showScene:()=>{},asset:name=>'assets/'+name};
vm.runInNewContext(fs.readFileSync(input.script,'utf8'),ctx,{filename:input.script});
const api=ctx.window.OuroborosCrystal62;
process.stdout.write(JSON.stringify({
 parts:input.cases.map(c=>api.borderParts(c.w,c.h,c.profile)),
 profiles:api.profiles,
 xp:api.facets(240,12,'rgb(173,34,45)',true),
 magicka:api.facets(240,12,'rgb(39,113,181)',false)
}));
"""

def close(a, b):
    return math.isclose(a, b, rel_tol=1e-10, abs_tol=1e-8)

def sequence_equal(a, b):
    assert len(a) == len(b), (a, b)
    assert all(close(x, y) for x, y in zip(a, b)), (a, b)

def continuous(intervals, start, end):
    last = start
    for a, b in sorted(intervals):
        assert close(a, last), ("gap or overlap", intervals, last, a)
        assert b > a
        last = b
    assert close(last, end), ("incomplete edge", intervals, last, end)

def verify_pieces(parts, w, h, profile):
    if w <= 0 or h <= 0:
        assert not parts
        return
    box, cut, cap = PROFILES[profile]
    u0, u1, v0, v1 = box
    d = min(cap, w*.22, h*.22)
    scale = d/cut
    edges = {"top": [], "bottom": [], "left": [], "right": []}
    assert len(parts) >= 8
    for i, (dst, src) in enumerate(parts):
        x, xx, y, yy = dst
        u, uu, v, vv = src
        assert x >= -1e-8 and xx <= w+1e-8 and y >= -1e-8 and yy <= h+1e-8
        assert u >= u0-1e-8 and uu <= u1+1e-8 and v >= v0-1e-8 and vv <= v1+1e-8
        assert xx>x and yy>y and uu>u and vv>v
        assert close((xx-x)/(uu-u), scale) and close((yy-y)/(vv-v), scale), ("nonuniform scale", dst, src)
        if i < 4:
            assert close(uu-u, cut) and close(vv-v, cut), ("corner art was cropped",src)
            assert close(xx-x,d) and close(yy-y,d)
        if close(y,0) and close(yy,d): edges["top"].append((x,xx))
        if close(y,h-d) and close(yy,h): edges["bottom"].append((x,xx))
        if close(x,0) and close(xx,d): edges["left"].append((y,yy))
        if close(x,w-d) and close(xx,w): edges["right"].append((y,yy))
    for key in ("top","bottom"): continuous(edges[key],0,w)
    for key in ("left","right"): continuous(edges[key],0,h)
    # Complete rails use their entire source length. Only a final segment may
    # crop that length, and its destination/source ratio must stay identical.
    for key in ("top","bottom"):
        rails = sorted((dst,src) for dst,src in parts[4:] if (close(dst[2],0) if key=="top" else close(dst[3],h)) and close(dst[3]-dst[2],d))
        for dst,src in rails[:-1]: assert close(src[1]-src[0],u1-u0-2*cut)
    for key in ("left","right"):
        rails = sorted(((dst,src) for dst,src in parts[4:] if (close(dst[0],0) if key=="left" else close(dst[1],w)) and close(dst[1]-dst[0],d)),key=lambda p:p[0][2])
        for dst,src in rails[:-1]: assert close(src[3]-src[2],v1-v0-2*cut)

def check_hud_art(baseline):
    checked = []
    for archive in sorted(baseline.glob("Ouroboros_Fix62_Full_Source_Part_*.zip")):
        with zipfile.ZipFile(archive) as z:
            for entry in z.infolist():
                rel = Path(*Path(entry.filename).parts[1:])
                name = rel.as_posix()
                if "/OuroborosHUD/assets/" not in name or rel.suffix.lower() not in {".png",".jpg",".webp",".dds",".svg"}:
                    continue
                target = ROOT/rel
                assert target.is_file(), ("removed HUD art",name)
                old = hashlib.sha256(z.read(entry)).hexdigest()
                assert hashlib.sha256(target.read_bytes()).hexdigest()==old, ("modified HUD art",name)
                checked.append(name)
    assert checked, "No baseline HUD art found"
    original=ROOT/"runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/assets"
    for material in ("runtime/10-Ouroboros-Inventory","installer/options/material-crimson-silver"):
        target=ROOT/material/"SKSE/Plugins/GridInventory_ink"
        for name in ["hud-energy-liquid-v20.png","hud-liquid-body-health-v042.png","hud-liquid-body-magicka-v042.png","hud-liquid-body-stamina-v042.png","hud-liquid-glow-magicka-v042.png","hud-liquid-glow-stamina-v042.png"]:
            assert (target/name).read_bytes()==(original/name).read_bytes(),("borrowed material differs",material,name)
    return len(checked)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--baseline-dir",type=Path)
    args=p.parse_args()
    sizes=[(1264,704),(1920,1080),(3440,1440),(244,46),(280,45),(400,143),(165,30),(144,29),(17,11),(0,20),(-1,20),(20,0)]
    cases=[dict(w=w,h=h,profile=profile) for profile in PROFILES for w,h in sizes]
    data=json.loads(subprocess.check_output(["node","-e",NODE_HARNESS],input=json.dumps({"script":str(ROOT/"PC-Preview/fix62-crystal.js"),"cases":cases}).encode()))
    total=0
    for case, preview in zip(cases,data["parts"],strict=True):
        w,h,profile=case["w"],case["h"],case["profile"]
        native=list(patches((0,w,0,h),profile))
        assert len(native)==len(preview),(case,len(native),len(preview))
        for (dst,src),other in zip(native,preview,strict=True):
            sequence_equal(dst,other["dst"]);sequence_equal(src,other["src"])
        verify_pieces(native,w,h,profile)
        # Nonzero native bounds are translations, with exactly identical UVs.
        shifted=list(patches((19,w+19,-37,h-37),profile))
        for (dst,src),(sd,ss) in zip(native,shifted,strict=True):
            sequence_equal([dst[0]+19,dst[1]+19,dst[2]-37,dst[3]-37],sd)
            sequence_equal(src,ss)
        total+=len(native)
    screen=list(patches((8,1272,8,712),"screen"))[0]
    assert close((screen[0][1]-screen[0][0])*3,100),screen
    assert PROFILES["compact"][1]==24 and PROFILES["compact"][0]==(76,1035,76,1340)
    assert 'data-material="experience"' in data["xp"] and "hud-energy-liquid-v20.png" in data["xp"]
    assert "hud-liquid-body-health" not in data["xp"] and 'preserveAspectRatio="xMidYMid slice"' in data["xp"]
    assert 'data-material="magicka"' in data["magicka"] and "hud-liquid-body-magicka-v042.png" in data["magicka"]
    assert "hud-energy-liquid-v20.png" not in data["magicka"]
    report={"geometry_cases":len(cases),"compared_slices":total,"screen_corner_pixels_at_3840x2160":100,"compact_source_corner_pixels":24,"native_preview_geometry_equal":True,"uniform_scaling_and_edge_coverage":True,"fixed_preview_texture_crop":True}
    if args.baseline_dir: report["unchanged_original_hud_art_files"]=check_hud_art(args.baseline_dir)
    print(json.dumps(report,indent=2))
if __name__=="__main__": main()
