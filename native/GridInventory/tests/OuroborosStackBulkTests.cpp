#include "ui/OuroborosProfile.h"
#include "ui/ItemDef.h"
#include "ui/GridSortPacking.h"
#include <cassert>
#include <iostream>
#include <vector>
int main(){
 using namespace FUI;using namespace OuroborosStackBulk;
 for(const auto category:{"misc_ingot","misc_ore","food_venison"}){
  const auto base=OuroborosProfile::Proportional(ItemDef{},category,1);
  assert(base.bulkStack);
  for(int count:{1,9,10,11,12,99}){
   const auto sized=Apply(base,count);assert(sized.w==2&&sized.h==(count>10?2:1));
   assert(sized.shape.empty());
  }
  const auto big=Apply(base,11);assert(Apply(big,10).h==1); // split or consumption shrinks
  assert(!Changes(base,10)&&Changes(base,11)&&Changes(big,10));
 }
 const auto pelt=OuroborosProfile::Proportional(ItemDef{},"misc_hide",0);
 assert(pelt.w*pelt.h>=4);
 const auto horn=OuroborosProfile::Proportional(ItemDef{},"misc_horn",1);
 assert(horn.w==1&&horn.h==2);
 assert(Refine("food_raw","Clutter/Food/VenisonRaw.nif","","translated") == "food_venison");
 assert(Refine("food","replacement.nif","FoodVenisonCooked","translated") == "food_venison");
 assert(Refine("misc_clutter","clutter/DrinkingHorn.nif","","") == "misc_horn");
 assert(Refine("ingredient","replacement.nif","TestHorn","translated") == "misc_horn");
 assert(Refine("armor_head","HornedHelmet.nif","SteelHornedHelmet","") == "armor_head");
 assert(Refine("food_raw","Salmon.nif","FoodSalmon","") == "food_raw");
 auto bag=ItemDef{};bag.bag=1;bag.bulkStack=true;bag.w=3;bag.h=4;assert(Apply(bag,11).h==4);
 // A neighbour fills the other row: ten fit, eleven must be refused or relocated.
 using namespace GridSortPacking;
 for(int count:{10,11}){
  auto def=Apply(OuroborosProfile::Proportional(ItemDef{},"misc_ingot"),count);
  std::vector<Shape> items{{2,1,0,false,{1,1}},{def.w,def.h,0,false,std::vector<unsigned char>(def.w*def.h,1)}};
  std::vector<Position> positions;
  assert(Arrange(items,2,2,positions)==(count==10));
  assert(Arrange(items,4,2,positions));
  std::vector<bool> used(8,false);
  for(unsigned i=0;i<positions.size();++i){const auto& p=positions[i];const auto& it=items[i];for(int y=0;y<it.height;++y)for(int x=0;x<it.width;++x){const auto cell=(p.row+y)*4+p.col+x;assert(!used[cell]);used[cell]=true;}}
 }
 std::cout<<"Stack thresholds, splits, horns, pelts, localisation-safe classification and collision packing passed.\n";
}
