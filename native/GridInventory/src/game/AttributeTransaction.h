#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>

namespace FUI::Progression
{
    enum class AttributeResult { none, pending, applied, unavailable, failed };

    struct AttributeState
    {
        unsigned level{}, points{};
        float xp{}, threshold{};
        std::array<float, 4> attributes{};
        bool operator==(const AttributeState&) const = default;
    };

    template<class Player>
    void KeepLevelPoint(Player& player, const AttributeState& before, const AttributeState& after)
    {
        const auto earned = (std::min)(255u, before.points + 1u);
        // One confirmed attribute claim earns one perk, independent of the
        // displayed actor level. Preserve any larger award from an engine hook.
        if (after.points < earned || (before.points == 0 && after.points == 255))
            player.SetPoints(earned);
    }

    inline bool ConsumedLevel(const AttributeState& before, const AttributeState& after)
    {
        // GetLevel() alone is not a receipt for an attribute claim. The player
        // can already report the earned level before its choice is claimed.
        // AdvanceLevel(false) commits the pending XP/threshold state; recognize
        // cumulative-XP and subtract-XP progression without a StatsMenu.
        // Attribute or point changes alone do not count as a consumed level.
        return std::isfinite(after.xp) && std::isfinite(after.threshold) &&
            after.threshold > 0.0f &&
            (after.threshold > before.threshold || after.xp < before.xp);
    }

    // Ouroboros owns the entire choice. No LevelUpMenu factory, confirmation
    // callback, StatsMenu bookkeeping or subsequent vanilla visit is required.
    template<class Player>
    AttributeResult ClaimAttribute(Player& player)
    {
        if (!player.Pending()) return AttributeResult::unavailable;
        const auto before = player.Read();
        if (!player.PrepareGain()) return AttributeResult::failed;
        player.ApplyGain(1.0f);
        player.Advance();
        const auto advanced = player.Read();
        if (ConsumedLevel(before, advanced)) {
            KeepLevelPoint(player, before, advanced);
            return AttributeResult::applied;
        }
        // A refused advance must not leave a repeatable free attribute gain.
        player.ApplyGain(-1.0f);
        player.SetPoints(before.points);
        return AttributeResult::failed;
    }
}
