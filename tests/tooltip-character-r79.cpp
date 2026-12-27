#include "ui/OuroborosTooltipLayout.h"
#include "ui/OuroborosTooltipArt.h"
#include "ui/OuroborosLayout.h"
#include <cassert>
#include <cmath>
#include <iostream>

namespace T=FUI::OuroborosTooltipLayout;
namespace I=FUI::OuroborosLayout;
namespace A=FUI::OuroborosTooltipArt;
static bool Near(float a,float b){return std::abs(a-b)<.05f;}
static bool Inside(T::Rect r,T::Rect area){
 return r.x>=area.x-.05f&&r.y>=area.y-.05f&&r.Right()<=area.Right()+.05f&&r.Bottom()<=area.Bottom()+.05f;
}
int main(){
 int placements=0;
 for(const auto size:{I::Point{1280,720},I::Point{1920,1080},I::Point{2560,1440},
                     I::Point{3840,2160},I::Point{3440,1440},I::Point{1024,768}}){
  const auto l=I::FitInventory(size.x,size.y,10);const auto b=l.Map(I::Approved(FUI::OuroborosInventoryLayout79::TooltipBounds));
  const T::Rect screen{0,0,size.x,size.y};
  const auto bay=T::CharacterHoverArea(screen,{b.x,b.y,b.w,b.h},l.prompts.y);
  assert(bay.x>l.grid.Right()); // Hover artwork cannot cover any grid column.
  assert(bay.Right()<l.stats.x);
  assert(bay.Bottom()<=l.prompts.y);
  for(const float scale:{.6f,1.f,1.5f,2.f})for(bool paired:{false,true})
   for(unsigned primaryTier=0;primaryTier<5;++primaryTier)for(unsigned secondTier=0;secondTier<5;++secondTier){
    const float width=T::ReferenceWidth(bay.w,scale,false);
    const float height=T::CharacterReadingHeight(bay,paired,scale);
    auto first=T::FitReference(width,height,scale,A::For(primaryTier).layout);
    auto second=T::FitReference(width,height,scale,A::For(secondTier).layout);
    // Test both maximum-height enchanted cards and compact plain-item cards.
    for(bool compact:{false,true}){
     auto p=first,q=second;
     if(compact){
      const auto& art=A::For(primaryTier);
      T::CompactReference(p,art.layout,0,art.dividers[1].y,art.dividers[2].y);
     }
     const auto placed=T::PlaceOverCharacter(bay,p.outer,paired?q.outer:T::Rect{},scale);
     assert(Inside(placed.primary,bay));
     assert(Near(placed.primary.x+placed.primary.w*.5f,bay.x+bay.w*.5f));
     assert(placed.primary.x>l.grid.Right());
     if(paired){
      assert(Inside(placed.comparison,bay));
      assert(placed.comparison.y-24*scale>=placed.primary.Bottom()+7.9f*scale);
      assert(placed.primary.y-24*scale>=bay.y+7.9f*scale);
      assert(Near(placed.comparison.x+placed.comparison.w*.5f,bay.x+bay.w*.5f));
     }else assert(placed.comparison.w==0);
     ++placements;
    }
   }
  // The caption's removal does not change capacity, cell shape or board fit.
  assert(I::kVisibleMainRows==16);
  static_assert(FUI::OuroborosInventoryLayout79::BaseCells==153&&FUI::OuroborosInventoryLayout79::TotalCells==238);
  assert(Near(l.grid.w/10,l.grid.h/16));
  const auto frame=l.Map(I::kBackpackFrame);
  assert(frame.x<l.grid.x&&frame.Right()>l.grid.Right());
  assert(l.grid.y>frame.y&&l.grid.Bottom()<frame.Bottom());
  assert(frame.Bottom()<l.prompts.y);
 }
 const T::Rect screen{0,0,1920,1080};
 assert(T::CharacterHoverArea(screen,{},1000).h==1000);
 const auto clipped=T::CharacterHoverArea(screen,{1800,950,400,300},1000);
 assert(Near(clipped.w,120)&&Near(clipped.h,50));
 std::cout<<placements<<" character-bay placements passed; 153 base /238 owned square cells retained with16 visible rows.\n";
}
