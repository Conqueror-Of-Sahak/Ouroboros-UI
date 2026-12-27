#include "../src/ExtraPotionRules.h"
#include <cassert>
#include <iostream>
using namespace OuroborosPotions;
int main() {
    const Potion frost{1,"Resist Frost",5,4}, invis{2,"Invisibility",2,6}, cure{3,"Cure Disease",1,0}, extra{4,"Waterbreathing",2,0};
    auto slots=Select({}, {extra,cure,invis,frost},3);
    assert(slots[0].id==1 && slots[1].id==2 && slots[2].id==3);
    auto reversed=Select(slots,{cure,frost,extra,invis},3);
    for(int i=0;i<3;++i) assert(reversed[i].id==slots[i].id);
    auto changed=invis;changed.count=1;changed.useSequence=8;
    auto consumed=Select(slots,{frost,changed,cure,extra},3);
    assert(consumed[1].id==2 && consumed[1].count==1 && consumed[1].useSequence==8);
    auto replaced=Select(slots,{frost,cure,extra},3);
    assert(replaced[0].id==1 && replaced[1].id==4 && replaced[2].id==3);
    auto empty=frost;empty.count=0;
    auto exhausted=Select(slots,{empty,invis,cure},3);
    assert(!exhausted[0].id && exhausted[1].id==2 && exhausted[2].id==3);
    auto duplicate=Select({}, {frost,frost,invis},3);
    assert(duplicate[0].id==1 && duplicate[1].id==2 && !duplicate[2].id);
    for(int count:{-1,0}) for(auto& p:Select(slots,{frost,invis,cure},count)) assert(!p.id);
    auto one=Select(slots,{frost,invis,cure},1);assert(one[0].id==1 && !one[1].id && !one[2].id);
    auto shared=frost;shared.sharedCooldown=true;
    assert(Select({}, {shared},3)[0].sharedCooldown);
    assert(JsonString("Potion \"A\"\\\n") == "\"Potion \\\"A\\\"\\\\\\u000a\"");
    assert(JsonString("Café") == "\"Café\"");
    std::cout<<"Favourite priority, stable slots, consumption, unfavourite replacement, exhaustion, limits and JSON escaping passed\n";
}
