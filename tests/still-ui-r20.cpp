#include "ui/OuroborosHousing.h"
#include "ui/OuroborosTabWater.h"
#include <cassert>
#include <array>
#include <vector>
#include <string_view>
int main(){
 using namespace FUI;
 for(float scale:{.6667f,1.f,1.3333f,1.8431f,2.f}){
  for(const auto& asset:OuroborosTabWater::Assets){
   const auto box=OuroborosTabWater::Place(asset,320*scale,180*scale,128*scale,78*scale,14*scale);
   for(float focus:{0.f,.25f,.5f,1.f}){
    const auto pose=OuroborosTabWater::Pop(box,focus);
    const float factor=1+.12f*focus;
    assert(std::abs(pose.w/box.w-factor)<.0001f&&std::abs(pose.h/box.h-factor)<.0001f);
    assert(pose.contactX==box.contactX&&pose.contactY==box.contactY);
    assert(std::abs(pose.x+(box.contactX-box.x)*factor-box.contactX)<.001f);
    assert(std::abs(pose.y+(box.contactY-box.y)*factor-box.contactY)<.001f);
   }
  }
  for(auto size:{std::array<float,2>{240,120},{320,600},{800,400},{1200,640}}){
   const float x=30*scale,y=40*scale,w=size[0]*scale,h=size[1]*scale;
   int corners=0;
   OuroborosHousing::Frame(x,y,w,h,OuroborosHousing::PauseCap1280*scale,[&](const char* name,float sx,float sy,float sw,float sh,float dx,float dy,float dw,float dh){
    assert(dx>=x-.002&&dy>=y-.002&&dx+dw<=x+w+.002&&dy+dh<=y+h+.002);
    assert(std::abs(dw/std::abs(sw)-dh/std::abs(sh))<.0001);
    assert(std::string_view(name)==OuroborosFrameR25::Asset);
    if(std::abs(sw)==48&&std::abs(sh)==48)++corners;
   });
   assert(corners==4);

  }
 }
}
