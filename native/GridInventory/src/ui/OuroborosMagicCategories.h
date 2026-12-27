#pragma once
#include <algorithm>
#include <array>

namespace FUI::OuroborosMagicCategories {
// One navigation row. kind preserves the existing spell/power/shout/effect
// rendering and equip paths; school matches the existing SpellGroup values.
struct Category { const char* key; const char* label; int kind, school; };
inline constexpr std::array<Category,9> Items{{
    {"destruction","DESTRUCTION",0,3},
    {"alteration","ALTERATION",0,1},
    {"conjuration","CONJURATION",0,2},
    {"illusion","ILLUSION",0,4},
    {"restoration","RESTORATION",0,5},
    {"shouts","SHOUTS",2,0},
    {"powers","POWERS",1,0},
    {"effects","ACTIVE EFFECTS",3,0},
    {"all","ALL",0,0}
}};
inline int Clamp(int n) { return (std::clamp)(n,0,8); }
inline constexpr std::array<int,9> DisplayOrder{{0,1,2,3,4,5,6,7,8}};
// School zero is shared by non-school filters. Each keeps its own atlas cell.
inline constexpr int ArtForSchool(int school) {
    for (int i=0; i<5; ++i)
        if (Items[i].school==school) return i;
    return school==6 ? 6 : 8;
}
inline int Step(int n,int direction) {
 const auto it=std::find(DisplayOrder.begin(),DisplayOrder.end(),Clamp(n));
 const int at=static_cast<int>(it-DisplayOrder.begin());return DisplayOrder[(at+(direction<0?8:1))%9];
}
inline int ForKind(int kind) { return kind==3?7:kind==2?5:kind==1?6:8; }
}
