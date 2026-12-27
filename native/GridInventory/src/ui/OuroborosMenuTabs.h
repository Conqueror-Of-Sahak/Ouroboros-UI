#pragma once

#include "ui/OuroborosLayout.h"

namespace FUI::OuroborosMenuTabs
{
    enum class Page : int { kBackpack = 0, kSpells = 1, kEffects = 2, kSkills = 3, kMap = 4 };

    constexpr bool ExpandedBook(Page page) {
        return page==Page::kBackpack || page==Page::kSpells || page==Page::kEffects;
    }
    [[nodiscard]] Page CurrentPage();
    void SetPage(Page page);
    void ShowRequestedPage(Page page);
    [[nodiscard]] Page HighlightedPage();
    void Reset();
    void Step(int direction);
    void OpenSkills();

    // Drawn inside the Ouroboros root so the ornate tabs share the inventory input layer.
    void Draw(const OuroborosLayout::Layout& layout);
    // Called after ImGui::Render, once all modal owners have painted their
    // current visible geometry. Clips only the header's foreground commands.
    void ClipVisibleModals();
}
