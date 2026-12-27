"""Compile the production inventory fixed-grid drawing/storage functions with input recorders.

This verifies native source integration without claiming a Windows DLL build or
game rendering. Item drawing is recorded; production viewport and popup control
functions are extracted verbatim from Grid.cpp and compiled, not reimplemented.
"""
from pathlib import Path
import hashlib
import json
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'native/GridInventory/src/ui/Grid.cpp'
source = SOURCE.read_text()


def function(signature):
    start = source.index(signature)
    end = source.index('{', start) + 1
    depth = 1
    while depth:
        depth += (source[end] == '{') - (source[end] == '}')
        end += 1
    return source[start:end]


production = '\n'.join(function(name) for name in (
    'void PublishPadBoard(', 'void PublishPadEquipment(', 'bool CloseSpecialStorage(',
    'void StepPadFocus(', 'static int PlacedRows(', 'static void DrawBoardScrollbar(',
    'static void DrawBoard(', 'void DrawForged('))

party_source=(ROOT/'native/GridInventory/src/game/OuroborosParty.cpp').read_text()
party_start=party_source.index('void DrawInventory(');party_end=party_source.index('{',party_start)+1;depth=1
while depth:
    depth+=(party_source[party_end]=='{')-(party_source[party_end]=='}');party_end+=1
party_production=party_source[party_start:party_end]

fixture = r'''
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosInventoryViewport.h"
#include "game/OuroborosPartyRules.h"
#include <atomic>
#include <cassert>
#include <cmath>
#include <cfloat>
#include <cstring>
#include <iostream>
#include <string>
#include <vector>
#include <set>
#include <cstdint>
using ImU32=unsigned;
#define IM_COL32(R,G,B,A) (ImU32(R)|(ImU32(G)<<8)|(ImU32(B)<<16)|(ImU32(A)<<24))
struct ImVec2{float x{},y{};};
constexpr int ImGuiChildFlags_None=0,ImGuiWindowFlags_NoScrollbar=1,ImGuiWindowFlags_NoScrollWithMouse=2,ImGuiWindowFlags_NoInputs=4;
constexpr int ImGuiKey_PageUp=1,ImGuiKey_PageDown=2;
constexpr int ImGuiMouseButton_Left=0,ImGuiMouseButton_Right=1,ImGuiPopupFlags_AnyPopupId=1;
struct ImFont{ImVec2 CalcTextSizeA(float size,float,float,const char* text){return {float(std::strlen(text))*size*.5f,size};}};
struct ImDrawList{
 int fills{},clips{};
 void PushClipRect(ImVec2,ImVec2,bool){++clips;}void PopClipRect(){assert(clips>0);--clips;}
 void AddRectFilled(ImVec2 lo,ImVec2 hi,ImU32,float=0){assert(lo.x<hi.x&&lo.y<hi.y);++fills;}
 void AddRect(ImVec2,ImVec2,ImU32,float=0,int=0,float=1){}
 void AddLine(ImVec2,ImVec2,ImU32,float=1){}
 void AddText(ImFont*,float,ImVec2,ImU32,const char*){}
};
namespace RE{struct Actor{};struct TESForm{template<class T>static T* LookupByID(int){return nullptr;}};}
namespace ImGui{
 struct IO{ImVec2 MousePos{-1000,-1000},DisplaySize{1920,1080};float MouseWheel{};bool WantTextInput=false;}io;
 struct Window{ImVec2 Scroll{};int flags{};}window;
 std::vector<Window> stack;ImVec2 cursor{};ImDrawList draw;
 bool click{},drag{},active{};std::string clickId;std::vector<std::string> children,buttons;
 IO& GetIO(){return io;}ImDrawList* GetWindowDrawList(){return &draw;}Window* GetCurrentWindow(){return &window;}
 void SetCursorScreenPos(ImVec2 p){cursor=p;}ImVec2 GetCursorScreenPos(){return cursor;}
 void SetScrollY(float value){window.Scroll.y=value;}
 bool BeginChild(const char* name,ImVec2,int,int flags){children.emplace_back(name);stack.push_back(window);window={};window.flags=flags;return true;}
 void EndChild(){assert(!stack.empty());window=stack.back();stack.pop_back();}
 bool IsItemHovered(){return false;}bool IsItemFocused(){return false;}
 bool IsMouseClicked(int){return click;}bool IsMouseDown(int){return drag;}
 bool IsPopupOpen(const char*,int){return false;}bool IsItemActive(){return active;}
 int key=0;void BeginDisabled(bool){}void EndDisabled(){}bool IsKeyPressed(int k,bool){return key==k;}
 void PushID(int){}void PopID(){}
 bool InvisibleButton(const char* id,ImVec2){buttons.emplace_back(id);active=drag&&std::string(id)=="##inventoryScrollbar";return clickId==id;}
 void Reset(){io={};cursor={};window={};stack.clear();draw={};click=drag=active=false;clickId.clear();children.clear();buttons.clear();}
}
namespace FUI {
namespace UIRoot{bool pad=false;ImFont font;bool GamepadInputActive(){return pad;}bool HasBlockingWindow(){return false;}ImFont* ReferenceFont(){return &font;}}
namespace LootBarter{enum class Mode{kNormal};Mode CurrentMode(){return Mode::kNormal;}}
namespace Theme{
 struct Settings{bool engravedCells=false;}settings;
 bool IsOuroborosLayout(){return true;}float Scale(){return 1;}bool OuroborosAutoFit(){return false;}
 const Settings& S(){return settings;}ImU32 Acc(float){return 0xffffffffu;}
 void RasterReliefFrame(ImDrawList*,ImVec2,ImVec2,float){}
}
namespace OuroborosCatalogue{constexpr int All=0;bool Matches(int,int){return true;}}
namespace OuroborosNordicFrame71{int frames=0;void Paint(ImDrawList*,OuroborosLayout::Rect,float,float){++frames;}}
namespace OuroborosConceptInventory62{void Material(ImDrawList*,const OuroborosLayout::Layout&,OuroborosLayout::Rect){}}
namespace OuroborosForged{
 int headings=0,picked=0;std::string artwork;int Category(void*){return 0;}
 template<class Mask,class Paint>void PaintInFootprint(ImDrawList*,bool,int,int,ImVec2,ImVec2,Mask,Paint paint){paint();}
 void BoxText(ImDrawList*,OuroborosLayout::Rect,const char*,float){}
 void Filters(const OuroborosLayout::Layout&,int& selected,bool){selected=0;}
 bool Image(ImDrawList*,const char* path,OuroborosLayout::Rect,bool){artwork=path;return true;}
 bool Button(OuroborosLayout::Rect r,const char* id,const char*){ImGui::SetCursorScreenPos({r.x,r.y});return ImGui::InvisibleButton(id,{r.w,r.h});}
 int StorageHeadings(const OuroborosLayout::Layout&,int){++headings;return picked;}
}
namespace OuroborosItemFrame{
 void Rect(ImDrawList*,ImVec2,ImVec2,void*,bool,bool){}
 template<class Mask>void Paint(ImDrawList*,ImVec2,int,int,float,float,void*,bool,bool,Mask){}
}
namespace Grid{
 enum class Tab{kMain,kQuest,kKeys};
 struct Item{int col{},row{};bool overflow{};struct{int w{1},h{1};}mask;void* obj{};};
 struct View{int cols{14},rows{11};std::vector<int>items;int firstRow=0,pageRows=0;};
 std::vector<Item>items;std::vector<View>g_views{{17,9,{}},{6,3,{}},{6,3,{}}};
 const Item* ItemAt(int i){return i>=0&&i<int(items.size())?&items[i]:nullptr;}
 const View* ViewOfTab(int i){return i>=0&&i<int(g_views.size())?&g_views[i]:nullptr;}
 std::atomic<int>g_activeTab{0};bool g_held=false,g_playerBoardHovered=false;
 std::array<OuroborosFocusModel::Grid,3>padFocus{};
 std::array<OuroborosFocusModel::Surface,3>padSurface{};
 std::array<OuroborosFocusModel::Box,14>padEquipment{};
 std::array<float,3>boardWheelRemainder{};
 OuroborosInventoryViewport::Storage specialStorage{};
 int padEquipmentIndex=-1,visibleSpecialTab=1,backpackCategory=0,owned=77;
 bool sideboardsVisible=true,companionBoard=false;float fittedBoardCell=0;
 Tab ActiveTab(){return Tab(g_activeTab.load());}void SetActiveTab(Tab tab){g_activeTab=int(tab);}
 int BaseRows(){return 9;}int BoardOwnedCells(){return owned;}
 float CellPx(){return fittedBoardCell>0?fittedBoardCell:20;}
 void FitBoardCell(float w,float h,int columns,int visible){fittedBoardCell=std::min(w/columns,h/visible);}
 void RotateHeldItem(){}
 enum class ExtraScope{kUnit};
 void DrawItemTooltip(void*,int,int,ExtraScope,int,int,bool,RE::Actor*){}
 void DrawBoardGround(ImDrawList*,ImVec2,int,int,const OuroborosLayout::Rect*){}
 void DrawCellLattice(ImDrawList*,ImVec2,int,int){}
 void ResetPadFocus(){padFocus={};padSurface={};padEquipment={};padEquipmentIndex=-1;sideboardsVisible=false;SetActiveTab(Tab::kMain);}

 struct Draw{int tab,flags,rows;float cell,offset;int first,pageRows,cols;float scroll;std::vector<int>items;};std::vector<Draw>draws;
 void DrawGridView(View& view,int index,int,const OuroborosLayout::Rect*){draws.push_back({index,ImGui::window.flags,view.rows,CellPx(),ImGui::cursor.y,view.firstRow,view.pageRows,view.cols,ImGui::window.Scroll.y,view.items});}
'''+production+r'''
void Reset(){ImGui::Reset();UIRoot::pad=false;items.clear();g_views={{17,9,{}},{6,3,{}},{6,3,{}}};g_activeTab=0;g_held=false;owned=77;
 padFocus={};padSurface={};padEquipment={};boardWheelRemainder={};specialStorage={};padEquipmentIndex=-1;visibleSpecialTab=1;draws.clear();
 ImGui::key=0;OuroborosForged::headings=OuroborosNordicFrame71::frames=0;OuroborosForged::picked=0;}
}
namespace OuroborosParty{
 struct Member{int id=1;};
 struct Item{OuroborosPartyRules::Placement place;OuroborosPartyRules::Tile tile;std::string name;void* object{};int count=1,unit=0;bool glow=false;};
 struct Snapshot{Member actor;std::vector<Item>items;};
 int displayed=0;std::vector<std::pair<void*,OuroborosLayout::Rect>>painted;
 void Label(ImDrawList*,ImVec2,ImVec2,const char*,float){}
 void DrawObject(ImDrawList*,void* object,ImVec2 lo,ImVec2 hi){painted.push_back({object,{lo.x,lo.y,hi.x-lo.x,hi.y-lo.y}});}
'''+party_production+r'''
}
}
int main(){using namespace FUI;using namespace Grid;const auto layout=OuroborosLayout::FitInventory(1920,1080,17);
 const float fixedCell=layout.grid.w/17;
 for(int capacity:{77,81,117,152,153}){
  Reset();owned=capacity;DrawForged(layout);
  assert(draws.size()==1&&draws[0].cols==17&&draws[0].pageRows==9&&draws[0].first==0&&draws[0].scroll==0);
  assert(std::fabs(draws[0].cell-fixedCell)<.001f);assert(padFocus[0].rows==9&&padFocus[0].visibleRows==9);
  assert(ImGui::buttons.end()==std::find(ImGui::buttons.begin(),ImGui::buttons.end(),">"));
  ImGui::io.MousePos={layout.grid.x+5,layout.grid.y+5};ImGui::io.MouseWheel=-999;DrawForged(layout);assert(padFocus[0].firstRow==0);
 }
 // Existing excess records survive, but cannot change geometry or expose rows.
 Reset();items={{0,0,false,{1,1}},{0,14,false,{1,1}},{0,34,false,{2,20}}};g_views[0].items={0,1,2};DrawForged(layout);
 assert(g_views[0].items.size()==3&&items.size()==3&&draws.back().items==std::vector<int>{0});
 assert(std::fabs(draws.back().cell-fixedCell)<.001f&&draws.back().rows==9);
 padFocus[0].column=12;padFocus[0].row=8;StepPadFocus(0,1);DrawForged(layout);assert(padFocus[0].row==8&&padFocus[0].firstRow==0);
 ImGui::key=ImGuiKey_PageUp;DrawForged(layout);ImGui::key=0;assert(padFocus[0].firstRow==0);
 Reset();items={{0,0,false,{1,1}},{0,3,false,{2,5}},{0,9,false,{1,1}}};g_views[1].rows=12;g_views[1].items={0,1,2};
 specialStorage.Select(1);SetActiveTab(Tab::kQuest);DrawForged(layout);
 assert(draws.size()==2&&(draws[0].flags&ImGuiWindowFlags_NoInputs)&&draws[1].cols==6&&draws[1].pageRows==3);
 assert(draws.back().items==std::vector<int>{0}&&g_views[1].items.size()==3);
 const float sideCell=layout.Map(OuroborosLayout::kQuestGrid).w/6;assert(std::fabs(draws.back().cell-sideCell)<.001f);
 ImGui::io.MouseWheel=999;DrawForged(layout);assert(padFocus[1].firstRow==0&&padFocus[1].rows==3);
 padFocus[0].column=4;padFocus[0].row=8;assert(CloseSpecialStorage());assert(padFocus[0].column==4&&padFocus[0].row==8);
 Reset();UIRoot::pad=true;std::vector<OuroborosPartyRules::Tile>tiles{{20,2,{}},{2,20,{}}};for(int i=0;i<500;++i)tiles.push_back({1,1,{}});
 const auto placements=OuroborosPartyRules::Pack(tiles,17,9);OuroborosParty::Snapshot follower;
 for(int i=0;i<int(tiles.size());++i)follower.items.push_back({placements[i],tiles[i],"Item",reinterpret_cast<void*>(std::uintptr_t(i+1))});
 OuroborosParty::DrawInventory(layout,follower);std::set<void*>ids;
 for(const auto& [id,r]:OuroborosParty::painted){assert(ids.insert(id).second);assert(r.x>=layout.grid.x-.01f&&r.y>=layout.grid.y-.01f&&r.Right()<=layout.grid.Right()+.01f&&r.Bottom()<=layout.grid.Bottom()+.01f);assert(std::fabs(r.w-fixedCell)<.001f);}
 assert(ids.size()==153&&follower.items.size()==502&&padFocus[0].rows==9&&padFocus[0].firstRow==0);
 std::cout<<"Production player/follower/Quest/Keys rendering retains fixed cell sizes and bounds; no paging or scrolling; excess records retained without being claimed as visible.\n";
}

'''
with tempfile.TemporaryDirectory(prefix='ouroboros-inventory-runtime-') as temporary:
    directory = Path(temporary)
    cpp = directory / 'fixture.cpp'
    binary = directory / 'check'
    cpp.write_text(fixture)
    subprocess.run(['g++', '-std=c++23', '-O2', '-UNDEBUG',
                    '-I'+str(ROOT/'native/GridInventory/src'), str(cpp), '-o', str(binary)], check=True)
    checked = subprocess.run([str(binary)], check=True, capture_output=True, text=True)
    print(checked.stdout, end='')

report = {'passed': True, 'followerItems':502, 'followerDrawBoundsPassed':True, 'fixedCellSizePassed':True, 'scope': 'Compiled production Grid.cpp fixed-grid drawing/storage and OuroborosParty.cpp DrawInventory with input/draw recorders',
          'source': str(SOURCE.relative_to(ROOT)), 'sha256': hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
          'sources': {str(p.relative_to(ROOT)): hashlib.sha256(p.read_bytes()).hexdigest() for p in [
              ROOT/'native/GridInventory/src/ui/OuroborosInventoryViewport.h',
              ROOT/'native/GridInventory/src/ui/OuroborosFocusModel.h',
              ROOT/'native/GridInventory/src/ui/OuroborosProfile.h',
              ROOT/'native/GridInventory/src/game/OuroborosParty.cpp',
              ROOT/'native/GridInventory/src/game/OuroborosPartyRules.h']},
          'windowsDllBuilt': False, 'gameTested': False, 'output': checked.stdout.strip()}
destination = ROOT / 'docs/qa-r79-correction'
destination.mkdir(parents=True, exist_ok=True)
(destination/'inventory-runtime-contract.json').write_text(json.dumps(report, indent=2)+'\n')
