#include "game/PerkTransaction.h"
#include "game/AttributeTransaction.h"
#include <cstdlib>
#include <iostream>
#include <limits>

using namespace FUI::Progression;
void Check(bool value) { if (!value) { std::cerr << "Progression regression failed\n"; std::abort(); } }
struct Actor
{
    unsigned points=2;
    bool owned=false, allowed=true, grant=true, charge=false;
    unsigned calls=0;
    bool Owned() const { return owned; }
    unsigned Points() const { return points; }
    void SetPoints(unsigned p) { points=p; }
    bool Requirements() const { return allowed; }
    void Grant() { ++calls; if(charge) --points; if(grant) owned=true; }
};
struct LevellingPlayer
{
    AttributeState state{6,2,200,100,{300,100,150,400}};
    int choice=0;
    bool ready=true, advanceWorks=true, settings=true;
    bool chargeOnRefusal=false, updateLevel=false, cumulativeXP=false;
    int pointDelta=0;
    unsigned advances=0, gains=0;
    bool Pending() const { return ready && state.xp>=state.threshold; }
    AttributeState Read() const { return state; }
    void SetPoints(unsigned points) { state.points=points; }
    bool PrepareGain() const { return settings; }
    void ApplyGain(float direction)
    {
        ++gains; state.attributes[choice]+=10*direction;
        if(choice==2) state.attributes[3]+=5*direction;
    }
    void Advance()
    {
        ++advances;
        if(advanceWorks) {
            if(updateLevel) ++state.level;
            state.points=static_cast<std::uint8_t>(state.points+pointDelta);
            if(!cumulativeXP) state.xp-=state.threshold;
            state.threshold+=125;
        }
        else if(chargeOnRefusal) state.points=static_cast<std::uint8_t>(state.points-1);
    }
};
int main()
{
    Actor a;
    Check(Purchase(a)==PurchaseResult::purchased && a.points==1 && a.owned);
    Check(Purchase(a)==PurchaseResult::owned && a.points==1 && a.calls==1);
    Actor b; b.grant=false;
    Check(Purchase(b)==PurchaseResult::failed && b.points==2);
    Actor c; c.charge=true;
    Check(Purchase(c)==PurchaseResult::purchased && c.points==1);
    Actor d; d.charge=true; d.grant=false;
    Check(Purchase(d)==PurchaseResult::failed && d.points==2);
    Actor e; e.points=0;
    Check(Purchase(e)==PurchaseResult::noPoints && e.calls==0);
    Actor f; f.allowed=false;
    Check(Purchase(f)==PurchaseResult::requirements && f.calls==0 && f.points==2);
    TicketGate gate;
    auto first=gate.Begin(); Check(first && !gate.Begin());
    gate.Cancel(); Check(!gate.Valid(first));
    auto second=gate.Begin(); Check(second && second!=first);
    gate.Finish(first); Check(gate.Valid(second));
    gate.Finish(second); Check(!gate.Busy());
    for(int choice=0;choice<3;++choice) {
        LevellingPlayer p; p.choice=choice;
        const auto before=p.state;
        Check(ClaimAttribute(p)==AttributeResult::applied);
        Check(p.state.level==6 && p.state.points==3 && p.advances==1 && p.gains==1);
        for(int n=0;n<3;++n) Check(p.state.attributes[n]==before.attributes[n]+(n==choice?10:0));
        Check(p.state.attributes[3]==before.attributes[3]+(choice==2?5:0));
        Check(ClaimAttribute(p)==AttributeResult::unavailable && p.advances==1);
    }
    LevellingPlayer refused; refused.advanceWorks=false;
    const auto original=refused.state;
    Check(ClaimAttribute(refused)==AttributeResult::failed && refused.state==original);
    LevellingPlayer unavailable; unavailable.ready=false;
    Check(ClaimAttribute(unavailable)==AttributeResult::unavailable && unavailable.gains==0);
    LevellingPlayer missingSettings; missingSettings.settings=false;
    Check(ClaimAttribute(missingSettings)==AttributeResult::failed && missingSettings.gains==0);
    // The reported failure: engine consumes a pending level, while GetLevel()
    // stays unchanged and no StatsMenu exists to credit the perk. Test both
    // XP representations, with and without a synchronous displayed-level change.
    for(bool cumulative:{false,true}) for(bool levelChanges:{false,true})
    for(unsigned bank:{0u,2u,254u,255u}) for(int award:{-1,0,1,2}) {
        LevellingPlayer p; p.cumulativeXP=cumulative; p.updateLevel=levelChanges;
        p.state.points=bank; p.pointDelta=award;
        const auto expected=(std::min)(255u,bank+static_cast<unsigned>((std::max)(1,award)));
        Check(ClaimAttribute(p)==AttributeResult::applied && p.state.points==expected);
        Check(p.advances==1 && p.gains==1);
        Check(ClaimAttribute(p)==AttributeResult::unavailable && p.state.points==expected);
    }
    LevellingPlayer failedDebit; failedDebit.advanceWorks=false; failedDebit.chargeOnRefusal=true;
    const auto beforeDebit=failedDebit.state;
    Check(ClaimAttribute(failedDebit)==AttributeResult::failed && failedDebit.state==beforeDebit);
    LevellingPlayer stacked; stacked.cumulativeXP=true; stacked.state.xp=350; stacked.state.points=0;
    Check(ClaimAttribute(stacked)==AttributeResult::applied && stacked.Pending() && stacked.state.points==1);
    Check(ClaimAttribute(stacked)==AttributeResult::applied && stacked.Pending() && stacked.state.points==2);
    Check(ClaimAttribute(stacked)==AttributeResult::applied && !stacked.Pending() && stacked.state.points==3);
    Check(ClaimAttribute(stacked)==AttributeResult::unavailable && stacked.state.points==3);
    auto observation=original;
    ++observation.level; ++observation.points; observation.attributes[0]+=10;
    Check(!ConsumedLevel(original,observation)); // gains alone cannot manufacture a receipt
    observation.threshold=std::numeric_limits<float>::infinity();
    Check(!ConsumedLevel(original,observation));
    std::cout << "Perk success/failure, duplicate clicks, external charging, requirements, cancellation and reload checks passed\n";
    std::cout << "All attributes, unchanged displayed level, XP/threshold commits, carry weight and refused-advance rollback passed\n";
    std::cout << "Zero/banked points, missing/extra engine awards, byte limits, duplicate claims and multiple pending levels passed\n";
}
