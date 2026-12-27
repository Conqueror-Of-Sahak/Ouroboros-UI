#include "ui/OuroborosFocusModel.h"
#include "ui/OuroborosInventoryViewport.h"
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosMagicLayout.h"
#include "ui/OuroborosStatsLayout.h"
#include <cassert>
#include <set>
#include <limits>
#include <iostream>
int main(){
 using namespace FUI;OuroborosFocusModel::Grid g;g.Fit(12,22,22,264);
 std::set<int> reached;
 for(int row=0;row<22;row++){g.Move(-100,0);for(int column=0;column<12;column++){reached.insert(g.row*12+g.column);assert(g.firstRow==0);g.Move(1,0);}g.Move(0,1);}
 assert(reached.size()==264&&g.row==21&&g.column==11&&g.firstRow==0);
 g.Scroll(999);assert(g.firstRow==0);g.Move(-100,-100);assert(g.column==0&&g.row==0);
 g.Fit(12,30,30);g.Move(11,29);assert(g.row==29&&g.firstRow==0);
 std::array<OuroborosFocusModel::Grid,3> boards{};boards[0].Fit(12,22,22,264);
 boards[1].Fit(5,10,10);boards[2].Fit(5,10,10);
 std::array<OuroborosFocusModel::Surface,3> surfaces{{{212,168,26.4f},{66,194,25.6f},{66,492.8f,25.6f}}};
 const auto move=[&](int active,int dx,int dy){return OuroborosFocusModel::MoveAcross(boards,surfaces,active,dx,dy);};
 assert(move(0,-1,0)==1&&boards[1].column==4&&boards[1].row==0);
 boards[1].row=9;assert(move(1,0,1)==2&&boards[2].row==0);
 assert(move(2,0,-1)==1&&boards[1].row==9);
 boards[2].column=4;assert(move(2,1,0)==0&&boards[0].column==0);
 assert(move(0,-1,0)==2);boards[0].column=3;assert(move(0,-1,0)==0&&boards[0].column==2);
 // New bag/tray layout routes by geometry, including the complete bottom row.
 boards[0].Fit(16,16,16,256);boards[1].Fit(10,5,5);boards[2].Fit(10,5,5);
 surfaces={{{64,91,539.f/16},{64,663,26.25f},{340.5f,663,26.25f}}};
 boards[0].row=15;boards[0].column=3;
 assert(move(0,0,1)==1 && boards[1].row==0);
 assert(move(1,0,-1)==0 && boards[0].row==15);
 boards[1].column=9;assert(move(1,1,0)==2 && boards[2].column==0);
 assert(move(2,-1,0)==1 && boards[1].column==9);
 boards[2].row=0;assert(move(2,0,-1)==0 && boards[0].row==15 && boards[0].column>=8 && boards[0].column<=15);
 // All 256 cells, including the former eight-cell gap, must accept focus.
 g.Fit(16,16,16,256);g.Move(-100,-100);reached.clear();
 for(int row=0;row<16;++row){g.Move(-100,0);for(int col=0;col<16;++col){reached.insert(g.row*16+g.column);g.Move(1,0);}g.Move(0,1);}
 assert(reached.size()==256 && g.row==15 && g.column==15 && g.firstRow==0);
 // Compact scroll trays retain every item row and use the visible geometry when crossing.
 boards[0].Fit(16,16,16,256);boards[1].Fit(8,20,3);boards[2].Fit(8,12,3);
 surfaces={{{30,98,44},{776.25f,132,26.25f},{776.25f,252,26.25f}}};
 boards[0].column=15;boards[0].row=2;assert(move(0,1,0)==1&&boards[1].column==0);
 boards[1].Scroll(999);assert(boards[1].firstRow==17&&boards[1].row>=17);boards[1].Reveal();assert(boards[1].firstRow==17);
 boards[1].row=19;assert(move(1,0,1)==2&&boards[2].row==0);
 boards[2].Scroll(999);assert(boards[2].firstRow==9);boards[2].column=0;
 assert(move(2,-1,0)==0&&boards[0].column==15&&boards[0].row>=3&&boards[0].row<=5);
 assert(boards[0].firstRow==0&&boards[1].firstRow==17&&boards[2].firstRow==9);
 boards[1].Scroll(-999);assert(boards[1].firstRow==0&&boards[1].row<=2);
 // The confirmed composition has a left grid, center equipment, and a
 // book-access popup. Hidden storage is never a stray D-pad destination.
 const auto layout=OuroborosLayout::FitInventory(1920,1080,14);
 const auto bag=layout.grid,tray=layout.Map(OuroborosLayout::kQuestGrid);
 boards[0].Fit(14,11,11,153);boards[1].Fit(6,20,3);boards[2].Fit(6,12,3);
 surfaces={{{bag.x,bag.y,layout.cell},{tray.x,tray.y,tray.w/6},{tray.x,tray.y,tray.w/6}}};
 std::array<OuroborosFocusModel::Box,14> sockets{};
 for(int i=0;i<10;++i){const auto r=OuroborosStatsLayout::CharacterSlots43[i].box;
  sockets[i]={layout.character.x+r.x*layout.scale,layout.character.y+r.y*layout.scale,r.w*layout.scale,r.h*layout.scale};}
 for(int i=0;i<2;++i){const auto r=layout.Map(OuroborosLayout::kStorageTabs[i]);sockets[i+11]={r.x,r.y,r.w,r.h};}
 const auto book=layout.Map(OuroborosLayout::kStorageAccess);sockets[13]={book.x,book.y,book.w,book.h};
 boards[0].column=13;boards[0].row=int((sockets[0].y+sockets[0].h*.5f-bag.y)/layout.cell);
 OuroborosInventoryViewport::Storage storage;
 int active=0;std::set<int> regions{0};
 const auto step=[&](int dx,int dy,int want){active=OuroborosInventoryViewport::Move(boards,surfaces,sockets,storage,active,dx,dy);regions.insert(active);assert(active==want);};
 step(1,0,3);step(1,0,8);for(int i=9;i<=12;++i)step(0,1,i);
 step(-1,0,7);for(int i=6;i>=3;--i)step(0,-1,i);step(-1,0,0);
 assert(regions.size()==11&&!storage.open);
 boards[0].column=0;boards[0].row=2;
 step(-1,0,16);step(1,0,14);assert(storage.open);
 step(0,1,1);boards[1].row=0;boards[1].firstRow=0;step(0,-1,14);
 step(1,0,15);boards[2].row=boards[2].firstRow=9;step(0,1,2);
 assert(boards[2].row==9&&boards[2].firstRow==9);
 boards[2].column=0;step(-1,0,16);assert(!storage.open&&boards[0].row==2);
 boards[0].column=boards[0].row=0;
 active=OuroborosFocusModel::MoveInventory(boards,surfaces,sockets,0,1,0,{0,0,5,5});assert(active==0&&boards[0].column==5);
 active=OuroborosFocusModel::MoveInventory(boards,surfaces,sockets,0,1,0,{5,0,2,4});assert(active==0&&boards[0].column==7);
 active=OuroborosFocusModel::MoveInventory(boards,surfaces,sockets,0,1,0);assert(boards[0].column==8);
 boards[0].column=boards[0].row=0;
 active=OuroborosFocusModel::MoveInventory(boards,surfaces,sockets,0,1,0,{0,0,5,5},true);assert(boards[0].column==1);
 active=OuroborosFocusModel::MoveInventory(boards,surfaces,sockets,0,0,1,{0,0,5,5},true);assert(boards[0].row==1);
 g.Fit(17,9,9,153);g.Move(-100,-100);reached.clear();
 for(int row=0;row<9;++row){g.Move(-100,0);for(int col=0;col<17;++col){reached.insert(g.row*17+g.column);g.Move(1,0);}g.Move(0,1);}
 assert(reached.size()==153&&g.row==8&&g.firstRow==0);
 OuroborosFocusModel::Repeat repeat;assert(repeat.Update(1,.016f)==1);assert(repeat.Update(1,.016f)==0);
 for(int i=0;i<18;i++)assert(repeat.Update(1,.016f)==0);
 assert(repeat.Update(1,.05f)==1);assert(repeat.Update(1,.001f)==0);
 assert(repeat.Update(0,.016f)==0&&repeat.Update(-1,.016f)==-1);
 assert(repeat.Update(std::numeric_limits<float>::quiet_NaN(),.016f)==0);
 for(auto size:{OuroborosLayout::Point{1280,720},{1920,1080},{3440,1440},{1280,1024}}){auto l=OuroborosLayout::FitInventory(size.x,size.y,10);
  for(auto r:{l.shell,l.grid,l.character,l.stats,l.prompts})assert(r.x>=0&&r.y>=0&&r.Right()<=size.x+.01f&&r.Bottom()<=size.y+.01f);
  assert(l.grid.Right()<l.character.x&&l.stats.x>=l.character.Right());
  assert(l.grid.Bottom()<=l.inventoryPanel.Bottom()&&(l.prompts.x>=l.grid.Right()||l.prompts.Right()<=l.grid.x||l.prompts.y>=l.grid.Bottom()||l.prompts.Bottom()<=l.grid.y));
  assert(OuroborosMagicLayout::SpellsPerPage==6);
 }
 std::cout<<"Legacy boards and current153-cell capacity, book-access tray and ten equipment targets reachable; repeats debounced; footer and reference panels fit four display shapes\n";
}
