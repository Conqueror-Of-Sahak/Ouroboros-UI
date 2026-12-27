#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include "ui/OuroborosInventoryLayout79.h"
#include "ui/OuroborosInventoryFit79.h"

// Approved 1672 x 941 concept geometry normalized to a 1536-wide stage. No engine
// or ImGui dependencies: the renderer and regression tests use these numbers.
namespace FUI::OuroborosLayout
{
    struct Point { float x, y; };
    struct Rect
    {
        float x, y, w, h;
        float Right() const { return x + w; }
        float Bottom() const { return y + h; }
    };
    inline constexpr float kWidth = 1536.0f, kHeight = 864.0f;
    // The inventory contract is measured from the user-confirmed 6807 image.
    // General menu pages retain their established1536space; only the backpack
    // uses FitInventory and the uniformly normalized rectangles below.
    inline constexpr float kConceptToReference=1536.f/1672.f;
    inline constexpr Rect Concept(Rect r) {return {r.x*kConceptToReference,r.y*kConceptToReference,r.w*kConceptToReference,r.h*kConceptToReference};}
    namespace A79=OuroborosInventoryLayout79;
    inline constexpr Rect Approved(A79::Rect r) {return Concept({r.x,r.y,r.w,r.h});}
    inline constexpr float kSceneToReference=kConceptToReference*A79::SceneScale;
    inline constexpr float kGridWidth=1254.f;
    inline constexpr int kVisibleMainRows=A79::VisibleRows;
    inline constexpr float kMainCell=A79::Cell*kConceptToReference;
    inline constexpr float kSideCell=A79::StorageGrid.w/6.f*kConceptToReference;
    inline constexpr float kLeftExtension=0.f;
    inline constexpr float kGridCellWidth=kMainCell*A79::Columns;
    inline constexpr float kInventoryHeaderLift=0.f,kInventoryCoverSide=0.f,kInventoryCoverFoot=0.f;
    inline constexpr Rect kInventoryCover=Approved(A79::Outer);
    inline constexpr Rect kInventoryPanel=Approved(A79::GridFrame);
    inline constexpr Rect kBackpackGrid=Approved(A79::Grid);
    inline constexpr Rect kBackpackFrame=Approved(A79::GridFrame);
    inline constexpr int kSideColumns=6,kSideRows=3;
    inline constexpr Rect kStorageAccess=Approved(A79::StorageAccess);
    inline constexpr Rect kStorageFrame=Approved(A79::StorageFrame);
    inline constexpr Rect kQuestGrid=Approved(A79::StorageGrid);
    inline constexpr Rect kKeysGrid=kQuestGrid;
    inline constexpr std::array<Rect,2> kStorageTabs{{Approved(A79::StorageTabs[0]),Approved(A79::StorageTabs[1])}};
    inline constexpr Rect kCharacterIdentity=Approved(A79::Stats);
    inline constexpr Rect kIdentityPortrait=Approved(A79::Portrait);
    inline constexpr float kIdentityTileWidth=A79::Pools[0].bounds.w*kConceptToReference;
    inline constexpr std::array<Rect,3> kIdentityPools{{
        Approved(A79::Pools[0].bounds),Approved(A79::Pools[1].bounds),Approved(A79::Pools[2].bounds)
    }};
    inline constexpr Rect kIdentityName=Approved(A79::Name);
    inline constexpr Rect kIdentityRace=Approved(A79::Race);
    inline constexpr Rect kIdentityLevel=Approved(A79::Level);
    inline constexpr Rect kIdentityXP=Approved(A79::XP);
    inline constexpr Rect kIdentityXPCaption=Approved(A79::XPText);
    inline constexpr Rect kIdentityEquipment=Approved(A79::Scene({720,318,293,88}));
    inline constexpr Rect kIdentityResists=Approved(A79::Scene({720,433,293,71}));
    inline constexpr Rect kIdentityRegen=Approved(A79::Scene({720,510,293,75}));
    inline constexpr Rect kIdentityGold=Approved(A79::Scene({720,592,293,38}));
    inline constexpr float kCharacterShift=0.f,kPartyScale=1.f;
    inline constexpr Rect kPartyRoster=Approved(A79::Party);
    inline constexpr Rect kPartyBackdrop=kPartyRoster;
    inline constexpr float kStatsShift = 25.f, kStatsLift = 12.f;
    inline constexpr float kSlot = 64.0f, kGap = 6.0f;

    inline constexpr bool kInteriorMotion = true;
    inline constexpr float kMenuFraction = .78f;

    struct Layout
    {
        float scale;
        Point offset;
        Rect shell, outerFrame, left, right, wide, stats, grid;
        Rect inventoryPanel, character, characterArch, prompts;
        Rect navTitle, navBackdrop, viewport;
        std::array<Rect, 2> navNeighbours;
        std::array<Rect, 6> tabs;
        float cell;
        bool expandedBook;
        bool sharedContent=false;

        Rect Map(Rect r) const
        {
            return {offset.x + r.x * scale, offset.y + r.y * scale,
                    r.w * scale, r.h * scale};
        }
    };

    inline float Scale(float width, float height)
    {
        return kMenuFraction * (std::min)((std::max)(1.0f, width) / kWidth,
                          (std::max)(1.0f, height) / kHeight);
    }

    inline void MoveTabsToTop(Layout& layout)
    {
        constexpr float width=32.f;
        const float left=(kWidth-width*layout.tabs.size())*.5f;
        // Use the render target's top edge even when the book is compact or letterboxed.
        auto top=[&](Rect r) {
            auto result=layout.Map(r);
            result.y=r.y*layout.scale;
            return result;
        };
        constexpr float backdropWidth=1049.6f;
        constexpr float backdropLeft=(kWidth-backdropWidth)*.5f;
        // Leave a real screen gutter so the metal's top edge is never shaved
        // by the viewport. Native tab controls keep their authored positions.
        layout.navBackdrop=top({backdropLeft,4,backdropWidth,64});
        layout.navTitle=top({kWidth*.5f-112,8,224,34});
        constexpr float neighbourWidth=267, spacing=225;
        layout.navNeighbours={top({(kWidth-neighbourWidth)*.5f-spacing,4,neighbourWidth,40}),
                              top({(kWidth-neighbourWidth)*.5f+spacing,4,neighbourWidth,40})};
        for (std::size_t i=0; i<layout.tabs.size(); ++i)
            layout.tabs[i]=top({left+static_cast<float>(i)*width,52,width,20});
    }

    inline Layout Fit(float width, float height, int columns, bool expandedBook=false)
    {
        Layout l{};
        const float menuScale = Scale(width, height);
        l.expandedBook = expandedBook;
        l.scale = expandedBook ? 1.15f * menuScale : menuScale;
        l.viewport={0,0,width,height};
        l.offset = {(width - kWidth * l.scale) * .5f,
                    (height - kHeight * l.scale) * .5f};
        // Grow the book toward the side rails and the free space below it.
        // The top navigation stays anchored at the normal shared-menu scale.
        if (expandedBook) l.offset.y += .055f * kHeight * menuScale / kMenuFraction + menuScale;
        l.shell = l.Map({10, 20, 1516, 800});
        // Compact pages retain their centered interior and wider rim. The large
        // edition uses the same width, with the book and controls fitted together.
        constexpr float outerWidth = 1516.f * 1.15f;
        l.outerFrame = expandedBook ? l.shell : l.Map({(kWidth - outerWidth) * .5f, 20, outerWidth, 800});
        // Reference proportions: inventory, character and readable statistics.
        l.inventoryPanel = l.Map(kInventoryPanel);
        l.grid = l.Map(kBackpackGrid);
        l.right = l.grid;
        l.character = l.Map({1029+kCharacterShift,85,489,699});
        // The arch and actor keep their exact dimensions. This narrower hit
        // target trims the old empty side margins, clearing the equipment.
        l.characterArch = l.Map({1138+kCharacterShift,85,271,699});
        l.left = l.Map({1103+kStatsShift,88-kStatsLift,380,710});
        l.stats = l.left;
        l.prompts = l.Map({24,826,1488,28});
        l.wide = l.Map({24,96,1488,716});
        MoveTabsToTop(l);
        // Grid's existing out-of-bounds recovery repacks old placements;
        // ownership count, physical item footprints and progression are kept.
        // Keep the complete composition centered when letterboxed.
        l.cell = l.grid.w / (std::max)(1, columns);
        return l;
    }


    inline Rect InventoryShell(const Layout& l) {return l.Map(kInventoryCover);}
    inline std::array<Rect,2> NavigationDragons(const Layout& l) {
        const auto& b=l.navBackdrop;const float s=l.scale;
        return {{{b.x+24*s,b.y+2*s,72*s,60*s},
                 {b.Right()-96*s,b.y+2*s,72*s,60*s}}};
    }
    inline Layout FitInventory(float width,float height,int columns) {
        Layout l{};l.expandedBook=true;
        // Fit the visible composition, not the unused reference-stage margins.
        // A single scale keeps all artwork, fonts, cells and input targets aligned.
        const auto fit=OuroborosInventoryFit79::Fit(width,height);
        l.scale=fit.scale/kConceptToReference;
        l.offset={fit.offset[0],fit.offset[1]};
        l.viewport={0,0,width,height};
        l.shell=l.outerFrame=l.Map(kInventoryCover);
        l.inventoryPanel=l.Map(kInventoryPanel);
        l.grid=l.right=l.Map(kBackpackGrid);
        l.character=l.Map(Approved(A79::Character));
        l.characterArch=l.Map(Approved(A79::Aperture));
        l.left=l.stats=l.Map(kCharacterIdentity);
        l.prompts=l.Map(Approved(A79::Footer));
        l.wide=l.shell;
        l.navBackdrop=l.Map(Approved(A79::Navigation));
        l.navTitle={0,0,0,0};
        l.navNeighbours={l.Map(Approved(A79::NavTriggers[0])),l.Map(Approved(A79::NavTriggers[1]))};
        for(std::size_t i=0;i<l.tabs.size();++i)l.tabs[i]=l.Map(Approved(A79::NavTabs[i]));
        l.cell=l.grid.w/(std::max)(1,columns);
        return l;
    }
    inline Layout RosterLayout(const Layout& l) {return l;}

    inline bool NavigationHit(const Layout& layout,Point p) {
        auto contains=[&](const Rect& r){return p.x>=r.x && p.x<r.Right() && p.y>=r.y && p.y<r.Bottom();};
        for(const auto& r:layout.navNeighbours)if(contains(r))return true;
        for(const auto& r:layout.tabs)if(contains(r))return true;
        return false;
    }

    // Medallions sit just above the sidebar's top rail. Keep their complete
    // halos inside the screen, independently of the main window's clip.
    inline std::array<Point, 2> HeaderControls(const Layout& l)
    {
        const float y = (std::max)(42*l.scale, l.left.y-26*l.scale);
        return {{{l.left.Right()-82*l.scale, y}, {l.left.Right()-24*l.scale, y}}};
    }

    inline Rect PanelJoint(const Layout& l)
    {
        // Bracket centres line up with the metal side rails, four reference
        // pixels outside the panel's content edges, instead of in the carving.
        return {l.left.x-10*l.scale, l.left.y+364*l.scale,
                l.left.w+20*l.scale, 30*l.scale};
    }

    inline Point SortControl(const Layout& l)
    {
        // Centre the medallion on the lower-left rail intersection.
        return {l.grid.x-4*l.scale, l.grid.Bottom()+4*l.scale};
    }

    // Win32 gives client pixels; ImGui consumes render-target pixels.
    // Keep this reversible for cursor warps and test nonuniform scaling too.
    inline Point ClientToCanvas(Point p, Point client, Point canvas)
    {
        return {p.x * canvas.x / (std::max)(1.0f, client.x),
                p.y * canvas.y / (std::max)(1.0f, client.y)};
    }
    inline Point CanvasToClient(Point p, Point client, Point canvas)
    {
        return ClientToCanvas(p, canvas, client);
    }
}
