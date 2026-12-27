#ifdef NDEBUG
#undef NDEBUG
#endif
#include "ui/OuroborosInventoryViewport.h"
#include <cassert>
#include <iostream>
#include <set>
namespace P=FUI::OuroborosProfile;namespace N=FUI::OuroborosFocusModel;namespace V=FUI::OuroborosInventoryViewport;
int main(){static_assert(P::Columns==10&&P::VisibleRows==17&&P::TotalCells==170&&P::BaseCells==80);
for(int bonus=-4;bonus<=47;++bonus){int owned=0;for(int r=0;r<P::VisibleRows;r++)for(int c=0;c<P::Columns;c++)owned+=P::Owned(c,r,bonus);assert(owned==80+std::clamp(bonus,0,90));}
for(int used:{0,14,40,200}){N::Grid f;V::Fit(f,used,80,false);assert(f.rows==17&&f.visibleRows==17&&f.firstRow==0);f.Move(999,999);assert(f.column==9&&f.row==16&&f.firstRow==0);f.Scroll(999);assert(f.firstRow==0);}
std::array<N::Grid,3>b{};std::array<N::Surface,3>s{{{0,0,10},{10,40,10},{10,40,10}}};std::array<N::Box,14> sockets{};sockets[0]={160,0,20,140};sockets[11]={10,10,30,20};sockets[12]={40,10,30,20};sockets[13]={-40,0,20,40};
V::Fit(b[0],170,80,false);b[1].Fit(6,3,3);b[2].Fit(6,3,3);std::set<int>seen;
for(int r=0;r<P::VisibleRows;r++){b[0].column=0;b[0].row=r;for(int c=0;c<P::Columns;c++){seen.insert(b[0].row*P::Columns+b[0].column);if(c<P::Columns-1)assert(N::MoveInventory(b,s,sockets,0,1,0)==0);}assert(b[0].firstRow==0);}assert(seen.size()==170);
b[0].column=0;b[0].row=16;V::Storage storage;int active=V::Move(b,s,sockets,storage,0,-1,0);assert(active==V::BookTarget);active=V::Move(b,s,sockets,storage,active,1,0);assert(active==V::QuestTabTarget&&storage.open);active=V::Move(b,s,sockets,storage,active,0,1);assert(active==1);active=V::Move(b,s,sockets,storage,active,0,-1);assert(active==V::QuestTabTarget);active=V::Move(b,s,sockets,storage,active,1,0);assert(active==V::KeysTabTarget);assert(storage.Close()&&b[0].row==16);
std::cout<<"170 fixed cells,90 capacity locks, 80 starting usable cells; focus and wheel cannot expose removed rows.\n";}
