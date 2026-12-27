#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <span>
#include <vector>

namespace FUI::OuroborosPageModel
{
    struct Point { float x{}, y{}; };
    struct Box { float x{}, y{}, w{}, h{}; };
    // Finite, one-shot guide along a real tree edge. No game state is changed.
    struct BeamPhase { float head{}, tail{}, opacity{}, arrival{}; bool visible{}; };
    inline BeamPhase UnlockBeam(float age)
    {
        if (!std::isfinite(age) || age<0 || age>=2.6f) return {};
        const float t=std::clamp((age-.10f)/1.05f,0.0f,1.0f);
        const float head=t*t*(3-2*t);
        const float tail=std::clamp(head-.26f,0.0f,1.0f);
        const float opacity=std::clamp(age/.12f,0.0f,1.0f)*std::clamp((2.6f-age)/1.0f,0.0f,1.0f);
        const float arrival=std::clamp((age-1.0f)/.18f,0.0f,1.0f)*std::clamp((2.6f-age)/1.25f,0.0f,1.0f);
        return {head,tail,opacity,arrival,true};
    }
    // AVIF stores both axes opposite to screen coordinates. Keep fractional
    // HNAM/VNAM offsets and use one scale on both axes: never reflow the tree.
    inline Point Authored(std::uint32_t gx, std::uint32_t gy, float hx, float vy)
    {
        const float x = -static_cast<float>(static_cast<std::int32_t>(gx)) - hx;
        const float y = -static_cast<float>(static_cast<std::int32_t>(gy)) - vy;
        return {std::isfinite(x) ? x : 0.0f, std::isfinite(y) ? y : 0.0f};
    }
    inline std::vector<Point> Fit(std::span<const Point> points, Box box)
    {
        std::vector<Point> out;
        if (points.empty()) return out;
        float loX=points[0].x, hiX=loX, loY=points[0].y, hiY=loY;
        for (auto p:points) { loX=(std::min)(loX,p.x); hiX=(std::max)(hiX,p.x); loY=(std::min)(loY,p.y); hiY=(std::max)(hiY,p.y); }
        const float scale=(std::min)(box.w/(std::max)(.01f,hiX-loX),box.h/(std::max)(.01f,hiY-loY));
        for (auto p:points) out.push_back({box.x+box.w*.5f+(p.x-(loX+hiX)*.5f)*scale,
            box.y+box.h*.5f+(p.y-(loY+hiY)*.5f)*scale});
        return out;
    }
    inline float Approach(float from, float to, float dt)
    {
        return from+(to-from)*(1.0f-std::exp(-12.0f*std::clamp(dt,0.0f,.1f)));
    }
    inline float Progress(float level, float required)
    {
        if (!std::isfinite(level) || !std::isfinite(required)) return 0;
        return required>0 ? std::clamp(level/required,0.0f,1.0f) : 1.0f;
    }
    // A condition's OR flag joins it to the next item, not the previous item.
    inline std::vector<std::pair<std::size_t,std::size_t>> Groups(std::span<const bool> joins)
    {
        std::vector<std::pair<std::size_t,std::size_t>> out;
        for(std::size_t start=0, i=0; i<joins.size(); ++i) {
            if (!joins[i] || i+1==joins.size()) { out.emplace_back(start,i+1); start=i+1; }
        }
        return out;
    }
    struct Camera
    {
        float zoom=1, target=1;
        Point pan{}, anchor{};
        void Reset() { zoom=target=1; pan={}; anchor={}; }
        void Zoom(float factor, Point mouse, float maximum)
        {
            anchor=mouse;
            target=std::clamp(target*factor,1.0f,maximum);
        }
        void Step(float dt)
        {
            const float next=Approach(zoom,target,dt);
            if (zoom>0) { pan.x=anchor.x-(anchor.x-pan.x)*next/zoom; pan.y=anchor.y-(anchor.y-pan.y)*next/zoom; }
            zoom=next;
        }
        Point Map(Point p, Point centre) const { return {centre.x+p.x*zoom+pan.x,centre.y+p.y*zoom+pan.y}; }
    };
}
