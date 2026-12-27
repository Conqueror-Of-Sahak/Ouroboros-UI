"""Compile the actual native DrawIdentity and its text/icon helpers."""
from pathlib import Path
import hashlib
import json
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'native/GridInventory/src/ui/OuroborosStatsPanel.cpp'
source=SOURCE.read_text()


def function(signature):
    start=source.index(signature)
    end=source.index('{',start)+1
    depth=1
    while depth:
        depth+=(source[end]=='{')-(source[end]=='}')
        end+=1
    return source[start:end]


definitions=source[source.index('constexpr float left'):source.index('Rect StatSource(')]
production='\n'.join((function('void Text('),definitions,function('Rect StatSource('),function('void StatIcon('),function('void DrawIdentity(')))
fixture=r'''
#include "ui/OuroborosStatsLayout.h"
#include <algorithm>
#include <array>
#include <cassert>
#include <cfloat>
#include <cmath>
#include <cstdio>
#include <cstring>
#include <limits>
#include <string>
#include <span>
#include <vector>
#include <iostream>
using ImU32=unsigned;
using ImTextureID=void*;
#define IM_COL32(R,G,B,A) (ImU32(R)|(ImU32(G)<<8)|(ImU32(B)<<16)|(ImU32(A)<<24))
struct ImVec2{float x{},y{};};
struct ImFont{
 ImVec2 CalcTextSizeA(float size,float maximum,float,const char* text,const char* end=nullptr,const char** remaining=nullptr){
  if(!end)end=text+std::strlen(text);const int length=int(end-text),fitting=std::min(length,int(std::min(maximum,1e8f)/(size*.53f)));
  if(remaining)*remaining=text+fitting;return {length*size*.53f,size};
 }
};
struct ImDrawList{
 struct Text{std::string value;float size;ImVec2 at;FUI::OuroborosLayout::Rect clip;};
 struct Quad{std::array<ImVec2,4> p,uv;};
 std::vector<Quad>quads;
 std::vector<Text>texts;std::vector<FUI::OuroborosLayout::Rect>clips;
 void AddImage(ImTextureID texture,ImVec2 a,ImVec2 b,ImVec2 uv0,ImVec2 uv1){AddImageQuad(texture,a,{b.x,a.y},b,{a.x,b.y},uv0,{uv1.x,uv0.y},uv1,{uv0.x,uv1.y});}
 void AddImageQuad(ImTextureID texture,ImVec2 a,ImVec2 b,ImVec2 c,ImVec2 d,ImVec2 ua,ImVec2 ub,ImVec2 uc,ImVec2 ud){assert(texture);quads.push_back({{a,b,c,d},{ua,ub,uc,ud}});}
 void PushClipRect(ImVec2 a,ImVec2 b,bool){clips.push_back({a.x,a.y,b.x-a.x,b.y-a.y});}
 void PopClipRect(){assert(!clips.empty());clips.pop_back();}
 void AddText(ImFont*,float size,ImVec2 at,ImU32,const char* value){assert(!clips.empty());texts.push_back({value,size,at,clips.back()});}
};
namespace RE{
 enum class ActorValue{kHealth,kMagicka,kStamina,kDamageResist,kResistFire,kResistFrost,kResistShock,kPoisonResist,kHealRate,kMagickaRate,kStaminaRate,kHealRateMult,kMagickaRateMult,kStaminaRateMult};
}
namespace ImGui{
 ImDrawList draw;ImDrawList* GetWindowDrawList(){return &draw;}bool IsMouseHoveringRect(ImVec2,ImVec2){return false;}
 template<class...T>void SetTooltip(const char*,T...){}
}
namespace FUI{
namespace OuroborosInventoryArt{
 enum class Place{HealthIcon,MagickaIcon,StaminaIcon,ArmorIcon,DamageIcon,CarryIcon,FireIcon,FrostIcon,ShockIcon,PoisonIcon,RegenHealthIcon,RegenMagickaIcon,RegenStaminaIcon,GoldIcon};
 bool PaintOverride(Place,ImDrawList*,ImVec2,ImVec2,float){return false;}
}
namespace OuroborosForged{
 struct Icon{std::string path;OuroborosLayout::Rect box;};std::vector<Icon>icons;
 bool Image(ImDrawList*,const char* path,OuroborosLayout::Rect box,bool){icons.push_back({path,box});return true;}
}
namespace UIRoot{ImFont font;ImFont* ReferenceFont(){return &font;}bool GamepadInputActive(){return false;}bool HasBlockingWindow(){return false;}}
namespace Grid{int SpaceUsed(){return 78;}int BoardOwnedCells(){return 153;}int GoldAmount(){return 2864;}}
namespace OuroborosParty{
 struct Snapshot{
  struct{unsigned id{0x14};std::string name="Dovahkiin",race="Nord";unsigned level{24};}actor;
  float experience=700,levelThreshold=1000;std::array<float,256>values{};std::array<float,3>poolDamage{};
  float damage=74;int usedSlots=31,gold=12345;
  float Value(RE::ActorValue v)const{return values[std::size_t(v)];}
 };
}
namespace OuroborosPortrait{bool missing=false;int portraits=0;
 bool DrawMaskedActor(ImDrawList*,ImVec2 a,ImVec2 b,unsigned,std::span<const OuroborosLayout::Point> aperture){++portraits;assert(a.x<b.x&&a.y<b.y&&aperture.size()==11);return !missing;}}
namespace OuroborosConceptInventory62{int frames=0;void Stats(ImDrawList*,const OuroborosLayout::Layout&){++frames;}
 OuroborosLayout::Rect Screen(const OuroborosLayout::Layout& l,OuroborosLayout::Rect r){return l.Map(OuroborosLayout::Concept(r));}}
namespace OuroborosCrystalBar{enum class Material{Experience};std::vector<float>fills;
 void Draw(ImDrawList*,ImVec2,ImVec2,float progress,ImU32,Material){fills.push_back(progress);}}
}
#include "ui/OuroborosApprovedReference79.h"
namespace FUI{
namespace OuroborosStatsPanel{using Rect=OuroborosLayout::Rect;
'''+production+r'''
}
}
int main(){using namespace FUI;unsigned cases=0;
 for(auto size:{OuroborosLayout::Point{1280,720},OuroborosLayout::Point{1920,1080},OuroborosLayout::Point{3440,1440}})
 for(bool follower:{false,true})for(bool invalid:{false,true})for(bool missing:{false,true}){
  ImGui::draw={};OuroborosForged::icons.clear();OuroborosCrystalBar::fills.clear();OuroborosPortrait::portraits=OuroborosConceptInventory62::frames=0;OuroborosPortrait::missing=missing;
  const auto layout=OuroborosLayout::FitInventory(size.x,size.y,10);OuroborosParty::Snapshot selected;
  selected.actor.id=follower?0x101:0x14;selected.actor.name="A very long live actor name that must remain inside the right-side identity header without spilling into the model";
  selected.values.fill(invalid?std::numeric_limits<float>::quiet_NaN():20.f);
  if(invalid){selected.damage=std::numeric_limits<float>::infinity();selected.experience=std::numeric_limits<float>::quiet_NaN();}
  OuroborosStatsPanel::DrawIdentity(layout,&selected);
  assert(OuroborosPortrait::portraits==1&&OuroborosConceptInventory62::frames==1&&OuroborosForged::icons.empty());
  bool carry=false,gold=false,race=false,name=false,xp=false,heading=false;
  for(const auto& text:ImGui::draw.texts){
   assert(text.clip.x>layout.character.Right()&&text.clip.Right()<=size.x+.01f&&text.clip.y>=0&&text.clip.Bottom()<=size.y+.01f);
   assert(text.value.find("nan")==std::string::npos&&text.value.find("inf")==std::string::npos);
   carry|=text.value==(follower?"31 used":"78 / 153");gold|=text.value==(follower?"12,345":"2,864");
   heading|=text.value=="RESISTANCES";race|=text.value.find("Nord")!=std::string::npos;name|=text.value.starts_with("A VERY LONG")&&text.value.ends_with("...");xp|=text.value.starts_with("XP ");
  }
  if(!(carry&&gold&&race&&name&&heading&&xp==(!follower&&!invalid))){for(const auto& t:ImGui::draw.texts)std::cerr<<t.value<<"\n";}
  assert(carry&&gold&&race&&name&&heading&&xp==(!follower&&!invalid));
  assert(OuroborosCrystalBar::fills.size()==std::size_t(!follower&&!invalid));
  if(!OuroborosCrystalBar::fills.empty())assert(std::abs(OuroborosCrystalBar::fills[0]-.7f)<.0001f);
  namespace R=OuroborosApprovedReference79;
  const R::Component* glyphs[]={&R::GlyphHealth,&R::GlyphMagicka,&R::GlyphStamina,&R::GlyphArmor,&R::GlyphDamage,&R::GlyphCarry,&R::GlyphFire,&R::GlyphFrost,&R::GlyphShock,&R::GlyphPoison};
  std::size_t at=0;
  for(const auto* glyph:glyphs){
   const auto box=OuroborosConceptInventory62::Screen(layout,glyph->target);
   assert(box.x>layout.character.Right()&&box.Right()<=layout.stats.Right()+.01f);
   for(const auto& source:glyph->quads){
    assert(at<ImGui::draw.quads.size());const auto& q=ImGui::draw.quads[at++];
    const std::array<ImVec2,4> points{{{source.tl,source.top},{source.tr,source.top},{source.br,source.bottom},{source.bl,source.bottom}}};
    for(unsigned k=0;k<4;++k){
     assert(std::abs(q.uv[k].x-points[k].x/1585.f)<.00001f&&std::abs(q.uv[k].y-points[k].y/992.f)<.00001f);
     assert(std::abs(q.p[k].x-(box.x+(points[k].x-glyph->bounds.x)*box.w/glyph->bounds.w))<.001f);
     assert(std::abs(q.p[k].y-(box.y+(points[k].y-glyph->bounds.y)*box.h/glyph->bounds.h))<.001f);
    }
   }
  }
  assert(at==ImGui::draw.quads.size()&&at>0);
  ++cases;
 }
 ImGui::draw={};OuroborosStatsPanel::DrawIdentity(OuroborosLayout::FitInventory(1920,1080,10),nullptr);assert(ImGui::draw.texts.empty());
 std::cout<<cases<<" actual DrawIdentity cases: 10 original atlas glyphs with exact UV/target quads, live RESISTANCES heading, far-right fields, separate header, portrait fallback, clipped long name, preserved153 capacity, grouped gold, finite values and XP gating passed.\n";
}
'''
with tempfile.TemporaryDirectory(prefix='ouroboros-stats-identity-') as temporary:
    directory=Path(temporary);cpp=directory/'fixture.cpp';binary=directory/'check';cpp.write_text(fixture)
    (directory/'ui').mkdir()
    (directory/'ui/Theme.h').write_text('#pragma once\nnamespace FUI::Theme { inline bool RasterAssetInfo(const char* name,ImTextureID& texture,int& w,int& h){assert(std::string(name)=="r79/approved-inventory-reference.png");texture=reinterpret_cast<ImTextureID>(1);w=1585;h=992;return true;} }\n')
    subprocess.run(['g++','-std=c++23','-O2','-UNDEBUG','-I'+str(directory),'-I'+str(ROOT/'native/GridInventory/src'),str(cpp),'-o',str(binary)],check=True)
    checked=subprocess.run([str(binary)],capture_output=True,text=True)
    if checked.returncode:raise RuntimeError(checked.stderr)
    print(checked.stdout,end='')
report={'passed':True,'scope':'Compiled production DrawIdentity, Text and actual approved-reference PaintAt with input/draw recorders; all ten glyph UVs and targets checked',
        'source':str(SOURCE.relative_to(ROOT)),'sha256':hashlib.sha256(SOURCE.read_bytes()).hexdigest(),'output':checked.stdout.strip(),'gameTested':False}
destination=ROOT/'docs/qa-r79-correction';destination.mkdir(parents=True,exist_ok=True)
(destination/'stats-identity-contract.json').write_text(json.dumps(report,indent=2)+'\n')
