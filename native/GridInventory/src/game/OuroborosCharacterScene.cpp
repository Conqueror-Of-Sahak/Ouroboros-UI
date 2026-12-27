// Menu-scene positioning and actor-copy workflow adapted from Inventory Reforged
// 1.5.0 by LayMovi, GPL-3.0. See Native-Licenses/InventoryReforged/NOTICE.txt.
#include "PCH.h"
#include "game/OuroborosCharacterScene.h"
#include "game/OuroborosCharacterCopy.h"
#include "game/OuroborosCharacterRules.h"
#include "game/OuroborosCharacterControls.h"
#include "game/OuroborosCharacterSize.h"
#include "game/OuroborosStandingPose.h"
#include "ui/UIRoot.h"
#include "ui/OuroborosMenuTabs.h"
#include <RE/B/BSFlattenedBoneTree.h>
#include <RE/U/UI3DSceneManager.h>
#include <chrono>
#include <mutex>
#include <atomic>
#include <span>

namespace FUI::OuroborosCharacterScene {
namespace {
using Clock=std::chrono::steady_clock;
std::mutex mutex;
RE::NiPointer<RE::NiAVObject> model, source;
RE::FormID shownActor=0;
std::size_t makeup=0;
float baseScale=1;
OuroborosCharacterSize::Size size{140,70};
OuroborosPortraitRules::Crop portrait{};
Clock::time_point nextCheck{}, settleAt{}, nextPose{}, retryAt{};
std::atomic<RE::FormID> dirtyActor{0};
bool lastWorldPose=false;
OuroborosCharacterControls::View turn;
OuroborosCharacterControls::Axes axes;
Clock::time_point inputAt{},renderAt{};

RE::NiPoint3 Column(const RE::NiMatrix3& m, unsigned c) {return {m.entry[0][c],m.entry[1][c],m.entry[2][c]};}
void Column(RE::NiMatrix3& m, unsigned c, const RE::NiPoint3& p) {m.entry[0][c]=p.x;m.entry[1][c]=p.y;m.entry[2][c]=p.z;}
void Clear() {
    // Normally never attached here. The render scope owns the sole attachment.
    OuroborosCharacterCopy::Release(model);
    source.reset();shownActor=0;makeup=0;portrait={};
    nextCheck={};settleAt={};nextPose={};retryAt={};lastWorldPose=false;
    turn={};axes={};inputAt={};renderAt={};
}
void Stand(RE::Actor& actor) {
    const auto* base=actor.GetActorBase();
    const bool female=base&&base->GetSex()==RE::SEX::kFemale;
    const std::span<const OuroborosStandingPose::Bone> bones=female ?
        std::span<const OuroborosStandingPose::Bone>(OuroborosStandingPose::kFemale) :
        std::span<const OuroborosStandingPose::Bone>(OuroborosStandingPose::kMale);
    for(const auto& bone:bones) {
        auto* node=model->GetObjectByName(RE::BSFixedString(bone.name));
        if(!node)continue;
        for(unsigned r=0;r<3;++r)for(unsigned c=0;c<3;++c)node->local.rotate.entry[r][c]=bone.turn[r*3+c];
        if(bone.name=="NPC Root [Root]"||bone.name=="NPC COM [COM ]")
            node->local.translate={bone.place[0],bone.place[1],bone.place[2]};
    }
}
void CopyPose() {
    // Only requested idles are mirrored. No animation graph, ragdoll or SMP
    // simulation is created for the display model. The real actor stays in its cell.
    Visit(*model,[](RE::NiAVObject& node){
        const std::string_view name=node.name.c_str()?node.name.c_str():"";
        if(!node.AsNode()||!name.starts_with("NPC "))return;
        if(const auto* live=source->GetObjectByName(node.name))node.local=live->local;
    });
}
void UncoverFirstPersonFace(RE::Actor& actor) {
    if(!actor.IsPlayerRef()||!source->GetAppCulled())return;
    // A full helmet deliberately hides the face. Preserve that decision.
    if(actor.GetWornArmor(RE::BGSBipedObjectForm::BipedObjectSlot::kHead))return;
    if(auto* face=model->GetObjectByName("BSFaceGenNiNodeSkinned"))face->SetAppCulled(false);
}

// Restores every shared scene node, even if a C++ exception exits the pass.
// Smart pointers retain any item whose asynchronous load retires it mid-pass.
struct ScenePass {
    RE::UI3DSceneManager& scene;
    RE::NiAVObject& actor;
    std::vector<std::pair<RE::NiPointer<RE::NiAVObject>,bool>> hidden;
    RE::ImageSpaceManager::UNK_BSImagespaceShaderISTemporalAA* temporal=nullptr;
    bool taa=false;
    ScenePass(RE::UI3DSceneManager& s,RE::NiAVObject& a):scene(s),actor(a) {
        {
            const RE::BSSpinLockGuard lock(scene.lock);
            for(const auto& group:scene.menuObjects)if(group)for(const auto& child:group->GetChildren()) {
                if(child&&child.get()!=&actor)hidden.emplace_back(child,child->GetAppCulled());
            }
        }
        // Finish allocating before changing shared scene state.
        scene.AttachChild(&actor,RE::INTERFACE_LIGHT_SCHEME::kInventory);
        {const RE::BSSpinLockGuard lock(scene.lock);for(const auto& [node,culled]:hidden)node->SetAppCulled(true);}
        if(auto* images=RE::ImageSpaceManager::GetSingleton())temporal=images->GetRuntimeData().BSImagespaceShaderISTemporalAA;
        if(temporal){taa=temporal->taaEnabled;temporal->taaEnabled=false;}
        actor.SetAppCulled(false);
    }
    ~ScenePass() {
        actor.SetAppCulled(true);
        if(temporal)temporal->taaEnabled=taa;
        scene.DetachChild(&actor);
        const RE::BSSpinLockGuard lock(scene.lock);
        if(actor.parent)actor.parent->DetachChild(&actor);
        for(const auto& [node,culled]:hidden)if(node->parent)node->SetAppCulled(culled);
    }
};
}

void Visit(RE::NiAVObject& root,const std::function<void(RE::NiAVObject&)>& visit) {
    visit(root);
    if(auto* node=root.AsNode())for(const auto& child:node->GetChildren())if(child)Visit(*child,visit);
}
void Reset() {std::lock_guard lock(mutex);Clear();dirtyActor=0;}
void Invalidate(RE::FormID actor) {dirtyActor=actor;}
void SetInput(float x,float y) {
    std::lock_guard lock(mutex);axes=OuroborosCharacterControls::Filter(x,y);inputAt=Clock::now();
}
void ResetView() {std::lock_guard lock(mutex);turn={};axes={};inputAt={};renderAt={};}

void Tick(RE::Actor& actor,bool worldPose) {
    std::lock_guard lock(mutex);
    auto* body=actor.Get3D(false);
    if(!body){Clear();return;}
    const auto now=Clock::now();
    const bool different=source.get()!=body||shownActor!=actor.GetFormID();
    if(different){turn={};axes={};inputAt={};renderAt={};}
    if(!model&&!different&&now<retryAt)return;
    const auto dirty=dirtyActor.exchange(0);
    if(dirty==actor.GetFormID()) {
        nextCheck=now+std::chrono::milliseconds(200);
        settleAt=now+std::chrono::milliseconds(1500);
    }
    bool rebuild=!model||different;
    if(rebuild||now>=nextCheck) {
        const auto current=OuroborosCharacterCopy::Makeup(*body);
        rebuild=rebuild||current!=makeup;
        makeup=current;nextCheck=now+std::chrono::milliseconds(500);
    }
    // A single delayed refresh accommodates body morphs applied after equip.
    // Unlike an every-frame clone, this is bounded even while the game is paused.
    if(settleAt!=Clock::time_point{}&&now>=settleAt){settleAt={};rebuild=true;}
    if(rebuild) {
        OuroborosCharacterCopy::Release(model);
        // CommonLib's NiPointer retains raw engine pointers through reset().
        source.reset(body);shownActor=actor.GetFormID();portrait={};
        retryAt=now+std::chrono::seconds(1);
        model=OuroborosCharacterCopy::Body(*body);
        if(!model)return;
        baseScale=model->local.scale;
        size=OuroborosCharacterSize::Of(actor,*body);
        UncoverFirstPersonFace(actor);
        // Sequence controllers must not advance the cloned skeleton over our
        // display pose, and must never target the live actor's graph.
        Visit(*model,[](RE::NiAVObject& part){part.controllers.reset();part.collisionObject.reset();});
        Stand(actor);model->SetAppCulled(true);lastWorldPose=false;
        logger::info("[Ouroboros character] display model rebuilt for {:08X}",shownActor);
    }
    if(worldPose&&now>=nextPose){CopyPose();nextPose=now+std::chrono::milliseconds(33);}
    else if(!worldPose&&lastWorldPose)Stand(actor);
    lastWorldPose=worldPose;
}

bool Render() {
    std::lock_guard lock(mutex);
    portrait={};
    if(!model||UIRoot::IsBookOpen()||UIRoot::IsConsoleOpen()||UIRoot::IsSuppressed()||
       UIRoot::IsInspectOpen()||OuroborosMenuTabs::CurrentPage()!=OuroborosMenuTabs::Page::kBackpack)return false;
    auto* scene=RE::UI3DSceneManager::GetSingleton();
    auto* inventory=RE::Inventory3DManager::GetSingleton();
    const auto screen=RE::BSGraphics::Renderer::GetScreenSize();
    if(!scene||!scene->camera||!inventory||screen.width<1||screen.height<1)return false;
    const auto& camera=*scene->camera;
    const auto& frustum=camera.GetRuntimeData2().viewFrustum;
    const auto look=Column(camera.world.rotate,0),up=Column(camera.world.rotate,1),right=Column(camera.world.rotate,2);
    const float depth=(inventory->itemPos-camera.world.translate).Dot(look);
    const float planeH=(frustum.fTop-frustum.fBottom)*depth,planeW=(frustum.fRight-frustum.fLeft)*depth;
    if(!std::isfinite(planeH)||!std::isfinite(planeW)||depth<=1||planeH<=0||planeW<=0)return false;
    const auto room=OuroborosCharacterRules::Room(float(screen.width),float(screen.height));
    if(room.w<=0||room.h<=0)return false;
    const float height=room.h/screen.height,width=room.w/screen.width;
    // Leave room for the rotated shoulders/weapon silhouette and mild tilt.
    const float envelope=(std::max)(size.width,size.height*.62f);
    const float grow=(std::min)(planeH*height/(size.height*1.08f),planeW*width/envelope);
    const float u=(room.x+room.w*.5f)/screen.width,v=(room.y+room.h*.5f)/screen.height;
    const float across=frustum.fLeft+(frustum.fRight-frustum.fLeft)*u;
    const float along=frustum.fTop+(frustum.fBottom-frustum.fTop)*v;
    model->local.scale=baseScale*grow;
    model->local.translate=camera.world.translate+(look+right*across+up*along)*depth-up*(size.height*grow*.5f);
    const auto now=Clock::now();
    if(now-inputAt>std::chrono::milliseconds(250))axes={}; // disconnected pad/focus loss
    if(renderAt!=Clock::time_point{})turn.Step(axes,std::chrono::duration<float>(now-renderAt).count());
    renderAt=now;
    const auto baseX=up.Cross(look),baseY=look*-1.f;
    const auto rotatedX=baseX*std::cos(turn.yaw)+baseY*std::sin(turn.yaw);
    const auto rotatedY=baseY*std::cos(turn.yaw)-baseX*std::sin(turn.yaw);
    Column(model->local.rotate,0,rotatedX);
    Column(model->local.rotate,1,rotatedY*std::cos(turn.pitch)+up*std::sin(turn.pitch));
    Column(model->local.rotate,2,up*std::cos(turn.pitch)-rotatedY*std::sin(turn.pitch));
    ScenePass pass(*scene,*model);
    RE::NiUpdateData update{};model->Update(update);
    inventory->Render();
    if(const auto* head=model->GetObjectByName("NPC Head [Head]")) {
        const auto delta=head->world.translate-camera.world.translate;
        const float z=delta.Dot(look);
        if(z>1) {
            const float headU=(delta.Dot(right)/z-frustum.fLeft)/(frustum.fRight-frustum.fLeft);
            const float headV=(frustum.fTop-delta.Dot(up)/z)/(frustum.fTop-frustum.fBottom);
            portrait=OuroborosCharacterRules::Portrait(headU,headV,size.height*grow/planeH,float(screen.width)/screen.height);
        }
    }
    return true;
}
OuroborosPortraitRules::Crop PortraitCrop(){std::lock_guard lock(mutex);return portrait;}
}
