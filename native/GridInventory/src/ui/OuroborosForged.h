#pragma once
#include <RE/Skyrim.h>
#include <string_view>
#include "ui/OuroborosCatalogue.h"
#include "ui/OuroborosInventoryArt.h"
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosBrownLeather.h"
#include "ui/OuroborosBookCover.h"
#include "ui/OuroborosModernArch.h"
#include "ui/OuroborosConceptInventory62.h"
#include "ui/Theme.h"
#include "ui/IconCache.h"
#include "ui/UIRoot.h"
#include <cstdio>

namespace FUI::OuroborosForged {
using Rect=OuroborosLayout::Rect;
using Layout=OuroborosLayout::Layout;
inline constexpr ImU32 Rule=IM_COL32(117,117,117,156);
inline bool Image(ImDrawList* dl,const char* file,Rect r,bool contain=false,ImU32 tint=IM_COL32_WHITE,bool contact=false){
    ImTextureID id{};int w=0,h=0;
    if(!Theme::RasterAssetInfo(file,id,w,h)||w<=0||h<=0)return false;
    if(contain){
        const float k=(std::min)(r.w/w,r.h/h);
        r.x+=(r.w-w*k)*.5f;r.y+=(r.h-h*k)*.5f;r.w=w*k;r.h=h*k;
    }
    if(contact)OuroborosInventoryArt::ContactRect(dl,id,{r.x,r.y},{r.Right(),r.Bottom()},Theme::Scale());
    dl->AddImage(id,{r.x,r.y},{r.Right(),r.Bottom()},{0,0},{1,1},tint);return true;
}
inline ImU32 BrownColour(OuroborosBrownLeather::Colour c){return IM_COL32(c.r,c.g,c.b,c.a);}
using BrownSurface=OuroborosBookCover::Surface;
// Keep the previous helper name for its callers; it now renders the selected
// complete authored surface, with any subregion sampled from that same image.
inline void BrownLeather(ImDrawList* dl,Rect canvas,Rect area,float scale=Theme::Scale(),OuroborosBookCover::Kind family=OuroborosBookCover::Kind::Wide){
    BrownSurface(canvas,scale,family).Paint(dl,area);
}
inline void StatsHousing(ImDrawList* dl,const Layout& l){
    OuroborosBookCover::PaintDynamicPanel(dl,l.left,l.scale);
    const auto r=l.left;OuroborosInventoryArt::PaintOverride(OuroborosInventoryArt::Place::StatsFrame,dl,{r.x,r.y},{r.Right(),r.Bottom()},6*l.scale);
}
inline void Housing(ImDrawList* dl,const Layout& l){
    // Physical black recess outside the actual current game-world aperture.
    OuroborosConceptInventory62::Underlay(dl,l);
}
inline void ArchFrame(ImDrawList* dl,const Layout& l){
    // Original static carving only. Character, items, names and values were
    // excluded from the source UV mesh, so every content owner remains live.
    OuroborosConceptInventory62::Shell(dl,l);
    OuroborosConceptInventory62::GridFrame(dl,l);
}
inline void Socket(ImDrawList* dl,Rect r,float scale,std::string_view slot){
    const auto place=OuroborosInventoryArt::Equipment(slot);
    if(place!=OuroborosInventoryArt::Place::Count &&
       OuroborosInventoryArt::PaintOverride(place,dl,{r.x,r.y},{r.Right(),r.Bottom()},6.f*scale))return;
    OuroborosMenuFinish80::InkSlot(dl,r);

}
inline const char* Equipment(std::string_view slot){
    if(slot=="head")return "r60/helm.png";
    if(slot=="body")return "r60/cuirass.png";
    if(slot=="gaunt")return "r60/gloves.png";
    if(slot=="boots")return "r60/boots.png";
    if(slot=="necklace")return "r60/amulet.png";
    if(slot=="ammo")return "r60/quiver.png";
    if(slot=="shieldL")return "r60/shield.png";
    if(slot=="weapon")return "r60/longsword.png";
    if(slot=="cape")return "r60/cloak.png";
    return "r60/sapphire-ring.png";
}
inline int Category(RE::TESBoundObject* object){
    using namespace OuroborosCatalogue;
    if(!object)return Goods;
    switch(object->GetFormType()){
    case RE::FormType::Weapon:case RE::FormType::Armor:case RE::FormType::Ammo:return Arms;
    case RE::FormType::AlchemyItem:case RE::FormType::Ingredient:return Alchemy;
    case RE::FormType::Book:case RE::FormType::Scroll:return Books;
    case RE::FormType::KeyMaster:return Keys;
    default:return Goods;
    }
}
// Item artwork is always captured from the loaded game record and winning meshes/textures.
inline const OuroborosGridIconFit::Upright* CarryPose(const IconCache::Icon& icon, RE::TESBoundObject* object, bool tall) {
    if (tall && icon.gridPose.height>0 && object &&
        (object->Is(RE::FormType::Weapon) || object->Is(RE::FormType::Ammo))) return &icon.gridPose;
    return icon.naturalPose.height>0 ? &icon.naturalPose : nullptr;
}
inline float GridIconInset() { return (std::max)(2.5f, 2.5f*Theme::Scale()); }
template<class Occupied, class Draw>
inline void PaintInFootprint(ImDrawList* dl, bool shaped, int columns, int rows,
                             ImVec2 lo, ImVec2 hi, Occupied occupied, Draw draw) {
    if (!shaped) { draw(); return; }
    OuroborosGridIconFit::FootprintClips(columns,rows,lo.x,lo.y,hi.x,hi.y,GridIconInset(),occupied,
        [&](const OuroborosGridIconFit::Clip& r) {
            dl->PushClipRect({r.left,r.top},{r.right,r.bottom},true);
            draw();
            dl->PopClipRect();
        });
}
inline float SocketIconInset() { return (std::max)(5.f, 5.f*Theme::Scale()); }

inline bool AccessoryArt(ImDrawList* dl,std::string_view role,ImVec2 lo,ImVec2 hi) {
    const float rim=SocketIconInset();
    lo={std::ceil(lo.x+rim),std::ceil(lo.y+rim)};
    hi={std::floor(hi.x-rim),std::floor(hi.y-rim)};
    dl->PushClipRect(lo,hi,true);
    const bool drawn=Theme::RasterDesignIcon45(dl,role=="cape"?"ouroboros_cape_r45.png":"ouroboros_pauldron_r45.png",lo,hi);
    dl->PopClipRect();
    return drawn;
}
inline void BoxText(ImDrawList* dl,Rect r,const char* label,float px,bool left=false){
    auto* face=UIRoot::ReferenceFont();px=Theme::SnapAbs(px);
    const float w=face->CalcTextSizeA(px,10000,0,label).x;
    dl->PushClipRect({r.x,r.y},{r.Right(),r.Bottom()},true);
    dl->AddText(face,px,{left?r.x:r.x+(r.w-w)*.5f,r.y+(r.h-px)*.5f},IM_COL32(215,215,215,255),label);
    dl->PopClipRect();
}
inline bool Button(Rect r,const char* id,const char* tip){
    ImGui::SetCursorScreenPos({r.x,r.y});
    const bool changed=ImGui::InvisibleButton(id,{r.w,r.h});
    if(ImGui::IsItemHovered())ImGui::SetTooltip("%s",tip);
    return changed;
}
// The removed category box cannot leave an invisible active filter behind.
inline void Filters(const Layout&,int& selected,bool){selected=OuroborosCatalogue::All;}
inline void BoardScrollMarker(const Layout& l,int first,int rows,int visible=OuroborosLayout::kVisibleMainRows){
    if(rows<=visible)return;
    auto* dl=ImGui::GetWindowDrawList();const float unit=OuroborosLayout::kConceptToReference*l.scale;
    const float x=l.grid.Right()+3*unit,width=2*unit,thumb=l.grid.h*visible/rows;
    const float y=l.grid.y+l.grid.h*first/rows;
    dl->AddRectFilled({x,l.grid.y},{x+width,l.grid.Bottom()},IM_COL32(90,95,93,48));
    dl->AddRectFilled({x,y},{x+width,y+thumb},IM_COL32(164,169,159,120));
}
inline int StorageHeadings(const Layout& l,int selected){
    auto* dl=ImGui::GetWindowDrawList();int clicked=0;
    constexpr const char* labels[]={"Quest Items","Keys"};
    constexpr const char* captions[]={"QUEST ITEMS","KEYS"};
    for(int i=0;i<2;++i){const auto r=l.Map(OuroborosLayout::kStorageTabs[i]);
        if(Button(r,labels[i],labels[i]))clicked=i+1;
        if(selected==i+1)dl->AddRectFilled({r.x+2,r.y+2},{r.Right()-2,r.Bottom()-2},IM_COL32(150,165,170,24));
        // Clean R79 frames contain no baked labels. Match the preview's live
        // Concept Roman captions in the existing logical tab rectangles.
        BoxText(dl,r,captions[i],17.5f*OuroborosLayout::kConceptToReference*l.scale);
    }
    return clicked;
}
}
