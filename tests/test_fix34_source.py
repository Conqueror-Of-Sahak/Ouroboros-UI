"""Executable Fix34 source integrity tests (not in-game validation)."""
from pathlib import Path
import unittest,sys,hashlib,json
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'authoring'))
from swf import Movie,walk
from startmenu_layout import hidden_main_label_action

class Fix34SourceTests(unittest.TestCase):
    def test_authored_art_stays_above_native_list_panel_both_materials(self):
        for path in (ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/ouroboros_menu_logo_approved.png',
                     ROOT/'installer/options/material-crimson-silver/SKSE/Plugins/GridInventory_ink/ouroboros_menu_logo_approved.png'):
            with self.subTest(path=path):
                with Image.open(path) as im:
                    self.assertEqual(im.size,(2560,1440))
                    self.assertLessEqual(im.convert('RGBA').getbbox()[3],612)
    def test_both_movies_retain_native_actions(self):
        orig=Movie.read(ROOT/'authoring/upstream/startmenu.swf')
        expected=[hashlib.sha256(d).digest() for p,c,d in walk(orig.tags) if c in (12,59)]
        for path in (ROOT/'runtime/20-Main-Menu/Interface/startmenu.swf',
                     ROOT/'installer/options/material-crimson-silver/Interface/startmenu.swf'):
            with self.subTest(path=path):
                after=Movie.read(path)
                self.assertEqual(expected,[hashlib.sha256(d).digest() for p,c,d in walk(after.tags) if c in (12,59) and not (p==621 and c==12 and d==hidden_main_label_action())])
    def test_four_native_page_tabs_remain(self):
        s=(ROOT/'native/GridInventory/src/ui/OuroborosMenuTabs.cpp').read_text()
        for text in ('BACKPACK','SPELLS','SKILLS','EFFECTS','RasterEngravedTab'):
            self.assertIn(text,s)
    def test_all_11_category_insignia_remain(self):
        marks=json.loads((ROOT/'authoring/quest_emblems.json').read_text())
        self.assertEqual(len(marks),11)
    def test_silver_and_crimson_movie_differ(self):
        a=(ROOT/'runtime/20-Main-Menu/Interface/startmenu.swf').read_bytes()
        b=(ROOT/'installer/options/material-crimson-silver/Interface/startmenu.swf').read_bytes()
        self.assertNotEqual(hashlib.sha256(a).digest(),hashlib.sha256(b).digest())
    def test_native_grid_is_only_a_source_change(self):
        grid=(ROOT/'native/GridInventory/src/ui/Grid.cpp').read_text()
        self.assertIn('IM_COL32(255, 255, 255, 105)',grid)
        self.assertIn('constexpr ImU32 opacity=IM_COL32(255,255,255,153)',grid)
        self.assertFalse((ROOT/'runtime/41-Ouroboros-HUD/SKSE/Plugins/OuroborosHUD.dll').exists())

if __name__=='__main__':unittest.main(verbosity=2)
