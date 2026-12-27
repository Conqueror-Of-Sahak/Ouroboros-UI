#include "ui/OuroborosDetailSurfaceR41.h"
#include <cassert>
#include <cmath>

int main(){
 using namespace FUI::OuroborosDetailSurfaceR41;
 for(float viewport:{1280.f,1920.f,2560.f,3840.f,5120.f}){
  const float s=PixelScale(viewport);assert(s>0&&s<=1);
  for(const auto wh:{std::pair{3760.f,2090.f},std::pair{963.f,1810.f},std::pair{159.f,48.f}}){
   float area=0;unsigned count=0;
   Tiles(0,0,wh.first,wh.second,1254,1254,s,[&](float x,float y,float w,float h,float u,float v){
    assert(x>=0&&y>=0&&x+w<=wh.first+.01f&&y+h<=wh.second+.01f);
    assert(u>0&&u<=1&&v>0&&v<=1);assert(std::abs(w/(u*1254)-h/(v*1254))<.0001f);
    area+=w*h;++count;
   });
   assert(count>0&&std::abs(area-wh.first*wh.second)<2);
  }
 }
}
