#pragma once
#include <cstdint>

namespace OuroborosPerformance {
// Focus is sampled on a worker because PrismaUI's HasAnyActiveFocus waits on
// its renderer executor. Unknown/stale samples must never enable the HUD.
inline constexpr std::int64_t kFocusMaxAgeMS = 250;
inline constexpr std::int64_t kPresentationMaxAgeMS = 250;
struct FocusSample {
    bool focused = true;
    std::int64_t at = 0;
    std::uint64_t epoch = 0;
};
inline bool FocusBlocks(const FocusSample& sample, std::uint64_t epoch, std::int64_t now) {
    return sample.focused || sample.at == 0 || sample.epoch != epoch ||
        now < sample.at || now - sample.at > kFocusMaxAgeMS;
}

// Inventory copies are expensive in a large modlist. Events request a refresh;
// a quiet fallback catches mods that mutate favourites without menu events.
struct InventoryRefresh {
    std::int64_t nextAllowed = 0, fallback = 0;
    bool pending = true;
    bool Poll(std::int64_t now, bool dirty) {
        pending = pending || dirty;
        if (now < nextAllowed || (!pending && now < fallback)) return false;
        pending = false;
        nextAllowed = now + 200;
        fallback = now + 10000;
        return true;
    }
};
}
