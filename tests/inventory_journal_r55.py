"""Validate R55 against a merged R54 tree. Run python tests/inventory_journal_r55.py R54_ROOT."""
import argparse
import subprocess
import sys
import tempfile
from pathlib import Path
import numpy as np
from PIL import Image
from xml.etree import ElementTree as ET
from stats_r52 import IMGUI

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'authoring'))
from build_materials_r55 import full_silver, OUT
from build_portal_r49 import THEMES, lookup
from swf import Movie

def material_and_movies(base):
    cover=ROOT/'PC-Preview/art-r54/pause-cover.png'
    assert (OUT/'journal-cover.png').read_bytes()==cover.read_bytes()==(base/cover.relative_to(ROOT)).read_bytes()
    ground=np.asarray(Image.open(OUT/'grid-silver.png'))
    expected=((full_silver()+2)//5).astype(np.uint8)
    assert ground.shape==(1024,1024,3) and np.array_equal(ground,np.repeat(expected[:,:,None],3,axis=2))
    assert np.unique(ground).size>16 and ground.max()<=51
    names={f.relative_to(ROOT) for part in ['runtime','installer/options'] for f in (ROOT/part).rglob('*.swf')}
    skin={d.relative_to(ROOT)/'Interface/Ouroboros/ouroboros_theme.swf' for d in THEMES}
    common=THEMES[0].relative_to(ROOT)/'Interface/Ouroboros'
    new={common/('save_'+kind+'_r55.swf') for kind in ('blank','track','thumb','focus')}
    for rel in names-new-skin:
        assert (ROOT/rel).read_bytes()==(base/rel).read_bytes(),rel
    for rel in skin:
        old=Movie.read(base/rel);now=Movie.read(ROOT/rel)
        assert old.header==now.header and len(old.tags)==len(now.tags)
        changed=[(x,y) for x,y in zip(old.tags,now.tags) if x!=y]
        assert len(changed)==1
        (a,b),(c,d)=changed[0];assert a==c==59 and b[:2]==d[:2]
        assert lookup(old)[int.from_bytes(b[:2],'little')]=='OuroborosThemeAssets'
        assert all(('save_'+kind+'_r55').encode() in d for kind in ('blank','focus','track','thumb'))
    for f in new:
        movie=Movie.read(ROOT/f)
        assert not any(t in (12,59) for t,_ in movie.tags),f
    config=ET.parse(ROOT/'build-tools/R55-Update/fomod/ModuleConfig.xml')
    group=config.find('.//group');assert group.attrib['type']=='SelectExactlyOne'
    assert {x.attrib['source'] for x in config.iter('folder')}=={'base','options\\UltraSilver','options\\Silver','options\\Crimson'}
    print('Journal book matches R54 exactly, all silver pixels at 20%, four passive Save surfaces, three compiled class replacements,',len(names-new-skin),'other unchanged game movies.')
    for n in ['src/ui/OuroborosLayout.h','src/ui/OuroborosEquipmentArtR31.h','src/ui/OuroborosLockedCellRules.h','src/ui/OuroborosCarrySlotsRules.h']:
        f=Path('native/GridInventory')/n
        if (base/f).is_file():assert (ROOT/f).read_bytes()==(base/f).read_bytes(),f

def bands():
    files={
     'imgui.h':IMGUI,
     'ui/UIRoot.h':'#include <imgui.h>\nnamespace FUI::UIRoot{inline ImFont font;inline ImFont* ReadableFont(){return &font;}}',
     'ui/Theme.h':'#include <imgui.h>\nnamespace FUI::Theme{inline void RasterWireFrame44(ImDrawList*,ImVec2 a,ImVec2 b,float){assert(b.x>a.x&&b.y>a.y);}}',
     'ui/Grid.h':'namespace FUI::Grid{inline int SpaceUsed(){return 74;}inline int BoardOwnedCells(){return 132;}}',
     'game/OuroborosParty.h':'''
#pragma once
#include <imgui.h>
namespace RE{using FormID=unsigned;}
namespace FUI::OuroborosParty{struct Member{unsigned id;};struct Snapshot{Member actor;std::vector<Member> members;int usedSlots{};};}
''',
     'test.cpp':'''
#include "ui/OuroborosInventoryBands55.h"
using namespace FUI;
namespace FUI::OuroborosStatsPanel{OuroborosLayout::Rect LedgerRect(const OuroborosLayout::Layout& l){
 return {l.left.x+8,l.left.y+l.left.h*.7f,l.left.w-16,26*l.scale};}}
bool word(const std::string& w){return std::find(ImGui::list.text.begin(),ImGui::list.text.end(),w)!=ImGui::list.text.end();}
int main(){
 OuroborosParty::Snapshot s;s.actor={0x14};s.members={{0x14},{0xFE44}};
 for(auto size:std::array<ImVec2,3>{{{1280,720},{2560,1440},{3840,2160}}}){
  auto l=OuroborosLayout::Fit(size.x,size.y,12);ImGui::list={};
  OuroborosInventoryBands::Draw(l,&s);
  assert(word("Backpack")&&word("74 / 132 slots")&&word("1 / 2")&&ImGui::list.level==0);
  auto follower=s;follower.actor={0xFE44};follower.usedSlots=7;
  ImGui::list={};OuroborosInventoryBands::Draw(l,&follower);assert(word("2 / 2")&&word("7 slots used"));
  assert(!word("Value")&&!word("Weight")&&!word("Select an item"));
 }
}'''
    }
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp)
        for n,s in files.items():
            f=p/n;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(s)
        subprocess.run(['c++','-std=c++20','-I'+str(p),'-I'+str(ROOT/'native/GridInventory/src'),str(p/'test.cpp'),'-o',str(p/'verify')],check=True)
        subprocess.run([str(p/'verify')],check=True)
    print('Live inventory bands at 720p, 1440p and 4K: live backpack/party counts, party switch and balanced clipping.')

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('r54_source',type=Path);args=parser.parse_args()
    material_and_movies(args.r54_source);bands()
