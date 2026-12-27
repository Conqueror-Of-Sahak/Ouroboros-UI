"""Execute production DrawPair to check fitted hover units and other-menu isolation."""
from pathlib import Path
import hashlib
import importlib.util
import json
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('native_tooltip_fixture', ROOT/'tests/tooltip-native-r79.py')
native = importlib.util.module_from_spec(spec)
spec.loader.exec_module(native)

fixture = native.fixture + r'''
namespace ImGui {
 struct IO {ImVec2 DisplaySize{1920,1080};} io;
 ImDrawList foreground;ImFont font;
 int GetFrameCount(){return 10;}IO& GetIO(){return io;}
 float GetFontSize(){return 17;}float GetTextLineHeightWithSpacing(){return 21;}
 ImDrawList* GetForegroundDrawList(){return &foreground;}
}
namespace FUI {
 namespace UIRoot {ImFont* ReferenceFont(){return &ImGui::font;}}
 namespace Theme {bool ouroboros=true;bool IsOuroborosLayout(){return ouroboros;}}
 namespace LootBarter {enum class Mode{kNormal,kBarter};Mode mode=Mode::kNormal;Mode CurrentMode(){return mode;}}
 namespace OuroborosMenuTabs {enum class Page{kBackpack,kOther};Page page=Page::kBackpack;Page CurrentPage(){return page;}}
 namespace OuroborosBrownLeather {OuroborosLayout::Rect Footer(const OuroborosLayout::Layout& l){return l.prompts;}}
 namespace OuroborosTooltipModel {
  void Select(unsigned,OuroborosTooltipModelRules::Selection){}void Focus(unsigned){}
 }
 namespace OuroborosItemTooltip {
  struct ReadingState{std::string identity;Rect source{};int frame=-10;float scroll[2]{},maximum[2]{},queuedWheel=0;}state;
  struct Target{std::function<bool()> refresh;bool compare=false;int frame=-10;}hovered;
  bool pairedDetails=false;unsigned activeCard=0;void ApplyReset(){}
''' + native.function('void DrawPair(') + r'''
 }
}
int main(){
 unsigned cases=0;
 for(auto screen:{ImVec2{1280,720},ImVec2{1920,1080},ImVec2{3840,2160},ImVec2{3440,1440},ImVec2{1024,768}})
  for(unsigned route=0;route<5;++route)for(bool lengthy:{false,true}){
   ImGui::io.DisplaySize=screen;ImGui::foreground={};T::state={};T::details=route==1;
   Theme::ouroboros=route!=4;
   LootBarter::mode=route==2?LootBarter::Mode::kBarter:LootBarter::Mode::kNormal;
   OuroborosMenuTabs::page=route==3?OuroborosMenuTabs::Page::kOther:OuroborosMenuTabs::Page::kBackpack;
   const auto layout=OuroborosLayout::FitInventory(screen.x,screen.y,10);
   // Deliberately differs from the fitted unit so accidental caller-scale use
   // is detected, and noninventory/Full Details must preserve this value.
   const float caller=.73f,unit=route==0?OuroborosLayout::kMenuFraction*layout.scale:caller;
   std::vector<L::Row> rows{Row("Silver Sword",L::RowRole::Title),Row("Weight 10",L::RowRole::Weight,"10"),Row("Value 125",L::RowRole::Value,"125")};
   if(lengthy){std::string lore;for(int i=0;i<200;++i)lore+="Every long item description remains readable. ";rows.push_back(Row(lore,L::RowRole::Effect));}
   T::Document doc;doc.rows=&rows;T::Anchor anchor;
   T::DrawPair(doc,{},anchor,"stable-item",caller);
   const auto& drawn=ImGui::foreground;
   assert(drawn.clips.empty()&&!drawn.rects.empty()&&!drawn.texts.empty());
   for(const auto& text:drawn.texts){
    const bool title=text.value=="SILVER"||text.value=="SWORD";
    assert(Near(text.size,std::max(title?14.4f:12.f,(title?26.f:27.f)*unit)));
   }
   L::Rect viewport{0,0,screen.x,screen.y};
   if(route==0){const auto r=layout.Map(OuroborosLayout::Approved(OuroborosInventoryLayout79::TooltipBounds));viewport=L::CharacterHoverArea(viewport,{r.x,r.y,r.w,r.h},layout.prompts.y);}
   const float width=std::min((T::details?640.f:360.f)*unit,viewport.w-16.f*unit);
   const float height=T::details?screen.y-44.f*unit:viewport.h;
   auto expected=T::Prepare(doc,width,height,unit,&ImGui::font,17,21);
   const float ornament=T::OrnamentScale(expected,unit);
   assert(Near(drawn.rects.front().w+16.f*ornament,expected.card.outer.w));
   assert(Near(drawn.rects.front().h+16.f*ornament,expected.card.outer.h));
   assert(Near(drawn.texts.front().clip.w,expected.card.body.w));
   assert(Near(drawn.texts.front().clip.h,expected.card.body.h));
   // Padding comes from the same fitted unit as the frame and font.
   assert(Near(drawn.texts.front().clip.x-(drawn.rects.front().x-8.f*ornament),expected.card.body.x));
   if(route==0){assert(Inside(drawn.rects.front(),viewport));assert(Inside(drawn.texts.front().clip,viewport));}
   if(lengthy){
    assert(T::state.maximum[0]>0);T::state.queuedWheel=-1000000.f;ImGui::foreground={};
    T::DrawPair(doc,{},anchor,"stable-item",caller);
    assert(Near(T::state.scroll[0],T::state.maximum[0]));
    assert(ImGui::foreground.clips.empty()&&!ImGui::foreground.texts.empty());
    for(const auto& text:ImGui::foreground.texts)assert(Near(text.clip.w,expected.card.body.w)&&Near(text.clip.h,expected.card.body.h));
   }
   ++cases;
  }
 std::cout<<cases<<" production DrawPair routes passed: fitted hover fonts/padding/frame, unchanged Full Details/barter/other-menu units, bounded long-content scroll.\n";
}
'''

with tempfile.TemporaryDirectory(prefix='ouroboros-tooltip-fit-') as temp:
    work = Path(temp)
    (work/'imgui.h').write_text(native.imgui)
    (work/'fixture.cpp').write_text(fixture)
    subprocess.run(['g++','-std=c++23','-O2','-UNDEBUG','-I'+str(work),
                    '-I'+str(ROOT/'native/GridInventory/src'),str(work/'fixture.cpp'),'-o',str(work/'check')],check=True)
    result = subprocess.run([str(work/'check')],check=True,capture_output=True,text=True)
    print(result.stdout,end='')

paths = ['tests/tooltip-hover-scale-r79.py','tests/tooltip-native-r79.py',
         'native/GridInventory/src/ui/OuroborosItemTooltip.cpp',
         'native/GridInventory/src/ui/OuroborosTooltipLayout.h',
         'native/GridInventory/src/ui/OuroborosTooltipContent79.h',
         'native/GridInventory/src/ui/OuroborosTooltipStyle79.h',
         'native/GridInventory/src/ui/OuroborosLayout.h',
         'native/GridInventory/src/ui/OuroborosInventoryLayout79.h',
         'native/GridInventory/src/ui/OuroborosInventoryFit79.h']
report = {'passed':True,'cases':50,
          'scope':'Compiled production DrawPair with recorded draw commands across five viewports, five routes and short/long content',
          'fittedHoverScalePassed':True,'otherMenuScalePreserved':True,
          'longContentClippingPassed':True,'gameTested':False,'gpuRendered':False,
          'sources':{p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths},
          'output':result.stdout.strip()}
destination = ROOT/'docs/qa-r79-frame-fit'
destination.mkdir(parents=True,exist_ok=True)
(destination/'tooltip-hover-scale.json').write_text(json.dumps(report,indent=2)+'\n')
