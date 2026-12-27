#pragma once
#include "ui/OuroborosNordicFrame71.h"
// R81 complete original assets; approved geometry and live content owners retained.
#include "ui/OuroborosConceptInventoryData62.h"
#include "ui/OuroborosConceptMaterial62.h"
#include "ui/OuroborosApprovedReference79.h"
#include <string_view>
#include "ui/OuroborosMenuFinish80.h"
#include "ui/OuroborosModernArch.h"
#include "ui/Theme.h"
#include <algorithm>
#include <cmath>
#include <vector>

namespace FUI::OuroborosConceptInventory62 {
using Rect=OuroborosLayout::Rect;
using Layout=OuroborosLayout::Layout;
namespace Art=OuroborosConceptInventoryData62;
inline constexpr Rect Reference(Rect r) {return {r.x*Art::ToReference,r.y*Art::ToReference,r.w*Art::ToReference,r.h*Art::ToReference};}
inline Rect Screen(const Layout& layout,Rect source) {return layout.Map(Reference(source));}
inline ImVec2 Point(const Layout& l,float x,float y) {return {l.offset.x+x*Art::ToReference*l.scale,l.offset.y+y*Art::ToReference*l.scale};}
inline ImVec2 UV(float x,float y) {return {x/Art::SourceWidth,y/Art::SourceHeight};}

inline void Material(ImDrawList* draw,const Layout& l,Rect source,const char* materialAsset=nullptr) {
    ImTextureID texture{};int width=0,height=0;
    if(!draw||!Theme::RasterAssetInfo(materialAsset?materialAsset:OuroborosConceptMaterial62::Asset(),texture,width,height)||width<1||height<1)return;
    const float fit=(std::max)(Art::SourceWidth/width,Art::SourceHeight/height);
    const float w=width*fit,h=height*fit;
    const auto uv=[&](float x,float y){return ImVec2{(x+(w-Art::SourceWidth)*.5f)/w,(y+(h-Art::SourceHeight)*.5f)/h};};
    const auto r=Screen(l,source);
    draw->AddImage(texture,{r.x,r.y},{r.Right(),r.Bottom()},uv(source.x,source.y),uv(source.Right(),source.Bottom()));
}
inline void CarvedMortise(ImDrawList* draw,Rect s,float b) {
 if(!draw||b<=0.f)return;
 const ImVec2 t0{s.x-b,s.y-b},t1{s.Right()+b,s.y-b},t2{s.Right(),s.y},t3{s.x,s.y};
 const ImVec2 l0{s.x-b,s.y-b},l1{s.x,s.y},l2{s.x,s.Bottom()},l3{s.x-b,s.Bottom()+b};
 const ImVec2 b0{s.x,s.Bottom()},b1{s.Right(),s.Bottom()},b2{s.Right()+b,s.Bottom()+b},b3{s.x-b,s.Bottom()+b};
 const ImVec2 r0{s.Right(),s.y},r1{s.Right()+b,s.y-b},r2{s.Right()+b,s.Bottom()+b},r3{s.Right(),s.Bottom()};
 draw->AddQuadFilled(t0,t1,t2,t3,IM_COL32(3,3,4,246));
 draw->AddQuadFilled(l0,l1,l2,l3,IM_COL32(5,5,6,240));
 draw->AddQuadFilled(b0,b1,b2,b3,IM_COL32(29,30,32,230));
 draw->AddQuadFilled(r0,r1,r2,r3,IM_COL32(23,24,26,224));
 draw->AddLine(l3,t0,IM_COL32(0,0,0,224),1.0f);
 draw->AddLine(t0,t1,IM_COL32(0,0,0,224),1.0f);
 draw->AddLine(t1,b2,IM_COL32(218,214,202,54),1.0f);
 draw->AddLine(b2,l3,IM_COL32(218,214,202,58),1.0f);
 draw->AddLine(l2,t3,IM_COL32(0,0,0,248),1.25f);
 draw->AddLine(t3,t2,IM_COL32(0,0,0,248),1.25f);
 draw->AddLine(t2,b1,IM_COL32(222,218,206,96),1.1f);
 draw->AddLine(b1,l2,IM_COL32(222,218,206,98),1.1f);
}
inline void Underlay(ImDrawList* draw,const Layout& l) {
 if(!draw)return;
 ImTextureID leatherTex{};int lw=0,lh=0;
 const bool hasLeather=Theme::RasterAssetInfo("r92/inventory_black_leather_2k.png",leatherTex,lw,lh)&&lw>0&&lh>0;
 ImTextureID embossTex{};int ew=0,eh=0;
 const bool hasEmboss=Theme::RasterAssetInfo("r92/inventory_nordic_emboss_2k.png",embossTex,ew,eh)&&ew>0&&eh>0;
 const auto fuv=[](float x,float y){return ImVec2{x/1672.f,y/941.f};};
 // Full-grain black pebbled leather matching the navbar (zero swirly lines)
 // with razor-sharp 3D chiseled Nordic embossing; the world aperture stays open.
 for(const auto& q:OuroborosOuterFrame79::InventoryGround){
  const auto p0=Point(l,q.tl,q.top),p1=Point(l,q.tr,q.top),p2=Point(l,q.br,q.bottom),p3=Point(l,q.bl,q.bottom);
  if(hasLeather){
   draw->AddImageQuad(leatherTex,p0,p1,p2,p3,fuv(q.tl,q.top),fuv(q.tr,q.top),fuv(q.br,q.bottom),fuv(q.bl,q.bottom));
  }else{
   draw->AddQuadFilled(p0,p1,p2,p3,IM_COL32(8,9,11,255));
  }
  if(hasEmboss){
   draw->AddImageQuad(embossTex,p0,p1,p2,p3,fuv(q.tl,q.top),fuv(q.tr,q.top),fuv(q.br,q.bottom),fuv(q.bl,q.bottom),IM_COL32(255,255,255,255));
  }
 }
}
// Preserve the rounded approved frame's corner relief. Only straight rails
// stretch; the old ornate outer artwork is not part of the inventory layout.
inline void RoundedFrame(ImDrawList* draw,Rect r,float corner){
    const float c=(std::min)({corner,r.w*.5f,r.h*.5f});
    const std::array<Rect,8> source{{{360,154,3120,300},{360,1699,3120,300},{60,454,300,1245},{3480,454,300,1245},{60,154,300,300},{3480,154,300,300},{60,1699,300,300},{3480,1699,300,300}}};
    const std::array<Rect,8> target{{{r.x+c,r.y,r.w-2*c,c},{r.x+c,r.Bottom()-c,r.w-2*c,c},{r.x,r.y+c,c,r.h-2*c},{r.Right()-c,r.y+c,c,r.h-2*c},{r.x,r.y,c,c},{r.Right()-c,r.y,c,c},{r.x,r.Bottom()-c,c,c},{r.Right()-c,r.Bottom()-c,c,c}}};
    for(std::size_t i=0;i<source.size();++i)OuroborosNordicFrame71::Sprite(draw,"r77/frame-inner.png",source[i],target[i]);
}
inline void Frame(ImDrawList*d,const Layout&l,Rect r,bool outer=false){OuroborosNordicFrame71::Paint(d,Screen(l,r),13*l.scale,Art::ToReference*l.scale,outer);}
inline bool Approved(ImDrawList* draw,const Layout& l,const OuroborosApprovedReference79::Component& part){
 return OuroborosApprovedReference79::PaintAt(draw,part,Screen(l,part.target));
}
inline void Shell(ImDrawList* draw,const Layout& l) {
 namespace R=OuroborosApprovedReference79;
 const auto r=OuroborosInventoryLayout79::Outer;
 OuroborosOuterFrame79::Paint(draw,Screen(l,{r.x,r.y,r.w,r.h}),Art::ToReference*l.scale);
 ImTextureID pedTex{};int pw=0,ph=0;
 if(Theme::RasterAssetInfo("r92/inventory_marble_ruins_pedestal_2k.png",pedTex,pw,ph)&&pw>0&&ph>0){
  const auto p=Screen(l,{640.f,758.f,392.f,104.f});
  draw->AddImage(pedTex,{p.x,p.y},{p.Right(),p.Bottom()});
 }else{
  Approved(draw,l,R::EquipmentBase);
 }
 const auto aperture=OuroborosInventoryLayout79::Aperture;
 OuroborosMenuFinish80::ActorSides(draw,Screen(l,{aperture.x,aperture.y,aperture.w,aperture.h}),Art::ToReference*l.scale);
 OuroborosMenuFinish80::Banner(draw,Screen(l,OuroborosMenuFinish80::AnchoredBanner({576,74,72,173},{r.x,r.y,r.w,r.h})));
 OuroborosMenuFinish80::Banner(draw,Screen(l,OuroborosMenuFinish80::AnchoredBanner({1027,74,70,173},{r.x,r.y,r.w,r.h})),true);
}
inline void PartySlot(ImDrawList* draw,const Layout& l,std::size_t slot,bool selected){
 namespace R=OuroborosApprovedReference79;namespace A=OuroborosInventoryLayout79;
 const R::Component* parts[]={&R::Party0,&R::Party1,&R::Party2,&R::Party3,&R::Party4};
 if(slot>=5)return;const auto& p=selected?A::PartySelectedRects[slot]:A::PartyRects[slot];
 const auto s=Screen(l,{p.x,p.y,p.w,p.h});
 CarvedMortise(draw,s,(std::max)(3.0f,s.h*0.055f));
 OuroborosOriginalAssets81::Paint(draw,*parts[slot]->original,s);
 const float shT=(std::max)(6.0f,s.h*0.21f),shL=(std::max)(5.0f,s.w*0.13f);
 draw->AddRectFilledMultiColor({s.x,s.y},{s.Right(),(std::min)(s.Bottom(),s.y+shT)},
  IM_COL32(0,0,0,210),IM_COL32(0,0,0,210),IM_COL32(0,0,0,0),IM_COL32(0,0,0,0));
 draw->AddRectFilledMultiColor({s.x,s.y},{(std::min)(s.Right(),s.x+shL),s.Bottom()},
  IM_COL32(0,0,0,175),IM_COL32(0,0,0,0),IM_COL32(0,0,0,0),IM_COL32(0,0,0,175));
}
inline void Party(ImDrawList*draw,const Layout&l){for(std::size_t i=0;i<5;++i)PartySlot(draw,l,i,false);}
inline void StatsEdgeRepairs(ImDrawList*,const Layout&) {}
inline void Stats(ImDrawList*draw,const Layout&l){
 namespace R=OuroborosApprovedReference79;
 Approved(draw,l,R::CardHealth);
 Approved(draw,l,R::CardMagicka);
 Approved(draw,l,R::CardStamina);
 Approved(draw,l,R::CardArmor);
 Approved(draw,l,R::CardDamage);
 Approved(draw,l,R::CardCarry);
 Approved(draw,l,R::CardFire);
 Approved(draw,l,R::CardFrost);
 Approved(draw,l,R::CardShock);
 Approved(draw,l,R::CardPoison);
 Approved(draw,l,R::IdentityPortrait);Approved(draw,l,R::IdentityXP);
 for(const auto& r:OuroborosInventoryLayout79::StatDividers)OuroborosOriginalAssets81::Paint(draw,OuroborosOriginalAssets81::NordicDivider,Screen(l,{r.x,r.y,r.w,r.h}));
}
// No repair wells: live text is drawn directly on the single menu material.
inline void ReferenceWell(ImDrawList*,const Layout&,Rect,const char* =nullptr,Rect={1018,510,515,310}) {}
// The retired capacity caption owns no row or pocket. The lower rail follows
// the final square cell with the same six-pixel inset as the upper rail.
inline void GridFrame(ImDrawList*,const Layout&) { /* The reference grid has only its cell lattice. */ }

}
