#pragma once

#include "ui/OuroborosLayout.h"
#include <algorithm>
#include <array>

// Engine-free background mesh. Each corner samples the same cover-cropped image;
// opacity is the product of independent horizontal and vertical smoothstep fades.
namespace FUI::OuroborosBackdropFeather
{
    using OuroborosLayout::Point;
    using OuroborosLayout::Rect;
    inline constexpr float kHorizontalFade=72.f, kVerticalFade=12.f;
    inline constexpr int kCenterAlpha=204; // 80% at the unfaded center
    inline constexpr int kFadeSegments=4; // quarter-step stops shared with the browser mask
    struct AxisPoint { float position, opacity; };
    struct Vertex { Point position, uv; float opacity; };
    using Quad=std::array<Vertex,4>; // top-left, top-right, bottom-right, bottom-left
    using Axis=std::array<AxisPoint,2*(kFadeSegments+1)>;

    inline float Smoothstep(float t)
    {
        t=std::clamp(t,0.f,1.f);
        return t*t*(3.f-2.f*t);
    }

    inline int Alpha(float opacity)
    {
        return static_cast<int>(kCenterAlpha*std::clamp(opacity,0.f,1.f)+.5f);
    }

    inline Axis AxisKnots(float length,float fade)
    {
        Axis result{};
        fade=(std::min)(fade,length*.5f);
        for(int i=0;i<=kFadeSegments;++i) {
            const float t=static_cast<float>(i)/kFadeSegments;
            result[i]={fade*t,Smoothstep(t)};
            result[result.size()-1-i]={length-fade*t,Smoothstep(t)};
        }
        return result;
    }

    inline Rect CoverUV(float imageWidth,float imageHeight,float width,float height)
    {
        if(imageWidth<=0 || imageHeight<=0 || width<=0 || height<=0)return {0,0,1,1};
        const float sourceAspect=imageWidth/imageHeight,targetAspect=width/height;
        if(sourceAspect>targetAspect) {
            const float visible=targetAspect/sourceAspect;
            return {(1.f-visible)*.5f,0,visible,1};
        }
        const float visible=sourceAspect/targetAspect;
        return {0,(1.f-visible)*.5f,1,visible};
    }

    template<class Paint>
    inline void Quads(Rect bounds,float imageWidth,float imageHeight,float scale,Paint&& paint)
    {
        if(bounds.w<=0 || bounds.h<=0 || scale<=0)return;
        const auto x=AxisKnots(bounds.w,kHorizontalFade*scale);
        const auto y=AxisKnots(bounds.h,kVerticalFade*scale);
        const auto uv=CoverUV(imageWidth,imageHeight,bounds.w,bounds.h);
        auto vertex=[&](AxisPoint a,AxisPoint b) -> Vertex {
            return {{bounds.x+a.position,bounds.y+b.position},
                    {uv.x+uv.w*a.position/bounds.w,uv.y+uv.h*b.position/bounds.h},
                    a.opacity*b.opacity};
        };
        for(std::size_t row=0;row+1<y.size();++row)for(std::size_t col=0;col+1<x.size();++col) {
            if(x[col+1].position<=x[col].position || y[row+1].position<=y[row].position)continue;
            paint(Quad{{vertex(x[col],y[row]),vertex(x[col+1],y[row]),
                        vertex(x[col+1],y[row+1]),vertex(x[col],y[row+1])}});
        }
    }
}
