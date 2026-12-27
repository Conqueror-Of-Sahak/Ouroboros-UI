#pragma once
#include <RE/Skyrim.h>
#include "ui/OuroborosRarityRules.h"
#include <unordered_set>
namespace FUI::OuroborosRarity {
inline unsigned Score(std::uint32_t base,const RE::ExtraDataList* extras){
    auto* form=RE::TESForm::LookupByID(base);if(!form)return 0;
    RE::EnchantmentItem* enchant=nullptr;
    // Match Skyrim's item card: the base enchantment wins over hidden markers.
    if(auto* data=form->As<RE::TESEnchantableForm>())enchant=data->formEnchanting;
    if(!enchant && extras)if(auto* extra=const_cast<RE::ExtraDataList*>(extras)->GetByType<RE::ExtraEnchantment>())enchant=extra->enchantment;
    if(!enchant)return 0;
    unsigned points=0;std::unordered_set<RE::FormID> seen;
    for(auto* e:enchant->effects)if(e&&e->baseEffect&&!e->baseEffect->data.flags.any(RE::EffectSetting::EffectSettingData::Flag::kHideInUI)&&seen.insert(e->baseEffect->GetFormID()).second){
        points+=OuroborosRarityRules::Points(e->baseEffect->GetFormID(),e->GetMagnitude());
        if(seen.size()==4)break;
    }
    return (std::min)(12u,points);
}
inline std::uint8_t Tier(std::uint32_t base,const RE::ExtraDataList* extras){return static_cast<std::uint8_t>(OuroborosRarityRules::Band(Score(base,extras)));}
}
