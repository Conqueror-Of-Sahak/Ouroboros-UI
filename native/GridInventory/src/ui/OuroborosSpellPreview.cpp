#include "ui/OuroborosSpellPreview.h"
#include "ui/OuroborosPages.h"
#include "ui/OuroborosMenuTabs.h"
#include "ui/OuroborosPreviewRules.h"
#include "ui/ItemPreview.h"
#include "ui/IconCache.h"
#include "ui/UIRoot.h"
#include <RE/B/BSModelDB.h>
#include <d3d11.h>
#include <atomic>
#include <chrono>
#include <deque>
#include <string>

namespace FUI::OuroborosSpellPreview {
namespace {
namespace Rules=OuroborosPreviewRules;
RE::FormID selected{};
RE::TESBoundObject* model{};
RE::TESForm* source{};
bool timedOut{},reportedReady{},ownsScene{};
double selectedAt{},nextCapture{},nextWarm{};
Rules::CaptureGate gate;
std::atomic<bool> invalidate{false};
struct WarmModel {std::string path;RE::NiPointer<RE::NiNode> node;};
std::deque<WarmModel> warmModels;
std::vector<std::uint32_t> warmWindow;
std::deque<std::uint32_t> warmQueue;
ID3D11BlendState* premultiplied{};
ID3D11BlendState* previous{};
float factor[4]{};
UINT mask{};
ID3D11DeviceContext* context{};
double Now(){return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count();}
bool Ready(){auto* capture=ItemPreview::GetSingleton();return ownsScene&&model&&gate.Ready(capture->GetCaptureStamp(),capture->IsCurrent(model),capture->IsMagicSource(source))&&capture->GetShaderResourceView();}
void BeginBlend(const ImDrawList*,const ImDrawCmd* command) {
    // The callback carries the live capture being drawn and preserves the
    // existing renderer blend state around its premultiplied-alpha image.
    auto* view=static_cast<ID3D11ShaderResourceView*>(command->UserCallbackData);if(!view)return;
    ID3D11Device* device{};view->GetDevice(&device);if(!device)return;
    device->GetImmediateContext(&context);
    if(!premultiplied){
        D3D11_BLEND_DESC description{};auto& target=description.RenderTarget[0];
        target.BlendEnable=TRUE;target.SrcBlend=D3D11_BLEND_ONE;
        target.DestBlend=D3D11_BLEND_INV_SRC_ALPHA;target.BlendOp=D3D11_BLEND_OP_ADD;
        target.SrcBlendAlpha=D3D11_BLEND_ONE;target.DestBlendAlpha=D3D11_BLEND_INV_SRC_ALPHA;
        target.BlendOpAlpha=D3D11_BLEND_OP_ADD;target.RenderTargetWriteMask=D3D11_COLOR_WRITE_ENABLE_ALL;
        device->CreateBlendState(&description,&premultiplied);
    }
    device->Release();
    if(context){context->OMGetBlendState(&previous,factor,&mask);if(premultiplied)context->OMSetBlendState(premultiplied,nullptr,0xffffffff);}
}
void EndBlend(const ImDrawList*,const ImDrawCmd*) {
    if(context){context->OMSetBlendState(previous,factor,mask);context->Release();context=nullptr;}
    if(previous){previous->Release();previous=nullptr;}
}
void WarmNext() {
    const double now=Now();
    if(warmQueue.empty()||now<nextWarm||ItemPreview::GetSingleton()->LoadPending())return;
    nextWarm=now+.20; // at most one future model per 200 ms; selected capture has priority
    const auto id=warmQueue.front();warmQueue.pop_front();
    auto* form=RE::TESForm::LookupByID(id);auto* display=IconCache::MagicDisplayObject(form);
    auto* mesh=display?display->As<RE::TESModel>():nullptr;
    if(!mesh||!mesh->GetModel()||!*mesh->GetModel())return;
    const std::string path=mesh->GetModel();
    for(auto it=warmModels.begin();it!=warmModels.end();++it)if(_stricmp(it->path.c_str(),path.c_str())==0){
        auto entry=std::move(*it);warmModels.erase(it);warmModels.push_back(std::move(entry));return;
    }
    // ModelDB loads resources without attaching a second Inventory3D scene.
    // Retain a small set of references so the next LoadMagic can reuse them.
    RE::NiPointer<RE::NiNode> node;RE::BSModelDB::DBTraits::ArgsType args;
    RE::BSModelDB::Demand(path.c_str(),node,args);
    if(node){warmModels.push_back({path,std::move(node)});while(warmModels.size()>12)warmModels.pop_front();}
}
}
void InvalidateCaches(){invalidate.store(true);}
void Reset(){
    auto* capture=ItemPreview::GetSingleton();
    if(ownsScene){capture->SetLiveCapture(false);capture->SetInspectScale(0);capture->UnloadCurrent();}
    ownsScene=false;selected=0;model=nullptr;source=nullptr;timedOut=false;reportedReady=false;selectedAt=0;nextCapture=0;gate.Select(0,capture->GetCaptureStamp());
    // Warm model references survive a normal tab/menu close. A load/new game
    // or cache reset invalidates them separately; no frozen previews are kept.
}
void QueueWarm(std::span<RE::TESForm* const> forms){
    std::vector<std::uint32_t> ids;ids.reserve(forms.size());for(auto* form:forms)if(form)ids.push_back(form->GetFormID());
    const auto window=Rules::Window(ids,selected);
    if(window==warmWindow)return;
    warmWindow=window;warmQueue.assign(window.begin(),window.end());
    auto* icons=IconCache::GetSingleton();
    for(auto id:window){
        auto* form=RE::TESForm::LookupByID(id);
        auto* object=form?form->As<RE::TESBoundObject>():nullptr;
        if(!object)object=IconCache::MagicDisplayObject(form);
        if(object){(void)icons->Get(object);icons->Prefetch(object);}
    }
}
void Select(RE::TESForm* form){
    const auto id=form?form->GetFormID():0;
    if(id==selected)return;
    selected=id;source=form;model=IconCache::MagicDisplayObject(form);
    if(!model&&ownsScene){auto* capture=ItemPreview::GetSingleton();capture->SetLiveCapture(false);capture->UnloadCurrent();}
    selectedAt=Now();timedOut=false;reportedReady=false;
    gate.Select(id,ItemPreview::GetSingleton()->GetCaptureStamp());nextCapture=0;
    if(id)SKSE::log::info("[Ouroboros spell preview] selected={:08X} display={:08X}",id,model?model->GetFormID():0);
}
bool PrepareFrame(){
    if(invalidate.exchange(false)){
        Reset();warmModels.clear();warmWindow.clear();warmQueue.clear();nextWarm=0;
    }
    const bool visible=UIRoot::IsSessionOpen()&&!UIRoot::IsBookOpen()&&!UIRoot::IsConsoleOpen()&&
        !UIRoot::IsSuppressed()&&!UIRoot::HasBlockingWindow()&&
        OuroborosMenuTabs::CurrentPage()==OuroborosMenuTabs::Page::kSpells&&
        OuroborosPages::MagicSpellsFocused()&&OuroborosPages::MagicTab()!=3;
    if(!visible){Reset();return false;}
    auto* capture=ItemPreview::GetSingleton();
    if(!ownsScene){IconCache::GetSingleton()->PauseForLivePreview();capture->UnloadCurrent();ownsScene=true;capture->SetLiveCapture(true);}
    if(!model||timedOut){WarmNext();return true;}
    if(!capture->IsRunning())capture->Begin();
    capture->SetLiveCapture(true);capture->SetMagicSource(source);
    gate.Prepare(capture->GetCaptureStamp());
    const double now=Now();
    if(!reportedReady&&selectedAt&&now-selectedAt>12){
        timedOut=true;
        SKSE::log::warn("[Ouroboros spell preview] timed out selected={:08X} display={:08X} models={} loading={} parked={} stamp={}",
            selected,model->GetFormID(),capture->SceneModelCount(),capture->LoadPending(),capture->ParkTicks(),capture->GetCaptureStamp());
        capture->SetLiveCapture(false);capture->UnloadCurrent();return true;
    }
    if(now>=nextCapture){
        nextCapture=now+1.0/30.0;
        const auto size=ImGui::GetIO().DisplaySize;
        const float extent=(std::min)({640.0f,size.x*.60f,size.y*.60f});
        capture->SetParkPos({size.x*.5f,size.y*.5f});capture->SetInspectScale(0);capture->SetLightOffset(0,0);
        capture->Request(model,{size.x*.5f-extent*.5f,size.y*.5f-extent*.5f},{extent,extent},1.0f,0,0,nullptr,true);
    }
    if(reportedReady)WarmNext();
    return true;
}
void HarvestFrame(){
    if(!Ready())return;
    if(!reportedReady){reportedReady=true;SKSE::log::info("[Ouroboros spell preview] live frame selected={:08X}",selected);}
}
bool Draw(ImDrawList* draw,OuroborosLayout::Rect square){
    // The right window is reserved for the selected game's live 3D capture.
    // Missing/pending models never fall back to a list icon or a saved frame.
    if(!draw||!selected||!model||!Ready())return false;
    auto* capture=ItemPreview::GetSingleton();
    auto* view=capture->GetShaderResourceView();ImVec2 uv0,uv1;capture->GetMarginUV(uv0,uv1);
    D3D11_TEXTURE2D_DESC desc{};if(auto* texture=capture->GetTexture())texture->GetDesc(&desc);
    const float pixelWidth=(std::max)(1.f,float(desc.Width))*(uv1.x-uv0.x);
    const float pixelHeight=(std::max)(1.f,float(desc.Height))*(uv1.y-uv0.y);
    float aspect=pixelWidth/(std::max)(.001f,pixelHeight);
    const float inset=(std::min)(square.w,square.h)*.07f;
    const float availableWidth=(std::max)(1.f,square.w-2*inset),availableHeight=(std::max)(1.f,square.h-2*inset);
    aspect=(std::max)(.001f,aspect);
    const float h=(std::min)(availableHeight,availableWidth/aspect),w=h*aspect;
    const ImVec2 lo(square.x+(square.w-w)*.5f,square.y+(square.h-h)*.5f),hi(lo.x+w,lo.y+h);
    draw->PushClipRect({square.x+inset,square.y+inset},{square.Right()-inset,square.Bottom()-inset},true);
    draw->AddCallback(BeginBlend,view);
    draw->AddImage(reinterpret_cast<ImTextureID>(view),lo,hi,uv0,uv1);
    draw->AddCallback(EndBlend,nullptr);
    draw->PopClipRect();return true;
}
const char* Status(){return !selected?"":timedOut?"3D preview unavailable":Ready()?"":model?"Loading 3D preview...":"No 3D preview model";}
}
