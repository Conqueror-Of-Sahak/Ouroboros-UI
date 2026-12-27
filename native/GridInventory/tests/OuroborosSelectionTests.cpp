#include "ui/OuroborosSelection.h"
#include "ui/ControllerPrompts.h"
#include <cassert>
#include <cmath>
#include <iostream>
#include <vector>
struct Patch {float x,y,w,h,sx,sy,sw,sh;};
int main() {
    for(unsigned mask=1;mask<512;++mask) {
        std::vector<Patch> patches;
        auto solid=[&](int x,int y) {return (mask&(1u<<(y*3+x)))!=0;};
        FUI::OuroborosSelection::Patches(3,3,42.75f,22,solid,[&](auto... p){patches.push_back({p...});});
        assert(!patches.empty());
        for(const auto& p:patches) {
            assert(p.w>0 && p.h>0 && p.x>=0 && p.y>=0 && p.x+p.w<=128.26f && p.y+p.h<=128.26f);
            assert(p.sx>=0 && p.sy>=0 && p.sx+p.sw<=2047 && p.sy+p.sh<=482);
            // No frame texel may cover a cell not owned by this footprint.
            for(int y=0;y<3;++y) for(int x=0;x<3;++x) if(!solid(x,y)) {
                const float overlapX=std::min(p.x+p.w,(x+1)*42.75f)-std::max(p.x,x*42.75f);
                const float overlapY=std::min(p.y+p.h,(y+1)*42.75f)-std::max(p.y,y*42.75f);
                assert(overlapX<=.001f || overlapY<=.001f);
            }
        }
    }
    for(const int w:{1,2,3,4,5})for(const int h:{1,2,3,4,5}) {
        int count=0;
        FUI::OuroborosSelection::Patches(w,h,42.75f,22,[](int,int){return true;},[&](auto...){++count;});
        assert(count==8); // four continuous rails, four unscaled corner clasps
    }
    using FUI::ControllerPrompts::Colour;
    assert(Colour("A",true)==0x64D666 && Colour("B",true)==0xEE5056);
    assert(Colour("X",true)==0x56A4F4 && Colour("Y",true)==0xF2CA4A);
    assert(Colour("A",false)==0xFFFFFF && Colour("D",false)==0xFFFFFF);
    assert(Colour("RT",true)==0xFFFFFF);
    std::cout<<"511 footprint masks, 25 equipment sizes and device-specific button colours passed.\n";
}
