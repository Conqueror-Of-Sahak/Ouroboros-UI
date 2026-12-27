#pragma once
// Architecture and hit targets follow the user-confirmed 6807 composition.
// All sockets and the live world opening use ONE source-to-reference mapping.
#include "ui/OuroborosLayout.h"
#include <algorithm>
#include <array>
namespace FUI::OuroborosModernArch {
using Point=OuroborosLayout::Point;
using Rect=OuroborosLayout::Rect;
using Quad=std::array<Point,4>;
// Geometry-only header; no reference image texture.
inline constexpr float SourceWidth=1672,SourceHeight=941;
namespace A79=OuroborosInventoryLayout79;
inline constexpr Rect FromApproved(A79::Rect r){return {r.x,r.y,r.w,r.h};}
inline constexpr Rect Metal=FromApproved(A79::Character);
inline constexpr float BodyLeft=A79::Aperture.x,BodyRight=A79::Aperture.Right();
inline constexpr float ReferenceScale=1536.f/1672.f;
inline constexpr float TargetWidth=Metal.w*ReferenceScale,TargetHeight=Metal.h*ReferenceScale;
inline constexpr Point ReferenceOrigin{-Metal.x*ReferenceScale,-Metal.y*ReferenceScale};
struct OpeningRow {float y,left,right;};
inline constexpr OpeningRow SceneOpening(float y,float left,float right){
    return {y*A79::SceneScale,A79::SceneOffsetX+left*A79::SceneScale,A79::SceneOffsetX+right*A79::SceneScale};
}
inline constexpr std::array<OpeningRow,10> Opening{{
    SceneOpening(164,548,550),SceneOpening(169,536,562),
    SceneOpening(176,521,577),SceneOpening(184,506,591),
    SceneOpening(195,489,608),SceneOpening(207,476,621),
    SceneOpening(220,466,633),SceneOpening(231,459,639),
    SceneOpening(245,454,643),SceneOpening(595,454,643)
}};
// Manifest order: head,necklace,body,ammo,gaunt,shieldL,boots,weapon,cape,ringR.
inline constexpr std::array<Rect,10> SocketSources{{
    FromApproved(A79::Sockets[0]),FromApproved(A79::Sockets[1]),
    FromApproved(A79::Sockets[2]),FromApproved(A79::Sockets[3]),
    FromApproved(A79::Sockets[4]),FromApproved(A79::Sockets[5]),
    FromApproved(A79::Sockets[6]),FromApproved(A79::Sockets[7]),
    FromApproved(A79::Sockets[8]),FromApproved(A79::Sockets[9])
}};
inline constexpr Rect Local(Rect source) {
    return {(source.x-Metal.x)*ReferenceScale,(source.y-Metal.y)*ReferenceScale,
        source.w*ReferenceScale,source.h*ReferenceScale};
}
inline constexpr Rect Socket(std::size_t index) {return Local(SocketSources[index]);}
struct Placement {
    Rect target;float scale;Point origin;
    explicit Placement(Rect bounds):target(bounds),scale((std::min)(bounds.w/Metal.w,bounds.h/Metal.h)),
        origin{bounds.x+(bounds.w-Metal.w*scale)*.5f-Metal.x*scale,
               bounds.y+(bounds.h-Metal.h*scale)*.5f-Metal.y*scale}{}
    Point Map(Point point)const{return {origin.x+point.x*scale,origin.y+point.y*scale};}
    Rect Map(Rect rect)const{return {origin.x+rect.x*scale,origin.y+rect.y*scale,rect.w*scale,rect.h*scale};}
    Rect Image()const{return Map(Rect{0,0,SourceWidth,SourceHeight});}
};
// Used by portable geometry checks; production materials use the traced outer
// contour and this same open world aperture inConceptInventory62::Underlay.
template<class PaintRect,class PaintQuad>
inline void Housing(const OuroborosLayout::Layout& layout,PaintRect&& rectangle,PaintQuad&& quad) {
    const Placement fit(layout.character);const auto shell=OuroborosLayout::InventoryShell(layout);
    const float top=fit.Map(Point{0,Opening.front().y}).y,bottom=fit.Map(Point{0,Opening.back().y}).y;
    rectangle(Rect{shell.x,shell.y,shell.w,top-shell.y});
    rectangle(Rect{shell.x,bottom,shell.w,shell.Bottom()-bottom});
    for(std::size_t i=1;i<Opening.size();++i){
        const auto a=Opening[i-1],b=Opening[i];
        const auto al=fit.Map(Point{a.left,a.y}),ar=fit.Map(Point{a.right,a.y});
        const auto bl=fit.Map(Point{b.left,b.y}),br=fit.Map(Point{b.right,b.y});
        quad(Quad{{{shell.x,al.y},al,bl,{shell.x,bl.y}}});
        quad(Quad{{ar,{shell.Right(),ar.y},{shell.Right(),br.y},br}});
    }
}
}
