#include "ui/OuroborosFogMorph.h"
#include "ui/OuroborosFogMorphMath.h"
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosFogMorphShader.h"
#include <imgui.h>
#include <imgui_impl_dx11.h>
#include <d3d11.h>
#include <d3dcompiler.h>
#include <wrl/client.h>
#include <algorithm>
#include <array>
#include <cmath>
#include <cstring>
#include <vector>
#include <memory>

namespace FUI::OuroborosFogMorph {
namespace {
using Microsoft::WRL::ComPtr;
ID3D11Device* device{};
ID3D11DeviceContext* context{};
ComPtr<ID3D11VertexShader> vertexShader;
ComPtr<ID3D11PixelShader> pixelShader;
ComPtr<ID3D11Buffer> constants;
ComPtr<ID3D11SamplerState> sampler;
ComPtr<ID3D11BlendState> blend;
ComPtr<ID3D11DepthStencilState> depth;
ComPtr<ID3D11RasterizerState> rasterizer;
struct Surface {
    ComPtr<ID3D11Texture2D> texture;
    ComPtr<ID3D11RenderTargetView> target;
    ComPtr<ID3D11ShaderResourceView> resource;
    void Reset(){resource.Reset();target.Reset();texture.Reset();}
};
Surface outgoing,incoming,retarget,backdropSurface;
struct DrawListDelete {void operator()(ImDrawList* p)const{if(p)IM_DELETE(p);}};
std::unique_ptr<ImDrawList,DrawListDelete> backdropPrevious,backdropOld;
ImVec2 backdropSize{},backdropScale{1,1};
int width{},height{};
bool ready{},active{},opening{},previousValid{},firstFrame{},darkFog{},closing{},contentOnly{},categoryOnly{};
bool categoryFramesStable{true},pairPending{},comparePixels{};
bool backdropPhaseReady{};
OuroborosFogMorphMath::Phase backdropPhase{};
double started{};
float duration{};
JournalRegions liveRegions{},lastRegions{},oldRegions{};
ImDrawList* previousCursor{};
unsigned previousCursorIndex{},previousPointerIndex{};
ImDrawList* navigationList{};
unsigned navigationFirst{};
ImDrawList* categoryNavigationList{};
unsigned categoryNavigationFirst{},previousCategoryIndex{};
struct ArtRange {ImDrawList* list;unsigned first,last;bool sharedPages=false,underlay=false;};
std::vector<ArtRange> categoryArt,previousCategoryArt;

// Capture every pipeline binding changed by our pass; the caller's game and
// other mods receive their original state even when an allocation/map fails.
struct State {
    ID3D11DeviceContext* c;
    std::array<ID3D11RenderTargetView*,8> targets{};
    ID3D11DepthStencilView* dsv{};
    ID3D11BlendState* blendState{};float factor[4]{};UINT mask{};
    ID3D11DepthStencilState* depthState{};UINT stencil{};
    ID3D11RasterizerState* raster{};
    D3D11_VIEWPORT viewports[16]{};UINT viewportCount{16};
    ID3D11InputLayout* layout{};D3D11_PRIMITIVE_TOPOLOGY topology{};
    ID3D11VertexShader* vs{};ID3D11PixelShader* ps{};ID3D11GeometryShader* gs{};
    ID3D11HullShader* hs{};ID3D11DomainShader* ds{};
    std::array<ID3D11ClassInstance*,256> vc{},pc{},gc{},hc{},dc{};
    UINT vn{256},pn{256},gn{256},hn{256},dn{256};
    ID3D11Buffer* buffer{};ID3D11SamplerState* sample{};
    ID3D11ShaderResourceView* resources[2]{};
    explicit State(ID3D11DeviceContext* c):c(c) {
        c->OMGetRenderTargets(8,targets.data(),&dsv);
        c->OMGetBlendState(&blendState,factor,&mask);c->OMGetDepthStencilState(&depthState,&stencil);
        c->RSGetState(&raster);c->RSGetViewports(&viewportCount,viewports);
        c->IAGetInputLayout(&layout);c->IAGetPrimitiveTopology(&topology);
        c->VSGetShader(&vs,vc.data(),&vn);c->PSGetShader(&ps,pc.data(),&pn);c->GSGetShader(&gs,gc.data(),&gn);
        c->HSGetShader(&hs,hc.data(),&hn);c->DSGetShader(&ds,dc.data(),&dn);
        c->PSGetConstantBuffers(0,1,&buffer);c->PSGetSamplers(0,1,&sample);c->PSGetShaderResources(0,2,resources);
    }
    void RestoreTargets(){c->OMSetRenderTargets(8,targets.data(),dsv);}
    template<class T> static void Release(T* p){if(p)p->Release();}
    ~State(){
        ID3D11ShaderResourceView* empty[2]{};c->PSSetShaderResources(0,2,empty);RestoreTargets();
        c->OMSetBlendState(blendState,factor,mask);c->OMSetDepthStencilState(depthState,stencil);
        c->RSSetState(raster);c->RSSetViewports(viewportCount,viewports);
        c->IASetInputLayout(layout);c->IASetPrimitiveTopology(topology);
        c->VSSetShader(vs,vc.data(),vn);c->PSSetShader(ps,pc.data(),pn);c->GSSetShader(gs,gc.data(),gn);
        c->HSSetShader(hs,hc.data(),hn);c->DSSetShader(ds,dc.data(),dn);
        c->PSSetConstantBuffers(0,1,&buffer);c->PSSetSamplers(0,1,&sample);c->PSSetShaderResources(0,2,resources);
        for(auto* p:targets)Release(p);Release(dsv);Release(blendState);Release(depthState);Release(raster);Release(layout);
        Release(vs);Release(ps);Release(gs);Release(hs);Release(ds);Release(buffer);Release(sample);
        for(auto* p:resources)Release(p);
        for(auto* p:vc)Release(p);for(auto* p:pc)Release(p);for(auto* p:gc)Release(p);
        for(auto* p:hc)Release(p);for(auto* p:dc)Release(p);
    }
};
bool MakeSurface(Surface& s){
    if(s.texture)return true;
    D3D11_TEXTURE2D_DESC d{};d.Width=width;d.Height=height;d.MipLevels=1;d.ArraySize=1;
    d.Format=DXGI_FORMAT_R8G8B8A8_UNORM;d.SampleDesc.Count=1;d.Usage=D3D11_USAGE_DEFAULT;
    d.BindFlags=D3D11_BIND_RENDER_TARGET|D3D11_BIND_SHADER_RESOURCE;
    if(FAILED(device->CreateTexture2D(&d,nullptr,s.texture.GetAddressOf()))||
       FAILED(device->CreateRenderTargetView(s.texture.Get(),nullptr,s.target.GetAddressOf()))||
       FAILED(device->CreateShaderResourceView(s.texture.Get(),nullptr,s.resource.GetAddressOf()))){s.Reset();return false;}
    return true;
}
bool FitSurfaces(){
    const auto& io=ImGui::GetIO();
    const int w=static_cast<int>(std::ceil(io.DisplaySize.x*io.DisplayFramebufferScale.x));
    const int h=static_cast<int>(std::ceil(io.DisplaySize.y*io.DisplayFramebufferScale.y));
    if(w<1||h<1||w>16384||h>16384)return false;
    if(w!=width||h!=height){outgoing.Reset();incoming.Reset();retarget.Reset();backdropSurface.Reset();backdropPrevious.reset();backdropOld.reset();width=w;height=h;active=false;previousValid=false;pairPending=false;comparePixels=false;}
    return MakeSurface(outgoing)&&MakeSurface(incoming);
}
// Navigation and pointer are drawn normally after compositing. Split only the foreground
// index range while the effect is active; never copy every vertex each frame.
struct CursorCommands {
    ImDrawList* list;std::vector<ImDrawCmd> saved;
    CursorCommands(ImDrawList* list,unsigned first,bool pointerOnly):list(list){
        if(!list)return;
        saved.assign(list->CmdBuffer.begin(),list->CmdBuffer.end());
        for(auto& command:list->CmdBuffer){
            if(command.UserCallback){if(pointerOnly){command.UserCallback=nullptr;command.ElemCount=0;}continue;}
            const unsigned begin=command.IdxOffset,end=begin+command.ElemCount;
            if(pointerOnly){const unsigned skip=(std::min)(command.ElemCount,first>begin?first-begin:0u);command.IdxOffset+=skip;command.ElemCount-=skip;}
            else if(end>first)command.ElemCount=first>begin?first-begin:0;
        }
    }
    ~CursorCommands(){if(list)std::copy(saved.begin(),saved.end(),list->CmdBuffer.begin());}
};
// Draw-index ranges keep authored panel art outside a category change. Split
// commands rather than copying vertices or resampling the artwork. Empty and
// overlapping ranges are normalized so stable geometry is never painted twice.
struct ArtCommands {
    struct Saved {ImDrawList* list;std::vector<ImDrawCmd> commands;};
    std::vector<Saved> saved;
    ArtCommands(ImDrawData* data,const std::vector<ArtRange>* ranges,bool stableOnly,bool keepRanges=categoryOnly&&categoryFramesStable){
        if(!data||!ranges)return;
        for(auto* list:data->CmdLists){
            std::vector<std::pair<unsigned,unsigned>> spans;
            for(const auto& r:*ranges)if((r.sharedPages||r.underlay||keepRanges)&&r.list==list&&r.last>r.first)spans.emplace_back(r.first,r.last);
            if(spans.empty()&&!stableOnly)continue;
            std::sort(spans.begin(),spans.end());
            std::vector<std::pair<unsigned,unsigned>> merged;
            for(auto span:spans){
                if(!merged.empty()&&span.first<=merged.back().second)merged.back().second=(std::max)(merged.back().second,span.second);
                else merged.push_back(span);
            }
            saved.push_back({list,{list->CmdBuffer.begin(),list->CmdBuffer.end()}});
            list->CmdBuffer.clear();
            for(const auto& command:saved.back().commands){
                if(command.UserCallback){
                    // UIRoot's first draw-list begins with the mip-sampler
                    // setup. Stable frame art must keep that same sampling.
                    const bool preamble=stableOnly&&list==data->CmdLists[0]&&command.IdxOffset==0;
                    if(!stableOnly||preamble)list->CmdBuffer.push_back(command);
                    continue;
                }
                const unsigned begin=command.IdxOffset,end=begin+command.ElemCount;
                auto emit=[&](unsigned a,unsigned b){if(b>a){auto part=command;part.IdxOffset=a;part.ElemCount=b-a;list->CmdBuffer.push_back(part);}};
                unsigned next=begin;
                for(auto [a,b]:merged){
                    a=(std::max)(a,begin);b=(std::min)(b,end);if(b<=a)continue;
                    if(stableOnly)emit(a,b);else emit(next,a);
                    next=(std::max)(next,b);
                }
                if(!stableOnly)emit(next,end);
            }
        }
    }
    ~ArtCommands(){for(auto& s:saved){s.list->CmdBuffer.clear();for(auto& c:s.commands)s.list->CmdBuffer.push_back(c);}}
};
bool Capture(ImDrawData* data,Surface& target,ImDrawList* cursor,unsigned first,const std::vector<ArtRange>* stable=nullptr){
    ID3D11ShaderResourceView* empty[2]{};context->PSSetShaderResources(0,2,empty);
    auto* rt=target.target.Get();context->OMSetRenderTargets(1,&rt,nullptr);
    const float clear[4]{};context->ClearRenderTargetView(rt,clear);
    if(!data||!data->Valid||data->TotalVtxCount<=0)return false;
    CursorCommands withoutPointer(cursor,first,false);
    ArtCommands withoutStable(data,stable,false);
    bool content=false;
    for(auto* list:data->CmdLists)for(const auto& cmd:list->CmdBuffer)if(cmd.ElemCount>0)content=true;
    if(!content)return false; // native Map/Skills may have only the stable tab overlay
    ImGui_ImplDX11_RenderDrawData(data);
    return true;
}
OuroborosFogMorphMath::Phase Phase(){
    const float age=static_cast<float>(ImGui::GetTime()-started);
    if(closing){const float t=duration>0?(std::clamp)(age/duration,0.f,1.f):1.f;
        const float phase=OuroborosFogMorphMath::Smooth(0,1,t);
        return {age>=0 && t<1,phase,1,phase,1};}
    return OuroborosFogMorphMath::At(age,duration,opening);
}
bool Composite(OuroborosFogMorphMath::Phase phase,Surface* oldSurface=&outgoing,Surface* newSurface=&incoming){
    struct Parameters{float phases[4],display[4];JournalRegions oldBoxes,newBoxes;};
    Parameters p{{phase.outgoing,phase.incoming,phase.travel,phase.incomingCoverage},{float(width),float(height),darkFog?1.f:0.f,comparePixels&&oldSurface==&outgoing&&newSurface==&incoming?1.f:0.f},oldRegions,liveRegions};
    D3D11_MAPPED_SUBRESOURCE mapped{};
    if(FAILED(context->Map(constants.Get(),0,D3D11_MAP_WRITE_DISCARD,0,&mapped)))return false;
    std::memcpy(mapped.pData,&p,sizeof(p));context->Unmap(constants.Get(),0);
    D3D11_VIEWPORT vp{0,0,float(width),float(height),0,1};context->RSSetViewports(1,&vp);context->RSSetState(rasterizer.Get());
    const float factor[4]{};context->OMSetBlendState(blend.Get(),factor,0xffffffff);context->OMSetDepthStencilState(depth.Get(),0);
    context->IASetInputLayout(nullptr);context->IASetPrimitiveTopology(D3D11_PRIMITIVE_TOPOLOGY_TRIANGLELIST);
    context->VSSetShader(vertexShader.Get(),nullptr,0);context->PSSetShader(pixelShader.Get(),nullptr,0);
    context->GSSetShader(nullptr,nullptr,0);context->HSSetShader(nullptr,nullptr,0);context->DSSetShader(nullptr,nullptr,0);
    auto* buffer=constants.Get();auto* sample=sampler.Get();context->PSSetConstantBuffers(0,1,&buffer);context->PSSetSamplers(0,1,&sample);
    ID3D11ShaderResourceView* views[]={oldSurface?oldSurface->resource.Get():nullptr,newSurface?newSurface->resource.Get():nullptr};context->PSSetShaderResources(0,2,views);
    context->Draw(3,0);
    ID3D11ShaderResourceView* empty[2]{};context->PSSetShaderResources(0,2,empty);return true;
}
void Pointer(ImDrawData* source,ImDrawList* cursor,unsigned first){
    if(!cursor||first>=static_cast<unsigned>(cursor->IdxBuffer.Size))return;
    CursorCommands onlyPointer(cursor,first,true);
    ImDrawData data;data.Valid=true;data.DisplayPos=source->DisplayPos;data.DisplaySize=source->DisplaySize;
    data.FramebufferScale=source->FramebufferScale;data.OwnerViewport=source->OwnerViewport;data.Textures=source->Textures;
    data.CmdLists.push_back(cursor);data.CmdListsCount=1;data.TotalVtxCount=cursor->VtxBuffer.Size;data.TotalIdxCount=cursor->IdxBuffer.Size;
    ImGui_ImplDX11_RenderDrawData(&data);
}
void StableArt(ImDrawData* data,ImDrawList* cursor,unsigned first,bool outer) {
    if(!data||!data->Valid||categoryArt.empty())return;
    std::vector<ArtRange> layer;
    for(const auto& range:categoryArt)
        if(range.sharedPages==outer && (outer || range.underlay || (categoryOnly&&categoryFramesStable)))layer.push_back(range);
    if(layer.empty())return;
    CursorCommands withoutNavigation(cursor,first,false);
    ArtCommands onlyStable(data,&layer,true);
    ImGui_ImplDX11_RenderDrawData(data);
}

}
void Initialize(ID3D11Device* d,ID3D11DeviceContext* c){
    if(!OuroborosLayout::kInteriorMotion)return;
    device=d;context=c;if(ready||!d||!c)return;
    ComPtr<ID3DBlob> vs,ps,errors;
    if(FAILED(D3DCompile(ShaderSource,sizeof(ShaderSource)-1,nullptr,nullptr,nullptr,"VSMain","vs_4_0",0,0,vs.GetAddressOf(),errors.GetAddressOf())))return;
    errors.Reset();
    if(FAILED(D3DCompile(ShaderSource,sizeof(ShaderSource)-1,nullptr,nullptr,nullptr,"PSMain","ps_4_0",0,0,ps.GetAddressOf(),errors.GetAddressOf())))return;
    if(FAILED(d->CreateVertexShader(vs->GetBufferPointer(),vs->GetBufferSize(),nullptr,vertexShader.ReleaseAndGetAddressOf()))||
       FAILED(d->CreatePixelShader(ps->GetBufferPointer(),ps->GetBufferSize(),nullptr,pixelShader.ReleaseAndGetAddressOf())))return;
    D3D11_BUFFER_DESC cb{};cb.ByteWidth=32+2*sizeof(JournalRegions);cb.Usage=D3D11_USAGE_DYNAMIC;cb.BindFlags=D3D11_BIND_CONSTANT_BUFFER;cb.CPUAccessFlags=D3D11_CPU_ACCESS_WRITE;
    if(FAILED(d->CreateBuffer(&cb,nullptr,constants.ReleaseAndGetAddressOf())))return;
    D3D11_SAMPLER_DESC sd{};sd.Filter=D3D11_FILTER_MIN_MAG_MIP_LINEAR;sd.AddressU=sd.AddressV=sd.AddressW=D3D11_TEXTURE_ADDRESS_BORDER;
    sd.ComparisonFunc=D3D11_COMPARISON_ALWAYS;sd.MaxLOD=D3D11_FLOAT32_MAX;
    if(FAILED(d->CreateSamplerState(&sd,sampler.ReleaseAndGetAddressOf())))return;
    D3D11_BLEND_DESC bd{};auto& b=bd.RenderTarget[0];b.BlendEnable=TRUE;b.SrcBlend=b.SrcBlendAlpha=D3D11_BLEND_ONE;
    b.DestBlend=b.DestBlendAlpha=D3D11_BLEND_INV_SRC_ALPHA;b.BlendOp=b.BlendOpAlpha=D3D11_BLEND_OP_ADD;b.RenderTargetWriteMask=D3D11_COLOR_WRITE_ENABLE_ALL;
    if(FAILED(d->CreateBlendState(&bd,blend.ReleaseAndGetAddressOf())))return;
    D3D11_DEPTH_STENCIL_DESC dd{};dd.DepthFunc=D3D11_COMPARISON_ALWAYS;
    if(FAILED(d->CreateDepthStencilState(&dd,depth.ReleaseAndGetAddressOf())))return;
    D3D11_RASTERIZER_DESC rd{};rd.FillMode=D3D11_FILL_SOLID;rd.CullMode=D3D11_CULL_NONE;rd.DepthClipEnable=TRUE;
    if(FAILED(d->CreateRasterizerState(&rd,rasterizer.ReleaseAndGetAddressOf())))return;
    ready=true;
}
void InvalidatePrevious(){pairPending=false;comparePixels=false;previousValid=false;previousCursor=nullptr;navigationList=nullptr;categoryNavigationList=nullptr;active=false;firstFrame=false;closing=false;contentOnly=false;categoryOnly=false;categoryArt.clear();previousCategoryArt.clear();backdropPrevious.reset();backdropOld.reset();}
bool Available(){return ready;}
bool Closing(){return closing&&active;}
bool Active(){return active;}
bool RetainsCategoryFrames(){return categoryOnly&&categoryFramesStable;}
void BeforeFrame(int request,float seconds,bool enabled,bool fog,bool sameCategoryFrames){
    (void)fog;darkFog=false; // R77: saved preferences cannot restore vapor.
    backdropPhaseReady=false;
    navigationList=nullptr;
    categoryNavigationList=nullptr;categoryArt.clear();
    if(!enabled||!ready){InvalidatePrevious();return;}
    const auto& io=ImGui::GetIO();
    // A long frame does not invalidate the still-live ImGui draw data. Dropping
    // it after a hitch left a transparent outgoing surface during tab changes.
    if(active&&(width!=static_cast<int>(std::ceil(io.DisplaySize.x*io.DisplayFramebufferScale.x))||
                height!=static_cast<int>(std::ceil(io.DisplaySize.y*io.DisplayFramebufferScale.y))))InvalidatePrevious();
    if(active&&!firstFrame&&!Phase().active)active=false;
    if(!request)return; // no allocations, state backup, captures or shader passes while settled
    const bool capturePair=request==8||request==9;
    if(request!=10&&request!=11)oldRegions=lastRegions;
    const bool enterPair=request==10||request==11;
    if(capturePair)request=request==9?6:4;
    if(enterPair)request=request==11?7:5;
    const bool formerCategoryScope=categoryOnly;
    const bool formerlyStable=categoryOnly&&categoryFramesStable;
    contentOnly=request>=4&&request<=7;
    categoryOnly=request==6||request==7;
    categoryFramesStable=sameCategoryFrames;
    const bool exit=request==3||request==4||request==6;
    const bool entry=request==1||request==5||request==7;
    auto* previous=ImGui::GetDrawData();
    const bool canCapture=(request==2||exit)&&previousValid&&previous&&previous->Valid&&previous->TotalVtxCount>0&&
        previous->DisplaySize.x==io.DisplaySize.x&&previous->DisplaySize.y==io.DisplaySize.y&&
        previous->FramebufferScale.x==io.DisplayFramebufferScale.x&&previous->FramebufferScale.y==io.DisplayFramebufferScale.y;
    if(seconds<=0||!std::isfinite(seconds)||!FitSurfaces()){
        pairPending=false;comparePixels=false;active=false;firstFrame=false;closing=exit;opening=entry;return;
    }
    
    if(enterPair && pairPending){
        pairPending=false;comparePixels=true;opening=false;closing=false;
        duration=seconds;firstFrame=true;active=true;backdropOld.reset();
        return;
    }
    pairPending=false;
    backdropOld.reset(!entry && backdropPrevious?backdropPrevious->CloneOutput():nullptr);
    State restore(context);
    bool captured=false;
    if((request==2||(exit&&contentOnly))&&active&&!firstFrame&&MakeSurface(retarget)){
        auto* target=retarget.target.Get();context->OMSetRenderTargets(1,&target,nullptr);
        const float clear[4]{};context->ClearRenderTargetView(target,clear);
        if(Composite(Phase())){
            // A rapid retarget from Spells to Effects changes the housing too.
            // Include the formerly stationary frame in the outgoing snapshot.
            if(formerlyStable&&(!categoryOnly||!categoryFramesStable)&&canCapture){
                CursorCommands withoutNavigation(previousCursor,previousCategoryIndex,false);
                auto formerlyChanging=previousCategoryArt;std::erase_if(formerlyChanging,[](const auto& range){return range.sharedPages || range.underlay;});
                ArtCommands formerFrames(previous,&formerlyChanging,true,true);
                ImGui_ImplDX11_RenderDrawData(previous);
            }
            if(formerCategoryScope&&!categoryOnly&&canCapture&&previousCursor){
                const std::vector<ArtRange> formerCategoryNavigation{{previousCursor,previousCategoryIndex,previousCursorIndex}};
                ArtCommands categoryControls(previous,&formerCategoryNavigation,true,true);
                ImGui_ImplDX11_RenderDrawData(previous);
            }
            std::swap(outgoing,retarget);captured=true;
        }
        else captured=Capture(canCapture?previous:nullptr,outgoing,previousCursor,previousCursorIndex,&previousCategoryArt);
    }else captured=Capture(canCapture?previous:nullptr,outgoing,previousCursor,
        !contentOnly?previousPointerIndex:categoryOnly?previousCategoryIndex:previousCursorIndex,
        &previousCategoryArt);
    // Capture before NewFrame destroys the previous commands. Start the clock
    // in Render, exactly when the first composite is presented, not by guessing
    // the next backend delta. A missing source uses visible opening mist.
    comparePixels=false;
    if(capturePair){
        // Hold the source intact until the new page has been submitted. Its
        // geometry is then compared with the live destination in the shader.
        pairPending=captured;closing=false;opening=false;active=false;firstFrame=false;
        return;
    }
    opening=entry||!captured;closing=exit;duration=seconds;firstFrame=true;active=captured||!closing;
}
void RenderBackdrop(ImDrawData* data){
    if(!OuroborosLayout::kInteriorMotion){if(data)ImGui_ImplDX11_RenderDrawData(data);return;}
    // Only the authored UI paper enters this target. The world and native
    // model are never captured. Keep the pass before the model so forming
    // paper cannot cover the character after it has rendered.
    ImDrawData old;
    ImDrawData* source=data;
    if(!source&&closing&&backdropOld){
        old.Valid=true;old.DisplaySize=backdropSize;old.FramebufferScale=backdropScale;
        old.CmdLists.push_back(backdropOld.get());old.CmdListsCount=1;
        old.TotalVtxCount=backdropOld->VtxBuffer.Size;old.TotalIdxCount=backdropOld->IdxBuffer.Size;
        source=&old;
    }
    if(source){
        const auto phase=firstFrame?(closing?OuroborosFogMorphMath::Phase{true,0,1,0,1}:
            OuroborosFogMorphMath::At(0,duration,opening)):Phase();
        const bool changing=!comparePixels && (!categoryOnly||!categoryFramesStable);
        if(ready&&active&&phase.active&&changing){
            State restore(context);
            if(MakeSurface(backdropSurface)&&Capture(source,backdropSurface,nullptr,0)){
                restore.RestoreTargets();
                if(Composite(phase,closing?&backdropSurface:nullptr,closing?nullptr:&backdropSurface)){
                    // ImGui advances its clock between the prepass and normal
                    // Render. Both layers must use the same presented phase.
                    backdropPhase=phase;backdropPhaseReady=true;
                }else {active=false;closing=false;ImGui_ImplDX11_RenderDrawData(source);}
            }else {restore.RestoreTargets();active=false;closing=false;ImGui_ImplDX11_RenderDrawData(source);}
        }else if(!closing||!changing)ImGui_ImplDX11_RenderDrawData(source);
    }
    // Only authored panel geometry is retained, never the native 3D model.
    if(darkFog&&data&&data->CmdListsCount==1){
        backdropPrevious.reset(data->CmdLists[0]->CloneOutput());
        backdropSize=data->DisplaySize;backdropScale=data->FramebufferScale;
    }else backdropPrevious.reset();
}
void KeepNavigation(ImDrawList* list){
    if(list&&!navigationList){navigationList=list;navigationFirst=static_cast<unsigned>(list->IdxBuffer.Size);}
}
void KeepCategoryNavigation(ImDrawList* list){
    if(list&&!categoryNavigationList){categoryNavigationList=list;categoryNavigationFirst=static_cast<unsigned>(list->IdxBuffer.Size);}
}
void KeepCategoryArt(ImDrawList* list,unsigned first){KeepArtwork(list,first);}
void KeepSharedArtwork(ImDrawList* list,unsigned first){
    if(list&&static_cast<unsigned>(list->IdxBuffer.Size)>first)categoryArt.push_back({list,first,static_cast<unsigned>(list->IdxBuffer.Size),true});
}
void SetJournalRegions(const JournalRegions& regions){liveRegions=regions;}
void KeepUnderlay(ImDrawList* list,unsigned first){
    if(list&&static_cast<unsigned>(list->IdxBuffer.Size)>first)
        categoryArt.push_back({list,first,static_cast<unsigned>(list->IdxBuffer.Size),false,true});
}
void KeepArtwork(ImDrawList* list,unsigned first){
    if(list&&static_cast<unsigned>(list->IdxBuffer.Size)>first)
        categoryArt.push_back({list,first,static_cast<unsigned>(list->IdxBuffer.Size)});
}
void Render(ImDrawData* data,ImDrawList* cursor,unsigned first){
    if(!OuroborosLayout::kInteriorMotion){if(data)ImGui_ImplDX11_RenderDrawData(data);return;}
    const unsigned originalPointerIndex=first;
    // Whole navigation stays only during content swaps. On menu entry/exit
    // its plate, label, icon and focus all join the same fog composite.
    if(contentOnly&&navigationList&&(!cursor||cursor==navigationList)){
        first=cursor?(std::min)(first,navigationFirst):navigationFirst;cursor=navigationList;
    }
    const unsigned ordinaryNavigationIndex=navigationList==cursor?(std::min)(originalPointerIndex,navigationFirst):originalPointerIndex;
    if(categoryOnly&&categoryNavigationList&&(!cursor||cursor==categoryNavigationList)){
        first=cursor?(std::min)(first,categoryNavigationFirst):categoryNavigationFirst;cursor=categoryNavigationList;
    }
    if(active&&firstFrame){started=ImGui::GetTime();firstFrame=false;}
    const auto phase=backdropPhaseReady?backdropPhase:Phase();
    if((active&&phase.active)||closing)StableArt(data,cursor,first,false);
    if(!ready||!active||!phase.active){
        active=false;
        if(closing)StableArt(data,cursor,first,true);
        else ImGui_ImplDX11_RenderDrawData(data);
    }
    else {
        State restore(context);
        if(closing){const float clear[4]{};context->ClearRenderTargetView(incoming.target.Get(),clear);}
        else Capture(data,incoming,cursor,first,&categoryArt);
        restore.RestoreTargets();
        if(!Composite(phase)){
            active=false;closing=false;contentOnly=false;categoryOnly=false;
            ImGui_ImplDX11_RenderDrawData(data);
        }
        else {
            // Draw excluded pixels after the plume, so it cannot paint over the outer frame.
            StableArt(data,cursor,first,true);
            if(!closing||contentOnly)Pointer(data,cursor,first);
        }
    }
    // The fully dissolved content frame may wait for the UI task to commit.
    // Keep the live navigation/mist visible during that wait as well.
    if(contentOnly&&closing&&!active)Pointer(data,cursor,first);
    previousValid=data&&data->Valid&&data->TotalVtxCount>0;previousCursor=cursor;
    previousCursorIndex=ordinaryNavigationIndex;previousPointerIndex=originalPointerIndex;
    previousCategoryIndex=categoryNavigationList==cursor?(std::min)(ordinaryNavigationIndex,categoryNavigationFirst):ordinaryNavigationIndex;
    previousCategoryArt=categoryArt;lastRegions=liveRegions;
}
}
