#pragma once
#include <algorithm>
#include <cstdint>
#include <mutex>
namespace OuroborosHUDReveal {
struct Snapshot {std::uint64_t generation;std::int64_t start;bool instant;};
class Clock {
public:
    void Arm(){std::lock_guard lock(mutex);++generation;start=0;instant=false;}
    Snapshot Read()const{std::lock_guard lock(mutex);return {generation,start,instant};}
    bool Ready(std::uint64_t token,std::int64_t deadline,std::int64_t now,bool reduced=false){
        std::lock_guard lock(mutex);
        if(token!=generation || start || deadline<now-1000 || deadline>now+2000)return false;
        start=deadline;instant=reduced;return true;
    }
    double Progress(std::int64_t now,int duration)const{
        const auto s=Read();
        if(!s.start)return 0.;
        if(s.instant || duration<=0)return now>=s.start?1.:0.;
        return (std::clamp)(double(now-s.start)/duration,0.,1.);
    }
private:
    mutable std::mutex mutex;
    std::uint64_t generation{1};
    std::int64_t start{};
    bool instant{};
};
}
