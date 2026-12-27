#include "ui/OuroborosDragonFont.h"
#include "ui/OuroborosMagicLayout.h"
#include "ui/OuroborosMenuTabs.h"
#include "ui/OuroborosSurfaceFit.h"
#include "ui/OuroborosNavigationRules.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
int main(int argc,char** argv) {
 assert(argc==2);std::ifstream in(argv[1],std::ios::binary);std::vector<std::uint8_t> bytes((std::istreambuf_iterator<char>(in)),{});
 const auto font=FUI::OuroborosDragonFont::Parse(bytes);assert(font.glyphs.size()==1);assert(font.glyphs.at('A').advance==850);
 const auto atlas=FUI::OuroborosDragonFont::Rasterize(font);assert(atlas.tiles.size()==1);
 const int x=('A'%16)*128,y=('A'/16)*128;
 assert(atlas.alpha[(y+15)*2048+x+15]>240);assert(atlas.alpha[(y+44)*2048+x+44]==0); // the ORIGINAL counter remains open
 auto shifted=font;for(auto& edge:shifted.glyphs.at('A').edges){edge.a.x=edge.a.x*5-1800;edge.b.x=edge.b.x*5-1800;}
 const auto wide=FUI::OuroborosDragonFont::Rasterize(shifted);assert(wide.tiles.contains('A'));assert(std::count_if(wide.alpha.begin(),wide.alpha.end(),[](auto a){return a>0;})>0);
 auto named=bytes;const std::string name="Dragon_script";auto found=std::search(named.begin(),named.end(),name.begin(),name.end());assert(found!=named.end());*found='X';
 bool rejected=false;try{FUI::OuroborosDragonFont::Parse(named);}catch(...){rejected=true;}assert(rejected);
 for(std::size_t length=0;length<bytes.size()-2;++length){bool failed=false;try{FUI::OuroborosDragonFont::Parse(std::span(bytes).first(length));}catch(...){failed=true;}assert(failed);}
 using namespace FUI::OuroborosMagicLayout;
 for(std::size_t count=0;count<300;++count){assert(PageCount(count,5)>=1);assert(ClampPage(999,count,5)<PageCount(count,5));}
 assert(Schools.Right()<Names.x&&Names.Right()<Information.x);
 assert(Preview.x>=Information.x&&Preview.Right()<=Information.Right());
 assert(std::abs(Names.Bottom()/K-794.f)<.001f);
 assert(std::abs(Information.Bottom()/K-795.f)<.001f); // Current reference columns
 assert(SpellsPerPage==6 && EffectsPerPage==4);
 assert(std::abs((Names.x-Schools.Right())/K-79.f)<.001f);
 assert(std::abs((Information.x-Names.Right())/K-46.f)<.001f);
 using namespace FUI;
 using Page=OuroborosMenuTabs::Page;
 static_assert(OuroborosMenuTabs::ExpandedBook(Page::kSpells) && OuroborosMenuTabs::ExpandedBook(Page::kEffects));
 static_assert(!OuroborosMenuTabs::ExpandedBook(Page::kSkills) && !OuroborosMenuTabs::ExpandedBook(Page::kMap));
 for(auto display:{OuroborosLayout::Point{1280,720},{1920,1080},{2560,1440},{1600,1200},{2560,1080},{3840,2160}}){
     const auto world=OuroborosMagicLayout::Fit(display.x,display.y,17);
     for(auto r:{Schools,Names,Preview,LivePreview,EffectList,EffectInformation}){
         const auto b=world.Map(r);
         assert(b.x>=world.shell.x && b.Right()<=world.shell.Right()+.01f);
         assert(b.y>=world.shell.y && b.Bottom()<world.shell.Bottom());
         assert(std::abs(b.w/b.h-r.w/r.h)<.0001f);
     }
     assert(world.shell.x>=0 && world.shell.Right()<=display.x);
     assert(world.shell.y>=0 && world.shell.Bottom()<=display.y);
     const auto live=world.Map(LivePreview),names=world.Map(Names),info=world.Map(Information),schools=world.Map(Schools);
     assert(schools.Right()<names.x && names.Right()<info.x);
     assert(live.y>world.navBackdrop.Bottom());
     assert(world.prompts.y>info.Bottom() && world.prompts.Bottom()<world.shell.Bottom());
     const float a=K*world.scale;
     assert(std::abs(names.x-world.offset.x-503*a)<.01f && std::abs(names.y-world.offset.y-106*a)<.01f);
     assert(std::abs(live.w/a-445)<.001f && std::abs(live.h/a-290)<.001f);
     for(int i=0;i<9;++i){
         const auto row=world.Map(OuroborosMagicLayout::Concept(SchoolRowSource(i)));
         assert(row.x>=schools.x && row.Right()<=schools.Right()+.01f && row.Bottom()<=schools.Bottom()+.01f);
     }
     for(std::size_t i=0;i<SpellsPerPage;++i){
         const auto row=world.Map(OuroborosMagicLayout::Concept(SpellRowSource(i)));
         assert(row.x>=names.x && row.Right()<=names.Right()+.01f && row.Bottom()<world.Map(OuroborosMagicLayout::Concept(SourceCount)).y);
     }
     for(std::size_t i=0;i<EffectsPerPage;++i){
         const auto row=world.Map(OuroborosMagicLayout::Concept(EffectRowSource(i)));
         assert(row.x>=names.x && row.Right()<=names.Right()+.01f && row.Bottom()<world.Map(OuroborosMagicLayout::Concept(SourceCount)).y);
     }
     for(auto source:{OuroborosLayout::Point{2464,1304},{2560,1440}}){
         const auto uv=OuroborosSurfaceFit::Cover(source.x,source.y,world.shell.w,world.shell.h);
         const auto xScale=world.shell.w/(source.x*(uv.u1-uv.u0)),yScale=world.shell.h/(source.y*(uv.v1-uv.v0));
         assert(std::abs(xScale-yScale)<.0001f && xScale>0.f);
     }
 }
 using namespace FUI::OuroborosNavigationRules;assert(kTabCount==6);for(auto t:kTabs)assert(t!=Destination::kEffects);assert(Step(Destination::kSpells,1)==Destination::kSkills);
 std::cout<<"Original-outline parser, counters, truncation, pagination and layout checks passed.\n";
}
