#pragma once
#include <imgui.h>
#include <algorithm>
#include <cmath>
namespace FUI::Theme {bool RasterAssetInfo(const char*,ImTextureID&,int&,int&);}
namespace FUI::OuroborosCrystalBar {
enum class Material { Resource, Experience, ReferenceExperience };
// Use the HUD's actual material images. One continuous, proportion-preserving
// crop spans the COMPLETE cavity; the value clips it, never stretches/tiles it.
inline void Draw(ImDrawList* dl,ImVec2 a,ImVec2 b,float value,ImU32 colour,Material material=Material::Resource) {
    if(!dl||b.x<=a.x||b.y<=a.y)return;
    value=std::isfinite(value)?(std::clamp)(value,0.f,1.f):0.f;
    const float w=b.x-a.x,h=b.y-a.y;
    const auto base=ImGui::ColorConvertU32ToFloat4(colour);
    const bool referenceExperience=material==Material::ReferenceExperience;
    const bool experience=material!=Material::Resource;
    const int channel=experience?3:base.z>base.x && base.z>base.y?1:base.y>base.x?2:0;
    const char* body[]={"hud-liquid-body-health-v042.png","hud-liquid-body-magicka-v042.png","hud-liquid-body-stamina-v042.png","hud-energy-liquid-v20.png"};
    const char* glow[]={nullptr,"hud-liquid-glow-magicka-v042.png","hud-liquid-glow-stamina-v042.png",nullptr};
    const ImU32 empty[]={IM_COL32(12,1,4,255),IM_COL32(2,6,12,255),IM_COL32(2,10,5,255),IM_COL32(5,11,18,255)};
    dl->AddRectFilled(a,b,empty[channel],h*.25f);
    if(value<=0)return;
    dl->PushClipRect(a,{a.x+w*value,b.y},true);
    auto layer=[&](const char* name,ImU32 tint){
        ImTextureID texture{};int iw=0,ih=0;
        if(!name || !Theme::RasterAssetInfo(name,texture,iw,ih) || iw<=0 || ih<=0)return;
        const float scale=(std::max)(w/iw,h/ih);
        const ImVec2 uv0{.5f-w/(2*scale*iw),.5f-h/(2*scale*ih)};
        dl->AddImage(texture,a,b,uv0,{1-uv0.x,1-uv0.y},tint);
    };
    dl->AddRectFilled(a,b,colour);
    layer(body[channel],experience?(referenceExperience?IM_COL32(65,177,249,255):IM_COL32(177,212,234,255)):IM_COL32_WHITE);layer(glow[channel],IM_COL32(255,255,255,112));
    // Curved glass depth matches the HUD's tubeDepth(), with a restrained
    // coloured reflection. No repeated polygons or bright chalk strokes.
    if(experience){
        const float y[]={0,.12f,.22f,.35f,.72f,1};
        const ImU32 c[]={IM_COL32(4,13,24,190),IM_COL32(225,244,255,110),IM_COL32(245,251,255,145),0,0,IM_COL32(2,7,16,170)};
        for(int i=0;i<5;++i)dl->AddRectFilledMultiColor({a.x,a.y+h*y[i]},{b.x,a.y+h*y[i+1]},c[i],c[i],c[i+1],c[i+1]);
        dl->PopClipRect();return;
    }
    const ImU32 reflection[]={IM_COL32(228,123,114,41),IM_COL32(170,234,255,36),IM_COL32(184,255,151,36)};
    const float y[]={0,.18f,.35f,.72f,1};
    const ImU32 c[]={IM_COL32(0,4,13,140),reflection[channel],0,0,IM_COL32(0,4,13,148)};
    for(int i=0;i<4;++i)dl->AddRectFilledMultiColor({a.x,a.y+h*y[i]},{b.x,a.y+h*y[i+1]},c[i],c[i],c[i+1],c[i+1]);
    dl->PopClipRect();
}
}
