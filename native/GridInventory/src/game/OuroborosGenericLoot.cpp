#include "game/OuroborosGenericGear.h"
#include "game/OuroborosGenericLoot.h"
#include <cmath>
#include <filesystem>
#include <fstream>
#include <iterator>
#include <zlib.h>

namespace FUI::OuroborosGenericLoot {
namespace {
std::vector<char> Inflate(const std::vector<char>& source){
    if(source.size()<4)throw std::runtime_error("missing uncompressed size");
    uLongf n=OuroborosGenericGear::U32(source.data());
    if(n>32u*1024*1024)throw std::runtime_error("oversized compressed record");
    std::vector<char> output(n);
    if(uncompress(reinterpret_cast<Bytef*>(output.data()),&n,
        reinterpret_cast<const Bytef*>(source.data()+4),static_cast<uLong>(source.size()-4))!=Z_OK ||
        n!=output.size())throw std::runtime_error("invalid compressed record");
    return output;
}
bool OutsideProfile(RE::TESBoundObject* object,const RE::EnchantmentItem* enchant){
    auto* armor=object->As<RE::TESObjectARMO>();
    using Slot=RE::BGSBipedObjectForm::BipedObjectSlot;
    bool jewel=false;if(armor)jewel=armor->GetSlotMask().any(Slot::kRing,Slot::kAmulet);
    if(enchant->effects.size()>4)return true;
    for(auto* effect:enchant->effects){
        if(!effect || !effect->baseEffect)return true;
        // These IDs all belong to Skyrim.esm, the primary full master (index 00).
        const auto id=effect->baseEffect->GetFormID();float cap=0.f;
        if(id==0x4605a && object->As<RE::TESObjectWEAP>())cap=3.f;
        if(armor){
            const auto slots=armor->GetSlotMask();
            if(id==0x7a0f6 && (jewel||slots.any(Slot::kBody,Slot::kHead,Slot::kCirclet)))cap=4.f;
            if(id==0x7a0fb && jewel)cap=8.f;
            if(id==0x49507 && (jewel||slots.any(Slot::kBody,Slot::kFeet)))cap=8.f;
            if(id==0xb7a35 && (jewel||slots.any(Slot::kShield)))cap=3.f;
        }
        const float magnitude=effect->GetMagnitude();
        if(cap==0 || !std::isfinite(magnitude) || magnitude<=0 || magnitude>cap)return true;
    }
    return false;
}
}
void Apply(){
    using namespace OuroborosGenericGear;
    auto* data=RE::TESDataHandler::GetSingleton();if(!data)return;
    std::vector<Gear> records;
    for(const char* name:{"Skyrim.esm","Update.esm","Dawnguard.esm","HearthFires.esm","Dragonborn.esm"}){
        std::ifstream file(std::filesystem::path("Data")/name,std::ios::binary);
        if(!file)continue;
        try{
            auto batch=Read(file,name,Inflate);
            records.insert(records.end(),std::make_move_iterator(batch.begin()),std::make_move_iterator(batch.end()));
        }catch(const std::exception& error){SKSE::log::warn("[Ouroboros loot] {}: {}",name,error.what());}
    }
    const MaterialIndex index(records);
    std::unordered_map<RE::TESForm*,RE::TESBoundObject*> swaps;
    const auto resolve=[&](const Key& key)->RE::TESBoundObject*{
        auto* form=key.local?data->LookupForm(key.local,key.master):nullptr;
        return form?form->As<RE::TESBoundObject>():nullptr;
    };
    unsigned noMatch=0;
    for(const auto& record:records){
        const auto stem=GenericStem(record);if(stem.empty())continue;
        auto* object=resolve(record.key);
        auto* base=object?object->As<RE::TESEnchantableForm>():nullptr;
        if(!base||!base->formEnchanting || !OutsideProfile(object,base->formEnchanting))continue;
        const Key key=index.Counterpart(record,std::string(stem));
        auto* plain=resolve(key);
        auto* ordinary=plain?plain->As<RE::TESEnchantableForm>():nullptr;
        if(!ordinary || ordinary->formEnchanting || object->GetFormType()!=plain->GetFormType()){++noMatch;continue;}
        swaps.emplace(object,plain);
    }
    unsigned changed=0;
    for(auto* list:data->GetFormArray<RE::TESLevItem>())if(list){
        for(auto& entry:list->entries)if(const auto i=swaps.find(entry.form);i!=swaps.end()){
            entry.form=i->second;++changed;
        }
    }
    SKSE::log::info("[Ouroboros loot] redirected {} generic leveled entries, {} variants, {} without a verified plain counterpart",
                    changed,swaps.size(),noMatch);
}
}
