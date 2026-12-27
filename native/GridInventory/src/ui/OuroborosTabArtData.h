#pragma once
#include <array>
#include <string_view>
namespace FUI::OuroborosTabWater {
struct Art {const char* name;float x0,y0,x1,y1,ax,ay;};
inline constexpr std::array<Art,12> Assets{{
    {"ouroboros_magic_alteration_v061.png",0.17384370f,0.03987241f,0.84529506f,0.95773525f,0.67501926f,0.91643142f},
    {"ouroboros_magic_conjuration_v061.png",0.07496013f,0.06379585f,0.96172249f,0.94657097f,0.64110946f,0.90684609f},
    {"ouroboros_magic_destruction_v061.png",0.07575758f,0.03189793f,0.92503987f,0.97448166f,0.51952014f,0.93206539f},
    {"ouroboros_magic_effects_v061.png",0.08452951f,0.03030303f,0.94736842f,0.97687400f,0.48329428f,0.93427831f},
    {"ouroboros_magic_illusion_v061.png",0.19377990f,0.04704944f,0.94657097f,0.97767145f,0.74828891f,0.93579346f},
    {"ouroboros_magic_powers_v061.png",0.15071770f,0.00558214f,0.87878788f,0.99362041f,0.53785779f,0.94915869f},
    {"ouroboros_magic_restoration_v061.png",0.06539075f,0.04625199f,0.94816587f,0.92822967f,0.48826847f,0.88854067f},
    {"ouroboros_magic_shouts_v061.png",0.02631579f,0.13476874f,0.97767145f,0.91068581f,0.46566212f,0.87576954f},
    {"ouroboros_tab_inventory_v061.png",0.03588517f,0.01355662f,0.98405104f,0.98724083f,0.19000000f,0.93000000f},
    {"ouroboros_tab_magic_v061.png",0.29904306f,0.01435407f,0.75837321f,0.98963317f,0.43000000f,0.93000000f},
    {"ouroboros_tab_map_v061.png",0.01275917f,0.01355662f,0.98724083f,0.98803828f,0.50000000f,0.94418660f},
    {"ouroboros_tab_skill_tree_v061.png",0.02153110f,0.01913876f,0.98883573f,0.98405104f,0.50000000f,0.93000000f},
}};
inline const Art* Find(std::string_view name){for(const auto& a:Assets)if(a.name==name)return &a;return nullptr;}
}
