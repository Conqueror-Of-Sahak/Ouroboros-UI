#pragma once
// Engine-independent contract for the Magic Menu's two Back levels.
namespace FUI::OuroborosMagicFocusR68 {
    enum class Stage { kSchools, kSpells };
    enum class BackAction { kReturnToSchools, kExitMenu };
    [[nodiscard]] constexpr BackAction OnBack(Stage stage) {
        return stage == Stage::kSpells ? BackAction::kReturnToSchools : BackAction::kExitMenu;
    }
    [[nodiscard]] constexpr Stage AfterBack(Stage stage) {
        return stage == Stage::kSpells ? Stage::kSchools : stage;
    }
}
