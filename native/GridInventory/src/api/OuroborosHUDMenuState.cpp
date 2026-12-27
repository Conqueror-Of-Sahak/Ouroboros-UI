#include "PCH.h"
#include "ui/UIRoot.h"
#include "ui/LootBarter.h"
#include "ui/OuroborosMenuTabs.h"
#include <cstdint>

// Read-only, versioned C export for the HUD. Called only on the game thread.
// 0 = no GridInventory session, 1 = the player's Backpack, 2 = any other page,
// partner/loot/barter session, suppressed board or item inspection.
extern "C" __declspec(dllexport) std::uint32_t OuroborosHUD_GetMenuStateV1() noexcept
{
    if (!FUI::UIRoot::IsSessionOpen()) return 0;
    if (!FUI::UIRoot::IsBoardLive() || FUI::UIRoot::IsInspectOpen()) return 2;
    if (FUI::LootBarter::CurrentMode() != FUI::LootBarter::Mode::kNormal) return 2;
    return static_cast<std::uint32_t>(FUI::OuroborosMenuTabs::CurrentPage()) == 0 ? 1 : 2;
}
