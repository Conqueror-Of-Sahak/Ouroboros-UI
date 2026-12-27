#include "game/OuroborosCarriedUnits.h"
#include <cassert>
#include <numeric>
#include <iostream>
int main(){
 using namespace FUI::OuroborosCarriedUnits;
 assert((Split({{3,1,false}},1,false)==std::vector<int>{2}));
 assert((Split({{3,3,false}},2,false)==std::vector<int>{1}));
 assert((Split({{3,3,false}},1,false)==std::vector<int>{2}));
 assert((Split({{1,1,false},{1,2,false},{1,0,true}},2,false)==std::vector<int>{0,0,1}));
 assert((Split({{1,0,false},{1,1,false},{2,0,true}},1,false)==std::vector<int>{1,0,2}));
 assert((Split({{3,0,true}},2,false)==std::vector<int>{1}));
 assert((Split({{240,1,false}},100,true)==std::vector<int>{140}));
 assert((Split({{40,1,false},{200,0,true}},100,true)==std::vector<int>{0,140}));
 assert((Split({{40,0,true}},0,true)==std::vector<int>{40}));
 for(int count=0;count<500;++count)for(int worn=0;worn<=3;++worn){
  auto out=Split({{count/2,1,false},{count-count/2,0,true}},worn,false);
  assert(out[0]>=0&&out[1]>=0&&std::accumulate(out.begin(),out.end(),0)==(std::max)(0,count-worn));
 }
 std::cout<<"Worn armor, duplicate spares, dual wield, two-handers and quiver counts conserved\n";
}
