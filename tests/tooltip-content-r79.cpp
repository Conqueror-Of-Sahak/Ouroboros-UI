#include "ui/OuroborosTooltipContent79.h"
#include "ui/OuroborosLayout.h"
#include <cassert>
#include <cmath>
#include <cctype>
#include <iostream>
#include <string>
namespace C=FUI::OuroborosTooltipContent79;
namespace L=FUI::OuroborosTooltipLayout;
namespace I=FUI::OuroborosLayout;
using Role=L::RowRole;
static L::Row Row(std::string text,Role role=Role::Body,std::string value={}){return {{{std::move(text),0xffffffffu,0}},0,false,role,std::move(value)};}
static float Measure(std::string_view text,float size){float width=0;for(std::size_t i=0;i<text.size();i=L::NextCodePoint(text,i))width+=(text[i]==' '?0.3f:0.53f)*size;return width;}
static std::string Letters(std::string_view text){std::string r;for(unsigned char c:text)if(c!=' '&&c!='\n'&&c!='\r'&&c!='\t')r+=char(std::toupper(c));return r;}
static std::string Flatten(const C::Content& c){std::string r;for(const auto& run:c.text.runs)r+=Letters(run.text);return r;}
static bool Near(float a,float b){return std::abs(a-b)<.05f;}
static bool Inside(L::Rect a,L::Rect b){return a.x>=b.x-.05f&&a.y>=b.y-.05f&&a.Right()<=b.Right()+.05f&&a.Bottom()<=b.Bottom()+.05f;}
static void Check(const C::Content& c,bool title=true){
 assert(c.card.outer.w>0&&c.card.outer.h>0);
 for(const auto& r:c.text.runs){
  assert(r.x>=0&&r.x+r.w<=c.card.body.w+.05f);
  assert(r.y>=0&&r.y+r.fontSize<=c.text.height+.05f);
  assert(r.fontSize>=12);
  for(float y:c.text.rules)assert(y<r.y-1.f||y>r.y+r.fontSize+1.f);
 }
 assert(c.text.rules.size()==std::size_t(title));
 assert(c.card.body.x>=0&&c.card.body.y>=0&&Inside(c.card.body,c.card.outer));
}
static void SameContent(const C::Content& a,const C::Content& b){
 assert(Near(a.card.outer.w,b.card.outer.w)&&Near(a.card.outer.h,b.card.outer.h));
 assert(Near(a.card.contentHeight,b.card.contentHeight)&&a.populatedSections==b.populatedSections);
 assert(a.text.runs.size()==b.text.runs.size()&&a.text.rules==b.text.rules);
 for(std::size_t i=0;i<a.text.runs.size();++i){const auto& x=a.text.runs[i];const auto& y=b.text.runs[i];assert(x.text==y.text&&Near(x.x,y.x)&&Near(x.y,y.y)&&Near(x.fontSize,y.fontSize));}
}
static void DividerBeforeIdentity(const C::Content& c,float height){
 assert(c.text.rules.size()==1);const float line=c.text.rules[0];bool sawTitle=false,sawIdentity=false;
 for(const auto& run:c.text.runs){
  if(run.text=="Ruby"){assert(run.y+run.fontSize<line);sawTitle=true;}
  if(run.text=="Rare"||run.text=="Gemstone"){assert(run.y>=line+height);sawIdentity=true;}
 }
 assert(sawTitle&&sawIdentity);
}
int main(){
 C::Options opts;opts.maxWidth=310;opts.maxHeight=530;opts.referenceStyle=true;opts.minimumWidth=112;opts.dividerHeight=10;
 const std::vector<L::Row> titleOnly{Row("Ruby",Role::Title)};
 const std::vector<L::Row> plain{Row("Ruby",Role::Title),Row("Weight 0.2",Role::Weight,"0.2"),Row("Value 30",Role::Value,"30")};
 const std::string title="Engraved Sword of the Northern Mountain Guardian";
 std::vector<L::Row> enchanted{Row(title,Role::Title),Row("Exquisite",Role::Rarity),Row("Damage 74"),Row("Weight 10",Role::Weight,"10"),Row("Value 1,250",Role::Value,"1250"),Row("Burns the target for 25 points and restores 15 points of stamina.",Role::Effect)};
 const auto one=C::Fit(titleOnly,opts,Measure),small=C::Fit(plain,opts,Measure),large=C::Fit(enchanted,opts,Measure);
 Check(one);Check(small);Check(large);
 assert(small.card.outer.w<large.card.outer.w&&small.card.outer.h<large.card.outer.h);
 assert(one.card.outer.h<small.card.outer.h&&one.card.outer.w<large.card.outer.w);
 assert(small.card.maxScroll==0&&small.card.model.w==0);
 assert(one.titleSize==large.titleSize&&small.bodySize==large.bodySize);
 // Empty fields and provider separators are structural non-events: they may
 // not add rows, section gaps, an extra rule, or alter a short card's size.
 std::vector<L::Row> noisy{Row(" \t",Role::Rarity),{{},0,true},Row("Ruby",Role::Title),Row("",Role::Category),{{},0,true},Row("Weight",Role::Weight),Row("Weight —",Role::Weight),Row("Value N/A",Role::Value),Row("Value ",Role::Value),{{},0,false,Role::Weight},Row("\n\t",Role::Effect),{{},0,true},{{},0,true}};
 const auto empty=C::Fit(noisy,opts,Measure);Check(empty);SameContent(one,empty);assert(empty.populatedSections==1);
 const auto zero=C::Fit({Row("Ruby",Role::Title),Row("Weight 0",Role::Weight,"0"),Row("Value 0",Role::Value,"0")},opts,Measure);Check(zero);assert(Flatten(zero).find("WEIGHT0VALUE0")!=std::string::npos);
 // Divider belongs to the title only, before identity, facts, and prose.
 const auto identity=C::Fit({Row("Ruby",Role::Title),Row("Rare",Role::Rarity),Row("Gemstone",Role::Category),Row("Value 30",Role::Value,"30")},opts,Measure);Check(identity);DividerBeforeIdentity(identity,opts.dividerHeight);
 const auto titleless=C::Fit({Row(" \n",Role::Title),Row("Rare",Role::Rarity),Row("Gemstone",Role::Category),Row("Value 30",Role::Value,"30")},opts,Measure);Check(titleless,false);
 const auto bodyOnly=C::Fit({Row("A small polished stone.",Role::Effect)},opts,Measure);Check(bodyOnly,false);assert(bodyOnly.populatedSections==1);assert(Near(bodyOnly.text.runs.front().y,0));
 const auto allEmpty=C::Fit({Row("",Role::Title),Row(" ",Role::Rarity),Row("Weight",Role::Weight),Row("Value N/A",Role::Value),Row("\n",Role::Effect)},opts,Measure);assert(allEmpty.text.runs.empty()&&allEmpty.text.rules.empty()&&allEmpty.populatedSections==0);
 // Only populated sections receive spacing; empty placeholders between real
 // sections cannot manufacture additional whitespace.
 auto sparse=plain;sparse.push_back(Row("A small polished stone.",Role::Effect));auto padded=sparse;padded.insert(padded.begin()+1,{{},0,true});padded.insert(padded.begin()+1,Row(" ",Role::Rarity));padded.insert(padded.begin()+2,Row("",Role::Category));padded.push_back(Row("\t",Role::Effect));padded.push_back({{},0,true});
 SameContent(C::Fit(sparse,opts,Measure),C::Fit(padded,opts,Measure));
 // Whole short labels fit against natural-width numbers, aligned at right.
 for(const char* label:{"Weight","Value","Damage","Armor"}){const auto r=C::ReferenceRow(Row(std::string(label)+" 125",Role::Body,"125"),150,15,1,Measure);bool whole=false,number=false;for(const auto& run:r.runs){if(run.text==label)whole=true;if(run.text=="125"){number=true;assert(Near(run.x+run.w,150));}}assert(whole&&number);}
 // Long titles and descriptions wrap with unchanged type, retain every word,
 // and use the available height before scrolling. UTF-8 bytes survive too.
 std::string lore;for(int i=0;i<80;++i)lore+="Restores stamina. Full information stays readable. ";lore+="Final sentence remains available.";
 enchanted.push_back(Row(lore,Role::Effect));enchanted.push_back(Row("Slots 6",Role::Metadata));
 const auto lengthy=C::Fit(enchanted,opts,Measure);Check(lengthy);assert(lengthy.card.maxScroll>500);
 assert(Near(lengthy.card.outer.h,opts.maxHeight)&&lengthy.bodySize==small.bodySize&&lengthy.titleSize==small.titleSize);
 const auto actual=Flatten(lengthy);assert(actual.find(Letters(title))!=std::string::npos&&actual.find(Letters(lore))!=std::string::npos&&actual.find("SLOTS6")==std::string::npos);
 unsigned titleLines=0;float prior=-1;for(const auto& run:lengthy.text.runs)if(run.fontSize==lengthy.titleSize&&run.y!=prior){prior=run.y;++titleLines;}assert(titleLines>1);
 const std::string unicode="Épée de l’aurore 北方守護者";const auto nonLatin=C::Fit({Row(unicode,Role::Title)},opts,Measure);Check(nonLatin);assert(Flatten(nonLatin).find(Letters(unicode))!=std::string::npos);
 opts.details=true;opts.modelHeight=100;const auto detail=C::Fit(enchanted,opts,Measure);Check(detail);assert(Flatten(detail).find("SLOTS6")!=std::string::npos&&detail.card.model.h==100&&Inside(detail.card.model,detail.card.outer));
 const float modelTop=detail.card.model.y-detail.card.body.y,modelBottom=modelTop+detail.card.model.h;
 for(const auto& run:detail.text.runs){if(run.fontSize==detail.titleSize||run.text=="Exquisite")assert(run.y+run.fontSize<=modelTop);if(run.text=="Weight"||run.text=="Damage"||run.text=="Value")assert(run.y>=modelBottom);}
 int placements=0;
 for(const auto screen:{I::Point{1280,720},I::Point{1920,1080},I::Point{2560,1440},I::Point{3840,2160},I::Point{3440,1440},I::Point{1024,768},I::Point{640,480}}){
  const auto layout=I::FitInventory(screen.x,screen.y,10);const auto ref=layout.Map(I::Approved(FUI::OuroborosInventoryLayout79::TooltipBounds));
  const L::Rect bay{ref.x,ref.y,ref.w,ref.h};assert(bay.x>layout.grid.Right()&&bay.Right()<layout.stats.x);const float scale=I::kMenuFraction*layout.scale;
  for(bool pair:{false,true}){
   C::Options o;o.scale=scale;o.bodySize=15*scale;o.titleSize=18*scale;o.padding=22*scale;o.minimumWidth=112*scale;o.referenceStyle=true;o.dividerHeight=10*scale;
   o.maxWidth=bay.w-16*scale;o.maxHeight=L::CharacterReadingHeight(bay,pair,scale)-16*scale;
   const auto a=C::Fit(plain,o,Measure),b=C::Fit(enchanted,o,Measure);Check(a);Check(b);
   const auto at=L::PlaceOverCharacter(bay,a.card.outer,pair?b.card.outer:L::Rect{},scale);assert(Inside(at.primary,bay));if(pair){assert(Inside(at.comparison,bay));assert(at.comparison.y-24*scale>at.primary.Bottom());}++placements;
  }
 }
 std::cout<<"Content-sized short cards, fixed-size wrapped text, empty/valueless-field suppression, one title divider before identity, populated-section spacing, complete scroll text, FullDetails model and "<<placements<<" bounded character placements passed.\n";
}
