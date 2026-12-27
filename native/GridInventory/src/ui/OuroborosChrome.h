#pragma once
#include "ui/Theme.h"
#include <algorithm>
#include <cmath>

namespace FUI::OuroborosChrome
{
    inline float Pulse(double time)
    {
        const float wave = .5f - .5f * std::cos(static_cast<float>(time) * 1.9634954f);
        return .08f + .92f * wave * wave;
    }

    inline void Aura(ImDrawList* dl, ImVec2 c, float r, float light,
                     ImVec4 colour = { .20f, .88f, 1.0f, 1.0f })
    {
        if (!dl || r <= 0) return;
        // One interpolated surface: no filled-circle edge or painted ring.
        // The centre is hidden by the metal button; light reaches zero at
        // the outer edge with a zero slope, keeping the pulse soft throughout.
        constexpr int segments = 64, rings = 16;
        dl->PrimReserve(segments*rings*6, segments*(rings+1));
        const unsigned base = dl->_VtxCurrentIdx;
        for (int ring=0; ring<rings; ++ring) for (int i=0; i<segments; ++i) {
            const unsigned a=base+ring*segments+i;
            const unsigned b=base+ring*segments+(i+1)%segments;
            const unsigned d=a+segments, e=b+segments;
            dl->PrimWriteIdx(static_cast<ImDrawIdx>(a));
            dl->PrimWriteIdx(static_cast<ImDrawIdx>(b));
            dl->PrimWriteIdx(static_cast<ImDrawIdx>(e));
            dl->PrimWriteIdx(static_cast<ImDrawIdx>(a));
            dl->PrimWriteIdx(static_cast<ImDrawIdx>(e));
            dl->PrimWriteIdx(static_cast<ImDrawIdx>(d));
        }
        const auto uv=ImGui::GetFontTexUvWhitePixel();
        for (int ring=0; ring<=rings; ++ring) {
            const float t=static_cast<float>(ring)/rings;
            const float alpha=(.075f+.50f*light)*(1-t)*(1-t)*(1+2*t)*colour.w;
            const auto ink=ImGui::ColorConvertFloat4ToU32({colour.x,colour.y,colour.z,alpha});
            for (int i=0; i<segments; ++i) {
                const float angle=i*6.28318530718f/segments;
                dl->PrimWriteVtx({c.x+std::cos(angle)*r*1.9f*t,
                                 c.y+std::sin(angle)*r*1.9f*t},uv,ink);
            }
        }
    }

    inline void Medallion(ImDrawList* dl, ImVec2 centre, float radius,
                          bool close, bool hover, bool held, float light)
    {
        if (!dl) return;
        light = (std::clamp)(light + (hover ? .25f : 0.0f), 0.0f, 1.0f);
        centre.y += held ? radius * .06f : 0;
        Aura(dl, centre, radius, light, close ? ImVec4{.58f,.14f,.18f,1.0f} : ImVec4{.20f,.88f,1.0f,1.0f});
        ImTextureID texture{}; int w=0,h=0;
        const int shade = held ? 172 : static_cast<int>(216+39*light);
        if (Theme::RasterAssetInfo(close ? "ouroboros_equipment_knot_dial.png" : "ouroboros_levelup_plus_v027.png",texture,w,h)) {
            const float angle = close ? .78539816339f : 0.0f;
            const float c=std::cos(angle),s=std::sin(angle);
            auto corner=[&](float x,float y) { return ImVec2(centre.x+x*c-y*s,centre.y+x*s+y*c); };
            dl->AddImageQuad(texture,corner(-radius,-radius),corner(radius,-radius),
                corner(radius,radius),corner(-radius,radius),{0,0},{1,0},{1,1},{0,1},
                IM_COL32(shade,shade,shade,255));
        } else {
            dl->AddCircleFilled(centre,radius,IM_COL32(25,46,50,255),48);
            dl->AddCircle(centre,radius*.90f,IM_COL32(177,184,176,255),48,radius*.10f);
        }
        // The enamel symbol emits light as well as the halo around the rim.
        const float d=radius*(close ? .24f : .34f);
        auto stroke=[&](ImVec2 a,ImVec2 b) {
            for (int i=5;i>=1;--i)
                dl->AddLine(a,b,(close ? IM_COL32(185,66,76,static_cast<int>((10+24*light)/i)) : IM_COL32(30,224,255,static_cast<int>((10+24*light)/i))),radius*(.12f+i*.055f));
            dl->AddLine(a,b,(close ? IM_COL32(239,229,229,static_cast<int>(150+105*light)) : IM_COL32(61,229,255,static_cast<int>(150+105*light))),radius*.12f);
            dl->AddLine(a,b,(close ? IM_COL32(255,247,247,static_cast<int>(35+180*light)) : IM_COL32(212,255,255,static_cast<int>(35+180*light))),radius*.040f);
        };
        if(close) {
            stroke({centre.x-d,centre.y-d},{centre.x+d,centre.y+d});
            stroke({centre.x+d,centre.y-d},{centre.x-d,centre.y+d});
        } else {
            stroke({centre.x-d,centre.y},{centre.x+d,centre.y});
            stroke({centre.x,centre.y-d},{centre.x,centre.y+d});
        }
    }
}
