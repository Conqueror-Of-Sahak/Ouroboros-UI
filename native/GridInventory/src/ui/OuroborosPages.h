#pragma once

#include "ui/OuroborosLayout.h"

namespace FUI::OuroborosPages
{
    OuroborosLayout::Layout PageLayout(OuroborosLayout::Layout layout);
    void SelectMagicTab(int tab);
    void SelectMagicCategory(int category);
    void ApplyPendingMagicCategory();
    [[nodiscard]] int MagicCategory();
    [[nodiscard]] bool MagicFramesUnchanged();
    void StepMagicTab(int direction);
    // R68: explicit two-stage Magic menu focus. First Cancel returns to
    // schools; the next Cancel is owned by the enclosing inventory menu.
    [[nodiscard]] bool MagicSchoolsFocused();
    [[nodiscard]] bool MagicSpellsFocused();
    void EnterMagicSpells();
    [[nodiscard]] bool BackToMagicSchools();
    void ResetMagicFocus();
    void RequestEquipSelected(bool left);
    void StepMagicSelection(int direction);
    // 1 favourite, 2 favourites filter, 3 forget, 4 archive.
    void RequestMagicAction(int action);
    void CancelPendingEquip();
    [[nodiscard]] int MagicTab();
    // Claims the shared inventory scene only while its live Magic preview is visible.
    [[nodiscard]] bool PrepareLiveSpellPreview();
    void PrefetchSpellPreviews();
    void DrawSkills(const OuroborosLayout::Layout& layout);
    void StepSkill(int direction);
    void ResetSkills();
    bool PerkConfirmationOpen();
    bool ClosePerkConfirmation();
    void DrawSpells(const OuroborosLayout::Layout& layout);
    void DrawActiveEffects(const OuroborosLayout::Layout& layout);
}
