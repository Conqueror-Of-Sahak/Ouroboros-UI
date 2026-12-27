#include "ui/OuroborosItemFrame.h"
#include "ui/OuroborosForged.h"
#include "ui/Equip.h"
#include "game/OuroborosAccessoryRules.h"
#include "ui/Fallback.h"
#include "ui/OuroborosProfile.h"
#include "game/OuroborosParty.h"
#include "game/OuroborosCarriedUnits.h"
#include "ui/OuroborosInventoryArt.h"
#include "game/OuroborosPortrait.h"
#include "ui/OuroborosFogMorph.h"
#include "ui/OuroborosStatsLayout.h"
#include "ui/Grid.h"
#include "ui/IconCache.h"
#include "ui/Theme.h"
#include "ui/Sfx.h"
#include "ui/UIRoot.h"
#include "ui/LootBarter.h"
#include "ui/OuroborosMenuTabs.h"
#include <atomic>
#include <chrono>
#include <filesystem>
#include <fstream>
#include <mutex>
#include <set>
#include <cctype>
#include <cmath>
#include <cfloat>
#include <string_view>

namespace FUI::OuroborosParty {
namespace {
using Clock=std::chrono::steady_clock;
std::mutex mutex;
std::shared_ptr<const Snapshot> published;
std::atomic<RE::FormID> requested{0x14};
RE::FormID selected=0x14;
bool open=false;
Clock::time_point refresh{};
std::set<RE::FormID> whitelist,blacklist;
RE::FormID displayed=0;

std::string Trim(std::string s) {
    const auto first=s.find_first_not_of(" \t\r\n");if(first==std::string::npos)return {};
    return s.substr(first,s.find_last_not_of(" \t\r\n")-first+1);
}
void ReadPartyLists() {
    whitelist.clear();blacklist.clear();
    // Read-only compatibility with Party Sheet's documented modular include
    // and exclude lists. No private DLL offsets or follower-framework imports.
    const std::filesystem::path dir="Data/SKSE/Plugins";
    std::error_code ec;auto* data=RE::TESDataHandler::GetSingleton();if(!data)return;
    std::filesystem::directory_iterator it(dir,std::filesystem::directory_options::skip_permission_denied,ec),end;
    for(;it!=end&&!ec;it.increment(ec)) {
        const auto& file=*it;
        if(!file.is_regular_file(ec)){ec.clear();continue;}
        const auto utf8=file.path().filename().u8string();
        std::string name(utf8.begin(),utf8.end());
        for(auto& c:name)c=static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
        const bool deny=name=="party_blacklist.ini"||name.ends_with("_party_blacklist.ini");
        const bool allow=name=="party_whitelist.ini"||name.ends_with("_party_whitelist.ini");
        if(!allow&&!deny)continue;
        auto size=file.file_size(ec);if(ec||size>65536){ec.clear();continue;}
        std::ifstream in(file.path());std::string line;
        while(std::getline(in,line)) {
            line=Trim(line.substr(0,line.find_first_of(";#")));
            if(line.empty()||line.front()=='[')continue;
            // FormID or Plugin.esp|0xLocalID, optionally followed by =1.
            const auto equals=line.find('=');
            if(equals!=std::string::npos){if(Trim(line.substr(equals+1))=="0")continue;line=Trim(line.substr(0,equals));}
            const auto split=line.find('|');
            try {
                const auto number=Trim(split==std::string::npos?line:line.substr(split+1));
                std::size_t used=0;const auto parsed=std::stoul(number,&used,16);
                if(used!=number.size()||parsed>UINT32_MAX)continue;
                RE::TESForm* form=split==std::string::npos?RE::TESForm::LookupByID(static_cast<RE::FormID>(parsed)):
                    data->LookupForm(static_cast<RE::FormID>(parsed),Trim(line.substr(0,split)));
                if(form)(deny?blacklist:whitelist).insert(form->GetFormID());
            } catch(const std::exception&) { /* malformed entries do not nominate an actor */ }
        }
    }
}
bool Eligible(RE::Actor* a) {
    if(!a||a->IsPlayerRef()||a->IsDisabled()||a->IsDead())return false;
    const auto* base=a->GetActorBase();const auto id=a->GetFormID(),baseID=base?base->GetFormID():0;
    if(blacklist.contains(id)||blacklist.contains(baseID))return false;
    return a->IsPlayerTeammate()||whitelist.contains(id)||whitelist.contains(baseID);
}
Member Describe(RE::Actor* a) {
    const auto* text=a->GetDisplayFullName();
    const auto* race=a->GetRace();const auto* raceName=race?race->GetName():nullptr;
    return {a->GetFormID(),text&&*text?text:"Companion",unsigned(a->GetLevel()),a->Get3D()!=nullptr,raceName?raceName:""};
}
void Publish(std::shared_ptr<const Snapshot> next){std::lock_guard lock(mutex);published=std::move(next);}
void Collect(RE::Actor* actor,Snapshot& s) {
    constexpr RE::ActorValue values[]={RE::ActorValue::kHealth,RE::ActorValue::kMagicka,RE::ActorValue::kStamina,
        RE::ActorValue::kDamageResist,RE::ActorValue::kCarryWeight,RE::ActorValue::kInventoryWeight,RE::ActorValue::kResistFire,RE::ActorValue::kResistFrost,
        RE::ActorValue::kResistShock,RE::ActorValue::kResistMagic,RE::ActorValue::kPoisonResist,RE::ActorValue::kResistDisease,
        RE::ActorValue::kHealRate,RE::ActorValue::kMagickaRate,RE::ActorValue::kStaminaRate,
        RE::ActorValue::kHealRateMult,RE::ActorValue::kMagickaRateMult,RE::ActorValue::kStaminaRateMult};
    auto* av=actor->AsActorValueOwner();
    for(auto v:values){const auto n=av->GetActorValue(v);s.values[static_cast<unsigned>(v)]=std::isfinite(n)?n:0;}
    for(unsigned i=0;i<3;++i)s.poolDamage[i]=actor->GetActorValueModifier(RE::ACTOR_VALUE_MODIFIER::kDamage,values[i]);
    s.damage=av->GetActorValue(RE::ActorValue::kUnarmedDamage);
    for(int hand=0;hand<2;++hand)if(auto* form=actor->GetEquippedObject(hand!=0)) {
        if(auto* object=form->As<RE::TESBoundObject>())s.equipment[hand?5:3]=object;
        if(auto* weapon=form->As<RE::TESObjectWEAP>();weapon&&hand==0)s.damage=weapon->GetAttackDamage();
    }
    if(s.equipment[3]&&s.equipment[3]==s.equipment[5])if(auto* weapon=s.equipment[3]->As<RE::TESObjectWEAP>()){
        using WT=RE::WEAPON_TYPE;const auto type=weapon->GetWeaponType();
        if(type==WT::kTwoHandSword||type==WT::kTwoHandAxe||type==WT::kBow||type==WT::kCrossbow)s.equipment[5]=nullptr;
    }
    s.equipment[11]=Equip::EquippedAmmo(actor);
    int shoulderRank=3;
    for(auto& [object,pair]:actor->GetInventory()) {
        const auto& [count,entry]=pair;if(!object||count<=0||!entry)continue;
        if(object->GetFormID()==0xF){s.gold=count;continue;}
        const auto* name=entry->GetDisplayName();if(!name||!*name)continue;
        const auto def=Grid::ResolveDef(object,-1,count);
        Item item{object,name,count,entry->GetWeight(),entry->GetValue(),entry->IsWorn(),{def.w,def.h,def.shape},{}};
        if(item.worn)if(auto* armor=object->As<RE::TESObjectARMO>()) {
            using Slot=RE::BGSBipedObjectForm::BipedObjectSlot;
            const auto slots=armor->GetSlotMask();int index=-1;
            if(Grid::IsRing(armor))index=2;
            else if(slots.any(Slot::kHead,Slot::kHair,Slot::kCirclet))index=1;
            else if(slots.any(Slot::kBody))index=4;
            else if(slots.any(Slot::kShield))index=5;
            else if(slots.any(Slot::kHands))index=6;
            else if(slots.any(Slot::kFeet))index=7;
            else if(slots.any(Slot::kAmulet))index=0;
            else if(slots.any(Slot::kRing))index=2;
            if(index>=0){
                auto& current=s.equipment[index];
                if(index!=2 || !current || object->GetFormID()<current->GetFormID())current=object;
            }
            else if(!slots.any(Slot::kEars)) {
                const auto kind=OuroborosAccessoryRules::Classify(armor->GetName(),armor->GetFormEditorID(),
                    static_cast<std::uint32_t>(slots.get()));
                const bool cape=kind==OuroborosAccessoryRules::Kind::Cape;
                const int rank=kind==OuroborosAccessoryRules::Kind::Shoulder?0:1;
                auto& pick=s.equipment[cape?8:10];
                if(!pick || (!cape && rank<shoulderRank) ||
                   ((cape || rank==shoulderRank) && object->GetFormID()<pick->GetFormID())) {
                    pick=object;if(!cape)shoulderRank=rank;
                }
            }
        }
        // Read-only follower snapshots use the same per-stack cap as player and
        // container grids. Two cap-one cuirasses each occupy their own footprint.
        const int cap=(std::max)(1,Grid::StackCap(object));
        struct Source {RE::ExtraDataList* list;int index;};
        std::vector<Source> sources;std::vector<OuroborosCarriedUnits::Pool> pools;
        int remaining=count,index=0;
        if(entry->extraLists)for(auto* list:*entry->extraLists){
            if(list&&remaining>0){
                const int n=(std::min)(remaining,(std::max)(1,static_cast<int>(list->GetCount())));
                const unsigned marks=(list->HasType<RE::ExtraWorn>()?1u:0u)|(list->HasType<RE::ExtraWornLeft>()?2u:0u);
                sources.push_back({list,index});pools.push_back({n,marks,false});remaining-=n;
            }
            ++index;
        }
        if(remaining>0){sources.push_back({nullptr,-1});pools.push_back({remaining,0,true});}
        const bool ammunition=object->Is(RE::FormType::Ammo);
        const int hands=int(s.equipment[3]==object)+int(s.equipment[5]==object);
        const int worn=ammunition?(s.equipment[11]==object?(std::min)(count,cap):0):(std::max)(hands,entry->IsWorn()?1:0);
        const auto carried=OuroborosCarriedUnits::Split(pools,worn,ammunition);
        for(std::size_t i=0;i<sources.size();++i){
            const auto [list,ordinal]=sources[i];
            item.glow=Grid::GlowBits(object,entry.get(),list);item.unit=Grid::IdentifyUnit(list,ordinal);
            const char* instanceName=list?list->GetDisplayName(object):nullptr;const char* baseName=object->GetName();
            item.name=instanceName&&*instanceName?instanceName:baseName&&*baseName?baseName:name;
            if(item.unit.worn)for(std::size_t slot=0;slot<s.equipment.size();++slot){
                if(s.equipment[slot]!=object)continue;
                auto unit=item.unit;
                if(object->As<RE::TESObjectWEAP>()){
                    const unsigned hand=slot==5?2u:1u;if(!(pools[i].hands&hand))continue;
                    unit.hand=hand;
                }
                s.equipmentGlow[slot]=item.glow;s.equipmentUnit[slot]=unit;
            }
            // Socket metadata remains live; only the unequipped count is packed.
            item.worn=false;item.unit.worn=false;item.unit.hand=0;
            int units=carried[i];
            while(units>0){item.count=(std::min)(units,cap);units-=item.count;s.items.push_back(item);}
        }

    }
    std::stable_sort(s.items.begin(),s.items.end(),[](const Item& a,const Item& b){return a.object->GetFormID()<b.object->GetFormID();});
    std::vector<OuroborosPartyRules::Tile> tiles;for(const auto& i:s.items)tiles.push_back(i.tile);
    auto packed=OuroborosPartyRules::Pack(tiles,OuroborosProfile::Columns,OuroborosProfile::VisibleRows);
    for(std::size_t i=0;i<packed.size();++i){s.items[i].place=packed[i];s.usedSlots+=packed[i].cells;}
}
void Label(ImDrawList* dl,ImVec2 lo,ImVec2 hi,const char* text,float size,ImU32 color=IM_COL32_WHITE) {
    auto* face=UIRoot::ReferenceFont();
    const float px=Theme::SnapAbs(size), available=hi.x-lo.x;
    if(available<=0 || hi.y<=lo.y || !text)return;
    float width=face->CalcTextSizeA(px,FLT_MAX,0,text).x;
    std::string shortened;
    if(width>available){
        const float dots=face->CalcTextSizeA(px,FLT_MAX,0,"...").x;
        const char* end=text;
        face->CalcTextSizeA(px,(std::max)(1.f,available-dots),0,text,nullptr,&end);
        shortened.assign(text,end);shortened+="...";text=shortened.c_str();
        width=face->CalcTextSizeA(px,FLT_MAX,0,text).x;
    }
    dl->PushClipRect(lo,hi,true);
    dl->AddText(face,px,{lo.x+(std::max)(0.f,(available-width)*.5f),lo.y},color,text);
    dl->PopClipRect();
}
void DrawObject(ImDrawList* dl,RE::TESBoundObject* object,ImVec2 lo,ImVec2 hi,std::string_view role={}) {
    if(!object)return;
    auto* icons=IconCache::GetSingleton();const auto* icon=icons->Get(object);
    if(!icon) {
        icons->QueueCapture(object);
        if(role=="cape"||role=="pauldron")if(auto* a=object->As<RE::TESObjectARMO>()) {
            const auto kind=OuroborosAccessoryRules::Classify(a->GetName(),a->GetFormEditorID(),static_cast<std::uint32_t>(a->GetSlotMask().get()));
            if(kind!=OuroborosAccessoryRules::Kind::Misc && OuroborosForged::AccessoryArt(dl,role,lo,hi))return;
        }
        icon=Fallback::Get(object);
    }
    if(!icon||!icon->srv||icon->w<=0||icon->h<=0)return;
    const ImVec2 middle((lo.x+hi.x)*.5f,(lo.y+hi.y)*.5f);
    Grid::DrawFittedItemIcon(dl,icon->srv,icon->w,icon->h,lo,hi,middle,0,
        role.empty() ? OuroborosForged::GridIconInset() : OuroborosForged::SocketIconInset(),true,
        OuroborosForged::CarryPose(*icon,object,role.empty() && hi.y-lo.y>hi.x-lo.x));
}
}
std::shared_ptr<const Snapshot> Read(){std::lock_guard lock(mutex);return published;}
bool Inspecting(){auto s=Read();return s&&s->actor.id!=0x14&&OuroborosMenuTabs::CurrentPage()==OuroborosMenuTabs::Page::kBackpack;}
void Select(RE::FormID id){if(!Grid::IsHolding()&&!UIRoot::HasBlockingWindow()&&!UIRoot::IsTextInputActive())requested=id;}
void Step(int direction){auto s=Read();if(!s||s->members.empty())return;std::size_t i=0;
    for(;i<s->members.size();++i)if(s->members[i].id==s->actor.id)break;
    const auto next=(int(i)+int(s->members.size())+(direction<0?-1:1))%int(s->members.size());Select(s->members[next].id);
}
void Begin(){open=Theme::IsOuroborosLayout()&&LootBarter::CurrentMode()==LootBarter::Mode::kNormal;selected=0x14;requested=0x14;refresh={};ReadPartyLists();Tick();}
void End(){open=false;selected=0x14;requested=0x14;Publish({});}
RE::NiPointer<RE::Actor> ActorForView(){
    auto s=Read();auto* actor=s?RE::TESForm::LookupByID<RE::Actor>(s->actor.id):nullptr;
    if(actor&&(actor->IsPlayerRef()||Eligible(actor)))return RE::NiPointer<RE::Actor>(actor);
    return {};
}
void Tick(){
    if(!open)return;
    auto* player=RE::PlayerCharacter::GetSingleton();auto* ui=RE::UI::GetSingleton();
    if(!player||!ui||ui->IsMenuOpen("CharSelectMenu")||ui->IsMenuOpen("Loading Menu")||ui->IsMenuOpen("Main Menu")){End();return;}
    if(UIRoot::IsSuppressed()||OuroborosMenuTabs::CurrentPage()!=OuroborosMenuTabs::Page::kBackpack)return;
    const auto wanted=requested.load();if(wanted==selected&&Clock::now()<refresh)return;
    refresh=Clock::now()+std::chrono::seconds(1);
    auto s=std::make_shared<Snapshot>();s->members.push_back(Describe(player));
    std::vector<RE::NiPointer<RE::Actor>> actors;std::set<RE::FormID> seen{0x14};
    auto add=[&](RE::NiPointer<RE::Actor> actor){
        if(Eligible(actor.get())&&seen.insert(actor->GetFormID()).second)actors.push_back(std::move(actor));
    };
    if(auto* lists=RE::ProcessLists::GetSingleton()){
        for(auto* handles:{&lists->highActorHandles,&lists->middleHighActorHandles,&lists->middleLowActorHandles,&lists->lowActorHandles})
            for(const auto& handle:*handles)add(handle.get());
    }
    for(const auto id:whitelist)if(auto* actor=RE::TESForm::LookupByID<RE::Actor>(id))add(RE::NiPointer<RE::Actor>(actor));
    std::sort(actors.begin(),actors.end(),[](const auto& a,const auto& b){return a->GetFormID()<b->GetFormID();});
    RE::Actor* chosen=player;
    for(auto& actor:actors){s->members.push_back(Describe(actor.get()));if(actor->GetFormID()==wanted)chosen=actor.get();}
    s->actor=Describe(chosen);selected=s->actor.id;
    if(chosen->IsPlayerRef()){
        // The compact identity panel uses the same current resources as the stats sheet.
        // Capture only these values for the player; do not collect their inventory twice.
        auto* values=player->AsActorValueOwner();
        for(const auto resource:{RE::ActorValue::kHealth,RE::ActorValue::kMagicka,RE::ActorValue::kStamina}){
            const float current=values->GetActorValue(resource);
            s->values[static_cast<unsigned>(resource)]=std::isfinite(current)?current:0.f;
        }
        const auto* skills=player->GetInfoRuntimeData().skills;
        const auto* progress=skills?skills->data:nullptr;
        if(progress){s->experience=progress->xp;s->levelThreshold=progress->levelThreshold;}
    }
    auto observed=wanted;requested.compare_exchange_strong(observed,selected);
    if(!chosen->IsPlayerRef())Collect(chosen,*s);
    Publish(std::move(s));
}
void DrawTabs(const OuroborosLayout::Layout& l){
    auto snapshot=Read();if(!snapshot)return;auto* dl=ImGui::GetWindowDrawList();
    const float z=l.scale*OuroborosLayout::kConceptToReference;
    ImGui::PushFont(UIRoot::ReferenceFont(),Theme::SnapAbs(18*z));
    std::size_t active=0;for(std::size_t i=0;i<snapshot->members.size();i++)if(snapshot->members[i].id==snapshot->actor.id)active=i;
    const auto start=OuroborosPartyRules::PageStart(active,snapshot->members.size());
    const auto end=(std::min)(start+5,snapshot->members.size());
    ImGui::BeginDisabled(UIRoot::HasBlockingWindow(false)||Grid::IsHolding());
    for(std::size_t i=start;i<end;i++){
        const auto& m=snapshot->members[i];const auto slot=i-start;
        const bool selected=m.id==snapshot->actor.id;
        const auto r=OuroborosStatsLayout::PartyPortraitCell(l,slot,selected);
        ImGui::PushID(int(m.id));ImGui::SetCursorScreenPos({r.x,r.y});
        if(ImGui::InvisibleButton("##party",{r.w,r.h}))Select(m.id);
        if(ImGui::IsItemHovered())ImGui::SetTooltip("%s",m.name.c_str());
        Grid::PublishPadEquipment(14+int(slot),{r.x,r.y},{r.w,r.h});
        const int portraitFirst80=dl->VtxBuffer.Size;
        const auto photo=OuroborosStatsLayout::PartyPhotoCell(l,slot,selected);
        const ImVec2 lo{photo.x,photo.y},hi{photo.Right(),photo.Bottom()};
        if(!OuroborosPortrait::DrawPartyActor(dl,lo,hi,m.id,photo.w*.45f))
            Theme::RasterWireIcon44(dl,"player",lo,hi);
        // Every selector uses its actor's captured face, including the player.
        // The large identity portrait stays actor-specific as well.
        // The selected arch rises while all five tabs remain attached below.
        const auto chromeFirst79=static_cast<unsigned>(dl->IdxBuffer.Size);
        OuroborosConceptInventory62::PartySlot(dl,l,slot,selected);
        OuroborosMenuFinish80::FadeBottom(dl,portraitFirst80,r);
        OuroborosFogMorph::KeepSharedArtwork(dl,chromeFirst79);
        ImGui::PopID();
    }
    for(std::size_t slot=end-start;slot<5;++slot)Grid::PublishPadEquipment(14+int(slot),{0,0},{0,0});
    ImGui::EndDisabled();ImGui::PopFont();
}
void DrawInventory(const OuroborosLayout::Layout& l,const Snapshot& s){
    int columns=OuroborosProfile::Columns,rows=OuroborosProfile::VisibleRows;
    const float z=l.scale;
    static int category=OuroborosCatalogue::All;
    if(displayed!=s.actor.id){Grid::ResetPadFocus();displayed=s.actor.id;category=OuroborosCatalogue::All;}
    OuroborosForged::Filters(l,category,false);
    Grid::FitBoardCell(l.grid.w,l.grid.h,columns,rows);const float cell=Grid::CellPx();
    const float left=l.grid.x+(l.grid.w-columns*cell)*.5f;
    Grid::PublishPadBoard({left,l.grid.y},columns,rows,rows);
    ImGui::SetCursorScreenPos({left,l.grid.y});
    ImGui::BeginChild("##followerInventory35",{columns*cell,rows*cell},ImGuiChildFlags_None,ImGuiWindowFlags_NoScrollbar|ImGuiWindowFlags_NoScrollWithMouse);
    ImGui::SetScrollY(0);ImGui::GetCurrentWindow()->Scroll.y=0;
    auto* dl=ImGui::GetWindowDrawList();const float origin=l.grid.y;
    dl->PushClipRect({left,l.grid.y},{l.grid.Right(),l.grid.Bottom()},true);
    const auto materialCanvas=OuroborosLayout::InventoryShell(l);
    Grid::DrawBoardGround(dl,{left,origin},columns,rows,&materialCanvas);
    Grid::DrawCellLattice(dl,{left,origin},columns,rows);
    int waiting=0;
    for (std::size_t i=0;i<s.items.size();++i) {
        const auto& item=s.items[i];const auto& p=item.place;
        if(p.x+p.w>columns||p.y+p.h>rows||(p.y+p.h-1)*columns+p.x+p.w>OuroborosProfile::TotalCells){++waiting;continue;}
        const ImVec2 lo(left+p.x*cell,origin+p.y*cell),hi(lo.x+p.w*cell,lo.y+p.h*cell);
        if(hi.y<l.grid.y||lo.y>=l.grid.Bottom())continue;
        ImGui::PushID(static_cast<int>(i));ImGui::SetCursorScreenPos(lo);ImGui::InvisibleButton("##followerItem",{hi.x-lo.x,hi.y-lo.y});
        if(p.cells<=0) {
            Label(dl,lo,hi,item.name.c_str(),18*z);
        }else{
            OuroborosForged::PaintInFootprint(dl,!item.tile.shape.empty(),p.w,p.h,lo,hi,
                [&](int x,int y){return OuroborosPartyRules::Occupied(item.tile,x,y);},
                [&]{DrawObject(dl,item.object,lo,hi);});
            if(item.count>1){
                const auto stack=std::to_string(item.count);
                const float labelHeight=cell*.48f;
                OuroborosForged::BoxText(dl,{lo.x,hi.y-labelHeight,hi.x-lo.x,labelHeight},stack.c_str(),labelHeight*.88f);
            }
        }
        if(category && !OuroborosCatalogue::Matches(category,OuroborosForged::Category(item.object)))
            dl->AddRectFilled(lo,hi,IM_COL32(8,7,7,179));
        const bool hot=ImGui::IsItemHovered() || ImGui::IsItemFocused();
        if(p.cells<=0)OuroborosItemFrame::Rect(dl,lo,hi,item.object,item.glow,hot);
        else OuroborosItemFrame::Paint(dl,lo,p.w,p.h,cell,cell,item.object,item.glow,hot,
            [&](int x,int y){return OuroborosPartyRules::Occupied(item.tile,x,y);});
        if(hot)Grid::DrawItemTooltip(item.object,item.count,item.unit,Grid::ExtraScope::kUnit,
            -1,-1,false,RE::TESForm::LookupByID<RE::Actor>(s.actor.id));
        ImGui::PopID();
    }
    dl->PopClipRect();ImGui::EndChild();
    (void)waiting; // No footer below the fixed inventory surface.
}
void DrawEquipment(const OuroborosLayout::Layout& l,const Snapshot& snapshot){
    auto* dl=ImGui::GetWindowDrawList();const float z=l.scale;
    int padIndex=0;
    for(const auto& slot:OuroborosStatsLayout::CharacterSlots43){
        const std::string_view id=slot.id;
        std::size_t index=id=="pauldron"?10:id=="ammo"?11:snapshot.equipment.size();
        for(std::size_t i=0;i<OuroborosStatsLayout::Slots.size();++i)
            if(id==OuroborosStatsLayout::Slots[i].id){index=i;break;}
        auto* item=index<snapshot.equipment.size()?snapshot.equipment[index]:nullptr;
        auto box=slot.box;
        if(item){const auto def=Grid::ResolveWornDef(item);box=OuroborosStatsLayout::FittedSlot(box,def.w,def.h);}
        const OuroborosLayout::Rect frame{l.character.x+box.x*z,l.character.y+box.y*z,box.w*z,box.h*z};
        const ImVec2 lo(frame.x,frame.y),hi(frame.Right(),frame.Bottom());
        Grid::PublishPadEquipment(padIndex++,lo,{frame.w,frame.h});
        OuroborosForged::Socket(dl,frame,z,slot.id);
        if(item)DrawObject(dl,item,lo,hi,slot.id);
        else OuroborosForged::Image(dl,OuroborosForged::Equipment(slot.id),{lo.x+9*z,lo.y+9*z,frame.w-18*z,frame.h-18*z},true,IM_COL32(156,148,129,67));
        ImGui::PushID(slot.id);ImGui::SetCursorScreenPos(lo);ImGui::InvisibleButton("##followerEquipment43",{hi.x-lo.x,hi.y-lo.y});
        const bool hot=ImGui::IsItemHovered() || ImGui::IsItemFocused();
        if(item)OuroborosItemFrame::Rect(dl,lo,hi,item,snapshot.equipmentGlow[index],hot,.72f,true);
        if(item&&hot){
            Grid::DrawItemTooltip(item,1,snapshot.equipmentUnit[index],Grid::ExtraScope::kWorn,-1,-1,false,RE::TESForm::LookupByID<RE::Actor>(snapshot.actor.id));
        }
        ImGui::PopID();
    }
}
}
