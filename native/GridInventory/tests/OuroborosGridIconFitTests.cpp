#include "ui/OuroborosGridIconFit.h"
#include <array>
#include <cmath>
#include <cstdlib>
#include <cstdio>
using FUI::OuroborosGridIconFit::Fit;

void require(bool b) { if (!b) std::abort(); }

// A cached diagonal weapon with off-center transparent padding should use the
// same blade length as an upright sprite, and retain every visible source pixel.
void checkCapturedPose() {
    using namespace FUI::OuroborosGridIconFit;
    constexpr int w=92,h=100;
    std::vector<std::uint8_t> pixels(w*h*4,0);
    for (int y=9; y<83; ++y)
        for (int x=77-y*3/4; x<81-y*3/4; ++x) pixels[(y*w+x)*4+3]=255;
    Upright natural{};
    const auto pose=MeasureUpright(pixels.data(),w,h,&natural);
    require(pose.width>0 && pose.height>pose.width*10 && std::fabs(pose.angle)>20);
    require(natural.width==59 && natural.height==74 && natural.angle==0);
    for (int angle=-90; angle<=270; angle+=5) {
        auto p=FitPose(0,0,50,125,25,61,w,h,float(angle),1,&pose);
        const float r=(angle+pose.angle)*.01745329252f;
        const float c=std::cos(r),s=std::sin(r);
        float minX=999,minY=999,maxX=-999,maxY=-999;
        for(int y=0;y<h;++y) for(int x=0;x<w;++x) if(pixels[(y*w+x)*4+3])
            for (float dx:{0.f,1.f}) for (float dy:{0.f,1.f}) {
                const float ax=(x+dx-w*.5f)*p.width/w, ay=(y+dy-h*.5f)*p.height/h;
                const float ex=p.cx+ax*c-ay*s, ey=p.cy+ax*s+ay*c;
                require(ex>=p.left-.001f && ex<=p.right+.001f);
                require(ey>=p.top-.001f && ey<=p.bottom+.001f);
                minX=(std::min)(minX,ex);maxX=(std::max)(maxX,ex);
                minY=(std::min)(minY,ey);maxY=(std::max)(maxY,ey);
            }
        if(angle==0) require(maxY-minY>122.9f && maxX-minX<15);
    }
}

void checkConcaveMasks() {
    using namespace FUI::OuroborosGridIconFit;
    for(unsigned mask=1;mask<511;++mask) {
        auto occupied=[&](int x,int y){return (mask>>(y*3+x))&1;};
        std::array<int,900> owners{};
        FootprintClips(3,3,0.f,0.f,30.f,30.f,1.f,occupied,[&](Clip clip) {
            for(int y=int(clip.top); y<int(clip.bottom); ++y)
                for(int x=int(clip.left); x<int(clip.right); ++x) ++owners[y*30+x];
        });
        for(int y=0;y<30;++y) for(int x=0;x<30;++x) {
            int col=x/10,row=y/10;
            const bool protectedEdge=(x%10==0 && (col==0 || !occupied(col-1,row))) ||
                (x%10==9 && (col==2 || !occupied(col+1,row))) ||
                (y%10==0 && (row==0 || !occupied(col,row-1))) ||
                (y%10==9 && (row==2 || !occupied(col,row+1)));
            require(owners[y*30+x]==int(occupied(col,row) && !protectedEdge));
        }
    }
}
int main() {
    checkCapturedPose();
    checkConcaveMasks();
    constexpr std::array<std::array<float,2>,6> slots{{{26,104},{52,130},{130,130},{26,26},{52,26},{130,52}}};
    constexpr std::array<std::array<float,2>,6> images{{{94,263},{153,515},{216,181},{172,173},{233,122},{388,361}}};
    for(auto slot:slots) for(auto art:images) for(int deg=-180;deg<=360;deg+=5) {
        for(float offset:{-500.f,0.f,500.f}) {
            auto p=Fit(.32f,-1.37f,slot[0]+.32f,slot[1]-1.37f,offset,-offset,art[0],art[1],float(deg),1.f);
            require(p.width>0 && p.height>0 && p.left>=1.32f && p.top>=-.37f);
            require(std::fabs(p.width/p.height-art[0]/art[1])<.001f);
            float c=std::fabs(std::cos(deg*.01745329252f)),s=std::fabs(std::sin(deg*.01745329252f));
            float w=p.width*c+p.height*s,h=p.width*s+p.height*c;
            require(p.cx-w/2 >= p.left-.001f && p.cx+w/2 <= p.right+.001f);
            require(p.cy-h/2 >= p.top-.001f && p.cy+h/2 <= p.bottom+.001f);
            require(std::fabs(w - (p.right-p.left))<.001f || std::fabs(h - (p.bottom-p.top))<.001f);
        }
    }
    require(Fit(0,0,2,2,1,1,32,32,0,1).width==0);
    require(Fit(0,0,30,30,15,15,0,22,0,1).height==0);
    std::puts("Grid icon contain, aspect, rotation, nudge and perimeter tests passed.");
}
