#pragma once
#include <cstdint>
namespace RE { class TESForm; class TESObjectARMO; }
namespace SKSE { class SerializationInterface; }
namespace FUI::DualRing {
    bool IsCarrier(const RE::TESForm* form);
    void OnLoad();
    void Tick();
    void RevertGame(SKSE::SerializationInterface*);
    // Older shared inventory, wheel and carry code can query an absent secondary item.
    inline RE::TESObjectARMO* Second() { return nullptr; }
    inline std::uint16_t SecondUid() { return 0; }
    inline std::uint16_t SecondSig() { return 0; }
    inline bool TakeOffPending() { return false; }
    inline void TakeOff() {}
    inline void RequestTakeOff() {}
    inline void CancelTakeOff() {}
}
