#pragma once
#include "ui/OuroborosOriginalAssets81.h"
#include <span>
namespace FUI::OuroborosApprovedReference79 {
using Rect=OuroborosLayout::Rect;
struct Quad {float tl,tr,bl,br,top,bottom;};
struct Patch {Rect source,target;};
struct Component {Rect bounds,target;const OuroborosOriginalAssets81::Asset* original;std::span<const Quad> quads{};std::span<const Patch> patches{};};
inline bool PaintAt(ImDrawList*d,const Component&p,Rect dest){return p.original&&OuroborosOriginalAssets81::Paint(d,*p.original,dest);}
inline bool PaintFrameAt(ImDrawList*d,const Component&p,Rect dest,float,float=24.f,float=28.f){return PaintAt(d,p,dest);}
}
