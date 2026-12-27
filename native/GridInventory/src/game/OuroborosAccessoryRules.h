#pragma once
#include <cstdint>
#include <string>
#include <string_view>
namespace FUI::OuroborosAccessoryRules {
enum class Kind { Misc, Shoulder, Cape };
// Only classify non-core biped armour. Search the editor ID as well as the displayed name.
inline Kind Classify(const char* name,const char* editor,std::uint32_t mask) {
    std::string key=name?name:"";key+=' ';if(editor)key+=editor;
    for(char& c:key)if(c>='A' && c<='Z')c=char(c-'A'+'a');
    const auto has=[&](std::string_view word){return key.find(word)!=std::string::npos;};
    if(has("pauldron")||has("shoulder")||has("spaulder"))return Kind::Shoulder;
    if(has("cloak")||has("cape")||has("mantle")||(mask&(1u<<16)))return Kind::Cape;
    return Kind::Misc;
}
}
