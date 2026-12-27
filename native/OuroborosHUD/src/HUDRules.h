#pragma once
#include <cmath>
#include <cstdint>
#include <string_view>
namespace OuroborosRules {
enum class Surface { Hidden, Gameplay, Inventory };
struct Context {
    bool inGame = false, player = false, hudOpen = false, paused = false;
    bool blockingMenu = false, prismaFocus = false;
    bool vanillaInventory = false, gridOpen = false;
    std::uint32_t gridState = 2;
};
constexpr bool PassiveMenu(std::string_view name) {
    return name == "HUD Menu" || name == "TrueHUD" || name == "Cursor Menu";
}
// UI_MENU_FLAGS from the pinned CommonLib header. Keep the production decision
// independent of engine objects so background overlays are regression-testable.
constexpr std::uint32_t AlwaysOpenFlag = 1u << 1;
constexpr std::uint32_t InteractiveMenuFlags =
    (1u << 0) | (1u << 2) | (1u << 3) | (1u << 4) | (1u << 5) |
    (1u << 13) | (1u << 17) | (1u << 22) | (1u << 24);
constexpr bool BlocksMenu(std::string_view name, std::uint32_t flags) {
    // Engine loading menus can carry AlwaysOpen without pause/input flags.
    // Names here are engine MENU_NAME values; they always override overlays.
    if (name == "CharSelectMenu" || name == "Loading Menu" || name == "Main Menu" || name == "Mist Menu" ||
        name == "Fader Loading Menu" || name == "RaceSex Menu" || name == "Console" ||
        name == "Journal Menu" || name == "MapMenu" || name == "Sleep/Wait Menu" ||
        name == "Dialogue Menu" || name == "ContainerMenu" || name == "BarterMenu" ||
        name == "Book Menu" || name == "Lockpicking Menu" || name == "Crafting Menu" ||
        name == "MagicMenu" || name == "TweenMenu" || name == "StatsMenu" || name == "Training Menu") return true;
    // Inventory is decided by ChooseSurface, including its tab/mode bridge.
    if (PassiveMenu(name) || name == "InventoryMenu" || name == "GridInventoryMenu") return false;
    if ((flags & InteractiveMenuFlags) != 0) return true;
    // These are rendering services, not user-opened screens. Fader is normally
    // present throughout play (AlwaysOpen | AllowSaving | CustomRendering).
    if (name == "Fader Menu" || name == "Overlay Menu" || name == "Debug Text Menu" ||
        name == "OuroborosLevelUpHUD") return false;
    // Input-context IDs are NOT a menu-visibility signal. Gameplay overlays
    // such as BTPS and SkyParkour register their own contexts (19/22 in the
    // captured log) while remaining always-open non-interactive renderers.
    // Permit those overlays by their flags, without a mod-name allowlist.
    // Unknown transient menus remain blockers rather than drawing over them.
    return (flags & AlwaysOpenFlag) == 0;
}
constexpr Surface ChooseSurface(const Context& c) {
    if (!c.inGame || !c.player || c.blockingMenu || c.prismaFocus) return Surface::Hidden;
    if (c.gridOpen) return c.gridState == 1 ? Surface::Inventory : Surface::Hidden;
    if (c.vanillaInventory) return Surface::Inventory;
    return c.hudOpen && !c.paused ? Surface::Gameplay : Surface::Hidden;
}
constexpr bool ShowResources(Surface s, bool inGameplay) {
    return s == Surface::Inventory || (inGameplay && s == Surface::Gameplay);
}
constexpr const char* SurfaceName(Surface s) {
    return s == Surface::Gameplay ? "gameplay" : s == Surface::Inventory ? "inventory" : "hidden";
}
constexpr bool GameplayHUDMode(std::string_view mode) {
    return mode == "All" || mode == "StealthMode" || mode == "Swimming" ||
        mode == "HorseMode" || mode == "WarHorseMode";
}
struct CompassTransform { double xScale = 0, yScale = 0, localClipHeight = 0; };
inline CompassTransform CompassFit(double width, double targetWidth, double targetHeight) {
    if (!std::isfinite(width) || !std::isfinite(targetWidth) || !std::isfinite(targetHeight) ||
        width <= 0 || targetWidth <= 0 || targetHeight <= 0) return {};
    const double uniform = targetWidth / width;
    return {uniform, uniform, targetHeight / uniform};
}
}
