#pragma once
#include "ui/OuroborosNavigationRules.h"
#include <vector>
#include <string>

namespace FUI::OuroborosMenuController {
using Destination = OuroborosNavigationRules::Destination;
void Register();
void Request(Destination target);
Destination HighlightedTab();
void OnMenuEvent(const RE::MenuOpenCloseEvent& event);
void Tick();
void Reset();
bool NativeTabsVisible();
bool InTabHandoff();
bool SkipTabMotion();
bool NativeFrameVisible();
bool OwnsButton(const RE::ButtonEvent* button);
bool MouseOverTabs();
bool ConfigurationOpen();
// Observe real hardware input even when this adapter consumes its action.
void ObserveInput(RE::InputEvent* event);
bool PromptGamepad();
std::string TabKeyLabel(int direction);
void DrawTopTabs();
void FeedMouse();

// Filter ONLY the engine's MenuControls call. Restore every list link on
// scope exit, so other mods and the original raw-input sinks see real input.
class InputFilter {
public:
    explicit InputFilter(RE::InputEvent* const* events);
    ~InputFilter();
    RE::InputEvent* const* Events() const { return &head_; }
    InputFilter(const InputFilter&) = delete;
    InputFilter& operator=(const InputFilter&) = delete;
private:
    RE::InputEvent* head_{};
    std::vector<std::pair<RE::InputEvent*, RE::InputEvent*>> links_;
};
}
