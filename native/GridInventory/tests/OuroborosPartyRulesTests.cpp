#include "game/OuroborosPartyRules.h"
#include <cassert>
#include <random>
#include <map>
#include <iostream>
using namespace FUI::OuroborosPartyRules;
int main(){
 assert(PortraitDue(20,0,false));assert(!PortraitDue(26,20,true));assert(PortraitDue(27,20,true));
 assert(!PortraitDue(10,20,true));assert(!PortraitDue(0,0,false));assert(PortraitDue(65535,65528,true));
 assert(PageStart(0,6)==0&&PageStart(5,6)==5&&PageStart(100,6)==5);
 assert(Pack({{13,1,""}},12,22)[0].surfaceColumns==13);
 assert(Pack({{1,1,"0"}},12,22)[0].cells==0);
 assert(Pack({{1,1,""}},0,22).empty());
 std::mt19937 rng(43);
 for(int trial=0;trial<250;++trial){
  std::vector<Tile> tiles;
  for(int i=0;i<100;++i)tiles.push_back({int(rng()%6)+1,int(rng()%6)+1,""});
  tiles.push_back({2,3,"11|10|10"});
  const auto result=Pack(tiles,12,22);assert(result.size()==tiles.size());
  std::vector<bool> used(12*result.front().surfaceRows);
  for(std::size_t i=0;i<result.size();++i){const auto& p=result[i];assert(p.x>=0&&p.y>=0&&p.x+p.w<=12&&p.y+p.h<=p.surfaceRows);
   int cells=0;
   for(int y=0;y<p.h;++y)for(int x=0;x<p.w;++x)if(Occupied(tiles[i],x,y)){auto n=(p.y+y)*12+p.x+x;assert(!used[n]);used[n]=true;++cells;}
   assert(p.cells==cells);
  }
  const auto again=Pack(tiles,12,22);for(std::size_t i=0;i<result.size();++i)assert(result[i].x==again[i].x&&result[i].y==again[i].y);
 }
 std::cout<<"Follower cadence, roster selection, preserved excess records and 250 inventories without overlaps passed\n";
}
