#pragma once
#include "ui/OuroborosMenuFinish80.h"
// Measured source UVs for passive sculpted chrome. All native game content
// remains separately owned and is never baked into these artwork samples.
#include "ui/OuroborosConceptWorldData62.h"
#include "ui/OuroborosRestoredGlyphs78.h"
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosMagicLayout.h"
#include "ui/Theme.h"
#include "ui/OuroborosNordicFrame71.h"
#include "ui/OuroborosConceptMaterial62.h"
#include <algorithm>
#include <string>
namespace FUI::OuroborosConceptWorld62 {
using Rect=OuroborosLayout::Rect;using Layout=OuroborosLayout::Layout;
namespace Data=OuroborosConceptWorldData62;
inline constexpr float K=1536.f/1672.f;
inline constexpr Rect Reference(Rect r){return {r.x*K,r.y*K,r.w*K,r.h*K};}
inline Rect Screen(const Layout&l,Rect r){return l.Map(Reference(r));}
inline ImVec2 Point(const Layout&l,float x,float y){return{l.offset.x+x*K*l.scale,l.offset.y+y*K*l.scale};}
inline Layout Fit(float width,float height,int columns){
 return OuroborosMagicLayout::Fit(width,height,columns);
}
inline bool Texture(const char*scene,ImTextureID&tex,int&w,int&h){return Theme::RasterAssetInfo((std::string("concepts-v2/")+scene+".png").c_str(),tex,w,h)&&w>0&&h>0;}
inline void Material(ImDrawList*dl,Rect r);
// FRAME73_DISPATCH_BEGIN
// Generated from the canonical shared frame specification.
inline bool Frame73(const void* key,Rect& r,float& corner,bool& transparent){
 transparent=false;
 if(key==static_cast<const void*>(&Data::MagicShell)){r={39.000f,94.000f,1595.000f,812.000f};corner=52.000f;transparent=false;return true;}
 if(key==static_cast<const void*>(&Data::JournalShell)){r={87.000f,88.000f,1500.000f,824.000f};corner=48.000f;transparent=false;return true;}
 if(key==static_cast<const void*>(&Data::PerkRail)){r={17.000f,73.000f,302.000f,788.000f};corner=46.000f;transparent=false;return true;}
 if(key==static_cast<const void*>(&Data::PerkTree)){r={319.000f,71.000f,981.000f,792.000f};corner=42.000f;transparent=true;return true;}
 if(key==static_cast<const void*>(&Data::PerkInfo)){r={1300.000f,73.000f,356.000f,788.000f};corner=46.000f;transparent=false;return true;}
 if(key==static_cast<const void*>(&Data::PerkFooter)){r={17.000f,879.000f,1638.000f,49.000f};corner=22.000f;transparent=false;return true;}
 if(key==static_cast<const void*>(&Data::MapFooter)){r={0.000f,880.000f,1672.000f,49.000f};corner=22.000f;transparent=false;return true;}
 if(key==static_cast<const void*>(&Data::Container)){r={118.000f,80.000f,1434.000f,793.000f};corner=48.000f;transparent=false;return true;}
 if(key==static_cast<const void*>(&Data::Actions)){r={637.000f,103.000f,400.000f,743.000f};corner=44.000f;transparent=false;return true;}
 if(key==static_cast<const void*>(&Data::Inspect)){r={45.000f,70.000f,1581.000f,834.000f};corner=52.000f;transparent=false;return true;}
 if(key==static_cast<const void*>(&Data::Archive)){r={409.000f,198.000f,854.000f,589.000f};corner=48.000f;transparent=false;return true;}
 if(key==static_cast<const void*>(&Data::DialogueChoices)){r={1075.000f,587.000f,566.000f,270.000f};corner=48.000f;transparent=false;return true;}
 return false;
}
// FRAME73_DISPATCH_END
inline void StageMaterial(ImDrawList*,const Layout&,Rect);
// Explicit panel ownership: shaped icons, plaques and ornaments never pass
// through the generic rectangular-frame fallback.
template<std::size_t N> inline void Mesh(ImDrawList*dl,const Layout&l,const char*scene,const std::array<Data::Quad,N>&pieces){
 if(!dl||pieces.empty())return;Rect frame{};float corner=0;bool transparent=false;
 const void* key=&pieces;
 if(l.sharedContent&&key==static_cast<const void*>(&Data::MagicShell))return;
 bool framed=Frame73(key,frame,corner,transparent);
 const bool schools=key==static_cast<const void*>(&Data::MagicSchools);
 const bool names=key==static_cast<const void*>(&Data::MagicList);
 const bool info=key==static_cast<const void*>(&Data::MagicInfo);
 if(schools||names||info)return; // R80 lists share the outer shell; no nested frames.
 if(framed){
  if(std::string_view(scene)=="04_Perk_Tree"&&!transparent)StageMaterial(dl,l,frame);
  OuroborosNordicFrame71::Paint(dl,Screen(l,frame),8*K*l.scale,K*l.scale,frame.w>1200&&frame.h>400);
  if(names){for(float y:{205.f,723.f})OuroborosNordicFrame71::Divider(dl,Screen(l,{432,y,534,3}));}
  if(info){for(float y:{482.f,632.f})OuroborosNordicFrame71::Divider(dl,Screen(l,{1008,y,570,3}));}
  return;
 }
 ImTextureID texture{};int w=0,h=0;if(!Texture(scene,texture,w,h))return;
 const auto uv=[&](float x,float y){return ImVec2{x/w,y/h};};
 for(const auto&q:pieces)dl->AddImageQuad(texture,Point(l,q.tl,q.top),Point(l,q.tr,q.top),Point(l,q.br,q.bottom),Point(l,q.bl,q.bottom),uv(q.tl,q.top),uv(q.tr,q.top),uv(q.br,q.bottom),uv(q.bl,q.bottom));
}

inline void Material(ImDrawList*dl,Rect r){ImTextureID tex{};int w=0,h=0;if(!dl||!Theme::RasterAssetInfo(OuroborosConceptMaterial62::Asset(),tex,w,h)||w<1||h<1)return;const float fit=(std::max)(r.w/w,r.h/h),cw=w*fit,ch=h*fit;const ImVec2 lo{(cw-r.w)/(2*cw),(ch-r.h)/(2*ch)},hi{1-lo.x,1-lo.y};dl->AddImage(tex,{r.x,r.y},{r.Right(),r.Bottom()},lo,hi);}
inline void StageMaterial(ImDrawList*dl,const Layout&l,Rect r){
 ImTextureID tex{};int w=0,h=0;if(!dl||!Theme::RasterAssetInfo(OuroborosConceptMaterial62::Asset(),tex,w,h)||w<1||h<1)return;
 const float fit=(std::max)(1672.f/w,941.f/h),cw=w*fit,ch=h*fit;
 const auto uv=[&](float x,float y){return ImVec2{(x+(cw-1672.f)*.5f)/cw,(y+(ch-941.f)*.5f)/ch};};
 const auto dest=Screen(l,r);
 if(r.w>1200&&r.h>400){
  const float scale=K*l.scale;
  OuroborosOuterFrame79::Ground(dl,dest,scale,tex,[&](ImVec2 p){return uv((p.x-l.offset.x)/scale,(p.y-l.offset.y)/scale);});
 }else dl->AddImage(tex,{dest.x,dest.y},{dest.Right(),dest.Bottom()},uv(r.x,r.y),uv(r.Right(),r.Bottom()));
}
template<std::size_t N> inline void MaterialShape(ImDrawList*dl,const Layout&l,Rect source,const std::array<Data::Quad,N>&pieces){
 ImTextureID tex{};int w=0,h=0;if(!dl||!Theme::RasterAssetInfo(OuroborosConceptMaterial62::Asset(),tex,w,h)||w<1||h<1)return;
 const float fit=(std::max)(source.w/w,source.h/h),cw=w*fit,ch=h*fit,ox=(cw-source.w)*.5f,oy=(ch-source.h)*.5f;
 const auto uv=[&](float x,float y){return ImVec2((x-source.x+ox)/cw,(y-source.y+oy)/ch);};
 for(const auto&q:pieces)dl->AddImageQuad(tex,Point(l,q.tl,q.top),Point(l,q.tr,q.top),Point(l,q.br,q.bottom),Point(l,q.bl,q.bottom),uv(q.tl,q.top),uv(q.tr,q.top),uv(q.br,q.bottom),uv(q.bl,q.bottom));
}
template<class Pieces> inline void SourceWithin(ImDrawList*dl,const char*scene,Rect source,Rect dest,const Pieces&pieces){
 ImTextureID texture{};int w=0,h=0;if(!dl||source.w<=0||source.h<=0||!Texture(scene,texture,w,h))return;
 const float scale=(std::min)(dest.w/source.w,dest.h/source.h);
 const float x=dest.x+(dest.w-source.w*scale)*.5f,y=dest.y+(dest.h-source.h*scale)*.5f;
 const auto point=[&](float px,float py){return ImVec2{x+(px-source.x)*scale,y+(py-source.y)*scale};};
 const auto uv=[&](float px,float py){return ImVec2{px/w,py/h};};
 for(const auto&q:pieces)dl->AddImageQuad(texture,point(q.tl,q.top),point(q.tr,q.top),point(q.br,q.bottom),point(q.bl,q.bottom),uv(q.tl,q.top),uv(q.tr,q.top),uv(q.br,q.bottom),uv(q.bl,q.bottom));
}
template<std::size_t N> inline void MeshWithin(ImDrawList*dl,const char*scene,Rect source,Rect destination,const std::array<Data::Quad,N>&pieces,bool=false){
 if(static_cast<const void*>(&pieces)==static_cast<const void*>(&Data::MagicNeutralRow)||static_cast<const void*>(&pieces)==static_cast<const void*>(&Data::EffectNeutralRow)){
  OuroborosNordicFrame71::Divider(dl,{destination.x,destination.Bottom()-2,destination.w,2});return;
 }
 SourceWithin(dl,scene,source,destination,pieces);
}
inline void SchoolGlyph78(ImDrawList*dl,int i,Rect destination){
 if(i<0||i>=9)return;
 if(i==8){
  // All spells has a complete standalone glyph; the retired menu atlas is never a fallback.
  OuroborosOriginalAssets81::Paint(dl,OuroborosOriginalAssets81::GlyphMagicka,destination);return;
 }
 if(i<8){
  ImTextureID texture{};int width=0,height=0;
  if(Theme::RasterAssetInfo("r80/magic-sigils.png",texture,width,height)&&width>0&&height>0){
   // Same order as the native school provider; the atlas never supplies labels or data.
   constexpr int cells[]={2,1,4,3,0,6,7,5};const int cell=cells[i];
   const float side=(std::min)(destination.w,destination.h);
   const ImVec2 p{destination.x+(destination.w-side)*.5f,destination.y+(destination.h-side)*.5f};
   dl->AddImage(texture,p,{p.x+side,p.y+side},{(cell%4)*.25f,(cell/4)*.5f},{(cell%4+1)*.25f,(cell/4+1)*.5f});return;
  }
 }
 // Missing school artwork remains absent instead of resurrecting a retired menu image.
}
template<std::size_t N> inline void MaterialWithin(ImDrawList*dl,Rect source,Rect destination,const std::array<Data::Quad,N>&pieces){
 ImTextureID tex{};int w=0,h=0;if(!dl||!Theme::RasterAssetInfo(OuroborosConceptMaterial62::Asset(),tex,w,h)||w<1||h<1)return;
 const float s=(std::min)(destination.w/source.w,destination.h/source.h),fit=(std::max)(source.w/w,source.h/h),cw=w*fit,ch=h*fit;
 const float ox=destination.x+(destination.w-source.w*s)*.5f,oy=destination.y+(destination.h-source.h*s)*.5f;
 const auto p=[&](float x,float y){return ImVec2(ox+(x-source.x)*s,oy+(y-source.y)*s);};const auto uv=[&](float x,float y){return ImVec2((x-source.x+(cw-source.w)*.5f)/cw,(y-source.y+(ch-source.h)*.5f)/ch);};
 for(const auto&q:pieces)dl->AddImageQuad(tex,p(q.tl,q.top),p(q.tr,q.top),p(q.br,q.bottom),p(q.bl,q.bottom),uv(q.tl,q.top),uv(q.tr,q.top),uv(q.br,q.bottom),uv(q.bl,q.bottom));
}
inline void Patch(ImDrawList*dl,const char*scene,Rect source,Rect destination){ImTextureID tex{};int w=0,h=0;if(!dl||!Texture(scene,tex,w,h))return;dl->AddImage(tex,{destination.x,destination.y},{destination.Right(),destination.Bottom()},{source.x/w,source.y/h},{source.Right()/w,source.Bottom()/h});}
// All content apertures share one complete material across the viewport.
// Scene/sample remain in the signature for source compatibility only.
inline void ReferenceMaterial(ImDrawList*,const char*,Rect,Rect,float=1.f) {} // transparent live wells
inline void ReferenceWell(ImDrawList*dl,const Layout&l,Rect well,const char*scene="06_Journal",Rect sample={535,640,1005,170}){ReferenceMaterial(dl,scene,sample,Screen(l,well),K*l.scale);}
template<std::size_t N> inline void ReferenceMaterialShape(ImDrawList*,const Layout&,const char*,Rect,Rect,const std::array<Data::Quad,N>&) {}
inline void EffectFilterRail(ImDrawList*dl,const Layout&l,int filter){
 if(filter==0)return;const char*scene="18_Active_Effects";
 ReferenceMaterialShape(dl,l,scene,{448,207,507,53},{441,680,507,53},Data::EffectFilterBody);
 MeshWithin(dl,scene,{780,209,173,49},Screen(l,{449,209,167,49}),Data::EffectFilterLeft,true);
 ReferenceWell(dl,l,{469.3f,218.5f,127.4f,28},scene,{628,218,29,29});
 MeshWithin(dl,scene,{620,209,167,49},Screen(l,{616,209,167,49}),Data::EffectFilterMiddle);
 MeshWithin(dl,scene,{780,209,173,49},Screen(l,{783,209,167,49}),Data::EffectFilterRight);
 MeshWithin(dl,scene,{449,209,175,49},Screen(l,{449+filter*167.f,209,167,49}),Data::EffectFilterSelected);
}
inline void Icon(ImDrawList*dl,const char*scene,Rect source,Rect destination){const float scale=(std::min)(destination.w/source.w,destination.h/source.h);const float w=source.w*scale,h=source.h*scale;Patch(dl,scene,source,{destination.x+(destination.w-w)*.5f,destination.y+(destination.h-h)*.5f,w,h});}
// A source frame is segmented around its live text cavity. Corner images
// remain uniformly scaled; only flat rail spans may extend.
inline void Selection(ImDrawList*dl,const char*,Rect,Rect,Rect r){
 dl->AddRectFilledMultiColor({r.x,r.y},{r.Right(),r.Bottom()},IM_COL32(33,78,94,140),IM_COL32(18,34,40,30),IM_COL32(18,34,40,30),IM_COL32(33,78,94,140));
 dl->AddLine({r.x,r.y+3},{r.x,r.Bottom()-3},IM_COL32(105,192,218,235),2);
}
inline void Navigation(ImDrawList*dl,const Layout&l,const char*scene="03_Magic"){Mesh(dl,l,scene,Data::MagicNav);}
inline void Shell(ImDrawList*dl,const Layout&l,const char*scene="03_Magic"){Mesh(dl,l,scene,Data::MagicShell);}
inline void ClearMagicPreview(ImDrawList*,const Layout&) {} // Expose the sole panel fill behind live spell models.
inline void WholeDivider85(ImDrawList*dl,const OuroborosOriginalAssets81::Asset&asset,Rect centre){
 if(asset.optical.w<=0||centre.w<=0)return;
 const float height=centre.w*asset.optical.h/asset.optical.w;
 OuroborosOriginalAssets81::Paint(dl,asset,{centre.x,centre.y-height*.5f,centre.w,height});
}
inline void MagicPanels(ImDrawList*dl,const Layout&l,bool effects){
 const float u=K*l.scale;
 for(Rect r:{Rect{143,179,277,1},Rect{528,179,455,1},Rect{1100,179,435,1}})WholeDivider85(dl,OuroborosOriginalAssets81::NordicDivider,Screen(l,r));
 for(int i=0;i<9;i++){const auto r=OuroborosMagicLayout::SchoolRowSource(i);OuroborosMenuFinish80::Rule(dl,Screen(l,{r.x,r.Bottom(),r.w,1}),u);}
 if(!effects){for(std::size_t i=0;i<OuroborosMagicLayout::SpellsPerPage;i++){const auto r=OuroborosMagicLayout::SpellRowSource(i);OuroborosMenuFinish80::Rule(dl,Screen(l,{r.x,r.Bottom(),r.w,1}),u);}}
 else{for(std::size_t i=0;i<OuroborosMagicLayout::EffectsPerPage;i++){const auto r=OuroborosMagicLayout::EffectRowSource(i);OuroborosMenuFinish80::Rule(dl,Screen(l,{r.x,r.Bottom(),r.w,1}),u);}}
 OuroborosMenuFinish80::Banner(dl,Screen(l,OuroborosMenuFinish80::AnchoredBanner({441,88,64,190})));
 OuroborosMenuFinish80::Banner(dl,Screen(l,OuroborosMenuFinish80::AnchoredBanner({1004,88,64,190})),true);
}
inline void Inspect(ImDrawList*dl,const Layout&l){
 // Only the real model aperture and changing name are blanked. The source
 // subtitle, controller rail and sculpted outer silhouette stay intact.
 StageMaterial(dl,l,{45,70,1581,834});
 ReferenceWell(dl,l,{620,95,432,57});ReferenceWell(dl,l,{1400,149,180,40});
 Mesh(dl,l,"16_Item_Inspect",Data::Inspect);
}

}
