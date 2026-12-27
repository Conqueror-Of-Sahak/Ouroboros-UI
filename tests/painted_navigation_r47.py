"""Exercise actual navigation drawing calls against a headless ImGui recorder."""
import hashlib
import re
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT/'native/GridInventory/src'
ART = ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
FILES = ['ouroboros_tab_inventory_v061.png', 'ouroboros_tab_magic_v061.png',
         'ouroboros_tab_skill_tree_v061.png', 'ouroboros_tab_map_v061.png', 'ouroboros_menu_journal_r47.png',
         'ouroboros_menu_stats_r47.png', 'ouroboros_menu_system_r47.png', 'ouroboros_player_ouroboros_r47.png']
SHA_SWORD = '19185b38d8922eae547d0ab0ef45912ab2de9853be73e97d7344d35dabfaaa0a'


def sources():
    assert hashlib.sha256((ART/FILES[0]).read_bytes()).hexdigest() == SHA_SWORD
    js = (ROOT/'PC-Preview/unified-menu-r44.js').read_text()
    icons = re.findall(r"'([a-z]+)'", re.search(r'const emblems=\[(.*?)\];',js,re.S)[1])
    assert icons == ['inventory','magic','perks','map','journal','stats','system']
    filenames = ['r60/tabs/'+key+'.png' for key in icons]
    native = (SRC/'ui/OuroborosMenuTabs.cpp').read_text()
    assert re.findall(r'"([^"]+\.png)"',re.search(r'const char\* art\[\]=\{(.*?)\};',native,re.S)[1]) == filenames
    for name in filenames:
        with Image.open(ART/name) as img:
            assert img.size == (512,512) and img.mode == 'RGBA'
            box=img.getchannel('A').getbbox()
            assert box[0]>=4 and box[1]>=4 and max(box[2]-box[0],box[3]-box[1])>=480
    for number, name in enumerate(FILES):
        with Image.open(ART/name) as im:
            assert im.mode == 'RGBA' and im.width == im.height
            a = im.getchannel('A')
            assert a.getextrema() == (0,255)
            # Two original Perk Tree corner pixels have alpha 1 of 255.
            assert all(a.getpixel(p)<=1 for p in [(0,0),(im.width-1,0),(0,im.height-1),(im.width-1,im.height-1)])
            for size in (24,29,36,48,64):
                small = a.resize((size,size),Image.Resampling.LANCZOS)
                assert sum(small.histogram()[48:]) > size*size*.1, name
                if number == 7: assert small.getpixel((size//2,size//2)) == 0
    return filenames,native[native.index('    void Draw(const OuroborosLayout::Layout& layout)'):].rsplit('\n}',1)[0]


IMGUI = r"""
#pragma once
#include <vector>
#include <string>
#include <cstdint>
#include <cassert>
struct ImVec2 { float x,y; };
using ImU32=std::uint32_t;
#define IM_COL32(r,g,b,a) ((ImU32(r))|(ImU32(g)<<8)|(ImU32(b)<<16)|(ImU32(a)<<24))
#define IM_COL32_A_MASK 0xff000000u
#define IM_COL32_A_SHIFT 24
using ImTextureID=uintptr_t;
struct Vert {ImU32 col;};
struct Vertices:std::vector<Vert> {int Size=0; void add(){push_back({0xffffffffu});++Size;}};
#define IM_COL32_WHITE 0xffffffffu
constexpr int ImGuiMouseButton_Left=0;
struct Dot { ImVec2 p; float radius; ImU32 color; };
struct ImDrawList {
    std::vector<Dot> dots;
    std::vector<std::pair<ImVec2,ImVec2>> images; Vertices VtxBuffer;
    void AddImage(ImTextureID,ImVec2 from,ImVec2 to){images.emplace_back(from,to);VtxBuffer.add();}
    void AddCircleFilled(ImVec2 p,float r,ImU32 c,int){dots.push_back({p,r,c});}
    void AddRect(ImVec2,ImVec2,ImU32,float,int,float){}
    void AddLine(ImVec2 a,ImVec2 b,ImU32,float){assert(b.x>a.x);assert(a.y==b.y);}
};
namespace ImGui {
    int frame=0; double GetTime(){return frame*.2;} int GetFrameCount(){return frame;}
    ImDrawList recorder; int click=-1,submitted=0;
    ImDrawList* GetForegroundDrawList(){return &recorder;}
    void PushID(int){} void PushID(const char*){} void PopID(){}
    void BeginDisabled(bool){} void EndDisabled(){} void SetCursorScreenPos(ImVec2){}
    bool InvisibleButton(const char* key,ImVec2){return std::string(key)=="page" && submitted++==click;}
    bool IsItemHovered(){return false;}bool IsItemFocused(){return submitted==7;}bool IsItemActive(){return false;}bool IsMouseDown(int){return false;}
    void SetTooltip(const char*,const char*){} void PushFont(void*,float){} void PopFont(){}
}
"""

STUBS = r"""
#include <algorithm>
#include <array>
#include <cassert>
#include <cmath>
#include <cstring>
#include <string>
#include <vector>
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosTextureMetrics.h"
#include "ui/OuroborosNavigationRules.h"
#include "ui/OuroborosTabBar.h"
namespace FUI {
namespace Rule=OuroborosNavigationRules;
int active,selected=-1;bool deviceIsPad=true;
std::vector<std::string> pictures,labels;
ImVec2 first,last;
namespace OuroborosFogMorph {void KeepNavigation(ImDrawList*){}}
namespace OuroborosMenuController{
using Destination=Rule::Destination;
auto HighlightedTab(){return Rule::kTabs[active];}
std::string TabKeyLabel(int d){return d<0?"LB":"RB";}
bool PromptGamepad(){return deviceIsPad;}bool NativeTabsVisible(){return false;}
}
namespace Theme{
float SnapAbs(float x){return x;}
ImVec2 TrackedSize(const char* t,float size,float){return {float(std::strlen(t))*size*.5f,size};}
void TextEngraved(ImDrawList*,ImVec2,ImU32,const char* text,float,float,bool){labels.emplace_back(text);}
bool RasterAssetInfo(const char* name,ImTextureID& texture,int& w,int& h){
    pictures.emplace_back(name);texture=1;w=h=512;return true;}
}
namespace UIRoot{void* ReferenceFont(){return nullptr;}bool HasBlockingWindow(){return false;}bool TransitionBusy(){return false;}}
namespace Grid{bool IsHolding(){return false;}}
namespace OuroborosMenuTabs{void Step(int){} void Select(Rule::Destination d){selected=Rule::TabIndex(d);}
"""

MAIN = r"""
} }
int main(int argc,char** names){
    using namespace FUI;
    assert(argc==8);
    constexpr std::array<const char*,7> captions={"INVENTORY","MAGIC","PERK TREE","MAP","JOURNAL","GENERAL STATS","SYSTEM"};
    for(auto size:{OuroborosLayout::Point{1280,720},{1536,864},{1920,1080},{3440,1440},{1280,1024},{3840,2160}}) {
        const auto layout=OuroborosLayout::Fit(size.x,size.y,12);
        const int upload=OuroborosTextureMetrics::UploadLimit(names[1],size.x);
        assert(upload>=layout.navEmblem.w && upload<=512);
        for(bool pad: {true,false}) for(active=0;active<7;++active){
            deviceIsPad=pad;
            pictures.clear();labels.clear();ImGui::recorder.dots.clear();ImGui::recorder.images.clear();ImGui::frame+=2;
            ImGui::submitted=0;ImGui::click=(active+1)%7;selected=-1;
            OuroborosMenuTabs::Draw(layout);
            const auto& dots=ImGui::recorder.dots;
            assert(pictures.size()==4 && pictures[0]=="r60/tab-backdrop.png" && pictures[1]==names[1+active]);
            assert(pictures[2]==names[1+(active+6)%7] && pictures[3]==names[1+(active+1)%7]);
            assert(labels.size()==(pad?5:3) && labels[0]==captions[active]);
            assert(labels[1]==captions[(active+6)%7] && labels[pad?3:2]==captions[(active+1)%7]);
            assert(dots.size()==7 && ImGui::submitted==7 && selected==ImGui::click);
            const auto [first,last]=ImGui::recorder.images[1];
            assert(std::abs(last.x-first.x-77.f*layout.scale)<.01f && last.y<layout.navTitle.y);
            for(int j=0;j<2;++j){
                const auto [start,end]=ImGui::recorder.images[2+j];
                assert(std::abs(end.x-start.x-62.f*layout.scale)<.01f);
                assert(end.y < layout.navNeighbours[j].y+84.f*layout.scale);
            }
            assert(layout.navTitle.Bottom()<=layout.tabs[0].y && layout.tabs[0].Bottom()<layout.shell.y);
            for(int i=0;i<7;++i){
                const auto& r=layout.tabs[i];
                assert(r.y+.01f>=last.y && dots[i].p.y>last.y);
                assert(std::abs(dots[i].p.x-(r.x+r.w*.5f))<.01f);
                assert((dots[i].color==IM_COL32(224,224,224,255))==(i==active));
                assert(OuroborosLayout::NavigationHit(layout,{dots[i].p.x,dots[i].p.y}));
                if(i)assert(dots[i].p.x>dots[i-1].p.x);
            }
        }
    }
}
"""


if __name__ == '__main__':
    files,draw=sources()
    with tempfile.TemporaryDirectory() as tmp:
        temp=Path(tmp);(temp/'imgui.h').write_text(IMGUI)
        file=temp/'draw.cpp';file.write_text(STUBS+draw+MAIN)
        run=temp/'draw'
        subprocess.run(['c++','-std=c++20','-I'+str(temp),'-I'+str(SRC),str(file),'-o',str(run)],check=True)
        subprocess.run([str(run),*files],check=True)
    print('84 native header draws passed for mouse and gamepad. Seven 512px tab icons and three stacked slots verified.')
