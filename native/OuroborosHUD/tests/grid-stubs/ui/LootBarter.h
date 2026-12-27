#pragma once
namespace FUI::LootBarter {
enum class Mode{kNormal,kLoot,kBarter,kSteal,kPickpocket};
inline Mode mode=Mode::kNormal;
inline Mode CurrentMode(){return mode;}
}
