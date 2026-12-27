#pragma once
#include "../../GridInventory/src/api/OuroborosPotionImageAPI.h"
#include <algorithm>
#include <array>
#include <cstdint>
#include <optional>
#include <span>
#include <string>

namespace OuroborosPotionModelRules {
inline constexpr std::size_t kMaxCandidates = 4096;
inline constexpr std::size_t kMaxEvents = 64;
inline constexpr std::int64_t kUseWindowMS = 1000;
inline constexpr std::uint32_t kMaxPNGBytes = OuroborosPotionImageAPI::kMaxBytes + 65536;

struct Charge { int count = 0, capacity = 0; bool enabled = false; };
struct Candidate {
    std::uint32_t id = 0;
    int type = -1;
    bool favorite = false;
    std::string name;
};
struct Use { std::uint32_t id = 0; std::int64_t at = 0; };

inline bool ValidCandidate(const Candidate& c, int type) {
    return c.id != 0 && type >= 0 && type < 3 && c.type == type;
}
// A deterministic representative of a type, never a claim that True Flasks has
// selected that inventory entry. Favorite first, then the smallest real FormID.
inline std::optional<Candidate> Representative(std::span<const Candidate> candidates, int type) {
    const Candidate* best = nullptr;
    for (const auto& c : candidates) if (ValidCandidate(c, type) &&
        (!best || (c.favorite && !best->favorite) || (c.favorite == best->favorite && c.id < best->id))) best = &c;
    return best ? std::optional<Candidate>(*best) : std::nullopt;
}
inline bool ChargeDropped(const Charge& old, const Charge& next) {
    return old.enabled && next.enabled && old.capacity > 0 && old.capacity == next.capacity &&
        old.count >= 0 && old.count <= old.capacity && next.count >= 0 && next.count < old.count;
}
// Event IDs are resolved only against previously/currently observed inventory
// objects. A matching charge drop corroborates actual use. Ambiguous different
// forms in the same window deliberately leave the representative unchanged.
inline std::optional<Candidate> ConfirmedUse(std::span<const Candidate> current,
    std::span<const Candidate> previous, std::span<const Use> events,
    int type, std::int64_t droppedAt, std::int64_t now) {
    if (droppedAt <= 0 || droppedAt > now || now - droppedAt > kUseWindowMS) return std::nullopt;
    const Candidate* match = nullptr;
    for (const auto& event : events) {
        if (!event.id || event.at <= 0 || event.at > now || now - event.at > kUseWindowMS ||
            event.at < droppedAt - kUseWindowMS || event.at > droppedAt + kUseWindowMS) continue;
        const Candidate* found = nullptr;
        for (const auto* list : {&current, &previous}) {
            for (const auto& candidate : *list)
                if (candidate.id == event.id && ValidCandidate(candidate, type)) { found = &candidate; break; }
            if (found) break;
        }
        if (!found) continue;
        if (match && match->id != found->id) return std::nullopt;
        match = found;
    }
    return match ? std::optional<Candidate>(*match) : std::nullopt;
}
inline bool Matches(const OuroborosPotionImageAPI::InfoV1& info, std::uint64_t token, std::uint32_t formID) {
    return token && formID && info.structSize == OuroborosPotionImageAPI::kInfoSizeV1 &&
        info.token == token && info.formID == formID &&
        info.state <= static_cast<std::uint32_t>(OuroborosPotionImageAPI::State::kFailed) &&
        info.pixelFormat == OuroborosPotionImageAPI::kPixelFormatRGBA8;
}
inline bool ValidReady(const OuroborosPotionImageAPI::InfoV1& info, std::uint64_t token,
    std::uint32_t formID, bool copied) {
    const auto bytes = static_cast<std::uint64_t>(info.width) * info.height * 4;
    return Matches(info, token, formID) &&
        info.state == static_cast<std::uint32_t>(OuroborosPotionImageAPI::State::kReady) &&
        info.width && info.height && info.width <= OuroborosPotionImageAPI::kMaxEdge &&
        info.height <= OuroborosPotionImageAPI::kMaxEdge && bytes <= OuroborosPotionImageAPI::kMaxBytes &&
        info.byteCount == bytes && info.bytesCopied == (copied ? info.byteCount : 0);
}
inline bool SameCopy(const OuroborosPotionImageAPI::InfoV1& query,
    const OuroborosPotionImageAPI::InfoV1& copied) {
    return ValidReady(query, query.token, query.formID, false) &&
        ValidReady(copied, query.token, query.formID, true) &&
        query.width == copied.width && query.height == copied.height && query.byteCount == copied.byteCount;
}
}
