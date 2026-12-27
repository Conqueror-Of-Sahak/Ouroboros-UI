#include "../src/HUDRules.h"
#include "../src/VisualRules.h"
#include "../src/NavigationRules.h"
#include "../src/PerformanceRules.h"
#include "../src/WheelRules.h"
#include "../src/LootRules.h"
#include <cassert>
#include <limits>
#include <iostream>
#include "captured_menus.h"
using namespace OuroborosRules;
int main() {
    Context c{true,true,true,false,false,false,false,false,2};
    assert(ChooseSurface(c)==Surface::Gameplay);
    assert(!ShowResources(ChooseSurface(c),false));
    assert(ShowResources(ChooseSurface(c),true));
    c.gridOpen=true; c.gridState=1;
    assert(ChooseSurface(c)==Surface::Inventory);
    assert(ShowResources(ChooseSurface(c),false));
    c.paused=true; assert(ChooseSurface(c)==Surface::Inventory);
    c.gridState=2; assert(ChooseSurface(c)==Surface::Hidden); // Skills, loot, barter, inspection
    c.gridState=0; assert(ChooseSurface(c)==Surface::Hidden); // stale/missing bridge fails closed
    c.gridState=1;c.blockingMenu=true;assert(ChooseSurface(c)==Surface::Hidden); // nested dialogue/map
    c.blockingMenu=false;c.prismaFocus=true;assert(ChooseSurface(c)==Surface::Hidden);
    c.prismaFocus=false;c.gridOpen=false;c.vanillaInventory=true;assert(ChooseSurface(c)==Surface::Inventory);
    c.vanillaInventory=false;assert(ChooseSurface(c)==Surface::Hidden); // ordinary pause
    c.paused=false;c.hudOpen=false;assert(ChooseSurface(c)==Surface::Hidden);
    c.hudOpen=true;c.inGame=false;assert(ChooseSurface(c)==Surface::Hidden);
    assert(!PassiveMenu("GridInventoryMenu") && !PassiveMenu("Book Menu") && !PassiveMenu("PrismaUI_FocusMenu"));
    assert(PassiveMenu("TrueHUD") && PassiveMenu("HUD Menu"));
    // v0.4 regression: a normal Fader Menu made both gameplay and Backpack
    // permanently hidden. These are the real flags documented by CommonLib.
    constexpr std::uint32_t faderFlags = (1u<<1) | (1u<<6) | (1u<<11) | (1u<<15);
    c = Context{true,true,true,false,false,false,false,false,2};
    c.blockingMenu = BlocksMenu("Fader Menu",faderFlags);
    assert(!c.blockingMenu && ChooseSurface(c)==Surface::Gameplay);
    c.gridOpen=true;c.gridState=1;c.paused=true;
    assert(ChooseSurface(c)==Surface::Inventory);
    assert(!BlocksMenu("CustomAlwaysOpenHUD",faderFlags));
    assert(!BlocksMenu("Overlay Menu",0));
    assert(!BlocksMenu("Debug Text Menu",0));
    assert(!BlocksMenu("OuroborosLevelUpHUD",0x8840));
    assert(BlocksMenu("OuroborosLevelUpHUD",0x8840 | (1u<<2)));
    assert(BlocksMenu("OuroborosLevelUpChooser",0x8840));
    // An always-open flag must never override input/pause/modal behavior.
    for(unsigned bit:{0u,2u,3u,4u,5u,13u,17u,22u,24u})
        assert(BlocksMenu("CustomMenu",faderFlags|(1u<<bit)));
    assert(BlocksMenu("Fader Menu",faderFlags|(1u<<2)));
    assert(BlocksMenu("UnknownTransientMenu",0));
    for(auto name:{"MapMenu","Dialogue Menu","BarterMenu","Book Menu","PrismaUI_FocusMenu"}) {
        c.blockingMenu=BlocksMenu(name,(1u<<2)|(1u<<3));
        assert(ChooseSurface(c)==Surface::Hidden);
    }
    assert(!BlocksMenu("InventoryMenu",(1u<<0)|(1u<<2)));
    assert(!BlocksMenu("GridInventoryMenu",(1u<<0)|(1u<<2)));
    c.blockingMenu=false;c.gridState=2;
    assert(ChooseSurface(c)==Surface::Hidden); // other inventory tabs remain hidden
    // Replay the exact six visibility snapshots provided by the user.
    // The previous adapter misclassified BTPS/SkyParkour input IDs as menus.
    for(const auto& sample : CapturedMenus::snapshots) {
        auto replay=sample.context;
        replay.blockingMenu=false;
        for(const auto& menu : sample.menus)
            replay.blockingMenu |= BlocksMenu(menu.name,menu.flags);
        assert(ChooseSurface(replay)==sample.expected);
    }
    // Real menu flags must still win even for the same overlay names.
    for(auto name:{"BTPS Ovelay Menu","BTPS Menu","SkyParkour"}) {
        assert(!BlocksMenu(name,0x942));
        assert(!BlocksMenu(name,0x2001942));
        for(unsigned bit:{0u,2u,3u,4u,5u,13u,17u,22u,24u})
            assert(BlocksMenu(name,0x942|(1u<<bit)));
    }
    for(auto name:{"Loading Menu","Main Menu","RaceSex Menu","Journal Menu","Dialogue Menu"}) {
        assert(BlocksMenu(name,AlwaysOpenFlag)); // no input/pause flag during load
        assert(BlocksMenu(name,0));
    }
    assert(GameplayHUDMode("All") && GameplayHUDMode("StealthMode"));
    assert(!GameplayHUDMode("CartMode") && !GameplayHUDMode("VATSPlayback") && !GameplayHUDMode("MovementDisabled"));
    using namespace OuroborosWheel;
    Keys keys;
    assert(keys.Process(16,true,false,true).action==Action::Previous);
    assert(keys.Process(16,false,false,true).action==Action::None); // held: no repeated spin
    assert(keys.Process(16,false,true,false).consume); // owned release survives menu
    assert(!keys.Process(19,true,false,false).consume); // menus keep vanilla keys
    keys.Process(42,true,false,true);
    assert(!keys.Process(18,true,false,true).consume); // Shift bypass
    keys.Process(42,false,true,true);
    assert(keys.Process(18,true,false,true).action==Action::Next);
    keys.Process(18,false,true,true);
    assert(keys.Process(19,true,false,true).action==Action::Use);
    assert(!keys.Process(17,true,false,true).consume); // movement untouched
    assert(Slot(-1,6)==5 && Slot(6,6)==0 && Slot(-7,6)==5);
    assert(FlaskTypeForStep(0)==0 && FlaskTypeForStep(1)==2 && FlaskTypeForStep(2)==1 && FlaskTypeForStep(3)==0);
    GamepadFlaskKeys gkeys;
    assert(gkeys.Process(0x0002u,true,false,true).action==GamepadAction::NextPotion);
    assert(gkeys.Process(0x0002u,false,false,true).action==GamepadAction::None); // held D-Down does not repeat
    assert(gkeys.Process(0x0002u,false,true,false).consume); // release stays owned across menu open
    assert(!gkeys.Process(0x4000u,true,false,false).consume); // menus keep vanilla X
    assert(gkeys.Process(0x4000u,true,false,true).action==GamepadAction::UsePotion);
    assert(gkeys.Process(0x4000u,false,true,true).consume);
    assert(!gkeys.Process(0x1000u,true,false,true).consume); // A button untouched
    OuroborosLoot::Queue loot;
    loot.Push(15,"Gold","gold",5,0);loot.Push(15,"Gold","gold",5,100);loot.Push(15,"Gold","gold",5,200);
    assert(loot.Rows().size()==1 && loot.Rows()[0].count==15);
    loot.Push(25,"Tome","book",1,210);
    assert(loot.Rows().size()==2);
    loot.Expire(4700);assert(loot.Rows().size()==1);
    loot.Expire(4710);assert(loot.Rows().empty());
    // Every viewport uses one uniform transform. Glyph aspect ratio survives,
    // and changing aperture height affects only clipping, never glyph scaling.
    for(double width:{320.,500.,800.}) for(double target:{260.,499.2,780.}) {
        auto fit=CompassFit(width,target,40.56);
        assert(fit.xScale==fit.yScale);
        assert(std::abs(width*fit.xScale-target)<1e-9);
        assert(std::abs(fit.localClipHeight*fit.yScale-40.56)<1e-9);
        auto taller=CompassFit(width,target,60.);
        assert(taller.xScale==fit.xScale && taller.yScale==fit.yScale);
    }
    assert(CompassFit(0,500,40).xScale==0);
    assert(CompassFit(500,std::numeric_limits<double>::quiet_NaN(),40).xScale==0);
    // Exact view matching must preserve all unrelated views and callbacks.
    using namespace OuroborosVisuals;
    assert(IsOriginalFlaskView("TrueFlasksNG/TrueFlasksWidgetIndex.html"));
    assert(IsOriginalFlaskView("TRUEFLASKSNG\\TrueFlasksWidgetIndex.HTML"));
    for (const char* path : {"OuroborosHUD/index.html", "GridInventory/index.html",
        "Other/TrueFlasksWidgetIndex.html", "TrueFlasksNG/TrueFlasksWidgetIndex.html.bak", ""})
        assert(ViewPath(path,true) == path);
    assert(ViewPath(nullptr,true) == nullptr);
    const char* original = "TrueFlasksNG/TrueFlasksWidgetIndex.html";
    assert(ViewPath(original,false) == original);
    assert(std::string_view(ViewPath(original,true)) == "OuroborosHUD/blank-flasks.html");
    assert(WidgetKey("4294967295") && !WidgetKey("__proto__") && !WidgetKey("123\""));
    // TrueHUD's global coordinates must map to the same centered stage as
    // Prisma at 16:9, 21:9 and 4:3, including mirrored scale and invalid clips.
    for (double scale : {.5, 2./3., 1., 2.}) for (double margin : {0., 128., 640.}) {
        auto r=ToStage(margin+100*scale,40+250*scale,margin+500*scale,40+258*scale,margin,40,scale);
        assert(std::abs(r.x-100)<1e-6 && std::abs(r.y-250)<1e-6);
        assert(std::abs(r.w-400)<1e-6 && std::abs(r.h-8)<1e-6);
        auto mirror=ToStage(margin+500*scale,40+258*scale,margin+100*scale,40+250*scale,margin,40,scale);
        assert(std::abs(mirror.x-r.x)<1e-6 && std::abs(mirror.h-r.h)<1e-6);
    }
    assert(ToStage(0,0,0,8,0,0,1).w==0);
    assert(ToStage(0,0,500,8,0,0,0).w==0);
    assert(ToStage(2200,0,2500,8,0,0,1).w==0);
    assert(ToStage(0,0,std::numeric_limits<double>::infinity(),8,0,0,1).w==0);
    // Absolute bearings cross north continuously. All four quadrants use the
    // calibrated ring, while the marker itself retains one uniform scale.
    using namespace OuroborosNavigation;
    auto north=Position(0,0),east=Position(90,0),south=Position(180,0),west=Position(270,0);
    assert(north.x==700 && north.y==366);
    assert(east.x==1034 && std::abs(east.y-700)<1e-8);
    assert(std::abs(south.x-700)<1e-8 && south.y==1034);
    assert(west.x==366 && std::abs(west.y-700)<1e-8);
    assert(std::abs(Position(1,359).x-Position(2,0).x)<1e-8);
    for(double heading:{0.,90.,180.,270.,359.}) {
        assert(std::abs(*Heading(100-heading*2,100,-620)-heading)<1e-8);
        assert(std::abs(*Heading(-100+heading*2,-100,620)-heading)<1e-8);
        for(double bearing:{0.,45.,90.,180.,270.,359.}) {
            const auto p=Position(bearing,heading);
            const double nx=(p.x-CenterX)/RadiusX,ny=(p.y-CenterY)/RadiusY;
            assert(std::abs(nx*nx+ny*ny-1)<1e-8);
        }
    }
    assert(!Heading(0,0,0)); assert(!Heading(std::numeric_limits<double>::quiet_NaN(),0,360));
    for(auto dims:{Point{10,20},Point{40,10},Point{12,12}}) {
        const double scale=GlyphScale(dims.x,dims.y,100,280./1400.,20.);
        assert(std::abs(std::max(dims.x,dims.y)*scale-std::min(MaxGlyphArtSize,20./(280./1400.)))<1e-8);
        assert(std::abs((dims.x*scale)/(dims.y*scale)-dims.x/dims.y)<1e-8);
    }
    assert(GlyphScale(0,10,100,280./1400.,20.)==0 && GlyphScale(20,20,0,280./1400.,20.)==0);
    // A smaller housing must not shrink marker size, except the safety cap
    // at the minimum housing width. Far-away symbols retain >=90% size.
    for(double housing:{280.,360.,520.,600.}) {
        const double scale=housing/1400.;
        const double icon=GlyphScale(24,48,100,scale,20.)*48*scale;
        assert(icon>19.8 && icon<=20.00001);
        assert(GlyphScale(24,48,20,scale,20.)*48*scale>=icon*.9-1e-8);
    }
    assert(GlyphScale(20,20,100,0,20)==0);
    assert(GlyphScale(20,20,100,.25,std::numeric_limits<double>::quiet_NaN())==0);
    assert(ValidBar(-200,-4,200,4)); assert(!ValidBar(1,0,0,4));
    assert(!ValidBar(0,0,200,std::numeric_limits<double>::infinity()));
    // Quiet inventory: six scans/minute instead of 240; events refresh promptly
    // without being lost during the debounce interval.
    OuroborosPerformance::InventoryRefresh refresh;
    int scans=0;
    for(int ms=0;ms<60000;ms+=33) scans+=refresh.Poll(ms,false);
    assert(scans==6);
    refresh={};assert(refresh.Poll(0,false));assert(!refresh.Poll(50,true));
    assert(!refresh.Poll(199,false));assert(refresh.Poll(200,false));
    assert(!refresh.Poll(9999,false));assert(refresh.Poll(10200,false));
    // Cached renderer focus cannot leak across a menu epoch or remain trusted
    // after a stalled worker. Samples at the documented deadline remain valid.
    using OuroborosPerformance::FocusBlocks;
    OuroborosPerformance::FocusSample focus;
    assert(FocusBlocks(focus,0,1000));
    focus={false,1000,5};
    assert(!FocusBlocks(focus,5,1000));
    assert(!FocusBlocks(focus,5,1250));
    assert(FocusBlocks(focus,5,1251));
    assert(FocusBlocks(focus,6,1000));
    assert(FocusBlocks(focus,5,999));
    focus.focused=true;assert(FocusBlocks(focus,5,1001));
    std::cout<<"Captured menu snapshots, flask handoff, circular bearings, glyph aspect ratio and native bar bounds passed\n";
}
