#ifndef _MSC_VER
#define __declspec(x)
#endif
#include "../compat/GridMenuState.cpp"
#include <cassert>
#include <iostream>
int main(){
    using namespace FUI;
    assert(OuroborosHUD_GetMenuStateV1()==0);
    UIRoot::session=true;UIRoot::live=true;
    assert(OuroborosHUD_GetMenuStateV1()==1);
    for(auto page:{OuroborosMenuTabs::Page::kSpells,OuroborosMenuTabs::Page::kSkills,OuroborosMenuTabs::Page::kEffects}){
        OuroborosMenuTabs::page=page;assert(OuroborosHUD_GetMenuStateV1()==2);
    }
    OuroborosMenuTabs::page=OuroborosMenuTabs::Page::kBackpack;
    for(auto mode:{LootBarter::Mode::kLoot,LootBarter::Mode::kBarter,LootBarter::Mode::kSteal,LootBarter::Mode::kPickpocket}){
        LootBarter::mode=mode;assert(OuroborosHUD_GetMenuStateV1()==2);
    }
    LootBarter::mode=LootBarter::Mode::kNormal;UIRoot::inspect=true;assert(OuroborosHUD_GetMenuStateV1()==2);
    UIRoot::inspect=false;UIRoot::live=false;assert(OuroborosHUD_GetMenuStateV1()==2);
    UIRoot::session=false;assert(OuroborosHUD_GetMenuStateV1()==0);
    std::cout<<"Production inventory bridge: Backpack, three tabs, four partner modes, inspection, suppression and close passed\n";
}
