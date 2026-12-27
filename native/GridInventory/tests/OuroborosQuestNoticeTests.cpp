#include "ui/OuroborosQuestNoticeQueue.h"
#include <cassert>
#include <cmath>

int main() {
    using namespace FUI::OuroborosQuestNotices;
    Queue queue;
    assert(!queue.Advance(0));
    for (const char* status : {"Started", "Completed", "Failed"})
        queue.Enqueue({status, "A Quest: A Name", "Main"});
    std::uint64_t frame = 50000;
    for (const char* status : {"Started", "Completed", "Failed"}) {
        assert(queue.Advance(frame));
        assert(queue.Current().status == status && queue.Current().name == "A Quest: A Name");
        for (const auto& [offset, expected] : std::initializer_list<std::pair<std::uint64_t,double>>{
                {0,0.}, {375,.15625}, {750,.5}, {1125,.84375}, {1500,1.}, {3500,1.},
                {5500,1.}, {5875,.84375}, {6250,.5}, {6625,.15625}}) {
            assert(queue.Advance(frame + offset));
            assert(std::abs(queue.Visibility(frame + offset) - expected) < 1e-8);
        }
        assert(!queue.Advance(frame + 7000));
        frame += 19000;  // Long gap cannot skip the next queued notice.
    }
    assert(queue.Empty());
}
