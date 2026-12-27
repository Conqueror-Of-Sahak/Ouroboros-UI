"""Run the actual saved-anchor/overflow placement pass against migrated equipment sizes."""
from pathlib import Path
import argparse
import subprocess
import tempfile

NATIVE=Path(__file__).resolve().parents[1]

def main(cxx):
    source=(NATIVE/'src/ui/Grid.cpp').read_text()
    start=source.index('        int PlaceItems(')
    end=source.index('        // ---- shared grid renderer',start)
    placement=source[start:end]
    fixture=r'''
#include "ui/OuroborosProfile.h"
#include <algorithm>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <set>
#include <string>
#include <vector>
#include <iostream>
using namespace FUI;
struct Mask{int w,h;std::vector<std::vector<bool>> rows;};
struct Item{int key,col,row;Mask mask,def;int rot=0;bool fixed=false,overflow=false;};
Mask Box(int w,int h){return {w,h,std::vector<std::vector<bool>>(h,std::vector<bool>(w,true))};}
Mask MaskOf(Mask m,int turn=0){return turn?Box(m.h,m.w):m;}
bool CanRotate(const Mask& m){return m.w!=m.h;}
namespace Theme{bool IsOuroborosLayout(){return true;}}
int g_cwBonusCells=0;std::set<int> g_prevKeys;
''' +placement+r'''
int main(){
 using namespace OuroborosProfile;
 // Simulate a saved, tightly-packed legacy inventory. Items have fresh record
 // dimensions at old anchors when the production PlaceItems pass sees them.
 for(const int legacyColumns:{12,17}){
 g_prevKeys.clear();
 std::vector<Item> items;std::vector<Item*> all;std::set<int> occupied;
 for(int i=0;i<15;++i){
    auto dims=i%3==0?OuroborosBulk::Cells("armor_body_heavy",38):
              i%3==1?OuroborosBulk::Cells("weap_greatsword",20):OuroborosBulk::Cells("ammo_arrow",0);
    auto tile=Box(dims.w,dims.h);items.push_back({i,i%legacyColumns,i/legacyColumns,tile,tile});g_prevKeys.insert(i);
 }
 for(auto& it:items)all.push_back(&it);
 PlaceItems(all,Columns,Rows,256,0,0,true);
 occupied.clear();int relocated=0,recovered=0,cells=0;
 for(const auto& it:items){
    assert(!it.overflow && it.col>=0 && it.col+it.mask.w<=Columns);
    relocated+=it.col!=it.key%legacyColumns || it.row!=it.key/legacyColumns;
    recovered+=it.row>=LogicalRows;
    for(int y=0;y<it.mask.h;++y)for(int x=0;x<it.mask.w;++x){
        assert(it.row>=LogicalRows || Owned(it.col+x,it.row+y,0));
        assert(occupied.insert((it.row+y)*Columns+it.col+x).second);++cells;
    }
 }
 assert(relocated && recovered && cells==5*(25+10+4));
 auto migrated=items;
 PlaceItems(all,Columns,Rows,256,0,0,true);
 for(std::size_t i=0;i<items.size();++i)assert(items[i].col==migrated[i].col && items[i].row==migrated[i].row);
 }
 std::cout<<"Legacy12/17-column saved anchors:15-stack reflow,195 distinct cells, recovery and reopening passed.\n";
}
'''
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'migrate.cpp'; path.write_text(fixture)
        binary=Path(tmp)/'migrate'
        subprocess.run([cxx,'-std=c++20','-O1','-I'+str(NATIVE/'src'),str(path),'-o',str(binary)],check=True)
        subprocess.run([str(binary)],check=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--cxx',default='c++')
    main(parser.parse_args().cxx)
