#include "ui/OuroborosRarityRules.h"
#include <cassert>
#include <limits>
#include <iostream>
using namespace FUI::OuroborosRarityRules;
int main(){
 for(unsigned points=0;points<=20;++points)assert(Band(points)==(points==0?0:points<=3?1:points<=6?2:points<=9?3:4));
 assert(Points(0x07a0fb,8)==3 && Points(0x07a0fb,2)==1);
 assert(Points(0x049507,5)==2 && Points(0x0b7a35,3)==3);
 assert(Points(999,1000)==1 && Points(999,std::numeric_limits<float>::quiet_NaN())==0);
 assert(ShortName("Antivenom Steel Plate Armor of Triumph (Exquisite)","Steel Plate Armor")=="Steel Plate Armor");
 assert(ShortName("Unwarding Ebony Greatsword of Depletion (Epic)","Ebony Greatsword")=="Ebony Greatsword");
 assert(ShortName("Cleaving Steel Horned Helmet of Nullification (Fine)","Steel Horned Helmet")=="Steel Horned Helmet");
 for(auto name:{"Dawnbreaker","Dawn of My Journey","Steel Sword (Fine)","Steel Sword of Flames","Aman's Blade"})assert(ShortName(name,"Steel Sword")==name);
 assert(ShortName("Windshear","Windshear")=="Windshear");
 assert(ShortName("Custom","Too long") == "Custom");
 std::cout<<"Standalone rarity boundaries and generated-name cleanup passed.\n";
}
