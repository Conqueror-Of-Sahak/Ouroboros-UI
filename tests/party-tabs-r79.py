"""Compile the production live portrait and party-tab rendering contracts."""
from pathlib import Path
import hashlib
import json
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
party_path = ROOT/'native/GridInventory/src/game/OuroborosParty.cpp'
portrait_path = ROOT/'native/GridInventory/src/game/OuroborosPortrait.cpp'


def function(path, signature):
    source = path.read_text()
    start = source.index(signature)
    end = source.index('{', start)+1
    depth = 1
    while depth:
        depth += (source[end] == '{')-(source[end] == '}')
        end += 1
    return source[start:end]


fixture = r'''
#include "ui/OuroborosStatsLayout.h"
#include "game/OuroborosPartyRules.h"
#include <cassert>
#include <cmath>
#include <cstdint>
#include <map>
#include <memory>
#include <string>
#include <vector>
#include <iostream>
using ImU32=std::uint32_t;using ImTextureID=std::uintptr_t;
#define IM_COL32_WHITE 0xffffffffu
constexpr int ImDrawFlags_RoundCornersTop=3;
struct ImVec2{float x{},y{};};
namespace RE{using FormID=std::uint32_t;}
struct Portrait{ImTextureID actor;ImVec2 lo,hi,uv0,uv1;ImU32 colour;float radius;int corners;};
std::vector<std::string>order;
struct ImDrawList{
 std::vector<Portrait>photos;
 void AddImageRounded(ImTextureID t,ImVec2 lo,ImVec2 hi,ImVec2 a,ImVec2 b,ImU32 c,float radius,int flags){photos.push_back({t,lo,hi,a,b,c,radius,flags});order.push_back("photo");}
};
namespace ImGui{
 ImDrawList draw;ImVec2 cursor;bool disabled=false;int current=0,clicked=-1,hovered=-1;
 struct Button{int id;std::string name;ImVec2 at,size;};std::vector<Button>buttons;std::vector<std::string>tips;
 ImDrawList* GetWindowDrawList(){return &draw;}
 void PushFont(void*,float){}void PopFont(){}void BeginDisabled(bool value){disabled=value;}void EndDisabled(){disabled=false;}
 void PushID(int value){current=value;}void PopID(){current=0;}void SetCursorScreenPos(ImVec2 value){cursor=value;}
 bool InvisibleButton(const char* name,ImVec2 size){buttons.push_back({current,name,cursor,size});return !disabled&&clicked==current;}
 bool IsItemHovered(){return hovered==current;}void SetTooltip(const char*,const char* value){tips.emplace_back(value);}
}
namespace FUI{
namespace Grid{bool holding=false;bool IsHolding(){return holding;}}
namespace UIRoot{bool blocked=false,pad=false;void* ReferenceFont(){return nullptr;}bool HasBlockingWindow(bool){return blocked;}bool GamepadInputActive(){return pad;}}
namespace Theme{int fallbacks=0;float SnapAbs(float v){return std::round(v);}void RasterWireIcon44(ImDrawList*,const char*,ImVec2,ImVec2){++fallbacks;}}
namespace OuroborosPortrait{
 constexpr float Width=256,Height=240;
 struct View{std::uintptr_t id{};explicit operator bool()const{return id!=0;}void* Get()const{return reinterpret_cast<void*>(id);}};
 struct Capture{View view;};std::map<RE::FormID,Capture>images;
'''+function(portrait_path,'bool DrawFramedActor(')+r'''
}
namespace OuroborosConceptInventory62{
 struct Frame{std::size_t slot;bool selected;};std::vector<Frame>frames;
 void PartySlot(ImDrawList*,const OuroborosLayout::Layout&,std::size_t slot,bool selected){frames.push_back({slot,selected});order.push_back("frame");}
}
namespace OuroborosParty{
 struct Member{RE::FormID id;std::string name;};struct Snapshot{std::vector<Member>members;Member actor;};
 std::shared_ptr<Snapshot>snapshot;RE::FormID picked=0;int stepped=0;
 auto Read(){return snapshot;}void Select(RE::FormID id){picked=id;}void Step(int direction){stepped=direction;}
 std::vector<std::string>labels;void Label(ImDrawList*,ImVec2,ImVec2,const char* text,float){labels.emplace_back(text);}
'''+function(party_path,'void DrawTabs(')+r'''
}
}
bool near(float a,float b){return std::abs(a-b)<.01f;}
void reset(){ImGui::draw={};ImGui::buttons.clear();ImGui::tips.clear();ImGui::disabled=false;ImGui::clicked=ImGui::hovered=-1;
 FUI::OuroborosParty::picked=0;FUI::OuroborosParty::stepped=0;FUI::OuroborosParty::labels.clear();FUI::OuroborosConceptInventory62::frames.clear();order.clear();FUI::Theme::fallbacks=0;}
int main(){using namespace FUI;using namespace OuroborosParty;
 snapshot=std::make_shared<Snapshot>();for(int i=0;i<7;++i){const RE::FormID id=i==0?0x14:0x100+i;snapshot->members.push_back({id,"member"+std::to_string(i)});OuroborosPortrait::images[id]={{id}};}
 unsigned cases=0;
 for(const auto size:{OuroborosLayout::Point{1280,720},OuroborosLayout::Point{1920,1080},OuroborosLayout::Point{3440,1440}}){
  const auto layout=OuroborosLayout::FitInventory(size.x,size.y,10);
  for(int selected=0;selected<7;++selected)for(bool blocked:{false,true})for(bool held:{false,true})for(bool pad:{false,true}){
   reset();UIRoot::blocked=blocked;Grid::holding=held;UIRoot::pad=pad;snapshot->actor=snapshot->members[selected];
   const auto start=OuroborosPartyRules::PageStart(selected,7),count=std::min(std::size_t(5),7-start);
   ImGui::hovered=ImGui::clicked=snapshot->members[start].id;DrawTabs(layout);
   assert(ImGui::draw.photos.size()==count&&OuroborosConceptInventory62::frames.size()==count&&ImGui::buttons.size()==count+2);
   assert(picked==(!blocked&&!held?snapshot->members[start].id:0));assert(ImGui::tips.front()==snapshot->members[start].name);
   assert(labels.size()==2&&labels[0]==(pad?"LT":"<")&&labels[1]==(pad?"RT":">"));
   for(std::size_t slot=0;slot<count;++slot){
    const bool raised=slot+start==std::size_t(selected);const auto& b=ImGui::buttons[slot];const auto& p=ImGui::draw.photos[slot];
    const float normalX=slot?168.f+(slot-1)*45.f:119.f,normalWidth=slot?44.f:47.f;
    const auto scene=OuroborosInventoryLayout79::Scene({normalX,raised?122.f:135.f,normalWidth,raised?59.f:46.f});
    const auto expected=layout.Map(OuroborosLayout::Approved(scene));
    assert(near(b.at.x,expected.x)&&near(b.at.y,expected.y)&&near(b.size.x,expected.w)&&near(b.size.y,expected.h));
    assert(p.actor==snapshot->members[start+slot].id&&p.colour==IM_COL32_WHITE&&p.corners==ImDrawFlags_RoundCornersTop);
    assert(p.uv0.x>=0&&p.uv0.y>=0&&p.uv1.x<=1&&p.uv1.y<=1);
    assert(near((p.hi.x-p.lo.x)/(p.hi.y-p.lo.y),(p.uv1.x-p.uv0.x)*256/((p.uv1.y-p.uv0.y)*240)));
    assert(p.radius>0&&order[slot*2]=="photo"&&order[slot*2+1]=="frame");
    assert(OuroborosConceptInventory62::frames[slot].selected==raised);
   }
   ++cases;
  }
 }
 reset();UIRoot::blocked=false;Grid::holding=false;snapshot->actor=snapshot->members[0];ImGui::clicked=3401;DrawTabs(OuroborosLayout::FitInventory(1920,1080,10));assert(stepped==1);
 reset();ImGui::clicked=3400;DrawTabs(OuroborosLayout::FitInventory(1920,1080,10));assert(stepped==-1);
 reset();OuroborosPortrait::images.erase(0x14);DrawTabs(OuroborosLayout::FitInventory(1920,1080,10));assert(Theme::fallbacks==1&&ImGui::draw.photos.size()==4);
 std::cout<<cases<<" live party cases: raised selected tab, all live portraits, uniform crop, top-only rounding, opaque images, photo-before-chrome, hover names, preserved selection/trigger gates passed.\n";
}
'''
with tempfile.TemporaryDirectory(prefix='ouroboros-party-tabs-') as temporary:
    directory = Path(temporary)
    cpp, binary = directory/'fixture.cpp', directory/'check'
    cpp.write_text(fixture)
    subprocess.run(['g++', '-std=c++23', '-O2', '-UNDEBUG', '-I'+str(ROOT/'native/GridInventory/src'), str(cpp), '-o', str(binary)], check=True)
    checked = subprocess.run([str(binary)], check=True, capture_output=True, text=True)
    print(checked.stdout, end='')
report = {'passed': True, 'scope': 'Compiled production DrawTabs and DrawFramedActor with input/draw recorders',
          'sources': {str(p.relative_to(ROOT)): hashlib.sha256(p.read_bytes()).hexdigest() for p in (party_path,portrait_path)},
          'output': checked.stdout.strip(), 'gameTested': False}
destination = ROOT/'docs/qa-r79-correction'
destination.mkdir(parents=True, exist_ok=True)
(destination/'party-tabs-contract.json').write_text(json.dumps(report, indent=2)+'\n')
