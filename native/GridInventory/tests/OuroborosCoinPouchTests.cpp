#ifdef NDEBUG
#undef NDEBUG
#endif
#include "ui/OuroborosCoinPouch.h"
#include "ui/ItemDef.h"
#include "ui/GridSortPacking.h"
#include <cassert>
#include <iostream>

int main(){
 using namespace FUI::OuroborosCoinPouch;
 FUI::ItemDef base;base.w=base.h=2;base.shape="11|11";base.rx=23;base.bw=8;base.bh=5;
 int previous=0;
 for(int amount=0;amount<=Capacity+1;++amount){
  const auto size=Footprint(amount);const auto def=Apply(base,amount);
  assert(size.w*size.h>=previous && size.w*size.h<=16);previous=size.w*size.h;
  assert(def.w==size.w&&def.h==size.h&&def.shape.empty());
  assert(def.rx==23&&def.bw==8&&def.bh==5);
 }
 for(auto [amount,w,h]:Bands){assert(Footprint(amount).w==w&&Footprint(amount).h==h);}
 assert(Footprint(800).w*Footprint(800).h==4);
 assert(Footprint(1500).w*Footprint(1500).h==6);
 assert(Footprint(3000).w*Footprint(3000).h==9);
 assert(Footprint(10000).w*Footprint(10000).h==16);
 assert(!SameFootprint(799,800)&&!SameFootprint(1500,1499)&&SameFootprint(800,1499));
 using namespace FUI::GridSortPacking;
 for(auto band:Bands){
  std::vector<Shape> items{{5,5,0,false,std::vector<unsigned char>(25,1)},
    {2,5,1,true,std::vector<unsigned char>(10,1)},
    {band.w,band.h,2,true,std::vector<unsigned char>(band.w*band.h,1)}};
  for(int n=0;n<60;++n)items.push_back({1,1,3,false,{1}});
  std::vector<Position> positions;assert(Arrange(items,16,9,positions));
  std::vector<bool> occupied(144,false);
  for(size_t i=0;i<items.size();++i){const auto p=positions[i];const auto s=items[i];
   const int w=p.rotation?s.height:s.width,h=p.rotation?s.width:s.height;
   assert(p.col>=0&&p.row>=0&&p.col+w<=16&&p.row+h<=9);
   for(int y=0;y<h;++y)for(int x=0;x<w;++x){const int cell=(p.row+y)*16+p.col+x;assert(!occupied[cell]);occupied[cell]=true;}
  }
 }
 std::cout<<"Pouch thresholds, resize transitions, preserved metadata and mixed-item packing passed.\n";
}
