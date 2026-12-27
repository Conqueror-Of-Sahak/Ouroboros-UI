#pragma once
#include <algorithm>
#include <cmath>

namespace FUI::OuroborosConceptArtR43 {
inline constexpr const char* FrameAsset="ouroboros_frame_master_r43.png";
inline constexpr const char* ArchAsset="ouroboros_arch_master_r43.png";
inline constexpr const char* SelectionAsset="ouroboros_selection_master_r43.png";
// Measured generated-master geometry from authoring/generated/r43/frame_pieces_r43.json.
// Source coordinates are pixels; every emitted rectangle uses one uniform scale.
// Only straight rails/posts repeat. Their final fragment is source-cropped.
template<class Emit> bool Frame(float x,float y,float w,float h,float weight,
                                float iw,float ih,Emit emit) {
 if(!(w>0&&h>0&&iw>=1230&&ih>=1218&&weight>0))return false;
 constexpr float l=24,t=35,r=1230,b=1218,c=370,edge=100;
 const float s=(std::min)({weight/22.f,w/(2*c),h/(2*c)}),d=c*s;
 auto part=[&](float sx,float sy,float sw,float sh,float dx,float dy){if(sw>0&&sh>0)emit(sx,sy,sw,sh,dx,dy,sw*s,sh*s);};
 for(int bottom=0;bottom<2;++bottom){
  const float sy=bottom?b-edge:t,dy=bottom?y+h-edge*s:y;
  for(float at=d;at<w-d-.001f;){const float n=(std::min)((r-l-2*c)*s,w-d-at);if(n<=0)break;part(l+c,sy,n/s,edge,x+at,dy);at+=n;}
 }
 for(int right=0;right<2;++right){
  const float sx=right?r-edge:l,dx=right?x+w-edge*s:x;
  for(float at=d;at<h-d-.001f;){const float n=(std::min)(50*s,h-d-at);if(n<=0)break;part(sx,400,edge,n/s,dx,y+at);at+=n;}
 }
 for(int right=0;right<2;++right)for(int bottom=0;bottom<2;++bottom)
  part(right?r-c:l,bottom?b-c:t,c,c,x+(right?w-d:0),y+(bottom?h-d:0));
 return true;
}
template<class Emit> bool Control(float x,float y,float w,float h,float weight,
                                  float iw,float ih,Emit emit) {
 if(!(w>0&&h>0&&iw>=2144&&ih>=564&&weight>0))return false;
 constexpr float l=28,t=180,r=2144,b=564,cx=224,cy=160,edge=120;
 const float s=(std::min)({weight/20.f,w/(2*cx),h/(2*cy)}),cw=cx*s,ch=cy*s;
 auto part=[&](float sx,float sy,float sw,float sh,float dx,float dy){if(sw>0&&sh>0)emit(sx,sy,sw,sh,dx,dy,sw*s,sh*s);};
 for(int bottom=0;bottom<2;++bottom){
  const float sy=bottom?b-edge:t,dy=bottom?y+h-edge*s:y;
  for(float at=cw;at<w-cw-.001f;){const float n=(std::min)((r-l-2*cx)*s,w-cw-at);if(n<=0)break;part(l+cx,sy,n/s,edge,x+at,dy);at+=n;}
 }
 for(int right=0;right<2;++right){
  const float sx=right?r-edge:l,dx=right?x+w-edge*s:x;
  for(float at=ch;at<h-ch-.001f;){const float n=(std::min)(12*s,h-ch-at);if(n<=0)break;part(sx,398,edge,n/s,dx,y+at);at+=n;}
 }
 for(int right=0;right<2;++right)for(int bottom=0;bottom<2;++bottom)
  part(right?r-cx:l,bottom?b-cy:t,cx,cy,x+(right?w-cw:0),y+(bottom?h-ch:0));
 return true;
}
template<class Emit> bool Arch(float x,float y,float w,float h,Emit emit) {
 if(!(w>0&&h>0))return false;
 const float s=w/1254.f,cap=760*s,foot=224*s;
 if(h+0.0001f<cap+foot)return false;
 auto part=[&](float sx,float sy,float sw,float sh,float dx,float dy){if(sw>0&&sh>0)emit(sx,sy,sw,sh,dx,dy,sw*s,sh*s);};
 part(0,0,1254,760,x,y);part(0,1030,1254,224,x,y+h-foot);
 for(int right=0;right<2;++right)for(float at=cap;at<h-foot-.001f;){
  const float n=(std::min)(230*s,h-foot-at);if(n<=0)break;
  part(right?1144.f:0.f,800,110,n/s,x+(right?w-110*s:0),y+at);at+=n;
 }
 return true;
}
}
