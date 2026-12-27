#pragma once
#include "ui/OuroborosPageModel.h"
#include <limits>

namespace FUI::OuroborosPerkRules {
using Point = OuroborosPageModel::Point;
// Spatial navigation follows the authored constellation, never the order of
// records in an ESP. The selected node remains selected at a dead end.
inline std::size_t Neighbour(std::span<const Point> nodes, std::size_t current, Point direction) {
    if (nodes.empty() || current >= nodes.size()) return 0;
    float best = std::numeric_limits<float>::max();
    auto result = current;
    for (std::size_t i=0; i<nodes.size(); ++i) {
        if (i==current) continue;
        const float dx=nodes[i].x-nodes[current].x, dy=nodes[i].y-nodes[current].y;
        const float forward=dx*direction.x+dy*direction.y;
        if (forward<=.001f) continue;
        const float sideways=std::abs(dx*direction.y-dy*direction.x);
        const float score=std::hypot(dx,dy)+sideways*2.5f;
        if (score<best) { best=score; result=i; }
    }
    return result;
}
inline void Reveal(OuroborosPageModel::Camera& camera, Point position, float width, float height, float margin) {
    auto p=camera.Map(position,{});
    const float x=(std::max)(0.0f,width*.5f-margin),y=(std::max)(0.0f,height*.5f-margin);
    camera.pan.x+=std::clamp(p.x,-x,x)-p.x;
    camera.pan.y+=std::clamp(p.y,-y,y)-p.y;
}
// No pointer is kept across a confirmation. The UI task resolves the form and
// rechecks its live conditions and point count immediately before the grant.
struct Confirmation {
    std::uint32_t rank{}, base{};
    int openedFrame{-1};
    void Open(std::uint32_t next, std::uint32_t root, int frame) { rank=next; base=root; openedFrame=frame; }
    void Cancel() { rank=base=0; openedFrame=-1; }
    bool Open() const { return rank!=0 && base!=0; }
    bool CanConfirm(int frame) const { return Open() && frame>openedFrame; }
};
}
