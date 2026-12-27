#include "ui/OuroborosTooltipModelRules.h"
#include <cassert>
#include <cmath>
#include <iostream>
#include <limits>
namespace R=FUI::OuroborosTooltipModelRules;
int main(){
    R::Selection iron{0x14,0x123,7,31,2,1,0,"iron#1"};
    auto enchanted=iron;enchanted.uid=8;enchanted.signature=75;
    assert(iron!=enchanted); // same base NIF/form is not the same inventory unit
    auto stolen=iron;stolen.owner=0x800;assert(iron!=stolen);
    auto leftHand=iron;leftHand.hand=2;assert(iron!=leftHand);
    auto staleIndex=iron;staleIndex.index=3;assert(iron!=staleIndex);
    R::Gate g;assert(!g.Ready());g.Select(10);assert(!g.Settled(10.05));assert(g.Settled(10.121));
    g.Prepare(42);
    assert(!g.Accept(42,true,true,true)); // previous GPU frame
    assert(!g.Accept(43,false,true,true));
    assert(!g.Accept(43,true,false,true));
    assert(!g.Accept(43,true,true,false));
    assert(g.Accept(43,true,true,true));g.Captured(10.2);assert(g.Ready());
    assert(!g.Accept(43,true,true,true)); // no duplicate harvest/texture copy without a fresh request
    assert(!g.Due(10.22));assert(g.Due(10.25));
    g.Select(10.3);assert(!g.Ready()&&!g.Accept(43,true,true,true));
    g.Prepare(43);assert(!g.Accept(43,true,true,true));assert(g.Accept(44,true,true,true));
    g.Captured(10.5);assert(g.Ready());
    assert(!g.Due(std::numeric_limits<double>::quiet_NaN()));
    const auto wide=R::Contain(1024,128,112,112);assert(wide.width==112&&wide.height==14);
    const auto tall=R::Contain(128,1024,112,112);assert(tall.width==14&&tall.height==112);
    const auto square=R::Contain(512,512,224,224);assert(square.width==224&&square.height==224);
    assert(R::Contain(0,1,112,112).width==0);
    assert(R::Contain(1,1,std::numeric_limits<float>::infinity(),112).width==0);
    std::cout<<"Selected-unit identity, source/stamp/parking gates, stale frame rejection, 24fps capture pacing and model aspect containment passed.\n";
}
