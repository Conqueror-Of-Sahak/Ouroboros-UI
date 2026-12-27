"""Run production loading hooks with typed engine doubles.

Exercise static and explicitly animated movies, visibility, bounded timeline
updates and unchanged forwarding/render order. This does not execute Skyrim,
Scaleform rasterization or the Windows DLL.
"""
from pathlib import Path
import subprocess
import tempfile

ENGINE = r'''
#pragma once
#include <cassert>
#include <cstdint>
#include <memory>
#include <string_view>
#include <string>
#include <utility>
#include <vector>
#include <type_traits>
namespace Test {
enum class Variable {Absent,Undefined,False,True,Number,Object};
inline bool loading=false,main=false,loadOK=true;
inline Variable nextMarker=Variable::Absent;
inline int loads=0,advances=0,models=0;
inline bool nextSync=false,indicatorExists=true,painting=false;
inline std::vector<std::pair<std::string,int>> seeks;
inline std::vector<int> order;
inline std::vector<float> originalIntervals;
inline std::vector<std::uint32_t> originalTimes;
inline std::uintptr_t hooks[8]{},originals[8]{};
}
namespace REL {template<class T> struct Relocation {
 std::uintptr_t address{};Relocation()=default;Relocation(std::uintptr_t a):address(a){};
 Relocation& operator=(std::uintptr_t a){address=a;return *this;}
 template<class F> std::uintptr_t write_vfunc(unsigned i,F p){Test::hooks[i]=reinterpret_cast<std::uintptr_t>(p);return Test::originals[i];}
 template<class... A> auto operator()(A... a)const{return reinterpret_cast<std::add_pointer_t<T>>(address)(a...);}
};}
namespace RE {
template<class T> using GPtr=std::shared_ptr<T>;
struct GViewport {int width=3840,height=2160,left=0,top=0;};
struct GFxValue {
 Test::Variable type=Test::Variable::Undefined;double number=0;std::string path;
 GFxValue()=default;explicit GFxValue(double value):type(Test::Variable::Number),number(value){}
 bool IsDisplayObject()const{return type==Test::Variable::Object;}
 bool Invoke(const char* method,GFxValue*,const GFxValue*arg,unsigned count){assert(!Test::painting);assert(std::string_view(method)=="gotoAndStop"&&count==1);Test::seeks.emplace_back(path,int(arg->number));return true;}
 bool IsBool()const{return type==Test::Variable::False||type==Test::Variable::True;}
 bool GetBool()const{assert(IsBool());return type==Test::Variable::True;}
};
struct GFxMovieView {
 enum class ScaleModeType{kShowAll};enum class AlignType{kCenter};
 GViewport viewport;bool pause=false;int imageAdvances=0;float alpha=-1;unsigned mice=1,controllers=1;
 Test::Variable marker=Test::Variable::Absent,visibility=Test::Variable::True,litIndicator=Test::Variable::Absent;bool synchronized=false;
 std::vector<float> intervals;
 void SetViewScaleMode(ScaleModeType){}void SetViewAlignment(AlignType){}void SetBackgroundAlpha(float a){alpha=a;}
 void SetMouseCursorCount(unsigned n){mice=n;}void SetControllerCount(unsigned n){controllers=n;}
 void Advance(float v){++imageAdvances;intervals.push_back(v);Test::order.push_back(1);}void SetPause(bool p){pause=p;}
 void GetViewport(GViewport*v){*v=viewport;}void SetViewport(const GViewport&v){viewport=v;}
 bool GetVariable(GFxValue*out,const char*name){
  const std::string_view key(name);
  if(key=="_root.__OuroborosSynchronizedLightR11"){out->type=synchronized?Test::Variable::True:Test::Variable::Absent;return synchronized;}
  if(key=="_root.__OuroborosLitIndicatorR11"){out->type=litIndicator;return litIndicator!=Test::Variable::Absent;}
  if(key=="_root.__OuroborosSunlightR11.leather"||key=="_root.__OuroborosSunlightR11.metal"||key=="_root.Menu_mc.CrimsonRelicSpinner"){
   out->path=std::string(key);out->type=Test::indicatorExists?Test::Variable::Object:Test::Variable::Undefined;return Test::indicatorExists;
  }
  if(key=="_root.__OuroborosAnimatedBackdrop"&&imageAdvances==0)return false;
  const auto value=key=="_root.__OuroborosAnimatedBackdrop"?marker:
   key=="_root._visible"?visibility:Test::Variable::Absent;
  out->type=value;return value!=Test::Variable::Absent;
 }
 void Display(){Test::order.push_back(2);}
};
struct IMenu {GPtr<GFxMovieView> uiMovie;virtual~IMenu()=default;};
struct MistMenu:IMenu{};inline constexpr std::uintptr_t VTABLE_MistMenu[]{1};
struct LoadingMenu {inline static constexpr std::string_view MENU_NAME="Loading Menu";};
struct MainMenu {inline static constexpr std::string_view MENU_NAME="Main Menu";};
struct UI {
 GPtr<GFxMovieView> view=std::make_shared<GFxMovieView>();
 static UI* GetSingleton(){static UI v;return &v;}
 bool IsMenuOpen(std::string_view n){return n==LoadingMenu::MENU_NAME?Test::loading:Test::main;}
 GPtr<GFxMovieView> GetMovieView(std::string_view){return view;}
};
struct BSScaleformManager {
 static BSScaleformManager*GetSingleton(){static BSScaleformManager m;return &m;}
 bool LoadMovie(IMenu*,GPtr<GFxMovieView>&out,const char*,GFxMovieView::ScaleModeType,float){
  ++Test::loads;if(!Test::loadOK)return false;out=std::make_shared<GFxMovieView>();out->marker=Test::nextMarker;out->synchronized=Test::nextSync;return true;
 }
};
}
namespace SKSE::log {template<class... A>void warn(A...){}template<class... A>void info(A...){} }
inline int GetPrivateProfileIntA(const char*,const char*,int value,const char*){return value;}
'''

HARNESS = r'''
#include "ui/OuroborosLoadingBackdrop.cpp"
#include <bit>
#include <cassert>
#include <iostream>
#include <limits>
using namespace FUI::OuroborosLoadingBackdrop;
void OriginalAdvance(RE::MistMenu*,float interval,std::uint32_t time){
 ++Test::advances;Test::originalIntervals.push_back(interval);Test::originalTimes.push_back(time);Test::order.push_back(4);
}
void OriginalDisplay(RE::MistMenu*){++Test::models;Test::order.push_back(3);}
void AdvanceOnce(RE::MistMenu&model,float interval,std::uint32_t time){
 const int count=Test::advances;
 AdvanceHook::Thunk(&model,interval,time);
 assert(Test::advances==count+1);
 assert(std::bit_cast<std::uint32_t>(Test::originalIntervals.back())==std::bit_cast<std::uint32_t>(interval));
 assert(Test::originalTimes.back()==time);
}
void DisplayOnce(RE::MistMenu&model){
 const int count=Test::models;Test::painting=true;DisplayHook::Thunk(&model);Test::painting=false;assert(Test::models==count+1);
}
void ResetWallpaper(Test::Variable marker){
 delete wallpaper;wallpaper=nullptr;Test::nextMarker=marker;Test::loadOK=true;
}
int main(){
 Test::originals[5]=reinterpret_cast<std::uintptr_t>(&OriginalAdvance);
 Test::originals[6]=reinterpret_cast<std::uintptr_t>(&OriginalDisplay);
 Install();assert(Test::hooks[5]&&Test::hooks[6]);const auto advanceHook=Test::hooks[5];
 Install();assert(Test::hooks[5]==advanceHook);RE::MistMenu model;
 auto loading=RE::UI::GetSingleton()->view;
 AdvanceOnce(model,.1f,1);DisplayOnce(model);assert(Test::loads==0);
 Test::loading=true;Test::main=true;AdvanceOnce(model,.1f,2);DisplayOnce(model);assert(Test::loads==0);
 Test::main=false;enabled=false;AdvanceOnce(model,.1f,3);DisplayOnce(model);assert(Test::loads==0);enabled=true;
 Test::loadOK=false;AdvanceOnce(model,.1f,4);DisplayOnce(model);assert(Test::loads==1);
 AdvanceOnce(model,.1f,5);assert(Test::loads==1); // Missing asset is attempted once.

 // Only boolean true opts in. Missing, undefined, false and numeric markers
 // retain the original one-frame paused behavior regardless of incoming delta.
 std::uint32_t time=10;
 for(auto marker:{Test::Variable::Absent,Test::Variable::Undefined,Test::Variable::False,Test::Variable::Number}){
  ResetWallpaper(marker);Test::order.clear();AdvanceOnce(model,.02f,time++);
  auto view=wallpaper->uiMovie;
  assert((Test::order==std::vector<int>{4,1}));
  assert(view&&view->pause&&view->imageAdvances==1&&view->intervals[0]==0.f);
  assert(view->alpha==0&&view->mice==0&&view->controllers==0);
  Test::order.clear();AdvanceOnce(model,5.f,time++);assert((Test::order==std::vector<int>{4}));
  assert(view->imageAdvances==1);
  for(auto size:{RE::GViewport{1920,1080},RE::GViewport{3840,2160},RE::GViewport{3440,1440},RE::GViewport{1280,1024}}){
   loading->viewport=size;Test::order.clear();DisplayOnce(model);
   assert((Test::order==std::vector<int>{2,3}));
   assert(view->viewport.width==size.width&&view->viewport.height==size.height);
   assert(view->imageAdvances==1);
  }
 }

 // Marked wallpapers advance once per eligible UI update after first-frame setup.
 ResetWallpaper(Test::Variable::True);Test::order.clear();AdvanceOnce(model,.02f,time++);
 auto view=wallpaper->uiMovie;
 assert((Test::order==std::vector<int>{4,1,1}));
 assert(view&&!view->pause&&view->imageAdvances==2&&view->intervals[0]==0.f&&view->intervals[1]==.02f);
 assert(view->alpha==0&&view->mice==0&&view->controllers==0);
 for(auto interval:{.016f,.1f,.5f,5.f}){
  const int count=view->imageAdvances;Test::order.clear();AdvanceOnce(model,interval,time++);
  assert(view->imageAdvances==count+1&&view->intervals.back()==(interval>.1f?.1f:interval));
  assert((Test::order==std::vector<int>{4,1}));
  Test::order.clear();DisplayOnce(model);DisplayOnce(model);
  assert((Test::order==std::vector<int>{2,3,2,3}));assert(view->imageAdvances==count+1);
 }
 for(auto interval:{0.f,-.05f,std::numeric_limits<float>::quiet_NaN(),
                    std::numeric_limits<float>::infinity(),-std::numeric_limits<float>::infinity()}){
  const int count=view->imageAdvances;Test::order.clear();AdvanceOnce(model,interval,time++);
  assert(view->imageAdvances==count&&Test::order==std::vector<int>{4});
 }

 // Closed, main-menu, disabled, explicitly hidden and invalid-view paths do
 // no wallpaper work. Original model updates/render calls still forward once.
 auto hidden=[&](){
  const int count=view->imageAdvances;Test::order.clear();AdvanceOnce(model,.5f,time++);DisplayOnce(model);
  assert(view->imageAdvances==count);assert((Test::order==std::vector<int>{4,3}));
 };
 Test::loading=false;hidden();Test::loading=true;
 Test::main=true;hidden();Test::main=false;
 enabled=false;hidden();enabled=true;
 loading->visibility=Test::Variable::False;hidden();loading->visibility=Test::Variable::True;
 loading->viewport.width=0;hidden();loading->viewport.width=3840;
 loading->viewport.height=0;hidden();loading->viewport.height=2160;
 RE::UI::GetSingleton()->view.reset();hidden();RE::UI::GetSingleton()->view=loading;

 // Unknown visibility during initialization must not suppress a valid movie.
 for(auto visible:{Test::Variable::Absent,Test::Variable::Undefined,Test::Variable::Number,Test::Variable::True}){
  loading->visibility=visible;const int count=view->imageAdvances;Test::order.clear();
  AdvanceOnce(model,.016f,time++);DisplayOnce(model);
  assert(view->imageAdvances==count+1&&view->intervals.back()==.016f);
  assert((Test::order==std::vector<int>{4,1,2,3}));
 }
 // R11 shares one bounded phase between both wallpaper surfaces and the
 // existing indicator, without seeking the foreground root/model/progress.
 Test::nextSync=true;ResetWallpaper(Test::Variable::True);loading->litIndicator=Test::Variable::True;
 Test::seeks.clear();AdvanceOnce(model,.1f,time++);DisplayOnce(model);
 assert(Test::seeks.size()==3);
 assert(Test::seeks[0].first=="_root.__OuroborosSunlightR11.leather");
 assert(Test::seeks[1].first=="_root.__OuroborosSunlightR11.metal");
 assert(Test::seeks[2].first=="_root.Menu_mc.CrimsonRelicSpinner");
 assert(Test::seeks[0].second==4&&Test::seeks[1].second==4&&Test::seeks[2].second==4);
 DisplayOnce(model);assert(Test::seeks.back().second==4&&Test::seeks.size()==3);
 for(int i=0;i<400;++i){
  Test::seeks.clear();AdvanceOnce(model,.1f,time++);DisplayOnce(model);
  assert(Test::seeks.size()==3);const int frame=Test::seeks[0].second;
  assert(frame>=1&&frame<=360&&Test::seeks[1].second==frame&&Test::seeks[2].second==frame);
 }
 for(auto value:{Test::Variable::Absent,Test::Variable::False,Test::Variable::Number}){
  loading->litIndicator=value;Test::seeks.clear();AdvanceOnce(model,.02f,time++);DisplayOnce(model);assert(Test::seeks.size()==2);
 }
 loading->litIndicator=Test::Variable::True;Test::indicatorExists=false;
 Test::seeks.clear();AdvanceOnce(model,.02f,time++);DisplayOnce(model);assert(Test::seeks.empty());Test::indicatorExists=true;
 Test::loading=false;Test::seeks.clear();AdvanceOnce(model,.5f,time++);DisplayOnce(model);assert(Test::seeks.empty());Test::loading=true;
 assert(!model.uiMovie); // No new model object/render target/transform is installed.
 delete wallpaper;wallpaper=nullptr;
 std::cout<<"PASS: R11 UI-advance-only seeks (none during display), shared 360-frame lighting phase, opt-in foreground seek, missing-clip fallback and model preservation; production hooks preserve original interval/time and forward once; only boolean-marked wallpapers advance while loading is visible; static/missing markers stay paused; deltas bounded and invalid values ignored; unknown visibility fallback, model order and four viewport sizes preserved\n";
}
'''


def main():
    source = Path(__file__).resolve().parents[1] / 'native/GridInventory/src'
    with tempfile.TemporaryDirectory(prefix='loading-backdrop-r9-') as tmp:
        folder = Path(tmp)
        (folder / 'RE').mkdir()
        (folder / 'SKSE').mkdir()
        (folder / 'RE/Skyrim.h').write_text(ENGINE)
        (folder / 'SKSE/SKSE.h').write_text('#include <RE/Skyrim.h>\n')
        (folder / 'Windows.h').write_text('#include <RE/Skyrim.h>\n')
        (folder / 'harness.cpp').write_text(HARNESS)
        subprocess.run(['g++', '-std=c++23', '-O1', '-UNDEBUG', '-pthread',
                        '-I' + str(folder), '-I' + str(source), str(folder / 'harness.cpp'),
                        '-o', str(folder / 'test')], check=True)
        subprocess.run([str(folder / 'test')], check=True)


if __name__ == '__main__':
    main()
