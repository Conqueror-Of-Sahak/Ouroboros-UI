#pragma once
#include <algorithm>
#include <vector>

namespace FUI::OuroborosCarriedUnits {
struct Pool { int count{}; unsigned hands{}; bool plain{}; };
// A worn marker can belong to a stack. Remove physical equipped units, not
// every spare with the same base form. Ammunition reserves one capped quiver.
inline std::vector<int> Split(const std::vector<Pool>& pools,int equipped,bool ammunition) {
    std::vector<int> bag;for(const auto& p:pools)bag.push_back((std::max)(0,p.count));
    int remaining=(std::max)(0,equipped);
    const auto take=[&](std::size_t i,int limit){const int n=(std::min)({bag[i],remaining,limit});bag[i]-=n;remaining-=n;};
    for(std::size_t i=0;i<pools.size();++i)if(pools[i].hands)
        take(i,ammunition?bag[i]:int(bool(pools[i].hands&1))+int(bool(pools[i].hands&2)));
    // Missing engine markers are reconciled once, preferring ordinary units.
    for(bool plain:{true,false})for(std::size_t i=0;i<pools.size();++i)
        if(pools[i].plain==plain)take(i,bag[i]);
    return bag;
}
}
