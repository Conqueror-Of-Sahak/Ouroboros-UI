#pragma once
#include "ui/Theme.h"
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosHousing.h"
#include "ui/OuroborosBookCover.h"
#include "ui/OuroborosInventoryFrameR31.h"
#include "ui/OuroborosArtFit.h"
#include "imgui.h"
#include <algorithm>
#include <cmath>
namespace FUI::OuroborosPageAssets
{
    inline void Background(ImDrawList* dl,OuroborosLayout::Rect r,bool constellation)
    {
        if(Theme::IsOuroborosLayout()) {
            const float inset=4*Theme::Scale();r={r.x+inset,r.y+inset,r.w-2*inset,r.h-2*inset};
        }else {
            const auto p=OuroborosInventoryFrameR31::Inside(r.w,r.h,OuroborosInventoryFrameR31::PanelSide(r.w,r.h,Theme::Scale()));
            r={r.x+p.left,r.y+p.top,r.w-p.left-p.right,r.h-p.top-p.bottom};
        }
        const ImVec2 a(r.x,r.y),b(r.Right(),r.Bottom());
        if(!dl || r.w<=0 || r.h<=0)return;
        (void)constellation;
        
        if(Theme::IsOuroborosLayout()) {
            ImTextureID tex{};int width=0,height=0;
            if(Theme::RasterAssetInfo(OuroborosBookCover::Asset(),tex,width,height)) {
                return;
            }
        }
        Theme::RasterPanel(dl,a,b,0);
    }

    inline void Progress(ImDrawList* dl,OuroborosLayout::Rect r,float value,float scale)
    {
        const float f=std::isfinite(value)?(std::clamp)(value,0.0f,1.0f):0;
        if(Theme::IsOuroborosLayout()) {
            const float h=(std::max)(5.f*scale,r.h),y=r.y+(r.h-h)*.5f;
            dl->AddRectFilled({r.x,y},{r.Right(),y+h},IM_COL32(8,15,18,220));
            if(f>0)dl->AddRectFilled({r.x,y},{r.x+r.w*f,y+h},IM_COL32(118,192,215,230));
            Theme::RasterConceptFrame43(dl,{r.x-2*scale,y-2*scale},{r.Right()+2*scale,y+h+2*scale},.8f*scale);return;
        }
        const float h=(std::min)((std::max)(18*scale,4.4f*r.h),r.w*153.0f/314.0f),cy=r.y+r.h*.5f;
        const float left=r.x,right=r.Right(),top=cy-h*.5f;
        // Measured source: x47..2126, y284..437. Fixed endcaps prevent distortion.
        const float cap=h*157.0f/153.0f;
        const float x[]={left,left+cap,right-cap,right};
        const float u[]={47.0f/2172,204.0f/2172,1969.0f/2172,2126.0f/2172};
        const float trackLeft=left+cap*.90f,trackRight=right-cap*.90f;
        const float trackTop=top+h*52.0f/153.0f,trackBottom=top+h*105.0f/153.0f;
        const float end=trackLeft+(trackRight-trackLeft)*f;
        dl->AddRectFilled({trackLeft,trackTop},{trackRight,trackBottom},IM_COL32(12,20,24,255));
        if(f>0) {
            dl->AddRectFilledMultiColor({trackLeft,trackTop},{end,cy},
                IM_COL32(107,165,177,255),IM_COL32(131,196,208,255),IM_COL32(183,226,230,255),IM_COL32(153,208,216,255));
            dl->AddRectFilledMultiColor({trackLeft,cy},{end,trackBottom},
                IM_COL32(153,208,216,255),IM_COL32(183,226,230,255),IM_COL32(47,88,106,255),IM_COL32(42,78,91,255));
            if(f<1)dl->AddLine({end,trackTop},{end,trackBottom},IM_COL32(222,244,242,225),(std::max)(.7f,scale));
        }
        ImTextureID texture{};int width{},height{};
        if(Theme::RasterAssetInfo("ouroboros_progress_frame_v033.png",texture,width,height)) {
            for(int i=0;i<3;++i)OuroborosArtFit::Tile(u[i]*2172,284,(u[i+1]-u[i])*2172,153,
                x[i],top,x[i+1]-x[i],h,h/153,
                [&](float sx,float sy,float sw,float sh,float dx,float dy,float dw,float dh) {
                    dl->AddImage(texture,{dx,dy},{dx+dw,dy+dh},{sx/2172,sy/724},{(sx+sw)/2172,(sy+sh)/724},IM_COL32(226,230,229,255));
                });
        } else {
            dl->AddRect({trackLeft,trackTop},{trackRight,trackBottom},IM_COL32(146,153,145,210),0,0,scale);
        }
    }

    // Compact R43 control family, with click/hover ownership left to the caller.
    inline void Plaque(ImDrawList* dl,OuroborosLayout::Rect r,float scale,bool active,bool hover,bool held,float opacity)
    {
        const float press=held?2*scale:0;
        const ImVec2 lo(r.x,r.y+press),hi(r.Right(),r.Bottom()+press);
        Theme::RasterPromptPlate(dl,lo,hi,opacity);
        const int alpha=static_cast<int>(255*std::clamp(opacity,0.0f,1.0f));
        if(active||hover||held) dl->AddRectFilled(
            {r.x+r.h*.4f,r.y+r.h*.3f+press},
            {r.Right()-r.h*.4f,r.y+r.h*.72f+press},
            held?IM_COL32(0,0,0,alpha/4):active?IM_COL32(106,164,181,alpha/12):IM_COL32(220,230,219,alpha/14),r.h*.2f);

    }
}
