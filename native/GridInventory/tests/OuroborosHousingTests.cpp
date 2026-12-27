#include "ui/OuroborosHousing.h"
#include "ui/OuroborosSelection.h"
#include <cassert>
#include <cstring>
#include <limits>
#include <iostream>
int main(){
 for(float width:{40.f,160.f,360.f,720.f,1232.f})for(float height:{32.f,80.f,200.f,480.f,664.f}){
  int count=0;
  bool valid=FUI::OuroborosHousing::Frame(7,11,width,height,28,[&](const char* name,float sx,float sy,float sw,float sh,float x,float y,float w,float h){
   ++count;assert(w>0&&h>0&&sh>0&&sw!=0);assert(x>=6.999f&&y>=10.999f&&x+w<=width+7.001f&&y+h<=height+11.001f);
   assert(std::abs(w/std::abs(sw)-h/sh)<.00001f);
   assert(std::strcmp(name,FUI::OuroborosFrameR25::Asset)==0);
   const float iw=1105,ih=1424;
   assert(sx>=0&&sx+sw<=iw+.001f&&sy>=0&&sy+sh<=ih+.001f);
  });assert(valid&&count>=8&&count<80);
 }
 // A container fitted outside its content must recover the same inner box,
 // including small panels where the cap size is limited by width or height.
 for(float scale:{.5f,1.f,1.5f,2.f})for(float w:{12.f,40.f,160.f,342.f,960.f})for(float h:{12.f,32.f,80.f,772.f}){
  auto outer=FUI::OuroborosHousing::OutsideContent(7,11,w,h,scale,true);
  auto inside=FUI::OuroborosHousing::Inside(outer.x,outer.y,outer.w,outer.h,FUI::OuroborosHousing::PauseCap1865*scale);
  assert(std::abs(inside.x-7)<.001f&&std::abs(inside.y-11)<.001f);
  assert(std::abs(inside.w-w)<.001f&&std::abs(inside.h-h)<.001f);
 }
 int calls=0;auto emit=[&](auto...){++calls;};
 assert(!FUI::OuroborosHousing::Frame(0,0,0,100,28,emit));
 assert(!FUI::OuroborosHousing::Frame(0,0,100,100,std::numeric_limits<float>::quiet_NaN(),emit));assert(calls==0);
 for(unsigned mask=1;mask<512;++mask){
  auto solid=[&](int x,int y){return x>=0&&y>=0&&x<3&&y<3&&(mask&(1u<<(y*3+x)));};
  float perimeter=0;int expected=0;
  for(int y=0;y<3;++y)for(int x=0;x<3;++x)if(solid(x,y))for(auto d:{std::pair{0,1},std::pair{0,-1},std::pair{1,0},std::pair{-1,0}})expected+=!solid(x+d.first,y+d.second);
  FUI::OuroborosSelection::Edges(3,3,1.f,solid,[&](float x0,float y0,float x1,float y1,float nx,float ny){
   assert(x1>=x0&&y1>=y0);perimeter+=x1-x0+y1-y0;
   const int steps=std::lround(x1-x0+y1-y0);
   for(int step=0;step<steps;++step){
    float x=x0+(x1>x0?step+.5f:0),y=y0+(y1>y0?step+.5f:0);
    assert(solid(std::floor(x+nx*.1f),std::floor(y+ny*.1f)));
    assert(!solid(std::floor(x-nx*.1f),std::floor(y-ny*.1f)));
   }
  });assert(std::abs(perimeter-expected)<.001f);
 }
 std::cout<<"25 proportional frame sizes and all 511 nonempty 3x3 selection masks passed.\n";
}
