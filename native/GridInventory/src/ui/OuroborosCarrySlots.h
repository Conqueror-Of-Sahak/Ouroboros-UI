#pragma once
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <string>
#include <string_view>
#include <cctype>

namespace FUI::OuroborosCarrySlots {
inline int Bonus(float points, int perSlot, int limit) {
    if (!std::isfinite(points) || points <= 0 || perSlot <= 0 || limit <= 0) return 0;
    return static_cast<int>((std::min)(static_cast<float>(limit),
        std::floor(points / perSlot + .00001f)));
}
inline int Combined(int permanent, int effects, int locked) {
    permanent = (std::clamp)(permanent, 0, (std::max)(0, locked));
    return permanent + (std::clamp)(effects, 0, (std::max)(0, locked-permanent));
}
inline float ExternalPoints(float raw, float internal, float baseline, float staminaGain) {
    // Stamina already awards four slots per investment: do not count its
    // vanilla carry-weight award a second time. Internal grid abilities
    // exist only to control encumbrance and must never unlock cells.
    return raw - internal - baseline - staminaGain;
}
inline std::string Describe(float magnitude, float duration, int perSlot,
                            bool harmful=false, bool equipped=false, int limit=50) {
    if (perSlot <= 0 || limit <= 0) return "Carry-slot bonuses are disabled.";
    if (!std::isfinite(magnitude)) return "Inventory capacity bonus unavailable.";
    const float slots=(std::min)(static_cast<float>(limit),std::fabs(magnitude)/perSlot);
    const bool whole=std::fabs(slots-std::round(slots))<.0001f;
    char number[48];std::snprintf(number,sizeof(number),whole?"%.0f":"%.2f",slots);
    std::string amount=number;
    if(!whole){while(amount.size()>1&&amount.back()=='0')amount.pop_back();}
    std::string text;
    if(harmful || magnitude<0)text="Reduces bonus inventory capacity by "+amount+" slot"+(slots==1?"":"s");
    else if(whole)text="Unlocks "+amount+" inventory slot"+(slots==1?"":"s");
    else text="Adds "+amount+" Carry Slots";
    if(std::isfinite(duration)&&duration>0){
        std::snprintf(number,sizeof(number),"%.0f",std::ceil(duration));
        text+=" for "+std::string(number)+" second"+(duration==1?"":"s");
    }else if(equipped)text+=" while equipped";
    text+=".";
    if(!whole)text+=" Combined bonuses unlock whole slots.";
    return text;
}
// Replace only sentences about carry weight. Preserve unrelated artifact or
// spell prose, including other effects, flavour text and requirements.
inline std::string Rewrite(std::string text, std::string_view replacement) {
    std::string out;std::size_t begin=0;bool replaced=false;
    while(begin<text.size()){
        auto end=text.find_first_of(".!?\n",begin);
        while(end!=std::string::npos && text[end]=='.' && end>0 && end+1<text.size() &&
              std::isdigit(static_cast<unsigned char>(text[end-1])) &&
              std::isdigit(static_cast<unsigned char>(text[end+1])))
            end=text.find_first_of(".!?\n",end+1);
        const auto length=end==std::string::npos?text.size()-begin:end+1-begin;
        auto part=text.substr(begin,length),lower=part;
        for(auto& c:lower)c=static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
        if(lower.find("carry weight")!=std::string::npos || lower.find("carrying capacity")!=std::string::npos){
            if(!replaced){if(!out.empty()&&out.back()!='\n')out+=' ';out+=replacement;replaced=true;}
        }else out+=part;
        begin+=length;
    }
    if(!replaced){if(!out.empty())out+="\n\n";out+=replacement;}
    return out;
}
}
