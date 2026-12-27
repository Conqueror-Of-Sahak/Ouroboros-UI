#pragma once
#include <string_view>
namespace FUI::OuroborosEquipmentArtR31 {
struct Profile {const char* id;const char* asset;float x,y,w,h,imageW,imageH;};
inline constexpr float Opacity=.82f;
inline constexpr float Footprint=.86f;
inline constexpr Profile Profiles[]={
 {"necklace","ouroboros_empty_amulet.png",47.f,24.f,1488.f,2000.f,1590.f,2048.f},
 {"head","ouroboros_empty_head.png",435.f,31.f,1170.f,1272.f,2048.f,1342.f},
 {"ringR","ouroboros_empty_ring.png",32.f,214.f,1984.f,1166.f,2048.f,1604.f},
 {"weapon","ouroboros_empty_weapon.png",179.f,24.f,573.f,2000.f,931.f,2048.f},
 {"body","ouroboros_empty_body.png",94.f,24.f,1713.f,2000.f,1901.f,2048.f},
 {"shieldL","ouroboros_empty_shield.png",78.f,24.f,1256.f,2000.f,1420.f,2048.f},
 {"gaunt","ouroboros_empty_gaunt.png",24.f,125.f,1953.f,1798.f,2001.f,2048.f},
 {"boots","ouroboros_empty_boots.png",225.f,24.f,1396.f,2000.f,1846.f,2048.f},
 {"ringL","ouroboros_empty_ring.png",32.f,214.f,1984.f,1166.f,2048.f,1604.f},
 {"circlet","ouroboros_empty_circlet.png",24.f,225.f,2000.f,481.f,2048.f,939.f},
 {"ammo","ouroboros_empty_ammo.png",148.f,24.f,527.f,2000.f,830.f,2048.f},
 {"acc2","ouroboros_empty_belt.png",24.f,202.f,2000.f,511.f,2048.f,923.f},
 {"accM","ouroboros_empty_belt.png",24.f,202.f,2000.f,511.f,2048.f,923.f},
 {"accessory","ouroboros_empty_accessory.png",460.f,27.f,1129.f,1735.f,2048.f,1789.f},
};
inline const Profile& Find(std::string_view id){for(const auto& p:Profiles)if(id==p.id)return p;return Profiles[13];}
}
