// Preserve the legacy source-art exclusion checks, then independently verify
// the active6807 layout: tall left grid, center character, right-side stats.
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosStatsLayout.h"
#include "ui/OuroborosConceptInventoryData62.h"
#include "ui/OuroborosFocusModel.h"
#include "ui/OuroborosProfile.h"
#include <cassert>
#include <cmath>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <set>
#include <string>
namespace L=FUI::OuroborosLayout;
namespace S=FUI::OuroborosStatsLayout;
namespace A=FUI::OuroborosModernArch;
namespace D=FUI::OuroborosConceptInventoryData62;
namespace N=FUI::OuroborosFocusModel;
bool Inside(L::Rect a,L::Rect b){return a.x>=b.x-.01f&&a.y>=b.y-.01f&&a.Right()<=b.Right()+.01f&&a.Bottom()<=b.Bottom()+.01f;}
// Shared socket edges may differ by floating-point rounding after uniform fit.
bool Overlap(L::Rect a,L::Rect b){return a.x<b.Right()-.01f&&a.Right()>b.x+.01f&&a.y<b.Bottom()-.01f&&a.Bottom()>b.y+.01f;}
bool Near(float a,float b){return std::abs(a-b)<.01f;}
template<std::size_t Count>bool Sample(const std::array<D::Quad,Count>& mesh,float x,float y){
 for(const auto&q:mesh){if(y>=q.top&&y<q.bottom){const float t=(y-q.top)/(q.bottom-q.top);const float left=q.tl+(q.bl-q.tl)*t,right=q.tr+(q.br-q.tr)*t;if(x>=left&&x<right)return true;}}
 return false;
}
template<std::size_t Count>void ValidMesh(const std::array<D::Quad,Count>& mesh){
 for(const auto&q:mesh){assert(q.top<q.bottom&&q.top>=0&&q.bottom<=941);assert(q.tl<=q.tr&&q.bl<=q.br);for(float x:{q.tl,q.tr,q.bl,q.br})assert(x>=0&&x<=1672);}
}
int main(){
 using namespace FUI;
 static_assert(OuroborosProfile::Columns==10&&OuroborosProfile::VisibleRows==17&&OuroborosProfile::TotalCells==170&&OuroborosProfile::BaseCells==80);
 static_assert(L::kVisibleMainRows==17);
 ValidMesh(D::Shell);ValidMesh(D::Underlay);ValidMesh(D::Party);ValidMesh(D::Stats);ValidMesh(D::RestoredArch);
 // The joined header, menu body and equipment refills must never paint a
 // material pixel twice, including where a cell crosses the arch opening.
 for(float y=.5f;y<941;y+=4)for(float x=.5f;x<1672;x+=4){
  unsigned hits=0;
  for(const auto&q:D::Underlay)if(y>=q.top&&y<q.bottom){
   const float t=(y-q.top)/(q.bottom-q.top);
   hits+=(x>=q.tl+(q.bl-q.tl)*t&&x<q.tr+(q.br-q.tr)*t);
  }
  assert(hits<=1);
 }
 // Independent semantic sample sites must have no baked world, player, item,
 // portrait, XP or value pixels. Controller legends and the name plaque stay
 // in the reference plate; stat captions move to their smaller glyph layer.
 for(auto p:{L::Point{1326,400},{1310,720},{1260,300},{1430,700}}){assert(!Sample(D::Shell,p.x,p.y));assert(!Sample(D::Underlay,p.x,p.y));}
 for(auto p:{L::Point{880,172},{750,600},{970,800}})assert(!Sample(D::Shell,p.x,p.y));
 for(auto p:{L::Point{510,56},{620,56},{836,56},{1057,56},{1162,56}})assert(!Sample(D::Shell,p.x,p.y)); // separate tab rail owns its captions
 assert(Sample(D::Shell,870,898));
 for(auto p:{L::Point{280,150},{390,150},{500,150},{620,150},{720,150},{280,211},{500,211}})assert(!Sample(D::Party,p.x,p.y));
 // Sculpted portrait rims survive, while LT/RT and actor names are live text.
 for(auto p:{L::Point{205,162},{800,162}})assert(!Sample(D::Party,p.x,p.y));
 for(auto p:{L::Point{231,162},{445,162},{727,99}})assert(Sample(D::Party,p.x,p.y));
 for(auto p:{L::Point{970,345},{890,348},{1055,348},{970,389},{970,405},{888,483},{970,485},{1054,560},{910,704},{1034,704},{1064,734},{1050,824}})assert(!Sample(D::Stats,p.x,p.y));
 assert(!Sample(D::Stats,970,298)); // Actor name is live, never baked Dovahkiin.
 assert(Sample(D::Stats,970,313)); // Original nameplate rail remains intact.
 for(auto p:{L::Point{1326,400},{1326,835},{1155,330},{1488,430},{1330,858}})
  assert(!Sample(D::RestoredArch,p.x,p.y)); // No character, item, or lower emblem pixels.
 // Reducing text must not let an expanded glyph mask erase adjacent metal:
 // health/shock rails, stamina column foot, XP trough and ledger dividers.
 for(auto p:{L::Point{884,492},{1021,490},{911,716},{970,400},{971,771},{970,798}})
  assert(Sample(D::Stats,p.x,p.y));
 for(auto p:{L::Point{888,462},{1054,540}})assert(!Sample(D::Stats,p.x,p.y));
 // Reduced icons/captions must use valid source UVs and keep their aspect
 // ratio. This catches both clipped source tips and distorted glyph layers.
 for(const auto& piece:D::ScaledStatArtwork){
  const auto& s=piece.source;const auto& d=piece.target;
  assert(s.top<s.bottom&&d.top<d.bottom&&s.top>=245&&s.bottom<=857&&d.top>=245&&d.bottom<=857);
  for(float x:{s.tl,s.tr,s.bl,s.br,d.tl,d.tr,d.bl,d.br})assert(x>=839&&x<=1103);
  const float sy=(d.bottom-d.top)/(s.bottom-s.top);
  for(auto w:{L::Point{s.tr-s.tl,d.tr-d.tl},L::Point{s.br-s.bl,d.br-d.bl}})
   if(w.x>.001f)assert(std::abs(w.y/w.x-sy)<.002f);
  assert(sy>.75f&&sy<.9f);
  assert(piece.alpha==64||piece.alpha==128||piece.alpha==255);
 }
 assert(!Sample(D::Shell,70,120)); // retired outer corner is now drawn by the shared vector frame
 assert(Sample(D::Underlay,620,56));assert(Sample(D::Stats,973,573));
 unsigned views=0;
 for(const auto size:{L::Point{1280,720},{1672,941},{1920,1080},{2560,1440},{3440,1440},{3840,2160},{1280,1024}}){
  const auto l=L::FitInventory(size.x,size.y,10);const L::Rect screen{0,0,size.x,size.y};
  const auto canvas=l.Map(L::Concept({0,0,1672,941}));
  const auto visible=l.Map(L::Concept({28,4,1616,930}));assert(Inside(visible,screen));assert(Near(visible.x+visible.w*.5f,size.x*.5f));assert(Near(visible.y+visible.h*.5f,size.y*.5f));
  assert(std::abs(canvas.w/canvas.h-1672.f/941.f)<.00001f);
  for(auto r:{l.shell,l.inventoryPanel,l.grid,l.stats,l.character,l.navBackdrop,l.prompts})assert(Inside(r,screen));
  assert(Inside(l.grid,l.inventoryPanel)&&Inside(l.stats,l.shell));assert(Inside(l.characterArch,l.shell));
  assert(l.grid.Right()<l.character.x&&l.character.Right()<l.stats.x);assert((l.prompts.x>=l.grid.Right()||l.prompts.Right()<=l.grid.x||l.prompts.y>=l.grid.Bottom()||l.prompts.Bottom()<=l.grid.y));
  assert(Near(l.grid.w/10,l.grid.h/17));assert(Near(l.grid.w/10,L::kMainCell*l.scale));
  // Independently measured user-requested approved9-column153-cell layout, uniformly fitted.
  const float fit=(std::min)(size.x*.988f/1616.f,size.y*.988f/930.f);
  const float ox=(size.x-1616.f*fit)*.5f-28.f*fit,oy=(size.y-930.f*fit)*.5f-4.f*fit;
  const auto approved=[&](L::Rect actual,L::Rect expected){
   assert(Near(actual.x,ox+expected.x*fit)&&Near(actual.y,oy+expected.y*fit));
   assert(Near(actual.w,expected.w*fit)&&Near(actual.h,expected.h*fit));
  };
  approved(l.grid,{144,137,410,697});
  approved(l.character,{650,179,380,682});
  approved(l.stats,{1144,285,408,502});
  approved(l.Map(L::kPartyRoster),{658,96,351,78});
  const auto tray=l.Map(L::kQuestGrid),trayFrame=l.Map(L::kStorageFrame),access=l.Map(L::kStorageAccess);
  assert(Inside(tray,trayFrame)&&Inside(trayFrame,l.shell));assert(Near(tray.w/6,tray.h/3));
  assert(access.Right()<l.grid.x); // storage access stays outside the grid; popup overlaps it.
  for(auto cell:{S::PoolCell(0),S::PoolCell(1),S::PoolCell(2),S::EquipmentCell(0),S::EquipmentCell(1),S::EquipmentCell(2),S::ResistanceCell(0),S::ResistanceCell(1),S::ResistanceCell(2),S::ResistanceCell(3)}){
   assert(Inside(l.Map(cell.bounds),l.stats));for(auto r:{cell.icon,cell.label,cell.value})assert(Inside(r,cell.bounds));
   assert(!Overlap(cell.icon,cell.label)&&!Overlap(cell.label,cell.value));
  }
  const A::Placement arch(l.character);assert(Near(arch.scale,l.scale*L::kConceptToReference));
  for(std::size_t i=0;i<A::SocketSources.size();++i){const auto r=arch.Map(A::SocketSources[i]);
   assert(Inside(r,l.shell));assert(!Overlap(r,l.characterArch));
   assert(std::abs(r.w/A::SocketSources[i].w-r.h/A::SocketSources[i].h)<.00001f);
   for(std::size_t j=0;j<i;++j)assert(!Overlap(r,arch.Map(A::SocketSources[j])));
  }
  for(const auto& slot:S::CharacterSlots43){const auto r=L::Rect{l.character.x+slot.box.x*l.scale,l.character.y+slot.box.y*l.scale,slot.box.w*l.scale,slot.box.h*l.scale};assert(Inside(r,l.shell)&&!Overlap(r,l.characterArch));}
  for(unsigned i=0;i<5;++i)assert(Inside(S::PartyPortraitCell(l,i),l.Map(L::kPartyRoster)));
  for(auto r:l.navNeighbours){assert(Inside(r,l.navBackdrop));assert(L::NavigationHit(l,{r.x+r.w*.5f,r.y+r.h*.5f}));}
  for(auto r:l.tabs)assert(r.w>0&&r.h>0&&Inside(r,l.navBackdrop)); // six live icon tabs
  assert(!L::NavigationHit(l,{l.navTitle.x+l.navTitle.w*.5f,l.navTitle.y+l.navTitle.h*.5f}));++views;
 }
 // Every normal capacity cell is visible without scrolling.
 N::Grid focus;focus.Fit(10,17,17,170);std::set<int> visited;
 for(int row=0;row<17;++row){focus.Move(-10,0);for(int col=0;col<10;++col){visited.insert(focus.row*10+focus.column);assert(focus.firstRow==0);focus.Move(1,0);}focus.Move(0,1);}
 assert(visited.size()==170&&focus.firstRow==0&&focus.row==16);focus.Scroll(-99);assert(focus.firstRow==0);focus.Scroll(99);assert(focus.firstRow==0);
 {
  const auto uiRoot=std::filesystem::path(__FILE__).parent_path().parent_path()/"src/ui/UIRoot.cpp";
  std::ifstream in(uiRoot);assert(in.is_open());
  std::string src((std::istreambuf_iterator<char>(in)),std::istreambuf_iterator<char>());
  assert(src.find("StatsHousing(")==std::string::npos);
 }
 std::cout<<views<<" viewport shapes: tall10-column170-cell square cells,170 visible slots, unchanged source masks, centered character and right-side stats passed\n";
}
