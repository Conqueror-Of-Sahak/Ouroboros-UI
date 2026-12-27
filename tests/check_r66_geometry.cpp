#include "../native/GridInventory/src/ui/OuroborosPerkR66.h"
#include <cassert>
#include <iostream>
using namespace FUI::OuroborosPerkR66;
int main(){
    assert(Wrap(-1)==17 && Wrap(18)==0 && Wrap(37)==1);
    assert(Tier(0,false)==Rarity::Common && Tier(30,false)==Rarity::Common);
    assert(Tier(40,false)==Rarity::Uncommon && Tier(50,false)==Rarity::Uncommon);
    assert(Tier(60,false)==Rarity::Rare && Tier(80,false)==Rarity::Rare);
    assert(Tier(90,false)==Rarity::Exquisite && Tier(100,false)==Rarity::Exquisite);
    assert(Tier(20,true)==Rarity::Exquisite);
    constexpr auto order=CarouselOrder;for(int i=0;i<18;i++){int hits=0;for(int x:order)hits+=x==i;assert(hits==1);}
    const Rect safe{45,128,1582,620},rail{280,0,1110,95},hud{420,785,800,115};
    for(int x=70;x<=1600;x+=26)for(int y=156;y<=705;y+=27)for(int w:{185,280,350}){
        auto a=Place(float(x),float(y),18,float(w),185,safe,rail,hud);
        assert(a.rect.x>=safe.x && a.rect.y>=safe.y);
        assert(a.rect.Right()<=safe.Right()+.01f && a.rect.Bottom()<=safe.Bottom()+.01f);
        assert(Overlap(a.rect,rail)==0 && Overlap(a.rect,hud)==0);
    }
    assert(Smooth(0,1,.016f)>0 && Smooth(0,1,.016f)<1);
    std::cout<<"R66 geometry, tiers, wrap, 18-skill map, dynamic placement: PASS\n";
}
