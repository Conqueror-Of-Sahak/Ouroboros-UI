"""Check the user's actual image through runtime, SWF and preview packaging."""
from pathlib import Path
import hashlib,json,re,struct,sys,unittest,zlib
from PIL import Image
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'authoring'))
from approved_background import ALIASES
from swf import Movie
from refresh_preview_runtime import EMBEDDED

class ApprovedBackground(unittest.TestCase):
    def setUp(self):
        self.source=ROOT/'authoring/approved-art-source/ouroboros_background_approved_v047.png'
        self.raw=self.source.read_bytes()
        self.assertEqual(hashlib.sha256(self.raw).hexdigest(),'5e5aa46fcc7f7a451d892f780d0144b31ee7125bf3346b0a20b0856617ebed1a')

    def test_runtime_and_material_aliases_are_exact_supplied_bytes(self):
        total=0
        for folder in ['runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink',
                       'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/assets',
                       'installer/options/material-crimson-silver/SKSE/Plugins/GridInventory_ink',
                       'installer/options/material-crimson-silver/PrismaUI/views/OuroborosDialogue/assets']:
            for name in ALIASES:
                p=ROOT/folder/name
                if p.is_file():self.assertEqual(p.read_bytes(),self.raw,str(p));total+=1
        self.assertEqual(total,23)

    def test_authored_and_native_metrics_match_the_actual_approved_image(self):
        with Image.open(self.source) as image:
            size=image.size
        authored=json.loads((ROOT/'authoring/material-source/texture-metrics.json').read_text())
        native=(ROOT/'native/GridInventory/src/ui/OuroborosTextureMetrics.h').read_text()
        declarations={name:(int(w),int(h)) for name,w,h in re.findall(
            r'if \(name == "([^"]+)"\) \{ width=(\d+); height=(\d+); return; \}',native)}
        for name in ALIASES:
            self.assertEqual(tuple(authored[name]),size,name)
            self.assertEqual(declarations[name],size,name)

    def test_compiled_pause_dialogue_and_message_panels_contain_the_image(self):
        rgba=np.array(Image.open(self.source).convert('RGBA'),dtype=np.uint16)
        expected=np.empty_like(rgba,dtype=np.uint8)
        expected[:,:,0]=rgba[:,:,3]
        expected[:,:,1:]=(rgba[:,:,:3]*rgba[:,:,3:4]+127)//255
        expected=expected.tobytes()
        for base in ['runtime/15-Ouroboros-Menu-Theme','installer/options/material-crimson-silver']:
            for name in ['journal_panel','journal_surface','dialogue_choices','message_panel']:
                path=ROOT/base/'Interface/Ouroboros'/f'{name}.swf'
                matches=[]
                for tag,data in Movie.read(path).tags:
                    if tag!=36 or data[2]!=5:continue
                    w,h=struct.unpack_from('<HH',data,3)
                    if (w,h)==(1111,1416):matches.append(zlib.decompress(data[7:])==expected)
                self.assertIn(True,matches,str(path))

    def test_preview_and_dialogue_iframe_use_the_same_file(self):
        for material in ['Crimson','Silver']:
            preview=ROOT/f'PC-Preview/Ouroboros_{material}_Fix42_PC_Preview.html'
            data=json.loads(EMBEDDED.search(preview.read_text())[2])
            for key in ['ouroboros_housing_surface_v035.png','ouroboros_menu_carved_v030.png','ouroboros_carved_brown.png','ouroboros_equipment_rune_brown.png']:
                self.assertEqual((preview.parent/data['assets'][key]).read_bytes(),self.raw,(material,key))
            self.assertEqual((preview.parent/data['dialogue']['assets']['ouroboros_housing_surface_v035.png']).read_bytes(),self.raw)

if __name__=='__main__':unittest.main()
