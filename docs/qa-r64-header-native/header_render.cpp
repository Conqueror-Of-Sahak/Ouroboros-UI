#include "ui/OuroborosConceptNavigation62.h"
#include <cassert>
#include <cmath>
int main(){
 namespace N=FUI::OuroborosConceptNavigation62;
 for(auto viewport:{ImVec2{1280,720},ImVec2{1672,941},ImVec2{2560,1440},ImVec2{3440,1440}}){
  const auto base=N::Fit(viewport.x,viewport.y,12,0);
  for(int route=0;route<8;++route)for(bool pad:{false,true}){
   const int tab=route==7?6:route;const bool mcm=route==7;
   const auto layout=N::Fit(viewport.x,viewport.y,12,tab,mcm);
   assert(std::abs(layout.navBackdrop.x-base.navBackdrop.x)<.001f&&std::abs(layout.navBackdrop.y-base.navBackdrop.y)<.001f);
   assert(std::abs(layout.navBackdrop.w-base.navBackdrop.w)<.001f&&std::abs(layout.navBackdrop.h-base.navBackdrop.h)<.001f);
   ImDrawList dl;N::Paint(&dl,layout,tab,mcm,pad);assert(dl.VtxBuffer.Size>100);
   for(const auto&v:dl.VtxBuffer.data){assert(std::isfinite(v.pos.x)&&std::isfinite(v.pos.y)&&std::isfinite(v.uv.x)&&std::isfinite(v.uv.y));assert(v.uv.x>=-.001f&&v.uv.x<=1.001f&&v.uv.y>=-.001f&&v.uv.y<=1.001f);}
  }
 }
}
