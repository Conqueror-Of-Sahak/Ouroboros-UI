#ifdef NDEBUG
#undef NDEBUG
#endif
#include "ui/OuroborosCarrySlots.h"
#include "ui/OuroborosProfile.h"
#include <cassert>
#include <limits>
#include <iostream>

int main(){
    using namespace FUI::OuroborosCarrySlots;
    using namespace FUI::OuroborosProfile;
    // Real capacity sequence: base board, stamina investment, enchantment,
    // potion, potion expiry, unequip. No stamina bonus is counted twice.
    const int permanent=StaminaCells(150,100,10,6);
    assert(permanent==20 && StaminaInvestments(150,100,10,6)==5);
    const float own=50000,base=300,stamina=25;
    auto count=[&](float points){return BaseCells+Combined(permanent,
        Bonus(ExternalPoints(own+base+stamina+points,own,base,stamina),10,50),LockedCells);};
    assert(count(0)==BaseCells+20);assert(count(50)==BaseCells+25);assert(count(150)==BaseCells+35);
    assert(count(50)==BaseCells+25);assert(count(0)==BaseCells+20);
    // The overload ability must not become fifty phantom bonus slots.
    assert(Bonus(ExternalPoints(50375-1000000,own-1000000,base,stamina),10,50)==5);
    assert(Bonus(9.9f,10,50)==0);assert(Bonus(10,10,50)==1);
    assert(Bonus(15+15,10,50)==3);assert(Bonus(50000,10,50)==50);
    assert(Bonus(-50,10,50)==0);assert(Bonus(50,0,50)==0);
    assert(Bonus(NAN,10,50)==0);assert(Bonus(INFINITY,10,50)==0);
    assert(Combined(128,10,LockedCells)==LockedCells);assert(Combined(132,50,LockedCells)==LockedCells);
    // Potion expiry locks only the borrowed cells; permanent cells survive.
    for(int cell=0;cell<TotalCells;cell++){
        const bool before=Owned(cell%Columns,cell/Columns,Combined(permanent,15,LockedCells));
        const bool after=Owned(cell%Columns,cell/Columns,Combined(permanent,5,LockedCells));
        if(before&&!after)assert(cell>=BaseCells+25&&cell<BaseCells+35);
    }
    assert(Describe(50,300,10)=="Unlocks 5 inventory slots for 300 seconds.");
    assert(Describe(10,0,10,false,true)=="Unlocks 1 inventory slot while equipped.");
    assert(Describe(15,60,10)=="Adds 1.5 Carry Slots for 60 seconds. Combined bonuses unlock whole slots.");
    assert(Describe(50,0,0)=="Carry-slot bonuses are disabled.");
    assert(Describe(50,30,10,true).find("Reduces bonus inventory capacity by 5 slots")!=std::string::npos);
    const auto desc=Rewrite("Resist frost by 20%. Carry weight increases by 50.0 points. Remain silent.",Describe(50,0,10));
    assert(desc.find("Resist frost by 20%.")!=std::string::npos);
    assert(desc.find("Unlocks 5 inventory slots.")!=std::string::npos);
    assert(desc.find("Remain silent.")!=std::string::npos);
    assert(desc.find("50.0")==std::string::npos && desc.find("0 points")==std::string::npos);
    std::cout<<"Carry slot conversion, effect expiry, stamina independence, caps and descriptions passed.\n";
}
