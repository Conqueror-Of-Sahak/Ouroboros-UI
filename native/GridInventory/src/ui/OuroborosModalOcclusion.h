#pragma once

#include <algorithm>
#include <cmath>
#include <span>
#include <utility>
#include <vector>

namespace FUI::OuroborosModalOcclusion {
// Screen-space rectangles use the same half-open scissor edges as ImGui.
struct Rect { float left{},top{},right{},bottom{}; };
inline bool Valid(Rect r) {
    return std::isfinite(r.left)&&std::isfinite(r.top)&&std::isfinite(r.right)&&
           std::isfinite(r.bottom)&&r.right>r.left&&r.bottom>r.top;
}
inline Rect Intersection(Rect a,Rect b) {
    return {(std::max)(a.left,b.left),(std::max)(a.top,b.top),
            (std::min)(a.right,b.right),(std::min)(a.bottom,b.bottom)};
}
inline std::vector<Rect> VisiblePieces(Rect clip,std::span<const Rect> covers) {
    if(!Valid(clip))return {};
    std::vector<Rect> pieces{clip};
    for(const auto cover:covers) {
        if(!Valid(cover))continue;
        std::vector<Rect> next;
        for(const auto piece:pieces) {
            const auto hit=Intersection(piece,cover);
            if(!Valid(hit)){next.push_back(piece);continue;}
            // Four disjoint pieces preserve every pixel outside the overlap.
            for(const auto r:{Rect{piece.left,piece.top,piece.right,hit.top},
                              Rect{piece.left,hit.bottom,piece.right,piece.bottom},
                              Rect{piece.left,hit.top,hit.left,hit.bottom},
                              Rect{hit.right,hit.top,piece.right,hit.bottom}})
                if(Valid(r))next.push_back(r);
        }
        pieces=std::move(next);
        if(pieces.empty())break;
    }
    return pieces;
}

// Modal owners record only geometry they actually paint during this frame.
// No previous-frame hit regions or open-state guesses can leave a stale hole.
class FrameBounds {
public:
    void Begin(int frame) { if(frame_!=frame){frame_=frame;bounds_.clear();} }
    void Reset() { frame_=-1;bounds_.clear(); }
    void Add(int frame,Rect bounds) { Begin(frame);if(Valid(bounds))bounds_.push_back(bounds); }
    [[nodiscard]] std::span<const Rect> At(int frame) const {
        return frame_==frame?std::span<const Rect>(bounds_):std::span<const Rect>{};
    }
private:
    int frame_{-1};
    std::vector<Rect> bounds_;
};

// Command is ImDrawCmd in production. Keeping this part generic lets the
// portable test verify index ranges/callbacks without a graphics backend.
// Only clip rectangles and command ranges change; all UVs, vertices, input
// regions, texture bindings and FogMorph's recorded index offsets stay intact.
template<class Command>
std::vector<Command> ClipRange(std::span<const Command> commands,unsigned first,unsigned last,
                              std::span<const Rect> covers) {
    if(covers.empty()||last<=first)return {commands.begin(),commands.end()};
    std::vector<Command> result;
    for(const auto& command:commands) {
        const unsigned start=command.IdxOffset,end=start+command.ElemCount;
        const unsigned a=(std::max)(start,first),b=(std::min)(end,last);
        if(command.UserCallback||!command.ElemCount||b<=a){result.push_back(command);continue;}
        const auto emit=[&](unsigned from,unsigned to,const auto& clip) {
            if(to<=from)return;
            auto part=command;part.IdxOffset=from;part.ElemCount=to-from;part.ClipRect=clip;
            result.push_back(part);
        };
        emit(start,a,command.ClipRect);
        const auto& c=command.ClipRect;
        for(const auto r:VisiblePieces({c.x,c.y,c.z,c.w},covers)) {
            auto clip=c;clip.x=r.left;clip.y=r.top;clip.z=r.right;clip.w=r.bottom;
            emit(a,b,clip);
        }
        emit(b,end,command.ClipRect);
    }
    return result;
}
} // namespace FUI::OuroborosModalOcclusion
