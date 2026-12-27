#pragma once

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <limits>
#include <vector>

namespace FUI::OuroborosGridIconFit {
struct Upright {
    float width=0, height=0;
    float offsetX=0, offsetY=0; // rotated alpha bounds relative to the texture center
    float angle=0;
};

// Cached alongside the original SRV. The equipment doll can still use the untouched pose.
// A single scan of the texture plus two endpoints per row bounds the actual silhouette.
inline Upright MeasureUpright(const std::uint8_t* rgba, int w, int h, Upright* natural=nullptr) {
    if (!rgba || w<1 || h<1) return {};
    struct Span { int first, last; };
    std::vector<Span> spans(h,{w,-1});
    double n=0, sx=0, sy=0, xx=0, xy=0, yy=0;
    int minX=w,minY=h,maxX=-1,maxY=-1;
    for (int y=0; y<h; ++y) {
        auto& span=spans[y];
        double count=0, sum=0, squares=0;
        const auto* row=rgba + std::size_t(y)*w*4;
        for (int x=0; x<w; ++x) {
            if (row[x*4+3]<4) continue;
            span.first=(std::min)(span.first,x); span.last=x;
            ++count; sum+=x; squares+=double(x)*x;
        }
        if (count>0) {
            minX=(std::min)(minX,span.first); maxX=(std::max)(maxX,span.last);
            minY=(std::min)(minY,y); maxY=y;
        }
        n+=count; sx+=sum; sy+=y*count; xx+=squares; xy+=y*sum; yy+=double(y)*y*count;
    }
    if (natural && n>0)
        *natural={float(maxX-minX+1),float(maxY-minY+1),(minX+maxX+1-w)*.5f,(minY+maxY+1-h)*.5f,0};
    if (n<2) return {};
    xx-=sx*sx/n; xy-=sx*sy/n; yy-=sy*sy/n;
    const double axis=.5*std::atan2(2*xy,xx-yy);
    constexpr double halfPi=1.5707963267948966;
    const double turn=(axis>0 ? halfPi : -halfPi)-axis;
    const float c=float(std::cos(turn)), s=float(std::sin(turn));
    float right=-(std::numeric_limits<float>::max)(), bottom=right, left=-right, top=left;
    for (int y=0; y<h; ++y) {
        const auto span=spans[y];
        if (span.last<span.first) continue;
        for (int x : {span.first,span.last}) {
            const float dx=float(x)+.5f-w*.5f, dy=float(y)+.5f-h*.5f;
            const float rx=c*dx-s*dy, ry=s*dx+c*dy;
            left=(std::min)(left,rx); right=(std::max)(right,rx);
            top=(std::min)(top,ry); bottom=(std::max)(bottom,ry);
        }
    }
    // Cover the rotated unit square around each visible pixel center.
    const float pixel=std::fabs(c)+std::fabs(s);
    const float width=right-left+pixel, height=bottom-top+pixel;
    if (height<width*1.5f) return {};
    return {width,height,(left+right)*.5f,(top+bottom)*.5f,float(turn*90/halfPi)};
}

struct Clip { float left,top,right,bottom; };

// Emit disjoint scissors for a concave footprint. Adjacent occupied cells share
// the same snapped boundary; only an edge facing an empty cell needs an inset.
template<class Occupied, class Paint>
void FootprintClips(int cols,int rows,float left,float top,float right,float bottom,
                    float inset,Occupied occupied,Paint paint) {
    bool solid=true;
    for (int y=0; y<rows && solid; ++y)
        for (int x=0; x<cols; ++x) if (!occupied(x,y)) { solid=false; break; }
    if (solid) { paint(Clip{left,top,right,bottom}); return; }
    const float dx=(right-left)/cols,dy=(bottom-top)/rows;
    for (int y=0; y<rows; ++y) for (int x=0; x<cols; ++x) {
        if (!occupied(x,y)) continue;
        const float x0=left+x*dx, y0=top+y*dy;
        const float x1=left+(x+1)*dx, y1=top+(y+1)*dy;
        const Clip clip{
            x>0 && occupied(x-1,y) ? std::round(x0) : std::ceil(x0+inset),
            y>0 && occupied(x,y-1) ? std::round(y0) : std::ceil(y0+inset),
            x+1<cols && occupied(x+1,y) ? std::round(x1) : std::floor(x1-inset),
            y+1<rows && occupied(x,y+1) ? std::round(y1) : std::floor(y1-inset)};
        if (clip.right>clip.left && clip.bottom>clip.top) paint(clip);
    }
}

struct Placement {
    float left, top, right, bottom; // integer-aligned scissor, inside the slot rim
    float cx, cy, width, height;  // pre-rotation quad about the constrained center
};

inline Placement Fit(float x0, float y0, float x1, float y1, float cx, float cy,
                     float width, float height, float degrees, float inset) {
    Placement p{std::ceil(x0 + inset), std::ceil(y0 + inset),
                std::floor(x1 - inset), std::floor(y1 - inset), 0, 0, 0, 0};
    const float w = p.right - p.left, h = p.bottom - p.top;
    if (width <= 0 || height <= 0 || w <= 0 || h <= 0) return p;
    const float r = degrees * 0.01745329252f;
    const float c = std::fabs(std::cos(r)), s = std::fabs(std::sin(r));
    const float turnedW = width*c + height*s, turnedH = width*s + height*c;
    const float scale = (std::min)(w/turnedW, h/turnedH);
    p.width = width*scale;
    p.height = height*scale;
    // Roundoff can put the two allowed centers a fraction of a pixel apart
    // in reverse order on the limiting axis.
    const float roomX = (std::max)(0.f, w - turnedW*scale)*.5f;
    const float roomY = (std::max)(0.f, h - turnedH*scale)*.5f;
    const float midX = (p.left + p.right)*.5f, midY = (p.top + p.bottom)*.5f;
    p.cx = (std::clamp)(cx, midX-roomX, midX+roomX);
    p.cy = (std::clamp)(cy, midY-roomY, midY+roomY);
    return p;
}

// Fit the visible alpha rectangle; submit the original texture once, with the
// same uniform scale. The scissor discards transparent corners and confines shadows.
inline Placement FitPose(float x0,float y0,float x1,float y1,float cx,float cy,
                         int w,int h,float angle,float inset,const Upright* pose) {
    if (!pose || pose->height<=0)
        return Fit(x0,y0,x1,y1,cx,cy,float(w),float(h),angle,inset);
    auto p=Fit(x0,y0,x1,y1,cx,cy,pose->width,pose->height,angle,inset);
    const float scale=p.height/pose->height;
    const float r=angle*.01745329252f, c=std::cos(r), s=std::sin(r);
    p.cx-=scale*(c*pose->offsetX-s*pose->offsetY);
    p.cy-=scale*(s*pose->offsetX+c*pose->offsetY);
    p.width=w*scale; p.height=h*scale;
    return p;
}
}
