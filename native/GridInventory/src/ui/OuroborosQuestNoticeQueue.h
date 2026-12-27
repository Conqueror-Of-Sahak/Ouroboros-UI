#pragma once
#include <algorithm>
#include <cstdint>
#include <deque>
#include <optional>
#include <string>
#include <utility>

namespace FUI::OuroborosQuestNotices {
struct Notice {
    std::string status, name, category;
};
class Queue {
public:
    void Enqueue(Notice notice) { entries.push_back(std::move(notice)); }
    bool Empty() const { return entries.empty(); }
    // Start the first clock only once its art can actually be painted. Late
    // frames may finish this notice, never consume the next notice's entrance.
    bool Advance(std::uint64_t now) {
        if (entries.empty()) return false;
        if (!start) start = now;
        if (now - *start < total) return true;
        entries.pop_front();
        start.reset();
        return false;
    }
    const Notice& Current() const { return entries.front(); }
    double Visibility(std::uint64_t now) const {
        if (!start) return 0;
        const double elapsed = static_cast<double>(now - *start);
        const double p = std::clamp((std::min)(elapsed / entrance, (total - elapsed) / exit), 0., 1.);
        return p * p * (3. - 2. * p);
    }
private:
    static constexpr double entrance = 1500, exit = 1500, total = entrance + 4000 + exit;
    std::deque<Notice> entries;
    std::optional<std::uint64_t> start;
};
}
