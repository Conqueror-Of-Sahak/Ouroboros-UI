#include "game/OuroborosPlayerView.h"
#include "game/OuroborosPortrait.h"
#include "game/OuroborosParty.h"
#include "game/OuroborosCharacterScene.h"
#include "game/OuroborosCharacterRules.h"
#include "ui/UIRoot.h"
#include "ui/OuroborosMenuTabs.h"
#include "ui/LootBarter.h"
#include "ui/Grid.h"
#include "ui/GridMenu.h"
#include "ui/Theme.h"
#include "ui/OuroborosPageAssets.h"
#include "ui/OuroborosBackdrop.h"
#include "ui/OuroborosForged.h"
#include <utility>
#include "ui/OuroborosFogMorph.h"
#include <imgui_impl_dx11.h>
#include "ui/Sfx.h"
#include <atomic>
#include <algorithm>
#include <array>
#include <cmath>
#include <random>
#include <vector>
#include <sstream>
#include <cstring>
#include <chrono>
#include <RE/H/HighProcessData.h>

namespace FUI::OuroborosPlayerView {
namespace {
constexpr auto ini=".\\Data\\SKSE\\Plugins\\OuroborosPlayerView.ini";
std::atomic<bool> session{false};
std::atomic<bool> nextIdle{false},poseVisible{false};
std::vector<RE::TESIdleForm*> idlePool;
RE::TESIdleForm* ownedIdle{};
RE::FormID lastIdle{};
std::chrono::steady_clock::time_point idleStarted{};
bool idleObserved=false;
std::mt19937 random{std::random_device{}()};
void ResolveIdles() {
    idlePool.clear();
    char names[1024]{};
    GetPrivateProfileStringA("Pose","IdleEditors",
        "IdleStudy|IdleExamine|IdleLookFar|IdleWarmHands|idle_A_leg_shift",
        names,sizeof(names),".\\Data\\SKSE\\Plugins\\OuroborosPose.ini");
    std::vector<std::string> wanted;
    std::istringstream input(names);std::string name;
    while(std::getline(input,name,'|'))if(!name.empty())wanted.push_back(name);
    if(auto* data=RE::TESDataHandler::GetSingleton())for(auto* idle:data->GetFormArray<RE::TESIdleForm>()) {
        if(!idle||!idle->GetFormEditorID())continue;
        for(const auto& id:wanted)if(_stricmp(id.c_str(),idle->GetFormEditorID())==0) {
            idlePool.push_back(idle);break;
        }
    }
    logger::info("[Ouroboros pose] resolved {} idle forms",idlePool.size());
}
void StopPose(RE::PlayerCharacter* p) {
    // A quest, combat or another animation mod may already have replaced us.
    // Never stop an idle unless the engine still identifies it as ours.
    auto* process=p?p->GetActorRuntimeData().currentProcess:nullptr;
    if(ownedIdle&&process&&process->high&&(process->high->currentProcessIdle==ownedIdle||
       (!idleObserved&&!process->high->currentProcessIdle)))
        process->StopCurrentIdle(p,true);
    ownedIdle=nullptr;poseVisible=false;idleObserved=false;
}
void PlayRandomIdle(RE::PlayerCharacter* p) {
    auto* process=p?p->GetActorRuntimeData().currentProcess:nullptr;
    const auto* state=p?p->AsActorState():nullptr;
    if(!process||!state||p->IsDead()||p->IsInCombat()||p->IsOnMount()||
       state->IsSwimming()||state->IsFlying()||state->GetSitSleepState()!=RE::SIT_SLEEP_STATE::kNormal||
       state->GetKnockState()!=RE::KNOCK_STATE_ENUM::kNormal) {
        Sfx::Notify("An idle is unavailable in the current character state.");return;
    }
    if(auto* ui=RE::UI::GetSingleton();ui&&ui->GameIsPaused()) {
        Sfx::Notify("Unpause the inventory to play a character idle.");return;
    }
    // Release our previous idle before asking the engine about a replacement.
    // Its current animation state must not make every next candidate fail.
    StopPose(p);
    auto candidates=idlePool;
    std::shuffle(candidates.begin(),candidates.end(),random);
    // Prefer a different idle on every click; the engine's conditions still
    // decide which animations the current race/skeleton can actually play.
    std::stable_partition(candidates.begin(),candidates.end(),[](auto* idle){return idle->GetFormID()!=lastIdle;});
    for(auto* idle:candidates) {
        if(!p->CanUseIdle(idle)||!idle->CheckConditions(p,nullptr,true))continue;
        if(process->PlayIdle(p,idle,nullptr)) {
            ownedIdle=idle;lastIdle=idle->GetFormID();poseVisible=true;idleObserved=false;
            idleStarted=std::chrono::steady_clock::now();
            logger::info("[Ouroboros pose] playing {} ({:08X})",idle->GetFormEditorID(),lastIdle);
            return;
        }
    }
    Sfx::Notify("No idle could play. Try standing still with weapons sheathed.");
}

}
void Begin() {
    if(auto* ui=RE::UI::GetSingleton();ui&&ui->IsMenuOpen("CharSelectMenu"))return;
    if(session)return;
    session=Theme::IsOuroborosLayout()&&LootBarter::CurrentMode()==LootBarter::Mode::kNormal;
    nextIdle=false;poseVisible=false;
    ResolveIdles();
    if(session){OuroborosParty::Begin();OuroborosPortrait::Begin();}
}
void End() {OuroborosParty::End();OuroborosPortrait::End();session=false;nextIdle=false;StopPose(RE::PlayerCharacter::GetSingleton());OuroborosCharacterScene::Reset();}
void Tick() {
    if(!session)return;
    auto* p=RE::PlayerCharacter::GetSingleton();auto* ui=RE::UI::GetSingleton();
    if(!p||!ui||p->IsDead()||ui->IsMenuOpen("CharSelectMenu")||ui->IsMenuOpen("Loading Menu")||ui->IsMenuOpen("Main Menu")){End();return;}
    const bool obscured=UIRoot::IsSuppressed()||UIRoot::IsBookOpen()||UIRoot::IsConsoleOpen()||
        UIRoot::IsInspectOpen()||ui->IsMenuOpen("Dialogue Menu");
    // Keep the old INI key so existing FOMOD selections remain valid. It now
    // controls the menu model only and never changes the gameplay camera.
    static const bool enabled=GetPrivateProfileIntA("Camera","Enabled",1,ini)!=0;
    const bool inventory=OuroborosMenuTabs::CurrentPage()==OuroborosMenuTabs::Page::kBackpack;
    if(!OuroborosCharacterRules::Visible(session,enabled,inventory,
        LootBarter::CurrentMode()==LootBarter::Mode::kNormal,obscured,true)) {
        OuroborosPortrait::Tick(0,{},false);StopPose(p);OuroborosCharacterScene::Reset();nextIdle=false;return;
    }
    OuroborosParty::Tick();
    auto actorHandle=OuroborosParty::ActorForView();
    auto* subject=actorHandle?actorHandle.get():static_cast<RE::Actor*>(p);
    OuroborosPortrait::SelectActor(subject->GetFormID());
    if(!subject->Get3D(false)) {
        OuroborosPortrait::Tick(0,{},false);StopPose(p);OuroborosCharacterScene::Reset();nextIdle=false;return;
    }
    if(!subject->IsPlayerRef()||p->IsInCombat()){StopPose(p);nextIdle=false;}
    else if(nextIdle.exchange(false))PlayRandomIdle(p);
    if(ownedIdle) {
        const auto* process=p->GetActorRuntimeData().currentProcess;
        if(process&&process->high&&process->high->currentProcessIdle==ownedIdle)idleObserved=true;
        else if(idleObserved||std::chrono::steady_clock::now()-idleStarted>std::chrono::seconds(1)) {
            ownedIdle=nullptr;poseVisible=false;idleObserved=false;
        }
    }
    OuroborosCharacterScene::Tick(*subject,subject->IsPlayerRef()&&poseVisible.load());
    const auto crop=OuroborosCharacterScene::PortraitCrop();
    OuroborosPortrait::Tick(subject->GetLevel(),crop,OuroborosPortraitRules::Valid(crop));
}
bool Render() {
    if(!session||UIRoot::IsBookOpen()||UIRoot::IsConsoleOpen()||UIRoot::IsSuppressed())return false;
    if(UIRoot::Closing()||OuroborosMenuTabs::CurrentPage()!=OuroborosMenuTabs::Page::kBackpack){
        OuroborosFogMorph::RenderBackdrop(nullptr);
        return UIRoot::Closing()&&OuroborosMenuTabs::CurrentPage()==OuroborosMenuTabs::Page::kBackpack ? OuroborosCharacterScene::Render() : false;
    }
    const auto size=RE::BSGraphics::Renderer::GetScreenSize();
    if(size.width<1||size.height<1)return false;
    const auto layout=OuroborosLayout::FitInventory(float(size.width),float(size.height),Grid::BaseCols());
    // A texture-only prepass: the DX11 backend saves/restores the engine's
    // pipeline before Skyrim renders the model. No nested engine rendering
    // inside ImGui, no extra model tick or world/model readback. During a fog
    // transition, the UI paper uses its own reusable texture before the model.
    OuroborosBackdrop::Draw({float(size.width),float(size.height)},[&](ImDrawList* backdrop) {
        // R68: the original cut stone under the actor is a passive foreground
        // element of the inventory recess. Render it BEFORE Skyrim's live
        // actor, never baked boots or another character screenshot.
        ImTextureID stone{};int stoneW=0,stoneH=0;
        if(Theme::RasterAssetInfo("r68/rock-platform.png",stone,stoneW,stoneH)){
            const auto r=layout.Map(OuroborosLayout::Approved(OuroborosInventoryLayout79::Base));
            for(int row=0;row<61;++row){
                const float y=r.y+r.h*row/61.f;
                const auto alpha=static_cast<int>(255.f*(std::clamp)((61.f-row)/12.f,0.f,1.f));
                backdrop->AddImage(stone,{r.x,y},{r.Right(),y+r.h/61.f},
                    {0,row/118.f},{1,(row+1)/118.f},IM_COL32(255,255,255,alpha));
            }
        }
        OuroborosForged::Housing(backdrop,layout);
        const auto& r=layout.characterArch;
        OuroborosInventoryArt::PaintOverride(OuroborosInventoryArt::Place::CharacterFrame,
            backdrop,{r.x,r.y},{r.Right(),r.Bottom()},6*layout.scale);
    },[](ImDrawData* pass){OuroborosFogMorph::RenderBackdrop(pass);});
    if(UIRoot::IsInspectOpen()||UIRoot::StatsOpen())return false;
    return OuroborosCharacterScene::Render();
}
bool OnThumbstick(float x,float y) {
    if(!session||!UIRoot::IsBoardLive()||UIRoot::IsBookOpen()||UIRoot::IsConsoleOpen()||
       UIRoot::HasBlockingWindow()||OuroborosMenuTabs::CurrentPage()!=OuroborosMenuTabs::Page::kBackpack) {
        OuroborosCharacterScene::SetInput(0,0);return false;
    }
    OuroborosCharacterScene::SetInput(x,y);
    return true; // Right stick remains reserved for rotation; board scrolling uses its own owner.
}
void OnEquip(RE::FormID actor) {OuroborosCharacterScene::Invalidate(actor);}

void CyclePose() {
    if(UIRoot::HasBlockingWindow() || UIRoot::TransitionBusy() || OuroborosParty::Inspecting())return;
    nextIdle=true;
    if(!OuroborosButtonAudio::Play("inventory/pose"))Sfx::SelectOn();
}
void Draw(const OuroborosLayout::Layout& l) {
    const auto& panel=l.characterArch;
    if(!UIRoot::GamepadInputActive()) {
        // Leave the live equipment fittings outside the rotation hit target.
        ImGui::SetCursorScreenPos({panel.x,panel.y});
        ImGui::InvisibleButton("##RotateCharacter34",{panel.w,panel.h});
        const auto& io=ImGui::GetIO();
        if(ImGui::IsItemActive()&&ImGui::IsMouseDragging(ImGuiMouseButton_Left))
            OnThumbstick((std::clamp)(io.MouseDelta.x*.12f,-1.f,1.f),(std::clamp)(-io.MouseDelta.y*.12f,-1.f,1.f));
        else OnThumbstick(0,0);
    }
}
}
