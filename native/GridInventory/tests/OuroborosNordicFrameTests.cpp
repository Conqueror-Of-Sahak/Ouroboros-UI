#include <cassert>
#include <cmath>
#include <cstring>
#include <limits>
#include "ui/OuroborosNordicFrame71.h"
namespace { bool available=true;int textureToken,requests=0,textureWidth=3840,textureHeight=2160;const char* requested=nullptr; }
namespace FUI::Theme {bool RasterAssetInfo(const char*name,ImTextureID&tex,int&w,int&h){++requests;requested=name;tex=&textureToken;w=textureWidth;h=textureHeight;return available;}}
int main(){using namespace FUI;
 for(float scale:{.5f,1.f,1.5f})for(bool message:{false,true}){
  textureWidth=message?1671:3840;textureHeight=message?941:2160;
  ImDrawList d;OuroborosLayout::Rect r{14,20,691*scale,278*scale};const int before=requests;
  OuroborosNordicFrame71::Paint(&d,r,35*scale,scale,message,message);
  assert(requests==before+1);assert(d.images.size()==8&&d.strokes.empty());
  assert(std::strcmp(requested,message?"r77/frame-message.png":"r77/frame-inner.png")==0);
  for(const auto&i:d.images){assert(i.texture==&textureToken);assert(i.lo.x>=r.x&&i.lo.y>=r.y);assert(i.hi.x<=r.Right()+.001f&&i.hi.y<=r.Bottom()+.001f);assert(i.uv0.x>=0&&i.uv0.y>=0&&i.uv1.x<=1&&i.uv1.y<=1);assert(i.lo.x<i.hi.x&&i.lo.y<i.hi.y);}
  for(int i=4;i<8;++i){const auto&v=d.images[i];assert(std::abs((v.hi.x-v.lo.x)-(v.hi.y-v.lo.y))<.001f);assert(std::abs((v.hi.x-v.lo.x)-(message?35.f:8.f)*scale)<.001f);}
 }
 // The authored coordinates keep their exact normalized sampling even when
 // the texture loader chooses a lower upload density. All three frame roles
 // share this property; messages retain their four ornate triquetra corners.
 for(bool outer:{false,true})for(bool message:{false,true}){
  textureWidth=(outer||message)?1671:3840;textureHeight=(outer||message)?941:2160;ImDrawList master;
  OuroborosNordicFrame71::Paint(&master,{14,20,691,278},44,1,outer,message);
  textureWidth/=2;textureHeight/=2;ImDrawList reduced;
  OuroborosNordicFrame71::Paint(&reduced,{14,20,691,278},44,1,outer,message);
  const auto expected=outer&&!message?1u:8u;assert(master.images.size()==expected&&reduced.images.size()==expected);
  for(std::size_t i=0;i<expected;++i){
   const auto&a=master.images[i];const auto&b=reduced.images[i];
   assert(a.uv0.x==b.uv0.x&&a.uv0.y==b.uv0.y&&a.uv1.x==b.uv1.x&&a.uv1.y==b.uv1.y);
   assert(a.lo.x==b.lo.x&&a.lo.y==b.lo.y&&a.hi.x==b.hi.x&&a.hi.y==b.hi.y);
  }
 }
 ImDrawList grid,message,outer;
 OuroborosNordicFrame71::Paint(&grid,{14,20,691,278},44,1,false,false);
 OuroborosNordicFrame71::Paint(&message,{14,20,691,278},44,1,true,true);
 OuroborosNordicFrame71::Paint(&outer,{14,20,691,278},44,1,true,false);
 // The menu perimeter has its own torn ink bottom, distinct from message boxes.
 assert(std::strcmp(requested,"r82/menu-frame.png")==0);
 assert(outer.images.size()==1);
 const auto& whole=outer.images.front();
 assert(whole.uv0.x==0&&whole.uv0.y==0&&whole.uv1.x==1&&whole.uv1.y==1);
 assert(std::abs((whole.hi.x-whole.lo.x)/(whole.hi.y-whole.lo.y)-2048.f/1152.f)<.0001f);
 assert(std::abs(message.images[4].uv0.x-13.f/1671.f)<.000001f);
 assert(std::abs(message.images[4].uv0.y-9.f/941.f)<.000001f);
 assert(std::abs(message.images[4].uv1.x-213.f/1671.f)<.000001f);
 assert(std::abs(message.images[4].uv1.y-209.f/941.f)<.000001f);
 assert(message.images[4].hi.x-message.images[4].lo.x==35.f);
 assert(grid.images[4].hi.x-grid.images[4].lo.x==8.f);
 ImDrawList dividerMaster,dividerReduced;
 textureWidth=3840;textureHeight=2160;OuroborosNordicFrame71::Divider(&dividerMaster,{0,0,300,3});
 textureWidth=1920;textureHeight=1080;OuroborosNordicFrame71::Divider(&dividerReduced,{0,0,300,3});
 assert(dividerMaster.images.size()==1&&dividerReduced.images.size()==1);
 assert(dividerMaster.images[0].uv1.x==dividerReduced.images[0].uv1.x);
 assert(dividerMaster.images[0].uv1.y==dividerReduced.images[0].uv1.y);
 available=false;ImDrawList fallback;OuroborosNordicFrame71::Paint(&fallback,{0,0,400,200});assert(fallback.images.empty()&&fallback.strokes.size()==4);
 available=true;ImDrawList empty;const int before=requests;
 OuroborosNordicFrame71::Paint(nullptr,{0,0,100,100});OuroborosNordicFrame71::Paint(&empty,{0,0,0,0});
 OuroborosNordicFrame71::Paint(&empty,{0,0,100,100},0);OuroborosNordicFrame71::Paint(&empty,{0,0,100,100},13,0);
 OuroborosNordicFrame71::Paint(&empty,{std::numeric_limits<float>::quiet_NaN(),0,100,100});assert(requests==before&&empty.images.empty());
}
