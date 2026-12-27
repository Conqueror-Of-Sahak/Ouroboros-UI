#pragma once
#include <algorithm>
#include <cmath>
namespace FUI::OuroborosControlFrameR27 {
inline constexpr const char* Ends="ouroboros_control_ends_r27.png";
inline constexpr const char* Rails="ouroboros_hooked_frame_r25.png";
template<class Emit> bool Frame(float x,float y,float w,float h,Emit emit){
 if(!(w>0&&h>0&&std::isfinite(w)&&std::isfinite(h)))return false;
 const float width=(std::min)(w,h*3.6f),left=x+(w-width)*.5f,s=h/520.f;
 emit(Ends,left,y,192*s,h,48.f,80.f,192.f,520.f);
 emit(Ends,left+width-192*s,y,192*s,h,1810.f,80.f,192.f,520.f);
 for(int bottom=0;bottom<2;++bottom)for(float a=left+182*s;a<left+width-182*s-.001f;a+=926*s*1.4f){
  const float n=(std::min)(926*s*1.4f,left+width-182*s-a);
  emit(Rails,a,y+(bottom?h-64*s:16*s),n,56*s,90.f,bottom?1340.f:44.f,n/(s*1.4f),40.f);
 }
 return true;
}
}
