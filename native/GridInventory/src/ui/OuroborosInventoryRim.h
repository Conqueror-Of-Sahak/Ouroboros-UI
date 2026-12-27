#pragma once

#include "ui/OuroborosLayout.h"

namespace FUI::OuroborosInventoryRim {
using Rect=OuroborosLayout::Rect;

// Preserve the approved metal artwork at its original scale. The complete
// right ornaments move with the larger material panel; only single clean
// straight-metal crops join the newly exposed lengths. Decorative corners and
// rails are never shrunk, stretched, or repeated to manufacture the new frame.
template<class Paint>
inline bool Pieces(float width,float height,float scale,Paint&& paint) {
    if(!(scale>0) || !std::isfinite(width) || !std::isfinite(height))return false;
    const float cap=50.f*scale,rail=6.f*scale;
    if(width<=2*cap || height<=3*cap)return false;
    const float lift=OuroborosLayout::kInventoryHeaderLift*scale;
    const float extension=OuroborosLayout::kLeftExtension*scale;
    const float side=OuroborosLayout::kInventoryCoverSide*scale;
    const float foot=OuroborosLayout::kInventoryCoverFoot*scale;
    const float left=-extension-side;
    auto crop=[&](float sx,float sy,float w,float h,float x,float y){
        if(w>0 && h>0)paint(Rect{sx,sy,w,h},Rect{x,y,w,h});
    };

    crop(cap,0,width-cap,cap,cap+side,-lift);
    crop(cap,cap,width-cap,height-cap,cap+side,cap+foot);
    crop(0,cap,cap,height-2*cap,left,cap+foot);
    crop(width-rail,cap,rail,lift+foot,width-rail+side,cap-lift);

    // The approved left side has plain seats, not extra corner ornaments.
    // Each join is one continuous source crop; no wallpaper-like tiling.
    crop(0,cap,rail,cap+lift+foot,left,-lift);
    crop(0,cap,rail,cap,left,height-cap+foot);
    const float join=cap+side-left-rail;
    crop(cap,0,join,rail,left+rail,-lift);
    crop(cap,height-rail,join,rail,left+rail,height-rail+foot);
    return true;
}
}
