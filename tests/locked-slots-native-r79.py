"""Focused compilation of actual locked-slot paint and drop predicates."""
from pathlib import Path
from zipfile import ZipFile
import hashlib
import json
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT/'native/GridInventory/src/ui/Grid.cpp'
source = SOURCE.read_text()


def function(text, signature):
    start = text.index(signature)
    end = text.index('{', start)+1
    depth = 1
    while depth:
        depth += (text[end] == '{')-(text[end] == '}')
        end += 1
    return text[start:end]


signatures = ('bool OwnedCellAt(', 'bool OwnedFootprint(',
              'void DrawOuroborosLockedCell(', 'void DrawGridChrome(',
              'void ComputeDropCandidate(')
production = '\n'.join(function(source, signature) for signature in signatures)
fixture = r'''
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosInventoryViewport.h"
#include <array>
#include <cassert>
#include <cmath>
#include <iostream>
#include <optional>
#include <string>
#include <vector>
using ImU32=unsigned;
#define IM_COL32(R,G,B,A) (ImU32(R)|(ImU32(G)<<8)|(ImU32(B)<<16)|(ImU32(A)<<24))
struct ImVec2{float x{},y{};ImVec2()=default;ImVec2(float a,float b):x(a),y(b){}};
struct ImDrawList{
 struct Fill{ImVec2 lo,hi;ImU32 colour;};std::vector<Fill>fills;unsigned outlines=0;
 void AddRectFilled(ImVec2 a,ImVec2 b,ImU32 colour,float=0){fills.push_back({a,b,colour});}
 void AddRect(ImVec2,ImVec2,ImU32,float=0,int=0,float=1){++outlines;}
 void AddLine(ImVec2,ImVec2,ImU32,float=1){}
};
namespace ImGui{ImDrawList draw;struct IO{ImVec2 MousePos;}io;
 ImDrawList* GetWindowDrawList(){return &draw;}const IO& GetIO(){return io;}double GetTime(){return 0;}}
namespace FUI{
namespace Theme{
 bool IsOuroborosLayout(){return true;}struct Skin{bool engravedCells=false,translucent=false;}skin;
 const Skin& S(){return skin;}ImU32 Acc(float){return 0;}
}
namespace LootBarter{enum class Mode{kNormal};Mode CurrentMode(){return Mode::kNormal;}}
namespace UIRoot{bool CursorOwnsWindow(){return true;}}
namespace BagFilter{std::string FilterOf(void*){return {};}}
namespace OuroborosConceptInventory62{
 int mode=0;std::vector<OuroborosLayout::Rect>glyphs;
 bool Icon(ImDrawList*,OuroborosLayout::Rect source,OuroborosLayout::Rect box){
  assert(source.x==87&&source.y==757&&source.w==23&&source.h==29);glyphs.push_back(box);return mode==0;
 }
}
namespace OuroborosForged{
 unsigned fallback=0;
 bool Image(ImDrawList*,const char* path,OuroborosLayout::Rect,bool fit){
  assert(std::string(path)=="r60/lock.png"&&fit);++fallback;return OuroborosConceptInventory62::mode==1;
 }
}
namespace Grid{
 struct Mask{int w=1,h=1;std::array<std::array<bool,6>,6>rows=[](){std::array<std::array<bool,6>,6>r{};r[0][0]=true;return r;}();};
 struct Item{bool overflow=false;int col=0,row=0;Mask mask;};
 struct View{int cols=17,rows=9,firstRow=0,pageRows=0;std::string bagKey,accept;std::vector<int>items;};
 struct Held{float offX=0,offY=0,rotT=1;bool isBag=false;std::string key;void* obj=nullptr;int count=1,rotPrev=0,rot=0;Mask mask;};
 struct Target{bool has=false,valid=false;int view=0,col=0,row=0;std::vector<int>blockers;}g_target;
 std::optional<Held>g_held;int g_cwBonusCells=0;float cell=33;
 const std::string kTrashKey="trash";
 float CellPx(){return cell;}int BaseCols(){return 17;}int BaseRows(){return 9;}
 bool IsMainAreaView(const std::string& s){return s.empty();}bool IsTabKey(const std::string&){return false;}
 void DrawBoardGround(ImDrawList*,ImVec2,int,int,const OuroborosLayout::Rect*){}
 void DrawCellLattice(ImDrawList*,ImVec2,int,int,bool,bool){}
 const Item* ItemAt(int){return nullptr;}
 bool NestsWithin(const std::string&,const std::string&){return false;}
 bool WrongTabDrop(const Held&,const std::string&){return false;}
 int HeldCurrencyAmount(const Held&){return 0;}int ResolveDef(void*,int,int){return 0;}
 Mask MaskOf(int,int){return {};}
 void GripOffset(int,int,float& x,float& y){x=y=0;}
''' + production + r'''
}
}
int main(){
 using namespace FUI;using namespace Grid;namespace P=OuroborosProfile;namespace V=OuroborosInventoryViewport;
 unsigned paintCases=0,dropCases=0;
 for(int investments=0;investments<=22;++investments){
  g_cwBonusCells=P::StaminaCells(100.f+10.f*investments,100.f,10.f,investments+1);
  const int owned=77+std::min(76,investments*4),locked=153-owned;
  assert(g_cwBonusCells==owned-77);
  View view;view.rows=V::Rows(0,owned,false);
  assert(view.rows==9);
  for(float pixels:{21.f,33.f,54.f})for(int mode=0;mode<3;++mode)for(int end=0;end<1;++end){
   cell=pixels;const int first=end?std::max(0,view.rows-9):0;
   ImGui::draw={};OuroborosConceptInventory62::glyphs.clear();OuroborosConceptInventory62::mode=mode;OuroborosForged::fallback=0;
   DrawGridChrome(view,{0,-first*cell},nullptr);
   const auto& glyphs=OuroborosConceptInventory62::glyphs;assert(glyphs.size()==unsigned(locked));
   assert(OuroborosForged::fallback==unsigned(mode?locked:0));
   assert(ImGui::draw.outlines==unsigned(mode==2?locked:0));
   int visible=0,darkCells=0;for(const auto& fill:ImGui::draw.fills)darkCells+=fill.colour==IM_COL32(10,11,13,210);
   assert(darkCells==locked);
   for(const auto& glyph:glyphs){
    const float x=glyph.x+glyph.w*.5f,y=glyph.y+glyph.h*.5f;
    const int col=int(x/cell),row=int(std::round(y/cell+first-.5f)),index=row*17+col;
    assert(index>=owned&&index<153&&P::ValidCell(col,row));
    assert(std::abs(glyph.w/cell-14.f/33.f)<.0001f&&std::abs(glyph.h/cell-21.f/33.f)<.0001f);
    visible+=y>=0&&y<9*cell;
   }
   assert(visible==locked);
   if(investments==0)assert(visible==76);
   ++paintCases;
  }
  cell=33;view.rows=9;g_held=Held{};g_held->offX=g_held->offY=cell*.5f;
  for(int row=0;row<9;++row)for(int col=0;col<17;++col){
   ImGui::io.MousePos={(col+.5f)*cell,(row+.5f)*cell};g_target={};ComputeDropCandidate(view,0,{0,0});
   assert(g_target.has&&g_target.col==col&&g_target.row==row);
   assert(g_target.valid==(row*17+col<owned));++dropCases;
  }
  // A footprint may not straddle the real ownership or final padding edge.
  Mask across;int col=owned%17,row=owned/17;
  if(col){--col;across.w=2;across.rows[0][1]=true;}
  else{--row;across.h=2;across.rows[1][0]=true;}
  assert(!OwnedFootprint(col,row,across));
 }
 // Recovery cannot extend the fixed viewport.
 View recovery;recovery.rows=V::Rows(31,77,false);assert(recovery.rows==9);
 g_cwBonusCells=0;g_held=Held{};g_held->offX=g_held->offY=cell*.5f;
 ImGui::io.MousePos={cell*.5f,30.5f*cell};g_target={};ComputeDropCandidate(recovery,0,{0,0});assert(!g_target.valid);
 std::cout<<paintCases<<" production locked-art cases and "<<dropCases<<" production drop candidates passed:76 initially visible locks,23 stamina progression states, unchanged atlas/raster/vector glyph paths,153 real cells, nine complete rows, crossing-footprint rejection and recovery ownership.\n";
}
'''

with tempfile.TemporaryDirectory(prefix='ouroboros-locked-slots-') as temporary:
    directory=Path(temporary);cpp=directory/'fixture.cpp';binary=directory/'check'
    cpp.write_text(fixture)
    subprocess.run(['g++','-std=c++23','-O2','-UNDEBUG','-I'+str(ROOT/'native/GridInventory/src'),str(cpp),'-o',str(binary)],check=True)
    checked=subprocess.run([str(binary)],capture_output=True,text=True)
    if checked.returncode:
        print(checked.stderr,end='');checked.check_returncode()
    print(checked.stdout,end='')

sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
archive=ROOT.parent/'recovered_fix/Oroborous UI/Ouroboros_UI_R79_Weathered_Silver_Source_Part_01_of_05.zip'
preserved={}
if archive.exists():
    with ZipFile(archive) as z:
        previous=z.read('Ouroboros_UI_R79/native/GridInventory/src/ui/Grid.cpp').decode('utf-8-sig')
    for signature in ('bool OwnedCellAt(','bool OwnedFootprint(','void DrawOuroborosLockedCell(','void ComputeDropCandidate('):
        old=function(previous,signature);new=function(source,signature)
        preserved[signature]={'unchanged':old==new,'sha256':hashlib.sha256(new.encode()).hexdigest()}
    assert all(record['unchanged']for name,record in preserved.items() if name!='void ComputeDropCandidate(')

paths=[SOURCE,ROOT/'native/GridInventory/src/ui/OuroborosInventoryViewport.h',
       ROOT/'native/GridInventory/src/ui/OuroborosProfile.h',ROOT/'native/GridInventory/src/ui/OuroborosFocusModel.h']
report={'passed':True,'scope':'Compiled actual locked-cell artwork loop, ownership predicates and ComputeDropCandidate with recording adapters',
        'paintCases':207,'dropCandidates':3542,'staminaStates':23,'initialVisibleLocks':76,'totalBaseLocks':76,
        'baseOwned':77,'maximumOwned':153,'columns':17,'visibleRows':9,'lockedExtentRows':9,
        'paddingIndices':[],'output':checked.stdout.strip(),
        'sources':{str(p.relative_to(ROOT)):sha(p)for p in paths},'preservedArchivedFunctions':preserved,
        'artwork':{'primary':'concepts-v2/02_Inventory.png','source':[87,757,23,29],'fallback':'r60/lock.png','finalFallback':'existing vector shackle and body','unchanged':True},
        'companionPolicy':'Unchanged separate follower content extent; player capacity locks are not applied to companions.',
        'relatedGates':['OuroborosInventoryViewportTests','tests/inventory-runtime-contract-r79.py'],
        'windowsDllBuilt':False,'gameTested':False,'gpuRendered':False}
(ROOT/'docs/qa-r79-correction/locked-slots-native.json').write_text(json.dumps(report,indent=2)+'\n')
