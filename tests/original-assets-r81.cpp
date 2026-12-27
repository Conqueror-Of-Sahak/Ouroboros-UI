// Production draw-command check, without a renderer, browser or game engine.
#include "ui/OuroborosConceptInventory62.h"
#include <cassert>
#include <cmath>
#include <iostream>
#include <string>
static bool missing=false;static int token;static std::string requested;
namespace FUI::Theme {bool RasterAssetInfo(const char*path,ImTextureID&t,int&w,int&h){requested=path;t=&token;w=1672;h=941;return !missing;}}
int main(){
 namespace O=FUI::OuroborosOriginalAssets81;
 for(const auto*a:{&O::MenuFrame,&O::Banner,&O::TabInventory,&O::TabMagic,&O::Pedestal,&O::StatFrame,&O::PortraitFrame,&O::Lock}){
  for(float scale:{.6f,1.f,1.5f,2.f}){
   ImDrawList d;FUI::OuroborosLayout::Rect box{40,50,150*scale,95*scale};assert(O::Paint(&d,*a,box));assert(d.images.size()==1);
   const auto&i=d.images.front();assert(i.uv0.x==0&&i.uv0.y==0&&i.uv1.x==1&&i.uv1.y==1);
   assert(std::abs((i.hi.x-i.lo.x)/a->width-(i.hi.y-i.lo.y)/a->height)<.0001f);
   assert(requested==a->path);
  }
 }
 ImDrawList d;missing=true;assert(!O::Paint(&d,O::MenuFrame,{0,0,1560,860}));assert(d.images.empty());assert(requested=="r81/menu-frame.png");
 std::cout<<"32 full-image aspect checks; missing original never requests a retired fallback.\n";
}
