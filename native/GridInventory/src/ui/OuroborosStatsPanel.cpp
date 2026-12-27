#include "ui/OuroborosStatsPanel.h"
#include "ui/OuroborosFogMorph.h"
#include "ui/OuroborosForged.h"
#include "ui/OuroborosStatsLayout.h"
#include "ui/OuroborosConceptInventory62.h"
#include "ui/OuroborosApprovedReference79.h"
#include "ui/OuroborosCrystalBar.h"
#include "ui/Grid.h"
#include "ui/UIRoot.h"
#include "game/OuroborosParty.h"
#include "game/OuroborosPortrait.h"
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cfloat>
#include <string>

namespace FUI::OuroborosStatsPanel {
namespace {
using Rect=OuroborosLayout::Rect;
void Text(ImDrawList* dl,ImFont* face,Rect r,const char* text,float px,int align,ImU32 colour=IM_COL32(238,238,238,255)){
    if(!dl||!face||!text||!*text||r.w<=0||r.h<=0||px<=0)return;
    px=(std::min)(r.h,px);
    float natural=face->CalcTextSizeA(px,FLT_MAX,0,text).x;
    // Dynamic text retains its intended size; long names clip with an ellipsis.
    std::string clipped;
    if(natural>r.w){const float ellipsis=face->CalcTextSizeA(px,FLT_MAX,0,"...").x;const char* end=text;
        face->CalcTextSizeA(px,(std::max)(1.f,r.w-ellipsis),0,text,nullptr,&end);clipped.assign(text,end);clipped+="...";text=clipped.c_str();natural=face->CalcTextSizeA(px,FLT_MAX,0,text).x;}
    const float x=r.x+(align==0?(std::max)(0.f,(r.w-natural)*.5f):align>0?(std::max)(0.f,r.w-natural):0);
    dl->PushClipRect({r.x,r.y},{r.Right(),r.Bottom()},true);
    dl->AddText(face,px,{x,r.y+(r.h-px)*.5f},colour,text);dl->PopClipRect();
}
constexpr float left = 1137.f+OuroborosLayout::kStatsShift, top = 116.f-OuroborosLayout::kStatsLift, width = 311.f, column = width / 3.f;
constexpr ImU32 ink = IM_COL32(228,230,232,255);
struct Stat {
    const char* label;
    OuroborosInventoryArt::Place place;
    const char* icon;
    ImU32 colour;
};
using Place = OuroborosInventoryArt::Place;
using AV = RE::ActorValue;
constexpr Stat pools[] = {
    {"HEALTH", Place::HealthIcon, "r60/sigil-health.png", IM_COL32(238,150,148,255)},
    {"MAGICKA", Place::MagickaIcon, "r60/sigil-magicka.png", IM_COL32(157,206,237,255)},
    {"STAMINA", Place::StaminaIcon, "r60/sigil-stamina.png", IM_COL32(186,219,152,255)}
};
constexpr Stat equipment[] = {
    {"ARMOR", Place::ArmorIcon, "r60/stat-armor.png", IM_COL32(194,206,220,255)},
    {"DAMAGE", Place::DamageIcon, "r60/stat-damage.png", IM_COL32(228,173,161,255)},
    {"CARRY SLOTS", Place::CarryIcon, "r60/stat-carry.png", IM_COL32(193,201,213,255)}
};
constexpr Stat resists[] = {
    {"FIRE", Place::FireIcon, "r50/original-fire.png", IM_COL32(230,163,141,255)},
    {"FROST", Place::FrostIcon, "r50/original-frost.png", IM_COL32(168,220,235,255)},
    {"SHOCK", Place::ShockIcon, "r50/original-shock.png", IM_COL32(131,181,237,255)},
    {"POISON", Place::PoisonIcon, "r50/original-poison.png", IM_COL32(191,217,146,255)}
};
constexpr Stat regen[] = {
    {"Health regeneration", Place::RegenHealthIcon, "r50/original-regen_health.png", ink},
    {"Magicka regeneration", Place::RegenMagickaIcon, "r50/original-regen_magicka.png", ink},
    {"Stamina regeneration", Place::RegenStaminaIcon, "r50/original-regen_stamina.png", ink}
};
constexpr Stat coins{"Septims", Place::GoldIcon, "r60/coins.png", ink};
constexpr Rect primaryCell(int i) { return {left+i*column, top+194, column, 97}; }
Rect StatSource(Place place) {
    switch(place){
    case Place::HealthIcon:return {871,425,31,28};
    case Place::MagickaIcon:return {956,422,29,32};
    case Place::StaminaIcon:return {1037,425,39,29};
    case Place::ArmorIcon:return {871,502,31,30};
    case Place::DamageIcon:return {955,501,34,31};
    case Place::CarryIcon:return {1043,500,33,32};
    case Place::FireIcon:return {894,574,29,33};
    case Place::FrostIcon:return {1022,576,34,32};
    case Place::ShockIcon:return {894,648,28,31};
    case Place::PoisonIcon:return {1025,649,27,30};
    case Place::RegenHealthIcon:return {861,725,27,21};
    case Place::RegenMagickaIcon:return {861,748,26,25};
    case Place::RegenStaminaIcon:return {859,775,32,19};
    case Place::GoldIcon:return {871,810,34,26};
    default:return {};
    }
}
void StatIcon(ImDrawList* dl,const Stat& stat,Rect box,float scale) {
    if(OuroborosInventoryArt::PaintOverride(stat.place,dl,{box.x,box.y},{box.Right(),box.Bottom()},2*scale))return;
    const auto source=StatSource(stat.place);
    // Resource icons already have alpha; do not sample a black screenshot tile.
    OuroborosForged::Image(dl,stat.icon,box,true);
}
}

Rect LedgerRect(const OuroborosLayout::Layout& l) { return l.Map({left,top+534,width,42}); }
Rect CarryControl(const OuroborosLayout::Layout& l) { return l.Map(primaryCell(2)); }

void DrawIdentity(const OuroborosLayout::Layout& l,const OuroborosParty::Snapshot* selected) {
    if(!selected)return;
    using namespace OuroborosLayout;
    namespace A=OuroborosInventoryLayout79;
    namespace R=OuroborosApprovedReference79;
    auto* dl=ImGui::GetWindowDrawList();auto* face=UIRoot::ReferenceFont();
    const float z=kConceptToReference*l.scale;
    const auto label=[&](Rect box,const char* text,float px,int align=0,ImU32 colour=ink){Text(dl,face,l.Map(box),text,px*z,align,colour);};
    const auto field=[&](A::Rect box,const char* text,float px,int align=-1,ImU32 colour=ink){label(Approved(box),text,px,align,colour);};
    const auto finite=[&](AV key){const float n=selected->Value(key);return std::isfinite(n)?n:0.f;};
    const auto portrait=OuroborosConceptInventory62::Screen(l,{A::Portrait.x,A::Portrait.y,A::Portrait.w,A::Portrait.h});
    if(!OuroborosPortrait::DrawMaskedActor(dl,{portrait.x,portrait.y},{portrait.Right(),portrait.Bottom()},selected->actor.id,R::IdentityPortraitInterior))
        Text(dl,face,portrait,"...",14*z,0,IM_COL32(153,156,158,255));
    // The portrait/identity header and the lower statistics card are separate
    // owners. No old name/portrait/XP well remains inside the stats housing.
    const auto chromeFirst79=static_cast<unsigned>(dl->IdxBuffer.Size);
    OuroborosConceptInventory62::Stats(dl,l);
    OuroborosFogMorph::KeepSharedArtwork(dl,chromeFirst79);
    std::string name=selected->actor.name;
    for(auto& c:name)if(c>='a'&&c<='z')c=static_cast<char>(c-'a'+'A');
    field(A::Name,name.c_str(),18.f);
    const std::string identity=selected->actor.race+" · Level "+std::to_string(selected->actor.level);
    field(A::RaceLevel,identity.c_str(),14.f);
    char value[96];
    if(selected->actor.id==0x14&&std::isfinite(selected->experience)&&std::isfinite(selected->levelThreshold)&&selected->levelThreshold>0){
        const auto track=l.Map(kIdentityXP);
        const float progress=(std::clamp)(selected->experience/selected->levelThreshold,0.f,1.f);
        OuroborosCrystalBar::Draw(dl,{track.x,track.y},{track.Right(),track.Bottom()},progress,
            IM_COL32(178,193,207,255),OuroborosCrystalBar::Material::Experience);
        std::snprintf(value,sizeof(value),"XP %.0f / %.0f",selected->experience,selected->levelThreshold);
        field(A::XPText,value,14.f);
    }
    const auto statCell=[&](const OuroborosStatsLayout::StatCell& c,const Stat& stat,const R::Component& glyph,const char* number,bool resistance=false){
        const auto box=OuroborosConceptInventory62::Screen(l,glyph.target);
        if(!OuroborosInventoryArt::PaintOverride(stat.place,dl,{box.x,box.y},{box.Right(),box.Bottom()},2*l.scale))
            R::PaintAt(dl,glyph,box);
        label(c.label,stat.label,14.f,resistance?-1:0,ink);
        label(c.value,number,16.f,resistance?1:0,stat.colour);
    };
    const R::Component* poolGlyphs[]={&R::GlyphHealth,&R::GlyphMagicka,&R::GlyphStamina};
    const R::Component* equipmentGlyphs[]={&R::GlyphArmor,&R::GlyphDamage,&R::GlyphCarry};
    const R::Component* resistanceGlyphs[]={&R::GlyphFire,&R::GlyphFrost,&R::GlyphShock,&R::GlyphPoison};
    constexpr AV resources[]={AV::kHealth,AV::kMagicka,AV::kStamina};
    for(unsigned i=0;i<3;++i){
        const auto c=OuroborosStatsLayout::PoolCell(i);
        const float current=selected->Value(resources[i]);
        if(std::isfinite(current))std::snprintf(value,sizeof(value),"%.0f",current);else std::snprintf(value,sizeof(value),"—");
        statCell(c,pools[i],*poolGlyphs[i],value);
        const auto hover=l.Map(c.bounds);
        if(!UIRoot::GamepadInputActive()&&ImGui::IsMouseHoveringRect({hover.x,hover.y},{hover.Right(),hover.Bottom()})&&!UIRoot::HasBlockingWindow())
            ImGui::SetTooltip("%s  %.0f / %.0f",pools[i].label,current,current-(std::min)(0.f,selected->poolDamage[i]));
    }
    for(int i=0;i<3;++i){
        if(i==0)std::snprintf(value,sizeof(value),"%.0f",finite(AV::kDamageResist));
        else if(i==1)std::snprintf(value,sizeof(value),"%.0f",std::isfinite(selected->damage)?selected->damage:0.f);
        else if(selected->actor.id==0x14)std::snprintf(value,sizeof(value),"%d / %d",Grid::SpaceUsed(),Grid::BoardOwnedCells());
        else std::snprintf(value,sizeof(value),"%d used",selected->usedSlots);
        statCell(OuroborosStatsLayout::EquipmentCell(i),equipment[i],*equipmentGlyphs[i],value);
    }
    // Resistance icons and labels identify the values without a section title.
    constexpr AV resistValues[]={AV::kResistFire,AV::kResistFrost,AV::kResistShock,AV::kPoisonResist};
    for(int i=0;i<4;++i){
        std::snprintf(value,sizeof(value),"%.0f%%",finite(resistValues[i]));
        statCell(OuroborosStatsLayout::ResistanceCell(i),resists[i],*resistanceGlyphs[i],value,true);
    }
    constexpr AV rates[]={AV::kHealRate,AV::kMagickaRate,AV::kStaminaRate};
    constexpr AV mult[]={AV::kHealRateMult,AV::kMagickaRateMult,AV::kStaminaRateMult};
    constexpr const char* regenNames[]={"Health Regen.","Magicka Regen.","Stamina Regen."};
    for(int i=0;i<3;++i){
        field(A::RegenLabels[i],regenNames[i],14.f);
        std::snprintf(value,sizeof(value),"%.1f%%",finite(rates[i])*finite(mult[i])*.01f);
        field(A::RegenValues[i],value,16.f,1,ink);
    }
    std::string gold=std::to_string(selected->actor.id==0x14?Grid::GoldAmount():selected->gold);
    for(int at=static_cast<int>(gold.size())-3;at>0;at-=3)gold.insert(at,",");
    field(A::GoldLabel,"Septims",14.f);
    field(A::GoldValue,gold.c_str(),16.f,1);
}

void Draw(const OuroborosLayout::Layout& l, float damage, const std::string& gold, const OuroborosParty::Snapshot* follower) {
    auto* dl = ImGui::GetWindowDrawList();
    auto* face = UIRoot::ReadableFont();
    auto* player = RE::PlayerCharacter::GetSingleton();
    auto* owner = player ? player->AsActorValueOwner() : nullptr;
    const auto value = [&](AV key) {
        const float n = follower ? follower->Value(key) : owner ? owner->GetActorValue(key) : 0.f;
        return std::isfinite(n) ? n : 0.f;
    };
    const auto text = [&](Rect box, const char* s, float px, int align=-1, ImU32 colour=ink) {
        Text(dl,face,l.Map(box),s,px*l.scale,align,colour);
    };
    const auto icon = [&](const Stat& stat, Rect box) {
        StatIcon(dl,stat,l.Map(box),l.scale);
    };
    const auto rule = [&](Rect segment, bool seam=false) {
        const auto r = l.Map(segment);
        dl->AddLine({r.x,r.y},{r.Right(),r.Bottom()},IM_COL32(164,170,176,seam ? 54 : 77),(std::max)(1.f,l.scale));
    };
    const auto cell = [&](const Stat& stat, Rect box, const char* number, float numberSize=25.f) {
        icon(stat,{box.x+(column-33)*.5f,box.y+8,33,33});
        text({box.x+2,box.y+42,column-4,21},stat.label,17,0,stat.colour);
        text({box.x+2,box.y+64,column-4,28},number,numberSize,0,stat.colour);
    };

    const char* name = follower ? follower->actor.name.c_str() : player ? player->GetDisplayFullName() : nullptr;
    text({left,top,width-42,42},name && *name ? name : "Dragonborn",34);
    OuroborosForged::Image(dl,"r60/crest.png",l.Map({left+width-33,top+2,32,37}),true);
    rule({left,top+45,width,0});
    char buf[80];
    const unsigned level = follower ? follower->actor.level : player ? unsigned(player->GetLevel()) : 1u;
    std::snprintf(buf,sizeof(buf),"Level %u",level);
    text({left,top+46,width*.42f,31},buf,23);
    if (player && !follower) {
        const auto* skills = player->GetInfoRuntimeData().skills;
        const auto* progress = skills ? skills->data : nullptr;
        if (progress && std::isfinite(progress->xp) && std::isfinite(progress->levelThreshold) && progress->levelThreshold>0) {
            const float xp = (std::clamp)(progress->xp/progress->levelThreshold,0.f,1.f);
            std::snprintf(buf,sizeof(buf),"XP %.0f/%.0f",progress->xp,progress->levelThreshold);
            text({left+width*.43f,top+46,width*.57f,31},buf,18,1,IM_COL32(185,203,215,255));
            const auto track = l.Map({left,top+80,width,2});
            dl->AddRectFilled({track.x,track.y},{track.Right(),track.Bottom()},IM_COL32(73,77,80,255));
            if (xp>0) dl->AddRectFilled({track.x,track.y},{track.x+track.w*xp,track.Bottom()},IM_COL32(155,207,233,255));
        }
    }

    constexpr AV poolValues[] = {AV::kHealth,AV::kMagicka,AV::kStamina};
    for (int i=0;i<3;++i) {
        const float current = value(poolValues[i]);
        std::snprintf(buf,sizeof(buf),"%.0f",current);
        const Rect box{left+i*column,top+94,column,97};
        cell(pools[i],box,buf);
        const auto hover = l.Map(box);
        if (ImGui::IsMouseHoveringRect({hover.x,hover.y},{hover.Right(),hover.Bottom()}) && !ImGui::IsPopupOpen(nullptr,ImGuiPopupFlags_AnyPopupId)) {
            const float debt = follower ? follower->poolDamage[i] : player ? player->GetActorValueModifier(RE::ACTOR_VALUE_MODIFIER::kDamage,poolValues[i]) : 0.f;
            ImGui::SetTooltip("%s  %.0f / %.0f",pools[i].label,current,current-(std::min)(0.f,debt));
        }
        if (i==0) std::snprintf(buf,sizeof(buf),"%.0f",value(AV::kDamageResist));
        else if (i==1) std::snprintf(buf,sizeof(buf),"%.0f",damage);
        else if (follower) std::snprintf(buf,sizeof(buf),"%d used",follower->usedSlots);
        else std::snprintf(buf,sizeof(buf),"%d / %d",Grid::SpaceUsed(),Grid::BoardOwnedCells());
        cell(equipment[i],primaryCell(i),buf,i==2 ? 22.f : 25.f);
        if (i) {
            rule({box.x,box.y,0,box.h},true);
            rule({box.x,top+194,0,97},true);
        }
    }
    rule({left,top+190,width,0});
    rule({left,top+290,width,0});

    constexpr AV resistValues[] = {AV::kResistFire,AV::kResistFrost,AV::kResistShock,AV::kPoisonResist};
    constexpr float half = width*.5f;
    for (int i=0;i<4;++i) {
        const float x=left+(i%2)*half, y=top+302+(i/2)*43;
        icon(resists[i],{x+5,y+9,24,24});
        text({x+33,y,half-85,43},resists[i].label,19,-1,resists[i].colour);
        std::snprintf(buf,sizeof(buf),"%.0f%%",value(resistValues[i]));
        text({x+half-55,y,50,43},buf,19,1,resists[i].colour);
    }
    rule({left+half,top+302,0,86},true);
    rule({left,top+345,width,0},true);
    rule({left,top+388,width,0});

    constexpr AV rates[] = {AV::kHealRate,AV::kMagickaRate,AV::kStaminaRate};
    constexpr AV multipliers[] = {AV::kHealRateMult,AV::kMagickaRateMult,AV::kStaminaRateMult};
    const auto ledgerRow = [&](const Stat& stat, float y, const char* formatted, bool isGold=false) {
        icon(stat,{left,y+7,26,26});
        text({left+34,y,width-117,40},stat.label,isGold?22.f:20.f);
        text({left+width-80,y,80,40},formatted,22,1);
    };
    for (int i=0;i<3;++i) {
        const float y=top+402+i*40;
        std::snprintf(buf,sizeof(buf),"%.1f%%",value(rates[i])*value(multipliers[i])*.01f);
        ledgerRow(regen[i],y,buf);
        rule({left,y+39,width,0},true);
    }
    rule({left,top+534,width,0});
    ledgerRow(coins,top+535,gold.c_str(),true);
}
}
