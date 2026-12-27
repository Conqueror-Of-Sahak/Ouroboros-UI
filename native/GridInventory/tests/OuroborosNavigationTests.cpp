#include "ui/OuroborosNavigationRules.h"
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosBackdropFeather.h"
#include "ui/OuroborosThemeRules.h"
#include <cassert>
#include <cmath>
#include <iostream>
#include <vector>
using namespace FUI::OuroborosNavigationRules;

// The backdrop must fade at its actual bounds without shifting or tiling the
// source crop. Check visible opacity and shared mesh edges independently of ImGui.
static void TestBackdropFeather(FUI::OuroborosLayout::Rect bounds,float scale)
{
    namespace Feather=FUI::OuroborosBackdropFeather;
    auto near=[](float a,float b){return std::abs(a-b)<.002f;};
    assert(Feather::Alpha(0)==0 && Feather::Alpha(1)==204);
    assert(Feather::Alpha(.5f)==102 && Feather::Alpha(.25f)==51);
    constexpr std::array<float,5> expected{0.f,.15625f,.5f,.84375f,1.f};
    for(int i=0;i<5;++i)assert(near(Feather::Smoothstep(i*.25f),expected[i]));
    for(auto source:{FUI::OuroborosLayout::Point{2560,1440},{32768,256},{1024,2048}}) {
        const auto uv=Feather::CoverUV(source.x,source.y,bounds.w,bounds.h);
        assert(near(uv.x*2+uv.w,1) && near(uv.y*2+uv.h,1));
        assert(near((uv.w*source.x)/(uv.h*source.y),bounds.w/bounds.h));
        assert(near(uv.w,1) || near(uv.h,1)); // cover uses one complete source axis
        std::vector<Feather::Quad> mesh;
        Feather::Quads(bounds,source.x,source.y,scale,[&](const auto& q){mesh.push_back(q);});
        assert(mesh.size()==81);
        double area=0;bool fullCenter=false,quarterCorner=false;
        for(std::size_t i=0;i<mesh.size();++i) {
            const auto& q=mesh[i];
            const float width=q[1].position.x-q[0].position.x,height=q[3].position.y-q[0].position.y;
            assert(width>0 && height>0);area+=width*height;
            fullCenter|=std::all_of(q.begin(),q.end(),[](const auto& v){return v.opacity==1.f;});
            for(const auto& v:q) {
                const float x=v.position.x-bounds.x,y=v.position.y-bounds.y;
                assert(x>=-.002f && x<=bounds.w+.002f && y>=-.002f && y<=bounds.h+.002f);
                assert(v.opacity>=0 && v.opacity<=1 && v.uv.x>=0 && v.uv.x<=1 && v.uv.y>=0 && v.uv.y<=1);
                if(near(x,0)||near(x,bounds.w)||near(y,0)||near(y,bounds.h))assert(v.opacity==0);
                if(near(x,36*scale)&&near(y,6*scale)){assert(v.opacity==.25f);quarterCorner=true;}
                assert(near((v.uv.x-uv.x)/uv.w*bounds.w,x));
                assert(near((v.uv.y-uv.y)/uv.h*bounds.h,y));
            }
            auto same=[&](const auto& a,const auto& b) {
                return near(a.position.x,b.position.x)&&near(a.position.y,b.position.y)
                    &&near(a.uv.x,b.uv.x)&&near(a.uv.y,b.uv.y)&&a.opacity==b.opacity;
            };
            if(i%9) {assert(same(mesh[i-1][1],q[0]));assert(same(mesh[i-1][2],q[3]));}
            if(i>=9) {assert(same(mesh[i-9][3],q[0]));assert(same(mesh[i-9][2],q[1]));}
        }
        assert(fullCenter && quarterCorner);
        assert(std::abs(area-bounds.w*bounds.h)<bounds.w*bounds.h*.00001);
    }
    const auto tight=Feather::AxisKnots(8,72);
    assert(tight.front().position==0 && tight.back().position==8);
    for(std::size_t i=0;i<tight.size();++i) {
        assert(tight[i].position>=0 && tight[i].position<=8);
        assert(near(tight[i].position+tight[tight.size()-1-i].position,8));
        assert(tight[i].opacity==tight[tight.size()-1-i].opacity);
        if(i)assert(tight[i].position>=tight[i-1].position);
    }
}

int main() {
    assert(!BlocksNavigation("OuroborosLevelUpHUD",(1u<<6)|(1u<<11)));
    for(auto [name,flags] : std::array<std::pair<std::string_view,std::uint32_t>,9>{{
        {"CastingBar",0x942},{"TrueHUD",0x942},{"BTPS Menu",0x942},{"HUD Menu",0x18942},
        {"SkyParkour",0x2001942},{"BTPS Ovelay Menu",0x942},{"BestiaryWidget",0x18842},
        {"Fader Menu",0x8842},{"Cursor Menu",0x8840}}}) assert(!BlocksNavigation(name,flags));
    assert(!BlocksNavigation("GridInventoryMenu",0x8CCC));
    assert(BlocksNavigation("Custom modal",0x10));
    assert(BlocksNavigation("Unknown input",0x8));
    assert(BlocksNavigation("Unknown transient",0));
    using namespace FUI::OuroborosThemeRules;
    assert(MovieName("Interface/Quest%5FJournal.swf")=="quest_journal");
    assert(MovieName("file:///Data/Interface/QUEST%5fJOURNAL.SWF?cache=1#section")=="quest_journal");
    assert(MovieName("Interface\\StartMenu.swf")=="startmenu");
    assert(MovieName("Interface/bad%ZZ.swf")=="bad%zz");
    assert(!ReleaseFirstPaint(false,0));assert(!ReleaseFirstPaint(false,1799));
    assert(ReleaseFirstPaint(false,1800));assert(ReleaseFirstPaint(true,10));
    // Wrap in both directions through every retained and new page.
    assert(Step(Destination::kBackpack,-1)==Destination::kSystem);
    assert(Step(Destination::kMap,1)==Destination::kJournal);
    auto page=Destination::kBackpack;
    for(int i=0;i<kTabCount;++i)page=Step(page,1);
    assert(page==Destination::kBackpack);
    assert(kTabCount==6);
    for(const auto from:kTabs)for(const auto to:kTabs)
        assert(AnimateTabChange(from,to)==(from!=to && !IsWorldTab(from) && !IsWorldTab(to)));
    assert(!AnimateTabChange(Destination::kEffects,Destination::kSpells));
    assert(Step(Destination::kJournal,1)==Destination::kSystem);
    assert(Step(Destination::kGeneralStats,1)==Destination::kBackpack);
    assert(Step(Destination::kSystem,1)==Destination::kBackpack);
    for (int i=0;i<3;++i) assert(JournalIndex(kJournalPages[i])==i);
    assert(NeedsTabRequest(Destination::kSkills,Destination::kSkills,true));
    assert(!NeedsTabRequest(Destination::kSkills,Destination::kSkills,false));
    assert(!NeedsTabRequest(Destination::kMap,Destination::kMap,true));
    assert(NeedsTabRequest(Destination::kSkills,Destination::kSpells,false));
    assert(!IsNative(Destination::kSkills) && IsGrid(Destination::kSkills));
    assert(IsNative(Destination::kMap) && !IsGrid(Destination::kMap));
    assert(IsGrid(Destination::kEffects) && !IsNative(Destination::kEffects));
    assert(Step(Destination::kSpells,1)==Destination::kSkills);
    assert(Step(Destination::kEffects,1)==Destination::kSkills);
    assert(Step(Destination::kSkills,1)==Destination::kMap);
    OpenMenus world{}, grid{true}, tree{false,true}, map{false,false,true}, journal{false,false,false,true};
    for(auto s:{world,grid,tree,map}) {
        assert(Decide(Key::kJournal,s,false,false)==ButtonAction::kJournal);
        assert(Decide(Key::kInventory,s,false,false)==ButtonAction::kInventory);
        assert(Decide(Key::kOther,s,false,false)==ButtonAction::kPass);
    }
    assert(Decide(Key::kJournal,journal,false,false)==ButtonAction::kPass);
    assert(Decide(Key::kJournal,grid,false,true)==ButtonAction::kPass);
    // Cancel remains native inside every menu, including child dialogs.
    assert(Decide(Key::kCancel,world,false,false)==ButtonAction::kBlockTween);
    assert(Decide(Key::kTween,world,false,false)==ButtonAction::kBlockTween);
    for(auto s:{grid,tree,map,journal})assert(Decide(Key::kCancel,s,false,false)==ButtonAction::kPass);
    for(auto k:{Key::kJournal,Key::kInventory,Key::kLeft,Key::kRight,Key::kCancel,Key::kTween,Key::kMouse})
        assert(Decide(k,grid,true,false,true,true)==ButtonAction::kPass);
    // Keyboard navigation routes the shared tabs; grid shoulders keep their existing input owner.
    assert(Decide(Key::kLeft,grid,false,false)==ButtonAction::kLeft);
    assert(Decide(Key::kLeft,grid,false,true)==ButtonAction::kPass);
    assert(Decide(Key::kRight,grid,false,true)==ButtonAction::kPass);
    assert(Decide(Key::kRight,map,false,false)==ButtonAction::kRight);
    assert(Decide(Key::kLeft,tree,false,false)==ButtonAction::kLeft);
    assert(Decide(Key::kLeft,journal,false,false)==ButtonAction::kLeft);
    assert(Decide(Key::kLeft,journal,false,true)==ButtonAction::kPass);
    assert(Decide(Key::kMouse,journal,false,false,true)==ButtonAction::kMouse);
    assert(Decide(Key::kMouse,journal,false,true,true)==ButtonAction::kPass);
    for (auto d:kJournalPages) assert(Matches(d,journal) && !Matches(d,map));
    assert(Decide(Key::kMouse,map,false,false,false,false)==ButtonAction::kPass);
    assert(Decide(Key::kMouse,map,false,false,true,false)==ButtonAction::kMouse);
    assert(Decide(Key::kMouse,map,false,false,false,true)==ButtonAction::kMouse);
    assert(Decide(Key::kMouse,world,false,false,true,false)==ButtonAction::kPass);
    // Never open a second native menu while the first is still closing.
    Transition t;t.Request(Destination::kSkills);
    assert(t.Advance(grid,false,false)==Action::kClose);
    for(int i=0;i<12;++i)assert(t.Advance(grid,false,false)==Action::kWait);
    assert(t.Advance(world,false,false)==Action::kOpen);
    assert(t.Advance(world,false,false)==Action::kWait);
    assert(t.Advance(tree,false,false)==Action::kWait);
    assert(t.Advance(grid,false,false)==Action::kDone);
    assert(t.Advance(tree,false,false)==Action::kWait);
    t.Request(Destination::kSpells);
    assert(t.Advance(tree,false,false)==Action::kClose);
    assert(t.Advance(world,false,false)==Action::kOpen);
    assert(t.Advance(grid,false,false)==Action::kDone);
    t.Request(Destination::kMap);
    assert(t.Advance(grid,false,false)==Action::kClose);
    assert(t.Advance(world,false,false)==Action::kOpen);
    assert(t.Advance(map,false,false)==Action::kDone);
    t.Request(Destination::kSkills);
    assert(t.Advance(map,false,false)==Action::kClose);
    assert(t.Advance(world,false,false)==Action::kOpen);
    assert(t.Advance(tree,false,false)==Action::kWait);
    assert(t.Advance(grid,false,false)==Action::kDone);
    t.Request(Destination::kJournal);
    assert(t.Advance(map,false,false)==Action::kClose);
    assert(t.Advance(world,true,false)==Action::kAbort); // interrupted by dialogue/loading
    assert(t.phase==Phase::kIdle&&t.target==Destination::kNone);
    t.Request(Destination::kMap);
    assert(t.Advance(tree,false,false)==Action::kClose);
    assert(t.Advance(tree,false,true)==Action::kAbort); // timed-out native close
    t.Request(Destination::kGameplay);
    assert(t.Advance(journal,false,false)==Action::kClose);
    assert(t.Advance(world,false,false)==Action::kDone);
    // The reference tab strip stays above the panels at every fitted aspect ratio.
    for(auto size:{FUI::OuroborosLayout::Point{1280,720},{1920,1080},{2560,1440},{3440,1440},{1600,1200}}) {
        auto l=FUI::OuroborosLayout::Fit(size.x,size.y,12);
        assert(l.tabs.size()==kTabCount);
        assert(std::abs((l.tabs.front().x+l.tabs.back().Right())*.5f-(l.offset.x+FUI::OuroborosLayout::kWidth*.5f*l.scale))<.01f);
        FUI::OuroborosLayout::MoveTabsToTop(l);
        TestBackdropFeather(l.navBackdrop,l.scale);
        for(auto tab:l.tabs) {
            assert(std::abs(tab.y-52*l.scale)<.001f);
            assert(tab.x>=0&&tab.Right()<=size.x);
            // Each pip has its own target below the raised text-only title.
            assert(tab.y>=l.navTitle.Bottom()-.001f);
            assert(std::abs(tab.w-32*l.scale)<.001f);
            assert(std::abs(tab.h-20*l.scale)<.001f);
            assert(tab.Bottom()<=l.inventoryPanel.y);
            assert(tab.Bottom()<=l.Map({0,176,1,1}).y+.001f);
        }
    }
    std::cout<<"Navigation rules, unchanged input, serialized transitions, screen-top geometry and four-edge backdrop feather passed.\n";
}
