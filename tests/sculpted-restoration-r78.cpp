#include "ui/OuroborosConceptInventory62.h"
#include "ui/OuroborosConceptNavigation62.h"
#include <cassert>
#include <iostream>
#include <string>
namespace {int atlas,frame,material,silver;std::vector<std::string>requested;}
namespace FUI::Theme {bool RasterAssetInfo(const char*n,ImTextureID&t,int&w,int&h){
 requested.emplace_back(n);w=1672;h=941;std::string s(n);
 t=s.starts_with("r79/")?&silver:s.starts_with("r77/")?&frame:s.ends_with("black-leather-r62.png")?&material:&atlas;return true;
}}
int main(){
 using namespace FUI;namespace I=OuroborosConceptInventory62;namespace D=OuroborosConceptInventoryData62;namespace S=OuroborosRecoveredSilver79;namespace W=OuroborosConceptWorld62;namespace N=OuroborosConceptNavigation62;
 const auto l=OuroborosLayout::FitInventory(1920,1080,17);
 ImDrawList stats;I::Stats(&stats,l);assert(stats.textures==0);assert(stats.images.size()==S::Stats.size()+D::ScaledStatArtwork.size());
 for(std::size_t i=0;i<stats.images.size();++i)assert(stats.images[i].texture==(i<S::Stats.size()?&silver:&atlas)); // R79 silver owns the frame; original stat glyphs remain.
 ImDrawList party;I::Party(&party,l);assert(party.images.size()==S::Party.size());for(const auto&i:party.images)assert(i.texture==&silver);
 for(int i=0;i<9;++i){ImDrawList glyph;W::SchoolGlyph78(&glyph,i,{100,100,55,53});assert(glyph.images.size()>10);for(const auto&p:glyph.images){assert(p.texture==&atlas);assert(p.lo.x>=99.9&&p.lo.y>=99.9&&p.hi.x<=155.1&&p.hi.y<=153.1);}}
 ImDrawList badge;W::MeshWithin(&badge,"04_Perk_Tree",{737,164,104,98},{0,0,104,98},W::Data::PerkNode);assert(badge.images.size()>8);for(const auto&i:badge.images)assert(i.texture==&atlas);
 for(int tab=0;tab<=6;++tab){const auto p=N::Get(tab);assert(std::abs((p.frame.x+p.frame.w*.5f)-(p.body.x+p.body.w*.5f))<.001f);assert(p.frame.Bottom()==p.body.y+12);ImDrawList d;N::Paint(&d,l,tab);assert(d.strokes==1);}
 for(const auto&file:requested)assert(file.find("character-arch.png")==std::string::npos);
 std::cout<<"Native composition: R79 stats/party silver, original stat glyphs/badges, nine complete school glyphs, centered joined tabs, balanced texture commands passed (recording fixture; no rendering).\n";
}
