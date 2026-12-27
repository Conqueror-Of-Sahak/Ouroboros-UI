#pragma once
namespace FUI::Sfx
{
    inline void PlayUI(const char*) {}
    inline void Notify(const char*) {}
    inline unsigned perks=0,levelUps=0;
    inline void PerkUnlocked() { ++perks; }
    inline void LevelUp() { ++levelUps; }
}
