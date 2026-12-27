#include "ui/OuroborosSurfaceFit.h"
#include <cassert>
#include <initializer_list>
#include <cmath>
#include <limits>
int main(){
 for(const float w:{160.f,196.f,360.f,600.f,1232.f})for(const float h:{36.f,200.f,664.f,900.f}){
  const auto uv=FUI::OuroborosSurfaceFit::Cover(1111,1416,w,h);
  assert(uv.u0>=0&&uv.v0>=0&&uv.u1<=1&&uv.v1<=1);
  const auto x=w/((uv.u1-uv.u0)*1111),y=h/((uv.v1-uv.v0)*1416);
  assert(std::abs(x-y)<.001f);assert(std::abs(uv.u0+uv.u1-1)<.0001f);assert(std::abs(uv.v0+uv.v1-1)<.0001f);
 }
 auto uv=FUI::OuroborosSurfaceFit::Cover(0,1,2,3);assert(uv.u0==0&&uv.u1==1);
 uv=FUI::OuroborosSurfaceFit::Cover(1,1,std::numeric_limits<float>::quiet_NaN(),3);assert(uv.v0==0&&uv.v1==1);
}
