#pragma once
#include <algorithm>
#include <cmath>
#include <string_view>

namespace FUI::OuroborosBulk {
struct Size { int w,h; };
struct Band { float weight; int w,h; };
struct Profile { std::string_view category; Band bands[7]; };
// Minimum inclusive weight of one unit, followed by upright grid width and height.
// The preview embeds these same rows. Unused entries are zero-filled after the first band.
inline constexpr Profile profiles[] = {
    {"ammo_arrow", {{0,1,4}}},
    {"ammo_bolt", {{0,1,3}}},
    {"armor_accessory", {{0,1,2}, {2,2,2}, {8,2,3}, {18,3,3}, {35,3,4}}},
    {"armor_amulet", {{0,1,1}, {3,1,2}, {10,2,2}, {35,2,3}}},
    {"armor_body_heavy", {{0,3,3}, {16,4,4}, {35,5,5}, {56,5,6}, {80,6,6}}},
    {"armor_body_light", {{0,2,3}, {5,3,3}, {12,3,4}, {24,4,4}, {38,4,5}, {60,5,5}}},
    {"armor_cape", {{0,1,1}, {3,1,2}, {8,2,2}, {15,2,3}, {30,3,3}}},
    {"armor_circlet", {{0,1,2}, {3,2,2}, {10,2,3}, {22,3,3}}},
    {"armor_cloth", {{0,1,2}, {2,2,2}, {7,2,3}, {15,3,3}, {30,3,4}}},
    {"armor_feet", {{0,1,2}, {3,2,2}, {10,2,3}, {23,3,3}}},
    {"armor_gloves", {{0,1,2}, {5,2,2}, {12,2,3}, {28,3,3}}},
    {"armor_hands", {{0,1,2}, {5,2,2}, {12,2,3}, {28,3,3}}},
    {"armor_head", {{0,1,2}, {3,2,2}, {10,2,3}, {22,3,3}}},
    {"armor_hood", {{0,1,2}, {3,2,2}, {10,2,3}, {22,3,3}}},
    {"armor_pauldron", {{0,1,2}, {2,2,2}, {8,2,3}, {18,3,3}, {35,3,4}}},
    {"armor_ring", {{0,1,1}, {3,1,2}, {10,2,2}, {35,2,3}}},
    {"armor_shield", {{0,2,2}, {7,2,3}, {15,3,3}, {25,3,4}, {42,4,4}}},
    {"armor_shoes", {{0,1,2}, {3,2,2}, {10,2,3}, {23,3,3}}},
    {"book", {{0,1,2}, {4,2,2}, {10,2,3}, {25,3,3}}},
    {"book_note", {{0,1,1}, {2,1,2}, {8,2,2}, {20,2,3}}},
    {"book_skill", {{0,1,2}, {4,2,2}, {10,2,3}, {25,3,3}}},
    {"book_spell", {{0,1,2}, {4,2,2}, {10,2,3}, {25,3,3}}},
    {"food", {{0,1,1}, {2,1,2}, {5,2,2}, {12,2,3}, {22,3,3}, {45,3,4}}},
    {"food_drink", {{0,1,1}, {1.5,1,2}, {4,2,2}, {12,2,3}, {30,3,3}}},
    {"food_raw", {{0,1,1}, {2,1,2}, {5,2,2}, {12,2,3}, {22,3,3}, {45,3,4}}},
    {"food_venison", {{0,2,1}}},
    {"ingredient", {{0,1,1}, {3,1,2}, {10,2,2}, {35,2,3}}},
    {"key", {{0,1,1}, {3,1,2}, {10,2,2}, {35,2,3}}},
    {"misc", {{0,1,1}, {3,1,2}, {7,2,2}, {15,2,3}, {30,3,3}, {55,4,4}, {90,5,5}}},
    {"misc_animalpart", {{0,1,1}, {2,1,2}, {5,2,2}, {12,2,3}, {22,3,3}, {45,3,4}}},
    {"misc_clutter", {{0,1,1}, {3,1,2}, {7,2,2}, {15,2,3}, {30,3,3}, {55,4,4}, {90,5,5}}},
    {"misc_gem", {{0,1,1}, {3,1,2}, {10,2,2}, {35,2,3}}},
    {"misc_hide", {{0,2,2}, {5,2,3}, {12,3,3}, {25,3,4}}},
    {"misc_horn", {{0,1,2}}},
    {"misc_ingot", {{0,2,1}}},
    {"misc_lantern", {{0,1,2},{12,2,2},{24,2,3},{45,3,3},{80,3,4}}},
    {"misc_ore", {{0,2,1}}},
    {"misc_tool", {{0,1,2}, {3,2,2}, {10,2,3}, {24,3,3}, {40,3,4}}},
    {"poison", {{0,1,1}, {1.5,1,2}, {4,2,2}, {12,2,3}, {30,3,3}}},
    {"potion", {{0,1,1}, {1.5,1,2}, {4,2,2}, {12,2,3}, {30,3,3}}},
    {"scroll", {{0,2,1}, {3,3,1}, {10,3,2}, {30,4,2}}},
    {"soulgem", {{0,1,1}, {2,1,2}, {8,2,2}, {20,2,3}, {50,3,3}}},
    {"weap_battleaxe", {{0,2,4}, {16,2,5}, {30,3,5}, {54,3,6}, {80,4,6}}},
    {"weap_bow", {{0,2,4}, {14,2,5}, {30,3,5}, {55,3,6}}},
    {"weap_crossbow", {{0,2,3}, {12,3,3}, {22,3,4}, {40,4,4}}},
    {"weap_dagger", {{0,1,2}, {5,1,3}, {12,2,3}, {28,2,4}}},
    {"weap_greatsword", {{0,2,4}, {12,2,5}, {45,3,5}, {70,3,6}}},
    {"weap_mace", {{0,1,3}, {10,2,3}, {18,2,4}, {32,3,4}, {55,3,5}}},
    {"weap_other", {{0,1,2}, {5,1,3}, {12,2,3}, {24,2,4}, {45,3,5}}},
    {"weap_staff", {{0,1,3}, {10,1,4}, {16,2,4}, {30,2,5}, {55,3,5}}},
    {"weap_sword", {{0,1,3}, {10,1,4}, {16,2,4}, {30,2,5}, {55,3,5}}},
    {"weap_waraxe", {{0,1,3}, {10,2,3}, {18,2,4}, {32,3,4}, {55,3,5}}},
    {"weap_warhammer", {{0,2,4}, {16,2,5}, {30,3,5}, {54,3,6}, {80,4,6}}},
};
inline Size Cells(std::string_view category, float weight) {
    const auto* end=profiles+sizeof(profiles)/sizeof(profiles[0]);
    const auto* profile=std::lower_bound(profiles,end,category,
        [](const Profile& row, std::string_view key){return row.category<key;});
    if (profile==end || profile->category!=category) return Cells("misc",weight);
    Size result{profile->bands[0].w,profile->bands[0].h};
    if (!std::isfinite(weight)) return result;
    for (const Band& band : profile->bands) {
        if (band.w==0 || weight<band.weight) break;
        result={band.w,band.h};
    }
    return result;
}

// Unclassified clutter and tools can vary from hand tools to a full-size ladder.
// Use the two longest positive record extents. A mesh is never loaded to size a tile.
inline Size RigidBounds(Size size, int x, int y, int z) {
    if (x<0 || y<0 || z<0 || (std::max)({x,y,z})==0) return size;
    int axes[]={x,y,z};
    std::sort(axes,axes+3);
    const auto cells=[](int units){return units<=0 ? 1 : (std::clamp)(1+(units-1)/32,1,6);};
    const int shortSide=cells(axes[1]),longSide=cells(axes[2]);
    if(size.w>size.h) return {(std::max)(size.w,longSide),(std::max)(size.h,shortSide)};
    return {(std::max)(size.w,shortSide),(std::max)(size.h,longSide)};
}
}
