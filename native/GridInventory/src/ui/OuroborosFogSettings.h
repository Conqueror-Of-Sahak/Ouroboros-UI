#pragma once
namespace FUI::OuroborosFogSettings {
// R77: mist is retired. Old user INIs cannot reactivate it.
inline constexpr int DurationMs(){return 0;}
inline constexpr bool Enabled(){return false;}
inline constexpr int MenuFadeMs=180;
inline constexpr int MenuDurationMs(){return 0;}
}
