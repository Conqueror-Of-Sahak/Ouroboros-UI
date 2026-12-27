#include "ui/OuroborosXPState.h"
#include <atomic>
#include <cassert>
#include <iostream>
#include <limits>
#include <thread>

using FUI::OuroborosXPState::Snapshot;

int main() {
    Snapshot state;
    assert(state.BeginCapture() == 0 && !state.Read().valid);
    assert(!state.Publish(0, 9300, 15000));

    state.Reset(true);
    const auto first = state.BeginCapture();
    assert(first != 0 && !state.Read().valid);
    assert(state.Publish(first, 9300, 15000));
    auto totals = state.Read();
    assert(totals.valid && totals.current == 9300 && totals.required == 15000);
    assert(state.Publish(first, 0, 15000));
    assert(state.Read().valid && state.Read().current == 0);
    assert(state.Publish(first, 18000.5, 15000.25));
    totals = state.Read();
    assert(totals.valid && totals.current == 18000.5 && totals.required == 15000.25);

    // A travel/loading frame simply does not capture: the pair remains the
    // current session's actual totals, without consulting a player pointer.
    for (int i = 0; i < 300; ++i) {
        const auto frozen = state.Read();
        assert(frozen.valid && frozen.current == totals.current && frozen.required == totals.required);
    }

    // Save-load and main-menu resets block capture even if an old player
    // update or an already queued menu-open refresh completes afterwards.
    state.Reset();
    assert(!state.Read().valid && state.BeginCapture() == 0);
    assert(!state.Publish(first, 9999, 15000));
    state.Reset(false); // failed load must not reactivate capture
    assert(state.BeginCapture() == 0 && !state.Publish(first, 9999, 15000));
    state.Reset(true); // successful load / new game: wait for a fresh pair
    const auto second = state.BeginCapture();
    assert(second != first && !state.Read().valid);
    assert(!state.Publish(first, 9999, 15000));
    assert(state.Publish(second, 1200, 18000));
    assert(state.Read().valid && state.Read().current == 1200);

    // Missing and invalid player data clear a previously valid pair rather
    // than turning it into invented zero XP or leaving stale values visible.
    const double nan = std::numeric_limits<double>::quiet_NaN();
    const double inf = std::numeric_limits<double>::infinity();
    const double invalid[][2] = {{-1, 10}, {nan, 10}, {inf, 10}, {1, 0}, {1, -10}, {1, nan}, {1, inf}};
    for (const auto& pair : invalid) {
        assert(state.Publish(second, 1, 10) && state.Read().valid);
        assert(state.Publish(second, pair[0], pair[1]));
        assert(!state.Read().valid);
    }

    // The UI must never observe half of one game update and half of another.
    std::atomic_bool finished{false};
    std::thread writer([&] {
        for (int i = 1; i <= 10000; ++i) assert(state.Publish(second, i, i * 3.0));
        finished.store(true);
    });
    do {
        const auto pair = state.Read();
        assert(!pair.valid || pair.required == pair.current * 3.0);
    } while (!finished.load());
    writer.join();

    std::cout << "XP snapshot: real totals, overflow, missing data, frozen travel, load/new-session generations and coherent concurrent reads passed\n";
}
