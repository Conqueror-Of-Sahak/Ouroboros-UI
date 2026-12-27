#pragma once
#include "ui/OuroborosGemTooltipFrames79.h"
#include "ui/OuroborosOriginalAssets81.h"
// Stable slim ornament dimensions, independent of the amount of live text.
namespace FUI::OuroborosTooltipStyle79 {
inline float Padding(float scale){return 24.f*scale;}
inline float DividerHeight(float scale){return 10.f*scale;}
inline bool PaintFrame(ImDrawList* draw,OuroborosTooltipLayout::Rect rect,unsigned tier,float scale){
    if(!draw||rect.w<=0||rect.h<=0)return false;
    // The last 26 content units belong to the ink. No text enters this area.
    const float inkHeight=(std::min)(rect.h*.3f,rect.w*178.f/1292.f);
    const float start=rect.Bottom()-inkHeight;
    draw->PushClipRect({rect.x,rect.y},{rect.Right(),start+inkHeight*.25f},true);
    OuroborosGemTooltipFrames79::PaintFrame(draw,rect,tier,scale);
    draw->PopClipRect();
    OuroborosOriginalAssets81::Paint(draw,OuroborosOriginalAssets81::TooltipInk,{rect.x,start,rect.w,inkHeight});
    return true;
}
inline bool PaintDivider(ImDrawList* draw,OuroborosTooltipLayout::Rect rect,unsigned tier,float scale){return OuroborosGemTooltipFrames79::PaintDivider(draw,rect,tier,scale);}
}
