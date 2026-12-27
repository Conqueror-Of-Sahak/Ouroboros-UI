#include "game/OuroborosPlayerViewMath.h"
#include <cassert>
#include <iostream>
int main(){
 using namespace FUI::OuroborosPlayerViewMath;
 for(float height:{80.f,140.f,320.f})for(float fov:{35.f,75.f,110.f})for(float aspect:{1.33333f,1.77778f,2.38889f}) {
  const float distance=Distance(height,fov,aspect);
  const float visibleHeight=2*distance*std::tan(fov*Pi/360)/aspect;
  assert(std::abs(height/visibleHeight-.78f)<.00001f);
  assert(std::isfinite(distance)&&distance>0);
 }
 std::cout<<"27 full-body FOV/aspect/height combinations passed.\n";
}
