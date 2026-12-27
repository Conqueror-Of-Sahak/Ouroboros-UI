#include "ui/OuroborosTooltipContent79.h"
#include <cassert>
#include <iostream>
namespace L=FUI::OuroborosTooltipLayout;
namespace C=FUI::OuroborosTooltipContent79;
static L::Row row(std::string text,L::RowRole role){return {{{std::move(text),0xffffffff,0}},0,false,role};}
int main(){
 for(float width:{220.f,330.f,378.f,560.f})for(float scale:{.75f,1.f,1.5f})for(bool longName:{false,true}){
  const std::string title=longName?"An extraordinarily long enchanted sword name that must wrap safely":"Blade of Winter";
  std::vector<L::Row> rows={row(title,L::RowRole::Title),row("Exquisite Steel Sword",L::RowRole::Rarity),row("Damage 74",L::RowRole::Body),row("Weight 10",L::RowRole::Weight),row("Absorbs health and restores stamina.",L::RowRole::Effect)};
  C::Options options;options.maxWidth=width;options.maxHeight=410;options.scale=scale;options.titleSize=17*scale;options.bodySize=14*scale;options.padding=24*scale;options.minimumWidth=330*scale;options.modelHeight=102*scale;options.modelAtTopRight=true;options.referenceStyle=true;
  auto result=C::Fit(rows,options,[](std::string_view text,float size){return text.size()*size*.55f;});
  const auto& card=result.card;assert(card.model.w>0&&card.model.Right()<=card.body.Right()+.01f);assert(card.model.y==card.body.y);
  for(const auto& run:result.text.runs){const float x=card.body.x+run.x,y=card.body.y+run.y;assert(run.w<=card.body.w+.01f);assert(x>=card.body.x-.01f);assert(x+run.w<=card.body.Right()+.01f);if(y<card.model.Bottom()&&y+run.fontSize>card.model.y)assert(x+run.w<=card.model.x-3.f);}
  assert(card.body.Bottom()+26*scale<=card.outer.Bottom()+.01f);
  assert(card.maxScroll>=0);assert(!result.text.runs.empty());
 }
 std::cout<<"24 tooltip layouts preserve the upper-right model aperture, text bounds and bottom ink clearance.\n";
}
