#include "game/OuroborosProgression.h"
#include "ui/OuroborosXPState.h"
#include "game/PerkTransaction.h"
#include "ui/Sfx.h"
#include "ui/OuroborosMenuTabs.h"
#include <atomic>
#include <cmath>

namespace FUI::Progression
{
    namespace
    {
        TicketGate g_gate;
        std::atomic<std::uint32_t> g_purchased{0};
        std::atomic<AttributeResult> g_attributeResult{AttributeResult::none};

        struct PerkActor
        {
            RE::PlayerCharacter* player;
            RE::BGSPerk* perk;
            bool Owned() const { return player->HasPerk(perk); }
            unsigned Points() const { return player->GetGameStatsData().perkCount; }
            void SetPoints(unsigned value) { player->GetGameStatsData().perkCount = static_cast<std::uint8_t>(value); }
            bool Requirements() const { return perk->perkConditions.IsTrue(player, player); }
            void Grant()
            {
                // Pinned CommonLib's SE-only TESObjectREFR declarations omit
                // an inherited slot. Use the engine index from Actor.cpp,
                // rather than the compiler's shifted virtual dispatch.
                using Fn = void(RE::Actor*, RE::BGSPerk*, std::uint32_t);
                REL::RelocateVirtual<Fn>(0xFB, 0xFD, static_cast<RE::Actor*>(player), perk, 0u);
            }
        };

        struct AttributePlayer
        {
            RE::PlayerCharacter* player;
            RE::ActorValue attribute;
            float gain{}, carry{};
            bool Pending() const { return PendingLevel(); }
            void SetPoints(unsigned value) { player->GetGameStatsData().perkCount = static_cast<std::uint8_t>(value); }
            AttributeState Read() const
            {
                const auto* data = player->GetInfoRuntimeData().skills->data;
                auto* av = player->AsActorValueOwner();
                return {player->GetLevel(), player->GetGameStatsData().perkCount,
                    data->xp, data->levelThreshold,
                    {av->GetPermanentActorValue(RE::ActorValue::kHealth),
                     av->GetPermanentActorValue(RE::ActorValue::kMagicka),
                     av->GetPermanentActorValue(RE::ActorValue::kStamina),
                     av->GetPermanentActorValue(RE::ActorValue::kCarryWeight)}};
            }
            bool PrepareGain()
            {
                auto* settings = RE::GameSettingCollection::GetSingleton();
                auto* hms = settings ? settings->GetSetting("iAVDhmsLevelUp") : nullptr;
                auto* weight = settings ? settings->GetSetting("fLevelUpCarryWeightMod") : nullptr;
                if (!hms || !weight) return false;
                gain = static_cast<float>(hms->GetInteger());
                carry = attribute == RE::ActorValue::kStamina ? weight->GetFloat() : 0.0f;
                SKSE::log::info("[OUROBOROS v0.30] Ouroboros attribute gain {}, carry {}", gain, carry);
                return std::isfinite(gain) && gain >= 0 && std::isfinite(carry);
            }
            void ApplyGain(float direction)
            {
                auto* av = player->AsActorValueOwner();
                av->ModActorValue(RE::ACTOR_VALUE_MODIFIER::kPermanent, attribute, gain * direction);
                if (carry != 0) av->ModActorValue(RE::ACTOR_VALUE_MODIFIER::kPermanent,
                    RE::ActorValue::kCarryWeight, carry * direction);
            }
            void Advance() { player->GetInfoRuntimeData().skills->AdvanceLevel(false); }
        };
    }

    bool PendingLevel()
    {
        auto* player = RE::PlayerCharacter::GetSingleton();
        auto* skills = player ? player->GetInfoRuntimeData().skills : nullptr;
        return skills && skills->data && std::isfinite(skills->data->xp) &&
            std::isfinite(skills->data->levelThreshold) && skills->data->levelThreshold > 0.0f &&
            skills->CanLevelUp();
    }
    bool Busy() { return g_gate.Busy(); }
    void CancelPending() { g_gate.Cancel(); g_purchased.store(0); g_attributeResult.store(AttributeResult::none); }
    std::uint32_t TakePurchasedPerk() { return g_purchased.exchange(0); }
    AttributeResult TakeAttributeResult()
    {
        return Busy() ? AttributeResult::pending : g_attributeResult.exchange(AttributeResult::none);
    }

    void QueuePerk(std::uint32_t perkID, std::uint32_t baseID)
    {
        auto* tasks = SKSE::GetTaskInterface();
        if (!tasks || !perkID) return;
        const auto ticket = g_gate.Begin();
        if (!ticket) return;
        tasks->AddUITask([ticket, perkID, baseID] {
            if (!g_gate.Valid(ticket)) return;
            auto* player = RE::PlayerCharacter::GetSingleton();
            auto* perk = RE::TESForm::LookupByID<RE::BGSPerk>(perkID);
            if (player && perk) {
                PerkActor actor{player, perk};
                const auto result = Purchase(actor);
                if (result == PurchaseResult::purchased) {
                    g_purchased.store(baseID);
                    Sfx::PerkUnlocked();
                    SKSE::log::info("[OUROBOROS v0.27] confirmed perk {:08X}; points {}", perkID, actor.Points());
                } else if (result == PurchaseResult::failed) {
                    Sfx::Notify("Perk was not granted. Your point was kept.");
                    SKSE::log::warn("[OUROBOROS v0.27] native grant failed for {:08X}", perkID);
                }
            }
            g_gate.Finish(ticket);
        });
    }

    bool QueueAttribute(int choice)
    {
        auto* tasks = SKSE::GetTaskInterface();
        if (!tasks || choice < 0 || choice > 2 || !PendingLevel()) return false;
        const auto ticket = g_gate.Begin();
        if (!ticket) return false;
        g_attributeResult.store(AttributeResult::pending);
        const auto xpGeneration = OuroborosXPState::playerXP.BeginCapture();
        // This queue also runs while the inventory pauses gameplay. The
        // transaction updates the player directly and never creates a menu.
        tasks->AddUITask([ticket, choice, xpGeneration] {
            if (!g_gate.Valid(ticket)) return;
            auto result = AttributeResult::unavailable;
            if (PendingLevel()) {
                constexpr RE::ActorValue attributes[] = {
                    RE::ActorValue::kHealth, RE::ActorValue::kMagicka, RE::ActorValue::kStamina};
                auto* player = RE::PlayerCharacter::GetSingleton();
                AttributePlayer actor{player, attributes[choice]};
                const auto before = actor.Read();
                result = ClaimAttribute(actor);
                const auto after = actor.Read();
                SKSE::log::info("[OUROBOROS v0.30] attribute {}; result {}; level {} -> {}; XP {} -> {}; threshold {} -> {}; perk points {} -> {}", choice,
                    static_cast<int>(result), before.level, after.level, before.xp, after.xp,
                    before.threshold, after.threshold, before.points, after.points);
                if (result == AttributeResult::applied) {
                    OuroborosXPState::playerXP.Publish(xpGeneration, after.xp, after.threshold);
                    // Routing belongs to the committed action, not to whether
                    // ImGui still draws the chooser on the following frame.
                    OuroborosMenuTabs::OpenSkills();
                    Sfx::LevelUp();
                    SKSE::log::info("[OUROBOROS v0.30] attribute committed; custom Perk Tree requested; {} perk points ready", after.points);
                }
            }
            g_attributeResult.store(result);
            g_gate.Finish(ticket);
        });
        return true;
    }
}
