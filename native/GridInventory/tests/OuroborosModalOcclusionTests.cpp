#include "ui/OuroborosModalOcclusion.h"
#include <array>
#include <cassert>
#include <iostream>
#include <limits>

namespace O=FUI::OuroborosModalOcclusion;
struct Vec4 { float x,y,z,w; };
struct Command { unsigned IdxOffset,ElemCount,VtxOffset,texture;Vec4 ClipRect;void* UserCallback{}; };
bool Contains(O::Rect r,float x,float y){return x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom;}
bool Contains(Vec4 r,float x,float y){return Contains(O::Rect{r.x,r.y,r.z,r.w},x,y);}

int main(){
    const O::Rect rail{0,0,160,36};
    const std::array covers{O::Rect{60,20,100,160},O::Rect{90,10,130,40}};
    const auto pieces=O::VisiblePieces(rail,covers);
    for(float y=.5f;y<36;y+=1)for(float x=.5f;x<160;x+=1){
        unsigned seen=0;for(const auto p:pieces)seen+=Contains(p,x,y);
        bool covered=false;for(const auto r:covers)covered|=Contains(r,x,y);
        assert(seen==(covered?0u:1u)); // no double-painted or missing chrome
    }
    assert(O::VisiblePieces(rail,std::array{O::Rect{200,200,220,220}}).size()==1);
    assert(O::VisiblePieces(rail,std::array{O::Rect{-1,-1,200,200}}).empty());
    const float nan=std::numeric_limits<float>::quiet_NaN();
    assert(O::VisiblePieces(rail,std::array{O::Rect{nan,0,10,10}}).size()==1);

    // A foreground command may contain geometry before, within and after the
    // header. The modal affects only [6,24); cursor/tooltips keep their pixels.
    const std::array commands{Command{0,30,7,123,{0,0,160,36}},
                             Command{30,0,0,0,{0,0,160,36},reinterpret_cast<void*>(1)}};
    const auto clipped=O::ClipRange<Command>(commands,6,24,covers);
    for(const auto& c:clipped){
        if(c.UserCallback){assert(c.UserCallback==commands[1].UserCallback);continue;}
        assert(c.VtxOffset==7&&c.texture==123&&c.IdxOffset+c.ElemCount<=30);
    }
    for(unsigned i=0;i<30;++i)for(float x:{20.f,70.f,110.f,150.f})for(float y:{5.f,15.f,25.f}){
        unsigned seen=0;for(const auto& c:clipped)if(i>=c.IdxOffset&&i<c.IdxOffset+c.ElemCount)seen+=Contains(c.ClipRect,x,y);
        bool covered=false;for(const auto r:covers)covered|=Contains(r,x,y);
        assert(seen==((i>=6&&i<24&&covered)?0u:1u));
    }
    assert(clipped.back().UserCallback==commands.back().UserCallback);
    assert(O::ClipRange<Command>(commands,6,24,{}).size()==commands.size());

    O::FrameBounds visible;
    visible.Begin(1);assert(visible.At(1).empty());
    visible.Add(1,covers[0]);assert(visible.At(1).size()==1); // first painted frame
    visible.Begin(1);assert(visible.At(1).size()==1);
    visible.Begin(2);assert(visible.At(1).empty()&&visible.At(2).empty()); // close
    visible.Add(2,covers[1]);assert(visible.At(2).front().left==90); // changed live bounds
    visible.Reset();assert(visible.At(2).empty());
    visible.Begin(3);assert(visible.At(3).empty()); // reopen without stale geometry
    std::cout<<"Modal occlusion: exact overlap, disjoint clips, foreground range isolation, callbacks and current-frame close/reopen lifecycle passed\n";
}
