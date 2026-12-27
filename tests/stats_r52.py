"""Read the actual art pixels and compile the production statistics sheet against a recording game/ImGui adapter."""
from pathlib import Path
import json,subprocess,tempfile,sys
from PIL import Image
import numpy as np
ROOT=Path(__file__).resolve().parents[1];SRC=ROOT/'native/GridInventory/src'
INK=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r52'
sys.path.insert(0,str(ROOT/'authoring'))
from build_stats_r52 import BOUNDS,FILLS,FIELDS
def artwork():
    source=Image.open(ROOT/'authoring/material-source/r52/reference.png').convert('RGB').crop(BOUNDS)
    clean=np.asarray(Image.open(INK/'reference-panel.png'));soft=np.asarray(Image.open(INK/'soft/reference-panel.png'));deep=np.asarray(Image.open(INK/'deep/reference-panel.png'))
    assert clean.shape==soft.shape==deep.shape==(661,640,4)
    assert all(a[138,140,3]==0 for a in [clean,soft,deep])
    labels=np.array(Image.open(INK/'labels.png'));assert labels[:,:,3].max()>0
    # These structural patches come directly from the supplied frame, with no geometric resampling.
    original=np.asarray(source)
    for x,y,w,h in [(35,115,21,28),(77,15,46,28),(119,298,42,14),(247,443,11,13),(291,244,100,7)]:
        part=np.s_[y:y+h,x:x+w]
        assert np.quantile(np.abs(clean[part][:,:,:3].astype(int)-original[part]),.98)<2,(x,y)
    for key in ['health','magicka','stamina','armor','damage','carry','regen_health','regen_magicka','regen_stamina']:
        mask=np.asarray(Image.open(INK/('ref-'+key+'-icon.png')))[:,:,3]
        a=np.asarray(Image.open(INK/'soft'/('ref-'+key+'-icon.png')))[:,:,3];b=np.asarray(Image.open(INK/'deep'/('ref-'+key+'-icon.png')))[:,:,3]
        assert np.any((mask==0)&(a>0)&(b>a)) and np.all(b>=a),key
    for key,(x,y,w,h) in json.loads((ROOT/'authoring/material-source/r52/layout.json').read_text())['places'].items():
        assert 0<=x and 0<=y and x+w<=640 and y+h<=661,(key,x,y,w,h)
    print('Registered reference geometry, static metal correspondence, empty portrait, three contact strengths passed.')
IMGUI=r"""
#pragma once
#include <algorithm>
#include <array>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <map>
#include <string>
#include <vector>
struct ImVec2{float x=0,y=0;};using ImTextureID=std::uint64_t;using ImU32=std::uint32_t;
#define IM_COL32(r,g,b,a) (ImU32(r)|(ImU32(g)<<8)|(ImU32(b)<<16)|(ImU32(a)<<24))
struct ImFont{ImVec2 CalcTextSizeA(float px,float,float,const char* text,const char* end=nullptr,const char** remaining=nullptr){std::string v=end?std::string(text,end):std::string(text);if(remaining)*remaining=text+v.size();return {float(v.size())*px*.5f,px};}};
struct ImDrawList{
 struct Paint{ImTextureID tex;ImVec2 lo,hi,uv1,uv0;};std::vector<Paint> images;std::vector<std::string> text;std::map<std::string,float> sizes;std::map<std::string,ImVec2> at;int level=0;
 void AddImage(ImTextureID tex,ImVec2 a,ImVec2 b,ImVec2 origin,ImVec2 uv){assert(a.x<b.x&&a.y<b.y);images.push_back({tex,a,b,uv,origin});}
 void PushClipRect(ImVec2 a,ImVec2 b,bool){assert(a.x<b.x&&a.y<b.y);++level;}
 void PopClipRect(){assert(level>0);--level;}
 void AddText(ImFont*,float px,ImVec2 origin,ImU32,const char* words){assert(px>0);text.emplace_back(words);sizes[words]=px;at[words]=origin;}
 std::vector<std::pair<ImVec2,ImVec2>> bars;
 void AddLine(ImVec2,ImVec2,ImU32,float){}
 void AddRectFilled(ImVec2 a,ImVec2 b,ImU32){assert(a.x<b.x&&a.y<b.y);bars.emplace_back(a,b);}
};
enum {ImGuiPopupFlags_AnyPopupId=1};
namespace ImGui{inline ImDrawList list;inline ImDrawList* GetWindowDrawList(){return &list;}inline bool IsMouseHoveringRect(ImVec2,ImVec2){return false;}inline bool IsPopupOpen(const void*,int){return false;}inline void SetTooltip(const char*,...){}}
"""
FAKE=r"""
#pragma once
#include <imgui.h>
namespace RE{
using FormID=unsigned;
enum class ActorValue {kHealth,kMagicka,kStamina,kDamageResist,kInventoryWeight,kCarryWeight,kResistFire,kResistFrost,kResistShock,kPoisonResist,kResistMagic,kResistDisease,kHealRate,kMagickaRate,kStaminaRate,kHealRateMult,kMagickaRateMult,kStaminaRateMult};
enum class ACTOR_VALUE_MODIFIER{kDamage};
struct PlayerCharacter{
 std::array<float,32> av{},debt{};std::string name="Dovahkiin";unsigned level=24;
 struct Experience{float xp=200,levelThreshold=400;};struct Skills{Experience* data;};struct Info{Skills* skills;};
 Experience xp;Skills skills{&xp};Info info{&skills};
 static PlayerCharacter* GetSingleton(){static PlayerCharacter p;return &p;}
 PlayerCharacter* AsActorValueOwner(){return this;}float GetActorValue(ActorValue key){return av[unsigned(key)];}
 float GetActorValueModifier(ACTOR_VALUE_MODIFIER,ActorValue key){return debt[unsigned(key)];}
 const char* GetDisplayFullName(){return name.c_str();}unsigned GetLevel(){return level;}Info& GetInfoRuntimeData(){return info;}
};
}
"""
ART=r"""
#pragma once
#include "ui/OuroborosInventoryArtModel.h"
#include <imgui.h>
namespace FUI::OuroborosInventoryArt {
 inline Light mode=Light::Soft;inline Place alternate=Place::Count;inline std::vector<Place> drawn;
 inline Light Lighting(){return mode;}inline bool UsingReference(Place p){return p!=alternate;}
 inline bool PaintOverride(Place p,ImDrawList*,ImVec2,ImVec2,float){if(p!=alternate)return false;drawn.push_back(p);return true;}
}
"""
THEME=r"""
#pragma once
#include <imgui.h>
namespace FUI::Theme{
 inline bool ultra=false;inline bool UltraSilverMaterial(){return ultra;}
 inline std::vector<std::string> assets{"null"};
 inline bool RasterAssetInfo(const char* f,ImTextureID& t,int& w,int& h){auto i=std::find(assets.begin(),assets.end(),f);if(i==assets.end()){t=assets.size();assets.emplace_back(f);}else t=i-assets.begin();w=640;h=661;const std::string path=f;
 if(path=="r57/stats-base.png"){w=490;h=124;}return true;}
 inline void RasterWireFrame44(ImDrawList*,ImVec2,ImVec2,float){}
}
"""
MAIN=r"""
#include <platform.h>
#include "ui/OuroborosStatsPanel.h"
#include "ui/OuroborosInventoryArt.h"
#include "ui/Theme.h"
#include "game/OuroborosParty.h"
#include "game/OuroborosPortrait.h"
using namespace FUI;using AV=RE::ActorValue;
bool word(const char* s){auto& words=ImGui::list.text;return std::find(words.begin(),words.end(),s)!=words.end();}
float barWidth(int i){const auto& [a,b]=ImGui::list.bars[i];return b.x-a.x;}
int main(){
 auto* p=RE::PlayerCharacter::GetSingleton();
 p->av[unsigned(AV::kHealth)]=320;p->debt[unsigned(AV::kHealth)]=-80;
 p->av[unsigned(AV::kMagicka)]=240;p->av[unsigned(AV::kStamina)]=280;
 p->av[unsigned(AV::kDamageResist)]=365;p->av[unsigned(AV::kResistFire)]=45;
 p->av[unsigned(AV::kHealRate)]=1.2f;p->av[unsigned(AV::kHealRateMult)]=150;
 for(const auto size:std::vector<ImVec2>{{1280,720},{1920,1080},{3840,2160}}){
  const auto l=OuroborosLayout::Fit(size.x,size.y,12);
  auto draw=[&](){ImGui::list={};OuroborosStatsPanel::Draw(l,74,"2,864");};
  p->xp={200,400};draw();
  for(const char* label:{"Dovahkiin","Level 24","XP 200/400","Health","Magicka","Stamina","Armor","Damage","Carry Slots",
      "Fire","Frost","Shock","Poison","Health regeneration","Magicka regeneration","Stamina regeneration","Gold",
      "320","240","280","365","74","74 / 132","45%","1.8%","2,864"})assert(word(label));
  assert(ImGui::list.level==0&&ImGui::list.bars.size()==2&&std::abs(barWidth(1)/barWidth(0)-.5f)<.0001f);
  const auto& [lo,hi]=ImGui::list.bars[0];assert(std::abs(hi.y-lo.y-2*l.scale)<.001f);
  const auto& at=ImGui::list.at;
  assert(at.at("Health").y==at.at("Stamina").y&&at.at("Armor").y==at.at("Carry Slots").y);
  assert(at.at("Fire").y==at.at("Frost").y&&at.at("Shock").y==at.at("Poison").y);
  assert(at.at("Gold").y>at.at("Stamina regeneration").y&&at.at("Gold").y<l.Map({0,708,0,0}).y);
  const auto carry=OuroborosStatsPanel::CarryControl(l);assert(at.at("Carry Slots").x>=carry.x&&at.at("Armor").x<carry.x);
  assert(at.at("Carry Slots").y>carry.y&&at.at("74 / 132").y<carry.Bottom());
  for(const auto& im:ImGui::list.images){const auto& asset=Theme::assets[im.tex];assert(asset.find("fill-")==std::string::npos&&asset.find("track")==std::string::npos);}
  OuroborosParty::Snapshot f;f.actor={0xFE44,"Inigo",20};f.usedSlots=18;
  f.values[unsigned(AV::kHealth)]=250;f.values[unsigned(AV::kResistFire)]=-25;
  f.values[unsigned(AV::kMagickaRate)]=3;f.values[unsigned(AV::kMagickaRateMult)]=125;
  ImGui::list={};OuroborosStatsPanel::Draw(l,28,"105",&f);
  assert(word("Inigo")&&word("Level 20")&&word("250")&&word("18 used")&&word("28")&&word("105")&&word("-25%")&&word("3.8%"));
  assert(!word("320")&&!word("XP 200/400")&&ImGui::list.bars.empty());
  p->xp.xp=0;draw();assert(word("XP 0/400")&&ImGui::list.bars.size()==1);
  p->xp.xp=800;draw();assert(word("XP 800/400")&&ImGui::list.bars.size()==2&&barWidth(0)==barWidth(1));
  p->xp.levelThreshold=0;draw();assert(ImGui::list.bars.empty());
  p->info.skills=nullptr;draw();assert(ImGui::list.bars.empty());p->info.skills=&p->skills;
 }
 OuroborosInventoryArt::alternate=OuroborosInventoryArt::Place::PoisonIcon;
 ImGui::list={};OuroborosStatsPanel::Draw(OuroborosLayout::Fit(1920,1080,12),74,"2,864");
 assert(OuroborosInventoryArt::drawn==std::vector{OuroborosInventoryArt::Place::PoisonIcon});
}
"""
def native():
    with tempfile.TemporaryDirectory() as t:
        d=Path(t)
        forged = """#pragma once
#include "ui/OuroborosInventoryArt.h"
#include "ui/OuroborosLayout.h"
#include "ui/Theme.h"
namespace FUI::OuroborosForged {
inline bool Image(ImDrawList* dl,const char* path,OuroborosLayout::Rect r,bool){
 ImTextureID t;int w,h;Theme::RasterAssetInfo(path,t,w,h);
 dl->AddImage(t,{r.x,r.y},{r.Right(),r.Bottom()},{0,0},{1,1});return true;
}}
"""
        files={'ui/OuroborosForged.h':forged,'imgui.h':IMGUI,'platform.h':FAKE,'ui/OuroborosInventoryArt.h':ART,'ui/Theme.h':THEME,'test.cpp':MAIN,
               'ui/Grid.h':'#pragma once\nnamespace FUI::Grid{inline int SpaceUsed(){return 74;}inline int BoardOwnedCells(){return 132;}}',
               'ui/UIRoot.h':'#pragma once\n#include <imgui.h>\nnamespace FUI::UIRoot{inline ImFont face;inline ImFont* ReferenceSheetFont(){return &face;}inline ImFont* ReadableFont(){return &face;}}',
               'game/OuroborosParty.h':'#pragma once\n#include <platform.h>\nnamespace FUI::OuroborosParty{struct Member{unsigned id;std::string name;unsigned level;};struct Snapshot{Member actor;std::array<float,256> values{};std::array<float,3>poolDamage{};int usedSlots=0;float Value(RE::ActorValue v)const{return values[unsigned(v)];}};}',
               'game/OuroborosPortrait.h':'#pragma once\n#include <platform.h>\nnamespace FUI::OuroborosPortrait{inline RE::FormID last=0;inline bool DrawActor(ImDrawList*,ImVec2,ImVec2,RE::FormID id){last=id;return true;}}'}
        for k,v in files.items():
            f=d/k;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(v)
        subprocess.run(['c++','-std=c++20','-include',str(d/'platform.h'),'-I'+str(d),'-I'+str(SRC),str(d/'test.cpp'),str(SRC/'ui/OuroborosStatsPanel.cpp'),'-o',str(d/'test')],check=True)
        subprocess.run([str(d/'test')],check=True)
    print('Production native sheet compiled: visible stat columns, effective rates, changing actor, XP edge cases, gold, carry target and icon overrides passed.')
if __name__=='__main__':artwork();native()
