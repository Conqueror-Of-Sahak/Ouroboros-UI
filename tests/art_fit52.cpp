#include "ui/OuroborosArtFit.h"
#include <cassert>
#include <cmath>
#include <cstdio>
int main() {
    int count=0;
    for(float w:{12.f,52.f,79.5f,106.f,280.f,324.f,550.f,1280.f})
    for(float h:{8.f,20.f,32.f,55.f,88.f,200.f,470.f,720.f}) {
        auto check=[&](float sx,float sy,float sw,float sh,float x,float y,float dw,float dh) {
            assert(sw>0 && sh>0 && dw>0 && dh>0);
            assert(x>=-.001f && y>=-.001f && x+dw<=w+.002f && y+dh<=h+.002f);
            assert(std::abs(dw/sw-dh/sh)<.0001f);
            assert(sx>=0 && sy>=0);++count;
        };
        OuroborosArtFit::Arch(0,0,w,h,check);
        OuroborosArtFit::Plaque(0,0,w,h,check);
        OuroborosArtFit::Tile(0,0,1807,120,0,0,w,h,.05f,check);
    }
    std::printf("PASS: %d native crop rectangles, 64 target sizes; all axes proportional and within bounds\n",count);
    for(float w:{80.f,155.f,253.44f,320.f,700.f})for(float h:{20.f,38.f,55.04f,100.f}) {
        const auto b=OuroborosArtFit::EngravedWell(13,21,w,h);
        const float s=(std::min)(w/800.f,h/200.f),x=13+(w-800*s)*.5f,y=21+(h-200*s)*.5f;
        assert(b.x>x+46*s && b.y>y+13*s);
        assert(b.x+b.w<x+754*s && b.y+b.h<y+187*s);
        assert(b.x+b.stroke<=x+60*s && b.x+b.w-b.stroke>=x+740*s);
        assert(std::abs(b.w/b.h-700.f/168.f)<.0001f);
    }
    std::puts("PASS: 20 engraved button sizes keep outlines inside carvings and clear of maximum-width text");
}
