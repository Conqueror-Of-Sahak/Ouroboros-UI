#include "ui/OuroborosConstellationArt.h"
#include "ui/OuroborosStars.h"
#include <RE/B/BSModelDB.h>
#include <RE/N/NiSourceTexture.h>
#include <array>
#include <cctype>
#include <string>
#include <unordered_set>
#include <d3d11.h>

namespace FUI::OuroborosConstellationArt {
namespace {
struct Symbol { RE::NiPointer<RE::NiSourceTexture> texture; };
std::array<Symbol,18> symbols;
bool attempted{};
ID3D11BlendState* additive{},*previous{};
ID3D11DeviceContext* context{};
float blendFactor[4]{};UINT blendMask{};
void BeginGlow(const ImDrawList*,const ImDrawCmd* command) {
    auto* view=static_cast<ID3D11ShaderResourceView*>(command->UserCallbackData);
    ID3D11Device* device{};view->GetDevice(&device);if(!device)return;
    device->GetImmediateContext(&context);
    if(!additive){
        D3D11_BLEND_DESC desc{};auto& target=desc.RenderTarget[0];target.BlendEnable=TRUE;
        target.SrcBlend=D3D11_BLEND_SRC_ALPHA;target.DestBlend=D3D11_BLEND_ONE;target.BlendOp=D3D11_BLEND_OP_ADD;
        target.SrcBlendAlpha=D3D11_BLEND_ZERO;target.DestBlendAlpha=D3D11_BLEND_ONE;target.BlendOpAlpha=D3D11_BLEND_OP_ADD;
        target.RenderTargetWriteMask=D3D11_COLOR_WRITE_ENABLE_ALL;device->CreateBlendState(&desc,&additive);
    }
    device->Release();
    if(context){context->OMGetBlendState(&previous,blendFactor,&blendMask);if(additive)context->OMSetBlendState(additive,nullptr,0xffffffff);}
}
void EndGlow(const ImDrawList*,const ImDrawCmd*) {
    if(context){context->OMSetBlendState(previous,blendFactor,blendMask);context->Release();context=nullptr;}
    if(previous){previous->Release();previous=nullptr;}
}
// The texture's own filename identifies the skill, rather than assuming that
// cImage00 means a particular AV: replacement skydomes may reorder the meshes.
int SkillIndex(std::string text) {
    std::erase_if(text,[](unsigned char c){return !std::isalnum(c);});
    for(auto& c:text)c=static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
    constexpr const char* names[]={"onehand","twohand","marksman","block","smith","heavyarmor",
        "lightarmor","pickpocket","lockpick","sneak","alchemy","speech","alteration","conjuration",
        "destruction","illusion","restoration","enchant"};
    for(int i=0;i<18;++i)if(text.find(names[i])!=std::string::npos)return i;
    if(text.find("archery")!=std::string::npos)return 2;
    return -1;
}
void Load() {
    if(attempted)return;
    attempted=true;
    RE::NiPointer<RE::NiNode> dome;
    RE::BSModelDB::DBTraits::ArgsType args;
    RE::BSModelDB::Demand("Interface\\INTPerkSkydome.nif",dome,args);
    if(!dome){SKSE::log::warn("[Ouroboros perks] installed constellation skydome unavailable");return;}
    std::vector<RE::NiAVObject*> work{dome.get()};
    std::unordered_set<RE::NiAVObject*> visited;
    unsigned found{};
    while(!work.empty()&&visited.size()<4096) {
        auto* object=work.back();work.pop_back();
        if(!object||!visited.insert(object).second)continue;
        if(auto* node=object->AsNode())for(const auto& child:node->GetChildren())if(child)work.push_back(child.get());
        auto* geometry=object->AsGeometry();if(!geometry)continue;
        const auto& property=geometry->GetGeometryRuntimeData().shaderProperty;
        auto* texture=property?property->GetBaseTexture():nullptr;
        if(!texture)continue;
        const int index=SkillIndex(texture->name.c_str()?texture->name.c_str():"");
        if(index<0)continue;
        if(!symbols[index].texture)++found;
        symbols[index].texture.reset(texture);
        SKSE::log::info("[Ouroboros perks] skill={} constellation={}",index+6,texture->name.c_str());
    }
    SKSE::log::info("[Ouroboros perks] {} / 18 installed constellation textures resolved",found);
}
// Native vector fallback for Destruction, traced to the user's flaming-hand
// reference. It is decoration behind the real AVIF graph, never invented perks.
void Hand(ImDrawList* dl,OuroborosLayout::Rect r,float alpha) {
    const float side=(std::min)(r.w,r.h),s=side/300;
    const ImVec2 origin(r.x+(r.w-side)*.5f,r.y+(r.h-side)*.5f);
    auto p=[&](float x,float y){return ImVec2(origin.x+x*s,origin.y+y*s);};
    const ImVec2 outline[]={p(127,251),p(110,241),p(104,223),p(104,139),p(101,122),p(93,109),p(92,98),p(99,86),p(101,105),p(113,119),p(118,185),p(126,182),p(122,116),p(114,105),p(113,91),p(122,79),p(126,68),p(133,82),p(131,98),p(140,108),p(142,179),p(151,179),p(149,103),p(141,94),p(143,78),p(149,67),p(146,56),p(158,60),p(161,75),p(170,81),p(169,93),p(161,105),p(163,182),p(173,187),p(171,116),p(179,98),p(183,83),p(178,70),p(191,84),p(192,102),p(184,123),p(184,149),p(194,147),p(201,135),p(203,147),p(200,160),p(186,171),p(182,197),p(192,190),p(202,171),p(216,160),p(210,178),p(201,190),p(196,214),p(185,238),p(170,250),p(148,256),p(127,251)};
    for(int layer=3;layer>=0;--layer)dl->AddPolyline(outline,static_cast<int>(std::size(outline)),OuroborosStars::Fade(IM_COL32(98,203,251,255),alpha*(layer==0?.7f:.065f)),0,(1.3f+layer*3)*s);
    for(float rad:{24.f,32.f,42.f})dl->AddCircle(p(144,217),rad*s,OuroborosStars::Fade(IM_COL32(113,215,252,255),alpha*.6f),64,1.2f*s);
}
float Noise(float x,float y) {
    return .5f+.22f*std::sin(x*2.2f+std::sin(y*3.1f))+.16f*std::sin(y*5.3f-x*1.7f)+.10f*std::sin(x*9.7f+y*7.1f);
}
}
void Sky(ImDrawList* dl,OuroborosLayout::Rect r,float time) {
    // A low-resolution colour field on the existing draw list: no full-screen
    // blur, generated bitmap, or per-frame texture upload. Silver never tints it.
    constexpr int cols=40,rows=28;
    auto colour=[&](float x,float y){
        const float ribbon=std::exp(-std::pow((y-.76f+x*.54f+.075f*std::sin(x*9+time*.025f))*4.6f,2.f));
        const float n=std::clamp(Noise(x*4+time*.008f,y*3-time*.006f),0.f,1.f);
        const float light=ribbon*(.3f+.7f*n);
        return IM_COL32(static_cast<int>(5+11*light),static_cast<int>(12+71*light),static_cast<int>(27+83*light+13*n),255);
    };
    for(int y=0;y<rows;++y)for(int x=0;x<cols;++x){
        const float u=x/float(cols),v=y/float(rows),u1=(x+1)/float(cols),v1=(y+1)/float(rows);
        dl->AddRectFilledMultiColor({r.x+r.w*u,r.y+r.h*v},{r.x+r.w*u1,r.y+r.h*v1},colour(u,v),colour(u1,v),colour(u1,v1),colour(u,v1));
    }
    for(int i=0;i<150;++i){
        const ImVec2 p(r.x+r.w*((i*137+43)%997)/997.f,r.y+r.h*((i*311+79)%991)/991.f);
        const float energy=.45f+.3f*std::sin(time*.8f+i*1.7f),s=r.h/700;
        const ImU32 c=IM_COL32(181,222,255,static_cast<int>(70+100*energy));
        dl->AddCircleFilled(p,(i%11==0?1.2f:.65f)*s,c,8);
        if(i%17==0)OuroborosStars::Halo(dl,p,5*s,c,energy);
    }
}
bool Draw(ImDrawList* dl,RE::ActorValue av,OuroborosLayout::Rect r,float opacity) {
    Load();
    const int index=static_cast<int>(av)-6;
    if(index<0||index>=18)return false;
    auto* texture=symbols[index].texture.get();
    auto* gpu=texture?texture->rendererTexture:nullptr;
    if(gpu&&gpu->resourceView&&gpu->width&&gpu->height) {
        const float scale=(std::min)(r.w/gpu->width,r.h/gpu->height);
        const float w=gpu->width*scale,h=gpu->height*scale;
        const ImVec2 lo(r.x+(r.w-w)*.5f,r.y+(r.h-h)*.5f),hi(lo.x+w,lo.y+h);
        dl->AddCallback(BeginGlow,gpu->resourceView);
        dl->AddImage(reinterpret_cast<ImTextureID>(gpu->resourceView),lo,hi,{0,0},{1,1},IM_COL32(180,228,255,static_cast<int>(255*opacity)));
        dl->AddCallback(EndGlow,nullptr);
        return true;
    }
    if(av==RE::ActorValue::kDestruction){Hand(dl,r,opacity);return true;}
    return false;
}
}
