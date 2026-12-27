"""Verify the exact filled sprite in all compiled housing owners."""
from pathlib import Path
import sys,json,hashlib,zlib
import numpy as np
from PIL import Image
R=Path(__file__).resolve().parents[1];sys.path.insert(0,str(R/'authoring'))
from swf import Movie
from build_corner_infill_r23 import EDITIONS,NAME
proof={}
for edition,assetbase,base in EDITIONS:
    folder=R/assetbase/'SKSE/Plugins/GridInventory_ink';dest=R/base/'Interface/Ouroboros'
    def bitmap_hash(name):
        rgba=np.array(Image.open(folder/name).convert('RGBA'),dtype=np.uint16)
        argb=np.empty_like(rgba,dtype=np.uint8);argb[:,:,0]=rgba[:,:,3]
        argb[:,:,1:]=(rgba[:,:,:3]*rgba[:,:,3:4]+127)//255
        return hashlib.sha256(argb.tobytes()).hexdigest()
    expected=[bitmap_hash(n) for n in [NAME,'ouroboros_housing_cap_top_v035.png','ouroboros_housing_cap_bottom_v035.png','ouroboros_housing_side_v035.png','ouroboros_housing_rail_v035.png']]
    # Interior samples between the straight edges and curve must be solid.
    im=Image.open(folder/NAME).convert('RGBA');assert im.size==(584,360)
    for x,y in [(50,50),(110,80),(180,80),(80,160),(55,260)]:assert im.getpixel((x,y))[3]>240,(edition,x,y)
    for x,y in [(400,300),(550,320)]:assert im.getpixel((x,y))[3]==0,(edition,'outside',x,y)
    checks={}
    for name in ['journal_frame','journal_panel','journal_well','dialogue_choices','message_panel']:
        movie=Movie.read(dest/(name+'.swf'))
        hashes=[hashlib.sha256(zlib.decompress(d[7:])).hexdigest() for c,d in movie.tags if c==36]
        assert all(h in hashes for h in expected),(edition,name,'bitmap mismatch')
        exports=[]
        for c,d in movie.tags:
            if c==56:
                pos=2
                for _ in range(int.from_bytes(d[:2],'little')):
                    pos+=2;end=d.index(0,pos);exports.append(d[pos:end].decode());pos=end+1
        assert {'InfillTL','InfillTR','InfillBL','InfillBR','HousingTop','HousingBottom'}.issubset(exports)
        assert 'HousingReturn' not in exports
        checks[name+'.swf']='exact infill plus original cap, side and rail bitmaps'
    proof[edition]=checks
out=R/'docs/qa-corner-infill-r23/compiled-bitmaps.json';out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps(proof,indent=2)+'\n')
print('PASS: 15 housing SWFs embed the filled piece and the exact original frame artwork; all infills are solid with transparent exteriors.')
