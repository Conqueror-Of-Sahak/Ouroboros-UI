#pragma once
#include <atomic>
#include <functional>
#include <mutex>
#include <utility>
namespace FUI {
// A rendered, fully empty exit frame is the only permission to dispatch.
// UI/render lanes share this gate; no timer can dispatch an engine action.
class OuroborosActionGate {
public:
    enum class Phase { Idle, Exiting, Ready, Dispatching, Entering, Held };
    bool Busy() const { return phase.load()!=Phase::Idle; }
    bool Forwarding() const { return phase.load()==Phase::Dispatching; }
    bool Queue(std::function<void()> fn,bool reveal) {
        std::lock_guard lock(mutex);
        if(Busy())return false;
        replaceable=false;action=std::move(fn);enterAfter=reveal;phase=Phase::Exiting;return true;
    }
    // Only navigation is replaceable. A confirm/load/close remains exactly once.
    // 1 replaces an exit already in flight; 2 starts/restarts a content exit.
    int QueueNavigation(std::function<void()> fn) {
        std::lock_guard lock(mutex);
        const auto p=phase.load();
        if((p==Phase::Exiting||p==Phase::Ready)&&replaceable){action=std::move(fn);return 1;}
        if(p!=Phase::Idle&&p!=Phase::Entering)return 0;
        action=std::move(fn);enterAfter=true;replaceable=true;phase=Phase::Exiting;return 2;
    }
    void RenderedExit() {
        auto expected=Phase::Exiting;
        phase.compare_exchange_strong(expected,Phase::Ready);
    }
    bool Dispatch() {
        std::function<void()> fn;bool reveal;unsigned token;
        {std::lock_guard lock(mutex);if(phase!=Phase::Ready)return false;
         phase=Phase::Dispatching;fn=std::move(action);reveal=enterAfter;token=generation;}
        if(fn)fn();
        std::lock_guard lock(mutex);
        if(token!=generation)return false;
        phase=reveal?Phase::Entering:Phase::Held;return reveal;
    }
    void Enter() {std::lock_guard lock(mutex);++generation;action={};phase=Phase::Entering;}
    void RenderedEntry() {auto expected=Phase::Entering;phase.compare_exchange_strong(expected,Phase::Idle);}
    void Reset() {std::lock_guard lock(mutex);++generation;action={};phase=Phase::Idle;}
private:
    std::atomic<Phase> phase{Phase::Idle};
    std::mutex mutex;
    std::function<void()> action;
    bool enterAfter{},replaceable{};
    unsigned generation{};
};
}
