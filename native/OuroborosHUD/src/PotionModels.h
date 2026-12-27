#pragma once
#include "PotionModelRules.h"
#include <array>
#include <memory>
#include <string>
namespace RE { class PlayerCharacter; }
namespace TrueFlasksAPI { class IVTrueFlasks1; }
namespace OuroborosPotionModels {
// Initialize once at DataLoaded. Capture runs only from the existing game task;
// event callbacks copy scalar IDs and never resolve or retain engine pointers.
void Initialize(TrueFlasksAPI::IVTrueFlasks1* api) noexcept;
void RecordUse(std::uint32_t formID) noexcept;
void InventoryChanged() noexcept;
void Reset() noexcept;
void Capture(RE::PlayerCharacter* player,
    const std::array<OuroborosPotionModelRules::Charge, 3>& charges) noexcept;
// Immutable complete snapshots are replayable after a Prisma document reload.
std::shared_ptr<const std::string> Packet() noexcept;
}
