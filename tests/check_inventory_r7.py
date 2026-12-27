"""Exercise the shipped R7 controls hotfix with physical input/render recorders.

This compiles the production observer, held-state handlers and footer. It does
not emulate Windows, controller hardware, Skyrim, or the complete game DLL.
"""
from pathlib import Path
import re,subprocess,tempfile
ROOT=Path(__file__).resolve().parents[1]
source=(ROOT/'native/GridInventory/src/ui/UIRoot.cpp').read_text()
header=(ROOT/'native/GridInventory/src/ui/UIRoot.h').read_text(encoding='utf-8-sig')
def block(text,needle):
    a=text.index(needle);b=text.index('{',a);depth=1;p=b+1
    while depth:
        depth+=(text[p]=='{')-(text[p]=='}');p+=1
    return text[a:p]
bar=block(source,'void DrawPromptBar()')
labels=','.join(sorted(set(re.findall(r'S::(\w+)',bar))))
stub=r'''
#include <algorithm>
#include <atomic>
#include <bit>
#include <cassert>
#include <cfloat>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <iostream>
#include <iterator>
#include <limits>
#include <string>
#include <string_view>
#include <vector>
#include "ui/ControllerPrompts.h"
using ImU32=std::uint32_t;
#define IM_COL32(r,g,b,a) (ImU32(r)|(ImU32(g)<<8)|(ImU32(b)<<16)|(ImU32(a)<<24))
struct ImVec2{float x,y;};
struct Font{ImVec2 CalcTextSizeA(float size,float,float,const char* a,const char* b=nullptr){return {float(b?b-a:std::strlen(a))*size*.5f,size};}};
struct Text{std::string text;ImU32 colour;ImVec2 at;};
struct DrawList{
 std::vector<Text> texts;
 void AddRectFilledMultiColor(ImVec2,ImVec2,ImU32,ImU32,ImU32,ImU32){}
 void AddText(Font*,float,ImVec2 at,ImU32 colour,const char* a,const char* b=nullptr){texts.push_back({b?std::string(a,b):std::string(a),colour,at});}
};
namespace ImGui{
 struct IO{ImVec2 DisplaySize{1865,1080};float DeltaTime=.1f;int synthesized=0;
  void AddMouseButtonEvent(int,bool){++synthesized;}void AddKeyEvent(int,bool){++synthesized;}
 }io;
 Font font;DrawList dl;IO& GetIO(){return io;}Font* GetFont(){return &font;}
 DrawList* GetForegroundDrawList(){return &dl;}float GetFontSize(){return 17;}float GetTextLineHeight(){return 17;}
 ImVec2 CalcTextSize(const char* text){return font.CalcTextSizeA(17,FLT_MAX,0,text);}
 int GetFrameCount(){return 10;}double GetTime(){return 1;}
}
namespace Theme {bool IsOuroborosLayout(){return true;}float Scale(){return 1;}void RasterPromptPlate(DrawList*,ImVec2,ImVec2,float){}}
namespace OuroborosParty{bool follower=false;bool Inspecting(){return follower;}}
namespace OuroborosMenuTabs{enum class Page{kBackpack,kSpells,kSkills};Page page=Page::kBackpack;Page CurrentPage(){return page;}}
namespace LootBarter{enum class Mode{kNone,kNormal,kPickpocket,kBarter};Mode CurrentMode(){return Mode::kNone;}bool SliderActive(){return false;}bool ConfirmActive(){return false;}bool IsLootMode(Mode){return false;}}
namespace Equip{bool IsPopupOpen(){return false;}}
namespace Editor{bool IsEditMode(){return false;}bool HasUnsavedEdits(){return false;}bool DiscardNoteActive(){return false;}}
bool ReferenceModal34(){return false;}
namespace OuroborosPages{bool PerkConfirmationOpen(){return false;}}
bool IsInspectOpen(){return false;}
std::atomic<bool> g_padActive{false},g_padSeed{false};bool g_padLabelReady=true;
std::atomic<float> g_padScrollY{0},g_padMoveX{0},g_padMoveY{0};
std::atomic<std::uint32_t> g_padRaw{0},g_padHeld{0};std::uint32_t g_btnAction[32]{};
std::uint32_t ActionForButton(std::uint32_t id){return id;}
const char* g_padLabel[]={"A","X","Y","Back","RS","RT","LT","RT","LT","LS","LB","RB"};
const char* g_padCancelLabel="B";Font* g_fontMain=&ImGui::font;
std::string g_hoverHint;int g_hoverHintFrame=-1;double g_flatReloadNote=-1;
using namespace FUI;
namespace SKSE::log{template<class... Args>void info(const char*,Args&&...){}}
namespace RE {
 enum class INPUT_DEVICE{kKeyboard,kMouse,kGamepad,kOther};
 struct ButtonEvent;struct ThumbstickEvent;struct MouseMoveEvent;
 struct InputEvent {
  INPUT_DEVICE device;InputEvent(INPUT_DEVICE d):device(d){}virtual ~InputEvent()=default;
  INPUT_DEVICE GetDevice(){return device;}
  virtual ButtonEvent* AsButtonEvent(){return nullptr;}
  virtual ThumbstickEvent* AsThumbstickEvent(){return nullptr;}
  virtual MouseMoveEvent* AsMouseMoveEvent(){return nullptr;}
 };
 struct ButtonEvent:InputEvent {
  bool down;ButtonEvent(INPUT_DEVICE d,bool pressed):InputEvent(d),down(pressed){}
  ButtonEvent* AsButtonEvent()override{return this;}bool IsDown(){return down;}
 };
 struct ThumbstickEvent:InputEvent {
  float xValue,yValue;ThumbstickEvent(float x,float y):InputEvent(INPUT_DEVICE::kGamepad),xValue(x),yValue(y){}
  ThumbstickEvent* AsThumbstickEvent()override{return this;}
 };
 struct MouseMoveEvent:InputEvent {
  int mouseInputX,mouseInputY;MouseMoveEvent(int x,int y):InputEvent(INPUT_DEVICE::kMouse),mouseInputX(x),mouseInputY(y){}
  MouseMoveEvent* AsMouseMoveEvent()override{return this;}
 };
 struct BSWin32GamepadDevice{struct Keys{enum:unsigned{kLeftTrigger=9,kRightTrigger=10};};};
 struct UserEvents{enum class INPUT_CONTEXT_ID{kItemMenu,kMenuMode,kInventory};};
 struct ControlMap{
  static ControlMap* GetSingleton(){return nullptr;}
  std::string_view GetUserEventName(std::uint32_t,INPUT_DEVICE,UserEvents::INPUT_CONTEXT_ID){return {};}
 };
 struct BSInputDeviceManager{
  bool enabled=true;static BSInputDeviceManager* GetSingleton(){static BSInputDeviceManager input;return &input;}
  bool IsGamepadEnabled(){return enabled;}
 };
}
'''
stub+='namespace Lang{enum class Str{'+labels+'};const char* T(Str){return "Context";}}\n'
stub+=r'''
namespace Grid{
 bool holding=false;bool IsHolding(){return holding;}bool HeldCanRotate(){return false;}
 bool IsPouchOpen(){return false;}bool IsTrashConfirmOpen(){return false;}bool IsTrashOpen(){return false;}bool IsOverloaded(){return false;}
 struct Hover{bool active=false,canPick=false,hasVerb=false,canShelfUse=false,canCompare=false,canSplit=false,canDrop=false,canFav=false,canRecharge=false;Lang::Str verb{},useVerb{};}hover;
 Hover HoveredPrompt(){return hover;}
}
'''
stub+=block(header,'struct PromptBit')+';\n'+block(header,'enum class Act')+';\n'
stub+='const char* KeyLabel(Act);const char* KeyboardKeyLabel(Act);const char* GamepadKeyLabel(Act);\n'
stub+='void NoteMouseInput();\n'
for needle in ('void MarkPadActive(','void ObserveInputDevice(','void NotePadStick(','void NotePadButton(','void NoteMouseInput('):stub+=block(source,needle)+'\n'
stub+=block(source,'void DrawPromptRowImpl(')+'\n'
stub+='void DrawPromptRow(const std::vector<PromptBit>& bits,bool warn,float fade){DrawPromptRowImpl(bits,warn,fade);}\n'
stub+=bar+'\n'
for needle in ('const char* KeyboardKeyLabel(','const char* GamepadKeyLabel(','const char* KeyLabel('):stub+=block(source,needle)+'\n'
stub+=block(source,'bool GamepadInputActive()')+'\n'
stub+='namespace UIRoot{bool live=true;bool IsBoardLive(){return live;}bool GamepadInputActive(){return ::GamepadInputActive();}}\n'
navigation=(ROOT/'native/GridInventory/src/ui/OuroborosMenuController.cpp').read_text()
stub+='namespace NavigationRecorder{std::atomic<int> promptDevice{-1};'+block(navigation,'bool PromptGamepad()')+'}\n'
stub+=r'''
const Text& find(const char* s){for(auto i=ImGui::dl.texts.rbegin();i!=ImGui::dl.texts.rend();++i)if(i->text==s)return *i;std::cerr<<"Missing "<<s<<'\n';std::abort();}
bool has(const char* s){for(auto& text:ImGui::dl.texts)if(text.text==s)return true;return false;}
int main(){
 RE::ButtonEvent padDown(RE::INPUT_DEVICE::kGamepad,true),padUp(RE::INPUT_DEVICE::kGamepad,false);
 RE::ButtonEvent keyboardDown(RE::INPUT_DEVICE::kKeyboard,true),keyboardUp(RE::INPUT_DEVICE::kKeyboard,false);
 RE::ButtonEvent mouseDown(RE::INPUT_DEVICE::kMouse,true),mouseUp(RE::INPUT_DEVICE::kMouse,false);
 RE::ThumbstickEvent drift(.10f,-.10f),deadEdge(.20f,0),move(.25f,0),centre(0,0),invalid(std::numeric_limits<float>::quiet_NaN(),0);
 RE::MouseMoveEvent mouseZero(0,0),mouseOne(1,0),mouseMove(0,-8);
 // Connection/polling has no observer event. Idle, centred or invalid inputs
 // must not change the default mouse/keyboard family or seed a pad cursor.
 ObserveInputDevice(nullptr);ObserveInputDevice(&padUp);ObserveInputDevice(&drift);ObserveInputDevice(&deadEdge);ObserveInputDevice(&centre);ObserveInputDevice(&invalid);
 assert(!g_padActive&&!g_padSeed);
 assert(RE::BSInputDeviceManager::GetSingleton()->enabled&&!NavigationRecorder::PromptGamepad());
 ObserveInputDevice(&padDown);assert(g_padActive&&g_padSeed);g_padSeed=false;
 ObserveInputDevice(&mouseZero);ObserveInputDevice(&mouseUp);ObserveInputDevice(&keyboardUp);ObserveInputDevice(&centre);
 assert(g_padActive&&!g_padSeed);
 // The exact production bookkeeping still releases a held action after a
 // mouse takeover, without treating that release or repeat as a new device.
 NotePadButton(4096,true);assert(g_padRaw==4096&&g_padHeld==4096);
 ObserveInputDevice(&mouseOne);assert(!g_padActive&&!NavigationRecorder::PromptGamepad());ObserveInputDevice(&padUp);
 NotePadButton(4096,false);assert(!g_padActive&&g_padRaw==0&&g_padHeld==0);
 NotePadButton(4096,true);assert(!g_padActive);NotePadButton(4096,false);
 // Observe a real right-stick event BEFORE the character preview consumes
 // its motion. Clearing its scroll contribution must retain gamepad prompts.
 ObserveInputDevice(&move);NotePadStick(true,0,0);assert(g_padActive&&g_padScrollY==0);
 assert(NavigationRecorder::PromptGamepad());
 ImGui::io.AddMouseButtonEvent(0,true);ImGui::io.AddKeyEvent(3,true);
 assert(g_padActive); // synthesized ImGui events are outside the physical sink
 ObserveInputDevice(&keyboardDown);assert(!g_padActive);ObserveInputDevice(&drift);assert(!g_padActive);
 assert(!NavigationRecorder::PromptGamepad());
 for(bool pad:{false,true})for(float width:{1280.f,1865.f,3840.f}){
  ObserveInputDevice(pad?&padDown:&keyboardDown);ImGui::io.DisplaySize.x=width;ImGui::dl.texts.clear();DrawPromptBar();
  assert(NavigationRecorder::PromptGamepad()==pad);
  for(auto text:{"Equip / unequip","Drop","Favourite","Pick up / place","Move cursor","Exit"})assert(has(text));
  for(auto text:{"X","Y","A","B","View / Back","LS"})assert(has(text)==pad);
  for(auto text:{"RMB","R","F","LMB","Mouse","Tab"})assert(has(text)!=pad);
  if(pad){
   assert((find("X").colour&0xffffff)==IM_COL32(0x56,0xa4,0xf4,0));
   assert((find("Y").colour&0xffffff)==IM_COL32(0xf2,0xca,0x4a,0));
   assert((find("A").colour&0xffffff)==IM_COL32(0x64,0xd6,0x66,0));
   assert((find("B").colour&0xffffff)==IM_COL32(0xee,0x50,0x56,0));
  }else for(auto text:{"RMB","R","F","LMB","Mouse","Tab"})assert((find(text).colour&0xffffff)==0xffffff);
  for(auto& text:ImGui::dl.texts)assert(text.at.x>=0&&text.at.x<width&&text.at.y<ImGui::io.DisplaySize.y);
 }
 // Clear the old device's fading contextual shoulder row immediately.
 ObserveInputDevice(&mouseMove);ImGui::dl.texts.clear();DrawPromptBar();assert(!has("LB")&&!has("RB")&&!has("B")&&has("RMB"));
 assert(!NavigationRecorder::PromptGamepad());
 for(bool pad:{false,true}){
  ObserveInputDevice(pad?&padDown:&mouseDown);OuroborosParty::follower=true;ImGui::dl.texts.clear();DrawPromptBar();
  assert((find("Drop").colour>>24)<120);assert((find("Select follower").colour>>24)==255);
  assert(has("Move cursor")&&has("Exit"));assert(has("Y")==pad&&has("R")!=pad);
 }OuroborosParty::follower=false;
 Grid::holding=true;ImGui::dl.texts.clear();DrawPromptBar();assert(has("Cancel placement")&&has("Place"));assert((find("Drop").colour>>24)<120);Grid::holding=false;
 g_padLabel[0]="B";g_padCancelLabel="A";ObserveInputDevice(&padDown);ImGui::dl.texts.clear();DrawPromptBar();
 assert(std::string(GamepadKeyLabel(Act::kPrimary))=="B"&&std::string(KeyboardKeyLabel(Act::kPrimary))=="LMB");
 assert((find("B").colour&0xffffff)==IM_COL32(0xee,0x50,0x56,0));
 ObserveInputDevice(&keyboardDown);ImGui::dl.texts.clear();DrawPromptBar();assert(!has("B")&&!has("A")&&has("LMB")&&has("Tab"));
 OuroborosMenuTabs::page=OuroborosMenuTabs::Page::kSpells;ImGui::dl.texts.clear();DrawPromptBar();assert(!has("Equip / unequip"));
 // Outside inventory the existing navigation policy remains unchanged, and
 // querying its connection fallback must not mutate the inventory observer.
 UIRoot::live=false;NavigationRecorder::promptDevice=-1;assert(NavigationRecorder::PromptGamepad());assert(!g_padActive);
 NavigationRecorder::promptDevice=0;assert(!NavigationRecorder::PromptGamepad());
 std::cout<<"Production input observer/handlers/footer: exclusive active device, remap colours, three widths, follower/holding states, stale contextual fade, dead-zone noise, zero/release/repeat events, consumed right stick and synthetic ImGui isolation passed.\n";
}
'''
# Wiring guards exercise the integration failure modes that function-level
# recorders cannot reproduce without the Windows/game input dispatch loop.
main=(ROOT/'native/GridInventory/src/main.cpp').read_text()
sink=main[main.index('class InputSink :'):]
assert sink.index('UIRoot::ObserveInputDevice(e)')<sink.index('OuroborosMenuController::OwnsButton(b)')
assert sink.index('UIRoot::ObserveInputDevice(e)')<sink.index('OuroborosPlayerView::OnThumbstick(')
assert 'UIRoot::NoteMouseInput()' not in sink
poll=block(source,'void MouseHandler()')
assert 'IsGamepadEnabled' not in poll and 'MarkPadActive(' not in poll and 'g_padActive.store(' not in poll
translation=block(source,'void TranslatePadButtons()')
assert 'AddMouseButtonEvent' in translation and 'NoteMouseInput' not in translation and 'ObserveInputDevice' not in translation
with tempfile.TemporaryDirectory() as temp:
    p=Path(temp);(p/'test.cpp').write_text(stub)
    subprocess.run(['g++','-std=c++20','-Wall','-Wextra','-Wno-missing-field-initializers','-I',str(ROOT/'native/GridInventory/src'),str(p/'test.cpp'),'-o',str(p/'test')],check=True)
    subprocess.run([str(p/'test')],check=True)
