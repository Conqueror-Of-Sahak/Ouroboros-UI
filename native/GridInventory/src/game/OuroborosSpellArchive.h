#pragma once
#include "OuroborosSpellArchiveRules.h"
namespace RE { class SpellItem; }
namespace SKSE { class SerializationInterface; }
namespace FUI::OuroborosSpellArchive
{
    using Entry = OuroborosSpellArchiveRules::Entry;
    using Result = OuroborosSpellArchiveRules::Result;
    struct Row { Entry entry; bool available{}, known{}; };
    bool CanForget(RE::SpellItem* spell);
    std::size_t Count();
    std::vector<Row> Snapshot();
    bool QueueForget(std::uint32_t formID);
    bool QueueRestore(const Entry& entry);
    bool Busy();
    Result TakeResult();
    void CancelPending();
    void Revert();
    void Save(SKSE::SerializationInterface* intfc);
    void Load(SKSE::SerializationInterface* intfc, std::uint32_t version, std::uint32_t length);
}
