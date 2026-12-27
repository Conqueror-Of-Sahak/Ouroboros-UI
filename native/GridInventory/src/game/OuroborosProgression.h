#pragma once
#include <cstdint>
#include "game/AttributeTransaction.h"

namespace FUI::Progression
{
    bool PendingLevel();
    bool Busy();
    void CancelPending();
    void QueuePerk(std::uint32_t perkID, std::uint32_t baseID);
    std::uint32_t TakePurchasedPerk();
    bool QueueAttribute(int choice);
    AttributeResult TakeAttributeResult();
}
