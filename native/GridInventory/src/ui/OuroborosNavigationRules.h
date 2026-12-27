#pragma once
#include <algorithm>
#include <cstdint>
#include <array>
#include <string_view>

// Engine-free decisions shared by the input adapter and transition tests.
namespace FUI::OuroborosNavigationRules {
// Known HUD surfaces are nonmodal; unknown widgets are classified by flags.
// Values match pinned CommonLib UI_MENU_FLAGS; unknown interactive menus block.
constexpr bool BlocksNavigation(std::string_view name, std::uint32_t flags) {
    if (name == "OuroborosNavigationMenu" || name == "GridInventoryMenu" ||
        name == "StatsMenu" || name == "MapMenu" || name == "Journal Menu" || name == "TweenMenu") return false;
    if (name == "OuroborosLevelUpHUD" || name == "HUD Menu" || name == "TrueHUD" || name == "Cursor Menu" ||
        name == "Fader Menu" || name == "Overlay Menu" || name == "Debug Text Menu") return false;
    constexpr std::uint32_t interactive = (1u<<0)|(1u<<2)|(1u<<3)|(1u<<4)|(1u<<5)|
        (1u<<13)|(1u<<17)|(1u<<22)|(1u<<24);
    return (flags & interactive) != 0 || (flags & (1u<<1)) == 0;
}
enum class Destination : int {
    kNone = -1, kBackpack, kSpells, kEffects, kSkills, kMap,
    kJournal, kGameplay, kGeneralStats, kSystem
};
// Keep destination values stable for saved/external callers. Effects now lives
// inside Magic and is deliberately absent from the shoulder-button strip.
inline constexpr std::array kTabs{Destination::kBackpack, Destination::kSpells,
    Destination::kSkills, Destination::kMap, Destination::kJournal,
    Destination::kSystem};
inline constexpr std::array kJournalPages{Destination::kJournal, Destination::kGeneralStats, Destination::kSystem};
constexpr int JournalIndex(Destination d) {
    for (int i=0; i<int(kJournalPages.size()); ++i) if (kJournalPages[i]==d) return i;
    return -1;
}
inline constexpr int kTabCount = int(kTabs.size());
constexpr int TabIndex(Destination d) {
    if(d==Destination::kEffects)d=Destination::kSpells;
    if(d==Destination::kGeneralStats)d=Destination::kSystem;
    for(int i=0;i<kTabCount;++i)if(kTabs[i]==d)return i;
    return -1;
}
constexpr bool IsWorldTab(Destination d) { return d==Destination::kMap || d==Destination::kSkills; }
constexpr bool AnimateTabChange(Destination from, Destination to) {
    return TabIndex(from)>=0 && TabIndex(to)>=0 && TabIndex(from)!=TabIndex(to) && !IsWorldTab(from) && !IsWorldTab(to);
}
constexpr bool IsTab(Destination d) { return TabIndex(d)>=0; }
constexpr bool IsGrid(Destination d) { return d == Destination::kBackpack || d == Destination::kSpells || d == Destination::kEffects || d == Destination::kSkills; }
constexpr bool IsNative(Destination d) { return d == Destination::kMap; }
constexpr Destination Step(Destination d, int direction) {
    const int current = IsTab(d) ? TabIndex(d) : 0;
    return kTabs[(current + (direction < 0 ? -1 : 1) + kTabCount) % kTabCount];
}
struct OpenMenus { bool grid{}, tree{}, map{}, journal{}, tween{}; };
// An external mod may still open vanilla StatsMenu. Clicking its highlighted
// Perk Tree tab must enter the custom page, rather than treating it as a no-op.
constexpr bool NeedsTabRequest(Destination picked,Destination current,bool vanillaSkillsOpen) {
    return IsTab(picked)&&(picked!=current||(picked==Destination::kSkills&&vanillaSkillsOpen));
}
constexpr bool Any(OpenMenus s) { return s.grid || s.tree || s.map || s.journal || s.tween; }
constexpr bool Matches(Destination d, OpenMenus s) {
    return IsGrid(d) ? s.grid :
        d == Destination::kMap ? s.map : JournalIndex(d) >= 0 ? s.journal :
        d == Destination::kGameplay ? !Any(s) : false;
}
enum class Key { kOther, kJournal, kInventory, kLeft, kRight, kCancel, kTween, kMouse };
enum class ButtonAction { kPass, kBlockTween, kJournal, kInventory, kLeft, kRight, kMouse };
constexpr ButtonAction Decide(Key key, OpenMenus s, bool blocked, bool childWindow,
                              bool mouseOver = false, bool mouseCaptured = false) {
    if (blocked || key == Key::kOther) return ButtonAction::kPass;
    if (key == Key::kMouse && (s.tree || s.map || (s.journal && !childWindow)) && (mouseOver || mouseCaptured)) return ButtonAction::kMouse;
    if (key == Key::kInventory) return ButtonAction::kInventory;
    if (key == Key::kJournal)
        return s.journal || (s.grid && childWindow) ? ButtonAction::kPass : ButtonAction::kJournal;
    if (((s.grid || s.journal) && !childWindow) || s.tree || s.map) {
        if (key == Key::kLeft) return ButtonAction::kLeft;
        if (key == Key::kRight) return ButtonAction::kRight;
    }
    if (!Any(s) && (key == Key::kCancel || key == Key::kTween)) return ButtonAction::kBlockTween;
    return ButtonAction::kPass;
}
enum class Phase { kIdle, kClosing, kOpening };
enum class Action { kWait, kClose, kOpen, kDone, kAbort };
struct Transition {
    Destination target{Destination::kNone};
    Phase phase{Phase::kIdle};
    bool closeSent{};
    void Request(Destination d) { target = d; phase = Phase::kClosing; closeSent = false; }
    void Cancel() { target = Destination::kNone; phase = Phase::kIdle; closeSent = false; }
    Action Advance(OpenMenus s, bool blocked, bool expired) {
        if (phase == Phase::kIdle) return Action::kWait;
        if (blocked || expired) { Cancel(); return Action::kAbort; }
        if (phase == Phase::kOpening) {
            if (!Matches(target, s)) return Action::kWait;
            phase = Phase::kIdle; return Action::kDone;
        }
        if (Any(s)) {
            if (closeSent) return Action::kWait;
            closeSent = true; return Action::kClose;
        }
        if (target == Destination::kGameplay) { phase = Phase::kIdle; return Action::kDone; }
        phase = Phase::kOpening; return Action::kOpen;
    }
};
}
