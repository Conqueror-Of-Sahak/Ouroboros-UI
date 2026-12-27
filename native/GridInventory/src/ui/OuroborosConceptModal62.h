#pragma once
#include "ui/OuroborosConceptWorld62.h"
namespace FUI::OuroborosConceptModal62 {
using Rect=OuroborosLayout::Rect;
// A single continuous fill. The message-specific silver frame has four open knot corners.
inline void Draw(ImDrawList* dl,Rect r,float scale) {
 if(!dl||r.w<=0||r.h<=0)return;
 OuroborosConceptWorld62::Material(dl,r);
 OuroborosNordicFrame71::Paint(dl,r,35*scale,scale,true,true);
}
}
