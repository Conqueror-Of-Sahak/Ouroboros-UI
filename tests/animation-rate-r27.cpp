#include "ui/OuroborosAnimationTiming.h"
#include "ui/OuroborosTabWater.h"
#include <cassert>
#include <cmath>
int main(){
 using namespace FUI;
 // Entire prior six-second mist cycle is reached in five seconds.
 for(int layer=0;layer<2;++layer)for(int i=0;i<600;++i){
  const double oldTime=i/100.;
  auto a=OuroborosTabWater::RisingMist(oldTime,layer);
  auto b=OuroborosTabWater::RisingMist(OuroborosAnimationTiming::InventoryClock(oldTime/1.2),layer);
  assert(std::abs(a.rise-b.rise)<.00001f&&std::abs(a.alpha-b.alpha)<.00001f);
 }
 OuroborosTabWater::Selection s;s.Update(true,OuroborosAnimationTiming::InventoryClock(10));
 assert(s.Update(true,OuroborosAnimationTiming::InventoryClock(10+.22/1.2-.001))<1.f);
 assert(s.Update(true,OuroborosAnimationTiming::InventoryClock(10+.22/1.2+.00001))==1.f);
}
