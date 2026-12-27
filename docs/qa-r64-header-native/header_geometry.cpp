#include "ui/OuroborosReferenceNavigationData63.h"
#include <cassert>
#include <cmath>
#include <cstring>
int main(){
 namespace N=FUI::OuroborosReferenceNavigationData63;
 for (const auto p: {N::InventoryProfile,N::MagicProfile,N::PerkProfile,N::MapProfile,N::JournalProfile,N::StatsProfile,N::SystemProfile,N::McmProfile}){
  assert(std::strcmp(p.scene,"02_Inventory")==0);
  assert(p.frame.x==379 && p.frame.y==7 && p.frame.w==916 && p.frame.h==92);
  assert(p.title.x==N::InventoryProfile.title.x && p.title.w==N::InventoryProfile.title.w);
  assert(p.left.w==166 && p.right.w==153);
  assert(p.body.w>0 && p.body.x>=0 && p.body.Right()<1672);
 }
 const auto check=[](const auto& quads){for(const auto q:quads){for(float v:{q.tl,q.tr,q.bl,q.br,q.top,q.bottom})assert(std::isfinite(v));assert(q.top<=q.bottom);assert(q.tl<=q.tr && q.bl<=q.br);assert(q.tl>=0 && q.tr<=1672 && q.bl>=0 && q.br<=1672);assert(q.top>=0 && q.bottom<=941);}};
 check(N::SharedRail);check(N::SharedRailLive);check(N::SharedRailKeyboard);check(N::SharedRailLiveKeyboard);check(N::RimLeft);check(N::RimRight);
 check(FUI::OuroborosConceptWorldData62::MagicShell);check(FUI::OuroborosConceptWorldData62::JournalShell);
}
