#pragma once
#include <array>
#include <cstddef>
#include <string_view>

namespace FUI::OuroborosInventoryArt {
enum class Style { Original, Relic, Nordic, Reference };
enum class Light { Off, Soft, Deep };
inline constexpr const char* lights[]={"Off","Soft","Deep"};
enum class Kind { Icon, Arch, Rim, Socket, Rule };
enum class Place : std::size_t {
#define OUROBOROS_ART(id, ...) id,
#include "ui/OuroborosInventoryArt.inc"
#undef OUROBOROS_ART
    Count
};
struct Piece {
    const char* key;const char* group;const char* label;Kind kind;Style initial;
    std::array<const char*,4> files;
};
inline constexpr std::array<Piece,static_cast<std::size_t>(Place::Count)> pieces={{
#define OUROBOROS_ART(id,key,group,label,kind,initial,original,relic,nordic,reference) {key,group,label,Kind::kind,Style::initial,{original,relic,nordic,reference}},
#include "ui/OuroborosInventoryArt.inc"
#undef OUROBOROS_ART
}};
inline constexpr const char* names[]={"Original","Relic","Nordic","Reference"};
inline constexpr const Piece& Describe(Place p){return pieces[static_cast<std::size_t>(p)];}
inline constexpr Place Offset(Place first,std::size_t n){return static_cast<Place>(static_cast<std::size_t>(first)+n);}
inline bool Equal(std::string_view a,std::string_view b) {
    if(a.size()!=b.size())return false;
    auto lower=[](char c){return c>='A'&&c<='Z'?char(c+'a'-'A'):c;};
    for(std::size_t i=0;i<a.size();++i)if(lower(a[i])!=lower(b[i]))return false;
    return true;
}
inline std::string_view Trim(std::string_view s){
    auto a=s.find_first_not_of(" \t\r\n");
    return a==s.npos?std::string_view{}:s.substr(a,s.find_last_not_of(" \t\r\n")-a+1);
}
struct Profile {
    std::array<Style,pieces.size()> pick{};
    Light lighting=Light::Soft;
    void SetLighting(std::string_view value){
        for(std::size_t i=0;i<3;++i)if(Equal(Trim(value),lights[i])){lighting=static_cast<Light>(i);return;}
    }
    Profile(){for(std::size_t i=0;i<pieces.size();++i)pick[i]=pieces[i].initial;}
    void Apply(std::string_view line) {
        const auto eq=line.find('=');if(eq==line.npos)return;
        const auto key=Trim(line.substr(0,eq)),name=Trim(line.substr(eq+1));
        for(std::size_t i=0;i<pieces.size();++i)if(Equal(key,pieces[i].key)){
            for(std::size_t j=0;j<4;++j)if((j!=3||pieces[i].files[3])&&Equal(name,names[j])){pick[i]=static_cast<Style>(j);return;}
            return;
        }
    }
};
inline Place Equipment(std::string_view key) {
    for(std::size_t i=std::size_t(Place::EquipHead);i<=std::size_t(Place::EquipRingR);++i)
        if(key==std::string_view(pieces[i].key).substr(6))return static_cast<Place>(i);
    return Place::Count;
}
}
