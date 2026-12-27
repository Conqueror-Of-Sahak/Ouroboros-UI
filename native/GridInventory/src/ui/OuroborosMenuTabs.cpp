#include "ui/OuroborosMenuTabs.h"
#include "ui/OuroborosConceptNavigation62.h"
#include "ui/OuroborosBackdropFeather.h"
#include "ui/OuroborosBookCover.h"
#include "ui/OuroborosTypography.h"
#include "ui/OuroborosButtonAudio.h"
#include "ui/OuroborosMenuController.h"

#include "ui/Grid.h"
#include "ui/OuroborosTabBar.h"
#include "ui/Sfx.h"
#include "ui/Theme.h"
#include "ui/UIRoot.h"
#include "ui/OuroborosPages.h"
#include "ui/OuroborosFogMorph.h"

#include <algorithm>
#include <atomic>
#include <cmath>
#include <cfloat>

namespace FUI::OuroborosMenuTabs
{
    namespace
    {
        std::atomic<int> g_page{0},g_requestedPage{0};
        struct HeaderRange { ImDrawList* list;unsigned first,last; };
        std::vector<HeaderRange> g_headerRanges;
        int g_headerFrame=-1,g_clippedFrame=-1;

    }

    Page CurrentPage()
    {
        return static_cast<Page>((std::clamp)(g_page.load(), 0, 4));
    }

    void ShowRequestedPage(Page page){g_requestedPage.store(static_cast<int>(page));}
    Page HighlightedPage(){return UIRoot::TransitionBusy()?static_cast<Page>(g_requestedPage.load()):CurrentPage();}

    void SetPage(Page page)
    {
        const auto previous = CurrentPage();
        if(previous==Page::kSkills && page!=previous) OuroborosPages::ResetSkills();
        if(page!=previous && (page==Page::kSpells || previous==Page::kSpells))
            OuroborosPages::ResetMagicFocus();
        OuroborosPages::CancelPendingEquip();
        if(page==Page::kEffects) { OuroborosPages::SelectMagicTab(3);page=Page::kSpells; }
        g_page.store((std::clamp)(static_cast<int>(page), 0, 4));
        if (page != previous) UIRoot::BeginTabReveal();
    }

    void Select(OuroborosMenuController::Destination target)
    {
        if (Grid::IsHolding() || UIRoot::HasBlockingWindow() || !UIRoot::NavigationAvailable()) return;
        const int index=OuroborosNavigationRules::TabIndex(target);
        if (index<0) return;
        OuroborosMenuController::Request(target);
        constexpr const char* cues[]={"inventory/backpack","inventory/spells","inventory/skills","inventory/map"};
        if (index>=int(std::size(cues)) || !OuroborosButtonAudio::Play(cues[index])) Sfx::TabSwitch();
    }

    void OpenSkills()
    {
        OuroborosMenuController::Request(OuroborosMenuController::Destination::kSkills);
    }

    void Step(int direction)
    {
        if (UIRoot::IsTextInputActive()) return;
        const auto next=OuroborosNavigationRules::Step(OuroborosMenuController::HighlightedTab(),direction);
        Select(next);
    }

    void Reset()
    {
        OuroborosPages::CancelPendingEquip();
        OuroborosPages::ResetSkills();
        OuroborosPages::ResetMagicFocus();
        g_page.store(0);g_requestedPage.store(0);
    }

    void ClipVisibleModals()
    {
        const int frame=ImGui::GetFrameCount();
        if(g_headerFrame!=frame||g_clippedFrame==frame)return;
        g_clippedFrame=frame;
        const auto bounds=UIRoot::VisibleModalBounds();if(bounds.empty())return;
        for(const auto& range:g_headerRanges){
            if(!range.list||range.last<=range.first)continue;
            auto& commands=range.list->CmdBuffer;
            const auto clipped=OuroborosModalOcclusion::ClipRange<ImDrawCmd>(
                std::span<const ImDrawCmd>(commands.Data,commands.Size),range.first,range.last,bounds);
            commands.clear();for(const auto& command:clipped)commands.push_back(command);
        }
    }

    void Draw(const OuroborosLayout::Layout&)
    {
        auto* dl = ImGui::GetForegroundDrawList();
        OuroborosFogMorph::KeepNavigation(dl);
        const int active = OuroborosNavigationRules::TabIndex(OuroborosMenuController::HighlightedTab());
        const auto display=ImGui::GetIO().DisplaySize;
        const bool mcm=OuroborosMenuController::ConfigurationOpen();
        const auto layout=OuroborosConceptNavigation62::Fit(display.x,display.y,Grid::BaseCols(),active,mcm);
        const float s = layout.scale;

        if(active<0)return;
        if(g_headerFrame!=ImGui::GetFrameCount()){
            g_headerFrame=ImGui::GetFrameCount();g_headerRanges.clear();g_clippedFrame=-1;
        }
        const auto firstHeaderIndex=static_cast<unsigned>(dl->IdxBuffer.Size);
        OuroborosConceptNavigation62::Paint(dl,layout,active,mcm,OuroborosMenuController::PromptGamepad(),OuroborosMenuController::InTabHandoff());
        constexpr const char* labels[]={"INVENTORY","MAGIC","PERK TREE","MAP","QUESTS","SYSTEM"};
        static_assert(std::size(labels)==OuroborosNavigationRules::kTabs.size());
        auto center=[&](const OuroborosLayout::Rect& r,const char* text,float size,ImU32 color,float tracking=0.f) {
            float px=Theme::SnapAbs(size*s);
            auto extent=Theme::TrackedSize(text,px,tracking*s);
            if(extent.x>r.w-4*s && extent.x>0) {
                px*=((r.w-4*s)/extent.x);extent=Theme::TrackedSize(text,px,tracking*s);
            }
            Theme::TextEngraved(dl,{r.x+(r.w-extent.x)*.5f,r.y+(r.h-px)*.5f},color,text,px,tracking*s,false);
        };
        ImGui::PushFont(UIRoot::ReferenceFont(),Theme::SnapAbs(18*s));
        // Paint and hit-test the same seven arched tabs on every destination.
        const bool enabled=!UIRoot::HasBlockingWindow() && !Grid::IsHolding();
        const int selected=OuroborosTabBar::Draw(layout.tabs,enabled,
            [&](int i,const OuroborosLayout::Rect&,bool hovered,bool held){
                OuroborosConceptNavigation62::InventoryTab(dl,layout,static_cast<std::size_t>(i),hovered,held,enabled,i==active);
                if(hovered)ImGui::SetTooltip("%s",labels[i]);
            });
        for(int side=0;side<2;++side) {
            const auto& button=layout.navNeighbours[side];const int dir=side?1:-1;
            ImGui::PushID(5400+side);ImGui::BeginDisabled(!enabled);
            ImGui::SetCursorScreenPos({button.x,button.y});
            const bool hit=ImGui::InvisibleButton("##neighbour",{button.w,button.h});
            const bool focus=enabled&&(ImGui::IsItemHovered()||ImGui::IsItemFocused()||ImGui::IsItemActive());
            const auto tint=focus?IM_COL32(236,236,236,255):IM_COL32(183,183,183,235);
            dl->AddRect({button.x,button.y},{button.Right(),button.Bottom()},
                IM_COL32(159,157,149,255),button.w*.15f,0,(std::max)(1.f,s));
            const float cx=button.x+button.w*.5f;
            { // Both input modes use the same bounded badge and live bindings.
                const auto key=OuroborosMenuController::TabKeyLabel(dir);
                const auto chip=OuroborosConceptNavigation62::Key(layout,active,side,mcm);
                center(chip,key.c_str(),16,tint);
            }
            if(focus){const float half=button.w*.35f;dl->AddLine({cx-half,button.Bottom()},{cx+half,button.Bottom()},tint,(std::max)(1.f,s));}
            ImGui::EndDisabled();ImGui::PopID();
            if(hit)Step(dir);
        }
        ImGui::PopFont();
        g_headerRanges.push_back({dl,firstHeaderIndex,static_cast<unsigned>(dl->IdxBuffer.Size)});
        if(selected>=0) {
            const auto target=OuroborosNavigationRules::kTabs[selected];
            const auto current=OuroborosMenuController::HighlightedTab();
            if(UIRoot::TransitionBusy() || OuroborosNavigationRules::NeedsTabRequest(target,current,
                current==OuroborosMenuController::Destination::kSkills&&OuroborosMenuController::NativeTabsVisible()))
                Select(target);
        }
    }
}
