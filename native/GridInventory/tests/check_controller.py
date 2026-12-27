"""Compile the shipped pad translator against a small input-event recorder.
This checks gestures and modal transitions; it does not emulate Skyrim hardware.
"""
from pathlib import Path
import subprocess,tempfile
src=(Path(__file__).parents[1]/'src/ui/UIRoot.cpp').read_text()
def block(needle):
 a=src.index(needle);b=src.index('{',a);depth=1;p=b+1
 # C++ comments/strings don't contain unmatched braces in these two blocks.
 while depth:
  depth+=(src[p]=='{')-(src[p]=='}');p+=1
 return src[a:p]
enum=block('enum PadAction')+';'
translator=block('void TranslatePadButtons()')
bindings=block('std::uint32_t ActionForButton(')+block('void ResolvePadLabels()')
stub=r'''
#include <atomic>
#include <cstdint>
#include <algorithm>
#include <iterator>
#include <vector>
#include <utility>
#include <cassert>
#include <iostream>
#include <string_view>
#include <map>
enum ImGuiKey {ImGuiKey_GamepadDpadDown,ImGuiKey_GamepadDpadLeft,ImGuiKey_GamepadDpadRight,ImGuiKey_GamepadDpadUp,ImGuiKey_GamepadFaceDown,ImGuiKey_Enter,ImGuiKey_M,ImGuiKey_R,ImGuiKey_F,ImGuiKey_C,ImGuiKey_A,ImGuiKey_D,ImGuiKey_T,ImGuiKey_Q,ImGuiKey_LeftArrow,ImGuiKey_RightArrow,ImGuiKey_UpArrow,ImGuiKey_DownArrow,ImGuiMod_Shift,ImGuiKey_LeftShift};
struct IO {bool WantTextInput=false;float DeltaTime=1.f/60;std::vector<std::pair<int,bool>> events;
 void AddKeyEvent(int k,bool down){events.emplace_back(k,down);}void AddMouseButtonEvent(int b,bool down){events.emplace_back(100+b,down);}};
namespace ImGui{IO io;IO& GetIO(){return io;}}
namespace Grid{bool holding=false;bool IsHolding(){return holding;}bool pouch=false,trash=false;bool IsPouchOpen(){return pouch;}bool IsTrashConfirmOpen(){return trash;}float CellPx(){return 42.75f;}bool statsFocused=false;bool PadStatsFocused(){return statsFocused;}}
namespace LootBarter{bool slider=false,confirm=false;bool SliderActive(){return slider;}bool ConfirmActive(){return confirm;}}
namespace Equip{bool popup=false;bool IsPopupOpen(){return popup;}}
namespace Theme{inline bool ouroboros=false;bool IsOuroborosLayout(){return ouroboros;}}
namespace OuroborosMenuTabs{enum class Page{kBackpack,kSpells,kEffects,kSkills,kMap};inline Page page=Page::kBackpack;Page CurrentPage(){return page;}}
namespace OuroborosPages{inline bool spellFocus=false;inline int spellRow=0;bool MagicSchoolsFocused(){return !spellFocus;}bool MagicSpellsFocused(){return spellFocus;}void EnterMagicSpells(){spellFocus=true;}void StepMagicSelection(int d){spellRow+=d;}inline bool popup=false;inline int skill=0,magic=0;inline unsigned hands=0;bool PerkConfirmationOpen(){return popup;}void RequestEquipSelected(bool left){hands|=left?1:2;}void StepMagicTab(int d){magic+=d;}void StepSkill(int d){skill+=d;}}
bool TransitionBusy(){return false;}

std::atomic<std::uint32_t> g_padHeld{0};std::uint32_t g_padPrev=0;
float g_padNudgeX=0,g_padNudgeY=0;
constexpr float kPadRepeatDelay=.34f,kPadRepeatRate=.09f;
int tab=0;void StepTab(int dir){tab+=dir;}
const char* g_padCancelLabel="B";const char* g_padLabel[12]{};bool g_padLabelReady=false;
namespace RE {
 enum class INPUT_DEVICE{kGamepad};
 struct BSFixedString{const char* value;const char* c_str()const{return value;}};
 struct BSWin32GamepadDevice{struct Keys{enum:unsigned {kUp=1,kDown=2,kLeft=4,kRight=8,kStart=16,kBack=32,kLeftThumb=64,kRightThumb=128,kLeftShoulder=256,kRightShoulder=512,kA=4096,kB=8192,kX=16384,kY=32768,kLeftTrigger=9,kRightTrigger=10};};};
 struct UserEvents {
  enum class INPUT_CONTEXT_ID{kItemMenu,kMenuMode,kInventory};
  BSFixedString accept{"Accept"},cancel{"Cancel"},equip{"Equip"},xButton{"XButton"},yButton{"YButton"},dropItem{"Drop"},takeAll{"TakeAll"},left{"Left"},right{"Right"},up{"Up"},down{"Down"};
  static UserEvents* GetSingleton(){static UserEvents e;return &e;}
 };
 struct ControlMap {
  std::map<std::pair<unsigned,UserEvents::INPUT_CONTEXT_ID>,std::string_view> mappings;
  std::string_view GetUserEventName(unsigned button,INPUT_DEVICE,UserEvents::INPUT_CONTEXT_ID context){return mappings[{button,context}];}
  static ControlMap* GetSingleton(){static ControlMap m;return &m;}
 };
}


#include "ui/OuroborosFocusModel.h"
using namespace FUI;
namespace LootBarter{enum class Mode{kNormal,kLoot};Mode mode=Mode::kNormal;Mode CurrentMode(){return mode;}bool IsPopupOpen(){return slider||confirm;}}
namespace Grid{int x=0,y=0;void StepPadFocus(int dx,int dy){x+=dx;y+=dy;}}
namespace OuroborosParty{struct Party{struct Actor{unsigned id=100;}actor;};Party instance;int step=0;void Step(int dir){step+=dir;}Party* Read(){return &instance;}}
namespace OuroborosPlayerView{int poses=0;void CyclePose(){++poses;}}
namespace OuroborosSpellArchiveUI{bool IsConfirmationOpen(){return false;}}
namespace Equip{unsigned stripped=0;void RequestUndress(unsigned id){stripped=id;}}
namespace OuroborosItemTooltip{bool details=false;int captures=0;bool DetailsOpen(){return details;}void CaptureForActions(){++captures;}}
bool modal=false,g_statsOpen=false;bool ReferenceModal34(){return modal||OuroborosItemTooltip::DetailsOpen();}bool IsInspectOpen(){return false;}bool g_actions34=false;
bool HasBlockingWindow(bool includeStats){return ReferenceModal34()||(includeStats&&g_statsOpen);}

'''
main=r'''
void press(unsigned mask){g_padHeld=mask;TranslatePadButtons();}
bool has(int key,bool down){return std::find(ImGui::io.events.begin(),ImGui::io.events.end(),std::pair{key,down})!=ImGui::io.events.end();}
void clear(){ImGui::io.events.clear();}
void fire(unsigned raw){ImGui::io.events.clear();press(ActionForButton(raw));press(0);}
void detailsControls(){using K=RE::BSWin32GamepadDevice::Keys;using P=OuroborosMenuTabs::Page;
 Theme::ouroboros=true;LootBarter::mode=LootBarter::Mode::kNormal;OuroborosMenuTabs::page=P::kBackpack;
 modal=false;Equip::popup=false;g_statsOpen=false;g_actions34=false;press(0);clear();
 const int captures=OuroborosItemTooltip::captures;fire(K::kBack);
 assert(g_actions34&&OuroborosItemTooltip::captures==captures+1);g_actions34=false;
 OuroborosItemTooltip::details=true;clear();
 const auto held=ActionForButton(K::kA)|ActionForButton(K::kDown);
 const int oldX=Grid::x,oldY=Grid::y,oldParty=OuroborosParty::step,oldTab=tab;
 press(held);assert(has(ImGuiKey_Enter,true)&&has(ImGuiKey_DownArrow,true));
 assert(!has(100,true)&&!has(101,true)&&Grid::x==oldX&&Grid::y==oldY);
 press(held|kActPartyNext|kActTabNext);assert(OuroborosParty::step==oldParty&&tab==oldTab);
 press(held);clear();
 // Native B closes the layer upstream while Accept/D-pad can remain held.
 // The old key destination must release without clicking or moving the board.
 OuroborosItemTooltip::details=false;press(held);
 assert(has(ImGuiKey_Enter,false)&&has(ImGuiKey_DownArrow,false));
 assert(!has(100,true)&&!has(101,true)&&Grid::x==oldX&&Grid::y==oldY);
 press(0);fire(K::kDown);assert(Grid::y==oldY+1);
 // Item Actions uses ImGui gamepad navigation; Details uses keyboard arrows.
 modal=true;clear();const auto actionHeld=kActSecondary|kActNudgeR;press(actionHeld);
 assert(has(ImGuiKey_GamepadFaceDown,true)&&has(ImGuiKey_GamepadDpadRight,true));
 modal=false;OuroborosItemTooltip::details=true;clear();press(actionHeld);
 assert(has(ImGuiKey_GamepadFaceDown,false)&&has(ImGuiKey_GamepadDpadRight,false));
 assert(!has(ImGuiKey_Enter,true));press(0);fire(K::kRight);
 assert(has(ImGuiKey_RightArrow,true)&&has(ImGuiKey_RightArrow,false));
 OuroborosItemTooltip::details=false;press(0);
 OuroborosMenuTabs::page=P::kSkills;fire(K::kY);assert(has(ImGuiKey_F,true)&&has(ImGuiKey_F,false));
}
void referenceControls(){using K=RE::BSWin32GamepadDevice::Keys;using P=OuroborosMenuTabs::Page;
 LootBarter::mode=LootBarter::Mode::kNormal;OuroborosPages::popup=false;tab=0;OuroborosPages::skill=0;
 Theme::ouroboros=true;OuroborosMenuTabs::page=P::kBackpack;
 assert(ActionForButton(K::kB)==0); // Cancel is handled upstream by the native input owner.
 assert(ActionForButton(K::kA)==kActSecondary&&ActionForButton(K::kX)==kActPrimary);
 fire(K::kA);assert(has(101,true)&&has(101,false));fire(K::kX);assert(has(100,true)&&has(100,false));
 fire(K::kY);assert(has(ImGuiKey_F,true)&&has(ImGuiKey_F,false));fire(K::kBack);assert(g_actions34);
 fire(K::kLeftThumb);assert(Equip::stripped==100);fire(K::kRightThumb);assert(OuroborosPlayerView::poses==1);
 fire(K::kRightTrigger);assert(OuroborosParty::step==1);fire(K::kLeftTrigger);assert(OuroborosParty::step==0);
 fire(K::kRightShoulder);assert(tab==1);fire(K::kLeftShoulder);assert(tab==0);
 fire(K::kRight);fire(K::kDown);assert(Grid::x==1&&Grid::y==1);fire(K::kUp);fire(K::kLeft);assert(Grid::x==0&&Grid::y==0);
 press(ActionForButton(K::kRight));for(int i=0;i<28;i++)press(ActionForButton(K::kRight));press(0);assert(Grid::x>1);
 modal=true;Equip::popup=true;fire(K::kA);assert(has(ImGuiKey_Enter,true)&&has(ImGuiKey_Enter,false)&&!has(101,true));
 fire(K::kRightShoulder);assert(tab==0);modal=false;Equip::popup=false;
 OuroborosMenuTabs::page=P::kSpells;
 assert(ActionForButton(K::kLeftTrigger)==0&&ActionForButton(K::kRightTrigger)==0);
 fire(K::kDown);assert(OuroborosPages::magic==1);fire(K::kUp);assert(OuroborosPages::magic==0);
 fire(K::kLeft);fire(K::kRight);assert(OuroborosPages::magic==0);
 fire(K::kA);assert(OuroborosPages::MagicSpellsFocused());
 fire(K::kLeftTrigger);assert(OuroborosPages::hands==1);
 fire(K::kRightTrigger);assert(OuroborosPages::hands==3);
 fire(K::kDown);assert(OuroborosPages::spellRow==1&&OuroborosPages::magic==0);
 fire(K::kUp);assert(OuroborosPages::spellRow==0);
 OuroborosMenuTabs::page=P::kSkills;fire(K::kA);assert(has(ImGuiKey_Enter,true));fire(K::kRightTrigger);assert(OuroborosPages::skill==0); // Perk carousel input is owned by its native route.
}
int main(){
 using K=RE::BSWin32GamepadDevice::Keys;using C=RE::UserEvents::INPUT_CONTEXT_ID;
 auto& map=RE::ControlMap::GetSingleton()->mappings;
 map[{K::kA,C::kMenuMode}]="Accept";map[{K::kB,C::kMenuMode}]="Cancel";
 ResolvePadLabels();assert(g_padLabelReady);assert(std::string_view(g_padLabel[0])=="A");assert(std::string_view(g_padCancelLabel)=="B");
 assert(FUI::ControllerPrompts::Colour(g_padLabel[0],true)==0x64D666);
 map[{K::kA,C::kMenuMode}]="Cancel";map[{K::kB,C::kMenuMode}]="Accept";
 ResolvePadLabels();assert(std::string_view(g_padLabel[0])=="B");assert(std::string_view(g_padCancelLabel)=="A");assert(ActionForButton(K::kA)==0);
 assert(FUI::ControllerPrompts::Colour(g_padLabel[0],true)==0xEE5056);
 assert(std::string_view(g_padLabel[3])=="Back"&&std::string_view(g_padLabel[4])=="RS");
 assert(std::string_view(g_padLabel[6])=="LT"&&std::string_view(g_padLabel[7])=="RT");
 assert(std::string_view(g_padLabel[10])=="LB"&&std::string_view(g_padLabel[11])=="RB");
 Grid::holding=true;assert(ActionForButton(K::kLeftTrigger)==kActRotL&&ActionForButton(K::kRightTrigger)==kActRotR);Grid::holding=false;
 assert(ActionForButton(K::kLeftTrigger)==kActRecharge&&ActionForButton(K::kRightTrigger)==kActSplit);
 press(kActPrimary);assert(has(100,true));press(0);assert(has(100,false));clear();
 Grid::pouch=true;press(kActPrimary);assert(has(ImGuiKey_Enter,true));assert(!has(100,true));
 Grid::pouch=false;press(0);assert(has(ImGuiKey_Enter,false));assert(!has(100,false));clear();
 LootBarter::slider=true;press(kActDrop|kActNudgeR);assert(has(ImGuiKey_M,true));assert(has(ImGuiKey_RightArrow,true));
 assert(g_padNudgeX==0);press(0);LootBarter::slider=false;clear();
 press(kActNudgeR);assert(g_padNudgeX==42.75f);for(int i=0;i<30;++i)press(kActNudgeR);assert(g_padNudgeX>42.75f);press(0);clear();
 press(kActRotL|kActRotR);assert(has(ImGuiKey_A,true)&&has(ImGuiKey_D,true));press(0);clear();
 press(kActTabNext);press(0);assert(tab==1);Equip::popup=true;press(kActTabNext);press(0);assert(tab==1);Equip::popup=false;
 press(kActFavorite|kActInspect|kActRecharge|kActSwapSide);assert(has(ImGuiKey_F,true)&&has(ImGuiKey_C,true)&&has(ImGuiKey_T,true)&&has(ImGuiKey_Q,true));press(0);
 // Non-inventory contexts still use the remapped controls.
 LootBarter::mode=LootBarter::Mode::kLoot;Theme::ouroboros=true;OuroborosMenuTabs::page=OuroborosMenuTabs::Page::kSkills;
 assert(ActionForButton(K::kLeftTrigger)==kActMagicPrev&&ActionForButton(K::kRightTrigger)==kActMagicNext);
 assert(ActionForButton(K::kB)==kActPrimary&&ActionForButton(K::kA)==0&&ActionForButton(K::kUp)==kActNudgeU);
 press(0);clear();const float oldX=g_padNudgeX,oldY=g_padNudgeY;
 press(kActNudgeR|kActNudgeU|kActPrimary);assert(has(ImGuiKey_RightArrow,true)&&has(ImGuiKey_UpArrow,true)&&has(ImGuiKey_Enter,true));
 assert(g_padNudgeX==oldX&&g_padNudgeY==oldY&&!has(100,true));
 OuroborosMenuTabs::page=OuroborosMenuTabs::Page::kBackpack;press(0);
 assert(has(ImGuiKey_UpArrow,false)&&has(ImGuiKey_Enter,false));clear();
 OuroborosMenuTabs::page=OuroborosMenuTabs::Page::kSkills;
 press(kActMagicNext);press(0);assert(OuroborosPages::skill==0); // Perk carousel input is owned by its native route.
 OuroborosPages::popup=true;press(kActMagicNext|kActTabNext);press(0);assert(OuroborosPages::skill==0&&tab==1);
 referenceControls();detailsControls();
 std::cout<<"Current reference layout and legacy remapped bindings, colours, cancel ownership and pad events: clicks, modal pouch, slider, releases, d-pad repeat, rotation, tabs, action shortcuts, Full Details capture/navigation, held-button modal handoff and Skills Fit Tree passed.\n";
}
'''
with tempfile.TemporaryDirectory() as tmp:
 p=Path(tmp);(p/'test.cpp').write_text('#include "ui/ControllerPrompts.h"\n'+stub+enum+bindings+translator+main)
 subprocess.run(['g++','-std=c++20','-Wall','-Wextra','-Werror','-I',str(Path(__file__).parents[1]/'src'),str(p/'test.cpp'),'-o',str(p/'test')],check=True)
 subprocess.run([str(p/'test')],check=True)
