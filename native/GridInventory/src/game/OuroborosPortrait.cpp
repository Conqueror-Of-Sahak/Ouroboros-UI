#include "game/OuroborosPortrait.h"
#include "game/OuroborosPortraitGeometry79.h"
#include "ui/Theme.h"
#include "ui/OuroborosInventoryArt.h"
#include "game/OuroborosPartyRules.h"
#include <map>
#include <d3d11.h>
#include <wrl/client.h>
#include <array>
#include <chrono>
#include <cstring>
#include <mutex>
#include <vector>

namespace FUI::OuroborosPortrait {
namespace {
using Microsoft::WRL::ComPtr;
using namespace OuroborosPortraitRules;
using Clock=std::chrono::steady_clock;
std::mutex mutex;
struct Capture { std::vector<std::uint8_t> pixels; unsigned level=0; std::uint64_t revision=0; };
std::map<RE::FormID,Capture> portraits;
RE::FormID activeActor=0x14,pendingActor=0x14;
unsigned requestedLevel=0,attempts=0;
std::uint64_t epoch=1,revision=1,requestEpoch=0;
bool open=false,requested=false;
Crop requestedCrop{};
Clock::time_point opened{},retryAt{};
// All D3D objects below belong exclusively to Render/Draw, never game/save
// callbacks. CPU pixels are copied under a short lock only at capture/load.
ComPtr<ID3D11Device> owner;
ComPtr<ID3D11Texture2D> staging,resolve;
ComPtr<ID3D11Query> query;
struct Image { ComPtr<ID3D11Texture2D> texture; ComPtr<ID3D11ShaderResourceView> view; std::uint64_t revision=0; };
std::map<RE::FormID,Image> images;
D3D11_TEXTURE2D_DESC pendingDesc{};
std::uint64_t pendingEpoch=0;
unsigned pendingLevel=0;
Clock::time_point submitted{};

void ClearJob(){query.Reset();staging.Reset();resolve.Reset();pendingEpoch=0;}
void FailJob(){ClearJob();std::lock_guard lock(mutex);requested=false;retryAt=Clock::now()+std::chrono::seconds(1);}
bool Supported(DXGI_FORMAT f){return f==DXGI_FORMAT_R8G8B8A8_UNORM||f==DXGI_FORMAT_R8G8B8A8_UNORM_SRGB||f==DXGI_FORMAT_B8G8R8A8_UNORM||f==DXGI_FORMAT_B8G8R8A8_UNORM_SRGB||f==DXGI_FORMAT_R10G10B10A2_UNORM;}
std::array<unsigned char,4> ReadPixel(const unsigned char* p,DXGI_FORMAT f){
    if(f==DXGI_FORMAT_B8G8R8A8_UNORM||f==DXGI_FORMAT_B8G8R8A8_UNORM_SRGB)return {p[2],p[1],p[0],255};
    if(f==DXGI_FORMAT_R10G10B10A2_UNORM){std::uint32_t v;std::memcpy(&v,p,4);return {static_cast<unsigned char>((v&1023)*255/1023),static_cast<unsigned char>(((v>>10)&1023)*255/1023),static_cast<unsigned char>(((v>>20)&1023)*255/1023),255};}
    return {p[0],p[1],p[2],255};
}
void Upload(ID3D11Device* device){
    std::vector<std::pair<RE::FormID,Capture>> changed;
    {std::lock_guard lock(mutex);
     for(auto it=images.begin();it!=images.end();)if(!portraits.contains(it->first))it=images.erase(it);else ++it;
     for(const auto& [id,capture]:portraits)if(!images.contains(id)||images[id].revision!=capture.revision)changed.emplace_back(id,capture);
    }
    for(const auto& [id,capture]:changed){
        if(capture.pixels.size()!=Bytes)continue;
        Image next;D3D11_TEXTURE2D_DESC d{};d.Width=Width;d.Height=Height;d.MipLevels=1;d.ArraySize=1;
        d.Format=DXGI_FORMAT_R8G8B8A8_UNORM;d.SampleDesc.Count=1;d.Usage=D3D11_USAGE_IMMUTABLE;d.BindFlags=D3D11_BIND_SHADER_RESOURCE;
        D3D11_SUBRESOURCE_DATA data{};data.pSysMem=capture.pixels.data();data.SysMemPitch=Width*4;
        if(SUCCEEDED(device->CreateTexture2D(&d,&data,&next.texture))&&SUCCEEDED(device->CreateShaderResourceView(next.texture.Get(),nullptr,&next.view))){next.revision=capture.revision;images[id]=std::move(next);}
    }
}
}
void Begin(){std::lock_guard lock(mutex);open=true;activeActor=0x14;attempts=0;opened=Clock::now();retryAt=opened;requested=false;++epoch;}
void End(){std::lock_guard lock(mutex);open=false;requested=false;++epoch;}
void SelectActor(RE::FormID actor){std::lock_guard lock(mutex);if(activeActor==actor)return;activeActor=actor;opened=Clock::now();retryAt=opened;requested=false;attempts=0;++epoch;}
unsigned CapturedLevel(RE::FormID actor){std::lock_guard lock(mutex);const auto it=portraits.find(actor);return it==portraits.end()?0:it->second.level;}
void Tick(unsigned level,Crop crop,bool safe){
    std::lock_guard lock(mutex);
    if(!open)return;
    if(!safe){requested=false;opened=Clock::now();++epoch;return;}
    if(!Valid(crop)||requested||attempts>=3||Clock::now()<retryAt)return;
    const auto found=portraits.find(activeActor);
    const bool hasImage=found!=portraits.end()&&found->second.pixels.size()==Bytes;
    const unsigned capturedLevel=hasImage?found->second.level:0;
    const double elapsed=std::chrono::duration<double>(Clock::now()-opened).count();
    if(!portraits.contains(activeActor)&&portraits.size()>=OuroborosPartyRules::MaxPortraits)return;
    if(activeActor==0x14 ? !Due(elapsed,level,capturedLevel,hasImage) :
       !(elapsed>=Delay&&OuroborosPartyRules::PortraitDue(level,capturedLevel,hasImage)))return;
    requestedCrop=crop;requestedLevel=level;requestEpoch=epoch;requested=true;++attempts;
}
void Render(){
    auto* data=RE::BSGraphics::Renderer::GetRendererDataSingleton();
    if(!data)return;
    auto* device=reinterpret_cast<ID3D11Device*>(data->forwarder);
    auto* context=reinterpret_cast<ID3D11DeviceContext*>(data->context);
    if(!device||!context)return;
    if(owner.Get()!=device){ClearJob();images.clear();owner=device;}
    Upload(device);
    if(query){
        bool valid;{std::lock_guard lock(mutex);valid=open&&epoch==pendingEpoch&&activeActor==pendingActor;}
        if(!valid){ClearJob();return;}
        if(Clock::now()-submitted>std::chrono::seconds(2)){FailJob();return;}
        BOOL complete=FALSE;const auto result=context->GetData(query.Get(),&complete,sizeof(complete),D3D11_ASYNC_GETDATA_DONOTFLUSH);
        if(FAILED(result)){FailJob();return;}
        if(result==S_FALSE||!complete)return;
        D3D11_MAPPED_SUBRESOURCE mapped{};
        const auto mappedResult=context->Map(staging.Get(),0,D3D11_MAP_READ,D3D11_MAP_FLAG_DO_NOT_WAIT,&mapped);
        if(mappedResult==DXGI_ERROR_WAS_STILL_DRAWING)return;
        if(FAILED(mappedResult)){FailJob();return;}
        std::vector<std::uint8_t> next(Bytes);
        for(unsigned y=0;y<Height;++y)for(unsigned x=0;x<Width;++x){
            const float sx=(x+.5f)*pendingDesc.Width/Width-.5f,sy=(y+.5f)*pendingDesc.Height/Height-.5f;
            const unsigned x0=static_cast<unsigned>(std::clamp(sx,0.f,float(pendingDesc.Width-1))),y0=static_cast<unsigned>(std::clamp(sy,0.f,float(pendingDesc.Height-1)));
            const unsigned x1=(std::min)(x0+1,pendingDesc.Width-1),y1=(std::min)(y0+1,pendingDesc.Height-1);
            const float tx=std::clamp(sx-x0,0.f,1.f),ty=std::clamp(sy-y0,0.f,1.f);
            auto at=[&](unsigned px,unsigned py){return ReadPixel(static_cast<const unsigned char*>(mapped.pData)+py*mapped.RowPitch+px*4,pendingDesc.Format);};
            const auto a=at(x0,y0),b=at(x1,y0),c=at(x0,y1),d=at(x1,y1);
            for(unsigned k=0;k<3;++k)next[(y*Width+x)*4+k]=static_cast<unsigned char>((a[k]*(1-tx)+b[k]*tx)*(1-ty)+(c[k]*(1-tx)+d[k]*tx)*ty);
            next[(y*Width+x)*4+3]=255;
        }
        context->Unmap(staging.Get(),0);
        {std::lock_guard lock(mutex);if(open&&epoch==pendingEpoch&&activeActor==pendingActor){portraits[pendingActor]={std::move(next),pendingLevel,++revision};requested=false;}}
        ClearJob();Upload(device);return;
    }
    Crop crop;std::uint64_t generation;unsigned level;RE::FormID actor;
    {std::lock_guard lock(mutex);if(!open||!requested||requestEpoch!=epoch)return;crop=requestedCrop;generation=epoch;level=requestedLevel;actor=activeActor;}
    // The menu character has just rendered; capture only its head/shoulders
    // before ImGui. This readback occurs only at a portrait milestone.
    ComPtr<ID3D11RenderTargetView> rtv;
    context->OMGetRenderTargets(1,rtv.GetAddressOf(),nullptr);
    if(!rtv){FailJob();return;}
    ComPtr<ID3D11Resource> resource;rtv->GetResource(&resource);
    ComPtr<ID3D11Texture2D> source;if(FAILED(resource.As(&source))){FailJob();return;}
    D3D11_TEXTURE2D_DESC desc{};source->GetDesc(&desc);
    if(!Supported(desc.Format)){static bool warned=false;if(!warned){logger::warn("[Ouroboros portrait] unsupported render-target format {}; keeping existing portrait",static_cast<int>(desc.Format));warned=true;}FailJob();return;}
    const unsigned x=static_cast<unsigned>(crop.x*desc.Width),y=static_cast<unsigned>(crop.y*desc.Height);
    const unsigned w=(std::min)(static_cast<unsigned>(crop.w*desc.Width),desc.Width-x),h=(std::min)(static_cast<unsigned>(crop.h*desc.Height),desc.Height-y);
    if(w<16||h<16||w>2048||h>2048){FailJob();return;}
    if(desc.SampleDesc.Count>1){auto resolved=desc;resolved.SampleDesc.Count=1;resolved.SampleDesc.Quality=0;resolved.BindFlags=0;resolved.MiscFlags=0;
        if(FAILED(device->CreateTexture2D(&resolved,nullptr,&resolve))){FailJob();return;}
        context->ResolveSubresource(resolve.Get(),0,source.Get(),0,desc.Format);source=resolve;
    }
    auto stageDesc=desc;stageDesc.Width=w;stageDesc.Height=h;stageDesc.MipLevels=1;stageDesc.ArraySize=1;stageDesc.SampleDesc.Count=1;stageDesc.SampleDesc.Quality=0;stageDesc.Usage=D3D11_USAGE_STAGING;stageDesc.BindFlags=0;stageDesc.CPUAccessFlags=D3D11_CPU_ACCESS_READ;stageDesc.MiscFlags=0;
    D3D11_QUERY_DESC q{};q.Query=D3D11_QUERY_EVENT;
    if(FAILED(device->CreateTexture2D(&stageDesc,nullptr,&staging))||FAILED(device->CreateQuery(&q,&query))){FailJob();return;}
    D3D11_BOX box{x,y,0,x+w,y+h,1};context->CopySubresourceRegion(staging.Get(),0,0,0,0,source.Get(),0,&box);context->End(query.Get());
    pendingDesc=stageDesc;pendingEpoch=generation;pendingLevel=level;pendingActor=actor;submitted=Clock::now();
}
bool DrawActor(ImDrawList* list,ImVec2 lo,ImVec2 hi,RE::FormID actor){
    const auto it=images.find(actor);if(it==images.end()||!it->second.view||!list)return false;
    // A captured portrait has a fixed 256:240 aspect. Letterbox it inside the
    // portrait aperture rather than stretching a face to the frame geometry.
    const float scale=(std::min)((hi.x-lo.x)/float(Width),(hi.y-lo.y)/float(Height));
    const float w=Width*scale,h=Height*scale;
    const ImVec2 fitted(lo.x+((hi.x-lo.x)-w)*.5f,lo.y+((hi.y-lo.y)-h)*.5f);
    const auto texture=reinterpret_cast<ImTextureID>(it->second.view.Get());
    OuroborosInventoryArt::ContactRect(list,texture,fitted,{fitted.x+w,fitted.y+h},(std::max)(.6f,w/60.f));
    list->AddImage(texture,fitted,{fitted.x+w,fitted.y+h});return true;
}
bool Draw(ImDrawList* list,ImVec2 lo,ImVec2 hi){return DrawActor(list,lo,hi,0x14);}
bool DrawMaskedActor(ImDrawList* list,ImVec2 lo,ImVec2 hi,RE::FormID actor,std::span<const OuroborosLayout::Point> aperture){
    const auto it=images.find(actor);if(it==images.end()||!it->second.view)return false;
    return OuroborosPortraitGeometry79::DrawClipped(list,reinterpret_cast<ImTextureID>(it->second.view.Get()),Width,Height,lo,hi,aperture);
}
bool DrawPartyActor(ImDrawList* list,ImVec2 lo,ImVec2 hi,RE::FormID actor,float rounding){
    return DrawFramedActor(list,lo,hi,actor,rounding);
}
bool DrawFramedActor(ImDrawList* list,ImVec2 lo,ImVec2 hi,RE::FormID actor,float rounding){
    const auto it=images.find(actor);if(it==images.end()||!it->second.view||!list||hi.x<=lo.x||hi.y<=lo.y)return false;
    // Contain the frame, crop the portrait uniformly, and round only its top.
    // Face proportions remain unchanged and no separate dark fade is added.
    const float fit=(std::max)((hi.x-lo.x)/float(Width),(hi.y-lo.y)/float(Height));
    const float u=(hi.x-lo.x)/(Width*fit),v=(hi.y-lo.y)/(Height*fit);
    const auto texture=reinterpret_cast<ImTextureID>(it->second.view.Get());
    const float split=.7f;
    list->AddImageRounded(texture,lo,{hi.x,lo.y+(hi.y-lo.y)*split},{(1-u)*.5f,(1-v)*.5f},{(1+u)*.5f,(1-v)*.5f+v*split},
        IM_COL32_WHITE,(std::max)(0.f,rounding),ImDrawFlags_RoundCornersTop);
    for(int band=0;band<16;++band){const float a=split+(1-split)*band/16.f,b=split+(1-split)*(band+1)/16.f;
        list->AddImage(texture,{lo.x,lo.y+(hi.y-lo.y)*a},{hi.x,lo.y+(hi.y-lo.y)*b},{(1-u)*.5f,(1-v)*.5f+v*a},{(1+u)*.5f,(1-v)*.5f+v*b});
    }
    return true;
}
void Save(SKSE::SerializationInterface* out){
    std::lock_guard lock(mutex);
    for(const auto& [id,capture]:portraits){if(capture.pixels.size()!=Bytes)continue;
        if(out->OpenRecord(id==0x14?Record:FollowerRecord,1)){
            if(id!=0x14)out->WriteRecordData(&id,sizeof(id));
            out->WriteRecordData(&capture.level,sizeof(capture.level));out->WriteRecordData(capture.pixels.data(),Bytes);
        }
    }
}
void ReadCapture(SKSE::SerializationInterface* in,std::uint32_t version,std::uint32_t length,bool follower){
    if(version!=1||length!=Bytes+sizeof(unsigned)+(follower?sizeof(RE::FormID):0))return;
    RE::FormID id=0x14,resolved=0x14;
    if(follower){if(in->ReadRecordData(&id,sizeof(id))!=sizeof(id)||!in->ResolveFormID(id,resolved)||resolved==0x14||!resolved)return;}
    unsigned level=0;std::vector<std::uint8_t> next(Bytes);
    if(in->ReadRecordData(&level,sizeof(level))!=sizeof(level)||in->ReadRecordData(next.data(),Bytes)!=Bytes)return;
    std::lock_guard lock(mutex);
    if(!portraits.contains(resolved)&&portraits.size()>=OuroborosPartyRules::MaxPortraits)return;
    portraits[resolved]={std::move(next),level,++revision};open=false;requested=false;++epoch;
}
void Load(SKSE::SerializationInterface* in,std::uint32_t version,std::uint32_t length){ReadCapture(in,version,length,false);}
void LoadFollower(SKSE::SerializationInterface* in,std::uint32_t version,std::uint32_t length){ReadCapture(in,version,length,true);}
void Revert(){std::lock_guard lock(mutex);open=false;requested=false;portraits.clear();activeActor=0x14;++epoch;++revision;}
}
