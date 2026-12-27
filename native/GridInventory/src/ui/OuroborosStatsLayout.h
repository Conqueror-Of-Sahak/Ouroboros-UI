#pragma once
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosModernArch.h"
#include "ui/OuroborosConceptInventoryData62.h"
#include <array>
namespace FUI::OuroborosStatsLayout {
using Rect=OuroborosLayout::Rect;
// Live fields share the independently measured 6807 composition with the art.
struct StatCell { Rect bounds,icon,label,value; };
inline constexpr StatCell SourceCell(const OuroborosConceptInventoryData62::StatCellGeometry& cell) {
 return {OuroborosLayout::Concept(cell.bounds),OuroborosLayout::Concept(cell.icon),
         OuroborosLayout::Concept(cell.label),OuroborosLayout::Concept(cell.value)};
}
inline constexpr StatCell PoolCell(std::size_t index) {
 const auto& c=OuroborosInventoryLayout79::Pools[index];
 return {OuroborosLayout::Approved(c.bounds),OuroborosLayout::Approved(c.icon),OuroborosLayout::Approved(c.label),OuroborosLayout::Approved(c.value)};
}
inline constexpr StatCell EquipmentCell(std::size_t index) {
 const auto& c=OuroborosInventoryLayout79::Equipment[index];
 return {OuroborosLayout::Approved(c.bounds),OuroborosLayout::Approved(c.icon),OuroborosLayout::Approved(c.label),OuroborosLayout::Approved(c.value)};
}
inline constexpr StatCell ResistanceCell(std::size_t index) {
 const auto& c=OuroborosInventoryLayout79::Resists[index];
 return {OuroborosLayout::Approved(c.bounds),OuroborosLayout::Approved(c.icon),OuroborosLayout::Approved(c.label),OuroborosLayout::Approved(c.value)};
}
// R43: one proportional authoring space measured from the approved concept.
inline constexpr float ReferenceWidth=309.f, ReferenceHeight=552.f;
inline float Scale(const OuroborosLayout::Layout& l) {
 return (std::min)(l.left.w/ReferenceWidth,l.left.h/ReferenceHeight);
}
inline Rect Reference(const OuroborosLayout::Layout& l,Rect r) {
 const float x=l.left.w/ReferenceWidth, y=l.left.h/ReferenceHeight;
 return {l.left.x+r.x*x,l.left.y+r.y*y,r.w*x,r.h*y};
}
inline constexpr std::array<Rect,5> PartyCells{{
 {3,0,58,79},{64,0,58,79},{125,0,58,79},{186,0,58,79},{247,0,58,79}
}};
inline Rect PartyPortraitCell(const OuroborosLayout::Layout& layout, std::size_t slot,bool selected=false) {
 const auto& cells=selected?OuroborosInventoryLayout79::PartySelectedRects:OuroborosInventoryLayout79::PartyRects;
 return layout.Map(OuroborosLayout::Approved(cells[slot]));
}
inline Rect PartyPhotoCell(const OuroborosLayout::Layout& layout,std::size_t slot,bool selected=false){
 const auto& cells=selected?OuroborosInventoryLayout79::PartySelectedPhotos:OuroborosInventoryLayout79::PartyPhotos;
 return layout.Map(OuroborosLayout::Approved(cells[slot]));
}
inline Rect PartyTriggerCell(const OuroborosLayout::Layout& layout, bool next) {
 return layout.Map(OuroborosLayout::Approved(OuroborosInventoryLayout79::PartyTriggers[next?1:0]));
}
// slot is the portrait to the right of this joint. Round only the artwork;
// button bounds and pointer ownership retain their original reference geometry.
inline Rect PartyDivider(const OuroborosLayout::Layout& layout, std::size_t slot, float deviceX, float deviceY) {
 const auto left=PartyPortraitCell(layout,slot-1), right=PartyPortraitCell(layout,slot);
 const float sx=deviceX>0.f?deviceX:1.f, sy=deviceY>0.f?deviceY:1.f;
 const float w=(std::max)(1.f,std::round(8.f*layout.scale*sx));
 const float h=(std::max)(1.f,std::round(right.h*sy));
 return {std::round((left.Right()+right.x)*.5f*sx-w*.5f)/sx, std::round(right.y*sy)/sy, w/sx, h/sy};
}
inline constexpr Rect Accessory{12,519,25,25};
inline constexpr float AccessoryStep=48.f;
inline constexpr Rect Portrait{12,38,117,110};
inline constexpr Rect Resources{141,38,189,110};
inline constexpr Rect Experience{12,158,318,42};
inline constexpr Rect Primary{12,199,318,86};
inline constexpr Rect Resistances{12,318,318,58};
inline constexpr Rect Equipment{12,504,318,262};
struct Slot { const char* id; const char* icon; Rect box; const char* label=nullptr; };
// Relative to the space below the retained loadout tab strip. Explicit
// sizes give tiny rings real tiny frames while preserving all nine positions.
inline constexpr std::array<Slot,9> Slots{{
 {"necklace","necklace",{31,4,42,48}},
 {"head","head",{120,0,78,62}},
 {"ringR","ring",{249,13,34,36}},
 {"weapon","weapon",{10,68,84,94}},
 {"body","body",{112,68,94,94}},
 {"shieldL","shield",{224,68,84,94}},
 {"gaunt","gaunt",{24,174,56,56}},
 {"boots","boots",{129,168,60,62}},
 {"cape","cape",{235,166,62,80}}
}};
// Relative to the open character column. The slot ID is the existing live equipment owner.
inline constexpr std::array<Slot,10> CharacterSlots43{{
 {"head","head",OuroborosModernArch::Socket(0),"Helm"},
 {"body","body",OuroborosModernArch::Socket(2),"Chest"},
 {"gaunt","gaunt",OuroborosModernArch::Socket(4),"Gloves"},
 {"boots","boots",OuroborosModernArch::Socket(6),"Boots"},
 {"cape","cape",OuroborosModernArch::Socket(8),"Cape"},
 {"necklace","necklace",OuroborosModernArch::Socket(1),"Amulet"},
 {"ammo","ammo",OuroborosModernArch::Socket(3),"Ammunition"},
 {"shieldL","shield",OuroborosModernArch::Socket(5),"Shield"},
 {"weapon","weapon",OuroborosModernArch::Socket(7),"Weapon"},
 {"ringR","ring",OuroborosModernArch::Socket(9),"Ring"}
}};
// Equipment sockets keep their category geometry across empty/worn states.
// The item renderer contains each model inside that immutable envelope.
inline Rect FittedSlot(Rect box, int, int) { return box; }
}
