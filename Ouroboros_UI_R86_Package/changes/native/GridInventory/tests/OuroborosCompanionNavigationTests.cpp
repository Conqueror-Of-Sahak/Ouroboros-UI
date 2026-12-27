#include "ui/OuroborosFocusModel.h"
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosContainerFocus62.h"
#include <cassert>
#include <cmath>
#include <iostream>
#include <set>
namespace N=FUI::OuroborosFocusModel;namespace L=FUI::OuroborosLayout;namespace C=FUI::OuroborosContainerFocus62;
int main(){N::Grid follower;follower.Fit(10,17,17,170);std::set<int>seen;for(int row=0;row<17;row++){follower.Move(-99,0);for(int col=0;col<10;col++){seen.insert(follower.row*10+follower.column);assert(follower.firstRow==0);follower.Move(1,0);}follower.Move(0,1);}assert(seen.size()==170&&follower.row==16);follower.Scroll(999);assert(follower.firstRow==0);
for(auto viewport:{L::Point{1280,720},L::Point{1920,1080},L::Point{3440,1440}}){auto l=L::FitInventory(viewport.x,viewport.y,10);assert(std::fabs(l.grid.w/10-l.grid.h/17)<.01f);assert(std::fabs(l.cell/l.scale-L::kMainCell)<.01f);}
N::Grid player;player.Fit(14,14,14);player.Move(8,7);C::Focus partner;float x,y;partner.Fit(0x1234,17,65,15);float cell=620.f/17;partner.Publish(869,178,cell,620,cell*15);partner.Move(3,2);assert(partner.Point(x,y)&&partner.row==2&&player.row==7);partner.Move(999,999);assert(partner.row==14&&partner.column==16);assert(partner.Point(x,y)&&y<178+15*cell);partner.FollowPoint(869+cell*.5,178+cell*.5);assert(partner.row==0&&partner.column==0);partner.Fit(0x5678,17,4,15);assert(!partner.Point(x,y));partner.Publish(869,178,cell,620,cell*15);partner.Move(99,99);assert(partner.row==3&&partner.column==16&&partner.Point(x,y));partner.Invalidate();assert(!partner.Point(x,y));std::cout<<"Fixed follower/container focus, screen bounds, independent positions and source invalidation passed.\n";}
