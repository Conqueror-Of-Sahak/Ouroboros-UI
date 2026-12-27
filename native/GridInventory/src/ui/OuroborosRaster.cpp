#include "ui/OuroborosInventoryArt.h"
#include "ui/OuroborosTypography.h"
#include "ui/OuroborosConceptArtR43.h"
#include "ui/OuroborosWireAtlas.h"
#include "ui/OuroborosMaterialSettings.h"
#include "ui/OuroborosCrystalBar.h"
#include "ui/OuroborosNavigationRules.h"
#include "ui/Theme.h"
#include "ui/OuroborosBookCover.h"
#include "ui/OuroborosHousing.h"
#include "ui/OuroborosFogMorph.h"
#include "ui/OuroborosAnimationTiming.h"
#include "ui/OuroborosControlFrameR27.h"
#include "ui/OuroborosArtFit.h"
#include "ui/OuroborosEquipmentArtR31.h"
#include "ui/OuroborosInventoryFrameR31.h"
#include "ui/OuroborosSurfaceFit.h"
#include "ui/OuroborosBookSelection.h"
#include "ui/OuroborosSurfaceSettings.h"
#include "ui/OuroborosTabWater.h"
#include "ui/UIRoot.h"
#include <algorithm>
#include <cmath>
#include <chrono>
#include <cstdio>
#include <cfloat>
#include <mutex>
#include <string>
#include <string_view>
#include <vector>

namespace FUI::Theme {
namespace {
struct PotionBurst { ImVec2 centre; float size; std::chrono::steady_clock::time_point born; };
std::mutex burstMutex;
std::vector<PotionBurst> potionBursts;
bool Patch(ImDrawList* dl,const char* name,float sx,float sy,float sw,float sh,
           ImVec2 lo,ImVec2 hi,ImU32 tint=IM_COL32_WHITE) {
    ImTextureID texture{};int width=0,height=0;
    if(!dl||hi.x<=lo.x||hi.y<=lo.y||!RasterAssetInfo(name,texture,width,height))return false;
    dl->AddImage(texture,lo,hi,
        {sx/width,sy/height},{(sx+sw)/width,(sy+sh)/height},tint);
    return true;
}
bool NordicFrame31(ImDrawList* dl,ImVec2 lo,ImVec2 hi,float side,ImU32 tint=IM_COL32_WHITE) {
    if(IsOuroborosLayout()) {
        if(!dl||hi.x<=lo.x||hi.y<=lo.y)return false;
        const float weight=(side>12.f*Scale()?2.3f:1.25f)*Scale();
        RasterConceptFrame43(dl,lo,hi,weight,tint);return true;
    }
    ImTextureID texture{};int w=0,h=0;
    if(!dl||!RasterAssetInfo(OuroborosInventoryFrameR31::Asset,texture,w,h))return false;
    return OuroborosInventoryFrameR31::Frame(lo.x,lo.y,hi.x-lo.x,hi.y-lo.y,side,
        [&](float u,float v,float uw,float vh,float x,float y,float dw,float dh,float opacity){
            const ImU32 a=static_cast<ImU32>(((tint>>IM_COL32_A_SHIFT)&255)*opacity);
            Patch(dl,OuroborosInventoryFrameR31::Asset,u,v,uw,vh,{x,y},{x+dw,y+dh},(tint&~IM_COL32_A_MASK)|(a<<IM_COL32_A_SHIFT));
        });
}
void TextureStrip(ImDrawList* dl,const char* name,ImVec2 lo,ImVec2 hi,ImU32 tint) {
    ImTextureID texture{};int w=0,h=0;
    if(!dl || hi.x<=lo.x || hi.y<=lo.y || !RasterAssetInfo(name,texture,w,h) || h<=0 || w<=0)return;
    OuroborosArtFit::Tile(0,0,float(w),float(h),lo.x,lo.y,hi.x-lo.x,hi.y-lo.y,(hi.y-lo.y)/h,
        [&](float sx,float sy,float sw,float sh,float x,float y,float dw,float dh) {
            Patch(dl,name,sx,sy,sw,sh,{x,y},{x+dw,y+dh},tint);
        });
}
void Material(ImDrawList* dl,ImVec2 lo,ImVec2 hi,ImU32 tint,
              const char* asset="ouroboros_worn_metal_face.png") {
    ImTextureID texture{};int width=0,height=0;
    if(!dl||!RasterAssetInfo(asset,texture,width,height)||width<=0||height<=0)return;
    const float tileW=192.0f*Scale(),tileH=tileW*height/width;
    for(float y=lo.y;y<hi.y;y+=tileH)for(float x=lo.x;x<hi.x;x+=tileW) {
        const float w=(std::min)(tileW,hi.x-x),h=(std::min)(tileH,hi.y-y);
        Patch(dl,asset,0,0,w/tileW*width,h/tileH*height,{x,y},{x+w,y+h},tint);
    }
}
}
bool RasterReliefFrame(ImDrawList* dl,ImVec2 lo,ImVec2 hi,float side) { return NordicFrame31(dl,lo,hi,side); }
bool RasterPanel(ImDrawList* dl,ImVec2 lo,ImVec2 hi,unsigned int key) {
    if(!dl||hi.x<=lo.x||hi.y<=lo.y)return false;
    (void)key;
    const unsigned first=static_cast<unsigned>(dl->IdxBuffer.Size);
    const OuroborosLayout::Rect r{lo.x,lo.y,hi.x-lo.x,hi.y-lo.y};
    OuroborosBookCover::Paint(dl,r,r,Scale(),static_cast<unsigned>(255*OuroborosSurfaceSettings::Opacity()),OuroborosBookCover::Kind::Material);
    OuroborosFogMorph::KeepArtwork(dl,first);
    return true;
}
namespace {
// All slices meet at the same destination coordinates. Rails are sampled
// continuously between the original corners; restarting a short strip at
// arbitrary source positions made the old frame show visible seams.
bool FrameSlices(ImDrawList* dl, ImVec2 lo, ImVec2 hi, bool main, float d,
                 ImU32 tint=IM_COL32_WHITE) {
    const char* src = main ? "ouroboros_raster_main_source.png"
                           : "ouroboros_raster_equipment_source.png";
    ImTextureID texture{}; int width=0, height=0;
    if (!dl || !RasterAssetInfo(src,texture,width,height)) return false;
    const float w=hi.x-lo.x, h=hi.y-lo.y;
    if (w<=2*d || h<=2*d) return false;
    if (!main) {
        const float x[] = {lo.x,lo.x+d,hi.x-d,hi.x};
        const float y[] = {lo.y,lo.y+d,hi.y-d,hi.y};
        constexpr float u[] = {0,120,1927,2047};
        constexpr float v[] = {0,120,362,482};
        for(int row=0;row<3;++row) for(int col=0;col<3;++col) {
            if(row==1 && col==1) continue;
            OuroborosArtFit::Tile(u[col],v[row],u[col+1]-u[col],v[row+1]-v[row],
                x[col],y[row],x[col+1]-x[col],y[row+1]-y[row],d/120.0f,
                [&](float sx,float sy,float sw,float sh,float dx,float dy,float dw,float dh) {
                    Patch(dl,src,sx,sy,sw,sh,{dx,dy},{dx+dw,dy+dh},tint);
                });
        }
    } else {
        const float scale=d/130.0f;
        const float mx=(std::min)(168.0f*scale,w-2*d);
        const float my=(std::min)(130.0f*scale,h-2*d);
        const float cx=(lo.x+hi.x)*.5f,cy=(lo.y+hi.y)*.5f;
        const float x[] = {lo.x,lo.x+d,cx-mx*.5f,cx+mx*.5f,hi.x-d,hi.x};
        const float y[] = {lo.y,lo.y+d,cy-my*.5f,cy+my*.5f,hi.y-d,hi.y};
        constexpr float u[] = {0,130,626,794,1290,1420};
        constexpr float v[] = {0,130,344,474,791,921};
        for(int row=0;row<5;++row) for(int col=0;col<5;++col) {
            if(row!=0 && row!=4 && col!=0 && col!=4) continue;
            OuroborosArtFit::Tile(u[col],v[row],u[col+1]-u[col],v[row+1]-v[row],
                x[col],y[row],x[col+1]-x[col],y[row+1]-y[row],scale,
                [&](float sx,float sy,float sw,float sh,float dx,float dy,float dw,float dh) {
                    Patch(dl,src,sx,sy,sw,sh,{dx,dy},{dx+dw,dy+dh},tint);
                });
        }
    }
    return true;
}
bool OrnatePanelFrame(ImDrawList* dl,ImVec2 lo,ImVec2 hi,bool main,float d,float side31=-1.f) {
    // Stable ownership belongs to this panel call, never to a shared atlas.
    struct KeepPanel { ImDrawList* list; unsigned first; ~KeepPanel(){OuroborosFogMorph::KeepArtwork(list,first);} };
    KeepPanel keep{dl,dl?static_cast<unsigned>(dl->IdxBuffer.Size):0};
    if(NordicFrame31(dl,lo,hi,side31>0?side31:OuroborosInventoryFrameR31::PanelSide(hi.x-lo.x,hi.y-lo.y,Scale())))return true;
    ImTextureID housing{};int hw=0,hh=0;
    if(dl && RasterAssetInfo(OuroborosFrameR25::Asset,housing,hw,hh)) {
        // R25 shares exact source samples with the Scaleform and web frames.
        return OuroborosHousing::Frame(lo.x,lo.y,hi.x-lo.x,hi.y-lo.y,
            OuroborosHousing::PauseCap1865*Scale(),
            [&](const char* name,float sx,float sy,float sw,float sh,float x,float y,float w,float h) {
                Patch(dl,name,sx,sy,sw,sh,{x,y},{x+w,y+h});
            });
    }

    if(!dl||hi.x<=lo.x||hi.y<=lo.y||d<=0)return false;
    ImTextureID rail{};int railWidth=0,railHeight=0;
    if(!RasterAssetInfo("ouroboros_vine_rail.png",rail,railWidth,railHeight)||
       railWidth<=0||railHeight<=0)
        return FrameSlices(dl,lo,hi,main,d);
    // Keep the authored corner geometry and the existing content margins.
    // These are the measured centres of the old straight rails, in source
    // pixels, so the replacement vine carving lands directly in each clasp.
    const float s=d/(main?130.0f:120.0f);
    // Fix30: halve only the material rails. Content bounds and input stay fixed.
    const float t=(std::min)(14.0f*Scale(),28.0f*s)*.5f,half=t*.5f;
    const float x0=lo.x+(main?32.5f:40.0f)*s;
    const float x1=hi.x-(main?32.5f:38.5f)*s;
    const float y0=lo.y+(main?44.0f:34.0f)*s;
    const float y1=hi.y-(main?44.5f:35.5f)*s;
    if(t<=0||x1-x0<=t||y1-y0<=t)return false;
    // Only the narrow frame channel is opaque. The panel's existing fill,
    // transparency and hit area stay with their original owners. Overlapping
    // runs give the corner clasps a continuous backing with no open seams.
    const ImU32 channel=MaterialAccent(IM_COL32(22,4,8,255),IM_COL32(10,14,19,255));
    dl->AddRectFilled({x0-half,y0-half},{x1+half,y0+half},channel);
    dl->AddRectFilled({x0-half,y1-half},{x1+half,y1+half},channel);
    dl->AddRectFilled({x0-half,y0-half},{x0+half,y1+half},channel);
    dl->AddRectFilled({x1-half,y0-half},{x1+half,y1+half},channel);
    const float bevel=(std::min)(Scale(),t*.09f);
    dl->AddRect({x0-half,y0-half},{x1+half,y1+half},
                IM_COL32(175,162,160,255),0,0,bevel);
    dl->AddRect({x0+half,y0+half},{x1-half,y1-half},
                IM_COL32(10,2,5,255),0,0,bevel);
    // RasterRail keeps the original 580:109 vine aspect and crops the last
    // tile, rather than stretching one low-resolution strip across a panel.
    RasterRail(dl,{x0-half,y0},{x1+half,y0},t,"ouroboros_vine_rail.png");
    RasterRail(dl,{x0-half,y1},{x1+half,y1},t,"ouroboros_vine_rail.png");
    RasterRail(dl,{x0,y0-half},{x0,y1+half},t,"ouroboros_vine_rail.png");
    RasterRail(dl,{x1,y0-half},{x1,y1+half},t,"ouroboros_vine_rail.png");
    const char* src=main?"ouroboros_raster_main_source.png"
                        :"ouroboros_raster_equipment_source.png";
    ImTextureID corners{};int width=0,height=0;
    if(RasterAssetInfo(src,corners,width,height)&&width>0&&height>0){
        const float cap=main?130.0f:120.0f;
        // Slim caps around the original rail intersections, preserving joins.
        const auto slimCap=[&](float u,float v,ImVec2 a,ImVec2 b,ImVec2 pivot){
            constexpr float factor=.65f;
            a={pivot.x+(a.x-pivot.x)*factor,pivot.y+(a.y-pivot.y)*factor};
            b={pivot.x+(b.x-pivot.x)*factor,pivot.y+(b.y-pivot.y)*factor};
            Patch(dl,src,u,v,cap,cap,a,b);
        };
        slimCap(0,0,lo,{lo.x+d,lo.y+d},{x0,y0});
        slimCap(width-cap,0,{hi.x-d,lo.y},{hi.x,lo.y+d},{x1,y0});
        slimCap(0,height-cap,{lo.x,hi.y-d},{lo.x+d,hi.y},{x0,y1});
        slimCap(width-cap,height-cap,{hi.x-d,hi.y-d},hi,{x1,y1});
    }
    return true;
}
void ContentFrame(ImDrawList* dl,ImVec2 lo,ImVec2 hi,bool main,float corner) {
    if(!dl || hi.x<=lo.x || hi.y<=lo.y) return;
    if(IsOuroborosLayout()) {
        const unsigned first=static_cast<unsigned>(dl->IdxBuffer.Size);const float pad=3*Scale();
        RasterConceptFrame43(dl,{lo.x-pad,lo.y-pad},{hi.x+pad,hi.y+pad},(main?2.3f:1.25f)*Scale());
        OuroborosFogMorph::KeepArtwork(dl,first);return;
    }
    const float d=(std::min)({corner*1.5f*Scale(),(hi.x-lo.x)*.25f,(hi.y-lo.y)*.25f});
    // The fixed housing is fitted around the exact content rectangle.
    // Its inner lip overlaps the backing without an exposed outer rectangle.
    const float side=OuroborosInventoryFrameR31::PanelSide(hi.x-lo.x,hi.y-lo.y,Scale());
    const auto pad=OuroborosInventoryFrameR31::Inside(hi.x-lo.x+side*2,hi.y-lo.y+side*2,side);
    struct Box31 {float x,y,w,h;}; const Box31 outer{lo.x-pad.left,lo.y-pad.top,hi.x-lo.x+pad.left+pad.right,hi.y-lo.y+pad.top+pad.bottom};
    const ImVec2 outer0(outer.x,outer.y),outer1(outer.x+outer.w,outer.y+outer.h);
    OrnatePanelFrame(dl,outer0,outer1,main,d,side);
}
}
bool RasterFrame(ImDrawList* dl,ImVec2 lo,ImVec2 hi,bool main,bool equipment) {
    const float d=(std::min)({(main?63.0f:equipment?72.0f:51.0f)*Scale(),
                             (hi.x-lo.x)/3.0f,(hi.y-lo.y)/3.0f});
    return OrnatePanelFrame(dl,lo,hi,main,d);
}
void RasterContentFrame(ImDrawList* dl,ImVec2 lo,ImVec2 hi,bool main,bool equipment) {
    ContentFrame(dl,lo,hi,main,main?42.0f:equipment?48.0f:34.0f);
}
void RasterRail(ImDrawList* dl,ImVec2 from,ImVec2 to,float thickness,const char* asset,ImU32 tint) {
    if(!dl)return;
    if(IsOuroborosLayout()) {
        const ImU32 alpha=(tint>>IM_COL32_A_SHIFT)&255;
        dl->AddLine(from,to,IM_COL32(155,166,168,alpha),(std::max)(.65f,.8f*Scale()));return;
    }
    ImTextureID texture{};int width=0,height=0;
    if(!RasterAssetInfo(asset,texture,width,height))return;
    const bool vertical=std::fabs(to.y-from.y)>std::fabs(to.x-from.x);
    const float length=vertical?to.y-from.y:to.x-from.x;
    const float step=(std::max)(1.0f,thickness*width/(std::max)(1,height));
    for(float p=0;p<length;p+=step){const float n=(std::min)(step,length-p),u=n/step;
        if(vertical)dl->AddImageQuad(texture,
            {from.x+thickness*.5f,from.y+p},{from.x+thickness*.5f,from.y+p+n},
            {from.x-thickness*.5f,from.y+p+n},{from.x-thickness*.5f,from.y+p},
            {0,0},{u,0},{u,1},{0,1},tint);
        else Patch(dl,asset,0,0,width*u,height,{from.x+p,from.y-thickness*.5f},
                   {from.x+p+n,from.y+thickness*.5f},tint);
    }
}
void RasterBar(ImDrawList* dl,ImVec2 lo,ImVec2 hi,float progress) {
    if(IsOuroborosLayout()) {
        if(!dl||hi.x<=lo.x||hi.y<=lo.y)return;
        const float pad=2*Scale();
        if(progress>=0)OuroborosCrystalBar::Draw(dl,{lo.x+pad,lo.y+pad},{hi.x-pad,hi.y-pad},std::clamp(progress,0.f,1.f),IM_COL32(177,212,234,255),OuroborosCrystalBar::Material::Experience);
        RasterConceptFrame43(dl,lo,hi,.9f*Scale());return;
    }
    const float w=hi.x-lo.x,boxH=hi.y-lo.y;if(w<=0||boxH<=0)return;
    const float h=(std::min)(boxH,w*124.0f/280.0f);
    lo.y+=(boxH-h)*.5f;hi.y=lo.y+h;
    if(progress>=0){
        const float s=h/124.0f;
        const ImVec2 f0(lo.x+100*s,lo.y+41*s),f1(hi.x-100*s,hi.y-41*s);
        const float fraction=(std::clamp)(progress,0.0f,1.0f);
        TextureStrip(dl,"ouroboros_pearl_blue_fill.png",f0,f1,IM_COL32(40,40,40,255));
        if(fraction>0)TextureStrip(dl,"ouroboros_pearl_blue_fill.png",f0,{f0.x+(f1.x-f0.x)*fraction,f1.y},IM_COL32(255,38,43,255));
    }
    const float s=h/124.0f,cap=140.0f*s;
    Patch(dl,"ouroboros_raster_bar_source.png",0,0,140,124,lo,{lo.x+cap,hi.y});
    Patch(dl,"ouroboros_raster_bar_source.png",1868,0,140,124,{hi.x-cap,lo.y},hi);
    for(float x=lo.x+cap;x<hi.x-cap-.001f;){const float n=(std::min)(500.0f*s,hi.x-cap-x);Patch(dl,"ouroboros_raster_bar_source.png",300,0,n/s,124,{x,lo.y},{x+n,hi.y});x+=n;}
}
void RasterLevelBar(ImDrawList* dl,ImVec2 lo,ImVec2 hi,float progress,float scale,
                    float currentXP,float requiredXP) {
    if(!dl||hi.x<=lo.x||hi.y<=lo.y)return;
    if(IsOuroborosLayout()) {
        const float pad=2*scale,fraction=std::isfinite(progress)?std::clamp(progress,0.f,1.f):0.f;
        OuroborosCrystalBar::Draw(dl,{lo.x+pad,lo.y+pad},{hi.x-pad,hi.y-pad},fraction,IM_COL32(177,212,234,255),OuroborosCrystalBar::Material::Experience);
        RasterConceptFrame43(dl,lo,hi,1.0f*scale);
        char label[80];
        if(currentXP>=0&&requiredXP>0)std::snprintf(label,sizeof(label),"%.0f / %.0f",currentXP,requiredXP);
        else std::snprintf(label,sizeof(label),"%u%%",static_cast<unsigned>(std::lround(fraction*100)));
        auto* font=UIRoot::ReferenceFont();const float px=SnapAbs(13*scale);
        const auto size=font->CalcTextSizeA(px,FLT_MAX,0,label);
        dl->PushClipRect(lo,hi,true);dl->AddText(font,px,{(lo.x+hi.x-size.x)*.5f,(lo.y+hi.y-size.y)*.5f},IM_COL32(232,230,223,255),label);dl->PopClipRect();return;
    }
    // Retain the authored cavity and XP owner; share the blue-silver menu gem.
    const float barScale=(hi.y-lo.y)/124.0f;
    const ImVec2 fill0(lo.x+100*barScale,lo.y+41*barScale);
    const ImVec2 fill1(hi.x-100*barScale,hi.y-41*barScale);
    const float fraction=std::isfinite(progress)?(std::clamp)(progress,0.0f,1.0f):0.0f;
    if(fill1.x>fill0.x&&fill1.y>fill0.y)
        OuroborosCrystalBar::Draw(dl,fill0,fill1,fraction,IM_COL32(177,212,234,255),
                                  OuroborosCrystalBar::Material::Experience);
    // Fix24: use the HUD/loading meter's actual frame recipe, rather than
    // adding tiny carvings to the old pointed bar. Scale its 20px frame and
    // 12px cavity uniformly around the unchanged inventory fill. Its 4px
    // carved rails and 8px leaf terminals therefore keep the same proportions
    // at both inventory sizes, entirely inside the existing layout bounds.
    const float unit=(fill1.y-fill0.y)/12.0f;
    const float rail=4.0f*unit,terminal=8.0f*unit;
    const ImVec2 frame0(fill0.x-terminal,fill0.y-rail);
    const ImVec2 frame1(fill1.x+terminal,fill1.y+rail);
    const float corner=(std::min)((frame1.x-frame0.x)/3.0f,(frame1.y-frame0.y)/3.0f);
    FrameSlices(dl,frame0,frame1,false,corner);
    RasterRail(dl,{fill0.x,frame0.y+rail*.5f},{fill1.x,frame0.y+rail*.5f},rail,"ouroboros_vine_rail.png");
    RasterRail(dl,{fill0.x,fill1.y+rail*.5f},{fill1.x,fill1.y+rail*.5f},rail,"ouroboros_vine_rail.png");
    ImTextureID leaf{};int leafWidth=0,leafHeight=0;
    if(RasterAssetInfo("ouroboros_grape_leaf_centre.png",leaf,leafWidth,leafHeight)&&
       leafWidth>0&&leafHeight>0){
        const float h=terminal*leafWidth/leafHeight,cy=(lo.y+hi.y)*.5f;
        // The same +/-90 degree terminals as Art.level_frame. Their stems
        // overlap the upper/lower rails; their native aspect stays intact.
        dl->AddImageQuad(leaf,
            {frame0.x,cy+h*.5f},{frame0.x,cy-h*.5f},
            {fill0.x,cy-h*.5f},{fill0.x,cy+h*.5f},
            {0,0},{1,0},{1,1},{0,1},IM_COL32_WHITE);
        dl->AddImageQuad(leaf,
            {frame1.x,cy-h*.5f},{frame1.x,cy+h*.5f},
            {fill1.x,cy+h*.5f},{fill1.x,cy-h*.5f},
            {0,0},{1,0},{1,1},{0,1},IM_COL32_WHITE);
    }
    // Show the actual current/required XP from the same player data as the
    // fill. Banked XP can exceed the threshold; only the fill is clamped.
    char label[96];
    if(std::isfinite(currentXP)&&currentXP>=0&&std::isfinite(requiredXP)&&requiredXP>0)
        std::snprintf(label,sizeof(label),"%.0f/%.0f",std::floor(currentXP+.5),std::floor(requiredXP+.5));
    else
        std::snprintf(label,sizeof(label),"%u%%",static_cast<unsigned>(std::lround(fraction*100.0f)));
    float fontPx=SnapAbs((hi.y-lo.y)*.375f);
    ImGui::PushFont(UIRoot::ReadableFont(),fontPx);
    ImVec2 labelSize=TrackedSize(label,fontPx,0.0f);
    const float textRoom=(std::max)(1.0f,fill1.x-fill0.x-4.0f*scale);
    if(labelSize.x>textRoom){
        fontPx=(std::max)(1.0f,std::floor(fontPx*textRoom/labelSize.x));
        labelSize=TrackedSize(label,fontPx,0.0f);
    }
    TextOutlined(dl,{(lo.x+hi.x-labelSize.x)*.5f,(lo.y+hi.y-labelSize.y)*.5f},
                 IM_COL32(255,244,228,255),label,fontPx,0.0f);
    ImGui::PopFont();
}
void RasterPanelJoint(ImDrawList* dl,ImVec2 lo,ImVec2 hi) {
    if(!dl)return;
    if(IsOuroborosLayout()){RasterRail(dl,{lo.x,(lo.y+hi.y)*.5f},{hi.x,(lo.y+hi.y)*.5f},Scale());return;}
    const float h=hi.y-lo.y,cap=h*128.0f/320.0f,mid=(lo.y+hi.y)*.5f;
    if(h<=0||hi.x-lo.x<cap*2)return;
    RasterRail(dl,{lo.x+cap*.5f,mid},{hi.x-cap*.5f,mid},h/6.0f);
    Patch(dl,"ouroboros_panel_joint_bracket.png",0,0,128,320,lo,{lo.x+cap,hi.y});
    Patch(dl,"ouroboros_panel_joint_bracket.png",0,0,128,320,{hi.x-cap,lo.y},hi);
}
void RasterSlot(ImDrawList* dl,ImVec2 lo,ImVec2 hi,bool occupied,bool round) {
    if(!dl)return;
    if(IsOuroborosLayout()) {
        if(round) {
            const float radius=(std::min)(hi.x-lo.x,hi.y-lo.y)*.48f;
            dl->AddCircle({(lo.x+hi.x)*.5f,(lo.y+hi.y)*.5f},radius,IM_COL32(176,188,191,225),64,(std::max)(.7f,1.0f*Scale()));
        }else RasterConceptFrame43(dl,lo,hi,1.25f*Scale());
        return;
    }
    (void)occupied; // Both empty and occupied equipment wells have depth.
    if(round){
        const float d=(std::min)(hi.x-lo.x,hi.y-lo.y),cx=(lo.x+hi.x)*.5f,cy=(lo.y+hi.y)*.5f;
        ImTextureID texture{};int width=0,height=0;
        if(RasterAssetInfo("ouroboros_worn_metal_face.png",texture,width,height))
            dl->AddImageRounded(texture,{cx-d*.44f,cy-d*.44f},{cx+d*.44f,cy+d*.44f},{0,0},{1,1},IM_COL32(153,153,153,255),d*.44f);
        if(RasterAssetInfo("ouroboros_socket_vignette.png",texture,width,height))
            dl->AddImageRounded(texture,{cx-d*.44f,cy-d*.44f},{cx+d*.44f,cy+d*.44f},{0,0},{1,1},IM_COL32_WHITE,d*.44f);
        const float s=(std::min)((hi.x-lo.x)/300.0f,(hi.y-lo.y)/293.0f);
        Patch(dl,"ouroboros_compass_dial_frame.png",0,0,300,293,{cx-150*s,cy-146.5f*s},{cx+150*s,cy+146.5f*s});
        return;
    }
    const float inset=3.0f*Scale();
    const ImVec2 well0(lo.x+inset,lo.y+inset),well1(hi.x-inset,hi.y-inset);
    // Let the single equipment medallion remain visible through the individual
    // wells. A restrained smoke glaze adds item contrast without cutting the
    // knotwork into a stack of repeated metal-texture tiles.
    dl->AddRectFilled(well0,well1,IM_COL32(3,7,8,58));
    Patch(dl,"ouroboros_socket_vignette.png",0,0,128,128,well0,well1);
    const float t=6.0f*Scale();
    RasterRail(dl,{lo.x,lo.y+t/2},{hi.x,lo.y+t/2},t);
    RasterRail(dl,{lo.x,hi.y-t/2},{hi.x,hi.y-t/2},t);
    RasterRail(dl,{lo.x+t/2,lo.y},{lo.x+t/2,hi.y},t);
    RasterRail(dl,{hi.x-t/2,lo.y},{hi.x-t/2,hi.y},t);
}
void RasterEquipmentSlot(ImDrawList* dl,ImVec2 lo,ImVec2 hi,bool occupied,bool round,unsigned char frameAlpha) {
    if(!dl||hi.x<=lo.x||hi.y<=lo.y)return;
    if(IsOuroborosLayout()) {
        if(round) {
            const float radius=(std::min)(hi.x-lo.x,hi.y-lo.y)*.48f;
            dl->AddCircle({(lo.x+hi.x)*.5f,(lo.y+hi.y)*.5f},radius,IM_COL32(194,199,198,frameAlpha),64,(std::max)(.7f,1.0f*Scale()));
        }else RasterConceptFrame43(dl,lo,hi,1.25f*Scale(),IM_COL32(194,199,198,frameAlpha));
        return;
    }
    (void)occupied;
    // The equipment well uses the surrounding panel's authored corners and
    // continuous rails. Only these frames are 20% darker; shared spell seals,
    // item colours, status markers and the HUD retain their original tint.
    const ImU32 frameTint=IM_COL32(204,204,204,frameAlpha);
    ImTextureID texture{};int width=0,height=0;
    if(round){
        const float d=(std::min)(hi.x-lo.x,hi.y-lo.y);
        const float cx=(lo.x+hi.x)*.5f,cy=(lo.y+hi.y)*.5f;
        const ImVec2 well0(cx-d*.44f,cy-d*.44f),well1(cx+d*.44f,cy+d*.44f);
        if(RasterAssetInfo("ouroboros_worn_metal_face.png",texture,width,height))
            dl->AddImageRounded(texture,well0,well1,{0,0},{1,1},IM_COL32(153,153,153,255),d*.44f);
        if(RasterAssetInfo("ouroboros_socket_vignette.png",texture,width,height))
            dl->AddImageRounded(texture,well0,well1,{0,0},{1,1},IM_COL32_WHITE,d*.44f);
        if(RasterAssetInfo("ouroboros_compass_dial_frame.png",texture,width,height)&&width>0&&height>0){
            const float s=(std::min)((hi.x-lo.x)/width,(hi.y-lo.y)/height);
            dl->AddImage(texture,{cx-width*s*.5f,cy-height*s*.5f},
                         {cx+width*s*.5f,cy+height*s*.5f},{0,0},{1,1},frameTint);
        }
        return;
    }
    const float inset=(std::min)(3.0f*Scale(),(std::min)(hi.x-lo.x,hi.y-lo.y)*.12f);
    const ImVec2 well0(lo.x+inset,lo.y+inset),well1(hi.x-inset,hi.y-inset);
    dl->AddRectFilled(well0,well1,IM_COL32(3,7,8,58));
    if(RasterAssetInfo("ouroboros_socket_vignette.png",texture,width,height))
        dl->AddImage(texture,well0,well1,{0,0},{1,1},IM_COL32_WHITE);
    if(NordicFrame31(dl,lo,hi,OuroborosInventoryFrameR31::ControlSide(hi.x-lo.x,hi.y-lo.y,Scale()),frameTint))return;
    const float corner=(std::min)({12.0f*Scale(),(hi.x-lo.x)*.23f,(hi.y-lo.y)*.23f});
    OuroborosHousing::Frame(lo.x,lo.y,hi.x-lo.x,hi.y-lo.y,corner,
        [&](const char* name,float sx,float sy,float sw,float sh,float x,float y,float w,float h) {
            Patch(dl,name,sx,sy,sw,sh,{x,y},{x+w,y+h},frameTint);
        });
}
namespace {
void ControlHalo(ImDrawList* dl,ImVec2 lo,ImVec2 hi,float strength,bool tabGlow=false) {
 if(!dl||strength<=.001f)return;
 const float h=hi.y-lo.y,w=(std::min)(hi.x-lo.x,h*3.6f),cx=(lo.x+hi.x)*.5f,spread=(std::min)(6.0f*Scale(),h*.17f);
 // Only horizontal feathered light. The outer 10% at either end is dark.
 for(int edge=0;edge<2;++edge){const float cy=edge?hi.y+h*.06f:lo.y-h*.06f;
  for(int band=8;band>=1;--band){const float d=spread*band/8.f;
   for(int segment=0;segment<12;++segment){
    const float a=segment/12.f,b=(segment+1)/12.f;
    // R29: blend the original silver light 15% toward ice blue (#409FFF).
    const float alpha=9.f*strength*(tabGlow?1.2f:1.f)*(1-band/10.f);
    const auto color=[&](float t){return IM_COL32(tabGlow?182:203,tabGlow?207:216,tabGlow?233:229,int(alpha*std::sin(3.14159265f*t)));};
    dl->AddRectFilledMultiColor({cx-w*.4f+w*.8f*a,cy-d},{cx-w*.4f+w*.8f*b,cy+d},color(a),color(b),color(b),color(a));
   }
  }
 }
}
bool ControlInterior(ImDrawList* dl,ImVec2 lo,ImVec2 hi) {
    const OuroborosLayout::Rect r{lo.x,lo.y,hi.x-lo.x,hi.y-lo.y};
    return OuroborosBookCover::Paint(dl,r,r,Scale(),255,OuroborosBookCover::Kind::Material);
}
bool PlaqueSlices(ImDrawList* dl,ImVec2 lo,ImVec2 hi,ImU32 tint) {
    const float w=hi.x-lo.x,h=hi.y-lo.y;
    if(!dl||w<=0||h<=0)return false;
    ImTextureID texture{};int width=0,height=0;
    const float fit=(std::min)(w,h*3.6f),x=(w-fit)*.5f;
    const float side=OuroborosInventoryFrameR31::ControlSide(fit,h,Scale());
    const auto pad=OuroborosInventoryFrameR31::Inside(fit,h,side);
    ControlInterior(dl,{lo.x+x+pad.left,lo.y+pad.top},{hi.x-x-pad.right,hi.y-pad.bottom});
    if(!NordicFrame31(dl,{lo.x+x,lo.y},{hi.x-x,hi.y},side,tint))return false;
    return true;
}
}
void RasterPlaque(ImDrawList* dl,ImVec2 lo,ImVec2 hi,bool active,bool hovered,
                  bool pressed) {
    if(!dl||hi.x<=lo.x||hi.y<=lo.y)return;
    if(IsOuroborosLayout()) {
        const int alpha=static_cast<int>(255*ImGui::GetStyle().Alpha);
        if(active||hovered||pressed)dl->AddRectFilled(lo,hi,pressed?IM_COL32(0,0,0,alpha/4):IM_COL32(106,164,181,active?alpha/12:alpha/20));
        RasterConceptFrame43(dl,lo,hi,1.25f*Scale(),IM_COL32(active||hovered?218:188,active||hovered?227:198,active||hovered?228:201,alpha));
        if(active||hovered)dl->AddLine({lo.x+12*Scale(),hi.y-2*Scale()},{hi.x-12*Scale(),hi.y-2*Scale()},IM_COL32(152,211,227,alpha),(std::max)(.7f,.9f*Scale()));
        return;
    }
    if(active||hovered){
        const ImVec2 grow((hi.x-lo.x)*.04f,(hi.y-lo.y)*.04f);
        lo.x-=grow.x;lo.y-=grow.y;hi.x+=grow.x;hi.y+=grow.y;
    }
    const float s=Scale();
    const ImVec2 face0(lo.x+13.0f*s,lo.y+8.0f*s);
    const ImVec2 face1(hi.x-13.0f*s,hi.y-8.0f*s);
    ImTextureID texture{};int width=0,height=0;
    ControlHalo(dl,lo,hi,active?1.f:hovered?.65f:0.f);
    const int shade=255;
    if(PlaqueSlices(dl,lo,hi,IM_COL32(shade,shade,shade,255))) {
        // State overlays below retain their original bounds and strengths.
    }else if(RasterAssetInfo("ouroboros_tab_face_v023.png",texture,width,height)&&
              width>0&&height>0&&face1.x>face0.x&&face1.y>face0.y) {
        dl->AddImageRounded(texture,face0,face1,{0,0},{1,1},
                            IM_COL32(205,205,205,255),3.0f*s);
    }else{
        dl->AddRectFilled(face0,face1,IM_COL32(22,31,31,245),3.0f*s);
    }
    if(active)
        dl->AddRectFilled(face0,face1,MaterialAccent(IM_COL32(118,33,50,65),IM_COL32(147,165,183,65)),(hi.y-lo.y)*.34f);
    else if(hovered&&!pressed)
        dl->AddRectFilled(face0,face1,IM_COL32(220,230,219,18),(hi.y-lo.y)*.34f);
    if(pressed){
        dl->AddRectFilled(face0,face1,IM_COL32(0,0,0,62),(hi.y-lo.y)*.34f);
        dl->AddLine({face0.x+4*s,face0.y+1*s},{face1.x-4*s,face0.y+1*s},
                    IM_COL32(0,0,0,190),2.0f*s);
    }
    // PlaqueSlices already draws the one state-dependent perimeter.
}
void RasterActionPlate(ImDrawList* dl,ImVec2 lo,ImVec2 hi,bool hovered,bool held) {
    if(!dl||hi.x<=lo.x||hi.y<=lo.y)return;
    if(IsOuroborosLayout()){RasterPlaque(dl,lo,hi,false,hovered,held);return;}
    const float s=Scale();
    if(hovered&&!held){const float dx=(hi.x-lo.x)*.02f;lo.x-=dx;hi.x+=dx;lo.y-=1.5f*s;hi.y+=1.5f*s;}
    ControlHalo(dl,lo,hi,hovered?.65f:0.f);
    ControlInterior(dl,{lo.x+4*s,lo.y+4*s},{hi.x-4*s,hi.y-4*s});
    NordicFrame31(dl,lo,hi,4*s,IM_COL32_WHITE);
    if(held)dl->AddRectFilled({lo.x+4*s,lo.y+4*s},{hi.x-4*s,hi.y-4*s},IM_COL32(0,0,0,65));
}
bool RasterPromptPlate(ImDrawList* dl,ImVec2 lo,ImVec2 hi,float alpha) {
    const ImU32 colour=IM_COL32(255,255,255,static_cast<int>(255*(std::clamp)(alpha,0.0f,1.0f)));
    if(IsOuroborosLayout()) {
        if(!dl||hi.x<=lo.x||hi.y<=lo.y)return false;
        RasterConceptFrame43(dl,lo,hi,1.25f*Scale(),colour);return true;
    }
    return PlaqueSlices(dl,lo,hi,colour);
}
namespace {
void PaintedIconIntoMist(ImDrawList* dl,ImTextureID texture,ImVec2 lo,ImVec2 hi,float contact,float s,int shade) {
    const float split=(std::clamp)(contact-3*s,lo.y,hi.y);
    const float end=(std::clamp)(contact+2*s,split,hi.y);
    const float v=(split-lo.y)/(hi.y-lo.y),vEnd=(end-lo.y)/(hi.y-lo.y);
    const auto colour=IM_COL32(shade,shade,shade,255);
    dl->AddImage(texture,lo,{hi.x,split},{0,0},{1,v},colour);
    const int first=dl->VtxBuffer.Size;
    dl->AddImage(texture,{lo.x,split},{hi.x,end},{0,v},{1,vEnd},colour);
    for(int i=first;i<dl->VtxBuffer.Size;++i)
        if(dl->VtxBuffer[i].pos.y>split)dl->VtxBuffer[i].col&=~IM_COL32_A_MASK;
}
// Clip each water quad around the label only. Pool/mist can cross plate edges
// and neighbouring artwork; a label never receives water over its letters.
void WaterQuad(ImDrawList* dl,ImTextureID texture,ImVec2 a,ImVec2 b,ImVec2 uv0,ImVec2 uv1,ImU32 colour,ImVec2 text0,ImVec2 text1) {
    if(b.x<=a.x||b.y<=a.y)return;
    if(b.x<=text0.x||a.x>=text1.x||b.y<=text0.y||a.y>=text1.y){dl->AddImage(texture,a,b,uv0,uv1,colour);return;}
    auto part=[&](float x0,float y0,float x1,float y1){
        x0=(std::max)(x0,a.x);y0=(std::max)(y0,a.y);x1=(std::min)(x1,b.x);y1=(std::min)(y1,b.y);
        if(x1<=x0||y1<=y0)return;
        auto uv=[&](float x,float y){return ImVec2(uv0.x+(uv1.x-uv0.x)*(x-a.x)/(b.x-a.x),uv0.y+(uv1.y-uv0.y)*(y-a.y)/(b.y-a.y));};
        dl->AddImage(texture,{x0,y0},{x1,y1},uv(x0,y0),uv(x1,y1),colour);
    };
    part(a.x,a.y,b.x,text0.y);part(a.x,text1.y,b.x,b.y);
    part(a.x,text0.y,text0.x,text1.y);part(text1.x,text0.y,b.x,text1.y);
}
void PaintedTabMist(ImDrawList* dl,const char* name,float cx,float contact,float width,ImVec2 text0,ImVec2 text1,bool active) {
    ImTextureID texture{};int w=0,h=0;
    if(!RasterAssetInfo("ouroboros_tab_mist_v062.png",texture,w,h)||w<=0||h<=0)return;
    const float height=width*h/w,y=contact-height*.626f;
    auto quad=[&](ImVec2 a,ImVec2 b,ImVec2 u,ImVec2 v,ImU32 c=IM_COL32_WHITE){WaterQuad(dl,texture,a,b,u,v,c,text0,text1);};
    static std::array<OuroborosTabWater::Selection,OuroborosTabWater::Assets.size()> waterStates{};
    const auto* profile=OuroborosTabWater::Find(name);
    const auto index=profile?std::size_t(profile-OuroborosTabWater::Assets.data()):0;
    const float activity=waterStates[index].Update(active,OuroborosAnimationTiming::InventoryClock(ImGui::GetTime()));
    // The painted pool itself moves gently; the hand stays planted at its centre.
    quad({cx-width*.5f,y},{cx+width*.5f,y+height*.56f},{0,0},{1,.56f});
    for(int row=0;row<8;++row){
        const float v0=.56f+row*.055f,v1=v0+.055f;
        const float wave=std::sin(float(OuroborosAnimationTiming::InventoryClock(ImGui::GetTime()))*1.35f+row*.42f)*activity;
        const float spread=1.f+.018f*wave,shift=.006f*width*wave;
        quad({cx-width*.5f*spread+shift,y+v0*height},{cx+width*.5f*spread+shift,y+v1*height},{0,v0},{1,v1});
    }
    static const bool animate=GetPrivateProfileIntA("Tabs","AnimateSelected",1,".\\Data\\SKSE\\Plugins\\OuroborosTabMotion.ini")!=0;
    if(activity<=.001f||!animate)return;
    for(int layer=0;layer<3;++layer) {
        const float phase=OuroborosTabWater::Phase(OuroborosAnimationTiming::InventoryClock(ImGui::GetTime())*1.25+layer*2.0,0),scale=.88f+.40f*phase;
        const float rw=width*scale,rh=height*scale,ry=contact-height*.073f-rh*.626f+phase*height*.055f;
        constexpr float ys[]={.56f,.60f,.64f,.76f,.82f,.86f};
        constexpr float alpha[]={.3f,.85f,1.f,.8f,.3f};
        for(int i=0;i<5;++i) {
            const auto c=IM_COL32(255,255,255,int(255*activity*alpha[i]*OuroborosTabWater::RippleAlpha(phase)));
            quad({cx-rw*.5f,ry+ys[i]*rh},{cx+rw*.5f,ry+ys[i+1]*rh},{0,ys[i]},{1,ys[i+1]},c);
            quad({cx-rw*.5f,ry+ys[i]*rh},{cx+rw*.5f,ry+ys[i+1]*rh},{0,ys[i]},{1,ys[i+1]},c);
        }
        // Irregular, broken silver strokes sit on the painted foreground arcs.
        // They make expansion legible against black without an unrelated glow.
        ImVec2 points[49];const float cy=contact+height*(.007f+.055f*phase);
        for(int j=0;j<49;++j){const float t=3.14159265f*(.04f+.92f*j/48.f);
            points[j]={cx+std::cos(t)*rw*.43f*(1+.012f*std::sin(t*9)),cy+std::sin(t)*height*(.065f+.10f*phase)};}
        const auto colour=IM_COL32(166,189,194,int(112*activity*OuroborosTabWater::RippleAlpha(phase)));
        const auto display=ImGui::GetIO().DisplaySize;
        const ImVec4 clips[]={{0,0,display.x,text0.y},{0,text1.y,display.x,display.y},
            {0,text0.y,text0.x,text1.y},{text1.x,text0.y,display.x,text1.y}};
        for(const auto& r:clips)if(r.z>r.x&&r.w>r.y){dl->PushClipRect({r.x,r.y},{r.z,r.w},true);dl->AddPolyline(points,49,colour,0,(std::max)(.7f,width/110.f));dl->PopClipRect();}
    }
    constexpr float xs[2][5]={{0,.44f,.48f,.52f,.56f},{.44f,.48f,.52f,.56f,1}};
    constexpr float xa[2][4]={{1,.8f,.5f,.2f},{.2f,.5f,.8f,1}};
    constexpr float ys[]={0,.48f,.52f,.56f,.60f,.64f};
    constexpr float ya[]={1,.875f,.625f,.375f,.125f};
    for(int layer=0;layer<2;++layer){
        const auto mist=OuroborosTabWater::RisingMist(OuroborosAnimationTiming::InventoryClock(ImGui::GetTime()),layer);const float top=y-height*mist.rise;
        for(int row=0;row<5;++row)for(int col=0;col<4;++col)
            quad({cx-width*.5f+xs[layer][col]*width,top+ys[row]*height},
                 {cx-width*.5f+xs[layer][col+1]*width,top+ys[row+1]*height},
                 {xs[layer][col],ys[row]},{xs[layer][col+1],ys[row+1]},
                 IM_COL32(255,255,255,int(255*activity*mist.alpha*xa[layer][col]*ya[row])));
    }
}
void ContactIcon(ImDrawList* dl,const char* name,float cx,float contact,float maxW,float maxH,float top,float s,bool active,bool held) {
    ImTextureID texture{};int w=0,h=0;const auto* art=OuroborosTabWater::Find(name);
    if(!art||!RasterAssetInfo(name,texture,w,h))return;
    static std::array<OuroborosTabWater::Selection,OuroborosTabWater::Assets.size()> states{};
    const auto index=static_cast<std::size_t>(art-OuroborosTabWater::Assets.data());
    const float selected=states[index].Update(active,OuroborosAnimationTiming::InventoryClock(ImGui::GetTime()));
    const auto p=OuroborosTabWater::Pop(OuroborosTabWater::Place(*art,cx,contact,maxW,maxH,top),selected);
    PaintedIconIntoMist(dl,texture,{p.x,p.y},{p.x+p.w,p.y+p.h},contact,s,held?211:255);
}
}
// Wide reference arch, with a genuinely open aperture for the live capture.
// Only border quads are emitted: no opaque paper or asset centre can hide it.
void RasterSpellPreviewFrame35(ImDrawList* dl,ImVec2 lo,ImVec2 hi) {
    ImTextureID tex{};int width=0,height=0;
    if(!dl||!RasterAssetInfo("ouroboros_magic_reference_r35.png",tex,width,height)||width<=0||height<=0)return;
    auto point=[&](float x,float y){return ImVec2(lo.x+(hi.x-lo.x)*x/398.f,lo.y+(hi.y-lo.y)*y/266.f);};
    auto uv=[](float x,float y){return ImVec2((979+x)/1536.f,(218+y)/864.f);};
    auto quad=[&](float x0,float x1,float y0,float yLeft,float yRight){
        dl->AddImageQuad(tex,point(x0,y0),point(x1,y0),point(x1,yRight),point(x0,yLeft),uv(x0,y0),uv(x1,y0),uv(x1,yRight),uv(x0,yLeft));
    };
    quad(0,20,0,266,266);quad(378,398,0,266,266);quad(20,378,259,266,266);
    auto arch=[](float x){return 28.f+112.f*std::pow(std::abs((x-199.f)/179.f),2.4f);};
    for(float x=20;x<378;x+=4){const float end=(std::min)(378.f,x+4);quad(x,end,0,arch(x),arch(end));}
}
bool RasterPaintedMenuTab(ImDrawList* dl,ImVec2 lo,ImVec2 hi,const char* key,int stateIndex,bool active,bool hovered,bool held) {
    if(!dl || hi.x<=lo.x || hi.y<=lo.y)return false;
    const float s=(hi.y-lo.y)/54.f,pop=(active||hovered?2.f:0.f)*s;
    lo.y-=pop;hi.y-=pop;
    RasterPanel(dl,lo,hi,0x3400+stateIndex);
    ControlHalo(dl,lo,hi,active?1.f:hovered?.65f:0.f,true);
    NordicFrame31(dl,lo,hi,8*s);
    char name[128];std::snprintf(name,sizeof(name),"ouroboros_tab_%s_v061.png",key);
    const float cx=lo.x+44*s,contact=hi.y-5*s;
    PaintedTabMist(dl,name,cx,contact,68*s,{lo.x+8*s,hi.y-10*s},{hi.x-8*s,hi.y-3*s},active);
    ContactIcon(dl,name,cx,contact,78*s,57*s,lo.y-6*s,s,active||hovered,held);
    const char* labels[]={"INVENTORY","MAGIC","PERK TREE","MAP"};
    const char* text=labels[(std::clamp)(stateIndex,0,3)];
    const float size=SnapAbs(OuroborosTypography::Navigation*s),tw=TrackedSize(text,size,0).x;
    TextOutlined(dl,{lo.x+82*s+(hi.x-lo.x-90*s-tw)*.5f,lo.y+15*s},IM_COL32_WHITE,text,size);
    return true;
}
void RasterMagicCategory(ImDrawList* dl,ImVec2 lo,ImVec2 hi,const char* key,const char* label,bool active,bool hovered,bool held) {
    if(!dl || hi.x<=lo.x || hi.y<=lo.y)return;
    const float s=(hi.y-lo.y)/64.f,pop=(active||hovered?2.f:0.f)*s;
    lo.y-=pop;hi.y-=pop;
    RasterPanel(dl,lo,hi,0x3410);
    ControlHalo(dl,lo,hi,active?1.f:hovered?.65f:0.f,true);
    NordicFrame31(dl,lo,hi,7*s);
    char name[128];std::snprintf(name,sizeof(name),"ouroboros_magic_%s_v061.png",key);
    const float cx=lo.x+42*s,contact=hi.y-6*s;
    ContactIcon(dl,name,cx,contact,72*s,62*s,lo.y-4*s,s,active||hovered,held);
    PaintedTabMist(dl,name,cx,contact,64*s,{lo.x+8*s,hi.y-9*s},{hi.x-8*s,hi.y-3*s},active);
    std::string caption(label);bool word=true;for(char& c:caption){if(c==' '){word=true;continue;}if(!word&&c>='A'&&c<='Z')c=static_cast<char>(c-'A'+'a');word=false;}
    if(caption=="Status Effects")caption="Status effects";label=caption.c_str();
    float size=SnapAbs(20*s),extent=TrackedSize(label,size,0).x;
    const float room=hi.x-lo.x-82*s;if(extent>room){size*=room/extent;extent=room;}
    TextOutlined(dl,{lo.x+78*s+(room-extent)*.5f,lo.y+22*s},IM_COL32_WHITE,label,size);
}
void RasterInventoryReveal(ImDrawList* dl,ImVec2 display,float opacity,float drift) {
    if(!dl || opacity<=0)return;
    ImTextureID texture{};int width=0,height=0;
    if(!RasterAssetInfo("ouroboros_inventory_fog_v061.png",texture,width,height) || width<=0 || height<=0)return;
    const float w=display.x*1.10f,h=w*height/width;
    const int alpha=static_cast<int>(255*(std::clamp)(opacity,0.0f,1.0f));
    // Two cached painted quads; no blur, particles or ongoing frame work.
    for(int i=0;i<2;++i) {
        const float direction=i?1.0f:-1.0f;
        const float x=(display.x-w)*.5f+direction*display.x*.08f*drift;
        const float y=display.y*(i?.48f:.05f)-h*.20f-direction*display.y*.06f*drift;
        dl->AddImage(texture,{x,y},{x+w,y+h},i?ImVec2(1,0):ImVec2(0,0),
                     i?ImVec2(0,1):ImVec2(1,1),IM_COL32(255,255,255,alpha));
    }
}
bool RasterEngravedTab(ImDrawList* dl,ImVec2 lo,ImVec2 hi,const char* key,int stateIndex,bool active,bool hovered,bool held) {
    if(!dl||stateIndex<0||stateIndex>=8)return false;
    static float fade[8]{};
    static bool wasHeld[8]{};
    static double pulseAt[8]{-10,-10,-10,-10,-10,-10,-10,-10};
    const double now=OuroborosAnimationTiming::InventoryClock(ImGui::GetTime());
    if(held&&!wasHeld[stateIndex])pulseAt[stateIndex]=now;
    wasHeld[stateIndex]=held;
    const float dt=(std::clamp)(ImGui::GetIO().DeltaTime,0.0f,.1f);
    const float target=(active||hovered)?1.0f:0.0f;
    fade[stateIndex]+=(target-fade[stateIndex])*(std::min)(1.0f,dt*12.0f*OuroborosAnimationTiming::InventorySpeed);
    char name[128];
    std::snprintf(name,sizeof(name),"ouroboros_label_%s%s_v035.png",key,"");
    ImTextureID texture{};int width=0,height=0;
    if(!RasterAssetInfo(name,texture,width,height))return false;
    const float scale=(std::min)((hi.x-lo.x)/width,(hi.y-lo.y)/height)*(1.f+.08f*fade[stateIndex]);
    const ImVec2 a((lo.x+hi.x-width*scale)*.5f,(lo.y+hi.y-height*scale)*.5f);
    const ImVec2 b(a.x+width*scale,a.y+height*scale);
    ControlHalo(dl,a,b,fade[stateIndex]*(active?1.f:.65f),true);
    const float fit=(std::min)(b.x-a.x,(b.y-a.y)*3.6f),offset=(b.x-a.x-fit)*.5f;
    const float side=OuroborosInventoryFrameR31::ControlSide(fit,b.y-a.y,Scale());
    const auto pad=OuroborosInventoryFrameR31::Inside(fit,b.y-a.y,side);
    ControlInterior(dl,{a.x+offset+pad.left,a.y+pad.top},{b.x-offset-pad.right,b.y-pad.bottom});
    const float letterScale=std::string_view(key)=="general_stats"?.80f:.86f;
    const ImVec2 letterLo(a.x+(400+(55-400)*letterScale)*scale,a.y+(100+(34-100)*letterScale)*scale);
    const ImVec2 letterHi(a.x+(400+(745-400)*letterScale)*scale,a.y+(100+(166-100)*letterScale)*scale);
    // Long lettering is fitted once, uniformly, to clear the carved endcaps.
    dl->AddImage(texture,letterLo,letterHi,
                 {55.f/800.f,34.f/200.f},{745.f/800.f,166.f/200.f});
    NordicFrame31(dl,{a.x+offset,a.y},{b.x-offset,b.y},side);
    std::snprintf(name,sizeof(name),"ouroboros_label_%s_glow_v035.png",key);
    if(RasterAssetInfo(name,texture,width,height)) {
        const float age=static_cast<float>(now-pulseAt[stateIndex]);
        const float pulse=(age>=0&&age<.24f)?1.0f-age/.24f:0.0f;
        const int alpha=static_cast<int>(255*(std::clamp)(fade[stateIndex]*(active?1.0f:.55f)+pulse*.28f,0.0f,1.0f));
        const float shift=0.0f;
        dl->AddImage(texture,letterLo,letterHi,
                     {55.f/800.f,34.f/200.f},{745.f/800.f,166.f/200.f},IM_COL32(255,255,255,alpha));
    }
    return true;
}
void RasterTabMount(ImDrawList* dl,ImVec2 lo,ImVec2 hi) {
    if(!dl||hi.x<=lo.x||hi.y<=lo.y)return;
    ImTextureID texture{};int width=0,height=0;
    if(!RasterAssetInfo("ouroboros_tab_mount_v025.png",texture,width,height)||
       width<=0||height<=0)return;
    const float s=(std::min)((hi.x-lo.x)/width,(hi.y-lo.y)/height);
    const ImVec2 a(lo.x+((hi.x-lo.x)-width*s)*.5f,lo.y+((hi.y-lo.y)-height*s)*.5f);
    dl->AddImage(texture,a,{a.x+width*s,a.y+height*s},{0,0},{1,1},IM_COL32_WHITE);
}
void RasterSelectionEdge(ImDrawList* dl,ImVec2 lo,ImVec2 hi,float thickness,bool vertical,bool farEdge) {
    if(!dl || thickness<=0)return;
    const float scale=thickness/OuroborosBookSelection::Rail,span=vertical?OuroborosBookSelection::Side:OuroborosBookSelection::Run;
    const float length=vertical?hi.y-lo.y:hi.x-lo.x;
    for(float at=0;at<length-.001f;) {
        const float n=(std::min)(span*scale,length-at);
        if(vertical)Patch(dl,OuroborosBookSelection::Asset,farEdge?1024.f:42.f,92,40,n/scale,
            {lo.x,lo.y+at},{lo.x+thickness,lo.y+at+n});
        else Patch(dl,OuroborosBookSelection::Asset,90,farEdge?1340.f:44.f,n/scale,40,
            {lo.x+at,lo.y},{lo.x+at+n,lo.y+thickness});
        at+=n;
    }
}
void RasterSelectionFrame(ImDrawList* dl,ImVec2 lo,ImVec2 hi) {
    if(!dl||hi.x<=lo.x||hi.y<=lo.y)return;
    if(IsOuroborosLayout()){RasterConceptSelection43(dl,lo,hi);return;}
    const float cap=(std::min)({16.f*Scale(),(hi.x-lo.x)*.25f,(hi.y-lo.y)*118.f/284.f});
    dl->AddRectFilled({lo.x+cap,lo.y+cap},{hi.x-cap,hi.y-cap},IM_COL32(216,210,202,30));
    NordicFrame31(dl,lo,hi,(std::min)({4.f*Scale(),(hi.x-lo.x)*.1f,(hi.y-lo.y)*.1f}));
}
void RasterLoreFrame(ImDrawList* dl,ImVec2 innerLo,ImVec2 innerHi) {
    // Use the same connected vine frame at the compact lore-card scale. Its
    // calibrated interior keeps the existing text and tooltip padding clear.
    ContentFrame(dl,innerLo,innerHi,true,22.0f);
}
void RasterEmptyEquipment(ImDrawList* dl,ImVec2 lo,ImVec2 hi,const char* slotId) {
    if(!dl||!slotId)return;
    const std::string_view id(slotId);
    if(id=="ringR" || id=="necklace"){
        const auto place=id=="ringR"?OuroborosInventoryArt::Place::EmptyRingR:OuroborosInventoryArt::Place::EmptyNecklace;
        const ImVec2 inset{(hi.x-lo.x)*.13f,(hi.y-lo.y)*.13f};
        if(OuroborosInventoryArt::Paint(place,dl,{lo.x+inset.x,lo.y+inset.y},{hi.x-inset.x,hi.y-inset.y}))return;
    }
    if(id=="drawer")return;
    if(id=="cape" || id=="pauldron") {
        const ImVec2 inset((hi.x-lo.x)*.12f,(hi.y-lo.y)*.12f);
        RasterDesignIcon45(dl,id=="cape"?"ouroboros_cape_r45.png":"ouroboros_pauldron_r45.png",
            {lo.x+inset.x,lo.y+inset.y},{hi.x-inset.x,hi.y-inset.y},IM_COL32(214,216,217,94));
        return;
    }
    const auto& art=OuroborosEquipmentArtR31::Find(id);
    ImTextureID texture{};int width=0,height=0;
    if(!RasterAssetInfo(art.asset,texture,width,height)||width<=0||height<=0)return;
    // Fit the visible artwork, not its empty transparent margins. The exact
    // same 2K source is retained, at a readable empty-slot opacity.
    const float s=(std::min)((hi.x-lo.x)*OuroborosEquipmentArtR31::Footprint/art.w,
                            (hi.y-lo.y)*OuroborosEquipmentArtR31::Footprint/art.h);
    const float cx=(lo.x+hi.x)*.5f,cy=(lo.y+hi.y)*.5f;
    OuroborosInventoryArt::ContactRect(dl,texture,{cx-art.w*s*.5f,cy-art.h*s*.5f},{cx+art.w*s*.5f,cy+art.h*s*.5f},Scale(),
        {art.x/art.imageW,art.y/art.imageH},{(art.x+art.w)/art.imageW,(art.y+art.h)/art.imageH});
    dl->AddImage(texture,{cx-art.w*s*.5f,cy-art.h*s*.5f},
        {cx+art.w*s*.5f,cy+art.h*s*.5f},
        {art.x/art.imageW,art.y/art.imageH},{(art.x+art.w)/art.imageW,(art.y+art.h)/art.imageH},
        IM_COL32(255,255,255,int(255*OuroborosEquipmentArtR31::Opacity)));
}
void QueuePotionSparkle(ImVec2 centre,float cellSize) {
    if(cellSize<=0||!std::isfinite(centre.x)||!std::isfinite(centre.y))return;
    std::scoped_lock lock(burstMutex);
    if(potionBursts.size()>=12)potionBursts.erase(potionBursts.begin());
    potionBursts.push_back({centre,cellSize,std::chrono::steady_clock::now()});
}
void DrawPotionSparkles() {
    std::scoped_lock lock(burstMutex);
    const auto now=std::chrono::steady_clock::now();
    std::erase_if(potionBursts,[&](const auto& b){return std::chrono::duration<float>(now-b.born).count()*OuroborosAnimationTiming::InventorySpeed>.82f;});
    if(!IsOuroborosLayout()||potionBursts.empty())return;
    ImTextureID texture{};int width=0,height=0;
    if(!RasterAssetInfo("ouroboros_potion_consume_spark.png",texture,width,height))return;
    auto* dl=ImGui::GetForegroundDrawList();
    for(const auto& b:potionBursts)for(int i=0;i<7;++i){
        const float age=std::chrono::duration<float>(now-b.born).count()*OuroborosAnimationTiming::InventorySpeed-i*.012f;
        if(age<0||age>.72f)continue;
        const float t=age/.72f,s=b.size/60.0f,angle=i*2.399963f;
        const float radius=i?(15.0f+i*3.0f)*s:0.0f;
        const float size=(i?11.0f+(i%3)*4.0f:35.0f)*s*(.45f+.55f*std::sin(t*3.14159265f));
        const float alpha=(std::min)(1.0f,t/.18f)*(1.0f-t);
        const ImVec2 c(b.centre.x+std::cos(angle)*radius*t,b.centre.y+std::sin(angle)*radius*t-7.0f*s*t);
        dl->AddImage(texture,{c.x-size/2,c.y-size/2},{c.x+size/2,c.y+size/2},{0,0},{1,1},
            IM_COL32(255,255,255,static_cast<int>(255*alpha)));
    }
}
}

namespace FUI::Theme {
// Slice the user's actual housing arch; the straight rails grow without
// stretching the sculpted roof, finial, metal grain or carved bottom corners.
void RasterArch(ImDrawList* dl,ImVec2 lo,ImVec2 hi,ImU32 tint) {
    ImTextureID tex{};int w=0,h=0;if(!dl||!RasterAssetInfo("ouroboros_housing_arch.png",tex,w,h))return;
    const float width=hi.x-lo.x,height=hi.y-lo.y;
    if(width<=0 || height<=0)return;
    const float scale=(std::min)(width/422.0f,height/279.0f),fw=422*scale,x=lo.x+(width-fw)*.5f;
    dl->AddRectFilled({x+35*scale,lo.y+120*scale},{x+fw-35*scale,hi.y-19.5f*scale},IM_COL32(5,7,9,130));
    OuroborosArtFit::Arch(lo.x,lo.y,width,height,[&](float sx,float sy,float sw,float sh,float dx,float dy,float dw,float dh) {
        Patch(dl,"ouroboros_housing_arch.png",sx,sy,sw,sh,{dx,dy},{dx+dw,dy+dh},tint);
    });
}
}


namespace FUI::Theme {
namespace {
const OuroborosWireAtlas::Region* WireRegion(std::string_view name) {
    for (const auto& region : OuroborosWireAtlas::regions)
        if (region.name==name) return &region;
    return nullptr;
}
ImU32 WireMetal(ImU32 tint) {
    using namespace OuroborosMaterialSettings;
    auto c=ImGui::ColorConvertU32ToFloat4(tint);
    const auto finish=Active();
    if (finish==Finish::Crimson) { c.y*=.56f; c.z*=.63f; }
    return ImGui::ColorConvertFloat4ToU32(c);
}
ImTextureID WireTexture() {
    ImTextureID texture{}; int width=0,height=0;
    // The region table uses a square design grid. WirePiece normalizes all crops
    // against that grid, so the shipped 1440px square and older 2048px art align.
    if (RasterAssetInfo(OuroborosWireAtlas::Filename,texture,width,height) &&
        width > 0 && width == height) return texture;
    return {};
}
void WirePiece(ImDrawList* dl,ImTextureID texture,ImVec2 lo,ImVec2 hi,
               float x,float y,float w,float h,ImU32 tint=IM_COL32_WHITE) {
    constexpr float unit=1.f/OuroborosWireAtlas::Size;
    dl->AddImage(texture,lo,hi,{x*unit,y*unit},{(x+w)*unit,(y+h)*unit},tint);
}
}
namespace {
struct DesignTexture45 {
    ImTextureID id{};
    int width{},height{};
    bool Load(const char* filename) {return RasterAssetInfo(filename,id,width,height) && width>0 && height>0;}
    void Draw(ImDrawList* dl,ImVec2 lo,ImVec2 hi,float fraction=1.f,ImU32 tint=IM_COL32_WHITE) const {
        if(hi.x>lo.x && hi.y>lo.y)dl->AddImage(id,lo,hi,{0,0},{1,fraction},tint);
    }
};
void TileVertical45(ImDrawList* dl,const DesignTexture45& tile,ImVec2 lo,ImVec2 hi) {
    const float height=(hi.x-lo.x)*tile.height/tile.width;
    if(height<=0.f)return;
    for(float y=lo.y;y<hi.y-.01f;y+=height) {
        const float next=(std::min)(y+height,hi.y);
        tile.Draw(dl,{lo.x,y},{hi.x,next},(next-y)/height);
    }
}
}
bool RasterDesignIcon45(ImDrawList* dl,const char* filename,ImVec2 lo,ImVec2 hi,ImU32 tint) {
    DesignTexture45 image;
    if(!dl || hi.x<=lo.x || hi.y<=lo.y || !image.Load(filename))return false;
    const float s=(std::min)((hi.x-lo.x)/image.width,(hi.y-lo.y)/image.height);
    const float w=image.width*s,h=image.height*s;
    const ImVec2 p((lo.x+hi.x-w)*.5f,(lo.y+hi.y-h)*.5f);
    OuroborosInventoryArt::ContactRect(dl,image.id,p,{p.x+w,p.y+h},Scale());
    image.Draw(dl,p,{p.x+w,p.y+h},1,tint);return true;
}
void RasterColumn45(ImDrawList* dl,ImVec2 lo,ImVec2 hi) {
    DesignTexture45 top,shaft,foot;
    if(!dl || !top.Load("ouroboros_column_top_r45.png") || !shaft.Load("ouroboros_column_shaft_r45.png") ||
       !foot.Load("ouroboros_column_foot_r45.png"))return;
    const float s=(hi.x-lo.x)/top.width,t=top.height*s,b=foot.height*s;
    if(s<=0 || hi.y-lo.y<t+b)return;
    top.Draw(dl,lo,{hi.x,lo.y+t});foot.Draw(dl,{lo.x,hi.y-b},hi);
    TileVertical45(dl,shaft,{lo.x,lo.y+t},{hi.x,hi.y-b});
}
void RasterCharacterArch45(ImDrawList* dl,ImVec2 lo,ImVec2 hi) {
    if (dl && UltraSilverMaterial()) {
        ImTextureID texture{}; int width=0,height=0;
        if (RasterAssetInfo("r59/arch.png",texture,width,height)) { dl->AddImage(texture,lo,hi); return; }
    }
    DesignTexture45 crown,base,left,right;
    if(!dl || !crown.Load("ouroboros_hero_top_r45.png") || !base.Load("ouroboros_hero_bottom_r45.png") ||
       !left.Load("ouroboros_hero_left_r45.png") || !right.Load("ouroboros_hero_right_r45.png"))return;
    const float s=(hi.x-lo.x)/crown.width,t=crown.height*s,b=base.height*s;
    if(s<=0 || hi.y-lo.y<t+b)return;
    crown.Draw(dl,lo,{hi.x,lo.y+t});base.Draw(dl,{lo.x,hi.y-b},hi);
    TileVertical45(dl,left,{lo.x,lo.y+t},{lo.x+left.width*s,hi.y-b});
    TileVertical45(dl,right,{hi.x-right.width*s,lo.y+t},{hi.x,hi.y-b});
}
bool RasterWireIcon44(ImDrawList* dl,const char* name,ImVec2 lo,ImVec2 hi) {
    const auto* region=WireRegion(name);
    const auto texture=WireTexture();
    if (!dl || !region || !texture || hi.x<=lo.x || hi.y<=lo.y) return false;
    const float scale=(std::min)((hi.x-lo.x)/region->w,(hi.y-lo.y)/region->h);
    const float w=region->w*scale,h=region->h*scale;
    const ImVec2 p((lo.x+hi.x-w)*.5f,(lo.y+hi.y-h)*.5f);
    WirePiece(dl,texture,p,{p.x+w,p.y+h},float(region->x),float(region->y),float(region->w),float(region->h));
    return true;
}

namespace {
void FrameContact50(ImDrawList* dl,ImVec2 lo,ImVec2 hi,float weight){
 const auto light=OuroborosInventoryArt::Lighting();
 if(light!=OuroborosInventoryArt::Light::Off){
     const float edge=(std::max)(.65f,weight);
     dl->AddRect({lo.x,lo.y+edge*.65f},{hi.x,hi.y+edge*.65f},IM_COL32(0,0,0,light==OuroborosInventoryArt::Light::Deep?76:48),0,0,edge*2.4f);
 }
}
}
void RasterWireFrame44(ImDrawList* dl,ImVec2 lo,ImVec2 hi,float weight,ImU32 tint) {
    const float w=hi.x-lo.x,h=hi.y-lo.y;
    if (!dl || w<=0 || h<=0 || weight<=0) return;
    if(IsOuroborosLayout()) { RasterConceptFrame43(dl,lo,hi,weight,tint); return; }
    const auto texture=WireTexture();
    if (!texture) { RasterConceptFrame43(dl,lo,hi,weight*.55f,tint); return; }
    FrameContact50(dl,lo,hi,weight);
    const auto& rail=*WireRegion("rail");
    const auto& post=*WireRegion("post");
    const auto& corner=*WireRegion("corner");
    // The installed atlas already plates the frame pieces for this material.
    const float edge=(std::max)(weight,.8f),side=(std::min)({edge*5.5f,w*.15f,h*.26f});
    // A single uniform scale for each cut. Tile the straight sections and crop the last tile.
    // The post/sill pixels already contain bevel and reflected light.
    for (int i=0;i<2;++i) {
        const float y=i ? hi.y-edge : lo.y,x=i ? hi.x-edge : lo.x;
        const float hs=edge/rail.h,vs=edge/post.w;
        for (float at=side; at<w-side-.01f;) {
            const float len=(std::min)(rail.w*hs,w-side-at);
            WirePiece(dl,texture,{lo.x+at,y},{lo.x+at+len,y+edge},
                float(rail.x),float(rail.y),len/hs,float(rail.h),tint);
            at+=len;
        }
        for (float at=side; at<h-side-.01f;) {
            const float len=(std::min)(post.h*vs,h-side-at);
            WirePiece(dl,texture,{x,lo.y+at},{x+edge,lo.y+at+len},
                float(post.x),float(post.y),float(post.w),len/vs,tint);
            at+=len;
        }
        for (int j=0;j<2;++j) {
            const ImVec2 p(i?hi.x-side:lo.x,j?hi.y-side:lo.y);
            WirePiece(dl,texture,p,{p.x+side,p.y+side},float(corner.x+(i?corner.w:0)),
                float(corner.y+(j?corner.h:0)),float(i?-corner.w:corner.w),float(j?-corner.h:corner.h),tint);
        }
    }
}

void RasterConceptFrame43(ImDrawList* dl,ImVec2 lo,ImVec2 hi,float weight,ImU32 tint) {
 if(!dl||hi.x<=lo.x||hi.y<=lo.y||weight<=0)return;

 FrameContact50(dl,lo,hi,weight);
 if(IsOuroborosLayout()) {
  // Every active menu uses the same authored silver corners. The adaptive
  // assembly fits the actual control instead of repeating a cropped old rail.
  const int first=dl->VtxBuffer.Size;
  OuroborosBookCover::PaintDynamicFrame(dl,{lo.x,lo.y,hi.x-lo.x,hi.y-lo.y},weight*.7f,false);
  const unsigned opacity=(tint>>IM_COL32_A_SHIFT)&255;
  if(opacity<255)for(int i=first;i<dl->VtxBuffer.Size;++i){
   auto& colour=dl->VtxBuffer[i].col;const unsigned alpha=((colour>>IM_COL32_A_SHIFT)&255)*opacity/255;
   colour=(colour&~IM_COL32_A_MASK)|(alpha<<IM_COL32_A_SHIFT);
  }
  return;
 }
 const bool shallow=hi.y-lo.y<=110*Scale();
 const char* asset=shallow?OuroborosConceptArtR43::SelectionAsset:OuroborosConceptArtR43::FrameAsset;
 ImTextureID texture{};int w=0,h=0;
 if(RasterAssetInfo(asset,texture,w,h)&&w>0&&h>0) {
  auto emit=[&](float sx,float sy,float sw,float sh,float x,float y,float dw,float dh){dl->AddImage(texture,{x,y},{x+dw,y+dh},{sx/w,sy/h},{(sx+sw)/w,(sy+sh)/h},tint);};
  const bool drawn=shallow?OuroborosConceptArtR43::Control(lo.x,lo.y,hi.x-lo.x,hi.y-lo.y,weight,float(w),float(h),emit):OuroborosConceptArtR43::Frame(lo.x,lo.y,hi.x-lo.x,hi.y-lo.y,weight,float(w),float(h),emit);
  if(drawn)return;
 }
 dl->AddRect(lo,hi,IM_COL32(163,170,170,(tint>>IM_COL32_A_SHIFT)&255),0,0,(std::max)(.65f,weight));
}
void RasterConceptArch43(ImDrawList* dl,ImVec2 lo,ImVec2 hi,ImU32 tint) {
 if(!dl||hi.x<=lo.x||hi.y<=lo.y)return;
 const auto wire=WireTexture();
 if(wire) {
    const auto& a=*WireRegion("arch");
    tint=WireMetal(tint);
    const float scale=(hi.x-lo.x)/a.w, cap=600*scale, foot=112*scale;
    if (hi.y-lo.y>=cap+foot) {
        WirePiece(dl,wire,lo,{hi.x,lo.y+cap},float(a.x),float(a.y),float(a.w),600,tint);
        WirePiece(dl,wire,{lo.x,hi.y-foot},hi,float(a.x),float(a.y+a.h-112),float(a.w),112,tint);
        for (float y=lo.y+cap;y<hi.y-foot-.01f;) {
            const float len=(std::min)(260*scale,hi.y-foot-y);
            WirePiece(dl,wire,{lo.x,y},{lo.x+108*scale,y+len},float(a.x),float(a.y+630),108,len/scale,tint);
            WirePiece(dl,wire,{hi.x-108*scale,y},{hi.x,y+len},float(a.x+a.w-108),float(a.y+630),108,len/scale,tint);
            y+=len;
        }
        return;
    }
 }
 ImTextureID texture{};int iw=0,ih=0;
 if(RasterAssetInfo(OuroborosConceptArtR43::ArchAsset,texture,iw,ih)&&iw==1254&&ih==1254) {
  if(OuroborosConceptArtR43::Arch(lo.x,lo.y,hi.x-lo.x,hi.y-lo.y,
   [&](float sx,float sy,float sw,float sh,float x,float y,float dw,float dh){dl->AddImage(texture,{x,y},{x+dw,y+dh},{sx/iw,sy/ih},{(sx+sw)/iw,(sy+sh)/ih},tint);}))return;
 }
 const float w=hi.x-lo.x,h=hi.y-lo.y,cx=(lo.x+hi.x)*.5f;
 const ImU32 c=IM_COL32(165,174,176,(tint>>IM_COL32_A_SHIFT)&255);const float t=(std::max)(.7f,.85f*Scale());
 dl->AddBezierCubic({lo.x,lo.y+h*.5f},{lo.x+w*.04f,lo.y+h*.20f},{cx-w*.12f,lo.y+h*.10f},{cx,lo.y},c,t);
 dl->AddBezierCubic({cx,lo.y},{cx+w*.12f,lo.y+h*.10f},{hi.x-w*.04f,lo.y+h*.20f},{hi.x,lo.y+h*.5f},c,t);
 dl->AddLine({lo.x,lo.y+h*.5f},{lo.x,hi.y},c,t);dl->AddLine({hi.x,lo.y+h*.5f},hi,c,t);dl->AddLine({lo.x,hi.y},hi,c,t);
}
void RasterConceptSelection43(ImDrawList* dl,ImVec2 lo,ImVec2 hi,bool active) {
 if(!dl||hi.x<=lo.x||hi.y<=lo.y)return;
 const float s=Scale(),t=(std::max)(.8f,1.f*s);const ImU32 c=IM_COL32(161,215,231,active?230:125);
 dl->AddRectFilled(lo,hi,IM_COL32(91,146,163,active?17:8));
 dl->AddLine(lo,{hi.x,lo.y},c,t);dl->AddLine({lo.x,hi.y},hi,c,t);
 dl->AddLine(lo,{lo.x,hi.y},c,t*.75f);
 const float d=(std::min)({4.f*s,(hi.y-lo.y)*.18f,(hi.x-lo.x)*.08f}),cy=(lo.y+hi.y)*.5f;
 const ImVec2 diamond[]={{hi.x-d,cy},{hi.x,cy-d},{hi.x+d,cy},{hi.x,cy+d}};
 dl->AddPolyline(diamond,4,c,ImDrawFlags_Closed,t);
 RasterConceptFrame43(dl,lo,hi,1.25f*s,IM_COL32(203,228,235,active?210:100));
}
void RasterConceptEquipment43(ImDrawList* dl,ImVec2 lo,ImVec2 hi,const char* slot,const char* label) {
 if(!dl||hi.x<=lo.x||hi.y<=lo.y)return;
 const float w=hi.x-lo.x,h=hi.y-lo.y,s=w/66.f;
 if(label){
     auto* font=UIRoot::ReferenceFont();
     const float size=SnapAbs(17*s);
     const float width=font->CalcTextSizeA(size,FLT_MAX,0,label).x;
     const ImVec2 at{(lo.x+hi.x-width)*.5f,hi.y+5*s};
     dl->AddText(font,size,{at.x+s,at.y+s},IM_COL32(0,0,0,220),label);
     dl->AddText(font,size,at,IM_COL32(215,207,193,255),label);
 }
 const OuroborosLayout::Rect ground{lo.x,lo.y,w,h};
 OuroborosBookCover::Paint(dl,ground,ground,Scale(),255,OuroborosBookCover::Kind::Material);
 if(OuroborosInventoryArt::Paint(OuroborosInventoryArt::Equipment(slot?slot:""),dl,lo,hi,4*s))return;
 const auto colour=IM_COL32(173,171,162,132);
 const float t=(std::max)(.75f,s),in=2*s;
 const ImVec2 a(lo.x+in,lo.y+in),b(hi.x-in,hi.y-in);
 dl->AddLine(a,{a.x+10*s,a.y},colour,t);dl->AddLine(a,{a.x,a.y+9*s},colour,t);
 dl->AddLine(b,{b.x-10*s,b.y},colour,t);dl->AddLine(b,{b.x,b.y-9*s},colour,t);
}
}
