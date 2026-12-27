// Execute the shipped renderer with real ImGui draw lists and a texture registry.
// No Skyrim/Windows engine is simulated; these checks cover emitted artwork.
#include "ui/Theme.h"
#include "ui/OuroborosFrameR25.h"
#include "ui/OuroborosInventoryFrameR31.h"
#include "ui/OuroborosEquipmentArtR31.h"
#include "ui/OuroborosTextureMetrics.h"
#include "imgui_internal.h"
#include <cassert>
#include <cmath>
#include <cstring>
#include <vector>
#include <cstdio>
namespace FUI::OuroborosFogMorph {
std::vector<std::pair<unsigned,unsigned>> stable;
void KeepArtwork(ImDrawList* dl,unsigned first){stable.emplace_back(first,dl->IdxBuffer.Size);}
}
namespace FUI::Theme {
float Scale(){return 1.f;}
ImU32 MaterialAccent(ImU32,ImU32 silver){assert(false && "housing must use original loaded art, never the fallback");return silver;}
bool RasterAssetInfo(const char* name,ImTextureID& texture,int& w,int& h){
 if(std::strstr(name,"ouroboros_empty_")==name){texture=22;w=h=2048;OuroborosTextureMetrics::Resolve(name,w,h);return true;}
 if(std::strcmp(name,"ouroboros_nordic_relief_r31.png")==0){texture=21;w=1536;h=1024;return true;}
 if(std::strcmp(name,"ouroboros_control_ends_r27.png")==0){texture=20;w=2048;h=688;return true;}
 if(std::strcmp(name,"ouroboros_hooked_frame_r25.png")==0){texture=11;w=1105;h=1424;return true;}
 if(std::strcmp(name,"ouroboros_housing_surface_v035.png")==0){texture=12;w=1111;h=1416;return true;}
 if(std::strcmp(name,"ouroboros_housing_infill_r23.png")==0){texture=15;w=292;h=180;return true;}
 if(std::strcmp(name,"ouroboros_housing_cap_top_v035.png")==0){texture=16;w=126;h=152;return true;}
 if(std::strcmp(name,"ouroboros_housing_cap_bottom_v035.png")==0){texture=17;w=126;h=120;return true;}
 if(std::strcmp(name,"ouroboros_housing_side_v035.png")==0){texture=18;w=126;h=351;return true;}
 if(std::strcmp(name,"ouroboros_housing_rail_v035.png")==0){texture=19;w=814;h=52;return true;}
 if(std::strstr(name,"ouroboros_label_")==name){texture=std::strstr(name,"_glow")?13:14;w=800;h=200;return true;}
 return false;
}
}
struct Mesh {std::vector<ImVec2> frame,letters;};
Mesh collect(ImDrawList& dl,ImVec2 lo,ImVec2 hi){
 Mesh m;int frameQuads=0;
 for(const auto& c:dl.CmdBuffer){
  auto id=c.GetTexID();if(id!=11&&id!=14&&id!=20&&id!=21)continue;
  assert(c.ElemCount%6==0);
  for(unsigned i=0;i<c.ElemCount;i+=6){
   const auto& a=dl.VtxBuffer[c.VtxOffset+dl.IdxBuffer[c.IdxOffset+i]];
   const auto& b=dl.VtxBuffer[c.VtxOffset+dl.IdxBuffer[c.IdxOffset+i+2]];
   for(const auto* v:{&a,&b})assert(v->pos.x>=lo.x-.001&&v->pos.x<=hi.x+.001&&v->pos.y>=lo.y-.001&&v->pos.y<=hi.y+.001);
   auto& out=id!=14?m.frame:m.letters;out.push_back(a.pos);out.push_back(b.pos);
   if(id!=14){
    ++frameQuads;
    const float sx=(b.pos.x-a.pos.x)/((b.uv.x-a.uv.x)*(id==21?1536:id==20?2048:1105)),sy=(b.pos.y-a.pos.y)/((b.uv.y-a.uv.y)*(id==21?1024:id==20?688:1424));
    assert(std::abs(sx-sy)<.0001f); // identical scale on both axes
   }
  }
 }
 assert(frameQuads>=4);return m;
}
void same(const std::vector<ImVec2>& a,const std::vector<ImVec2>& b){assert(a.size()==b.size());for(unsigned i=0;i<a.size();++i)assert(a[i].x==b[i].x&&a[i].y==b[i].y);}
int main(){
 ImGui::CreateContext();ImGui::GetIO().DeltaTime=1.f/60.f;
 ImGui::GetDrawListSharedData()->SetCircleTessellationMaxError(.3f);
 {
 ImDrawList dl(ImGui::GetDrawListSharedData());
 auto reset=[&](){FUI::OuroborosFogMorph::stable.clear();dl._ResetForNewFrame();dl.PushClipRect({0,0},{4000,4000});dl.PushTextureID(9);};
 for(const auto& art:FUI::OuroborosEquipmentArtR31::Profiles)for(float size:{34.f,56.f,94.f}){
  reset();FUI::Theme::RasterEmptyEquipment(&dl,{40,60},{40+size,60+size},art.id);
  assert(dl.VtxBuffer.Size==4);const auto& a=dl.VtxBuffer[0];const auto& b=dl.VtxBuffer[2];
  for(const auto& v:dl.VtxBuffer){assert(v.uv.x>=0&&v.uv.x<=1&&v.uv.y>=0&&v.uv.y<=1);assert(v.pos.x>=40&&v.pos.x<=40+size&&v.pos.y>=60&&v.pos.y<=60+size);assert(((v.col>>IM_COL32_A_SHIFT)&255)==209);}
  assert(std::abs((b.pos.x-a.pos.x)/(b.pos.y-a.pos.y)-art.w/art.h)<.0001f);
  assert(std::abs((std::max)(b.pos.x-a.pos.x,b.pos.y-a.pos.y)-size*.86f)<.0001f);
 }
 for(const ImVec2 size:std::initializer_list<ImVec2>{{80,20},{143.1f,35.8f},{172,40},{320,80},{640,32},{18,18}}){
  const ImVec2 lo(40,60),hi(lo.x+size.x,lo.y+size.y);
  reset();FUI::Theme::RasterSelectionFrame(&dl,lo,hi);collect(dl,lo,hi);assert(FUI::OuroborosFogMorph::stable.empty());
  reset();assert(FUI::Theme::RasterPromptPlate(&dl,lo,hi,1));collect(dl,lo,hi);
  // A control owns all its paint; its frame and fill dissolve with its label.
  const float h=size.y,fit=(std::min)(size.x,h*3.6f),x=(size.x-fit)*.5f;
  const auto pad=FUI::OuroborosInventoryFrameR31::Inside(fit,h,FUI::OuroborosInventoryFrameR31::ControlSide(fit,h));
  const float lip=x+pad.left;
  assert(std::abs(dl.VtxBuffer[0].pos.x-(lo.x+lip))<.0001f);
  assert(std::abs(dl.VtxBuffer[0].pos.y-(lo.y+pad.top))<.0001f);
  assert(FUI::OuroborosFogMorph::stable.empty());
  reset();assert(FUI::Theme::RasterEngravedTab(&dl,lo,hi,"inventory",0,false,false,false));const auto idle=collect(dl,{lo.x-size.x*.05f,lo.y-size.y*.05f},{hi.x+size.x*.05f,hi.y+size.y*.05f});
  for(const int state:{0,1,2}){reset();assert(FUI::Theme::RasterEngravedTab(&dl,lo,hi,"inventory",0,state==0,state==1,state==2));const auto selected=collect(dl,{lo.x-size.x*.05f,lo.y-size.y*.05f},{hi.x+size.x*.05f,hi.y+size.y*.05f});assert(!selected.frame.empty()&&!selected.letters.empty());assert(FUI::OuroborosFogMorph::stable.empty());}
 }
 for(const ImVec2 size:std::initializer_list<ImVec2>{{80,20},{240,120},{320,600},{480,300},{800,400},{1200,640}}){
  const ImVec2 lo(40,60),hi(lo.x+size.x,lo.y+size.y);reset();
  assert(FUI::Theme::RasterFrame(&dl,lo,hi,false,false));
  const auto mesh=collect(dl,lo,hi);
  assert(mesh.frame.size()>=16&&mesh.frame.size()<1600);
  assert(FUI::OuroborosFogMorph::stable.size()==1&&FUI::OuroborosFogMorph::stable[0].first==0&&FUI::OuroborosFogMorph::stable[0].second==static_cast<unsigned>(dl.IdxBuffer.Size));

 }

 }
 ImGui::DestroyContext();std::puts("PASS: actual native renderer uses carved artwork; all crops proportional; empty icons use valid UVs despite design-space texture metrics; transient controls join fog while permanent panels remain protected at six sizes");
}
