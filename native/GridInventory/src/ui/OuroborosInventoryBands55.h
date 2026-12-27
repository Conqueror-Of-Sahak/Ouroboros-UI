#pragma once
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosStatsPanel.h"
#include "ui/OuroborosStatsLayout.h"
#include "ui/UIRoot.h"
#include "ui/Theme.h"
#include "ui/Grid.h"
#include "game/OuroborosParty.h"
#include <algorithm>
#include <cfloat>
#include <string>

namespace FUI::OuroborosInventoryBands {
using Rect=OuroborosLayout::Rect;
inline void Type(ImDrawList* draw,Rect r,const std::string& text,float size,bool right=false){
    if(r.w<=1 || r.h<=1)return;
    auto* font=UIRoot::ReadableFont();
    const float width=font->CalcTextSizeA(size,FLT_MAX,0,text.c_str()).x;
    const float x=right?(std::max)(r.x,r.Right()-width):r.x;
    draw->PushClipRect({r.x,r.y},{r.Right(),r.Bottom()},true);
    draw->AddText(font,size,{x,r.y+(r.h-size)*.5f},IM_COL32(220,213,193,255),text.c_str());draw->PopClipRect();
}
inline void Plate(ImDrawList* dl,Rect r,float s){
    dl->AddRectFilled({r.x,r.y},{r.Right(),r.Bottom()},IM_COL32(16,16,15,185));
    dl->AddRectFilled({r.x,r.Bottom()-(std::max)(.75f,s)},{r.Right(),r.Bottom()},IM_COL32(130,125,110,140));
}
inline void Draw(const OuroborosLayout::Layout& l,const OuroborosParty::Snapshot* actor){
    auto* dl=ImGui::GetWindowDrawList();const float s=l.scale;
    const bool player=!actor||actor->actor.id==0x14;
    const auto owner=player?0x14u:actor->actor.id;
    const Rect bag{l.grid.x,l.grid.y-38*s,l.grid.w,30*s},party{l.left.x,bag.y,l.left.w,bag.h};
    Plate(dl,bag,s);Plate(dl,party,s);
    const auto label=[&](Rect r,const char* title,const std::string& value){
        r.x+=9*s;r.w-=18*s;
        Type(dl,{r.x,r.y,r.w*.52f,r.h},title,21*s);
        Type(dl,{r.x+r.w*.52f,r.y,r.w*.48f,r.h},value,17*s,true);
    };
    const int count=actor?(std::max)(1,static_cast<int>(actor->members.size())):1;
    int position=1;if(actor)for(int i=0;i<static_cast<int>(actor->members.size());++i)if(actor->members[i].id==owner){position=i+1;break;}
    const std::string capacity=player?std::to_string(Grid::SpaceUsed())+" / "+std::to_string(Grid::BoardOwnedCells())+" slots":std::to_string(actor->usedSlots)+" slots used";
    label(bag,"Backpack",capacity);label(party,"Party",std::to_string(position)+" / "+std::to_string(count));
    const auto foot=OuroborosStatsPanel::LedgerRect(l);
    const float y=foot.Bottom();
    const auto photoTop=OuroborosStatsLayout::Reference(l,{0,91,309,1}).y;
    const auto rail=IM_COL32(98,98,89,195);
    dl->AddRectFilled({l.left.x,photoTop},{l.left.x+3*s,y},rail);
    dl->AddRectFilled({l.left.Right()-3*s,photoTop},{l.left.Right(),y},rail);
}
}
