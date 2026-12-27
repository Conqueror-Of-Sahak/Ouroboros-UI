#include "PCH.h"
#include "OuroborosSpellArchive.h"
#include "ui/UIRoot.h"
#include "ui/OuroborosMenuTabs.h"
#include "ui/Wheeler.h"
#include <mutex>

namespace FUI::OuroborosSpellArchive
{
    namespace {
        std::mutex mutex;
        OuroborosSpellArchiveRules::Ledger ledger;
        Result result{Result::none};
        bool Supported(RE::SpellItem* spell)
        {
            if (!spell || !spell->GetFile(0)) return false;
            using Type = RE::MagicSystem::SpellType;
            const auto type = spell->GetSpellType();
            return type == Type::kSpell || type == Type::kPower || type == Type::kLesserPower;
        }
        bool Favourite(RE::SpellItem* spell)
        {
            auto* favourites = RE::MagicFavorites::GetSingleton();
            return favourites && std::find(favourites->spells.begin(), favourites->spells.end(), spell) != favourites->spells.end();
        }
        Entry Describe(RE::SpellItem* spell)
        {
            if (!Supported(spell)) return {};
            const char* name = spell->GetName();
            return {spell->GetFormID(), spell->GetLocalFormID(), std::string(spell->GetFile(0)->GetFilename()),
                name && *name ? name : "Unnamed spell", Favourite(spell)};
        }
        RE::SpellItem* Resolve(const Entry& entry)
        {
            // Resolve by owning plugin + local ID, also for ESL files and missing plugins.
            // Never trust a stale full form ID that could now name a different spell.
            auto* data = RE::TESDataHandler::GetSingleton();
            auto* spell = data ? data->LookupForm<RE::SpellItem>(entry.localID, entry.plugin) : nullptr;
            return Supported(spell) && OuroborosSpellArchiveRules::Key(Describe(spell)) == OuroborosSpellArchiveRules::Key(entry) ? spell : nullptr;
        }
        bool SessionReady()
        {
            auto* player = RE::PlayerCharacter::GetSingleton();
            return player && player->Is3DLoaded() && UIRoot::IsSessionOpen() &&
                OuroborosMenuTabs::CurrentPage() == OuroborosMenuTabs::Page::kSpells;
        }
        template <class Action> bool Queue(Action action)
        {
            auto* tasks = SKSE::GetTaskInterface();
            if (!tasks || !SessionReady()) return false;
            std::optional<std::uint64_t> token;
            { std::lock_guard lock(mutex); token = ledger.Begin(); if (!token) return false; result = Result::pending; }
            tasks->AddUITask([token = *token, action] {
                std::lock_guard lock(mutex);
                if (!ledger.Current(token)) return;
                result = SessionReady() ? action() : Result::unavailable;
                ledger.pending = false;
            });
            return true;
        }
    }
    bool CanForget(RE::SpellItem* spell)
    {
        auto* player = RE::PlayerCharacter::GetSingleton();
        return player && Supported(spell) && player->HasSpell(spell) && OuroborosSpellArchiveRules::Valid(Describe(spell));
    }
    std::size_t Count() { std::lock_guard lock(mutex); return ledger.entries.size(); }
    bool Busy() { std::lock_guard lock(mutex); return ledger.pending; }
    Result TakeResult() { std::lock_guard lock(mutex); const auto r = result; if (!ledger.pending) result = Result::none; return r; }
    void CancelPending() { std::lock_guard lock(mutex); ledger.Cancel(); result = Result::none; }
    void Revert() { std::lock_guard lock(mutex); ledger.Revert(); result = Result::none; }
    std::vector<Row> Snapshot()
    {
        std::vector<Entry> entries;
        { std::lock_guard lock(mutex); entries = ledger.entries; }
        std::vector<Row> rows; rows.reserve(entries.size());
        auto* player = RE::PlayerCharacter::GetSingleton();
        for (const auto& e : entries) {
            auto* spell = Resolve(e);
            rows.push_back({e, spell != nullptr, player && spell && player->HasSpell(spell)});
        }
        return rows;
    }
    bool QueueForget(std::uint32_t formID)
    {
        return Queue([formID] {
            auto* spell = RE::TESForm::LookupByID<RE::SpellItem>(formID);
            auto* player = RE::PlayerCharacter::GetSingleton();
            if (!CanForget(spell)) return Result::unavailable;
            return ledger.Forget(Describe(spell), [&] {
                player->RemoveSpell(spell);
                if (player->HasSpell(spell)) return false;
                Wheeler::UnequipManagedSpell(spell);
                if (auto* fav = RE::MagicFavorites::GetSingleton()) fav->RemoveFavorite(spell);
                return true;
            });
        });
    }
    bool QueueRestore(const Entry& entry)
    {
        return Queue([entry] {
            auto* spell = Resolve(entry);
            auto* player = RE::PlayerCharacter::GetSingleton();
            if (!spell || !player) return Result::unavailable;
            return ledger.Restore(entry, [&](const Entry& saved) {
                if (!player->HasSpell(spell)) player->AddSpell(spell);
                if (!player->HasSpell(spell)) return false;
                if (saved.favourite) if (auto* fav = RE::MagicFavorites::GetSingleton()) fav->SetFavorite(spell);
                return true;
            });
        });
    }
    void Save(SKSE::SerializationInterface* intfc)
    {
        std::vector<std::uint8_t> bytes;
        { std::lock_guard lock(mutex); bytes = OuroborosSpellArchiveRules::Encode(ledger.entries); }
        if (!intfc || bytes.empty() || !intfc->OpenRecord(OuroborosSpellArchiveRules::Record, OuroborosSpellArchiveRules::Version) ||
            !intfc->WriteRecordData(bytes.data(), static_cast<std::uint32_t>(bytes.size())))
            logger::error("[SpellArchive] Could not save recovery history");
    }
    void Load(SKSE::SerializationInterface* intfc, std::uint32_t version, std::uint32_t length)
    {
        using namespace OuroborosSpellArchiveRules;
        if (!intfc || version != Version || length < 4 || length > MaxBytes) {
            logger::warn("[SpellArchive] Unsupported or invalid recovery record"); return;
        }
        std::vector<std::uint8_t> bytes(length);
        if (intfc->ReadRecordData(bytes.data(), length) != length) return;
        auto decoded = Decode(version, bytes);
        if (!decoded) { logger::warn("[SpellArchive] Corrupt recovery record rejected"); return; }
        for (auto& e : *decoded) {
            std::uint32_t resolved{};
            e.formID = intfc->ResolveFormID(e.formID, resolved) ? resolved : 0;
        }
        std::lock_guard lock(mutex);
        ledger.Cancel(); ledger.entries = std::move(*decoded); result = Result::none;
        // Actual learned spells belong to Skyrim's save. Never remove them again on load.
    }
}
