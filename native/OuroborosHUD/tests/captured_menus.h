#pragma once
#include <array>
#include <string_view>
#include <vector>
// Extracted menu names, flags and input IDs from the user's 0.4.1 HUD log.
// No machine paths, account information or unrelated log content is included.
namespace CapturedMenus {
struct Menu { std::string_view name; std::uint32_t flags; unsigned input; };
struct Snapshot {
    OuroborosRules::Context context;
    OuroborosRules::Surface expected;
    std::vector<Menu> menus;
};
inline const std::array<Snapshot,6> snapshots{{
    {OuroborosRules::Context{false,true,false,false,false,false,false,false,2},OuroborosRules::Surface::Hidden,{}},
    {OuroborosRules::Context{true,true,true,false,false,false,false,false,2},OuroborosRules::Surface::Gameplay,{{"BTPS Ovelay Menu",0x942,19},{"Fader Menu",0x8842,18},{"SkyParkour",0x2001942,22},{"TrueHUD",0x942,18},{"BTPS Menu",0x942,19},{"HUD Menu",0x18942,18},{"CinemaLetterbox",0x942,18}}},
    {OuroborosRules::Context{true,true,true,false,false,false,false,false,2},OuroborosRules::Surface::Gameplay,{{"BTPS Ovelay Menu",0x942,19},{"SkyParkour",0x2001942,22},{"TrueHUD",0x942,18},{"BTPS Menu",0x942,19},{"HUD Menu",0x18942,18},{"CinemaLetterbox",0x942,18}}},
    {OuroborosRules::Context{true,true,true,false,false,false,false,true,1},OuroborosRules::Surface::Inventory,{{"BTPS Ovelay Menu",0x942,19},{"Cursor Menu",0x8840,18},{"SkyParkour",0x2001942,22},{"GridInventoryMenu",0x8CCC,22},{"TrueHUD",0x942,18},{"BTPS Menu",0x942,19},{"HUD Menu",0x18942,18},{"CinemaLetterbox",0x942,18}}},
    {OuroborosRules::Context{true,true,true,false,false,false,false,false,2},OuroborosRules::Surface::Gameplay,{{"BTPS Ovelay Menu",0x942,19},{"SkyParkour",0x2001942,22},{"TrueHUD",0x942,18},{"BTPS Menu",0x942,19},{"HUD Menu",0x18942,18},{"CinemaLetterbox",0x942,18}}},
    {OuroborosRules::Context{true,true,true,true,false,false,false,false,2},OuroborosRules::Surface::Hidden,{{"BTPS Ovelay Menu",0x942,19},{"Cursor Menu",0x8840,18},{"SkyParkour",0x2001942,22},{"TrueHUD",0x942,18},{"BTPS Menu",0x942,19},{"HUD Menu",0x18942,18},{"CinemaLetterbox",0x942,18},{"Journal Menu",0xF6D,12}}}
}};
}
