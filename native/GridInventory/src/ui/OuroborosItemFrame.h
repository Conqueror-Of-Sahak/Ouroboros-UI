#pragma once
#include "ui/OuroborosLootFrames.h"
#include "ui/Grid.h"
#include <imgui.h>

namespace FUI::OuroborosItemFrame {
using namespace OuroborosLootFrames;
inline School TomeSchool(RE::TESBoundObject* object) {
    auto* book=object?object->As<RE::TESObjectBOOK>():nullptr;
    auto* spell=book && book->TeachesSpell()?book->GetSpell():nullptr;
    if(!spell)return School::None;
    switch(spell->GetAssociatedSkill()){
    case RE::ActorValue::kAlteration:return School::Alteration;
    case RE::ActorValue::kConjuration:return School::Conjuration;
    case RE::ActorValue::kDestruction:return School::Destruction;
    case RE::ActorValue::kIllusion:return School::Illusion;
    case RE::ActorValue::kRestoration:return School::Restoration;
    default:return School::None;
    }
}
inline ImU32 Ink(unsigned rgb,unsigned alpha=255){
    return IM_COL32((rgb>>16)&255,(rgb>>8)&255,rgb&255,alpha);
}
template<class Solid>
void Paint(ImDrawList* dl,ImVec2 lo,int cols,int rows,float cw,float ch,
           RE::TESBoundObject* object,std::uint8_t glow,bool selected,const Solid& solid,float opacity=1.f,bool socket=false){
    if(!object||!dl)return;
    dl->PushClipRect(lo,{lo.x+cols*cw,lo.y+rows*ch},true);
    const auto tier=Band(Grid::TintTierOf(glow));
    FootprintRects(cols,rows,cw,ch,solid,[&](float x0,float y0,float x1,float y1){
        if(socket){
            dl->AddRectFilled({lo.x+x0+2.f,lo.y+y0+2.f},{lo.x+x1-2.f,lo.y+y1-2.f},
                Ink(tiers[tier].face,static_cast<unsigned>((selected?32:(tier?17:4))*opacity)));
        }else if(selected){
            // A subtle focus wash leaves the authored cell relief visible.
            // Measure across the complete footprint so disjoint mask runs do
            // not restart the gradient at each row or create visible seams.
            const auto tint=[&](float x,float y){
                const float fade=1.f-(x/(cols*cw)+y/(rows*ch))*.5f;
                return Ink(0x1884b5,static_cast<unsigned>(20.f*fade*opacity));
            };
            dl->AddRectFilledMultiColor({lo.x+x0,lo.y+y0},{lo.x+x1,lo.y+y1},
                tint(x0,y0),tint(x1,y0),tint(x1,y1),tint(x0,y1));
        }
        // Confine antialiasing at the flush outside edge, including holes in
        // custom footprints. Equipment keeps its existing inset and finish.
        dl->PushClipRect({lo.x+x0,lo.y+y0},{lo.x+x1,lo.y+y1},true);
        Draw(cols,rows,cw,ch,Grid::TintTierOf(glow),TomeSchool(object),selected,solid,
             [&](float a,float b,float c,float d,unsigned rgb,float width,unsigned alpha){
            dl->AddLine({lo.x+a,lo.y+b},{lo.x+c,lo.y+d},Ink(rgb,static_cast<unsigned>(alpha*opacity)),width);
        },socket);
        dl->PopClipRect();
    });
    dl->PopClipRect();
}
inline void Rect(ImDrawList* dl,ImVec2 lo,ImVec2 hi,RE::TESBoundObject* object,
                 std::uint8_t glow,bool selected,float opacity=1.f,bool socket=false){
    Paint(dl,lo,1,1,hi.x-lo.x,hi.y-lo.y,object,glow,selected,[](int,int){return true;},opacity,socket);
}
} // namespace FUI::OuroborosItemFrame
