#include "game/OuroborosPortraitRules.h"
#include "ui/OuroborosStatsLayout.h"
#include <cassert>
#include <string_view>
int main(){
 using namespace FUI::OuroborosPortraitRules;
 assert(!Due(2.999,24,0,false));assert(Due(3,24,0,false));
 assert(!Due(60,24,24,true));assert(Due(3,25,24,true));
 assert(!Due(3,29,25,true));assert(Due(3,30,25,true));
 assert(!Due(4,10,30,true));
 for(float aspect:{1.333f,1.777f,2.388f})for(float height:{100.f,160.f,240.f}){
  auto c=HeadCrop(0,height-24,height*.5f,height*1.8f,height,55,aspect);
  assert(Valid(c));assert(c.h>0&&c.w>0);
 }
 assert(!Valid(HeadCrop(0,150,50,0,160,60,1.77f)));
 const auto& slots=FUI::OuroborosStatsLayout::Slots;
 for(std::size_t i=0;i<slots.size();i++){
  const auto a=slots[i].box;assert(a.x>=0&&a.y>=0&&a.Right()<=318&&a.Bottom()<=252);
  for(std::size_t j=i+1;j<slots.size();j++){const auto b=slots[j].box;assert(a.Right()<=b.x||b.Right()<=a.x||a.Bottom()<=b.y||b.Bottom()<=a.y);}
 }
 assert(slots[2].box.w<slots[0].box.w);
 using namespace FUI::OuroborosStatsLayout;
 unsigned rings=0,capes=0;
 for(const auto& s:CharacterSlots43){
  rings+=std::string_view(s.icon)=="ring";capes+=std::string_view(s.id)=="cape";
  for(const auto& t:CharacterSlots43)if(&s!=&t){
   assert(s.box.Right()<=t.box.x||t.box.Right()<=s.box.x||s.box.Bottom()<=t.box.y||t.box.Bottom()<=s.box.y);
  }
  for(int w:{0,1,2,8})for(int h:{0,1,4,9}){
   const auto hit=FittedSlot(s.box,w,h);
   assert(hit.x>=s.box.x&&hit.y>=s.box.y&&hit.Right()<=s.box.Right()&&hit.Bottom()<=s.box.Bottom());
   assert(hit.x+hit.w/2==s.box.x+s.box.w/2&&hit.y+hit.h/2==s.box.y+s.box.h/2);
  }
 }
 assert(rings==1&&capes==1);
 const auto weapon=CharacterSlots43[8].box;
 assert(FittedSlot(weapon,1,2).h==FittedSlot(weapon,1,4).h);
 assert(FittedSlot(weapon,9,1).w==weapon.w);
 // Integrated sockets have one material scale; ring and armor models fit
 // within their authored opening instead of changing the frame's size.
 assert(CharacterSlots43[9].box.w==CharacterSlots43[1].box.w);

}
