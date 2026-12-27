#pragma once
#include "game/OuroborosPartyRules.h"
#include "ui/OuroborosLayout.h"
#include "ui/UnitRef.h"
#include <array>
#include <memory>
#include <string>
#include <vector>

namespace FUI::OuroborosParty {
struct Member { RE::FormID id=0; std::string name; unsigned level=1; bool loaded=true; std::string race; };
struct Item {
    RE::TESBoundObject* object=nullptr; std::string name; int count=0;
    float weight=0; int value=0; bool worn=false;
    OuroborosPartyRules::Tile tile;
    OuroborosPartyRules::Placement place;
    std::uint8_t glow=0; UnitRef unit{};
};
struct Snapshot {
    std::vector<Member> members;
    Member actor;
    float experience=0,levelThreshold=0;
    std::array<float,256> values{};
    std::array<float,3> poolDamage{};
    std::array<RE::TESBoundObject*,12> equipment{};
    std::array<std::uint8_t,12> equipmentGlow{};
    std::array<UnitRef,12> equipmentUnit{};
    std::vector<Item> items;
    float damage=0; int gold=0,usedSlots=0;
    float Value(RE::ActorValue av)const {
        const auto i=static_cast<std::size_t>(av);return i<values.size()?values[i]:0;
    }
};
// Begin/Tick/End and ActorForView run on the game's menu update thread.
// Render code receives immutable snapshots and only queues a selection ID.
void Begin();
void End();
void Tick();
RE::NiPointer<RE::Actor> ActorForView();
std::shared_ptr<const Snapshot> Read();
void Select(RE::FormID);
void Step(int direction);
bool Inspecting();
void DrawTabs(const OuroborosLayout::Layout&);
void DrawInventory(const OuroborosLayout::Layout&,const Snapshot&);
void DrawEquipment(const OuroborosLayout::Layout&,const Snapshot&);
}
