#pragma once
#include "ui/OuroborosLayout.h"
#include "ui/Theme.h"
#include "ui/OuroborosOuterFrame79.h"
#include <algorithm>
#include <cmath>
#include <vector>
namespace FUI::OuroborosMenuFinish80 {
using Rect=OuroborosLayout::Rect;
inline void FadeBottom(ImDrawList*d,int first,Rect r,float fraction=.23f){
 if(!d||r.h<=0)return;const float start=r.Bottom()-r.h*fraction;
 for(int i=first;i<d->VtxBuffer.Size;++i){auto&v=d->VtxBuffer[i];if(v.pos.y<=start)continue;
  const float a=(std::clamp)((r.Bottom()-v.pos.y)/(r.h*fraction),0.f,1.f);
  const unsigned alpha=(v.col>>IM_COL32_A_SHIFT)&255;v.col=(v.col&~IM_COL32_A_MASK)|(unsigned(alpha*a)<<IM_COL32_A_SHIFT);
 }
}
inline void Banner(ImDrawList*d,Rect r,bool=false){OuroborosOriginalAssets81::Paint(d,OuroborosOriginalAssets81::Banner,r);}
inline Rect AnchoredBanner(Rect r,Rect frame={56,70,1560,860},float inset=4.f){
 const auto& a=OuroborosOriginalAssets81::MenuFrame;
 const auto& b=OuroborosOriginalAssets81::Banner;
 const auto f=OuroborosOriginalAssets81::Fit(a,frame),q=OuroborosOriginalAssets81::Fit(b,r);
 const float top=f.y+a.optical.y*f.w/a.width,cap=q.y+b.optical.y*q.w/b.width;
 r.y+=top+inset-cap;return r;
}
inline void FadedOriginal(ImDrawList*d,const OuroborosOriginalAssets81::Asset&a,Rect r,float fraction=.23f){
 if(!d||r.h<=0)return;ImTextureID t{};int w=0,h=0;if(!Theme::RasterAssetInfo(a.path,t,w,h))return;
 const auto f=OuroborosOriginalAssets81::Fit(a,r);
 const float cut=(std::clamp)((r.Bottom()-r.h*fraction-f.y)/f.h,0.f,1.f);
 // Cover UV 0..1 exactly once. Subdivision localizes alpha to the bottom;
 // it does not crop or distort the complete source image.
 d->AddImage(t,{f.x,f.y},{f.Right(),f.y+f.h*cut},{0,0},{1,cut});
 for(int row=0;row<16;++row){const float v0=cut+(1-cut)*row/16.f,v1=cut+(1-cut)*(row+1)/16.f;
  const int first=d->VtxBuffer.Size;
  d->AddImage(t,{f.x,f.y+f.h*v0},{f.Right(),f.y+f.h*v1},{0,v0},{1,v1});
  FadeBottom(d,first,r,fraction);
 }
}
inline void InkSlot(ImDrawList*d,Rect r){OuroborosOriginalAssets81::Paint(d,OuroborosOriginalAssets81::EquipmentSlot,r);}

inline void ActorSides(ImDrawList*d,Rect r,float unit){
 if(!d||r.w<=0||r.h<=0)return;
 const float w=(std::min)(32*unit,r.w*.5f),h=(std::min)(32*unit,r.h*.5f);
 d->AddRectFilledMultiColor({r.x,r.y},{r.x+w,r.Bottom()},IM_COL32(8,9,9,245),0,0,IM_COL32(8,9,9,245));
 d->AddRectFilledMultiColor({r.Right()-w,r.y},{r.Right(),r.Bottom()},0,IM_COL32(8,9,9,245),IM_COL32(8,9,9,245),0);
 d->AddRectFilledMultiColor({r.x,r.y},{r.Right(),r.y+h},IM_COL32(8,9,9,245),IM_COL32(8,9,9,245),0,0);
 d->AddRectFilledMultiColor({r.x,r.Bottom()-h},{r.Right(),r.Bottom()},0,0,IM_COL32(8,9,9,245),IM_COL32(8,9,9,245));
}
inline void Rule(ImDrawList*d,Rect r,float unit=1.f,bool knot=false){
 if(!d||r.w<=0)return;
 if(!knot){d->AddLine({r.x,r.y},{r.Right(),r.y},IM_COL32(115,117,108,180),unit);return;}
 OuroborosOriginalAssets81::Paint(d,OuroborosOriginalAssets81::NordicDivider,{r.x,r.y-5*unit,r.w,14*unit});
}

}
