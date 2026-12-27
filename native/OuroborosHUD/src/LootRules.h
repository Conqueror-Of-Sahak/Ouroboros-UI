#pragma once
#include <algorithm>
#include <cstdint>
#include <string>
#include <vector>
namespace OuroborosLoot {
struct Entry {
    std::uint64_t serial=0;
    std::uint32_t form=0;
    std::string name, kind;
    int count=0;
    std::int64_t added=0;
};
class Queue {
    std::vector<Entry> rows;
    std::uint64_t next=1;
public:
    void Clear() { rows.clear(); }
    void Expire(std::int64_t now) { std::erase_if(rows,[now](const Entry& e){return now-e.added>=4500;}); }
    void Push(std::uint32_t form,std::string name,std::string kind,int count,std::int64_t now) {
        if (!form || count<=0 || name.empty()) return;
        Expire(now);
        for (auto& row:rows) if (row.form==form && now-row.added<=250) {
            row.count=static_cast<int>(std::min<std::int64_t>(1000000000,static_cast<std::int64_t>(row.count)+count));
            row.added=now; return;
        }
        if (rows.size()>=4) rows.erase(rows.begin());
        rows.push_back({next++,form,std::move(name),std::move(kind),count,now});
    }
    const auto& Rows() const {return rows;}
};
}
