#include "ui/OuroborosLayout.h"
#include "ui/OuroborosMagicCategories.h"
#include "ui/OuroborosMagicLayout.h"
#include "ui/OuroborosInventoryReveal.h"
#include "ui/OuroborosTextureMetrics.h"
#include "ui/OuroborosTabWater.h"
#include <cassert>
#include <limits>
#include <set>
#include <string_view>
int main(){
 using namespace FUI;
 for(auto size:{OuroborosLayout::Point{1280,720},{1920,1080},{2560,1440},{3440,1440},{3840,2160}}){
  auto l=OuroborosLayout::Fit(size.x,size.y,12);const auto before=l;
  OuroborosLayout::MoveTabsToTop(l);
  assert(l.grid.x==before.grid.x&&l.grid.y==before.grid.y&&l.grid.w==before.grid.w&&l.grid.h==before.grid.h);
  assert(l.left.x==before.left.x&&l.left.y==before.left.y&&l.left.w==before.left.w&&l.left.h==before.left.h);
  for(const auto& r:l.tabs){assert(r.y==2*l.scale&&r.h==122*l.scale);assert(r.x>0&&r.Right()<size.x);}
  const float top=OuroborosMagicLayout::Fixed(before,{271.5f,128,160,104}).y;
  assert(l.tabs[0].Bottom()<=top+.001f);
  assert(top+104*l.scale<OuroborosMagicLayout::Panel(before,OuroborosMagicLayout::Names).y);
  const auto panel=OuroborosMagicLayout::Panel(before,OuroborosMagicLayout::Names);
  assert(std::abs(panel.Bottom()-before.Map(OuroborosMagicLayout::Names).Bottom())<.001f);
  assert(top-l.tabs[0].Bottom()<=4.01f*l.scale);
 }
 using namespace OuroborosMagicCategories;
 std::set<std::string_view> keys;int n=0;
 for(int i=0;i<9;++i){keys.insert(Items[n].key);n=Step(n,1);}assert(n==0&&keys.size()==9);
 assert(Items[0].school==3&&Items[1].school==1&&Items[2].school==2);
 for(int i=0;i<5;++i)assert(Items[i].kind==0);
 assert(Items[5].kind==2&&Items[6].kind==1&&Items[7].kind==3);
 assert(ForKind(3)==7&&Step(0,-1)==8);
 using OuroborosInventoryReveal::At;
 for(float duration:{.52f,.72f}){
  float previous=-1;
  for(int frame=0;frame<180;++frame){const auto s=At(frame/120.f,duration);assert(s.content>=previous&&s.content<=1);assert(s.fog>=0&&s.fog<=.72f);previous=s.content;}
  assert(At(0,duration).content==0&&At(0,duration).fog==.72f);
  assert(!At(duration,duration).active&&At(duration,duration).content==1&&At(duration,duration).fog==0);
 }
 assert(!At(0,0).active&&!At(-1,.72f).active&&!At(std::numeric_limits<float>::infinity(),.72f).active);
 assert(OuroborosTextureMetrics::UploadLimit("ouroboros_tab_inventory_v061.png",1920)==192);
 assert(OuroborosTextureMetrics::UploadLimit("ouroboros_magic_destruction_v061.png",3840)==384);
 assert(OuroborosTextureMetrics::UploadLimit("ouroboros_magic_effects_v061.png",100000)==512);
 // Selection must leave icon bounds and anchors unchanged at every intensity.
 for(const auto& a:OuroborosTabWater::Assets){
  const bool main=std::string_view(a.name).starts_with("ouroboros_tab_");
  const float cx=main?86.f:80.f,cy=main?70.f:64.f;
  const auto base=OuroborosTabWater::Place(a,cx,cy,main?128:104,main?78:68,main?14:12);
  for(float amount:{0.f,.25f,.5f,1.f}){
   const auto p=OuroborosTabWater::Pop(base,amount);
   assert(std::abs(p.x+p.w*a.ax-cx)<.001f&&std::abs(p.y+p.h*a.ay-cy)<.001f);
   assert(p.y+p.h*a.y0>=0&&p.w==p.h);
   assert(p.x==base.x&&p.y==base.y&&p.w==base.w&&p.h==base.h);
  }
 }
 OuroborosTabWater::Selection selected;
 assert(selected.Update(true,10)==0);
 const float middle=selected.Update(true,10.11);assert(middle>.49f&&middle<.51f);
 assert(selected.Update(true,10.23)==1);
 assert(selected.Update(false,11)==1&&selected.Update(false,11.23)==0);
 // Half-cycle offset prevents both painted ripple layers vanishing together.
 for(int i=0;i<720;++i){const double t=i/120.0;
  const float a=OuroborosTabWater::RippleAlpha(OuroborosTabWater::Phase(t,0));
  const float b=OuroborosTabWater::RippleAlpha(OuroborosTabWater::Phase(t,1));
  assert(a+b>.799f&&a+b<.801f);
 }
 // The selected plumes travel up, thin out, and reset only while invisible.
 for(int layer=0;layer<2;++layer){
  const double start=layer?3.0:0.0;
  const auto birth=OuroborosTabWater::RisingMist(start,layer);
  const auto low=OuroborosTabWater::RisingMist(start+1.2,layer);
  const auto high=OuroborosTabWater::RisingMist(start+4.8,layer);
  const auto end=OuroborosTabWater::RisingMist(start+5.999,layer);
  const auto reset=OuroborosTabWater::RisingMist(start+6,layer);
  assert(birth.rise==0&&birth.alpha==0&&reset.rise==0&&reset.alpha==0);
  assert(low.rise>0&&high.rise>low.rise&&low.alpha>.6&&high.alpha<.08);
  assert(end.rise>high.rise&&end.alpha<.00001);
 }
}
