#!/usr/bin/env python3
"""Compile the actual GFx key relay and mapping against a boolean-key recorder.

The recorder models idempotent ImGui key states and explicit repeat ticks. It is
not the Windows message loop or the full ImGui event scheduler. The test does
not launch Skyrim and does not replace production key constants/mapping logic.
"""
from pathlib import Path
import hashlib
import json
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT/'native/GridInventory/src/ui/GridMenu.cpp'
TOOLTIP = ROOT/'native/GridInventory/src/ui/OuroborosItemTooltip.cpp'
source = SOURCE.read_text()


def function(signature):
    first = source.index(signature)
    end = source.index('{', first) + 1
    depth = 1
    while depth:
        depth += (source[end] == '{') - (source[end] == '}')
        end += 1
    return source[first:end]


handler = function('void GridInventoryMenu::OnKeyEvent(')
mapping = function('ImGuiKey GridInventoryMenu::GFxKeyToImGuiKey(')
table = re.search(r'struct\s*\{\s*RE::GFxKey::Code gfxCode;.*?\} GFxCodeToImGuiKeyTable\[\] = \{.*?\n    \};', source, re.S).group()
# Preserve the actual table and conversion function. Fixture-only numeric IDs
# identify SDK/ImGui enum tokens; no numeric Windows virtual-key contract is
# asserted. Range constants are isolated so PageUp/Down use the actual table.
gfx_names = sorted(set(re.findall(r'RE::GFxKey::(k\w+)', table)))
gfx_enum = ','.join(f'{name}={100+i}' for i, name in enumerate(gfx_names))
gfx_enum += ',kA=1000,kZ=1025,kF1=2000,kF15=2014,kNum0=3000,kNum9=3009,kKP_0=4000,kKP_9=4009'
imgui_names = sorted(set(re.findall(r'ImGui(?:Key|Mod)_\w+', table+mapping+handler)))
imgui_ids = '\n'.join(f'constexpr ImGuiKey {name}={i};' for i, name in enumerate(imgui_names))
page_consumers = '\n'.join(line.strip() for line in TOOLTIP.read_text().splitlines()
                          if 'if(ImGui::IsKeyPressed(ImGuiKey_Page' in line and 'state.queuedWheel' in line)
assert page_consumers.count('state.queuedWheel') == 2, 'Expected the actual two Full Details page-key consumers'
fixture = r'''
#include <algorithm>
#include <cassert>
#include <cmath>
#include <iostream>
#include <map>
#include <set>
#include <utility>
#include <vector>
using ImGuiKey=int;
IMGUI_IDS
namespace RE {
namespace GFxKey {enum Code {GFX_ENUM};}
struct GFxEvent {unsigned eventType=0;};
struct GFxKeyEvent:GFxEvent {GFxKey::Code keyCode{};};
}
constexpr int VK_LEFT=1,VK_RIGHT=2,VK_UP=3,VK_DOWN=4;
short GetAsyncKeyState(int){return short(0x8000);}
struct InputRecorder {
 std::map<ImGuiKey,bool> down;
 std::set<ImGuiKey> pressed,repeating;
 std::vector<std::pair<ImGuiKey,bool>> queued,delivered;
 unsigned edges=0;
 void AddKeyEvent(ImGuiKey key,bool value){queued.push_back({key,value});delivered.push_back({key,value});}
 void Frame(){pressed.clear();repeating.clear();for(auto [key,value]:queued){if(value&&!down[key]){pressed.insert(key);++edges;}down[key]=value;}queued.clear();}
 bool IsPressed(ImGuiKey key,bool repeat)const{return pressed.contains(key)||(repeat&&repeating.contains(key));}
 void Repeat(ImGuiKey key){assert(down[key]);repeating.insert(key);}
};
namespace ImGui {InputRecorder io;InputRecorder& GetIO(){return io;}bool IsKeyPressed(ImGuiKey key,bool repeat){return io.IsPressed(key,repeat);}}
namespace FUI {
namespace Theme {bool reference=false;bool IsOuroborosLayout(){return reference;}}
namespace LootBarter {enum class Mode{kNormal,kLoot,kBarter,kSteal,kPickpocket};Mode mode=Mode::kNormal;Mode CurrentMode(){return mode;}}
namespace OuroborosItemTooltip {bool details=false;bool DetailsOpen(){return details;}}
namespace UIRoot {
 bool textInput=false;std::vector<std::pair<float,float>> wheel;
 bool IsTextInputActive(){return textInput;}
 void AddScrollEvent(float x,float y){wheel.push_back({x,y});}
}
struct GridInventoryMenu {
 void OnKeyEvent(RE::GFxEvent*,bool);
 static ImGuiKey GFxKeyToImGuiKey(RE::GFxKey::Code);
};
}
namespace {
TABLE
}
namespace FUI {
MAPPING
HANDLER
}
struct {float queuedWheel=0;} state;
void ConsumeDetails(){
PAGE_CONSUMERS
}
using namespace FUI;
GridInventoryMenu menu;
void Reset(bool reference,LootBarter::Mode mode,bool details=false){ImGui::io={};UIRoot::wheel.clear();UIRoot::textInput=false;Theme::reference=reference;LootBarter::mode=mode;OuroborosItemTooltip::details=details;state={};}
void Gfx(RE::GFxKey::Code key,bool down){RE::GFxKeyEvent event;event.keyCode=key;menu.OnKeyEvent(&event,down);}
void WindowKey(ImGuiKey key,bool down){ImGui::GetIO().AddKeyEvent(key,down);}
void Both(RE::GFxKey::Code gfx,ImGuiKey key,bool down,bool gfxFirst){if(gfxFirst){Gfx(gfx,down);WindowKey(key,down);}else{WindowKey(key,down);Gfx(gfx,down);}}
void NoWheel(){assert(UIRoot::wheel.empty());}
int main(){
 unsigned cases=0;
 const std::pair<RE::GFxKey::Code,ImGuiKey> keys[]={{RE::GFxKey::kPageUp,ImGuiKey_PageUp},{RE::GFxKey::kPageDown,ImGuiKey_PageDown}};
 for(const auto [gfx,key]:keys){
  assert(menu.GFxKeyToImGuiKey(gfx)==key);
  const float direction=key==ImGuiKey_PageUp?1.f:-1.f;
  // Real key state is the only path for normal Ouroboros inventory and for
  // Full Details in a container, irrespective of the surrounding layout.
  for(const auto mode:{LootBarter::Mode::kNormal,LootBarter::Mode::kLoot,LootBarter::Mode::kBarter})for(bool reference:{false,true})for(bool details:{false,true}){
   Reset(reference,mode,details);const bool keyed=details||reference;
   Gfx(gfx,true);ImGui::io.Frame();
   if(keyed){NoWheel();assert(ImGui::io.down[key]&&ImGui::io.pressed.contains(key)&&ImGui::io.edges==1);ConsumeDetails();assert(state.queuedWheel==4*direction);}
   else{assert(UIRoot::wheel.size()==1&&UIRoot::wheel[0].first==0&&UIRoot::wheel[0].second==direction);assert(!ImGui::io.down[key]&&ImGui::io.edges==0);}
   Gfx(gfx,false);ImGui::io.Frame();assert(!ImGui::io.down[key]);if(keyed)NoWheel();++cases;
  }
  // Both input roads delivering a press/repeat/release in either order must
  // produce one transition, with no GFx-generated wheel as a second action.
  for(bool gfxFirst:{false,true})for(bool details:{false,true}){
   Reset(true,details?LootBarter::Mode::kLoot:LootBarter::Mode::kNormal,details);
   Both(gfx,key,true,gfxFirst);ImGui::io.Frame();NoWheel();assert(ImGui::io.edges==1);ConsumeDetails();assert(state.queuedWheel==4*direction);
   for(unsigned repeat=0;repeat<5;++repeat){Both(gfx,key,true,!gfxFirst);ImGui::io.Frame();NoWheel();assert(ImGui::io.pressed.empty()&&ImGui::io.edges==1);const float before=state.queuedWheel;ConsumeDetails();assert(state.queuedWheel==before);}
   // One repeat tick belongs to the key owner, not the number of input roads.
   ImGui::io.Repeat(key);const float before=state.queuedWheel;ConsumeDetails();assert(state.queuedWheel==before+4*direction);NoWheel();
   Both(gfx,key,false,gfxFirst);ImGui::io.Frame();assert(!ImGui::io.down[key]&&ImGui::io.pressed.empty());NoWheel();
   Both(gfx,key,true,!gfxFirst);ImGui::io.Frame();assert(ImGui::io.edges==2);NoWheel();Both(gfx,key,false,!gfxFirst);ImGui::io.Frame();assert(!ImGui::io.down[key]);++cases;
  }
  // A release follows the press even if the destination changes while held.
  Reset(true,LootBarter::Mode::kNormal);Gfx(gfx,true);ImGui::io.Frame();assert(ImGui::io.down[key]);LootBarter::mode=LootBarter::Mode::kLoot;Gfx(gfx,false);ImGui::io.Frame();assert(!ImGui::io.down[key]);NoWheel();++cases;
  Reset(true,LootBarter::Mode::kLoot,true);Gfx(gfx,true);ImGui::io.Frame();assert(ImGui::io.down[key]);OuroborosItemTooltip::details=false;Gfx(gfx,false);ImGui::io.Frame();assert(!ImGui::io.down[key]);NoWheel();++cases;
  // Text fields receive a real Page key in the new key-owned routes too.
  Reset(true,LootBarter::Mode::kNormal);UIRoot::textInput=true;Gfx(gfx,true);ImGui::io.Frame();assert(ImGui::io.down[key]);NoWheel();Gfx(gfx,false);ImGui::io.Frame();assert(!ImGui::io.down[key]);++cases;
 }
 // Opposite Page keys remain independent, and release one cannot latch the other.
 for(bool gfxFirst:{false,true}){Reset(true,LootBarter::Mode::kLoot,true);Both(keys[0].first,keys[0].second,true,gfxFirst);Both(keys[1].first,keys[1].second,true,!gfxFirst);ImGui::io.Frame();assert(ImGui::io.edges==2);ConsumeDetails();assert(state.queuedWheel==0);NoWheel();Both(keys[0].first,keys[0].second,false,!gfxFirst);ImGui::io.Frame();assert(!ImGui::io.down[keys[0].second]&&ImGui::io.down[keys[1].second]);Both(keys[1].first,keys[1].second,false,gfxFirst);ImGui::io.Frame();assert(!ImGui::io.down[keys[1].second]);NoWheel();++cases;}
 // A non-Page navigation key is still forwarded by the existing mapping/path.
 Reset(false,LootBarter::Mode::kLoot);assert(menu.GFxKeyToImGuiKey(RE::GFxKey::kHome)==ImGuiKey_Home);Gfx(RE::GFxKey::kHome,true);ImGui::io.Frame();assert(ImGui::io.down[ImGuiKey_Home]);Gfx(RE::GFxKey::kHome,false);ImGui::io.Frame();assert(!ImGui::io.down[ImGuiKey_Home]);NoWheel();++cases;
 std::cout<<cases<<" actual GFx OnKeyEvent/mapping cases passed: real key forwarding with inert grids, preserved legacy wheel routes, container Full Details, duplicate-road order/repeats/releases, opposite Page keys and context-change releases.\n";
}
'''
for marker, value in [('IMGUI_IDS', imgui_ids), ('GFX_ENUM', gfx_enum), ('TABLE', table),
                      ('MAPPING', mapping), ('HANDLER', handler), ('PAGE_CONSUMERS', page_consumers)]:
    fixture = fixture.replace(marker, value)

with tempfile.TemporaryDirectory(prefix='grid-key-input-r79-') as temporary:
    directory = Path(temporary)
    cpp, binary = directory/'fixture.cpp', directory/'check'
    cpp.write_text(fixture)
    compiled = subprocess.run(['g++', '-std=c++23', '-O2', '-UNDEBUG', '-Werror=return-type', str(cpp), '-o', str(binary)], capture_output=True, text=True)
    if compiled.returncode:
        print(compiled.stderr, end='');compiled.check_returncode()
    checked = subprocess.run([str(binary)], capture_output=True, text=True)
    if checked.returncode:
        print(checked.stderr, end='');checked.check_returncode()
    print(checked.stdout, end='')

report = {
    'passed': True,
    'scope': 'Compiled actual GridInventoryMenu::OnKeyEvent, actual GFxCodeToImGuiKeyTable/converter, and the two actual Full Details Page-key consumer statements',
    'limitation': 'Fixture models idempotent ImGui boolean-key states and explicit repeat ticks; it does not execute the full ImGui scheduler, Windows WndProc, GFx SDK, or Skyrim runtime.',
    'sources': {str(p.relative_to(ROOT)): hashlib.sha256(p.read_bytes()).hexdigest() for p in [SOURCE, TOOLTIP, Path(__file__)]},
    'output': checked.stdout.strip(), 'windowsTested': False, 'skyrimTested': False,
}
destination = ROOT/'docs/qa-r79-gem-tooltip'
destination.mkdir(parents=True, exist_ok=True)
(destination/'grid-key-input-contract.json').write_text(json.dumps(report, indent=2)+'\n')
