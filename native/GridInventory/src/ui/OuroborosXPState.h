#pragma once
#include <cmath>
#include <cstdint>
#include <mutex>

namespace FUI::OuroborosXPState {
struct Totals {
    double current{};
    double required{};
    bool valid{};
};

// Only scalar presentation data crosses from the player update to Scaleform.
// A generation token prevents an old update from publishing after a save load
// or new session has cleared the previous player's numbers.
class Snapshot {
public:
    void Reset(bool ready = false) {
        std::lock_guard lock(mutex_);
        if (++generation_ == 0) ++generation_;
        ready_ = ready;
        totals_ = {};
    }

    [[nodiscard]] std::uint64_t BeginCapture() const {
        std::lock_guard lock(mutex_);
        return ready_ ? generation_ : 0;
    }

    bool Publish(std::uint64_t generation, double current, double required) {
        std::lock_guard lock(mutex_);
        if (!ready_ || generation == 0 || generation != generation_) return false;
        if (std::isfinite(current) && current >= 0 &&
            std::isfinite(required) && required > 0) {
            totals_ = {current, required, true};
        } else {
            totals_ = {};
        }
        return true;
    }

    [[nodiscard]] Totals Read() const {
        std::lock_guard lock(mutex_);
        return totals_;
    }

private:
    mutable std::mutex mutex_;
    std::uint64_t generation_{1};
    bool ready_{};
    Totals totals_;
};

// The paused attribute transaction may publish the scalar result it already
// read. It uses the same generation guard as game-thread player captures.
inline Snapshot playerXP;
}
