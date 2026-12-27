#include "../src/PotionModelRules.h"
#include <cassert>
#include <iostream>
#include <limits>
#include <vector>

namespace API = OuroborosPotionImageAPI;
namespace Rules = OuroborosPotionModelRules;
int main() {
    std::vector<Rules::Candidate> candidates{
        {20, 0, false, "Health"}, {30, 0, true, "Favorite health"},
        {25, 0, true, "Earlier favorite"}, {4, 1, false, "Stamina"},
        {6, 2, false, "Magicka"}, {0, 0, true, "Invalid"}};
    assert(Rules::Representative(candidates, 0)->id == 25);
    std::reverse(candidates.begin(), candidates.end());
    assert(Rules::Representative(candidates, 0)->id == 25);
    assert(Rules::Representative(candidates, 1)->id == 4);
    assert(Rules::Representative(candidates, 2)->id == 6);
    assert(!Rules::Representative(candidates, 3));
    assert(!Rules::Representative({}, 0));
    assert(Rules::ChargeDropped({3, 3, true}, {2, 3, true}));
    assert(!Rules::ChargeDropped({3, 3, true}, {2, 2, true}));
    assert(!Rules::ChargeDropped({3, 3, false}, {2, 3, true}));
    assert(!Rules::ChargeDropped({2, 3, true}, {3, 3, true}));
    assert(!Rules::ChargeDropped({0, 0, true}, {0, 0, true}));
    assert(!Rules::ChargeDropped({4, 3, true}, {2, 3, true}));

    std::vector<Rules::Use> events{{25, 1100}, {999, 1101}};
    assert(Rules::ConfirmedUse(candidates, {}, events, 0, 1200, 1200)->id == 25);
    assert(!Rules::ConfirmedUse(candidates, {}, events, 1, 1200, 1200));
    assert(!Rules::ConfirmedUse(candidates, {}, events, 0, 0, 1200));
    assert(!Rules::ConfirmedUse(candidates, {}, events, 0, 1200, 2500));
    assert(!Rules::ConfirmedUse(candidates, {}, events, 0, 1200, 1000));
    assert(Rules::ConfirmedUse({}, candidates, events, 0, 1200, 1200)->id == 25);
    events.push_back({30, 1150});
    assert(!Rules::ConfirmedUse(candidates, {}, events, 0, 1200, 1200));
    events = {{999, 1100}};
    assert(!Rules::ConfirmedUse(candidates, {}, events, 0, 1200, 1200));
    events = {{25, 5000}};
    assert(!Rules::ConfirmedUse(candidates, {}, events, 0, 1200, 1200));

    API::InfoV1 query;
    query.state = static_cast<std::uint32_t>(API::State::kReady);
    query.token = 9; query.formID = 25; query.width = 512; query.height = 512;
    query.byteCount = API::kMaxBytes;
    assert(Rules::ValidReady(query, 9, 25, false));
    auto result = query; result.bytesCopied = result.byteCount;
    assert(Rules::SameCopy(query, result));
    result.token = 10; assert(!Rules::SameCopy(query, result));
    result = query; result.bytesCopied = 4; assert(!Rules::SameCopy(query, result));
    result = query; result.bytesCopied = result.byteCount; result.formID = 26;
    assert(!Rules::SameCopy(query, result));
    assert(!Rules::ValidReady(query, 0, 25, false));
    assert(!Rules::ValidReady(query, 9, 26, false));
    result = query; result.width = 513; assert(!Rules::ValidReady(result, 9, 25, false));
    result = query; result.height = 0; assert(!Rules::ValidReady(result, 9, 25, false));
    result = query; result.width = result.height = std::numeric_limits<std::uint32_t>::max();
    assert(!Rules::ValidReady(result, 9, 25, false));
    result = query; result.byteCount -= 4; assert(!Rules::ValidReady(result, 9, 25, false));
    result = query; result.pixelFormat = 0; assert(!Rules::ValidReady(result, 9, 25, false));
    result = query; result.structSize = 0; assert(!Rules::Matches(result, 9, 25));
    result = query; result.state = 99; assert(!Rules::Matches(result, 9, 25));
    result = query; result.state = static_cast<std::uint32_t>(API::State::kPending);
    assert(Rules::Matches(result, 9, 25)); assert(!Rules::ValidReady(result, 9, 25, false));
    std::cout << "37 potion-model provenance and bounded-copy assertions passed\n";
}
