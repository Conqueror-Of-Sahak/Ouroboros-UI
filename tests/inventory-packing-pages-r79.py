"""Compile production placement with saved positions, recovery and oversized pages."""
from pathlib import Path
import hashlib,json,subprocess,tempfile
ROOT=Path(__file__).resolve().parents[1]
source=(ROOT/'native/GridInventory/src/ui/Grid.cpp').read_text()
start=source.index('int PlaceItems(');end=source.index('{',start)+1;depth=1
while depth:
    depth+=(source[end]=='{')-(source[end]=='}');end+=1
production=source[start:end]
fixture=r'''
#include "ui/OuroborosProfile.h"
#include "ui/OuroborosInventoryViewport.h"
#include "ui/GridSortPacking.h"
#include "game/OuroborosPartyRules.h"
#include <cassert>
#include <iostream>
#include <set>
#include <unordered_set>
using namespace FUI;namespace P=FUI::OuroborosProfile;
namespace Theme{bool IsOuroborosLayout(){return true;}}
struct Mask{int w,h;std::vector<std::vector<bool>>rows;};
struct Def{int w=1,h=1;};
Mask MaskOf(Def d){return {d.w,d.h,std::vector<std::vector<bool>>(d.h,std::vector<bool>(d.w,true))};}
Mask MaskOf(Def d,int turn){if(turn)std::swap(d.w,d.h);return MaskOf(d);}
bool CanRotate(Def){return true;}
struct Item{int key,col=-1,row=-1,rot=0;bool fixed=false,overflow=false;Def def;Mask mask;};
std::unordered_set<int>g_prevKeys;int g_cwBonusCells=0;
''' + production + r'''
void verify(const std::vector<Item>& items,bool ownership){
 std::set<std::pair<int,int>> occupied;std::set<int>ids;
 for(const auto& item:items){assert(!item.overflow&&item.col>=0&&item.row>=0&&ids.insert(item.key).second);
 for(int y=0;y<item.mask.h;y++)for(int x=0;x<item.mask.w;x++){assert(occupied.insert({item.col+x,item.row+y}).second);if(ownership&&item.row<P::VisibleRows)assert(P::Owned(item.col+x,item.row+y,g_cwBonusCells));}}
}
int main(){unsigned cases=0;for(int bonus:{0,4,40,75,76})for(int excess:{0,7,250}){
 g_cwBonusCells=bonus;std::vector<Item>items;g_prevKeys.clear();for(int i=0;i<77+bonus+excess;i++){items.push_back({i,i%10,i/10,0,false,false,{1,1},MaskOf({1,1})});g_prevKeys.insert(i);}
 std::vector<Item*>pointers;for(auto& i:items)pointers.push_back(&i);PlaceItems(pointers,17,6,4096,0,9,true,17);verify(items,true);int visible=0;for(const auto& i:items)visible+=i.row<9;assert(visible==77+bonus);assert(items.size()==unsigned(visible+excess));
 OuroborosFocusModel::Grid focus;OuroborosInventoryViewport::Fit(focus,4096,77+bonus,false);assert(focus.rows==9&&focus.visibleRows==9&&focus.firstRow==0);++cases;}
 g_cwBonusCells=0;std::vector<Item>side;for(int i=0;i<40;i++)side.push_back({i,-1,-1,0,false,false,{1,1},MaskOf({1,1})});side.push_back({40,-1,-1,0,false,false,{2,5},MaskOf({2,5})});side.push_back({41,-1,-1,0,false,false,{9,2},MaskOf({9,2})});std::vector<Item*>pointers;for(auto& i:side)pointers.push_back(&i);PlaceItems(pointers,9,3,4096,0,3,false,6);verify(side,false);int visible=0;for(const auto& i:side)visible+=i.col+i.mask.w<=6&&i.row+i.mask.h<=3;assert(visible==18&&side.size()==42);
 std::vector<OuroborosPartyRules::Tile>tiles{{20,2,{}},{2,20,{}}};for(int i=0;i<500;i++)tiles.push_back({1,1,{}});auto p=OuroborosPartyRules::Pack(tiles,17,9);assert(p.size()==502);std::set<std::pair<int,int>>cells;for(auto& i:p)for(int y=0;y<i.h;y++)for(int x=0;x<i.w;x++)assert(cells.insert({i.x+x,i.y+y}).second);
 std::cout<<cases<<" migrated inventories retain every item and owned-cell bounds.42 Quest/Keys and502 follower records retained; excess never changes visible geometry.\n";
}

'''
with tempfile.TemporaryDirectory(prefix='ouroboros-packing-pages-') as temp:
    work=Path(temp);(work/'fixture.cpp').write_text(fixture)
    subprocess.run(['g++','-std=c++23','-O2','-UNDEBUG','-I'+str(ROOT/'native/GridInventory/src'),str(work/'fixture.cpp'),'-o',str(work/'check')],check=True)
    checked=subprocess.run([str(work/'check')],check=False,capture_output=True,text=True);assert checked.returncode==0,checked.stderr;print(checked.stdout,end='')
paths=['native/GridInventory/src/ui/Grid.cpp','native/GridInventory/src/ui/OuroborosProfile.h','native/GridInventory/src/ui/OuroborosInventoryViewport.h','native/GridInventory/src/game/OuroborosPartyRules.h']
out=ROOT/'docs/qa-r79-no-scroll';out.mkdir(exist_ok=True,parents=True)
(out/'packing.json').write_text(json.dumps({'passed':True,'playerInventories':15,'sideItems':42,'followerItems':502,'output':checked.stdout.strip(),'sources':{p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths},'gameTested':False},indent=2)+'\n')
