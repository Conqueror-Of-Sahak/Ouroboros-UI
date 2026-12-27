#pragma once
#include <atomic>
#include <cstdint>

namespace FUI::Progression
{
    // A cancelled task cannot clear or execute a later visit's request.
    class TicketGate
    {
    public:
        std::uint64_t Begin()
        {
            const auto ticket = next.fetch_add(1);
            std::uint64_t empty = 0;
            return active.compare_exchange_strong(empty, ticket) ? ticket : 0;
        }
        bool Valid(std::uint64_t ticket) const { return ticket && active.load() == ticket; }
        bool Busy() const { return active.load() != 0; }
        void Finish(std::uint64_t ticket) { active.compare_exchange_strong(ticket, 0); }
        void Cancel() { active.store(0); }
    private:
        std::atomic<std::uint64_t> next{1}, active{0};
    };

    enum class PurchaseResult { owned, noPoints, requirements, failed, purchased };

    template<class Actor>
    PurchaseResult Purchase(Actor& actor)
    {
        if (actor.Owned()) return PurchaseResult::owned;
        const auto before = actor.Points();
        if (!before) return PurchaseResult::noPoints;
        if (!actor.Requirements()) return PurchaseResult::requirements;
        actor.Grant();
        if (!actor.Owned()) {
            // Failed engine grants must not burn a point, even if a hook
            // charged one before refusing the grant.
            if (actor.Points() < before) actor.SetPoints(before);
            return PurchaseResult::failed;
        }
        const auto after = actor.Points();
        // Some perk overhauls charge inside AddPerk. Never charge twice.
        if (after >= before) actor.SetPoints(after - 1);
        return PurchaseResult::purchased;
    }
}
