"""Run the shelf bag's real seating, recovery picker, transfer and coin handlers against legacy entries."""
from pathlib import Path
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
UI = ROOT / 'native/GridInventory/src/ui'
source = (UI / 'LootBarter.cpp').read_text()
grid = (UI / 'Grid.cpp').read_text()


def between(text, start, end):
    return text[text.index(start):text.index(end, text.index(start))]


def declaration(text, start, end='\n    }'):
    i = text.index(start)
    return text[i:text.index(end, i) + len(end)]


def main():
    data = (UI / 'LootBarter.h').read_text()
    section = between(source, '        bool DrawOneShelfBag(', '    void DrawShelfBag()')
    assert '&& loopOk && inside(c, r, hw, hh)' in section
    assert 'if (!firstFit((std::max)(1, def.w), (std::max)(1, def.h), col, row)) continue' in section
    assert 'liftedRecovery && Grid::IsHolding()' in section
    assert 'h.sig = a_unit.sig ? a_unit.sig : InstanceSig(ExtraForTile(' in grid
    coin = declaration(grid, '        bool GoldIntoShelfBag(', '\n        }')
    assert coin.index('!LootBarter::CanIntakeGoldEntry()') < coin.index('StoreCoinValueTo(dst, a_held)')
    cpp = PREAMBLE + declaration(data, '    struct BundleItem', '\n    };')
    cpp += declaration(source, '        struct BundleCarry', '\n        };') + '\nBundleCarry g_bundleCarry;\n'
    cpp += STATE + declaration(source, '        bool BagAlive(', '\n        }')
    cpp += declaration(source, '        std::set<std::uint32_t> IdClosure(', '\n        }')
    cpp += declaration(source, '        std::vector<BundleItem> CutBranch(', '\n        }')
    cpp += declaration(source, '    bool ConsumeBundleCarry(')
    cpp += declaration(source, '    bool CanIntakeGoldEntry(')
    cpp += declaration(source, '    int IntakeGoldEntry(')
    cpp += DRAW_HEAD + between(section, '        const bool carryOut', '        // ---- the window')
    cpp += between(section, '        auto lift =', '        // ★★RESERVE THE GRID AREA')
    cpp += DRAW_END + CASES
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        (tmp / 'shelf.cpp').write_text(cpp)
        subprocess.run(['c++', '-std=c++20', '-I', str(UI.parent), str(tmp / 'shelf.cpp'),
                        '-o', str(tmp / 'shelf')], check=True)
        subprocess.run([str(tmp / 'shelf')], check=True)
    print('PASS: oversized stacks, saved anchors, nested contents, cancellation, retrieval and gold capacity')


PREAMBLE = r'''
#include <algorithm>
#include <cassert>
#include <cstdio>
#include <cstdint>
#include <limits>
#include <map>
#include <set>
#include <string>
#include <tuple>
#include <vector>
#include "ui/UnitRef.h"
namespace RE {
using FormID=unsigned;
struct TESBoundObject { unsigned id; int w,h,bag; const char* name;
  const char* GetName() const {return name;} unsigned GetFormID() const {return id;} };
std::map<unsigned,TESBoundObject> objects;
struct TESForm { template<class T> static T* LookupByID(unsigned id) {
  const auto i=objects.find(id); return i==objects.end()?nullptr:&i->second; } };
}
namespace SKSE::log { template<class... T> void info(const char*,T&&...) {} }
namespace Grid {
using UnitRef=FUI::UnitRef;
auto ResolveDef(RE::TESBoundObject* o) {return *o;}
int count{},rot{},sig{}; bool holding{};
bool IsHolding(){return holding;}
void BeginPartnerCarry(RE::TESBoundObject*, int n,int,UnitRef u,int,int r) {
  assert(!holding); holding=true; count=n; sig=u.sig; rot=r;
}
}
namespace Lang {enum class Str{BagRecoverItems}; const char* T(Str){return "Recover (%d)";}}
struct Pt{ float y{}; };
constexpr int ImGuiComboFlags_HeightLarge=1;
namespace ImGui {
unsigned wanted{},id{}; bool disabled{}; std::map<unsigned,std::string> displayed;
void SetCursorScreenPos(Pt){} void SetNextItemWidth(int){}
void BeginDisabled(bool v){disabled=v;} void EndDisabled(){}
bool BeginCombo(const char*,const char*,int){return !disabled;} void EndCombo(){}
void PushID(int i){id=i;} void PopID(){}
bool Selectable(const char* label){assert(!displayed.contains(id)); displayed[id]=label;return wanted==id;}
}
'''
STATE = r'''
struct Cell{std::vector<BundleItem> bundle;};
struct Layout{std::map<std::string,Cell>cells;};
std::map<unsigned,Layout> g_contLayouts;
RE::TESBoundObject container{701,1,1,0,"chest"};
auto* Partner(){return &container;}
struct Parcel{unsigned cont,form;std::vector<BundleItem>items;};
std::vector<Parcel>g_pendingBundles; unsigned g_bagToCellId{};
std::string g_bagToCellSpot;
std::vector<BundleItem>home;
void SendBranchHome(RE::TESBoundObject*,std::vector<BundleItem> b){home=std::move(b);}
namespace GoldCoins{
int received{}; void GiveAwayGold(int n,unsigned){received+=n;} void RestoreAwayParcel(unsigned,int){}
auto* VanillaGold(){return RE::TESForm::LookupByID<RE::TESBoundObject>(15);}
}
bool g_carryStolen; unsigned g_carryGlow;
struct {unsigned cont;std::string spot;unsigned root;int col,row;bool free;}g_hoverBundleSq;
bool IsShelfBagHovered(){return !g_hoverBundleSq.spot.empty();}
int g_mode{},booked{};bool IsLootMode(int){return true;}
void NoteIn(RE::TESBoundObject*,int,int,int n){booked+=n;}
void AddBundle(std::vector<BundleItem>& v, BundleItem b){b.id=999;v.push_back(b);}
'''
DRAW_HEAD = r'''
struct View {std::set<unsigned> seats,recover;bool picked;};
View Draw(unsigned wanted, unsigned root=0) {
auto* p=Partner(); struct{std::string spot;}a_w{"bag"};
auto& bundle=g_contLayouts[p->GetFormID()].cells["bag"].bundle;
int cols=4,rows=2,cell=28; Pt base; const float recoveryHeight=18;
ImGui::wanted=wanted;ImGui::displayed.clear();
'''
DRAW_END = r'''
assert(!fits(0,rows,1,1) && !inside(0,rows-1,1,2) && !inside(0,0,5,5));
assert(!inside(std::numeric_limits<int>::max(), 0, 2, 1));
View result{{},{},liftedRecovery};
for(const auto& s:seats){assert(inside(s.col,s.row,s.w,s.h));assert(result.seats.insert(bundle[s.idx].id).second);}
for(int i:unplaced)assert(result.recover.insert(bundle[i].id).second);
return result;
}
'''
CASES = r'''
int main(){
RE::objects={{1,{1,5,5,0,"Armor"}},{2,{2,2,1,0,"Sword"}},{3,{3,5,5,1,"Nested bag"}},
            {4,{4,1,1,0,"Gem"}},{5,{5,1,1,0,"Pouch"}},{15,{15,1,1,0,"Gold"}}};
auto& items=g_contLayouts[701].cells["bag"].bundle;
items={{1,2,345,0,0,1,3,true,0,21},{1,3,876,-1,-1,3,4,false,0,22},
       {2,1,11,2,1,0,0,false,0,23},{3,1,456,0,17,0,2,true,0,24},
       {5,1,777,0,0,0,1,true,24,25,780},
       {4,1,0,0,0,0,0,false,0,26}};
auto initial=items;
for(int i=0;i<90;++i)items.push_back({4,i+1,0,-1,-1,0,0,false,0,unsigned(i+100)});
auto a=Draw(21);
assert(a.seats.size()==7 && a.recover.size()==88 && a.picked);
assert(a.seats.contains(23) && a.seats.contains(26) && !a.recover.contains(25));
assert(ImGui::displayed.at(21)=="Armor  x2" && ImGui::displayed.at(22)=="Armor  x3");
assert(g_bundleCarry.id==21 && g_bundleCarry.sig==345 && g_carryGlow==3 && g_carryStolen);
assert(Grid::count==2 && Grid::sig==345 && Grid::rot==1);
auto carrying=Draw(0);
assert(!carrying.seats.contains(21) && !carrying.recover.contains(21)); // no duplicate while lifted
g_bundleCarry.active=false;Grid::holding=false;auto cancelled=Draw(0);
assert(cancelled.recover==a.recover && cancelled.seats==a.seats && items.size()==96);
for(size_t i=0;i<initial.size();++i){
 const auto& old=initial[i];const auto& now=items[i];
 assert(old.id==now.id && old.sig==now.sig && old.count==now.count && old.stolen==now.stolen
        && old.glow==now.glow && old.gold==now.gold && old.parent==now.parent && old.rot==now.rot);
}
assert(items[2].col==2 && items[2].row==1 && items[4].col==0 && items[4].row==0);
auto nested=Draw(0,24);assert(nested.seats==std::set<unsigned>{25} && nested.recover.empty());
Draw(22);assert(Grid::sig==876 && g_bundleCarry.id==22);
assert(ConsumeBundleCarry(&RE::objects.at(1),3,true));Grid::holding=false;
assert(!Draw(0).recover.contains(22) && Draw(0).recover.contains(21));
Draw(24);assert(ConsumeBundleCarry(&RE::objects.at(3),1,true));Grid::holding=false;
assert(home.size()==1 && home[0].id==25 && home[0].parent==0 && home[0].sig==777 && home[0].stolen);
assert(home[0].gold==780 && GoldCoins::received==780);
g_hoverBundleSq={701,"bag",0,0,0,false};auto n=items.size();
assert(!CanIntakeGoldEntry() && !IntakeGoldEntry(44) && booked==0 && items.size()==n);
g_hoverBundleSq.free=true;
assert(CanIntakeGoldEntry() && IntakeGoldEntry(12)==12 && booked==12 && items.back().count==12);
g_hoverBundleSq.free=false;
assert(CanIntakeGoldEntry() && IntakeGoldEntry(7)==7 && items.back().count==19);
items.back().col=-1;
assert(!CanIntakeGoldEntry() && !IntakeGoldEntry(8) && booked==19 && items.back().count==19);
}
'''

if __name__ == '__main__':
    main()
