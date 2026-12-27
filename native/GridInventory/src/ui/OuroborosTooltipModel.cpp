#include "ui/OuroborosTooltipModel.h"
#include "ui/OuroborosItemTooltip.h"
#include "ui/ItemPreview.h"
#include "ui/IconCache.h"
#include "ui/Grid.h"
#include "ui/UIRoot.h"
#include "game/Inv3D.h"
#include <d3d11.h>
#include <array>
#include <atomic>
#include <chrono>
#include <format>
#include <memory>

namespace FUI::OuroborosTooltipModel {
namespace {
namespace Rules=OuroborosTooltipModelRules;
struct Slot {
    Selection selection;
    Rules::Gate gate;
    ID3D11Texture2D* texture{};
    ID3D11ShaderResourceView* view{};
    unsigned width=0,height=0;
    DXGI_FORMAT format=DXGI_FORMAT_UNKNOWN;
    int seen=-10;
    bool unavailable=false;
    float rotationRate=8.f;
    std::string binding;
};
std::array<Slot,2> slots;
std::atomic<bool> invalidate{false};
int bound=-1;
unsigned focus=0;
bool ownsScene=false,paused=false;
std::string ownedBinding;
ID3D11BlendState* premultiplied{};
ID3D11BlendState* previous{};
ID3D11DeviceContext* blendContext{};
float blendFactor[4]{};
UINT blendMask{};
double Now(){return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count();}
void Free(Slot& slot){if(slot.view)slot.view->Release();if(slot.texture)slot.texture->Release();slot.view=nullptr;slot.texture=nullptr;slot.width=slot.height=0;slot.format=DXGI_FORMAT_UNKNOWN;}
bool OwnsBinding(){return ownsScene&&bound>=0&&ItemPreview::GetSingleton()->IsInventorySource(ownedBinding);}
void ReleaseScene(){
    auto* capture=ItemPreview::GetSingleton();
    // A spell or inspect may have taken the single engine scene since our
    // last draw. Never unload another feature's source during that handoff.
    if(OwnsBinding()){capture->SetLiveCapture(false);capture->SetInspectScale(0);capture->UnloadCurrent();}
    ownsScene=false;paused=false;bound=-1;ownedBinding.clear();
}
void Clear(){ReleaseScene();for(auto& slot:slots){Free(slot);slot=Slot{};}focus=0;}
struct InventoryLease {
    RE::NiPointer<RE::TESObjectREFR> owner;
    std::unique_ptr<RE::InventoryEntryData> unit;
};
bool LoadUnit(InventoryLease& lease,const Selection& selection,RE::Inventory3DManager* manager,RE::TESBoundObject* object){
    auto* owner=RE::TESForm::LookupByID<RE::TESObjectREFR>(selection.owner);
    if(!owner||!object||object->GetFormID()!=selection.form)return false;
    auto inventory=owner->GetInventory([&](RE::TESBoundObject& candidate){return &candidate==object;});
    const auto found=inventory.find(object);
    if(found==inventory.end()||found->second.first<=0||!found->second.second)return false;
    auto* entry=found->second.second.get();
    RE::ExtraDataList* extra=nullptr;
    const auto scope=static_cast<Grid::ExtraScope>(selection.scope);
    if(scope==Grid::ExtraScope::kWorn){
        extra=Grid::WornExtraMatching(entry,selection.uid,selection.signature,selection.hand);
        if(!extra)return false;
    }else if(scope==Grid::ExtraScope::kUnit && (selection.uid||selection.signature)){
        extra=Grid::ExtraForPool(entry,selection.uid,selection.signature);
        if(!extra)extra=Grid::ExtraForUnit(entry,selection.uid,selection.index,selection.signature,false);
        if(!extra)return false; // an absent identified unit must not become a different copy
    }else if(scope==Grid::ExtraScope::kAny && entry->extraLists){
        for(auto* candidate:*entry->extraLists)if(candidate){extra=candidate;break;}
    }
    auto unit=std::make_unique<RE::InventoryEntryData>(object,1);
    if(extra)unit->AddExtraList(extra);
    lease.owner.reset(owner);
    lease.unit=std::move(unit);
    // The callback owns this selected entry for the whole source lifetime,
    // including a deferred load after close/selection change. The pinned
    // CommonLib InventoryEntryData destructor deletes only its list nodes;
    // AddExtraList borrows the real unit's ExtraDataList, never takes ownership.
    // That preserves the selected enchantment/temper/poison state without
    // deleting or fabricating any inventory extra data on release.
    Inv3D::LoadInventoryItem(manager,lease.unit.get());
    return true;
}
void BeginBlend(const ImDrawList*,const ImDrawCmd* command){
    auto* view=static_cast<ID3D11ShaderResourceView*>(command->UserCallbackData);if(!view)return;
    ID3D11Device* device{};view->GetDevice(&device);if(!device)return;
    device->GetImmediateContext(&blendContext);
    if(premultiplied){
        ID3D11Device* previousDevice{};premultiplied->GetDevice(&previousDevice);
        const bool changed=previousDevice!=device;if(previousDevice)previousDevice->Release();
        if(changed){premultiplied->Release();premultiplied=nullptr;}
    }
    if(!premultiplied){
        D3D11_BLEND_DESC description{};auto& target=description.RenderTarget[0];
        target.BlendEnable=TRUE;target.SrcBlend=D3D11_BLEND_ONE;target.DestBlend=D3D11_BLEND_INV_SRC_ALPHA;
        target.BlendOp=D3D11_BLEND_OP_ADD;target.SrcBlendAlpha=D3D11_BLEND_ONE;
        target.DestBlendAlpha=D3D11_BLEND_INV_SRC_ALPHA;target.BlendOpAlpha=D3D11_BLEND_OP_ADD;
        target.RenderTargetWriteMask=D3D11_COLOR_WRITE_ENABLE_ALL;
        device->CreateBlendState(&description,&premultiplied);
    }
    device->Release();
    if(blendContext){blendContext->OMGetBlendState(&previous,blendFactor,&blendMask);if(premultiplied)blendContext->OMSetBlendState(premultiplied,nullptr,0xffffffff);}
}
void EndBlend(const ImDrawList*,const ImDrawCmd*){
    if(blendContext){blendContext->OMSetBlendState(previous,blendFactor,blendMask);blendContext->Release();blendContext=nullptr;}
    if(previous){previous->Release();previous=nullptr;}
}
bool Visible(const Slot& slot){return slot.selection&&slot.seen>=ImGui::GetFrameCount()-1;}
bool CopyFrame(Slot& slot,ItemPreview* capture){
    auto* source=capture->GetTexture();if(!source)return false;
    D3D11_TEXTURE2D_DESC desc{};source->GetDesc(&desc);
    ImVec2 uv0,uv1;capture->GetMarginUV(uv0,uv1);
    D3D11_BOX area{};
    area.left=static_cast<UINT>((std::clamp)(std::floor(uv0.x*desc.Width),0.f,float(desc.Width)));
    area.top=static_cast<UINT>((std::clamp)(std::floor(uv0.y*desc.Height),0.f,float(desc.Height)));
    area.right=static_cast<UINT>((std::clamp)(std::ceil(uv1.x*desc.Width),float(area.left),float(desc.Width)));
    area.bottom=static_cast<UINT>((std::clamp)(std::ceil(uv1.y*desc.Height),float(area.top),float(desc.Height)));
    area.front=0;area.back=1;
    const UINT width=area.right-area.left,height=area.bottom-area.top;if(!width||!height)return false;
    ID3D11Device* device{};source->GetDevice(&device);if(!device)return false;
    if(slot.texture){
        ID3D11Device* previousDevice{};slot.texture->GetDevice(&previousDevice);
        const bool changed=previousDevice!=device;if(previousDevice)previousDevice->Release();
        if(changed)Free(slot);
    }
    if(!slot.texture||slot.width!=width||slot.height!=height||slot.format!=desc.Format){
        Free(slot);
        desc.Width=width;desc.Height=height;desc.MipLevels=1;desc.ArraySize=1;
        desc.Usage=D3D11_USAGE_DEFAULT;desc.BindFlags=D3D11_BIND_SHADER_RESOURCE;
        desc.CPUAccessFlags=0;desc.MiscFlags=0;desc.SampleDesc={1,0};
        if(FAILED(device->CreateTexture2D(&desc,nullptr,&slot.texture))||
           FAILED(device->CreateShaderResourceView(slot.texture,nullptr,&slot.view))){device->Release();Free(slot);return false;}
        slot.width=width;slot.height=height;slot.format=desc.Format;
    }
    ID3D11DeviceContext* context{};device->GetImmediateContext(&context);device->Release();
    if(!context)return false;
    context->CopySubresourceRegion(slot.texture,0,0,0,0,source,0,&area);context->Release();
    return true; // native model pixels stay on the GPU; no map/readback/image icon
}
}
void Select(unsigned index,const Selection& selection){
    if(index>=slots.size())return;
    auto& slot=slots[index];slot.seen=ImGui::GetFrameCount();
    if(slot.selection==selection)return;
    slot.selection=selection;slot.gate.Select(Now());slot.unavailable=false;
    slot.binding=std::format("tooltip:{}:{}:{}:{}:{}:{}:{}:{}",index,slot.gate.generation,
        selection.owner,selection.form,selection.uid,selection.signature,selection.hand,selection.scope);
    // Do not free an SRV while the current ImGui draw list might still refer
    // to it. Its old generation is hidden now; Harvest replaces it next frame.
}
void Focus(unsigned index){focus=(std::min)(index,1u);}
bool OwnsScene(){return OwnsBinding();}
bool PrepareFrame(bool sceneAvailable){
    if(invalidate.exchange(false))Clear();
    const bool visible=UIRoot::IsSessionOpen()&&!UIRoot::IsBookOpen()&&!UIRoot::IsConsoleOpen()&&
        !UIRoot::IsSuppressed()&&(!UIRoot::HasBlockingWindow()||OuroborosItemTooltip::DetailsOpen());
    if(!sceneAvailable||!visible||(!Visible(slots[0])&&!Visible(slots[1]))){ReleaseScene();return false;}
    auto* capture=ItemPreview::GetSingleton();
    int target=-1;
    // Seed each real comparison model once, then keep the focused card live.
    // Switching a loaded model every frame would thrash Skyrim's one scene.
    if(bound>=0&&Visible(slots[bound])&&!slots[bound].gate.Ready()&&!slots[bound].unavailable)target=bound;
    if(target<0)for(unsigned i=0;i<slots.size();++i)
        if(Visible(slots[i])&&!slots[i].gate.Ready()&&!slots[i].unavailable){target=static_cast<int>(i);break;}
    if(target<0&&Visible(slots[focus])&&!slots[focus].unavailable)target=static_cast<int>(focus);
    if(target<0){ReleaseScene();return false;}
    auto& slot=slots[target];const double now=Now();
    if(!slot.gate.Settled(now)){if(ownsScene)return true;return false;}
    if(!slot.gate.Ready()&&now-slot.gate.changedAt>12.0){slot.unavailable=true;ReleaseScene();return true;}
    if(!paused){IconCache::GetSingleton()->PauseForLivePreview();paused=true;}
    // An asynchronous previous request must finish before it can be safely
    // detached. Pause thumbnail work while draining it; do not launch another.
    if(!capture->IsInventorySource(slot.binding)&&capture->LoadPending())return true;
    if(!capture->IsInventorySource(slot.binding)){
        auto* object=RE::TESForm::LookupByID<RE::TESBoundObject>(slot.selection.form);
        if(!IconCache::CanPreviewInventoryItem(object)||!IconCache::PreviewMemoryAvailable()){
            slot.unavailable=true;return true;
        }
        if(!capture->IsRunning())capture->Begin();
        capture->SetLiveCapture(true);
        const auto selection=slot.selection;
        auto lease=std::make_shared<InventoryLease>();
        capture->SetInventorySource(slot.binding,[selection,lease](auto* manager,auto* item){return LoadUnit(*lease,selection,manager,item);});
        ownsScene=true;bound=target;ownedBinding=slot.binding;
        // A prior copy was genuinely this unit, but a rebind still needs a
        // fresh capture before its live path can accept a new scene stamp.
        slot.gate.prepared=0;slot.gate.nextFrame=0;
    }
    if(capture->InventorySourceFailed()||(!slot.gate.Ready()&&now-slot.gate.changedAt>12.0)){
        slot.unavailable=true;ReleaseScene();return true;
    }
    // Let the requested angle settle and be captured before changing it again.
    if(slot.gate.prepared&&now<slot.gate.nextFrame+.25)return true;
    if(!slot.gate.Due(now))return true;
    auto* object=RE::TESForm::LookupByID<RE::TESBoundObject>(slot.selection.form);
    if(!object){slot.unavailable=true;ReleaseScene();return true;}
    const auto display=ImGui::GetIO().DisplaySize;
    const float extent=(std::min)({512.f,display.x*.55f,display.y*.55f});
    auto def=IconCache::GetSingleton()->ResolveDef(object);
    def.rz+=static_cast<float>(std::fmod((now-slot.gate.changedAt)*slot.rotationRate,360.0));
    capture->SetParkPos({display.x*.5f,display.y*.5f});capture->SetInspectScale(0);
    capture->SetLightOffset(def.lightAz,def.lightEl);
    slot.gate.Prepare(capture->GetCaptureStamp());
    slot.gate.nextFrame=now+1.0/24.0;
    capture->Request(object,{display.x*.5f-extent*.5f,display.y*.5f-extent*.5f},
        {extent,extent},1.f,0,0,&def,true);
    return true;
}
void SetRotationRate(unsigned slot,float degreesPerSecond){
    if(slot<slots.size()&&std::isfinite(degreesPerSecond))slots[slot].rotationRate=std::clamp(degreesPerSecond,0.f,20.f);
}
void HarvestFrame(){
    if(!OwnsBinding()||bound<0)return;
    auto& slot=slots[bound];auto* capture=ItemPreview::GetSingleton();
    auto* object=RE::TESForm::LookupByID<RE::TESBoundObject>(slot.selection.form);
    if(slot.gate.Accept(capture->GetCaptureStamp(),capture->IsCurrent(object),
        capture->IsInventorySource(slot.binding),capture->ParkSettled())&&CopyFrame(slot,capture))slot.gate.Captured(Now());
}
bool Draw(ImDrawList* draw,unsigned index,OuroborosTooltipLayout::Rect box){
    if(!draw||index>=slots.size())return false;
    const auto& slot=slots[index];if(!slot.selection||!slot.gate.Ready()||!slot.view||slot.unavailable)return false;
    const auto fitted=Rules::Contain(float(slot.width),float(slot.height),box.w,box.h);
    const ImVec2 lo(box.x+(box.w-fitted.width)*.5f,box.y+(box.h-fitted.height)*.5f);
    draw->PushClipRect({box.x,box.y},{box.Right(),box.Bottom()},true);
    draw->AddCallback(BeginBlend,slot.view);
    draw->AddImage(reinterpret_cast<ImTextureID>(slot.view),lo,{lo.x+fitted.width,lo.y+fitted.height});
    draw->AddCallback(EndBlend,nullptr);draw->PopClipRect();return true;
}
const char* Status(unsigned index){
    if(index>=slots.size()||!slots[index].selection)return "";
    const auto& slot=slots[index];return slot.unavailable?"3D preview unavailable":slot.gate.Ready()?"":"Loading 3D model...";
}
void Reset(){invalidate.store(true);}
}
