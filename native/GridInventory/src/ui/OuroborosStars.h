#pragma once
#include "imgui.h"
#include "ui/OuroborosPageModel.h"
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>

namespace FUI::OuroborosStars
{
    // Original native star geometry, projected into the existing ImGui draw list.
    // This is a vanilla-inspired visual, not Bethesda's NIF or a live StatsMenu scene.
    inline ImU32 Fade(ImU32 c,float a)
    {
        const auto alpha=static_cast<ImU32>(((c>>IM_COL32_A_SHIFT)&255)*std::clamp(a,0.0f,1.0f));
        return (c&~IM_COL32_A_MASK)|(alpha<<IM_COL32_A_SHIFT);
    }
    inline void Halo(ImDrawList* dl,ImVec2 c,float r,ImU32 colour,float energy=1)
    {
        for(int ring=7;ring>=1;--ring) {
            const float f=ring/7.0f;
            dl->AddCircleFilled(c,r*(.3f+1.2f*f),Fade(colour,(.011f+.018f*(1-f))*energy),20);
        }
    }
    inline void Draw(ImDrawList* dl,ImVec2 c,float r,ImU32 colour,float time,std::uint32_t seed,
                     bool learned,bool selected=false,bool hovered=false)
    {
        const float phase=time*.24f+(seed%97)*.064f;
        const float breathe=1+.045f*std::sin(time*1.8f+(seed%31));
        const float power=learned?1.0f:.58f;
        Halo(dl,c,r*1.3f,colour,power*(selected?1.5f:1));
        // Crossed, tapered corona rays remain legible at atlas overview scale.
        for(int i=0;i<4;++i) {
            const float a=i*1.57079633f+.08f*std::sin(phase);
            const float length=r*(i%2?1.2f:1.0f)*breathe;
            const ImVec2 tip(c.x+std::cos(a)*length,c.y+std::sin(a)*length);
            const ImVec2 side(-std::sin(a)*r*.085f,std::cos(a)*r*.085f);
            dl->AddTriangleFilled(tip,{c.x+side.x,c.y+side.y},{c.x-side.x,c.y-side.y},Fade(colour,learned?.68f:.43f));
        }
        struct V {float x,y,z;};
        const std::array<V,6> source={V{-.32f,0,0},V{.32f,0,0},V{0,-.46f,0},V{0,.46f,0},V{0,0,-.29f},V{0,0,.29f}};
        std::array<V,6> v{};
        const float cy=std::cos(phase),sy=std::sin(phase),cx=.978f,sx=.208f;
        for(std::size_t i=0;i<source.size();++i) {
            const auto p=source[i];const float x=p.x*cy+p.z*sy,z=-p.x*sy+p.z*cy;
            v[i]={x,p.y*cx-z*sx,p.y*sx+z*cx};
        }
        struct Face {int a,b,c;float depth;};
        std::array<Face,8> faces={Face{2,0,4,0},Face{2,4,1,0},Face{2,1,5,0},Face{2,5,0,0},
                                  Face{3,4,0,0},Face{3,1,4,0},Face{3,5,1,0},Face{3,0,5,0}};
        for(auto& f:faces)f.depth=v[f.a].z+v[f.b].z+v[f.c].z;
        std::sort(faces.begin(),faces.end(),[](const auto&a,const auto&b){return a.depth<b.depth;});
        auto point=[&](V p){const float perspective=1/(1-p.z*.24f);return ImVec2(c.x+p.x*r*perspective,c.y+p.y*r*perspective);};
        for(const auto& f:faces) {
            const float light=std::clamp((learned?.79f:.61f)+f.depth*.22f, .32f,.99f);
            const auto channel=[&](int shift){const int c=static_cast<int>((colour>>shift)&255);return learned?c+(255-c)/2:c;};
            const ImU32 face=IM_COL32(static_cast<int>(channel(0)*light),static_cast<int>(channel(8)*light),static_cast<int>(channel(16)*light),230);
            dl->AddTriangleFilled(point(v[f.a]),point(v[f.b]),point(v[f.c]),face);
        }
        if(learned)Halo(dl,c,r*.55f,IM_COL32(224,246,255,255),1.6f);
        dl->AddCircleFilled(c,(std::max)(.85f,r*.105f),learned?IM_COL32(244,253,255,250):Fade(colour,.90f),12);
        if(selected||hovered) {
            // Four short rays; no coin rim or circular button socket.
            const float a=.5f+.5f*std::sin(time*1.4f);
            for(int i=0;i<4;++i) {
                const float angle=.78539816f+i*1.57079633f;
                const ImVec2 p(c.x+std::cos(angle)*r*.88f,c.y+std::sin(angle)*r*.88f);
                const ImVec2 q(c.x+std::cos(angle)*r*(1.12f+.10f*a),c.y+std::sin(angle)*r*(1.12f+.10f*a));
                dl->AddLine(p,q,Fade(IM_COL32(213,242,249,255),selected?.70f:.40f),(std::max)(1.0f,r*.035f));
            }
        }
    }
    inline void Connection(ImDrawList* dl,ImVec2 from,ImVec2 to,float scale,bool learned,bool leading,
                           OuroborosPageModel::BeamPhase beam={})
    {
        const ImU32 ice=IM_COL32(137,213,246,255);
        const float alpha=learned?1.0f:leading?.52f:.23f;
        const float width=(std::max)(.75f,scale);
        dl->AddLine(from,to,Fade(ice,.018f*alpha),10*width);
        dl->AddLine(from,to,Fade(ice,.06f*alpha),5*width);
        dl->AddLine(from,to,Fade(ice,.19f*alpha),2.2f*width);
        dl->AddLine(from,to,Fade(learned?IM_COL32(200,236,253,255):ice,.65f*alpha),width);
        if(!beam.visible)return;
        auto p=[&](float t){return ImVec2(from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t);};
        const auto start=p(beam.tail),head=p(beam.head);
        dl->AddLine(from,head,Fade(ice,.40f*beam.opacity),1.2f*width);
        dl->AddLine(start,head,Fade(ice,.13f*beam.opacity),7*width);
        dl->AddLine(start,head,Fade(IM_COL32(230,250,255,255),.93f*beam.opacity),1.7f*width);
        Halo(dl,head,9*width,ice,2*beam.opacity);
        dl->AddCircleFilled(head,1.6f*width,Fade(IM_COL32(248,254,255,255),beam.opacity),10);
        if(beam.arrival>0)Halo(dl,to,19*width,ice,2.1f*beam.arrival);
    }
}
