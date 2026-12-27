// Execute the production renderer with real ImGui types; record low-level draws.
#include <imgui.h>
#include "ui/OuroborosCrystalBar.h"
#include <cassert>
#include <cmath>
#include <cstdlib>
#include <cstring>
#include <iostream>
#include <limits>
#include <string>
#include <vector>
struct Image {ImTextureID id;ImVec2 a,b,u,v,clipA,clipB;ImU32 tint;};
struct Rect {ImVec2 a,b;ImU32 colour;};
struct Gradient {ImVec2 a,b;ImU32 tl,tr,br,bl;};
std::vector<Image> images;std::vector<Rect> rectangles;std::vector<Gradient> gradients;
std::vector<std::string> requested;ImVec2 clipA{},clipB{};
int clipDepth{},pushes{},pops{};bool failAsset{};
namespace ImGui {
void* MemAlloc(std::size_t n){return std::malloc(n);}void MemFree(void*p){std::free(p);}
ImVec4 ColorConvertU32ToFloat4(ImU32 c){return {(c&255)/255.f,((c>>8)&255)/255.f,((c>>16)&255)/255.f,((c>>24)&255)/255.f};}
}
ImDrawList::ImDrawList(ImDrawListSharedData*){}ImDrawList::~ImDrawList(){}
void ImDrawListSplitter::ClearFreeMemory(){}
void ImDrawList::AddRectFilled(const ImVec2&a,const ImVec2&b,ImU32 c,float,ImDrawFlags){rectangles.push_back({a,b,c});}
void ImDrawList::AddRectFilledMultiColor(const ImVec2&a,const ImVec2&b,ImU32 tl,ImU32 tr,ImU32 br,ImU32 bl){assert(clipDepth==1);gradients.push_back({a,b,tl,tr,br,bl});}
void ImDrawList::PushClipRect(const ImVec2&a,const ImVec2&b,bool){assert(clipDepth==0);clipA=a;clipB=b;++clipDepth;++pushes;}
void ImDrawList::PopClipRect(){assert(clipDepth==1);--clipDepth;++pops;}
void ImDrawList::AddImage(ImTextureRef texture,const ImVec2&a,const ImVec2&b,const ImVec2&u,const ImVec2&v,ImU32 tint){assert(clipDepth==1);images.push_back({texture.GetTexID(),a,b,u,v,clipA,clipB,tint});}
namespace FUI::Theme {
bool RasterAssetInfo(const char*name,ImTextureID&texture,int&w,int&h){
 requested.emplace_back(name);if(failAsset)return false;
 // Dimensions read from the actual supplied, unchanged HUD assets.
 w=1536;h=128;
 if(std::strcmp(name,"hud-energy-liquid-v20.png")==0){texture=70;w=h=2048;}
 else if(std::strstr(name,"health"))texture=11;
 else if(std::strstr(name,"magicka"))texture=std::strstr(name,"glow")?23:22;
 else if(std::strstr(name,"stamina"))texture=std::strstr(name,"glow")?34:33;
 else assert(false);
 return true;
}
}
bool near(float a,float b){return std::abs(a-b)<.0001f;}
bool same(ImVec2 a,ImVec2 b){return near(a.x,b.x)&&near(a.y,b.y);}
void reset(){images.clear();rectangles.clear();gradients.clear();requested.clear();assert(clipDepth==0);pushes=pops=0;}
int main(){
 using namespace FUI::OuroborosCrystalBar;ImDrawList dl(nullptr);
 constexpr ImU32 colours[]={IM_COL32(173,34,45,255),IM_COL32(39,113,181,255),IM_COL32(51,141,76,255),IM_COL32(177,212,234,255)};
 constexpr ImU32 empty[]={IM_COL32(12,1,4,255),IM_COL32(2,6,12,255),IM_COL32(2,10,5,255),IM_COL32(5,11,18,255)};
 constexpr ImU32 reflection[]={IM_COL32(228,123,114,41),IM_COL32(170,234,255,36),IM_COL32(184,255,151,36)};
 const char*names[]={"health","magicka","stamina","hud-energy-liquid-v20.png"};
 const ImTextureID ids[]={11,22,33,70};const ImVec2 a{19,37},b{259,49};unsigned cases=0;
 for(int channel=0;channel<4;++channel){
  auto material=channel==3?Material::Experience:Material::Resource;
  reset();Draw(&dl,a,b,1,colours[channel],material);
  assert(images.size()==(channel==1||channel==2?2u:1u));
  const Image full=images.front();
  assert(full.id==ids[channel]&&requested.front().find(names[channel])!=std::string::npos);
  assert(same(full.a,a)&&same(full.b,b)&&near(full.u.x,0)&&near(full.v.x,1));
  assert(near(full.u.y,channel==3?.475f:.2f)&&near(full.v.y,channel==3?.525f:.8f));
  for(float value:{.00001f,.01f,.25f,.5f,1.f,1.25f}){
   reset();Draw(&dl,a,b,value,colours[channel],material);++cases;
   assert(pushes==1&&pops==1&&clipDepth==0);
   assert(rectangles.size()==2&&rectangles[0].colour==empty[channel]&&rectangles[1].colour==colours[channel]);
   assert(images.size()==(channel==1||channel==2?2u:1u));
   const Image&part=images.front();
   assert(same(part.a,full.a)&&same(part.b,full.b)&&same(part.u,full.u)&&same(part.v,full.v));
   assert(same(part.clipA,a)&&near(part.clipB.x,a.x+240*(std::min)(value,1.f))&&near(part.clipB.y,b.y));
   assert(part.tint==(channel==3?IM_COL32(177,212,234,255):IM_COL32_WHITE));
   if(images.size()==2)assert(images[1].tint==IM_COL32(255,255,255,112));
   assert(gradients.size()==(channel==3?5u:4u));
   if(channel!=3)assert(gradients[0].br==reflection[channel]);
   else assert(gradients[1].br==IM_COL32(245,251,255,145));
   for(auto&i:images)assert(i.u.x>=0&&i.u.y>=0&&i.v.x<=1&&i.v.y<=1&&i.u.x<i.v.x&&i.u.y<i.v.y);
  }
  for(float value:{0.f,-.25f,std::numeric_limits<float>::quiet_NaN(),std::numeric_limits<float>::infinity(),-std::numeric_limits<float>::infinity()}){
   reset();Draw(&dl,a,b,value,colours[channel],material);++cases;
   assert(images.empty()&&requested.empty()&&gradients.empty());
   assert(rectangles.size()==1&&rectangles[0].colour==empty[channel]&&pushes==0&&pops==0&&clipDepth==0);
  }
 }
 // Explicit semantic XP selection must not depend on guessing the RGB value.
 reset();Draw(&dl,a,b,.5f,colours[0],Material::Experience);++cases;
 assert(images.size()==1&&images[0].id==70&&requested[0]=="hud-energy-liquid-v20.png");
 reset();Draw(&dl,a,b,.5f,colours[1]);++cases;assert(images.size()==2&&images[0].id==22);
 // Missing texture must retain a safe colour/depth fallback and balanced clips.
 failAsset=true;reset();Draw(&dl,a,b,.5f,colours[3],Material::Experience);++cases;
 assert(images.empty()&&rectangles.size()==2&&gradients.size()==5&&pushes==pops);failAsset=false;
 reset();Draw(nullptr,a,b,.5f,colours[0]);++cases;
 Draw(&dl,a,{a.x,b.y},.5f,colours[0]);++cases;Draw(&dl,a,{b.x,a.y},.5f,colours[0]);++cases;
 assert(images.empty()&&rectangles.empty()&&requested.empty()&&pushes==0);
 std::cout<<"Production crystal material: "<<cases<<" boundary cases passed with ImGui "<<IMGUI_VERSION<<".\n";
}
