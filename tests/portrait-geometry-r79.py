"""Compile the production portrait routing and polygon UV renderer without D3D."""
from pathlib import Path
import json,subprocess,tempfile
ROOT=Path(__file__).resolve().parents[1]
source=(ROOT/'native/GridInventory/src/game/OuroborosPortrait.cpp').read_text()
start=source.index('bool DrawMaskedActor(');end=source.index('void Save(',start)
production=source[start:end]
spec=json.loads((ROOT/'authoring/approved-reference-chrome-r79/IdentityPortrait.json').read_text())
bx,by,bw,bh=spec['bounds'];points=[[(x-bx)/bw,(y-by)/bh] for x,y in spec['liveInteriorSource']]
data=','.join('{'+','.join(str(v)+'f' for v in p)+'}' for p in points)
stub=r'''#pragma once
#include <vector>
#include <array>
#include <cassert>
using ImTextureID=void*;using ImU32=unsigned;
struct ImVec2{float x=0,y=0;};
#define IM_COL32_WHITE 0xffffffffu
inline constexpr int ImDrawFlags_RoundCornersTop=1;
struct ImDrawList{
 struct Quad{ImTextureID texture;std::array<ImVec2,4> p,uv;};
 struct Image{ImTextureID texture;ImVec2 a,b;bool rounded;};
 std::vector<Quad>quads;std::vector<Image>images;
 void AddImageQuad(ImTextureID t,ImVec2 a,ImVec2 b,ImVec2 c,ImVec2 d,ImVec2 ua,ImVec2 ub,ImVec2 uc,ImVec2 ud){quads.push_back({t,{a,b,c,d},{ua,ub,uc,ud}});}
 void AddImage(ImTextureID t,ImVec2 a,ImVec2 b){images.push_back({t,a,b,false});}
 void AddImageRounded(ImTextureID t,ImVec2 a,ImVec2 b,ImVec2,ImVec2,ImU32,float,int){images.push_back({t,a,b,true});}
};
'''
fixture=r'''
#include "game/OuroborosPortraitGeometry79.h"
#include <map>
#include <string>
#include <iostream>
namespace RE{using FormID=unsigned;}
namespace FUI{
namespace Theme{bool available=true;unsigned calls=0;bool RasterAssetInfo(const char* name,ImTextureID& t,int& w,int& h){assert(std::string(name)=="ouroboros_player_ouroboros_r47.png");++calls;t=reinterpret_cast<void*>(99);w=h=256;return available;}}
namespace OuroborosPortrait{
constexpr float Width=256,Height=240;
struct View{void* handle;void* Get()const{return handle;}explicit operator bool()const{return handle!=nullptr;}};
struct Image{View view;};std::map<unsigned,Image>images;
bool DrawFramedActor(ImDrawList*,ImVec2,ImVec2,unsigned,float);
'''+production+r'''
}}
int main(){using namespace FUI;using namespace OuroborosPortrait;
 const std::array<OuroborosLayout::Point,'''+str(len(points))+r'''> aperture{{'''+data+r'''}};
 images[0x14]={{reinterpret_cast<void*>(1)}};images[0x101]={{reinterpret_cast<void*>(2)}};
 unsigned cases=0;
 for(float scale:{.5f,1.f,1.8f})for(ImVec2 offset:std::array<ImVec2,2>{{{0,0},{75,21}}}){
  ImDrawList d;ImVec2 lo{100+offset.x,50+offset.y},hi{lo.x+128*scale,lo.y+132*scale};
  assert(DrawMaskedActor(&d,lo,hi,0x14,aperture));assert(d.images.empty()&&d.quads.size()==aperture.size()-2);
  double area=0;for(std::size_t i=0;i<d.quads.size();++i){const auto& q=d.quads[i];assert(q.texture==reinterpret_cast<void*>(1));
   for(unsigned k=0;k<4;++k){const auto src=aperture[k==0?0:k==1?i+1:i+2];
    assert(std::abs(q.p[k].x-(lo.x+src.x*(hi.x-lo.x)))<.0001);
    assert(std::abs(q.p[k].y-(lo.y+src.y*(hi.y-lo.y)))<.0001);
    assert(q.uv[k].x>=0&&q.uv[k].x<=1&&q.uv[k].y>=0&&q.uv[k].y<=1);
   }
   auto a=q.p[0],b=q.p[1],c=q.p[2];area+=((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))/2;
  }
  double expected=0;for(std::size_t i=0;i<aperture.size();++i){const auto a=aperture[i],b=aperture[(i+1)%aperture.size()];expected+=(a.x*b.y-a.y*b.x)*.5*(hi.x-lo.x)*(hi.y-lo.y);}
  assert(std::abs(area-expected)<.02);
  // The live player face keeps its texture, and the left selector independently
  // uses the transparent snake at its undistorted 1:1 aspect.
  d={};assert(DrawPartyActor(&d,lo,hi,0x14,20));assert(d.quads.empty()&&d.images.size()==1);
  assert(d.images[0].texture==reinterpret_cast<void*>(99)&&!d.images[0].rounded);
  assert(std::abs((d.images[0].b.x-d.images[0].a.x)-(d.images[0].b.y-d.images[0].a.y))<.001);
  const auto lookups=Theme::calls;d={};assert(DrawPartyActor(&d,lo,hi,0x101,20));assert(Theme::calls==lookups);
  assert(d.images.size()==1&&d.images[0].texture==reinterpret_cast<void*>(2)&&d.images[0].rounded);
  d={};assert(!DrawMaskedActor(&d,lo,hi,0xdead,aperture)&&d.quads.empty());
  Theme::available=false;assert(!DrawPartyActor(&d,lo,hi,0x14,20)&&d.images.empty());Theme::available=true;
  ++cases;
 }
 ImDrawList d;assert(!OuroborosPortraitGeometry79::DrawClipped(&d,reinterpret_cast<void*>(1),256,240,{0,0},{0,10},aperture));
 std::cout<<cases<<" production portrait cases: exact aperture area/vertices, face UV bounds, player-only snake routing, follower faces, missing textures and shifted/scaled layouts passed.\n";
}
'''
with tempfile.TemporaryDirectory(prefix='portrait-r79-') as tmp:
    d=Path(tmp);(d/'imgui.h').write_text(stub);(d/'fixture.cpp').write_text(fixture)
    subprocess.run(['g++','-std=c++20','-UNDEBUG','-I'+str(d),'-I'+str(ROOT/'native/GridInventory/src'),str(d/'fixture.cpp'),'-o',str(d/'check')],check=True)
    subprocess.run([str(d/'check')],check=True)
