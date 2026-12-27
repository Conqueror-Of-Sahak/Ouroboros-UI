#pragma once
#include "ui/OuroborosLayout.h"
#include <imgui.h>
#include <algorithm>
namespace FUI::Theme {bool RasterAssetInfo(const char*,ImTextureID&,int&,int&);}
namespace FUI::OuroborosOriginalAssets81 {
using Rect=OuroborosLayout::Rect;
struct Asset {const char* path;Rect optical;float width,height;};
inline constexpr Asset Banner{"r82/banner.png",{111.00000000f,32.00000000f,596.00000000f,1988.00000000f},819.f,2048.f};
inline constexpr Asset EquipmentSlot{"r85/equipment-slot.png",{18.00000000f,16.00000000f,1622.00000000f,2015.00000000f},1657.f,2048.f};
inline constexpr Asset GlyphArmor{"r60/stat-armor.png",{0.00000000f,0.00000000f,256.00000000f,256.00000000f},256.f,256.f};
inline constexpr Asset GlyphCarry{"r60/stat-carry.png",{0.00000000f,0.00000000f,256.00000000f,256.00000000f},256.f,256.f};
inline constexpr Asset GlyphDamage{"r60/stat-damage.png",{0.00000000f,0.00000000f,256.00000000f,256.00000000f},256.f,256.f};
inline constexpr Asset GlyphFire{"r50/original-fire.png",{0.00000000f,0.00000000f,256.00000000f,256.00000000f},256.f,256.f};
inline constexpr Asset GlyphFrost{"r50/original-frost.png",{0.00000000f,0.00000000f,256.00000000f,256.00000000f},256.f,256.f};
inline constexpr Asset GlyphHealth{"r60/sigil-health.png",{0.00000000f,0.00000000f,256.00000000f,256.00000000f},256.f,256.f};
inline constexpr Asset GlyphMagicka{"r60/sigil-magicka.png",{0.00000000f,0.00000000f,256.00000000f,256.00000000f},256.f,256.f};
inline constexpr Asset GlyphPoison{"r50/original-poison.png",{0.00000000f,0.00000000f,256.00000000f,256.00000000f},256.f,256.f};
inline constexpr Asset GlyphShock{"r50/original-shock.png",{0.00000000f,0.00000000f,256.00000000f,256.00000000f},256.f,256.f};
inline constexpr Asset GlyphStamina{"r60/sigil-stamina.png",{0.00000000f,0.00000000f,256.00000000f,256.00000000f},256.f,256.f};
inline constexpr Asset GridCell{"r85/grid-cell.png",{0.00000000f,0.00000000f,2048.00000000f,2048.00000000f},2048.f,2048.f};
inline constexpr Asset JournalDetailMain{"r82/journal-detail-main.png",{151.00000000f,97.00000000f,1872.00000000f,1248.00000000f},2048.f,1365.f};
inline constexpr Asset JournalStripBrotherhood{"r82/journal-strip-brotherhood.png",{27.00000000f,236.00000000f,1994.00000000f,211.00000000f},2048.f,683.f};
inline constexpr Asset JournalStripCivilwar{"r82/journal-strip-civilwar.png",{26.00000000f,242.00000000f,1997.00000000f,247.00000000f},2048.f,683.f};
inline constexpr Asset JournalStripCollege{"r82/journal-strip-college.png",{17.00000000f,222.00000000f,2015.00000000f,238.00000000f},2048.f,683.f};
inline constexpr Asset JournalStripCompanions{"r82/journal-strip-companions.png",{29.00000000f,356.00000000f,1991.00000000f,269.00000000f},2048.f,965.f};
inline constexpr Asset JournalStripDaedric{"r82/journal-strip-daedric.png",{37.00000000f,371.00000000f,1975.00000000f,237.00000000f},2048.f,965.f};
inline constexpr Asset JournalStripDawnguard{"r82/journal-strip-dawnguard.png",{26.00000000f,373.00000000f,1997.00000000f,259.00000000f},2048.f,965.f};
inline constexpr Asset JournalStripDragonborn{"r82/journal-strip-dragonborn.png",{27.00000000f,230.00000000f,1994.00000000f,223.00000000f},2048.f,683.f};
inline constexpr Asset JournalStripMain{"r82/journal-strip-main.png",{14.00000000f,230.00000000f,2026.00000000f,222.00000000f},2048.f,683.f};
inline constexpr Asset JournalStripSide{"r82/journal-strip-side.png",{26.00000000f,345.00000000f,1997.00000000f,286.00000000f},2048.f,965.f};
inline constexpr Asset JournalStripThieves{"r82/journal-strip-thieves.png",{24.00000000f,232.00000000f,2000.00000000f,228.00000000f},2048.f,683.f};
inline constexpr Asset Lock{"r82/lock.png",{107.00000000f,220.00000000f,1149.00000000f,1616.00000000f},1365.f,2048.f};
inline constexpr Asset MenuFrame{"r82/menu-frame.png",{63.00000000f,61.00000000f,1922.00000000f,1058.00000000f},2048.f,1152.f};
inline constexpr Asset MenuLeather{"r82/menu-leather.png",{0.00000000f,0.00000000f,2048.00000000f,1152.00000000f},2048.f,1152.f};
inline constexpr Asset NordicDivider{"r82/nordic-divider.png",{17.00000000f,493.00000000f,2013.00000000f,48.00000000f},2048.f,1024.f};
inline constexpr Asset Pedestal{"r82/pedestal.png",{59.00000000f,266.00000000f,1930.00000000f,343.00000000f},2048.f,683.f};
inline constexpr Asset PortraitFrame{"r82/portrait-frame.png",{315.00000000f,95.00000000f,1394.00000000f,1743.00000000f},2048.f,2020.f};
inline constexpr Asset QuestBook{"r82/quest-book.png",{90.00000000f,42.00000000f,915.00000000f,1846.00000000f},1126.f,2048.f};
inline constexpr Asset QuestBrotherhood{"r82/quest-brotherhood.png",{0.00000000f,0.00000000f,2048.00000000f,683.00000000f},2048.f,683.f};
inline constexpr Asset QuestCivilwar{"r82/quest-civilwar.png",{0.00000000f,0.00000000f,2048.00000000f,683.00000000f},2048.f,683.f};
inline constexpr Asset QuestCollege{"r82/quest-college.png",{0.00000000f,0.00000000f,2048.00000000f,683.00000000f},2048.f,683.f};
inline constexpr Asset QuestCompanions{"r82/quest-companions.png",{0.00000000f,0.00000000f,2048.00000000f,683.00000000f},2048.f,683.f};
inline constexpr Asset QuestDaedric{"r82/quest-daedric.png",{0.00000000f,0.00000000f,2048.00000000f,683.00000000f},2048.f,683.f};
inline constexpr Asset QuestDawnguard{"r82/quest-dawnguard.png",{0.00000000f,0.00000000f,2048.00000000f,683.00000000f},2048.f,683.f};
inline constexpr Asset QuestDragonborn{"r82/quest-dragonborn.png",{0.00000000f,0.00000000f,2048.00000000f,683.00000000f},2048.f,683.f};
inline constexpr Asset QuestMain{"r82/quest-main.png",{0.00000000f,0.00000000f,2048.00000000f,683.00000000f},2048.f,683.f};
inline constexpr Asset QuestSide{"r82/quest-side.png",{0.00000000f,0.00000000f,2048.00000000f,683.00000000f},2048.f,683.f};
inline constexpr Asset QuestThieves{"r82/quest-thieves.png",{0.00000000f,0.00000000f,2048.00000000f,683.00000000f},2048.f,683.f};
inline constexpr Asset ResistFrame{"r82/resist-frame.png",{28.00000000f,233.00000000f,1991.00000000f,241.00000000f},2048.f,709.f};
inline constexpr Asset SculptedDivider{"r85/sculpted-divider.png",{42.00000000f,325.00000000f,1964.00000000f,50.00000000f},2048.f,683.f};
inline constexpr Asset StatFrame{"r82/stat-frame.png",{66.00000000f,61.00000000f,1915.00000000f,1388.00000000f},2048.f,1518.f};
inline constexpr Asset SystemStandingStone{"r82/system-standing-stone.png",{120.00000000f,90.00000000f,1800.00000000f,1205.00000000f},2048.f,1365.f};
inline constexpr Asset TabInventory{"r82/tab-inventory.png",{195.00000000f,120.00000000f,1657.00000000f,1388.00000000f},2048.f,1599.f};
inline constexpr Asset TabJournal{"r82/tab-journal.png",{194.00000000f,118.00000000f,1663.00000000f,1393.00000000f},2048.f,1599.f};
inline constexpr Asset TabMagic{"r82/tab-magic.png",{145.00000000f,185.00000000f,1757.00000000f,1222.00000000f},2048.f,1599.f};
inline constexpr Asset TabMap{"r82/tab-map.png",{194.00000000f,118.00000000f,1660.00000000f,1390.00000000f},2048.f,1599.f};
inline constexpr Asset TabPerks{"r82/tab-perks.png",{194.00000000f,117.00000000f,1661.00000000f,1393.00000000f},2048.f,1599.f};
inline constexpr Asset TabSystem{"r82/tab-system.png",{196.00000000f,119.00000000f,1657.00000000f,1392.00000000f},2048.f,1599.f};
inline constexpr Asset TooltipInk{"r82/tooltip-ink.png",{1.00000000f,211.00000000f,2046.00000000f,262.00000000f},2048.f,683.f};
inline constexpr Asset XpFrame{"r82/xp-frame.png",{16.00000000f,241.00000000f,2016.00000000f,200.00000000f},2048.f,683.f};
inline Rect Fit(const Asset&a,Rect d){const auto&b=a.optical;const float s=(std::min)(d.w/b.w,d.h/b.h);return {d.x+(d.w-b.w*s)*.5f-b.x*s,d.y+(d.h-b.h*s)*.5f-b.y*s,a.width*s,a.height*s};}
inline bool Paint(ImDrawList*d,const Asset&a,Rect box,ImU32 tint=IM_COL32_WHITE){ImTextureID t{};int w=0,h=0;if(!d||box.w<=0||box.h<=0||!Theme::RasterAssetInfo(a.path,t,w,h))return false;auto r=Fit(a,box);d->AddImage(t,{r.x,r.y},{r.Right(),r.Bottom()},{0,0},{1,1},tint);return true;}
}
