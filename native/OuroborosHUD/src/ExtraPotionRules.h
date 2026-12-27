#pragma once
#include <algorithm>
#include <array>
#include <cstdint>
#include <string>
#include <vector>

namespace OuroborosPotions {
struct Potion {
    std::uint32_t id = 0;
    std::string name;
    int count = 0, hotkey = 0;
    bool sharedCooldown = false;
    std::uint64_t useSequence = 0;
    int capacity = 0;
};
using Slots = std::array<Potion, 3>;
// Keep an existing favourite in its socket. Fill vacancies deterministically:
// bound favourites first, then name and FormID. Inventory iteration order must
// never reshuffle three bottles while the player is drinking from them.
inline Slots Select(const Slots& previous, std::vector<Potion> candidates, int limit) {
    Slots result{};
    limit = std::clamp(limit, 0, 3);
    std::erase_if(candidates, [](const Potion& p) { return !p.id || p.count <= 0; });
    std::sort(candidates.begin(), candidates.end(), [](const Potion& a, const Potion& b) {
        const int ak = a.hotkey > 0 ? a.hotkey : 99, bk = b.hotkey > 0 ? b.hotkey : 99;
        if (ak != bk) return ak < bk;
        if (a.name != b.name) return a.name < b.name;
        return a.id < b.id;
    });
    auto take = [&](std::uint32_t id, int slot) {
        auto it = std::find_if(candidates.begin(), candidates.end(), [id](const Potion& p) { return p.id == id; });
        if (it == candidates.end()) return;
        result[slot] = *it;
        result[slot].capacity = std::max(it->count, previous[slot].id == id ? previous[slot].capacity : 0);
        std::erase_if(candidates, [id](const Potion& p) { return p.id == id; });
    };
    for (int i = 0; i < limit; ++i) if (previous[i].id) take(previous[i].id, i);
    for (int i = 0; i < limit && !candidates.empty(); ++i) if (!result[i].id) take(candidates.front().id, i);
    return result;
}
inline std::string JsonString(const std::string& text) {
    std::string result = "\"";
    constexpr char hex[] = "0123456789abcdef";
    for (unsigned char c : text) {
        if (c == '"' || c == '\\') { result += '\\'; result += static_cast<char>(c); }
        else if (c < 32) { result += "\\u00"; result += hex[c >> 4]; result += hex[c & 15]; }
        else result += static_cast<char>(c);
    }
    return result + '"';
}
}
