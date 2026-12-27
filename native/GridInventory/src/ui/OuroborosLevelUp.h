#pragma once
#include "ui/OuroborosLayout.h"
namespace RE { class ButtonEvent; class MouseMoveEvent; }
namespace FUI::OuroborosLevelUp
{
    void RegisterMenu();
    void Tick();
    void Reset();
    bool HudInteractive();
    bool OnButton(const RE::ButtonEvent* event);
    bool OnMouseMove(const RE::MouseMoveEvent* event);
    void RequestChoice();
    void DrawControls(const OuroborosLayout::Layout& layout);
    void DrawPopup();
    bool ClosePopup();
    bool IsPopupOpen();
}
