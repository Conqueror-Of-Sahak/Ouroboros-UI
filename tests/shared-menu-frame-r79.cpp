#include "ui/OuroborosNordicFrame71.h"
#include <cassert>
#include <string>
#include <limits>
namespace {int plainToken,messageToken,outerToken;bool missing=false;}
namespace FUI::Theme {
bool RasterAssetInfo(const char* name,ImTextureID& texture,int& w,int& h){
 if(missing)return false;
 const std::string asset(name);
 if(asset=="r77/frame-inner.png"){texture=&plainToken;w=2560;h=1440;return true;}
 if(asset=="r77/frame-message.png"){texture=&messageToken;w=1671;h=941;return true;}
 if(asset=="r79/approved-outer-frame.png"){texture=&outerToken;w=2048;h=1152;return true;}
 assert(false && "retired pointed menu frame requested");return false;
}}
int main(){
 using namespace FUI::OuroborosNordicFrame71;
 for(auto r:{Rect{0,0,1391,788},Rect{15,20,400,200},Rect{0,0,20,10}})for(float unit:{.5f,1.f,2.f})for(bool outer:{false,true}){
  ImDrawList d;Paint(&d,r,13*unit,unit,outer);assert(outer?(d.images.size()>=8&&d.images.size()<=256):d.images.size()==8);
  for(const auto&i:d.images){assert(i.texture==(outer?&outerToken:&plainToken));assert(i.lo.x>=r.x&&i.lo.y>=r.y);assert(i.hi.x<=r.Right()+.001f&&i.hi.y<=r.Bottom()+.001f);assert(i.uv0.x>=0&&i.uv0.y>=0&&i.uv1.x<=1&&i.uv1.y<=1);}
  const auto&corner=d.images[outer?d.images.size()-4:4];assert(std::abs(corner.uv0.x-(outer?30.f/2048.f:60.f/3840.f))<1e-5f);
  if(outer)assert(std::abs((corner.hi.x-corner.lo.x)/(corner.hi.y-corner.lo.y)-162.f/163.f)<1e-4f);
 }
 ImDrawList m;Paint(&m,{0,0,691,278},44,1,true,true);assert(m.images.size()==8);for(const auto&i:m.images)assert(i.texture==&messageToken);assert(m.images[4].hi.x==35);
 ImDrawList bad;Paint(&bad,{0,0,-1,2});assert(bad.images.empty());Paint(&bad,{0,0,std::numeric_limits<float>::quiet_NaN(),2});assert(bad.images.empty());
 missing=true;ImDrawList unavailable;Paint(&unavailable,{0,0,400,200},13,1,true);assert(unavailable.images.empty()&&unavailable.strokes==0);
 ImDrawList fallback;Paint(&fallback,{0,0,400,200},13,1,false);assert(fallback.images.empty()&&fallback.strokes==4);
}
