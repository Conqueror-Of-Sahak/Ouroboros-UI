#include "game/OuroborosCharacterRules.h"
#include "game/OuroborosCharacterControls.h"
#include <cassert>
#include <array>
#include <limits>
#include <iostream>
using namespace FUI;
int main(){
    unsigned cases=0;
    for(const auto screen:std::array<std::array<float,2>,6>{{{1280,720},{1920,1080},{2560,1440},{3440,1440},{3840,2160},{1280,1024}}}){
        const auto [w,h]=screen;
        const auto room=OuroborosCharacterRules::Room(w,h);
        const auto l=OuroborosLayout::FitInventory(w,h,10);
        const auto panel=OuroborosCharacterRules::Panel(l,w);
        assert(panel.x>l.inventoryPanel.Right()&&panel.Right()<OuroborosLayout::InventoryShell(l).Right());
        assert(room.x>=l.characterArch.x&&room.Right()<=l.characterArch.Right());
        const auto base=l.Map(OuroborosLayout::Approved(OuroborosInventoryLayout79::Base));
        assert(room.y>l.characterArch.y&&room.Bottom()>base.y&&room.Bottom()<base.Bottom());
        const float fit=std::min(w*.988f/1616.f,h*.988f/930.f);
        const float x=(w-1616.f*fit)*.5f-28.f*fit,y=(h-930.f*fit)*.5f-4.f*fit;
        assert(std::fabs(room.x-(x+703.f*fit))<.01f&&std::fabs(room.y-(y+199.f*fit))<.01f);
        assert(std::fabs(room.w-275.f*fit)<.01f&&std::fabs(room.h-640.f*fit)<.01f);
        assert(std::fabs(room.w/room.h-275.f/640.f)<.0001f);
        assert(room.y>0&&room.Bottom()<h&&room.h>0);
        assert(l.prompts.Bottom()<=h);
        assert(l.grid.Right()<=l.prompts.x||l.prompts.Right()<=l.grid.x||l.grid.Bottom()<=l.prompts.y||l.prompts.Bottom()<=l.grid.y);
        assert(room.Bottom()<l.prompts.y);
        const auto portrait=OuroborosCharacterRules::Portrait(.5f,.2f,room.h/h,w/h);
        assert(OuroborosPortraitRules::Valid(portrait));
        assert(std::fabs(portrait.w*w/(portrait.h*h)-float(OuroborosPortraitRules::Width)/OuroborosPortraitRules::Height)<.001f);
        assert(portrait.y<.2f&&portrait.y+portrait.h>.2f);
        ++cases;
    }
    for(unsigned mask=0;mask<64;++mask){
        const bool session=mask&1,enabled=mask&2,inventory=mask&4,normal=mask&8,blocked=mask&16,loaded=mask&32;
        const bool shown=OuroborosCharacterRules::Visible(session,enabled,inventory,normal,blocked,loaded);
        assert(shown==(mask==47));++cases;
    }
    assert(!OuroborosPortraitRules::Valid(OuroborosCharacterRules::Portrait(.5f,.2f,.7f,0)));
    assert(!OuroborosPortraitRules::Valid(OuroborosCharacterRules::Portrait(std::numeric_limits<float>::quiet_NaN(),.2f,.7f,1.7f)));
    assert(!OuroborosPortraitRules::Valid(OuroborosCharacterRules::Portrait(.01f,.02f,.9f,1.7f)));
    // No portrait on open, then one at the delay, then only at the next milestone.
    assert(!OuroborosPortraitRules::Due(2.99,24,0,false));
    assert(OuroborosPortraitRules::Due(3,24,0,false));
    assert(!OuroborosPortraitRules::Due(30,24,24,true));
    assert(OuroborosPortraitRules::Due(3,25,24,true));
    using namespace OuroborosCharacterControls;
    assert(Filter(.1f,.1f).x==0&&Filter(.2f,0).x==0);
    assert(Filter(std::numeric_limits<float>::quiet_NaN(),0).x==0);
    const auto diagonal=Filter(1,1);assert(std::hypot(diagonal.x,diagonal.y)<=1.00001f);
    View at30,at144;
    for(int i=0;i<30;++i)at30.Step(Filter(1,0),1.f/30);
    for(int i=0;i<144;++i)at144.Step(Filter(1,0),1.f/144);
    assert(std::fabs(at30.yaw-at144.yaw)<.0001f);
    assert(std::fabs(at30.yaw-Pi*.75f)<.0001f);
    for(int i=0;i<600;++i)at30.Step(Filter(1,1),1.f/60);
    assert(std::fabs(at30.yaw)<=Pi&&at30.pitch<=Pi/15);
    View hitch;hitch.Step(Filter(1,0),10);assert(hitch.yaw<Pi*.04f);
    View left;left.Step(Filter(-1,0),.05f);assert(left.yaw<0);
    const auto unchanged=left.yaw;left.Step({},.05f);assert(left.yaw==unchanged);
    left={};assert(left.yaw==0&&left.pitch==0);
    std::cout<<cases<<" layout and visibility cases plus portrait edge/milestone checks passed\n";
}
