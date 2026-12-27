#pragma once
#include <algorithm>
#include <cmath>
#include <array>
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosOuterFrame79.h"
#include <imgui.h>
namespace FUI::Theme { bool RasterAssetInfo(const char*,ImTextureID&,int&,int&); }
namespace FUI::OuroborosNordicFrame71 {
using Rect=OuroborosLayout::Rect;
inline constexpr const char* Asset="r77/frame-inner.png";
// Source coordinates describe the approved bitmap, independently of the
// uploaded resolution. A resized GPU texture retains the same normalized UVs.
inline constexpr int AtlasWidth=3840,AtlasHeight=2160;
inline void Sprite(ImDrawList*d,const char*asset,Rect src,Rect dst,float sourceWidth=3840.f,float sourceHeight=2160.f){
 ImTextureID tex{};int w=0,h=0;if(!d||dst.w<=0||dst.h<=0||!Theme::RasterAssetInfo(asset,tex,w,h)||w<=0||h<=0)return;
 d->AddImage(tex,{dst.x,dst.y},{dst.Right(),dst.Bottom()},{src.x/sourceWidth,src.y/sourceHeight},{src.Right()/sourceWidth,src.Bottom()/sourceHeight});
}
inline void Paint(ImDrawList*d,Rect r,float corner=13.f,float unit=1.f,bool outer=false,bool message=false){
 if(!d||r.w<=0||r.h<=0||unit<=0||corner<=0||!std::isfinite(r.x+r.y+r.w+r.h+unit+corner))return;
 if(outer&&!message){OuroborosOuterFrame79::Paint(d,r,unit);return;}
 const float c=(std::min)({message?35.f*unit:outer?32.f*unit:(std::min)(corner,8.f*unit),r.w*.2f,r.h*.45f});
 const std::array<Rect,8> plain{{{360,154,3120,300},{360,1699,3120,300},{60,454,300,1245},{3480,454,300,1245},{60,154,300,300},{3480,154,300,300},{60,1699,300,300},{3480,1699,300,300}}};
 const std::array<Rect,8> ornate{{{213,9,1245,200},{213,731,1245,200},{13,209,200,522},{1458,209,200,522},{13,9,200,200},{1458,9,200,200},{13,731,200,200},{1458,731,200,200}}};
 const std::array<Rect,8> dst{{{r.x+c,r.y,r.w-2*c,c},{r.x+c,r.Bottom()-c,r.w-2*c,c},{r.x,r.y+c,c,r.h-2*c},{r.Right()-c,r.y+c,c,r.h-2*c},{r.x,r.y,c,c},{r.Right()-c,r.y,c,c},{r.x,r.Bottom()-c,c,c},{r.Right()-c,r.Bottom()-c,c,c}}};
 ImTextureID tex{};int w=0,h=0;const char* asset=message?"r77/frame-message.png":Asset;
 if(!Theme::RasterAssetInfo(asset,tex,w,h)||w<=0||h<=0){
  const float edge=(std::min)({unit,r.w*.1f,r.h*.1f}),inset=edge*.5f;
  const ImVec2 a{r.x+inset,r.y+inset},b{r.Right()-inset,r.y+inset},c{r.Right()-inset,r.Bottom()-inset},e{r.x+inset,r.Bottom()-inset};
  d->AddLine(a,b,IM_COL32(180,184,188,255),edge);d->AddLine(b,c,IM_COL32(180,184,188,255),edge);d->AddLine(c,e,IM_COL32(180,184,188,255),edge);d->AddLine(e,a,IM_COL32(180,184,188,255),edge);return;
 }
 const auto& source=message?ornate:plain;
 const float sw=message?1671.f:3840.f,sh=message?941.f:2160.f;
 for(std::size_t i=0;i<dst.size();++i){const auto a=source[i],b=dst[i];d->AddImage(tex,{b.x,b.y},{b.Right(),b.Bottom()},{a.x/sw,a.y/sh},{a.Right()/sw,a.Bottom()/sh});}
}
inline void Divider(ImDrawList*d,Rect r){if(r.w>=r.h)Sprite(d,"r77/frame-inner.png",{400,154,3040,154},{r.x,r.y,r.w,(std::min)(3.5f,r.h)});else Sprite(d,"r77/frame-inner.png",{59,500,90,1100},{r.x,r.y,(std::min)(3.5f,r.w),r.h});}
}
