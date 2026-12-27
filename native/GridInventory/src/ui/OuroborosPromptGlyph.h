#include "ui/OuroborosTypography.h"
#pragma once
#include <imgui.h>
#include <string_view>
#include <cfloat>

namespace FUI::OuroborosPromptGlyph {
inline void Draw(ImDrawList* dl,ImVec2 p,float s,std::string_view key,ImU32 color) {
    auto v=[&](float x,float y){return ImVec2(p.x+x*s,p.y+y*s);};
    const ImU32 dark=IM_COL32(17,20,25,255);
    const bool mouse=key=="RMB"||key=="LMB"||key=="Mouse"||key=="Drag"||key=="Click"||key=="Wheel";
    if(mouse){
        dl->AddRectFilled(v(7,1),v(25,29),dark,8*s);dl->AddRect(v(7,1),v(25,29),color,8*s,0,s);
        if(key=="RMB")dl->AddRectFilled(v(17,4),v(23,14),color,2*s);
        if(key=="LMB"||key=="Click")dl->AddRectFilled(v(9,4),v(15,14),color,2*s);
        dl->AddLine(v(16,2),v(16,15),color,s);dl->AddLine(v(8,15),v(24,15),color,s);
        dl->AddRectFilled(v(15,6),v(17,12),color,s);return;
    }
    if(key=="D-pad"){
        ImVec2 points[]={v(12,1),v(20,1),v(20,11),v(30,11),v(30,19),v(20,19),v(20,29),v(12,29),v(12,19),v(2,19),v(2,11),v(12,11)};
        dl->AddPolyline(points,12,color,ImDrawFlags_Closed,1.3f*s);return;
    }
    if(key=="View"){
        dl->AddRect(v(4,4),v(21,21),color,2*s);dl->AddRectFilled(v(10,10),v(27,27),dark,2*s);dl->AddRect(v(10,10),v(27,27),color,2*s);return;
    }
    const bool stick=key=="L stick"||key=="R stick"||key=="L3"||key=="R3";
    const bool circle=stick||key=="A"||key=="B"||key=="X"||key=="Y";
    if(circle){dl->AddCircleFilled(v(16,15),12*s,dark);dl->AddCircle(v(16,15),12*s,color,0,1.4f*s);}
    else{dl->AddRectFilled(v(1,3),v(31,27),dark,3*s);dl->AddRect(v(1,3),v(31,27),color,3*s,0,s);}
    std::string_view label=stick?key.substr(0,1):key;
    const float size=OuroborosTypography::Key*s;
    auto* font=ImGui::GetFont();auto extent=font->CalcTextSizeA(size,FLT_MAX,0,label.data(),label.data()+label.size());
    dl->AddText(font,size,v(16-extent.x/(2*s),15-extent.y/(2*s)),color,label.data(),label.data()+label.size());
    if(key=="L3"||key=="R3") {dl->AddLine(v(12,1),v(16,5),color,1.5f*s);dl->AddLine(v(16,5),v(20,1),color,1.5f*s);}
}
}
