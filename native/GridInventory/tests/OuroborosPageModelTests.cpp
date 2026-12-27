#include <algorithm>
#include <cmath>
#include <cstdint>
#include <span>
#include <vector>
#define min(a,b) WINDOWS_MIN_MACRO_MUST_NOT_EXPAND
#define max(a,b) WINDOWS_MAX_MACRO_MUST_NOT_EXPAND
#include "ui/OuroborosPageModel.h"
#undef min
#undef max
#include <array>
#include <cassert>
#include <iostream>
#include <limits>
using namespace FUI::OuroborosPageModel;
int main()
{
    auto p=Authored(2,4,.25f,-.5f); assert(p.x==-2.25f && p.y==-3.5f);
    const std::array<Point,5> sword={Point{0,0},Point{0,-2},Point{-1,-2},Point{1,-2},Point{0,-5}};
    auto fit=Fit(sword,{0,0,400,300});
    assert(fit[0].x==fit[1].x && fit[1].x==fit[4].x);
    assert(fit[2].y==fit[3].y && fit[2].x<fit[1].x && fit[1].x<fit[3].x);
    assert(std::abs((fit[3].x-fit[2].x)/(fit[0].y-fit[4].y)-.4f)<.001f);
    auto one=Fit(std::array<Point,1>{Point{2,3}},{10,20,100,80}); assert(one[0].x==60 && one[0].y==60);
    assert(Fit({},{}).empty());
    auto bad=Authored(0,0,std::numeric_limits<float>::infinity(),0); assert(bad.x==0);
    assert(Progress(20,40)==.5f && Progress(42,40)==1 && Progress(-1,40)==0 && Progress(0,0)==1);
    constexpr std::array<bool,5> joins={false,true,false,true,false};
    auto groups=Groups(joins); assert(groups.size()==3 && groups[1].first==1 && groups[1].second==3 && groups[2].second==5);
    Camera cam; cam.Zoom(2,{100,50},6);
    for(int i=0;i<120;i++) cam.Step(1.0f/60);
    auto anchor=cam.Map({100,50},{}); assert(std::abs(anchor.x-100)<.001f && std::abs(anchor.y-50)<.001f);
    cam.Zoom(1000,{},6); assert(cam.target==6); cam.Reset(); assert(cam.zoom==1 && cam.pan.x==0);
    assert(!UnlockBeam(-1).visible && !UnlockBeam(2.6f).visible);
    assert(!UnlockBeam(std::numeric_limits<float>::quiet_NaN()).visible);
    float previous=0;
    for(int i=0;i<260;++i){const auto beam=UnlockBeam(i*.01f);assert(beam.visible && beam.tail<=beam.head && beam.head>=previous && beam.head<=1);previous=beam.head;}
    assert(UnlockBeam(.5f).arrival==0 && UnlockBeam(1.3f).arrival>0);
    std::cout<<"Authored constellation geometry, OR groups, rank progress and anchored smooth zoom passed\n";
}
