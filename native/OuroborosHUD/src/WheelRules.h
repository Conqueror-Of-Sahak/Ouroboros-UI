#pragma once
#include <array>
#include <cstdint>
namespace OuroborosWheel {
enum class Action { None, Previous, Next, Use };
enum class GamepadAction { None, NextPotion, UsePotion };
inline constexpr std::array<int, 3> kFlaskOrder{ 0, 2, 1 };
constexpr int Slot(std::int64_t step, int count) { return static_cast<int>((step % count + count) % count); }
constexpr int FlaskTypeForStep(std::int64_t step) { return kFlaskOrder[static_cast<std::size_t>(Slot(step, 3))]; }
struct Decision { bool consume = false; Action action = Action::None; };
struct GamepadDecision { bool consume = false; GamepadAction action = GamepadAction::None; };
// Own the complete down/held/up sequence. Never release a captured R to the
// game's ready-weapon handler merely because a menu opened between frames.
class Keys {
    std::array<bool, 256> owned{};
    bool leftShift = false, rightShift = false;
public:
    Decision Process(unsigned code, bool down, bool up, bool allowed,
        unsigned previous = 16, unsigned next = 18, unsigned use = 19) {
        if (code == 42 || code == 54) {
            (code == 42 ? leftShift : rightShift) = !up;
            return {};
        }
        if (code >= owned.size()) return {};
        if (owned[code]) { if (up) owned[code] = false; return {true,Action::None}; }
        if (!allowed || leftShift || rightShift || !down) return {};
        const auto action = code == previous ? Action::Previous : code == next ? Action::Next : code == use ? Action::Use : Action::None;
        if (action == Action::None) return {};
        owned[code] = true;
        return {true,action};
    }
};
// Owns complete down/held/up sequences for XInput gamepad flask controls
// (default D-Pad Down = 0x0002 cycle Health->Magicka->Stamina, X = 0x4000 drink).
class GamepadFlaskKeys {
    bool nextOwned = false, useOwned = false;
public:
    GamepadDecision Process(unsigned code, bool down, bool up, bool allowed,
        unsigned nextCode = 0x0002u, unsigned useCode = 0x4000u) {
        if (code == nextCode) {
            if (nextOwned) { if (up) nextOwned = false; return {true, GamepadAction::None}; }
            if (!allowed || !down) return {};
            nextOwned = true;
            return {true, GamepadAction::NextPotion};
        }
        if (code == useCode) {
            if (useOwned) { if (up) useOwned = false; return {true, GamepadAction::None}; }
            if (!allowed || !down) return {};
            useOwned = true;
            return {true, GamepadAction::UsePotion};
        }
        return {};
    }
};
}
