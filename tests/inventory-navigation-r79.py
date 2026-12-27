"""Compile the production shared navigation and exercise real menu draw/click paths.

The recording adapter provides ImGui/game dependencies; it is not a renderer.
"""
from pathlib import Path
import hashlib,json,struct,subprocess,tempfile
ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'native/GridInventory/src'
header=SRC/'ui/OuroborosConceptNavigation62.h'
tabs=SRC/'ui/OuroborosMenuTabs.cpp'
def function(source,signature):
 start=source.index(signature);end=source.index('{',start)+1;depth=1
 while depth:
  depth+=(source[end]=='{')-(source[end]=='}');end+=1
 return source[start:end]
source=header.read_text()
production='\n'.join(function(source,s) for s in (
 'inline Profile OriginalProfile(','inline Rect Move(','inline Profile Get(',
 'inline Rect TabSource(','inline Layout Fit(','inline Rect Key(','inline Rect Icon(',
 'inline bool PaintReferenceTab(','inline void InventoryTab(','inline void Paint(','inline bool Hit('))
bar='template<std::size_t N,class Paint>\n'+function((SRC/'ui/OuroborosTabBar.h').read_text(),'int Draw(')
draw=function(tabs.read_text(),'void Draw(')
art=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
atlas=art/'r79/approved-inventory-reference.png'
assert hashlib.sha256(atlas.read_bytes()).hexdigest()=='3cd25649893f34a0071bc8856d10734b6a3290fcfc4269cfca3340d0faeeedf1'
dimensions={'r79/approved-inventory-reference.png':struct.unpack('>II',atlas.read_bytes()[16:24])}
entries=','.join('{"'+name+'",{'+str(size[0])+','+str(size[1])+'}}' for name,size in dimensions.items())
fixture=r'''
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosMagicLayout.h"
#include "ui/OuroborosSharedMenuLayout79.h"
#include "ui/OuroborosReferenceNavigationData63.h"
#include "ui/OuroborosNavigationRules.h"
#include <cassert>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <map>
#include <array>
#include <algorithm>
#include <span>
#include <string>
#include <vector>
#include <iostream>
using ImU32=std::uint32_t;using ImTextureID=std::uintptr_t;
#define IM_COL32(R,G,B,A) (ImU32(R)|(ImU32(G)<<8)|(ImU32(B)<<16)|(ImU32(A)<<24))
#define IM_COL32_WHITE 0xffffffffu
constexpr int ImDrawFlags_RoundCornersTop=3,ImGuiMouseButton_Left=0;
struct ImVec2{float x{},y{};};
struct Image{ImTextureID texture;ImVec2 lo,hi,a,b;ImU32 colour;float radius;int flags;};
struct AtlasQuad{ImTextureID texture;std::array<ImVec2,4>points,uv;ImU32 colour;};
struct ImDrawList{
 std::vector<AtlasQuad>quads;
 struct Counter{unsigned Size{};}IdxBuffer;
 std::vector<Image>images,grounds;std::vector<ImU32>rimColours;int fills{},rims{};
 void AddImageQuad(ImTextureID t,ImVec2 a,ImVec2 b,ImVec2 c,ImVec2 d,ImVec2 u,ImVec2 v,ImVec2 w,ImVec2 z,ImU32 colour=IM_COL32_WHITE){quads.push_back({t,{a,b,c,d},{u,v,w,z},colour});++IdxBuffer.Size;}
 void AddRectFilled(ImVec2,ImVec2,ImU32,float,int){++fills;++IdxBuffer.Size;}
 void AddRect(ImVec2 a,ImVec2 b,ImU32 c,float,int,float thickness){assert(a.x<b.x&&a.y<b.y&&thickness>0);++rims;rimColours.push_back(c);++IdxBuffer.Size;}
 void AddLine(ImVec2,ImVec2,ImU32,float){++IdxBuffer.Size;}
 void AddImageRounded(ImTextureID t,ImVec2 a,ImVec2 b,ImVec2 u,ImVec2 v,ImU32 c,float r,int f){grounds.push_back({t,a,b,u,v,c,r,f});++IdxBuffer.Size;}
 void AddImage(ImTextureID t,ImVec2 a,ImVec2 b,ImVec2 u,ImVec2 v,ImU32 c=IM_COL32_WHITE){images.push_back({t,a,b,u,v,c,0,0});++IdxBuffer.Size;}
};
namespace ImGui{
 bool disabled=false;int current=0,clicked=-1,frame=0;ImVec2 at;std::vector<FUI::OuroborosLayout::Rect>targets;
 struct IO{ImVec2 DisplaySize{1920,1080};}io;ImDrawList recorder;
 auto& GetIO(){return io;}auto* GetForegroundDrawList(){return &recorder;}int GetFrameCount(){return frame;}
 void BeginDisabled(bool value){disabled=value;}void EndDisabled(){disabled=false;}
 void PushID(const char*){}void PushID(int value){current=value;}void PopID(){}
 void PushFont(void*,float){}void PopFont(){}void SetTooltip(const char*,const char*){}
 void SetCursorScreenPos(ImVec2 p){at=p;}
 bool InvisibleButton(const char*,ImVec2 size){targets.push_back({at.x,at.y,size.x,size.y});return !disabled&&current==clicked;}
 bool IsItemHovered(){return false;}bool IsItemFocused(){return false;}
 bool IsItemActive(){return current==clicked;}bool IsMouseDown(int){return true;}
}
namespace FUI{
namespace Rule=OuroborosNavigationRules;
int active=0,requested=-1,stepped=0;bool gamepad=true,blocked=false,holding=false,configuration=false,handoff=false;
std::vector<std::string>printed;
namespace Theme{
 std::map<std::string,std::pair<int,int>>sizes={ENTRIES};std::vector<std::string>loaded;
 bool RasterAssetInfo(const char* name,ImTextureID& texture,int& w,int& h){loaded.emplace_back(name);if(std::string(name)=="material"){texture=1;w=h=1024;return true;}
  const auto found=sizes.find(name);if(found==sizes.end())return false;texture=loaded.size()+1;w=found->second.first;h=found->second.second;return true;}
 float SnapAbs(float n){return n;}ImVec2 TrackedSize(const char* s,float n,float){return {std::strlen(s)*n*.5f,n};}
 void TextEngraved(ImDrawList*,ImVec2,ImU32,const char* s,float,float,bool){printed.emplace_back(s);}
}
}
#include "ui/OuroborosApprovedReference79.h"
namespace FUI{
namespace OuroborosConceptMaterial62{const char* Asset(){return "material";}}
namespace OuroborosConceptWorld62{
 auto Fit(float w,float h,int columns){return OuroborosMagicLayout::Fit(w,h,columns);}
 auto Screen(const OuroborosLayout::Layout& l,OuroborosLayout::Rect r){return l.Map(OuroborosLayout::Concept(r));}
}
namespace OuroborosOuterFrame79{int calls{};void Paint(ImDrawList*,OuroborosLayout::Rect r,float){assert(r.w>0&&r.h>0);++calls;}}
namespace OuroborosConceptNavigation62{
 using Rect=OuroborosLayout::Rect;using Layout=OuroborosLayout::Layout;using Profile=OuroborosReferenceNavigationData63::Profile;
'''.replace('ENTRIES',entries)+production+r'''
}
namespace OuroborosTabBar{
'''+bar+r'''
}
namespace OuroborosFogMorph{void KeepNavigation(ImDrawList*){}}
namespace Grid{int BaseCols(){return 10;}bool IsHolding(){return holding;}}
namespace UIRoot{bool HasBlockingWindow(){return blocked;}bool TransitionBusy(){return false;}void* ReferenceFont(){return nullptr;}}
namespace OuroborosMenuController{
 using Destination=Rule::Destination;
 Destination HighlightedTab(){return Rule::kTabs[active];}
 bool ConfigurationOpen(){return configuration;}bool PromptGamepad(){return gamepad;}bool NativeTabsVisible(){return false;}bool InTabHandoff(){return handoff;}
 std::string TabKeyLabel(int side){return gamepad?(side<0?"LB":"RB"):(side<0?"Q":"E");}
}
namespace OuroborosMenuTabs{
 struct HeaderRange{ImDrawList* list;unsigned first,last;};std::vector<HeaderRange>g_headerRanges;
 int g_headerFrame=-1,g_clippedFrame=-1;
 void Step(int n){stepped=n;}void Select(Rule::Destination d){requested=Rule::TabIndex(d);}
'''+draw+r'''
}
}
bool near(float a,float b){return std::abs(a-b)<.01f;}
int main(){using namespace FUI;namespace N=OuroborosConceptNavigation62;unsigned cases=0;
 const auto checkRect=[](auto r,auto screen){assert(r.w>0&&r.h>0&&r.x>=0&&r.y>=0&&r.Right()<=screen.x+.01f&&r.Bottom()<=screen.y+.01f);};
 for(auto screen:{OuroborosLayout::Point{640,480},OuroborosLayout::Point{1280,720},OuroborosLayout::Point{1920,1080},OuroborosLayout::Point{2560,1440},OuroborosLayout::Point{3440,1440},OuroborosLayout::Point{3840,2160},OuroborosLayout::Point{1280,1024}}){
  ImGui::io.DisplaySize={screen.x,screen.y};
  for(active=0;active<6;++active)for(bool config:{false,true}){
   configuration=config;
   const auto layout=N::Fit(screen.x,screen.y,10,active,configuration);assert(layout.navTitle.w==0&&layout.tabs.size()==6);
   const auto profile=N::Get(active,configuration);
   assert(near(profile.frame.w,OuroborosInventoryLayout79::Navigation.w));
   assert(near(profile.frame.x-profile.body.x,OuroborosInventoryLayout79::Navigation.x-OuroborosInventoryLayout79::Outer.x));
   for(int i=0;i<6;++i){
    const auto r=layout.tabs[i];checkRect(r,screen);checkRect(N::Icon(layout,i),screen);
    assert(N::Hit(layout,{r.x+r.w*.5f,r.y+r.h*.5f}));
    if(i)assert(layout.tabs[i-1].Right()<r.x);
    assert(near(r.Bottom(),layout.tabs[active].Bottom()));
    {auto expected=layout.Map(OuroborosLayout::Concept(N::TabSource(active,i)));assert(near(r.x,expected.x)&&near(r.y,expected.y)&&near(r.w,expected.w)&&near(r.h,expected.h));}
   }
   for(int side=0;side<2;++side){const auto key=N::Key(layout,active,side,configuration);checkRect(key,screen);assert(N::Hit(layout,{key.x+key.w*.5f,key.y+key.h*.5f}));}
   for(bool pad:{false,true})for(int chosen=0;chosen<8;++chosen)for(int state=0;state<3;++state){
    gamepad=pad;
    blocked=state==1;holding=state==2;const bool enabled=state==0;
    ImGui::recorder={};ImGui::targets.clear();ImGui::clicked=chosen<6?chosen:5400+chosen-6;++ImGui::frame;
    Theme::loaded.clear();printed.clear();requested=-1;stepped=0;OuroborosOuterFrame79::calls=0;
    OuroborosMenuTabs::Draw(layout);
    auto& draw=ImGui::recorder;assert(OuroborosOuterFrame79::calls==(active==0?0:1));
    assert(draw.images.empty()&&draw.grounds.empty()&&draw.rims==2&&draw.fills==0&&draw.quads.size()>7&&ImGui::targets.size()==8);
    assert(Theme::loaded.size()==6);for(const auto& asset:Theme::loaded)assert(asset==OuroborosApprovedReference79::Asset);
    if(chosen<6)assert(requested==((enabled&&chosen!=active)?chosen:-1));
    else assert(stepped==(enabled?(chosen==6?-1:1):0));
    assert(printed.size()==2&&printed[0]==(gamepad?"LB":"Q")&&printed[1]==(gamepad?"RB":"E"));
    for(int i=0;i<6;++i){
     const auto& target=ImGui::targets[i];
     assert(near(target.x,layout.tabs[i].x)&&near(target.y,layout.tabs[i].y)&&near(target.w,layout.tabs[i].w)&&near(target.h,layout.tabs[i].h));
     namespace R=OuroborosApprovedReference79;
     const R::Component* parts[]={&R::Tab0,&R::Tab1,&R::Tab2,&R::Tab3,&R::Tab4,&R::Tab5,&R::Tab6};
     const auto& part=*parts[OuroborosInventoryLayout79::NavSourceIndices[i]];unsigned sampled=0;float top=1e9f,bottom=-1e9f;
     for(const auto& q:draw.quads)if(q.texture==ImTextureID(i+2)){
      assert((q.colour>>24)==unsigned(enabled?255:130));++sampled;
      for(unsigned v=0;v<4;++v){const auto xy=q.points[v],uv=q.uv[v];
       assert(xy.x>=target.x-.01f&&xy.y>=target.y-.01f&&xy.x<=target.Right()+.01f&&xy.y<=target.Bottom()+.01f);
       assert(uv.x>=part.bounds.x/R::SourceWidth-.00001f&&uv.x<=part.bounds.Right()/R::SourceWidth+.00001f);
       assert(uv.y>=part.bounds.y/R::SourceHeight-.00001f&&uv.y<=part.bounds.Bottom()/R::SourceHeight+.00001f);
       top=std::min(top,xy.y);bottom=std::max(bottom,xy.y);
      }
     }
     assert(sampled>=part.quads.size()&&top<target.y+target.h*.1f&&near(bottom,target.Bottom()));

    }
    ++cases;
   }
  }
 }
 // Compare actual tessellated vertices before/after selection: every source
 // head/icon/stem point and UV remains fixed.
 for(int i=1;i<6;++i){
  auto idle=N::Fit(1920,1080,10,0,false),raised=N::Fit(1920,1080,10,i,false);
  ImDrawList a,b;N::InventoryTab(&a,idle,i,false,false);N::InventoryTab(&b,raised,i,false,false);
  assert(a.quads.size()==b.quads.size());bool fixedHead=false,extendedStem=false;
  namespace R=OuroborosApprovedReference79;
  const R::Component* parts[]={&R::Tab0,&R::Tab1,&R::Tab2,&R::Tab3,&R::Tab4,&R::Tab5,&R::Tab6};
  const float split=parts[OuroborosInventoryLayout79::NavSourceIndices[i]]->bounds.Bottom()-5;
  for(unsigned q=0;q<a.quads.size();++q)for(unsigned v=0;v<4;++v){
   const auto u=a.quads[q].uv[v],w=b.quads[q].uv[v];assert(near(u.x,w.x)&&near(u.y,w.y));
   float oldY=(a.quads[q].points[v].y-idle.tabs[i].y)/idle.scale,newY=(b.quads[q].points[v].y-raised.tabs[i].y)/raised.scale;
   if(u.y*R::SourceHeight<=split+.001f){assert(near(oldY,newY));fixedHead=true;}
   else if(near(u.y*R::SourceHeight,parts[OuroborosInventoryLayout79::NavSourceIndices[i]]->bounds.Bottom())){assert(near(newY-oldY,raised.tabs[i].h/raised.scale-idle.tabs[i].h/idle.scale));extendedStem=true;}
  }
  assert(fixedHead&&extendedStem);
 }
 // The stationary outer frame remains in the foreground during native
 // handoff to Inventory; its drawing range is still owned by modal clipping.
 {handoff=true;active=0;OuroborosOuterFrame79::calls=0;ImGui::recorder={};
  auto l=N::Fit(1920,1080,14,0);OuroborosMenuTabs::Draw(l);
  assert(OuroborosOuterFrame79::calls==1&&!OuroborosMenuTabs::g_headerRanges.empty());handoff=false;}
 // Missing/wrong-size atlases do not draw fabricated replacement artwork.
 const auto saved=Theme::sizes;Theme::sizes.clear();ImDrawList missing;
 auto l=N::Fit(1920,1080,10,0,false);N::InventoryTab(&missing,l,0,false,false);assert(missing.quads.empty());
 Theme::sizes=saved;Theme::sizes.begin()->second={2048,2048};N::InventoryTab(&missing,l,0,false,false);assert(missing.quads.empty());Theme::sizes=saved;
 std::cout<<cases<<" shared native header cases passed:6 destinations and MCM,7 viewports,original atlas silhouettes/icons and UV bounds,raised tab heads with extended stems across all selections,exact hitboxes,LB/RB and keyboard badges,all click routes and blocked/held input.\n";
}
'''
with tempfile.TemporaryDirectory(prefix='ouroboros-shared-nav-') as temporary:
 directory=Path(temporary);cpp,binary=directory/'fixture.cpp',directory/'check';cpp.write_text(fixture)
 (directory/'ui').mkdir();(directory/'ui/Theme.h').write_text('#pragma once\n')
 subprocess.run(['g++','-std=c++23','-O2','-UNDEBUG','-I'+str(directory),'-I'+str(SRC),str(cpp),'-o',str(binary)],check=True)
 checked=subprocess.run([str(binary)],check=False,capture_output=True,text=True);assert checked.returncode==0,checked.stderr;print(checked.stdout,end='')
# Hashes captured from the delivered pre-fix R79 source, so this fixture also
# runs from a fresh full source extraction without external archive paths.
EXPECTED_HANDLERS={'native/GridInventory/src/ui/OuroborosMenuTabs.cpp::void Select(': '626e9394661ba9984f995a37cc38757301711411c413265c1a64bbf185a5727c', 'native/GridInventory/src/ui/OuroborosMenuTabs.cpp::void Step(': '25e2f086fb1a2fd15fdfac329f074ea8e1a6454a88ba82e0f5628942ba6c8c7d', 'native/GridInventory/src/game/OuroborosParty.cpp::void Select(': '9161511a1f7f2f6b01a915c3dbda092aab626fd161c7771d82c262baea1ef693', 'native/GridInventory/src/game/OuroborosParty.cpp::void Step(': '5bea63bbbdbe9a4108d275a82811ec5cf0d5a52d20cd2c78a9525a36b8860188', 'native/GridInventory/src/game/OuroborosPlayerView.cpp::bool OnThumbstick(': '5216e65583f9adb119eb4a7ee4a6b7ae6e1519057c3c1dc9adf928f439c81f8c'}
preserved={}
for key,expected in EXPECTED_HANDLERS.items():
 path,signature=key.split('::',1)
 current=function((ROOT/path).read_text(),signature)
 digest=hashlib.sha256(current.encode()).hexdigest()
 assert digest==expected,(path,signature)
 preserved[key]={'unchanged':True,'sha256':digest}
report={'passed':True,'scope':'Compiled actual production shared navigation geometry,draw function,hit detection and TabBar callbacks; existing route/party/rotation handler hashes compared with delivered R79 source','output':checked.stdout.strip(),'preservedHandlers':preserved,'sources':{str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in (header,tabs)},'gameTested':False,'windowsNativeBuilt':False,'gpuRendered':False}
destination=ROOT/'docs/qa-r79-menu-fixes';destination.mkdir(parents=True,exist_ok=True)
(destination/'native-navigation.json').write_text(json.dumps(report,indent=2)+'\n')
