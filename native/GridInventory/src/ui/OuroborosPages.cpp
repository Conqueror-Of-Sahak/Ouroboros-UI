#include "compat/ExternalDescriptions.h"
#include "ui/OuroborosInventoryArt.h"
#include "ui/OuroborosTypography.h"
#include "ui/OuroborosAnimationTiming.h"
#include "ui/OuroborosPages.h"
#include "ui/OuroborosMagicLayout.h"
#include "ui/OuroborosConceptWorld62.h"
#include "ui/OuroborosConceptModal62.h"
#include "ui/OuroborosMagicCategories.h"
#include "ui/OuroborosMagicFocusR68.h"
#include "ui/OuroborosSpellPreview.h"
#include "ui/OuroborosSpellArchiveUI.h"
#include "ui/OuroborosFogMorph.h"
#include "game/OuroborosSpellArchive.h"
#include "ui/OuroborosDragonScript.h"
#include "ui/OuroborosMenuController.h"
#include "ui/Grid.h"
#include "ui/OuroborosCarrySlots.h"
#include "ui/OuroborosPageModel.h"
#include "ui/OuroborosPageAssets.h"
#include "ui/OuroborosSpriteBounds.h"
#include "ui/OuroborosTextureMetrics.h"
#include "ui/OuroborosStars.h"
#include "ui/OuroborosPerkRules.h"
#include "ui/OuroborosPerkR66.h"
#include "ui/OuroborosConstellationArt.h"
#include <atomic>
#include <cfloat>
#include "game/OuroborosProgression.h"

#include "ui/IconCache.h"
#include "ui/ItemPreview.h"
#include "ui/OuroborosMenuTabs.h"
#include "ui/Sfx.h"
#include "ui/Theme.h"
#include "ui/UIRoot.h"

#include <algorithm>
#include <array>
#include <cctype>
#include <cmath>
#include <cstdint>
#include <functional>
#include <string>
#include <string_view>
#include <unordered_map>
#include <unordered_set>
#include <vector>

namespace FUI::OuroborosPages
{
    namespace
    {
        constexpr ImU32 kIvory = IM_COL32(255, 255, 255, 255);
        constexpr ImU32 kGold = IM_COL32(244, 244, 244, 255);
        constexpr ImU32 kDim = IM_COL32(221, 221, 221, 255);
        constexpr ImU32 kOwned = IM_COL32(206,206,206, 255);
        constexpr ImU32 kAvailable = IM_COL32(189, 211, 211, 255);
        constexpr ImU32 kLocked = IM_COL32(101,101,101, 255);
        RE::FormID g_unlockPulsePerk = 0;
        double g_unlockPulseAt = -100.0;
        const IconCache::Icon* OuroborosGlyphAtlas()
        {
            static IconCache::Icon atlas;
            static bool attempted = false;
            if (!attempted) {
                attempted = true;
                IconCache::LoadPngTexture(
                    "Data\\SKSE\\Plugins\\GridInventory_ink\\ouroboros_skill_glyphs_v031.png",
                    atlas, false, nullptr, OuroborosTextureMetrics::UploadLimit(
                        "ouroboros_skill_glyphs_v031.png", ImGui::GetIO().DisplaySize.x));
            }
            return atlas.srv ? &atlas : nullptr;
        }

        const IconCache::Icon* OuroborosPerkNodeAtlas(bool magic)
        {
            static IconCache::Icon martialAtlas;
            static IconCache::Icon magicAtlas;
            static bool attemptedMartial = false;
            static bool attemptedMagic = false;
            auto& atlas = magic ? magicAtlas : martialAtlas;
            auto& attempted = magic ? attemptedMagic : attemptedMartial;
            if (!attempted) {
                attempted = true;
                IconCache::LoadPngTexture(
                    magic
                        ? "Data\\SKSE\\Plugins\\GridInventory_ink\\ouroboros_perk_magic_v031.png"
                        : "Data\\SKSE\\Plugins\\GridInventory_ink\\ouroboros_perk_martial_v031.png",
                    atlas, false, nullptr, OuroborosTextureMetrics::UploadLimit(
                        magic ? "ouroboros_perk_magic_v031.png" : "ouroboros_perk_martial_v031.png",
                        ImGui::GetIO().DisplaySize.x));
            }
            return atlas.srv ? &atlas : nullptr;
        }

        void DrawGlyph(ImDrawList* dl, int index, const ImVec2& p0, const ImVec2& p1,
                       ImU32 tint = IM_COL32_WHITE)
        {
            if (!dl || p1.x <= p0.x || p1.y <= p0.y) return;
            const ImVec2 c((p0.x + p1.x) * .5f, (p0.y + p1.y) * .5f);
            const float r = (std::min)(p1.x - p0.x, p1.y - p0.y) * .47f;
            if (const auto* atlas = OuroborosGlyphAtlas()) {
                index = (std::clamp)(index, 0, 23);
                const auto uv=OuroborosPageAssets::kSkills[index];
                const ImVec2 uv0(uv.x0,uv.y0),uv1(uv.x1,uv.y1);
                const float sourceW=(std::max)(.001f,(uv1.x-uv0.x)*atlas->w),sourceH=(std::max)(.001f,(uv1.y-uv0.y)*atlas->h);
                const float fit=(std::min)((p1.x-p0.x)/sourceW,(p1.y-p0.y)/sourceH),w=sourceW*fit,h=sourceH*fit;
                OuroborosInventoryArt::ContactRect(dl,reinterpret_cast<ImTextureID>(atlas->srv),{c.x-w*.5f,c.y-h*.5f},{c.x+w*.5f,c.y+h*.5f},Theme::Scale(),uv0,uv1);
                dl->AddImage(reinterpret_cast<ImTextureID>(atlas->srv),{c.x-w*.5f,c.y-h*.5f},{c.x+w*.5f,c.y+h*.5f},uv0,uv1,tint);
            } else {
                dl->AddCircle(c, r * .78f, kGold, 24, 2.0f);
            }
        }

        void DrawPerkGlyph(ImDrawList* dl, int index, bool magic, RE::FormID variant,
                           const ImVec2& p0, const ImVec2& p1,
                           ImU32 tint = IM_COL32_WHITE)
        {
            if (!dl || p1.x <= p0.x || p1.y <= p0.y) return;
            const ImVec2 c((p0.x + p1.x) * .5f, (p0.y + p1.y) * .5f);
            const float r = (std::min)(p1.x - p0.x, p1.y - p0.y) * .47f;
            const auto alpha = static_cast<int>((tint >> IM_COL32_A_SHIFT) & 0xFFu);
            dl->AddCircleFilled(c, r, IM_COL32(0, 0, 0, alpha), 40);
            if (const auto* atlas = OuroborosPerkNodeAtlas(magic)) {
                index = (std::clamp)(index, 0, 63);
                const auto uv=magic?OuroborosPageAssets::kMagic[index]:OuroborosPageAssets::kMartial[index];
                const ImVec2 uv0(uv.x0,uv.y0),uv1(uv.x1,uv.y1);
                const float sourceW=(std::max)(.001f,(uv1.x-uv0.x)*atlas->w),sourceH=(std::max)(.001f,(uv1.y-uv0.y)*atlas->h);
                const float fit=(std::min)((p1.x-p0.x)/sourceW,(p1.y-p0.y)/sourceH),w=sourceW*fit,h=sourceH*fit;
                OuroborosInventoryArt::ContactRect(dl,reinterpret_cast<ImTextureID>(atlas->srv),{c.x-w*.5f,c.y-h*.5f},{c.x+w*.5f,c.y+h*.5f},Theme::Scale(),uv0,uv1);
                dl->AddImage(reinterpret_cast<ImTextureID>(atlas->srv),{c.x-w*.5f,c.y-h*.5f},{c.x+w*.5f,c.y+h*.5f},uv0,uv1,tint);
            } else {
                DrawGlyph(dl, magic ? 12 + index % 6 : index % 12, p0, p1, tint);
            }


        }

        bool ContainsI(std::string_view text, std::string_view needle)
        {
            if (needle.empty()) return true;
            return std::search(text.begin(), text.end(), needle.begin(), needle.end(),
                [](char a, char b) {
                    return std::tolower(static_cast<unsigned char>(a)) ==
                           std::tolower(static_cast<unsigned char>(b));
                }) != text.end();
        }

        void OuroborosText(ImDrawList* dl, ImVec2 p, const char* text, float px,
                        ImU32 col = kIvory)
        {
            Theme::TextOutlined(dl, p, col, text ? text : "", Theme::SnapAbs(px));
        }

        std::string Description(RE::TESDescription* desc, RE::TESForm* form)
        {
            if (!desc || !form) return {};
            RE::BSString out;
            desc->GetDescription(out, form);
            if (!out.c_str() || !*out.c_str()) return {};
            return out.c_str();
        }

        const char* SkillName(RE::ActorValue av)
        {
            using AV = RE::ActorValue;
            switch (av) {
            case AV::kOneHanded: return "One-Handed";
            case AV::kTwoHanded: return "Two-Handed";
            case AV::kArchery: return "Archery";
            case AV::kBlock: return "Block";
            case AV::kSmithing: return "Smithing";
            case AV::kHeavyArmor: return "Heavy Armor";
            case AV::kLightArmor: return "Light Armor";
            case AV::kPickpocket: return "Pickpocket";
            case AV::kLockpicking: return "Lockpicking";
            case AV::kSneak: return "Sneak";
            case AV::kAlchemy: return "Alchemy";
            case AV::kSpeech: return "Speech";
            case AV::kAlteration: return "Alteration";
            case AV::kConjuration: return "Conjuration";
            case AV::kDestruction: return "Destruction";
            case AV::kIllusion: return "Illusion";
            case AV::kRestoration: return "Restoration";
            case AV::kEnchanting: return "Enchanting";
            default: return "Unknown";
            }
        }

        enum class SpellGroup : int
        {
            kAll = 0,
            kAlteration,
            kConjuration,
            kDestruction,
            kIllusion,
            kRestoration,
            kPowers,
            kCount
        };

        const char* SpellGroupName(SpellGroup g)
        {
            switch (g) {
            case SpellGroup::kAll: return "ALL";
            case SpellGroup::kAlteration: return "ALTERATION";
            case SpellGroup::kConjuration: return "CONJURATION";
            case SpellGroup::kDestruction: return "DESTRUCTION";
            case SpellGroup::kIllusion: return "ILLUSION";
            case SpellGroup::kRestoration: return "RESTORATION";
            case SpellGroup::kPowers: return "POWERS";
            default: return "ALL";
            }
        }

        SpellGroup SpellGroupOf(RE::SpellItem* spell)
        {
            if (!spell) return SpellGroup::kAll;
            using ST = RE::MagicSystem::SpellType;
            const auto type = spell->GetSpellType();
            if (type == ST::kPower || type == ST::kLesserPower || type == ST::kVoicePower)
                return SpellGroup::kPowers;
            switch (spell->GetAssociatedSkill()) {
            case RE::ActorValue::kAlteration: return SpellGroup::kAlteration;
            case RE::ActorValue::kConjuration: return SpellGroup::kConjuration;
            case RE::ActorValue::kDestruction: return SpellGroup::kDestruction;
            case RE::ActorValue::kIllusion: return SpellGroup::kIllusion;
            case RE::ActorValue::kRestoration: return SpellGroup::kRestoration;
            default: return SpellGroup::kAll;
            }
        }

        int SpellGlyphIndex(SpellGroup group)
        {
            switch (group) {
            case SpellGroup::kAlteration: return 18;
            case SpellGroup::kConjuration: return 19;
            case SpellGroup::kDestruction: return 20;
            case SpellGroup::kIllusion: return 21;
            case SpellGroup::kRestoration: return 22;
            case SpellGroup::kPowers: return 23;
            default: return 20;
            }
        }

        ImU32 SpellColour(SpellGroup group, int alpha = 255)
        {
            switch (group) {
            case SpellGroup::kAlteration: return IM_COL32(112, 194, 151, alpha);
            case SpellGroup::kConjuration: return IM_COL32(164, 111, 221, alpha);
            case SpellGroup::kDestruction: return IM_COL32(232, 111, 58, alpha);
            case SpellGroup::kIllusion: return IM_COL32(122, 164, 231, alpha);
            case SpellGroup::kRestoration: return IM_COL32(205,205,205, alpha);
            case SpellGroup::kPowers: return IM_COL32(198, 211, 220, alpha);
            default: return IM_COL32(202,202,202, alpha);
            }
        }

        bool UsesVoiceSlot(RE::SpellItem* spell)
        {
            if (!spell) return false;
            using ST = RE::MagicSystem::SpellType;
            const auto type = spell->GetSpellType();
            return type == ST::kPower || type == ST::kLesserPower || type == ST::kVoicePower;
        }

        struct MagicEntry
        {
            RE::TESForm* form{};
            RE::SpellItem* spell{};
            RE::TESShout* shout{};
            SpellGroup group{SpellGroup::kAll};
            std::string name;
        };

        struct SpellStudy {const char* file;const char* title;};
        SpellStudy StudyFor(const MagicEntry& entry) {
            if(entry.shout)return {"r59/voice.png","The Voice"};
            switch(entry.group){
            case SpellGroup::kAlteration:return {"r59/alteration.png","Alteration"};
            case SpellGroup::kConjuration:return {"r59/conjuration.png","Conjuration"};
            case SpellGroup::kIllusion:return {"r59/illusion.png","Illusion"};
            case SpellGroup::kRestoration:return {"r59/restoration.png","Restoration"};
            case SpellGroup::kDestruction:
                if(entry.spell)for(const auto* effect:entry.spell->effects){
                    if(!effect||!effect->baseEffect)continue;
                    const auto resist=effect->baseEffect->data.resistVariable;
                    if(resist==RE::ActorValue::kResistFrost)return {"r59/frost.png","Frost"};
                    if(resist==RE::ActorValue::kResistShock)return {"r59/shock.png","Lightning"};
                    if(resist==RE::ActorValue::kResistFire)return {"r59/fire.png","Flame"};
                }
                return {"r59/fire.png","Destruction"};
            default:return {"r59/power.png","Powers"};
            }
        }

        class SpellVisitor final : public RE::Actor::ForEachSpellVisitor
        {
        public:
            explicit SpellVisitor(std::vector<MagicEntry>& out) : _out(out) {}

            RE::BSContainer::ForEachResult Visit(RE::SpellItem* spell) override
            {
                if (!spell) return RE::BSContainer::ForEachResult::kContinue;
                using ST = RE::MagicSystem::SpellType;
                const auto type = spell->GetSpellType();
                if (type != ST::kSpell && type != ST::kPower &&
                    type != ST::kLesserPower && type != ST::kVoicePower) {
                    return RE::BSContainer::ForEachResult::kContinue;
                }
                const char* name = spell->GetName();
                if (!name || !*name) return RE::BSContainer::ForEachResult::kContinue;
                _out.push_back({spell, spell, nullptr, SpellGroupOf(spell), name});
                return RE::BSContainer::ForEachResult::kContinue;
            }
        private:
            std::vector<MagicEntry>& _out;
        };

        std::vector<MagicEntry> CollectMagic()
        {
            std::vector<MagicEntry> out;
            auto* player = RE::PlayerCharacter::GetSingleton();
            if (!player) return out;
            SpellVisitor visitor(out);
            player->VisitSpells(visitor);

            if (auto* dh = RE::TESDataHandler::GetSingleton()) {
                for (auto* shout : dh->GetFormArray<RE::TESShout>()) {
                    if (!shout || !player->HasShout(shout)) continue;
                    const char* name = shout->GetName();
                    if (!name || !*name) continue;
                    out.push_back({shout, nullptr, shout, SpellGroup::kPowers, name});
                }
            }
            std::ranges::sort(out, [](const MagicEntry& a, const MagicEntry& b) {
                return _stricmp(a.name.c_str(), b.name.c_str()) < 0;
            });
            return out;
        }

        const char* RankName(RE::SpellItem* spell)
        {
            if (!spell) return "Power";
            int required = 0;
            if (auto* effect = spell->GetCostliestEffectItem(); effect && effect->baseEffect)
                required = effect->baseEffect->GetMinimumSkillLevel();
            if (required >= 100) return "Master";
            if (required >= 75) return "Expert";
            if (required >= 50) return "Adept";
            if (required >= 25) return "Apprentice";
            return "Novice";
        }

        std::string MagicDescription(const MagicEntry& entry)
        {
            if (entry.spell)
                return Description(entry.spell, entry.spell);
            if (entry.shout)
                return Description(entry.shout, entry.shout);
            return {};
        }

        void QueueEquipMagic(RE::FormID formID, bool left)
        {
            auto* tasks = SKSE::GetTaskInterface();
            if (!tasks || !formID) return;
            tasks->AddTask([formID, left] {
                auto* player = RE::PlayerCharacter::GetSingleton();
                auto* em = RE::ActorEquipManager::GetSingleton();
                auto* form = RE::TESForm::LookupByID(formID);
                if (!player || !em || !form || !player->Is3DLoaded()) return;
                if (auto* shout = form->As<RE::TESShout>()) {
                    em->EquipShout(player, shout);
                    if(!OuroborosButtonAudio::Play("inventory/equip_shout"))Sfx::PageClick();
                    return;
                }
                auto* spell = form->As<RE::SpellItem>();
                if (!spell || !player->HasSpell(spell)) return;
                const RE::FormID slotID = left ? 0x13F43 : 0x13F42;
                auto* authored = spell->GetEquipSlot();
                // Respect records with an explicit two-handed or voice slot.
                auto* slot = UsesVoiceSlot(spell) || (authored && spell->IsTwoHanded())
                    ? authored : RE::TESForm::LookupByID<RE::BGSEquipSlot>(slotID);
                if(slot) em->EquipSpell(player, spell, slot);
                if(!OuroborosButtonAudio::Play(left?"inventory/equip_left":"inventory/equip_right"))Sfx::PageClick();
            });
        }

        void QueueEquipMagicBoth(RE::FormID formID)
        {
            auto* tasks = SKSE::GetTaskInterface();
            if (!tasks || !formID) return;
            tasks->AddTask([formID] {
                auto* player = RE::PlayerCharacter::GetSingleton();
                auto* em = RE::ActorEquipManager::GetSingleton();
                auto* form = RE::TESForm::LookupByID(formID);
                auto* spell = form ? form->As<RE::SpellItem>() : nullptr;
                if (!player || !em || !spell || !player->Is3DLoaded() || !player->HasSpell(spell)) return;
                auto* authored = spell->GetEquipSlot();
                if(authored && (UsesVoiceSlot(spell) || spell->IsTwoHanded())) {
                    em->EquipSpell(player,spell,authored);
                    if(!OuroborosButtonAudio::Play("inventory/equip_both"))Sfx::PageClick();
                    return;
                }
                auto* left = RE::TESForm::LookupByID<RE::BGSEquipSlot>(0x13F43);
                auto* right = RE::TESForm::LookupByID<RE::BGSEquipSlot>(0x13F42);
                if (!left || !right) return;
                // Skyrim's dual-cast state is two hand equips of the same spell,
                // not the two-handed equip slot. Keep this on the game task queue.
                em->EquipSpell(player, spell, left);
                em->EquipSpell(player, spell, right);
                if(!OuroborosButtonAudio::Play("inventory/equip_both"))Sfx::PageClick();
                SKSE::log::info("[OUROBOROS v0.20] equipped spell {:08X} in both hands", formID);
            });
        }

        constexpr std::array<RE::ActorValue, 18> kSkills = {
            RE::ActorValue::kOneHanded, RE::ActorValue::kTwoHanded,
            RE::ActorValue::kArchery, RE::ActorValue::kBlock,
            RE::ActorValue::kSmithing, RE::ActorValue::kHeavyArmor,
            RE::ActorValue::kLightArmor, RE::ActorValue::kPickpocket,
            RE::ActorValue::kLockpicking, RE::ActorValue::kSneak,
            RE::ActorValue::kAlchemy, RE::ActorValue::kSpeech,
            RE::ActorValue::kAlteration, RE::ActorValue::kConjuration,
            RE::ActorValue::kDestruction, RE::ActorValue::kIllusion,
            RE::ActorValue::kRestoration, RE::ActorValue::kEnchanting
        };

        int SkillGlyphIndex(RE::ActorValue av)
        {
            for (int i = 0; i < static_cast<int>(kSkills.size()); ++i)
                if (kSkills[i] == av) return i;
            return 0;
        }

        bool IsMagicSkill(RE::ActorValue skill)
        {
            using AV = RE::ActorValue;
            return skill == AV::kAlteration || skill == AV::kConjuration ||
                   skill == AV::kDestruction || skill == AV::kIllusion ||
                   skill == AV::kRestoration || skill == AV::kEnchanting;
        }

        int ComputePerkGlyphIndex(RE::BGSPerk* perk, RE::ActorValue skill)
        {
            const std::string name = perk && perk->GetName() ? perk->GetName() : "";
            std::string meaning = name;
            if (perk) {
                meaning.push_back(' ');
                meaning += Description(perk, perk);
            }
            auto has = [&](std::string_view token) { return ContainsI(meaning, token); };
            auto castingTier = [&]() {
                if (ContainsI(name, "novice")) return 0;
                if (ContainsI(name, "apprentice")) return 1;
                if (ContainsI(name, "adept")) return 2;
                if (ContainsI(name, "expert")) return 3;
                if (ContainsI(name, "master")) return 4;
                return -1;
            };

            // These assignments follow the actual vanilla perk descriptions,
            // not a FormID hash.  The fallback in each tree also stays inside
            // that tree's visual vocabulary, so mod-added perks remain legible.
            using AV = RE::ActorValue;
            switch (skill) {
            case AV::kOneHanded:
                if (has("dual")) return 1;
                if (has("hack and slash") || has("bleeding")) return 2;
                if (has("bone breaker") || has("ignore") && has("armor")) return 3;
                if (has("critical charge") || has("sprinting")) return 7;
                if (has("paralyzing")) return 10;
                if (has("fighting stance") || has("savage strike") || has("power attack")) return 6;
                return 0; // Armsman / Bladesman / sword damage
            case AV::kTwoHanded:
                if (has("limbsplitter") || has("bleeding")) return 2;
                if (has("skullcrusher") || has("warhammer")) return 5;
                if (has("great critical charge") || has("sprinting")) return 7;
                if (has("deep wounds") || has("greatsword")) return 4;
                if (has("champion's stance") || has("devastating blow") ||
                    has("sweep") || has("warmaster") || has("power attack")) return 6;
                return 4; // Barbarian
            case AV::kArchery:
                if (has("eagle eye") || has("zoom")) return 9;
                if (has("critical shot") || has("bullseye") || has("paraly")) return 10;
                if (has("steady hand") || has("slows time")) return 17;
                if (has("power shot") || has("stagger")) return 12;
                if (has("hunter's discipline") || has("recover")) return 13;
                if (has("ranger") || has("quick shot") || has("faster")) return 11;
                return 8; // Overdraw
            case AV::kBlock:
                if (has("deflect arrows") || has("arrow")) return 15;
                if (has("quick reflexes") || has("slows")) return 17;
                if (has("elemental protection") || has("fire, frost")) return 18;
                if (has("block runner") || has("shield charge") || has("move faster")) return 19;
                if (has("disarming") || has("disarm")) return 20;
                if (has("bash")) return 16;
                return 14; // Shield Wall
            case AV::kSmithing:
                if (has("dwarven")) return 31;
                if (has("elven")) return 32;
                if (has("orcish")) return 33;
                if (has("advanced")) return 34;
                if (has("arcane")) return 35;
                if (has("glass")) return 36;
                if (has("ebony")) return 37;
                if (has("daedric")) return 38;
                if (has("dragon")) return 39;
                return 30; // Steel Smithing
            case AV::kHeavyArmor:
                if (has("fists of steel") || has("unarmed")) return 22;
                if (has("cushioned") || has("falling")) return 23;
                if (has("tower of strength") || has("stagger")) return 24;
                if (has("matching set")) return 25;
                if (has("conditioning") || has("weighs nothing")) return 26;
                if (has("reflect blows") || has("reflect")) return 27;
                return 21; // Juggernaut / Well Fitted
            case AV::kLightArmor:
                if (has("custom fit") || has("matching set")) return 25;
                if (has("unhindered") || has("weighs nothing")) return 26;
                if (has("wind walker") || has("stamina")) return 29;
                return 28; // Agile Defender / Deft Movement
            case AV::kSneak:
                if (has("muffled" ) || ContainsI(name, "silence")) return 41;
                if (has("backstab")) return 42;
                if (has("light foot") || has("pressure plate")) return 43;
                if (has("deadly aim") || has("bows")) return 44;
                if (has("assassin's blade") || has("dagger")) return 45;
                if (has("silent roll") || has("roll")) return 46;
                if (has("shadow warrior")) return 47;
                return 40; // Stealth
            case AV::kLockpicking:
                if (has("quick hands") || has("noticed")) return 49;
                if (has("wax key") || has("copy") && has("key")) return 50;
                if (has("golden touch") || has("treasure hunter") || has("gold")) return 51;
                if (has("unbreakable") || has("never break")) return 52;
                return 48; // lock tiers / Locksmith
            case AV::kPickpocket:
                if (has("poisoned") || has("poison")) return 54;
                if (has("extra pockets") || has("carrying capacity")) return 55;
                if (has("night thief") || has("asleep")) return 40;
                if (has("keymaster") || has("keys")) return 50;
                if (has("misdirection") || has("weapon")) return 20;
                return 53; // Light Fingers / Cutpurse / Perfect Touch
            case AV::kSpeech:
                if (has("bribery") || has("bribe")) return 57;
                if (has("intimidation")) return 58;
                if (has("investor") || has("gold")) return 51;
                return 56; // Haggling / Allure / Merchant / Fence / Trader
            case AV::kAlchemy:
                if (has("poisoner") || has("concentrated poison") || has("snakeblood")) return 61;
                if (has("physician") || has("benefactor") || has("restore")) return 60;
                if (has("experimenter") || has("green thumb") || has("ingredient")) return 62;
                if (has("purity")) return 63;
                return 59; // Alchemist
            case AV::kAlteration:
                if (has("dual casting")) return 5;
                if (has("mage armor") || has("not wearing armor")) return 14;
                if (has("magic resistance") || has("blocks") && has("spell")) return 9;
                if (has("stability") || has("duration")) return 13;
                if (ContainsI(name, "atronach") || has("absorb")) return 11;
                if (const int tier = castingTier(); tier >= 0) return tier;
                return 8;
            case AV::kConjuration:
                if (has("dual casting")) return 5;
                if (has("mystic binding") || has("bound weapons do more")) return 16;
                if (has("soul stealer") || has("soul trap")) return 17;
                if (has("necromancy") || has("undead")) return 18;
                if (has("atromancy") || has("elemental potency") || has("atronach")) return 19;
                if (has("summoner") || has("far away")) return 20;
                if (has("oblivion binding") || has("banish")) return 21;
                if (has("dark souls")) return 22;
                if (has("twin souls") || has("have two")) return 23;
                if (const int tier = castingTier(); tier >= 0) return tier;
                return 20;
            case AV::kDestruction:
                if (has("dual casting")) return 5;
                if (ContainsI(name, "impact") || has("stagger")) return 27;
                if (has("augmented flames") || has("fire spells")) return 24;
                if (has("augmented frost") || has("frost spells")) return 25;
                if (has("augmented shock") || has("shock spells")) return 26;
                if (has("rune master") || has("place runes")) return 31;
                if (has("intense flames") || has("flee")) return 28;
                if (has("deep freeze") || has("frost damage paralyzes")) return 29;
                if (has("disintegrate")) return 30;
                if (const int tier = castingTier(); tier >= 0) return tier;
                return 24;
            case AV::kIllusion:
                if (has("dual casting")) return 5;
                if (has("animage") || has("animals")) return 33;
                if (has("hypnotic gaze") || has("calm")) return 34;
                if (has("kindred mage") || has("people")) return 35;
                if (has("aspect of terror") || has("fear")) return 36;
                if (ContainsI(name, "rage") || has("frenzy")) return 37;
                if (has("quiet casting") || has("silent")) return 38;
                if (has("master of the mind") || has("automatons")) return 39;
                if (const int tier = castingTier(); tier >= 0) return tier;
                return 32;
            case AV::kRestoration:
                if (has("dual casting")) return 5;
                if (has("regeneration") || has("healing spells cure")) return 40;
                if (has("recovery") || has("magicka regenerates")) return 41;
                if (has("respite") || has("restore stamina")) return 42;
                if (has("avoid death") || has("below 10%")) return 43;
                if (has("ward absorb") || has("wards recharge")) return 45;
                if (has("necromage") || has("against undead")) return 46;
                if (const int tier = castingTier(); tier >= 0) return tier;
                return 40;
            case AV::kEnchanting:
                if (has("soul squeezer") || has("extra magicka")) return 49;
                if (has("fire enchanter")) return 50;
                if (has("frost enchanter")) return 51;
                if (has("storm enchanter") || has("shock enchant")) return 52;
                if (has("insightful enchanter") || has("skill enchant")) return 53;
                if (has("corpus enchanter") || has("health, magicka")) return 54;
                if (has("soul siphon") || has("death blows")) return 55;
                if (has("extra effect") || has("two enchantments")) return 56;
                return 48; // Enchanter
            default:
                return 0;
            }
        }

        int PerkGlyphIndex(RE::BGSPerk* perk, RE::ActorValue av)
        {
            if(!perk) return 0;
            static std::unordered_map<std::uint64_t,int> cache;
            const auto key=(static_cast<std::uint64_t>(perk->GetFormID())<<16)|static_cast<unsigned>(av);
            if(const auto it=cache.find(key);it!=cache.end())return it->second;
            const int glyph=ComputePerkGlyphIndex(perk,av);
            if(cache.size()<8192)cache.emplace(key,glyph);
            return glyph;
        }

        std::vector<RE::BGSSkillPerkTreeNode*> CollectPerkNodes(RE::ActorValue av)
        {
            std::vector<RE::BGSSkillPerkTreeNode*> result;
            auto* info = RE::ActorValueList::GetActorValueInfo(av);
            if (!info || !info->perkTree) return result;
            std::unordered_set<RE::BGSSkillPerkTreeNode*> seen;
            std::vector<RE::BGSSkillPerkTreeNode*> stack{info->perkTree};
            while (!stack.empty()) {
                auto* node = stack.back();
                stack.pop_back();
                if (!node || seen.size() >= 4096 || !seen.insert(node).second) continue;
                if (node->perk) result.push_back(node);
                for (auto* child : node->children) if (child) stack.push_back(child);
            }
            return result;
        }

        int RankCount(RE::BGSPerk* perk)
        {
            int total = 0;
            for (auto* p = perk; p && total < 128; p = p->nextPerk) ++total;
            return (std::max)(1, total);
        }

        int OwnedRanks(RE::PlayerCharacter* player, RE::BGSPerk* perk)
        {
            int owned = 0;
            for (auto* p = perk; p && owned < 128; p = p->nextPerk) {
                if (!player || !player->HasPerk(p)) break;
                ++owned;
            }
            return owned;
        }

        RE::BGSPerk* NextRank(RE::PlayerCharacter* player, RE::BGSPerk* perk)
        {
            std::unordered_set<RE::BGSPerk*> seen;
            for (auto* p = perk; p && seen.size() < 128 && seen.insert(p).second; p = p->nextPerk)
                if (!player || !player->HasPerk(p)) return p;
            return nullptr;
        }

        void QueueBuyPerk(RE::FormID perkID, RE::FormID baseID)
        {
            Progression::QueuePerk(perkID, baseID);
        }

        struct ActiveEffectEntry
        {
            std::uintptr_t key{};
            SpellGroup group{SpellGroup::kAll};
            std::string name;
            std::string source;
            std::string description;
            std::string strength;
            float magnitude{};
            float duration{};
            float remaining{};
            bool permanent{};
            ImU32 accent{kGold};
        };

        ImU32 EffectAccent(std::string_view name, SpellGroup group, int alpha = 255)
        {
            if (ContainsI(name, "poison")) return IM_COL32(99, 194, 105, alpha);
            if (ContainsI(name, "frost") || ContainsI(name, "ice"))
                return IM_COL32(116, 190, 232, alpha);
            if (ContainsI(name, "shock") || ContainsI(name, "lightning"))
                return IM_COL32(112, 154, 242, alpha);
            if (ContainsI(name, "fire") || ContainsI(name, "flame") ||
                ContainsI(name, "burn"))
                return IM_COL32(232, 96, 58, alpha);
            if (ContainsI(name, "disease")) return IM_COL32(176,176,176, alpha);
            if (ContainsI(name, "heal") || ContainsI(name, "restore"))
                return IM_COL32(205,205,205, alpha);
            return SpellColour(group, alpha);
        }

        std::string EffectTime(float remaining, bool permanent)
        {
            if (permanent) return "PASSIVE";
            const int total = (std::max)(0, static_cast<int>(std::ceil(remaining)));
            char out[32];
            if (total >= 3600) {
                std::snprintf(out, sizeof(out), "%d:%02d:%02d",
                              total / 3600, (total / 60) % 60, total % 60);
            } else {
                std::snprintf(out, sizeof(out), "%d:%02d", total / 60, total % 60);
            }
            return out;
        }

        void ReplaceEffectTag(std::string& text, std::string_view tag,
                              std::string_view value)
        {
            if (tag.empty()) return;
            for (std::size_t p = 0; p + tag.size() <= text.size();) {
                bool match = true;
                for (std::size_t i = 0; i < tag.size(); ++i) {
                    if (std::tolower(static_cast<unsigned char>(text[p+i])) !=
                        std::tolower(static_cast<unsigned char>(tag[i]))) {
                        match = false;
                        break;
                    }
                }
                if (!match) { ++p; continue; }
                text.replace(p, tag.size(), value);
                p += value.size();
            }
        }

        void TrimEffectText(std::string& text)
        {
            const auto first = text.find_first_not_of(" \t\r\n");
            if (first == std::string::npos) { text.clear(); return; }
            const auto last = text.find_last_not_of(" \t\r\n");
            text = text.substr(first, last-first+1);
        }

        void UnwrapEffectNumbers(std::string& text)
        {
            for (std::size_t i = 0; i < text.size();) {
                if (text[i] != '<') { ++i; continue; }
                std::size_t j = i + 1;
                if (j < text.size() && (text[j] == '+' || text[j] == '-')) ++j;
                bool digit = false;
                while (j < text.size() &&
                       (std::isdigit(static_cast<unsigned char>(text[j])) ||
                        text[j] == '.')) {
                    digit = digit || std::isdigit(static_cast<unsigned char>(text[j]));
                    ++j;
                }
                if (digit && j < text.size() && text[j] == '>') {
                    text.erase(j, 1);
                    text.erase(i, 1);
                    i = j - 1;
                } else {
                    ++i;
                }
            }
        }

        bool LooksLikeHelperEffect(std::string_view name, std::string_view source,
                                   std::string_view description, float magnitude,
                                   bool permanent)
        {
            std::string words(name);
            words.push_back(' ');
            words.append(source);
            static constexpr std::string_view kInternal[] = {
                "invisible manager", "weapon cloak", "style scale", "backwardmgef",
                "xpmse", "xpmsse", "carryboost", "dummy", "controller", "monitor",
                "script helper", "auxiliary", "proxy effect", "anchor effect"
            };
            for (const auto token : kInternal)
                if (ContainsI(words, token)) return true;

            // A zero-strength, permanent record literally named "... Effect"
            // and carrying no player-facing sentence is almost always a mod's
            // plumbing spell. Legitimate passive abilities generally provide a
            // description or a useful name without that editor-style suffix.
            if (description.empty() && permanent && std::fabs(magnitude) < .001f) {
                const auto end = name.find_last_not_of(" \t");
                if (end != std::string_view::npos && end + 1 >= 6) {
                    const auto tail = name.substr(end + 1 - 6, 6);
                    if (ContainsI(tail, "effect")) return true;
                }
            }
            return false;
        }

        std::vector<ActiveEffectEntry> CollectActiveEffects()
        {
            std::vector<ActiveEffectEntry> out;
            auto* player = RE::PlayerCharacter::GetSingleton();
            auto* target = player ? player->AsMagicTarget() : nullptr;
            auto* list = target ? target->GetActiveEffectList() : nullptr;
            if (!list) return out;

            for (auto* active : *list) {
                if (!active || active->flags.any(RE::ActiveEffect::Flag::kInactive,
                                                  RE::ActiveEffect::Flag::kDispelled)) {
                    continue;
                }
                auto* setting = active->effect ? active->effect->baseEffect : nullptr;
                if (!setting) continue;
                using EFlag = RE::EffectSetting::EffectSettingData::Flag;
                if (setting->data.flags.all(EFlag::kHideInUI)) continue;
                const char* effectName = setting->GetName();
                const char* spellName = active->spell ? active->spell->GetName() : nullptr;
                const char* chosenName = effectName && *effectName ? effectName : spellName;
                if (!chosenName || !*chosenName) continue;

                SpellGroup group = SpellGroup::kAll;
                if (auto* spell = active->spell
                        ? active->spell->As<RE::SpellItem>() : nullptr) {
                    group = SpellGroupOf(spell);
                }
                std::string source = "Intrinsic";
                if (active->source) {
                    const char* n = active->source->GetName();
                    if (n && *n) source = n;
                } else if (spellName && *spellName) {
                    source = spellName;
                }

                const float duration = (std::max)(0.0f, active->duration);
                const bool permanent = duration <= 0.001f;
                const float remaining = permanent
                    ? 0.0f : (std::max)(0.0f, duration - active->elapsedSeconds);
                // MGEF records store a template here. Resolve its live tags
                // before it reaches ImGui; printing raw <mag> was exposing the
                // record rather than telling the player what the effect does.
                std::string desc;
                if (const char* text = setting->magicItemDescription.c_str();
                    text && *text) {
                    desc = text;
                    char value[32];
                    const float rounded = std::round(active->magnitude);
                    if (std::fabs(active->magnitude - rounded) < .05f)
                        std::snprintf(value, sizeof(value), "%.0f", rounded);
                    else
                        std::snprintf(value, sizeof(value), "%.1f", active->magnitude);
                    ReplaceEffectTag(desc, "<mag>", value);
                    const unsigned int liveDuration = static_cast<unsigned int>(
                        (std::max)(0.0f, active->duration));
                    std::snprintf(value, sizeof(value), "%u", liveDuration);
                    ReplaceEffectTag(desc, "<dur>", value);
                    const unsigned int area = active->effect
                        ? active->effect->GetArea() : 0u;
                    std::snprintf(value, sizeof(value), "%u", area);
                    ReplaceEffectTag(desc, "<area>", value);
                    UnwrapEffectNumbers(desc);
                    TrimEffectText(desc);
                }
                const bool carrySlots=setting->data.primaryAV==RE::ActorValue::kCarryWeight;
                if(carrySlots)desc=OuroborosCarrySlots::Describe(active->magnitude,remaining,
                    Grid::CwRows()?Grid::CwPerCell():0,setting->data.flags.all(EFlag::kDetrimental),false,Grid::CwMaxCells());
                if (desc.empty() && spellName && *spellName &&
                    _stricmp(spellName, chosenName) != 0) {
                    desc = spellName;
                }
                if (LooksLikeHelperEffect(chosenName, source, desc,
                                          active->magnitude, permanent)) {
                    continue;
                }
                ActiveEffectEntry entry;
                entry.key = reinterpret_cast<std::uintptr_t>(active);
                entry.group = group;
                entry.name = carrySlots?"Carry Slots":chosenName;
                entry.source = std::move(source);
                entry.description = std::move(desc);
                const char* raw = setting->magicItemDescription.c_str();
                if (raw && *raw && ContainsI(raw, "<mag>") && ContainsI(raw, "%")) {
                    char strength[32];
                    const float rounded = std::round(active->magnitude);
                    if (std::fabs(active->magnitude - rounded) < .05f)
                        std::snprintf(strength, sizeof(strength), "%.0f%%", rounded);
                    else
                        std::snprintf(strength, sizeof(strength), "%.1f%%", active->magnitude);
                    entry.strength = strength;
                }
                entry.magnitude = active->magnitude;
                entry.duration = duration;
                entry.remaining = remaining;
                entry.permanent = permanent;
                entry.accent = EffectAccent(entry.name, group);
                out.push_back(std::move(entry));
            }
            std::ranges::sort(out, [](const ActiveEffectEntry& a,
                                      const ActiveEffectEntry& b) {
                if (a.permanent != b.permanent) return !a.permanent;
                if (!a.permanent && std::fabs(a.remaining-b.remaining) > .01f)
                    return a.remaining < b.remaining;
                return _stricmp(a.name.c_str(), b.name.c_str()) < 0;
            });
            return out;
        }
    }

    namespace
    {
        using Rect = OuroborosLayout::Rect;
        namespace Model = OuroborosPageModel;
        constexpr ImU32 kIce = IM_COL32(244, 244, 244, 255);
        constexpr ImU32 kSilver = IM_COL32(255, 255, 255, 255);
        constexpr ImU32 kMuted = IM_COL32(224, 224, 224, 255);
        constexpr ImU32 kFaint = IM_COL32(55, 67, 74, 255);
        constexpr ImU32 kAmber = IM_COL32(189,189,189, 255);
        constexpr float kPi = 3.14159265359f;
        OuroborosPerkRules::Confirmation g_perkConfirm;
        std::atomic<bool> g_perkConfirmOpen{false}, g_closePerkConfirm{false}, g_resetSkills{false};
        std::atomic<int> g_skillStep{0};

        void ConfirmPerk(RE::BGSPerk* next, RE::BGSPerk* base)
        {
            if(!next||!base||g_perkConfirmOpen.load())return;
            g_perkConfirm.Open(next->GetFormID(),base->GetFormID(),ImGui::GetFrameCount());
            g_closePerkConfirm.store(false);g_perkConfirmOpen.store(true);
            ImGui::OpenPopup("Learn perk##ouroboros");
        }

        ImU32 Alpha(ImU32 colour, int alpha)
        { return (colour & ~IM_COL32_A_MASK) | (static_cast<ImU32>((std::clamp)(alpha,0,255)) << IM_COL32_A_SHIFT); }

        ImFont* PageReferenceFont() {
            const auto page=OuroborosMenuTabs::CurrentPage();
            return page==OuroborosMenuTabs::Page::kSpells||page==OuroborosMenuTabs::Page::kEffects
                ?UIRoot::SystemReferenceFont():UIRoot::ReferenceFont();
        }

        void Label(ImDrawList* dl, ImVec2 p, const char* text, float px, ImU32 colour=kSilver)
        { dl->AddText(PageReferenceFont(),Theme::SnapAbs(px),p,colour,text); }

        void FitLabel(ImDrawList* dl, Rect r, const char* text, float px, ImU32 colour=kSilver)
        {
            if(!text || !*text) text="Unnamed";
            auto* font=PageReferenceFont();
            const auto sz=font->CalcTextSizeA(px,FLT_MAX,0,text);
            // Reference menus need the *same* overflow protection as every
            // other page. Exact source captions are never a licence to clip
            // real modded item/spell names on the right edge.
            const float actual=sz.x>r.w ? (std::max)(px*.45f,px*r.w/(std::max)(1.f,sz.x)) : px;
            dl->PushClipRect({r.x,r.y},{r.Right(),r.Bottom()},true);
            Label(dl,{r.x,r.y},text,actual,colour);
            dl->PopClipRect();
        }

        void Heading(ImDrawList* dl, ImVec2 p, const char* text, float px, ImU32 colour=kSilver)
        {
            auto* font=PageReferenceFont();
            dl->AddText(font,Theme::SnapAbs(px),p,colour,text);
        }

        void Line(ImDrawList* dl, float x, float y, float width, float s)
        {
            Theme::RasterRail(dl,{x,y},{x+width,y},2.8f*s);
        }

        void AttachedLine(ImDrawList* dl, Rect frame, float y, float s)
        {
            if(!dl || frame.w<=0 || s<=0) return;
            if(OuroborosMenuTabs::CurrentPage()==OuroborosMenuTabs::Page::kSpells){dl->AddLine({frame.x+18*s,y},{frame.Right()-18*s,y},IM_COL32(146,159,162,145),.8f*s);return;}
            ImTextureID texture{};int width=0,height=0;
            if(!Theme::RasterAssetInfo("ouroboros_vine_rail.png",texture,width,height) ||
               width<=0 || height<=0) {
                Line(dl,frame.x-5*s,y,frame.w+10*s,s);
                return;
            }
            // The same dense carving as the dialogue's connected top edge.
            // Repeat at a fixed aspect ratio; crop the final piece instead of
            // stretching its curls. Keep the original divider's centre Y.
            const float left=frame.x-5*s,right=frame.Right()+5*s;
            const float step=96*s,top=y-9*s,bottom=y+9*s;
            for(float x=left;x<right;){
                const float end=(std::min)(right,x+step);
                dl->AddImage(texture,{x,top},{end,bottom},{0,0},{(end-x)/step,1},
                             IM_COL32_WHITE);
                x=end;
            }
            if(Theme::RasterAssetInfo("ouroboros_grape_leaf_centre.png",texture,width,height)) {
                const float mid=(left+right)*.5f;
                dl->AddImage(texture,{mid-15*s,y-8*s},{mid+15*s,y+8*s},{0,0},{1,1},
                             IM_COL32_WHITE);
            }
        }

        void Frame(ImDrawList* dl, Rect r, float s, bool sky=false, bool spellList=false)
        {
            const unsigned frameFirst=static_cast<unsigned>(dl->IdxBuffer.Size);
            const ImVec2 a(r.x,r.y),b(r.Right(),r.Bottom());
            // The selected main cover remains visible through these panes.
            // Keep existing list frames and selection controls over that grain.
            (void)spellList;
            OuroborosPageAssets::Background(dl,r,sky);
            if(sky) {
                const double now=OuroborosAnimationTiming::InventoryClock(ImGui::GetTime());
                for(int i=0;i<42;++i) {
                    const ImVec2 p(r.x+r.w*((i*137+43)%997)/997.0f,r.y+r.h*((i*311+79)%991)/991.0f);
                    const int light=20+static_cast<int>(15*(1+std::sin(now*.45+i*1.7)));
                    dl->AddCircleFilled(p,(i%7==0?1.1f:.65f)*s,IM_COL32(165,199,218,light),8);
                }
            }
            if(OuroborosMenuTabs::CurrentPage()==OuroborosMenuTabs::Page::kSpells)
                Theme::RasterWireFrame44(dl,a,b,1.1f*s);
            else Theme::RasterReliefFrame(dl,a,b,9*s);
            OuroborosFogMorph::KeepCategoryArt(dl,frameFirst);
        }

        bool Button(const char* id, const char* label, Rect r, float s, bool active=false, bool sound=true, ImDrawList* artwork=nullptr)
        {
            ImGui::SetCursorScreenPos({r.x,r.y});
            const bool clicked=ImGui::InvisibleButton(id,{r.w,r.h});
            const bool hover=ImGui::IsItemHovered(),held=ImGui::IsItemActive();
            auto* dl=artwork?artwork:ImGui::GetWindowDrawList();
            const float opacity=ImGui::GetStyle().Alpha;
            const bool conceptPage=OuroborosMenuTabs::CurrentPage()==OuroborosMenuTabs::Page::kSpells;
            if(conceptPage){if(active||hover)Theme::RasterConceptSelection43(dl,{r.x,r.y},{r.Right(),r.Bottom()},active);}
            else OuroborosPageAssets::Plaque(dl,r,s,active,hover,held,opacity);
            // Keep the inventory plaque, but use the body face for long action labels.
            auto* font=PageReferenceFont();
            const float px=Theme::SnapAbs((conceptPage?16.f:22.4f)*s);
            const auto size=font->CalcTextSizeA(px,FLT_MAX,0,label);
            const float fit=size.x>r.w-32*s?px*(r.w-32*s)/size.x:px;
            const auto actual=font->CalcTextSizeA(fit,FLT_MAX,0,label);
            dl->AddText(font,fit,{r.x+(r.w-actual.x)*.5f,r.y+(r.h-actual.y)*.5f+(held?2*s:0)},Alpha(kSilver,static_cast<int>(255*opacity)),label);
            if(clicked&&sound&&!OuroborosButtonAudio::Play("inventory/"+OuroborosButtonAudio::Key(label)))Sfx::PageClick();
            return clicked;
        }

        void ProgressBar(ImDrawList* dl, Rect r, float value, ImU32 colour, float s)
        {
            (void)colour;
            OuroborosPageAssets::Progress(dl,r,value,s);
        }

        void Paragraph(const char* id, Rect r, const std::string& text, float s, float gutter=14.f)
        {
            ImGui::SetCursorScreenPos({r.x,r.y});
            if(gutter==0)ImGui::PushStyleVar(ImGuiStyleVar_WindowPadding,{0,0});
            ImGui::BeginChild(id,{r.w,r.h},ImGuiChildFlags_None,ImGuiWindowFlags_None);
            ImGui::PushStyleColor(ImGuiCol_Text,ImGui::ColorConvertU32ToFloat4(kSilver));
            ImGui::PushTextWrapPos(ImGui::GetCursorPosX()+r.w-gutter*s);
            ImGui::TextWrapped("%s",text.c_str());
            ImGui::PopTextWrapPos(); ImGui::PopStyleColor(); ImGui::EndChild();
            if(gutter==0)ImGui::PopStyleVar();
        }

        void Star(ImDrawList* dl, ImVec2 c, float r, ImU32 colour)
        {
            for(int i=0;i<4;++i) {
                const float a=i*kPi*.5f;
                const ImVec2 tip(c.x+std::cos(a)*r,c.y+std::sin(a)*r);
                const ImVec2 l(c.x+std::cos(a-.7f)*r*.25f,c.y+std::sin(a-.7f)*r*.25f);
                const ImVec2 rr(c.x+std::cos(a+.7f)*r*.25f,c.y+std::sin(a+.7f)*r*.25f);
                dl->AddTriangleFilled(tip,l,rr,colour);
            }
        }

        void Seal(ImDrawList* dl, ImVec2 c, float r, SpellGroup group, ImU32 colour, float s, bool animate, int magicIcon=-1)
        {
            const float t=static_cast<float>(OuroborosAnimationTiming::InventoryClock(ImGui::GetTime()));
            OuroborosStars::Halo(dl,c,r*.90f,colour,.8f);
            Theme::RasterSlot(dl,{c.x-r,c.y-r},{c.x+r,c.y+r},true,true);
            if(magicIcon>=0) DrawPerkGlyph(dl,magicIcon,true,0,{c.x-r*.71f,c.y-r*.71f},{c.x+r*.71f,c.y+r*.71f});
            else if(group!=SpellGroup::kAll) DrawGlyph(dl,SpellGlyphIndex(group),{c.x-r*.66f,c.y-r*.66f},{c.x+r*.66f,c.y+r*.66f},IM_COL32(226,233,237,255));
            else Star(dl,c,r*.47f,colour);
            if(animate) for(int i=0;i<8;++i) {
                const float a=t*.12f+i*2.399963f, rr=r*(.7f+.2f*std::sin(i*1.7f+t*.35f));
                const ImVec2 p(c.x+std::cos(a)*rr,c.y+std::sin(a)*rr);
                const int alpha=35+static_cast<int>(60*(1+std::sin(i+t*.8f)));
                dl->AddCircleFilled(p,(i%3==0?1.5f:1.0f)*s,Alpha(colour,alpha),10);
            }
        }

        int MagicVisual(std::string_view name, SpellGroup group)
        {
            if(ContainsI(name,"resist fire"))return 60;
            if(ContainsI(name,"resist frost"))return 61;
            if(ContainsI(name,"resist shock"))return 62;
            if(ContainsI(name,"disease"))return 58;
            if(ContainsI(name,"poison"))return 59;
            if(ContainsI(name,"blessing"))return 57;
            if(ContainsI(name,"frost")||ContainsI(name,"ice"))return 25;
            if(ContainsI(name,"shock")||ContainsI(name,"spark")||ContainsI(name,"lightning"))return 26;
            if(ContainsI(name,"fire")||ContainsI(name,"flame"))return 24;
            if(ContainsI(name,"ward"))return 45;
            if(ContainsI(name,"bound"))return 16;
            if(ContainsI(name,"soul trap"))return 17;
            if(ContainsI(name,"reanimate")||ContainsI(name,"raise"))return 18;
            if(ContainsI(name,"frenzy"))return 37;
            if(ContainsI(name,"fear"))return 36;
            if(ContainsI(name,"calm"))return 34;
            switch(group) {
                case SpellGroup::kAlteration:return 8;
                case SpellGroup::kConjuration:return 20;
                case SpellGroup::kDestruction:return 24;
                case SpellGroup::kIllusion:return 32;
                case SpellGroup::kRestoration:return 40;
                default:return 57;
            }
        }

        bool Favourite(RE::TESForm* form)
        {
            auto* fav=RE::MagicFavorites::GetSingleton();
            if(!fav || !form) return false;
            return std::find(fav->spells.begin(),fav->spells.end(),form)!=fav->spells.end();
        }
        std::atomic<bool> g_favouritePending{false};
        void QueueFavourite(RE::FormID id)
        {
            auto* tasks=SKSE::GetTaskInterface();
            if(!tasks || !id || g_favouritePending.exchange(true)) return;
            // The UI queue runs while Ouroboros pauses Skyrim. Persist through the
            // engine's favourites API, including removal of native hotkey slots.
            tasks->AddUITask([id] {
                auto* player=RE::PlayerCharacter::GetSingleton();
                auto* form=RE::TESForm::LookupByID(id);
                auto* fav=RE::MagicFavorites::GetSingleton();
                if(player && form && fav && UIRoot::IsSessionOpen() &&
                    OuroborosMenuTabs::CurrentPage()==OuroborosMenuTabs::Page::kSpells) {
                    auto* spell=form->As<RE::SpellItem>();
                    auto* shout=form->As<RE::TESShout>();
                    if((spell && player->HasSpell(spell)) || (shout && player->HasShout(shout))) {
                        if(Favourite(form)) fav->RemoveFavorite(form); else fav->SetFavorite(form);
                        Sfx::Favorite();
                    }
                }
                g_favouritePending.store(false);
            });
        }

        std::string FullMagicDescription(const MagicEntry& entry)
        {
            auto text=MagicDescription(entry);
            if(!entry.spell) return text;
            std::string carryText;
            for(auto* effect:entry.spell->effects){
                const auto* setting=effect?effect->baseEffect:nullptr;
                if(!setting || setting->data.primaryAV!=RE::ActorValue::kCarryWeight ||
                   setting->data.flags.all(RE::EffectSetting::EffectSettingData::Flag::kHideInUI))continue;
                if(!carryText.empty())carryText+=' ';
                carryText+=OuroborosCarrySlots::Describe(effect->GetMagnitude(),effect->GetDuration(),
                    Grid::CwRows()?Grid::CwPerCell():0,
                    setting->data.flags.all(RE::EffectSetting::EffectSettingData::Flag::kDetrimental),false,Grid::CwMaxCells());
            }
            if(!text.empty())return carryText.empty()?text:OuroborosCarrySlots::Rewrite(text,carryText);
            for(auto* effect:entry.spell->effects) {
                if(!effect || !effect->baseEffect) continue;
                auto* setting=effect->baseEffect;
                if(setting->data.flags.all(RE::EffectSetting::EffectSettingData::Flag::kHideInUI)) continue;
                const char* raw=setting->magicItemDescription.c_str();
                std::string line=raw?raw:"";
                if(line.empty()) { if(const char* name=setting->GetName()) line=name; }
                char number[48];
                std::snprintf(number,sizeof(number),"%.0f",std::fabs(effect->GetMagnitude()));
                ReplaceEffectTag(line,"<mag>",number);
                std::snprintf(number,sizeof(number),"%u",effect->GetDuration()); ReplaceEffectTag(line,"<dur>",number);
                std::snprintf(number,sizeof(number),"%u",effect->GetArea()); ReplaceEffectTag(line,"<area>",number);
                UnwrapEffectNumbers(line);
                if(setting->data.primaryAV==RE::ActorValue::kCarryWeight)
                    line=OuroborosCarrySlots::Describe(effect->GetMagnitude(),effect->GetDuration(),
                        Grid::CwRows()?Grid::CwPerCell():0,
                        setting->data.flags.all(RE::EffectSetting::EffectSettingData::Flag::kDetrimental),false,Grid::CwMaxCells());
                if(!line.empty() && text.find(line)==std::string::npos) { if(!text.empty()) text+="\n\n"; text+=line; }
            }
            return text;
        }

        struct Requirement { std::string label; bool met=false; float current{}, target{}; bool progress=false; };
        std::vector<std::vector<Requirement>> Requirements(RE::PlayerCharacter* player, RE::BGSPerk* perk)
        {
            std::vector<std::vector<Requirement>> groups;
            if(!player || !perk) return groups;
            RE::ConditionCheckParams params(player,player);
            std::vector<Requirement> group;
            std::unordered_set<RE::TESConditionItem*> seen;
            for(auto* c=perk->perkConditions.head;c && seen.size()<128 && seen.insert(c).second;c=c->next) {
                const auto& d=c->data;
                Requirement req; req.met=c->IsTrue(params);
                const float value=d.flags.global ? (d.comparisonValue.g?d.comparisonValue.g->value:0) : d.comparisonValue.f;
                const auto fn=d.functionData.function.get();
                const auto op=d.flags.opCode;
                using Fn=RE::FUNCTION_DATA::FunctionID;
                using Op=RE::CONDITION_ITEM_DATA::OpCode;
                const bool simple=!d.flags.usesAliases && !d.flags.usePackData && !d.flags.swapTarget &&
                    d.object.get()==RE::CONDITIONITEMOBJECT::kSelf && std::isfinite(value) && (!d.flags.global || d.comparisonValue.g);
                if(simple && (fn==Fn::kGetBaseActorValue || fn==Fn::kGetActorValue) &&
                    (op==Op::kGreaterThanOrEqualTo || op==Op::kGreaterThan || op==Op::kEqualTo)) {
                    const auto av=static_cast<RE::ActorValue>(reinterpret_cast<std::uintptr_t>(d.functionData.params[0]));
                    const bool skill=std::find(kSkills.begin(),kSkills.end(),av)!=kSkills.end();
                    if(skill) {
                        auto* avo=player->AsActorValueOwner();
                        req.current=fn==Fn::kGetBaseActorValue?avo->GetBaseActorValue(av):avo->GetActorValue(av);
                        req.target=op==Op::kGreaterThan ? std::floor(value)+1 : value;
                        req.label=SkillName(av); req.progress=true;
                    }
                } else if(simple && fn==Fn::kHasPerk && d.functionData.params[0]) {
                    auto* required=static_cast<RE::BGSPerk*>(d.functionData.params[0]);
                    const bool needs=(op==Op::kEqualTo && value==1) || (op==Op::kGreaterThanOrEqualTo && value==1) ||
                        (op==Op::kGreaterThan && value==0) || (op==Op::kNotEqualTo && value==0);
                    if(needs) { req.label="Requires "; const char* name=required->GetName(); req.label+=name&&*name?name:"an unnamed prerequisite perk"; }
                } else if(simple && fn==Fn::kGetLevel && (op==Op::kGreaterThanOrEqualTo || op==Op::kGreaterThan)) {
                    req.label="Character level";req.current=static_cast<float>(player->GetLevel());
                    req.target=op==Op::kGreaterThan?std::floor(value)+1:value;req.progress=true;
                }
                if(req.label.empty()) req.label=req.met?"Other condition met":"Additional game condition not met";
                group.push_back(std::move(req));
                if(!d.flags.isOR || !c->next) { groups.push_back(std::move(group));group.clear(); }
            }
            if(!group.empty()) groups.push_back(std::move(group));
            return groups;
        }

        void RequirementList(RE::PlayerCharacter* player, RE::BGSPerk* next, Rect r, float s)
        {
            ImGui::SetCursorScreenPos({r.x,r.y});
            ImGui::PushStyleVar(ImGuiStyleVar_WindowPadding,{0,0});
            ImGui::PushStyleVar(ImGuiStyleVar_ItemSpacing,{0,0});
            ImGui::BeginChild("##perk_requirements",{r.w,r.h},ImGuiChildFlags_None,ImGuiWindowFlags_None);
            const auto groups=Requirements(player,next);
            if(groups.empty()) ImGui::TextUnformatted("No skill prerequisite.");
            for(const auto& group:groups) {
                const bool groupMet=std::any_of(group.begin(),group.end(),[](const auto& q){return q.met;});
                if(group.size()>1) ImGui::TextUnformatted("Any one of:");
                for(const auto& q:group) {
                    const ImVec2 p=ImGui::GetCursorScreenPos();
                    auto* dl=ImGui::GetWindowDrawList();
                    const ImU32 col=q.met?kIce:groupMet?kMuted:kAmber;
                    std::string caption=q.label;
                    if(q.progress) {
                        char text[160];
                        if(q.met)std::snprintf(text,sizeof(text),"%s  %.0f",q.label.c_str(),q.target);
                        else std::snprintf(text,sizeof(text),"%s  %.0f / %.0f",q.label.c_str(),q.current,q.target);
                        caption=text;
                    } else if(caption.rfind("Requires ",0)==0)caption.erase(0,9);
                    const float textWidth=r.w-69*s,fontSize=22*s;
                    const auto measured=UIRoot::ReferenceFont()->CalcTextSizeA(fontSize,FLT_MAX,textWidth,caption.c_str());
                    const float rowHeight=(std::max)(42*s,measured.y+12*s);
                    if(q.label=="One-Handed")OuroborosConceptWorld62::Patch(dl,"04_Perk_Tree",{1329,518,36,35},{p.x+3*s,p.y+2*s,36*s,35*s});
                    else if(caption=="Fighting Stance")OuroborosConceptWorld62::Patch(dl,"04_Perk_Tree",{1329,565,38,35},{p.x+3*s,p.y+2*s,38*s,35*s});
                    else {
                        const ImVec2 c{p.x+20*s,p.y+19*s};
                        dl->AddQuad({c.x,c.y-8*s},{c.x+8*s,c.y},{c.x,c.y+8*s},{c.x-8*s,c.y},kMuted,s);
                    }
                    const ImVec4 clip{p.x+48*s,p.y,p.x+r.w-20*s,p.y+rowHeight};
                    dl->AddText(UIRoot::ReferenceFont(),fontSize,{p.x+49*s,p.y+5*s},col,caption.c_str(),nullptr,textWidth,&clip);
                    if(q.met)OuroborosConceptWorld62::Patch(dl,"04_Perk_Tree",{1605,519,25,28},{p.x+r.w-27*s,p.y+4*s,25*s,28*s});
                    else Label(dl,{p.x+r.w-20*s,p.y+5*s},"-",fontSize,kMuted);
                    ImGui::Dummy({r.w,rowHeight});
                    if(q.progress&&ImGui::IsItemHovered())ImGui::SetTooltip("%s: %.0f / %.0f",q.label.c_str(),q.current,q.target);
                }
                if(group.size()>1) ImGui::Separator();
            }
            ImGui::EndChild();
            ImGui::PopStyleVar(2);
        }

        void RankPips(ImDrawList* dl, ImVec2 p, int owned, int total, float s)
        {
            for(int i=0;i<(std::min)(total,12);++i) {
                const ImVec2 c(p.x+i*16*s,p.y);
                dl->AddCircleFilled(c,3.3f*s,i<owned?kIce:IM_COL32(43,53,58,255),12);
                dl->AddCircle(c,3.3f*s,kMuted,12,.7f*s);
            }
        }

        // These small fields use the detail plate's own clean leather at the
        // authored grain scale. They do not replace its bevels or dividers.
        void PerkWell63(ImDrawList* dl,Rect r,float s)
        {
            const Rect sample{1325,773,290,67};
            const float fit=(std::max)(s,(std::max)(r.w/sample.w,r.h/sample.h));
            const float w=r.w/fit,h=r.h/fit;
            OuroborosConceptWorld62::Patch(dl,"04_Perk_Tree",
                {sample.x+(sample.w-w)*.5f,sample.y+(sample.h-h)*.5f,w,h},r);
        }

        std::string PerkCaps63(const char* value)
        {
            std::string text=value?value:"";
            for(char& c:text)if(c>='a'&&c<='z')c=static_cast<char>(c-'a'+'A');
            return text;
        }

        void PerkDetails(RE::PlayerCharacter* player, RE::BGSPerk* base, RE::ActorValue skill, Rect r, float s)
        {
            auto*dl=ImGui::GetWindowDrawList();
            if(!base){ImGui::PushFont(UIRoot::ReferenceFont(),Theme::SnapAbs(22*s));Paragraph("##pick_perk",{r.x+32*s,r.y+245*s,301*s,60*s},"Select a star to view its ranks, requirements and next upgrade.",s,0);ImGui::PopFont();return;}
            auto*next=NextRank(player,base);auto*shown=next?next:base;
            const auto title=PerkCaps63(shown->GetName()),school=PerkCaps63(SkillName(skill));
            FitLabel(dl,{r.x+40*s,r.y+39*s,279*s,39*s},title.c_str(),28*s,kSilver);
            FitLabel(dl,{r.x+90*s,r.y+92*s,180*s,28*s},school.c_str(),23*s,kSilver);
            const int owned=OwnedRanks(player,base),total=RankCount(base);char text[128];
            std::snprintf(text,sizeof(text),"%d / %d",owned,total);
            FitLabel(dl,{r.x+189*s,r.y+135*s,62*s,27*s},text,24*s,kSilver);
            auto desc=Description(shown,shown);
            ImGui::PushFont(UIRoot::ReferenceFont(),Theme::SnapAbs(22*s));
            Paragraph("##perk_prose",{r.x+32*s,r.y+245*s,301*s,60*s},desc.empty()?"This perk has no description in its game record.":desc,s,0);
            ImGui::PopFont();
            if(!next){const Rect header{r.x+27*s,r.y+382*s,300*s,31*s};PerkWell63(dl,header,s);FitLabel(dl,header,"ALL RANKS LEARNED",23*s,kIce);}
            if(next){ImGui::PushFont(UIRoot::ReferenceFont(),Theme::SnapAbs(22*s));RequirementList(player,next,{r.x+26*s,r.y+444*s,304*s,85*s},s);ImGui::PopFont();}
            const bool can=next&&!Progression::Busy()&&player->GetGameStatsData().perkCount>0&&next->perkConditions.IsTrue(player,player);
            const bool gamepad=UIRoot::GamepadInputActive();
            const char*action=!next?"PERK COMPLETE":Progression::Busy()?"APPLYING...":player->GetGameStatsData().perkCount==0?"NO PERK POINTS":can?"ENTER  UNLOCK NEXT RANK":"REQUIREMENTS NOT MET";
            const Rect button{r.x+21*s,r.y+596*s,316*s,54*s};ImGui::BeginDisabled(!can);ImGui::SetCursorScreenPos({button.x,button.y});
            const bool pressed=ImGui::InvisibleButton("##buy_perk",{button.w,button.h});
            if(can&&gamepad)OuroborosConceptWorld62::Patch(dl,"04_Perk_Tree",{1356,680,257,33},{r.x+56*s,r.y+607*s,257*s,33*s});
            else FitLabel(dl,{button.x+32*s,button.y+12*s,button.w-64*s,31*s},action,23*s,can?kSilver:kMuted);
            if(can&&(pressed||(!UIRoot::IsTextInputActive()&&!UIRoot::HasBlockingWindow()&&ImGui::IsKeyPressed(ImGuiKey_Enter,false))))ConfirmPerk(next,base);
            ImGui::EndDisabled();std::snprintf(text,sizeof(text),"Cost: %s",next?"1 perk point":"complete");
            ImGui::PushFont(UIRoot::ReferenceItalicFont(),Theme::SnapAbs(21*s));
            dl->AddText(UIRoot::ReferenceItalicFont(),Theme::SnapAbs(21*s),{r.x+85*s,r.y+664*s},kMuted,text);
            ImGui::PopFont();
        }

    }

    bool PerkConfirmationOpen() { return g_perkConfirmOpen.load(); }
    bool ClosePerkConfirmation() {
        if(!g_perkConfirmOpen.exchange(false))return false;
        g_closePerkConfirm.store(true);return true;
    }
    void ResetSkills() {
        ClosePerkConfirmation();g_resetSkills.store(true);g_skillStep.store(0);
    }
    void StepSkill(int direction) {
        if(OuroborosMenuTabs::CurrentPage()!=OuroborosMenuTabs::Page::kSkills||
            UIRoot::HasBlockingWindow()||UIRoot::TransitionBusy()||UIRoot::IsTextInputActive())return;
        g_skillStep.fetch_add(direction<0?-1:1);
    }

#include "ui/OuroborosPerkViewR66.inl"

    void DrawSkills(const OuroborosLayout::Layout& reference)
    {
        auto*player=RE::PlayerCharacter::GetSingleton();if(!player)return;
        auto*dl=ImGui::GetWindowDrawList();const float s=reference.scale*OuroborosConceptWorld62::K;
        DrawSkillsR66(reference,player);
#if 0 // R64 fallback retained for reference, not invoked in R66
        const auto screen=reference.viewport;
        const Rect rail=OuroborosConceptWorld62::Screen(reference,{17,73,302,788});
        const Rect tree=OuroborosConceptWorld62::Screen(reference,{327,73,963,788});
        const Rect detail=OuroborosConceptWorld62::Screen(reference,{1300,73,356,788});
        // Preserve the complete original leather and silverwork. Only live
        // values receive measured clean samples underneath the artwork mask.
        for(int i=0;i<18;++i)PerkWell63(dl,OuroborosConceptWorld62::Screen(reference,{263,177+i*34.5f,43,26}),s);
        PerkWell63(dl,OuroborosConceptWorld62::Screen(reference,{77,124,38,29}),s);
        for(const Rect field:std::array<Rect,7>{{{1340,112,279,39},{1390,165,180,28},
            {1489,208,62,27},{1332,318,301,60},{1326,517,304,85},
            {1356,680,257,33},{1385,737,190,30}}})
            PerkWell63(dl,OuroborosConceptWorld62::Screen(reference,field),s);
        OuroborosConceptWorld62::Mesh(dl,reference,"04_Perk_Tree",OuroborosConceptWorldData62::PerkRail);
        OuroborosConceptWorld62::Mesh(dl,reference,"04_Perk_Tree",OuroborosConceptWorldData62::PerkInfo);
        OuroborosConceptWorld62::Mesh(dl,reference,"04_Perk_Tree",OuroborosConceptWorldData62::PerkFooter);
        static int skillIndex=14,loadedSkill=-1;
        static RE::FormID selected{};
        static std::vector<RE::BGSSkillPerkTreeNode*> nodes;
        static std::vector<Model::Point> authored;
        static std::vector<std::pair<std::size_t,std::size_t>> edges;
        static Model::Camera camera;
        if(g_resetSkills.exchange(false)){loadedSkill=-1;selected=0;nodes.clear();authored.clear();edges.clear();camera.Reset();}
        const bool interactive=!UIRoot::HasBlockingWindow()&&!UIRoot::TransitionBusy()&&!UIRoot::IsTextInputActive();
        if(interactive) {
            int step=g_skillStep.exchange(0);
            if(ImGui::IsKeyPressed(ImGuiKey_PageUp,false))--step;
            if(ImGui::IsKeyPressed(ImGuiKey_PageDown,false))++step;
            skillIndex=(skillIndex+step%18+18)%18;
        }
        ImGui::PushFont(UIRoot::ReferenceFont(),Theme::SnapAbs(17*s));
        char text[128];
        std::snprintf(text,sizeof(text),"%u",static_cast<unsigned>(player->GetGameStatsData().perkCount));
        FitLabel(dl,{rail.x+64*s,rail.y+51*s,34*s,29*s},text,27*s,kSilver);
        const float rowHeight=34.5f*s;
        const Rect first{rail.x+6*s,rail.y+94*s,295*s,42*s};
        OuroborosConceptWorld62::Patch(dl,"04_Perk_Tree",{23,167,295,42},first);
        if(skillIndex!=0)OuroborosConceptWorld62::Selection(dl,"04_Perk_Tree",
            {23,208,295,34.5f},{43,212,255,26},{first.x,first.y+2*s,first.w,34.5f*s});
        PerkWell63(dl,OuroborosConceptWorld62::Screen(reference,{263,177,43,26}),s);
        ImGui::BeginDisabled(!interactive);
        for(int i=0;i<18;++i) {
            const Rect row{rail.x+6*s,rail.y+96*s+i*rowHeight,295*s,rowHeight};
            ImGui::PushID(8100+i);ImGui::SetCursorScreenPos({row.x,row.y});
            if(ImGui::InvisibleButton("##skill",{row.w,row.h})){skillIndex=i;Sfx::PageClick();}
            if(i==skillIndex||ImGui::IsItemHovered()) {
                // The full sculpted perimeter is retained, while the fixed
                // icon/name already printed below it remains unobstructed.
                OuroborosConceptWorld62::Selection(dl,"04_Perk_Tree",{23,167,295,42},{32,174,276,30},{row.x,row.y-2*s,295*s,42*s});
            }
            std::snprintf(text,sizeof(text),"%.0f",player->GetBaseActorValue(kSkills[i]));
            const float valueWidth=UIRoot::ReferenceFont()->CalcTextSizeA(21*s,FLT_MAX,0,text).x;
            Label(dl,{row.x+276*s-valueWidth,row.y+7*s},text,21*s,kSilver);
            ImGui::PopID();
        }
        ImGui::EndDisabled();
        const auto skill=kSkills[skillIndex];
        if(loadedSkill!=skillIndex) {
            nodes=CollectPerkNodes(skill);authored.clear();edges.clear();camera.Reset();selected=0;loadedSkill=skillIndex;
            std::unordered_map<RE::BGSSkillPerkTreeNode*,std::size_t> indices;
            for(std::size_t i=0;i<nodes.size();++i){
                auto* n=nodes[i];indices[n]=i;
                authored.push_back(Model::Authored(n->perkGridX,n->perkGridY,n->horizontalPosition,n->verticalPosition));
            }
            for(std::size_t i=0;i<nodes.size();++i){
                std::vector<RE::BGSSkillPerkTreeNode*> work;
                for(auto* child:nodes[i]->children)work.push_back(child);
                std::unordered_set<RE::BGSSkillPerkTreeNode*> seen;
                while(!work.empty()&&seen.size()<4096){
                    auto* n=work.back();work.pop_back();if(!n||!seen.insert(n).second)continue;
                    if(auto it=indices.find(n);it!=indices.end()){if(it->second!=i)edges.emplace_back(i,it->second);}
                    else for(auto* child:n->children)work.push_back(child);
                }
            }
            std::sort(edges.begin(),edges.end());edges.erase(std::unique(edges.begin(),edges.end()),edges.end());
            if(!nodes.empty())selected=nodes.front()->perk->GetFormID();
            SKSE::log::info("[Ouroboros perks] custom tree {}: {} nodes, {} connections",SkillName(skill),nodes.size(),edges.size());
        }
        const unsigned skyFirst=static_cast<unsigned>(dl->IdxBuffer.Size);
        OuroborosConstellationArt::Sky(dl,tree,static_cast<float>(OuroborosAnimationTiming::InventoryClock(ImGui::GetTime())));
        OuroborosConceptWorld62::Mesh(dl,reference,"04_Perk_Tree",OuroborosConceptWorldData62::PerkTree);
        OuroborosFogMorph::KeepCategoryArt(dl,skyFirst);
        OuroborosConceptWorld62::MaterialWithin(dl,{548,89,574,54},OuroborosConceptWorld62::Screen(reference,{548,103,574,54}),OuroborosConceptWorldData62::PerkTitleBody);
        OuroborosConceptWorld62::MeshWithin(dl,"04_Perk_Tree",{548,89,574,54},OuroborosConceptWorld62::Screen(reference,{548,103,574,54}),OuroborosConceptWorldData62::PerkTitle);
        const auto skillTitle=PerkCaps63(SkillName(skill));
        Heading(dl,{tree.x+362*s,tree.y+40*s},skillTitle.c_str(),32*s);
        std::snprintf(text,sizeof(text),"%.0f",player->GetBaseActorValue(skill));
        Label(dl,{tree.x+620*s,tree.y+40*s},text,32*s,IM_COL32(181,233,255,255));
        const Rect viewport{tree.x+24*s,tree.y+93*s,tree.w-48*s,tree.h-163*s};
        const ImVec2 centre(viewport.x+viewport.w*.5f,viewport.y+viewport.h*.5f);
        const auto fitted=Model::Fit(authored,{-viewport.w*.5f+75*s,-viewport.h*.5f+45*s,viewport.w-150*s,viewport.h-110*s});
        // Controller zoom is sent as wheel input with the pointer parked off
        // screen. It must not depend on a mouse-only hover gate.
        const bool gamepad=UIRoot::GamepadInputActive();
        if(interactive&&(gamepad||ImGui::IsMouseHoveringRect({viewport.x,viewport.y},{viewport.Right(),viewport.Bottom()}))) {
            auto& io=ImGui::GetIO();
            if(io.MouseWheel!=0&&std::isfinite(io.MouseWheel))
                camera.Zoom(std::pow(1.18f,io.MouseWheel),gamepad?Model::Point{}:Model::Point{io.MousePos.x-centre.x,io.MousePos.y-centre.y},6);
            if(!gamepad&&ImGui::IsMouseDragging(ImGuiMouseButton_Right,2)) {camera.pan.x+=io.MouseDelta.x;camera.pan.y+=io.MouseDelta.y;}
        }
        camera.Step(ImGui::GetIO().DeltaTime*OuroborosAnimationTiming::InventorySpeed);
        OuroborosConceptWorld62::Patch(dl,"04_Perk_Tree",{17,879,1638,49},
            OuroborosConceptWorld62::Screen(reference,{17,879,1638,49}));
        if(!gamepad) {
            struct KeyWell{Rect source;const char* key;float points;};
            for(const auto& key:std::array<KeyWell,5>{{
                {{366,887,36,33},"Arrows",12},{{592,887,85,33},"PgUp/PgDn",13},
                {{819,887,35,33},"Enter",12},{{1052,887,36,33},"Wheel",12},
                {{1225,887,35,33},"Tab",14}}}) {
                const auto field=OuroborosConceptWorld62::Screen(reference,key.source);
                PerkWell63(dl,field,s);const float w=UIRoot::ReferenceFont()->CalcTextSizeA(key.points*s,FLT_MAX,0,key.key).x;
                Label(dl,{field.x+(field.w-w)*.5f,field.y+9*s},key.key,key.points*s,kSilver);
            }
        }
        std::size_t chosen=0;
        for(std::size_t i=0;i<nodes.size();++i)if(nodes[i]->perk->GetFormID()==selected){chosen=i;break;}
        if(interactive&&!nodes.empty()) {
            for(auto [key,direction]:std::array<std::pair<ImGuiKey,Model::Point>,4>{{
                {ImGuiKey_LeftArrow,{-1,0}},{ImGuiKey_RightArrow,{1,0}},{ImGuiKey_UpArrow,{0,-1}},{ImGuiKey_DownArrow,{0,1}}}})
                if(ImGui::IsKeyPressed(key)){chosen=OuroborosPerkRules::Neighbour(fitted,chosen,direction);selected=nodes[chosen]->perk->GetFormID();OuroborosPerkRules::Reveal(camera,fitted[chosen],viewport.w,viewport.h,45*s);}
        }
        std::vector<ImVec2> positions;positions.reserve(nodes.size());
        for(auto p:fitted){const auto v=camera.Map(p,{centre.x,centre.y});positions.push_back({v.x,v.y});}
        if(const auto purchased=Progression::TakePurchasedPerk()){g_unlockPulsePerk=purchased;g_unlockPulseAt=OuroborosAnimationTiming::InventoryClock(ImGui::GetTime());}
        const float age=static_cast<float>(OuroborosAnimationTiming::InventoryClock(ImGui::GetTime())-g_unlockPulseAt);
        dl->PushClipRect({viewport.x,viewport.y},{viewport.Right(),viewport.Bottom()},true);
        const auto artCentre=camera.Map({0,0},{centre.x,centre.y});
        const Rect symbol{artCentre.x-viewport.w*.5f*camera.zoom,artCentre.y-viewport.h*.5f*camera.zoom,viewport.w*camera.zoom,viewport.h*camera.zoom};
        if(!OuroborosConstellationArt::Draw(dl,skill,symbol,.72f))
            DrawGlyph(dl,skillIndex,{symbol.x+symbol.w*.24f,symbol.y+symbol.h*.1f},{symbol.Right()-symbol.w*.24f,symbol.Bottom()-symbol.h*.1f},IM_COL32(156,208,240,72));
        for(auto [a,b]:edges){
            const bool ownsA=OwnedRanks(player,nodes[a]->perk)>0,ownsB=OwnedRanks(player,nodes[b]->perk)>0;
            const auto pulse=nodes[b]->perk->GetFormID()==g_unlockPulsePerk?Model::UnlockBeam(age):Model::BeamPhase{};
            OuroborosStars::Connection(dl,positions[a],positions[b],s,ownsA&&ownsB,ownsA,pulse);
        }
        RE::BGSPerk* base=nullptr;
        for(std::size_t i=0;i<nodes.size();++i){
            auto* perk=nodes[i]->perk;const auto p=positions[i];const bool active=perk->GetFormID()==selected;
            if(active)base=perk;
            if(p.x<viewport.x-25*s||p.x>viewport.Right()+25*s||p.y<viewport.y-25*s||p.y>viewport.Bottom()+25*s)continue;
            const int owned=OwnedRanks(player,perk);auto* next=NextRank(player,perk);
            const bool available=next&&player->GetGameStatsData().perkCount>0&&next->perkConditions.IsTrue(player,player);
            const ImU32 colour=owned?IM_COL32(181,236,255,255):available?IM_COL32(111,218,236,255):IM_COL32(108,135,163,255);
            const float radius=(nodes.size()<=12?(active?34.f:31.f):(active?27.f:24.f))*s;
            const bool inside=ImGui::IsMouseHoveringRect({viewport.x,viewport.y},{viewport.Right(),viewport.Bottom()});
            const auto mouse=ImGui::GetIO().MousePos;
            const bool hovered=interactive&&inside&&std::hypot(mouse.x-p.x,mouse.y-p.y)<=radius;
            if(hovered&&ImGui::IsMouseClicked(ImGuiMouseButton_Left)){selected=perk->GetFormID();base=perk;Sfx::PageClick();}
            OuroborosStars::Halo(dl,p,radius*1.8f,colour,active?1.7f:available?1.3f:.6f);
            OuroborosConceptWorld62::MeshWithin(dl,"04_Perk_Tree",{737,164,104,98},{p.x-radius*1.5f,p.y-radius*1.5f*98.f/104.f,radius*3.f,radius*3.f*98.f/104.f},OuroborosConceptWorldData62::PerkNode);
            if(const auto* atlas=OuroborosPerkNodeAtlas(skillIndex>=12)) {
                const int index=PerkGlyphIndex(perk,skill);
                const auto uv=skillIndex>=12?OuroborosPageAssets::kMagic[index]:OuroborosPageAssets::kMartial[index];
                // The icon's illustrated centre goes inside the installed
                // material's metal socket; discard the old atlas rim.
                const float du=(uv.x1-uv.x0)*.17f,dv=(uv.y1-uv.y0)*.17f,inner=radius*.66f;
                OuroborosInventoryArt::ContactRect(dl,reinterpret_cast<ImTextureID>(atlas->srv),{p.x-inner,p.y-inner},{p.x+inner,p.y+inner},s,{uv.x0+du,uv.y0+dv},{uv.x1-du,uv.y1-dv});
                dl->AddImage(reinterpret_cast<ImTextureID>(atlas->srv),{p.x-inner,p.y-inner},{p.x+inner,p.y+inner},
                    {uv.x0+du,uv.y0+dv},{uv.x1-du,uv.y1-dv},owned||available?IM_COL32_WHITE:IM_COL32(154,170,185,255));
            } else OuroborosStars::Draw(dl,p,radius,colour,static_cast<float>(OuroborosAnimationTiming::InventoryClock(ImGui::GetTime())),perk->GetFormID(),owned>0,active,hovered);
            // The actual sculpted socket supplies the perimeter.

            if(active||hovered||camera.zoom>1.25f||nodes.size()<=22) {
                const Rect plaque{p.x-66.5f*s,p.y+radius*1.5f+1*s,133*s,48*s};
                OuroborosConceptWorld62::MaterialWithin(dl,{541,417,133,48},plaque,OuroborosConceptWorldData62::PerkLabelBody);
                OuroborosConceptWorld62::MeshWithin(dl,"04_Perk_Tree",{541,417,133,48},plaque,OuroborosConceptWorldData62::PerkLabel);
                auto*font=UIRoot::ReferenceFont();const float fontSize=20*s;
                dl->PushClipRect({plaque.x+13*s,plaque.y+6*s},{plaque.Right()-13*s,plaque.Bottom()-6*s},true);
                dl->AddText(font,fontSize,{plaque.x+16*s,plaque.y+7*s},active?kSilver:IM_COL32(193,219,237,255),perk->GetName(),nullptr,101*s);
                dl->PopClipRect();
            }
            if(RankCount(perk)>1)RankPips(dl,{p.x-(std::min)(RankCount(perk)-1,11)*5*s,p.y-radius-8*s},owned,RankCount(perk),s*.625f);
            if(perk->GetFormID()==g_unlockPulsePerk&&age<2.6f)OuroborosStars::Halo(dl,p,45*s,IM_COL32(172,242,255,255),(2.6f-age)*1.2f);
        }
        dl->PopClipRect();
        if(nodes.empty())Label(dl,{viewport.x+30*s,centre.y},"This skill has no perk tree in the installed records.",17*s,kMuted);
        ImGui::BeginDisabled(!interactive);
        // The existing gamepad action map translates Y to F on this page.
        const Rect fitButton{tree.x+739*s,tree.y+730*s,202*s,52*s};
        OuroborosConceptWorld62::Patch(dl,"04_Perk_Tree",{327,803,963,58},{tree.x,tree.y+730*s,963*s,58*s});
        ImGui::SetCursorScreenPos({fitButton.x,fitButton.y});
        if(ImGui::InvisibleButton("##fit_tree",{fitButton.w,fitButton.h})||
            (interactive&&ImGui::IsKeyPressed(ImGuiKey_F,false)))camera.Reset();
        if(!gamepad){const Rect key{fitButton.x+17*s,fitButton.y+12*s,31*s,31*s};PerkWell63(dl,key,s);FitLabel(dl,key,"F",21*s,kSilver);}
        ImGui::EndDisabled();
        PerkDetails(player,base,skill,detail,s);

#endif // old R64 perk body
        ImGui::PushFont(UIRoot::ReferenceFont(),Theme::SnapAbs(18*s));
        ImGui::SetNextWindowSize({540*s,280*s},ImGuiCond_Always);
        ImGui::SetNextWindowPos({ImGui::GetIO().DisplaySize.x*.5f,ImGui::GetIO().DisplaySize.y*.5f},ImGuiCond_Always,{.5f,.5f});
        if(ImGui::BeginPopupModal("Learn perk##ouroboros",nullptr,ImGuiWindowFlags_NoDecoration|ImGuiWindowFlags_NoMove|ImGuiWindowFlags_NoBackground)) {
            const auto pos=ImGui::GetWindowPos();Rect box{pos.x,pos.y,540*s,280*s};auto* draw=ImGui::GetWindowDrawList();OuroborosConceptModal62::Draw(draw,box,s);
            if(g_closePerkConfirm.exchange(false)||!g_perkConfirmOpen.load()) {g_perkConfirm.Cancel();ImGui::CloseCurrentPopup();}
            else {
                auto* rank=RE::TESForm::LookupByID<RE::BGSPerk>(g_perkConfirm.rank);
                const bool can=rank&&!Progression::Busy()&&!player->HasPerk(rank)&&player->GetGameStatsData().perkCount>0&&rank->perkConditions.IsTrue(player,player);
                Heading(draw,{box.x+32*s,box.y+28*s},"LEARN PERK",OuroborosTypography::Section*s);
                FitLabel(draw,{box.x+32*s,box.y+88*s,box.w-64*s,38*s},rank?rank->GetName():"Perk unavailable",23*s);
                Label(draw,{box.x+32*s,box.y+139*s},can?"Spend 1 perk point to learn this rank?":"The perk or its requirements have changed.",17*s,kMuted);
                const bool ready=g_perkConfirm.CanConfirm(ImGui::GetFrameCount());
                ImGui::BeginDisabled(!can||!ready);
                if(Button("##confirm_perk","LEARN",{box.x+32*s,box.Bottom()-76*s,220*s,42*s},s)||
                    (can&&ready&&ImGui::IsKeyPressed(ImGuiKey_Enter,false))) {
                    QueueBuyPerk(g_perkConfirm.rank,g_perkConfirm.base);g_perkConfirm.Cancel();g_perkConfirmOpen=false;ImGui::CloseCurrentPopup();
                }
                ImGui::EndDisabled();
                if(Button("##cancel_perk","CANCEL",{box.x+288*s,box.Bottom()-76*s,220*s,42*s},s)||ImGui::IsKeyPressed(ImGuiKey_Escape,false)) {
                    g_perkConfirm.Cancel();g_perkConfirmOpen=false;ImGui::CloseCurrentPopup();
                }
            }
            ImGui::EndPopup();
        }
        ImGui::PopFont();
    }

    OuroborosLayout::Layout PageLayout(OuroborosLayout::Layout layout) { return layout; }

    namespace {
        std::atomic<int> magicCategory{0};
        std::atomic<int> pendingMagicCategory{-1},requestedMagicCategory{0};
        using MagicFocus=OuroborosMagicFocusR68::Stage;
        std::atomic<MagicFocus> magicFocus{MagicFocus::kSchools};
        std::atomic<unsigned> pendingHands{0};
        std::atomic<int> pendingSelection34{0},pendingAction34{0};
        int pendingHandsFrame{-1};
        constexpr const char* magicKeys[]={"spells","powers","shouts","effects"};
        constexpr const char* magicLabels[]={"SPELLS","POWERS","SHOUTS","EFFECTS"};
        void MagicIcon(ImDrawList* dl, int category, ImVec2 centre, float size) {
            ImTextureID atlas{}; int w=0, h=0;
            const int id=OuroborosMagicCategories::Clamp(category);
            if (!Theme::RasterAssetInfo("ouroboros_magic_schools_r46.png",atlas,w,h) || w<=0 || w!=h) {
                const auto school=static_cast<SpellGroup>(OuroborosMagicCategories::Items[id].school);
                DrawGlyph(dl,SpellGlyphIndex(school),{centre.x-size*.5f,centre.y-size*.5f},
                          {centre.x+size*.5f,centre.y+size*.5f},kSilver);
                return;
            }
            const float u=(id%3)/3.f, v=(id/3)/3.f, half=size*.5f;
            OuroborosInventoryArt::ContactRect(dl,atlas,{centre.x-half,centre.y-half},{centre.x+half,centre.y+half},Theme::Scale(),{u,v},{u+1.f/3.f,v+1.f/3.f});
            dl->AddImage(atlas,{centre.x-half,centre.y-half},{centre.x+half,centre.y+half},
                         {u,v},{u+1.f/3.f,v+1.f/3.f});
        }

        void MagicTitle(ImDrawList* dl, Rect box, const std::string& name, float scale, float alignment=.5f) {
            if(name.empty()||box.w<=0||box.h<=0) return;
            auto* font=PageReferenceFont();
            const float inset=9.f*OuroborosConceptWorld62::K*scale;
            const float width=(std::max)(1.f,box.w-2.f*inset);
            float px=Theme::SnapAbs(23.f*OuroborosConceptWorld62::K*scale);
            auto size=font->CalcTextSizeA(px,FLT_MAX,0.f,name.c_str());
            // Always display the full game-supplied name. Reduce the point
            // size first and then wrap long modded names within the fixed
            // carved title cavity; never abbreviate them with an ellipsis.
            if(size.x>width)px=(std::max)(11.f*OuroborosConceptWorld62::K*scale,px*width/size.x);
            size=font->CalcTextSizeA(px,FLT_MAX,width,name.c_str());
            const float height=(std::max)(1.f,box.h-4.f*OuroborosConceptWorld62::K*scale);
            if(size.y>height){px*=height/size.y;size=font->CalcTextSizeA(px,FLT_MAX,width,name.c_str());}
            const ImVec2 pos{box.x+(box.w-size.x)*alignment,box.y+(box.h-size.y)*.5f};
            dl->PushClipRect({box.x,box.y},{box.Right(),box.Bottom()},true);
            dl->AddText(font,px,pos,kSilver,name.c_str(),nullptr,width);
            dl->PopClipRect();
        }
        int ReferenceSpell(const std::string& name) {
            constexpr const char* names[]={"Flames","Frostbite","Sparks","Firebolt","Ice Spike","Lightning Bolt"};
            for(int i=0;i<6;++i)if(name==names[i])return i;
            return -1;
        }
        const char* MagicCategoryLabel82(int category) {
            constexpr const char* labels[]={"Destruction","Alteration","Conjuration","Illusion","Restoration","Shouts","Powers","Active Effects","All"};
            return labels[OuroborosMagicCategories::Clamp(category)];
        }
        void InnerTabs(const OuroborosLayout::Layout& l) {
            const float a=OuroborosConceptWorld62::K*l.scale;auto*dl=ImGui::GetForegroundDrawList();
            OuroborosFogMorph::KeepCategoryNavigation(dl);
            FitLabel(dl,OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SourceSchoolTitle),"Schools",28*a,kSilver);
            const int selected=UIRoot::TransitionBusy()?requestedMagicCategory.load():MagicCategory();
            for(int i=0;i<9;++i){
                const auto row=OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SchoolRowSource(i));
                ImGui::PushID(6100+i);ImGui::SetCursorScreenPos({row.x,row.y});
                const bool clicked=ImGui::InvisibleButton("##magic_category",{row.w,row.h});
                if(selected==i)OuroborosConceptWorld62::Selection(dl,"03_Magic",{82,173,316,68},{101,183,283,47},row);
                OuroborosConceptWorld62::SchoolGlyph78(dl,i,{row.x+3*a,row.y+5*a,55*a,55*a});
                FitLabel(dl,{row.x+86*a,row.y+15*a,178*a,34*a},MagicCategoryLabel82(i),23*a,kSilver);
                if(clicked) { SelectMagicCategory(i); EnterMagicSpells(); }
                ImGui::PopID();
            }
        }
        void Pager(const char* id,std::size_t& page,std::size_t count,std::size_t capacity,Rect r,float s) {
            page=OuroborosMagicLayout::ClampPage(page,count,capacity);const auto pages=OuroborosMagicLayout::PageCount(count,capacity);
            ImGui::PushID(id);ImGui::BeginDisabled(pages<=1);
            if(Button("##previous","<",{r.x,r.y,50*s,r.h},s))page=(page+pages-1)%pages;
            if(Button("##next",">",{r.Right()-50*s,r.y,50*s,r.h},s))page=(page+1)%pages;
            ImGui::EndDisabled();char text[64];std::snprintf(text,sizeof(text),"%zu / %zu",page+1,pages);
            FitLabel(ImGui::GetWindowDrawList(),{r.x+62*s,r.y+6*s,r.w-124*s,r.h},text,16*s,kMuted);ImGui::PopID();
        }
        // Long mod descriptions remain reachable without scrollbars or silently
        // clipping the last lines. The page breaks use the actual rendered font.
        void PagedProse(const char* id,Rect r,const std::string& text,float s,RE::FormID identity) {
            struct State {RE::FormID id{};std::size_t page{};};static std::unordered_map<std::string,State> states;
            auto& state=states[id];if(state.id!=identity){state.id=identity;state.page=0;}
            auto* font=PageReferenceFont();const float px=Theme::SnapAbs(22.f*OuroborosConceptWorld62::K*s),room=(std::max)(px,r.h-44*s);
            std::vector<std::pair<std::size_t,std::size_t>> pages;std::size_t start=0;
            while(start<text.size()) {
                std::size_t low=start+1,high=text.size(),end=start+1;
                while(low<=high){const auto middle=low+(high-low)/2;const auto size=font->CalcTextSizeA(px,FLT_MAX,r.w,text.data()+start,text.data()+middle);if(size.y<=room){end=middle;low=middle+1;}else high=middle-1;}
                while(end>start+1&&end<text.size()&&(static_cast<unsigned char>(text[end])&0xc0)==0x80)--end;
                if(end<text.size()){const auto space=text.find_last_of(" \n",end);if(space!=std::string::npos&&space>start)end=space;}
                pages.emplace_back(start,end);start=end;while(start<text.size()&&std::isspace(static_cast<unsigned char>(text[start])))++start;
            }
            if(pages.empty())return;state.page=(std::min)(state.page,pages.size()-1);const auto [a,b]=pages[state.page];
            auto* dl=ImGui::GetWindowDrawList();dl->AddText(font,px,{r.x,r.y},kSilver,text.data()+a,text.data()+b,r.w);
            if(pages.size()>1)Pager(id,state.page,pages.size(),1,{r.x,r.Bottom()-35*s,r.w,30*s},s);
        }
        void WordRow(ImDrawList* dl,Rect detail,const MagicEntry& e,float s) {
            const float width=(detail.w-112*s)/3;int unlocked=0;
            for(int i=0;i<3;++i) {
                const auto& variation=e.shout->variations[i];auto* word=variation.word;
                const bool known=word&&(word->GetFormFlags()&RE::TESForm::RecordFlags::kUnlocked)!=0;
                if(known)++unlocked;const float x=detail.x+56*s+i*width;
                const char* dragon=word?word->GetName():"";const char* translation=word?word->translation.c_str():"";
                if(word&&!OuroborosDragonScript::Draw(dl,{x,detail.y+102*s,width-10*s,78*s},dragon,known))
                    FitLabel(dl,{x,detail.y+116*s,width-10*s,45*s},"Script unavailable",13*s,kMuted);
                FitLabel(dl,{x,detail.y+194*s,width-10*s,30*s},translation?translation:"",21*s,known?kSilver:kMuted);
                FitLabel(dl,{x,detail.y+229*s,width-10*s,24*s},word?(known?"UNLOCKED":word->GetKnown()?"LOCKED":"UNLEARNED"):"",11*s,kMuted);
            }
            char state[64];std::snprintf(state,sizeof(state),"%d / 3 words unlocked",unlocked);
            Label(dl,{detail.x+56*s,detail.y+273*s},state,14*s,kMuted);
        }
    }
    int MagicTab(){return OuroborosMagicCategories::Items[MagicCategory()].kind;}
    int MagicCategory(){return OuroborosMagicCategories::Clamp(magicCategory.load());}
    bool MagicFramesUnchanged(){return true;}
    bool MagicSchoolsFocused(){return magicFocus.load()==MagicFocus::kSchools;}
    bool MagicSpellsFocused(){return magicFocus.load()==MagicFocus::kSpells;}
    void EnterMagicSpells(){
        if(OuroborosMenuTabs::CurrentPage()!=OuroborosMenuTabs::Page::kSpells ||
           UIRoot::HasBlockingWindow()||Grid::IsHolding())return;
        magicFocus.store(MagicFocus::kSpells);
        pendingSelection34.store(0);
        Sfx::SelectOn();
    }
    bool BackToMagicSchools(){
        if(OuroborosMenuTabs::CurrentPage()!=OuroborosMenuTabs::Page::kSpells||
           OuroborosMagicFocusR68::OnBack(magicFocus.load())!=
               OuroborosMagicFocusR68::BackAction::kReturnToSchools)return false;
        magicFocus.store(MagicFocus::kSchools);
        pendingHands.store(0);pendingSelection34.store(0);pendingAction34.store(0);
        OuroborosSpellPreview::Select(nullptr);
        return true;
    }
    void ResetMagicFocus(){
        magicFocus.store(MagicFocus::kSchools);
        pendingHands.store(0);pendingSelection34.store(0);pendingAction34.store(0);
        OuroborosSpellPreview::Select(nullptr);
    }
    void StepMagicSelection(int step){if(MagicSpellsFocused()&&!UIRoot::HasBlockingWindow()&&!UIRoot::TransitionBusy())pendingSelection34.fetch_add(step);}
    void RequestMagicAction(int action){if(MagicSpellsFocused()&&!UIRoot::HasBlockingWindow()&&!UIRoot::TransitionBusy())pendingAction34=action;}
    void CancelPendingEquip() { pendingHands.store(0); }

    void RequestEquipSelected(bool left) {
        if(!MagicSpellsFocused()||OuroborosMenuTabs::CurrentPage()!=OuroborosMenuTabs::Page::kSpells||MagicTab()==3||
           UIRoot::HasBlockingWindow()||UIRoot::IsTextInputActive()||UIRoot::TransitionBusy()||Grid::IsHolding())return;
        pendingHands.fetch_or(left?1u:2u);
        pendingHandsFrame=ImGui::GetFrameCount();
    }
    void SelectMagicCategory(int category) {
        // One category row preserves all existing native equip/preview paths.
        if(UIRoot::HasBlockingWindow()||Grid::IsHolding())return;
        category=OuroborosMagicCategories::Clamp(category);
        const int pending=pendingMagicCategory.load();
        if((pending>=0?pending:MagicCategory())==category&&!UIRoot::TransitionBusy())return;
        if(!UIRoot::NavigationAvailable())return;
        requestedMagicCategory.store(category);
        // Do not change category, preview, selection, or data before the exit.
        if(UIRoot::DeferContentAction([category]{SelectMagicCategory(category);},true,true))return;
        pendingMagicCategory.store(category);
        const auto& selected=OuroborosMagicCategories::Items[category];
        pendingHands.store(0);
        pendingAction34.store(0);
        pendingSelection34.store(0);
        OuroborosSpellPreview::Select(nullptr);UIRoot::BeginTabReveal();
        if(!OuroborosButtonAudio::Play(std::string("inventory/")+magicKeys[selected.kind]))Sfx::TabSwitch();
    }
    void ApplyPendingMagicCategory() {
        const int category=pendingMagicCategory.exchange(-1);
        if(category>=0)magicCategory.store(category);
    }
    void SelectMagicTab(int tab) { SelectMagicCategory(OuroborosMagicCategories::ForKind(tab)); }
    void StepMagicTab(int direction) {
        if(UIRoot::IsTextInputActive())return;
        const int pending=pendingMagicCategory.load();
        if(MagicSchoolsFocused()&&OuroborosMenuTabs::CurrentPage()==OuroborosMenuTabs::Page::kSpells)
            SelectMagicCategory(OuroborosMagicCategories::Step(UIRoot::TransitionBusy()?requestedMagicCategory.load():(pending>=0?pending:MagicCategory()),direction));
    }
    void PrefetchSpellPreviews() {
        auto* cache=IconCache::GetSingleton();
        for(const auto& entry:CollectMagic()) {
            auto* object=entry.form?entry.form->As<RE::TESBoundObject>():nullptr;
            if(!object)object=IconCache::MagicDisplayObject(entry.form);
            if(object)cache->Prefetch(object);
        }
    }
    bool PrepareLiveSpellPreview(){return OuroborosSpellPreview::PrepareFrame();}
    void DrawSpells(const OuroborosLayout::Layout& l) {
        auto* chrome=ImGui::GetWindowDrawList();
        const auto chromeFirst79=static_cast<unsigned>(chrome->IdxBuffer.Size);
        OuroborosConceptWorld62::Shell(chrome,l);
        OuroborosConceptWorld62::MagicPanels(chrome,l,MagicTab()==3);
        OuroborosFogMorph::KeepSharedArtwork(chrome,chromeFirst79);
        ImGui::EndDisabled();ImGui::BeginDisabled(!UIRoot::NavigationAvailable());InnerTabs(l);
        ImGui::EndDisabled();ImGui::BeginDisabled(UIRoot::TransitionBusy()||UIRoot::HasBlockingWindow());
        if(MagicTab()==3&&MagicSpellsFocused()){
            pendingHands=0;pendingAction34=0;OuroborosSpellPreview::Select(nullptr);
            DrawActiveEffects(l);return;
        }
        const float s=l.scale,a=OuroborosConceptWorld62::K*s;auto* dl=ImGui::GetWindowDrawList();const int tab=MagicTab(),category=MagicCategory();
        ImGui::PushFont(PageReferenceFont(),Theme::SnapAbs(20*s));
        const auto list=l.Map(OuroborosMagicLayout::Names),detail=l.Map(OuroborosMagicLayout::Information);
        static bool onlyFavourites=false;static RE::FormID selectedIDs[9]{};static std::size_t pages[9]{};
        auto& selectedID=selectedIDs[category];auto& page=pages[category];
        const auto filter=OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SourceFilter);
        const auto archive=OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SourceArchive);
        const auto titleBox=OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SourceDetailTitle);
        FitLabel(dl,OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SourceListTitle),MagicCategoryLabel82(category),28*a,kSilver);
        if(MagicSchoolsFocused()) {
            OuroborosSpellPreview::Select(nullptr);
            pendingHands.store(0);pendingSelection34.store(0);pendingAction34.store(0);
            // Clear the inherited right-hand concept image while retaining the
            // surrounding real metal trim. Until a school is entered there is
            // deliberately no selected spell and no synthetic model preview.
            OuroborosConceptWorld62::ClearMagicPreview(dl,l);
            FitLabel(dl,{list.x+44*a,list.y+188*a,list.w-88*a,52*a},
                     "Select a school",20*a,kMuted);
            if(!UIRoot::GamepadInputActive()&&!UIRoot::HasBlockingWindow()&&
               ImGui::IsKeyPressed(ImGuiKey_Enter,false)) EnterMagicSpells();
            FitLabel(dl,{filter.x+47*a,filter.y+1*a,400*a,32*a},"Favourites only",22*a,kSilver);
            dl->AddRect({filter.x,filter.y+2*a},{filter.x+29*a,filter.y+31*a},kSilver,2*a,0,1.5f*a);
            const auto archived="Forgotten ("+std::to_string(OuroborosSpellArchive::Count())+")";
            MagicTitle(dl,archive,archived,s*(21.f/23.f),1.f);
            MagicTitle(dl,titleBox,"Select a school",s*(28.f/23.f),0.f);
            ImGui::PopFont();return;
        }
        const int action=pendingAction34.exchange(0);
        if(action==2){onlyFavourites=!onlyFavourites;page=0;selectedID=0;}
        if(action==4)OuroborosSpellArchiveUI::OpenArchive();
        ImGui::SetCursorScreenPos({filter.x,filter.y+2*a});
        if(ImGui::InvisibleButton("##magic_favourites_filter",{29*a,29*a})){onlyFavourites=!onlyFavourites;page=0;selectedID=0;}
        dl->AddRect({filter.x,filter.y+2*a},{filter.x+29*a,filter.y+31*a},kSilver,2*a,0,1.5f*a);
        FitLabel(dl,{filter.x+47*a,filter.y+1*a,400*a,32*a},"Favourites only",22*a,kSilver);
        if(onlyFavourites){const ImVec2 tick[]={{filter.x+5*a,filter.y+17*a},{filter.x+12*a,filter.y+24*a},{filter.x+24*a,filter.y+9*a}};dl->AddPolyline(tick,3,kSilver,0,2*a);}
        const auto school=static_cast<SpellGroup>(OuroborosMagicCategories::Items[category].school);
        auto all=CollectMagic();std::vector<const MagicEntry*> shown;std::unordered_set<RE::FormID> seen;
        for(const auto& e:all) {
            const bool belongs=tab==2?e.shout!=nullptr:tab==1?e.spell&&UsesVoiceSlot(e.spell):e.spell&&!UsesVoiceSlot(e.spell);
            if(belongs&&seen.insert(e.form->GetFormID()).second&&(!onlyFavourites||Favourite(e.form))&&(tab!=0||school==SpellGroup::kAll||e.group==school))shown.push_back(&e);
        }
        const MagicEntry* selected=nullptr;int selectedIndex=0;
        for(std::size_t i=0;i<shown.size();i++)if(shown[i]->form->GetFormID()==selectedID){selected=shown[i];selectedIndex=int(i);}
        int move=pendingSelection34.exchange(0);
        const auto& input=ImGui::GetIO();
        if(!UIRoot::GamepadInputActive()&&!UIRoot::HasBlockingWindow()&&!UIRoot::TransitionBusy()&&
           !input.WantTextInput&&input.MouseWheel!=0&&ImGui::IsMouseHoveringRect({list.x+30*a,list.y+156*a},{list.Right(),list.y+540*a}))
            move+=input.MouseWheel<0?1:-1;
        if(!shown.empty()) {
            selectedIndex=(std::clamp)(selectedIndex+move,0,int(shown.size()-1));
            selected=shown[selectedIndex];
            selectedID=selected->form->GetFormID();
            page=static_cast<std::size_t>(selectedIndex)/6;
        }
        page=OuroborosMagicLayout::ClampPage(page,shown.size(),6);
        unsigned hands=pendingHands.exchange(0);
        if(ImGui::GetFrameCount()-pendingHandsFrame>1||UIRoot::HasBlockingWindow()||UIRoot::TransitionBusy())hands=0;
        for(std::size_t i=page*6;i<shown.size()&&i<(page+1)*6;i++) {
            const auto* e=shown[i];const auto row=OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SpellRowSource(i-page*6));
            ImGui::PushID(int(e->form->GetFormID()));ImGui::SetCursorScreenPos({row.x,row.y});
            const bool click=ImGui::InvisibleButton("##spell",{row.w,row.h},ImGuiButtonFlags_MouseButtonLeft|ImGuiButtonFlags_MouseButtonRight);
            const bool active=e->form->GetFormID()==selectedID;
            if(active||ImGui::IsItemHovered())OuroborosConceptWorld62::Selection(dl,"03_Magic",{433,596,546,78},{448,608,515,53},row);
            
            // R67: spell identities are live, not thumbnail tiles or the old
            // six literal screenshot captions. The left icon cavity stays clear
            // and the spell name uses that recovered width. Mod-added names
            // are fitted to their row instead of becoming truncated labels.
            FitLabel(dl,{row.x+5*a,row.y+11*a,290*a,43*a},e->name.c_str(),23*a,kSilver);
            const char* rank=e->shout?"Shout":UsesVoiceSlot(e->spell)?"Power":RankName(e->spell);
            MagicTitle(dl,{row.x+321*a,row.y+15*a,127*a,34*a},rank,s*(20.f/23.f),1.f);
            if(Favourite(e->form))Star(dl,{row.x+306*a,row.y+32*a},7*a,kSilver);
            if(!UIRoot::GamepadInputActive()&&ImGui::IsItemHovered()){selected=e;selectedID=e->form->GetFormID();}
            if(click){selected=e;selectedID=e->form->GetFormID();hands|=ImGui::IsMouseReleased(ImGuiMouseButton_Right)?1u:2u;}
            ImGui::PopID();
        }
        char text[128];std::snprintf(text,sizeof(text),"%zu %s",shown.size(),tab==2?"shouts":tab==1?"powers":"spells");
        FitLabel(dl,OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SourceCount),text,22*a,kMuted);
        const auto oldPage=page;
        {
            const auto pages=OuroborosMagicLayout::PageCount(shown.size(),6);
            if(pages>1){
                const auto pager=OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SourcePager);
                ImGui::SetCursorScreenPos({pager.x,pager.y});
                if(ImGui::InvisibleButton("##magic_previous",{25*a,pager.h}))page=(page+pages-1)%pages;
                ImGui::SetCursorScreenPos({pager.Right()-25*a,pager.y});
                if(ImGui::InvisibleButton("##magic_next",{25*a,pager.h}))page=(page+1)%pages;
                FitLabel(dl,{pager.x,pager.y+4*a,25*a,30*a},"<",18*a,kSilver);
                FitLabel(dl,{pager.Right()-25*a,pager.y+4*a,25*a,30*a},">",18*a,kSilver);
                char count[32];std::snprintf(count,sizeof(count),"%zu / %zu",page+1,pages);
                MagicTitle(dl,{pager.x+25*a,pager.y,pager.w-50*a,pager.h},count,s*(18.f/23.f));
            }
        }
        if(page!=oldPage){selected=shown[page*6];selectedID=selected->form->GetFormID();hands=0;}
        const auto forgotten="Forgotten ("+std::to_string(OuroborosSpellArchive::Count())+")";
        ImGui::SetCursorScreenPos({archive.x,archive.y});
        if(ImGui::InvisibleButton("##magic_forgotten",{archive.w,archive.h}))OuroborosSpellArchiveUI::OpenArchive();
        MagicTitle(dl,archive,forgotten,s*(21.f/23.f),1.f);
        OuroborosMenuFinish80::Rule(dl,{archive.x,archive.Bottom(),archive.w,1},a);
        OuroborosSpellPreview::Select(selected?selected->form:nullptr);
        std::vector<RE::TESForm*> warm;for(std::size_t i=page*6;i<shown.size()&&i<(page+2)*6;i++)warm.push_back(shown[i]->form);OuroborosSpellPreview::QueueWarm(warm);
        const auto frame=l.Map(OuroborosMagicLayout::LivePreview),preview=OuroborosMagicLayout::PreviewAperture(l);
        OuroborosConceptWorld62::ClearMagicPreview(dl,l);
        // Skyrim's Inventory3DManager is the only preview provider.
        // Model load failures show a quiet status, never an illustrated fake.
        if(selected && !OuroborosSpellPreview::Draw(dl,preview)) {
            const char* status=OuroborosSpellPreview::Status();
            if(status&&*status)FitLabel(dl,{preview.x+30*a,preview.y+preview.h*.48f,
                preview.w-60*a,36*a},status,18*a,kMuted);
        }
        OuroborosConceptWorld62::Mesh(dl,l,"03_Magic",OuroborosConceptWorldData62::MagicInfo);
        if(!selected) {
            MagicTitle(dl,titleBox,onlyFavourites?"No favourites in this category":"No entries in this category",s*(28.f/23.f),0.f);
        } else {
            const auto& e=*selected;
            MagicTitle(dl,titleBox,e.name,s*(28.f/23.f),0.f); // Every name is live, never a baked source caption.
            const char* titles[]={"School","Rank","Magicka cost"};
            const char* values[]={SpellGroupName(e.group),"",""};
            std::string count, recharge;
            if(e.shout) {
                titles[0]="Type"; values[0]="Shout";
                titles[1]="Words unlocked"; titles[2]="Recharge";
                auto* player=RE::PlayerCharacter::GetSingleton();
                const float factor=player?player->GetActorValue(RE::ActorValue::kShoutRecoveryMult):1.f;
                int known=0, total=0;
                for(const auto& variation:e.shout->variations) {
                    if(!variation.word) continue;
                    ++total;
                    if(variation.word->GetFormFlags()&RE::TESForm::RecordFlags::kUnlocked) ++known;
                    char seconds[32]; std::snprintf(seconds,sizeof(seconds),"%.0f",variation.recoveryTime*factor);
                    if(!recharge.empty()) recharge+=" / ";
                    recharge+=seconds;
                }
                count=std::to_string(known)+" / "+std::to_string(total);
                recharge=recharge.empty()?"—":recharge+" s";
                values[1]=count.c_str(); values[2]=recharge.c_str();
            } else {
                if(UsesVoiceSlot(e.spell)) {
                    titles[0]="Type"; values[0]=e.spell->GetSpellType()==RE::MagicSystem::SpellType::kLesserPower?"Lesser Power":"Power";
                    titles[1]="Equip slot"; values[1]="Voice";
                } else values[1]=RankName(e.spell);
                std::snprintf(text,sizeof(text),"%.0f%s",e.spell->CalculateMagickaCost(RE::PlayerCharacter::GetSingleton()),e.spell->GetCastingType()==RE::MagicSystem::CastingType::kConcentration?" / s":"");
                values[2]=text;
            }
            const auto facts=OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SourceFacts);
            for(int i=0;i<3;i++) {
                const float y=facts.y+i*53*a;
                FitLabel(dl,{facts.x+10*a,y+8*a,230*a,31*a},titles[i],23*a,kMuted);
                MagicTitle(dl,{facts.x+230*a,y+8*a,229*a,31*a},values[i],s,1.f);
                OuroborosConceptWorld62::WholeDivider85(dl,OuroborosOriginalAssets81::SculptedDivider,{facts.x,y+47*a,facts.w,1});
            }
            auto description=FullMagicDescription(e);if(description.empty())description="No description is provided by this game record.";
            if(e.shout) {
                for(const auto& variation:e.shout->variations) {
                    auto* word=variation.word;
                    if(!word) continue;
                    description+="\n"; description+=word->GetName();
                    const auto translation=word->translation.c_str();
                    if(translation && *translation){description+=" — ";description+=translation;}
                    description+=(word->GetFormFlags()&RE::TESForm::RecordFlags::kUnlocked)?" (unlocked)":" (locked)";
                }
            }
            for (const auto& block:ExternalDescriptions::Get(e.form)) {
                if (!description.empty()) description+="\n\n";
                description+=block.text;
            }
            PagedProse("magic_description",OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SourceDescription),description,s,e.form->GetFormID());
            if(action==3&&OuroborosSpellArchive::CanForget(e.spell))OuroborosSpellArchiveUI::ConfirmForget(e.form->GetFormID(),e.name.c_str());
            if(!UIRoot::HasBlockingWindow()&&!UIRoot::TransitionBusy()&&!ImGui::GetIO().WantTextInput) {
                if(action==1||ImGui::IsKeyPressed(ImGuiKey_F,false))QueueFavourite(e.form->GetFormID());
                if(ImGui::IsKeyPressed(ImGuiKey_E,false))hands|=2;
                if(hands){if(e.shout||UsesVoiceSlot(e.spell))QueueEquipMagic(e.form->GetFormID(),false);else if(hands==3)QueueEquipMagicBoth(e.form->GetFormID());else QueueEquipMagic(e.form->GetFormID(),hands==1);}
            }
        }
        ImGui::PopFont();
    }
    void DrawActiveEffects(const OuroborosLayout::Layout& l) {
        const float s=l.scale,a=OuroborosConceptWorld62::K*s;auto*dl=ImGui::GetWindowDrawList();
        const auto list=l.Map(OuroborosMagicLayout::EffectList),detail=l.Map(OuroborosMagicLayout::EffectInformation);
        ImGui::PushFont(PageReferenceFont(),Theme::SnapAbs(25*a));
        static int filter=0;static std::uintptr_t selectedKey=0;static std::size_t page=0;
        FitLabel(dl,OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SourceListTitle),"Active Effects",28*a,kSilver);
        constexpr const char* filters[]={"All","Timed","Passive"};
        for(int i=0;i<3;++i){const Rect tab{list.x+30*a+i*(454.f/3.f)*a,list.y+103*a,(454.f/3.f)*a,49*a};
            ImGui::PushID(7300+i);ImGui::SetCursorScreenPos({tab.x,tab.y});
            if(ImGui::InvisibleButton("##effect_filter",{tab.w,tab.h})){filter=i;page=0;selectedKey=0;}
            if(filter==i)OuroborosConceptWorld62::Selection(dl,"",{},{},tab);
            MagicTitle(dl,tab,filters[i],s*(21.f/23.f));ImGui::PopID();}
        auto effects=CollectActiveEffects();std::vector<const ActiveEffectEntry*> shown;
        for(const auto&e:effects)if(filter==0||(filter==1&&!e.permanent)||(filter==2&&e.permanent))shown.push_back(&e);
        constexpr std::size_t capacity=OuroborosMagicLayout::EffectsPerPage;
        page=OuroborosMagicLayout::ClampPage(page,shown.size(),capacity);const ActiveEffectEntry* chosen=nullptr;
        for(std::size_t i=0;i<shown.size();++i)if(shown[i]->key==selectedKey){chosen=shown[i];page=i/capacity;break;}
        if(!chosen&&!shown.empty()){chosen=shown.front();selectedKey=chosen->key;page=0;}
        int move=pendingSelection34.exchange(0);const auto&input=ImGui::GetIO();
        if(!UIRoot::GamepadInputActive()&&!UIRoot::HasBlockingWindow()&&!UIRoot::TransitionBusy()&&!input.WantTextInput&&input.MouseWheel!=0&&ImGui::IsMouseHoveringRect({list.x+30*a,list.y+177*a},{list.Right(),list.y+573*a}))move+=input.MouseWheel<0?1:-1;
        if(move&&!shown.empty()){int i=0;for(;i<int(shown.size());i++)if(shown[i]->key==selectedKey)break;i=(std::clamp)(i+move,0,int(shown.size()-1));chosen=shown[i];selectedKey=chosen->key;page=i/capacity;}
        for(std::size_t i=page*capacity;i<shown.size()&&i<(page+1)*capacity;++i){
            const auto*e=shown[i];const auto row=OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::EffectRowSource(i-page*capacity));
            ImGui::PushID(static_cast<int>(e->key^(e->key>>32)));ImGui::SetCursorScreenPos({row.x,row.y});const bool clicked=ImGui::InvisibleButton("##effect_row",{row.w,row.h});
            const bool active=e->key==selectedKey;if(active||ImGui::IsItemHovered())OuroborosConceptWorld62::Selection(dl,"18_Active_Effects",{432,477,548,101},{450,491,513,70},row);
            FitLabel(dl,{row.x+5*a,row.y+15*a,290*a,43*a},e->name.c_str(),23*a,active?kSilver:e->accent);
            FitLabel(dl,{row.x+5*a,row.y+53*a,290*a,28*a},e->source.c_str(),18*a,kMuted);
            const auto time=EffectTime(e->remaining,e->permanent);MagicTitle(dl,{row.x+321*a,row.y+28*a,127*a,35*a},time,s*(20.f/23.f),1.f);
            if(clicked){chosen=e;selectedKey=e->key;Sfx::PageClick();}ImGui::PopID();
        }
        const auto oldPage=page;
        const auto effectPages=OuroborosMagicLayout::PageCount(shown.size(),capacity);
        if(effectPages>1){
            const auto pager=OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SourcePager);
            ImGui::SetCursorScreenPos({pager.x,pager.y});if(ImGui::InvisibleButton("##effects_previous",{25*a,pager.h}))page=(page+effectPages-1)%effectPages;
            ImGui::SetCursorScreenPos({pager.Right()-25*a,pager.y});if(ImGui::InvisibleButton("##effects_next",{25*a,pager.h}))page=(page+1)%effectPages;
            FitLabel(dl,{pager.x,pager.y+4*a,25*a,30*a},"<",18*a,kSilver);FitLabel(dl,{pager.Right()-25*a,pager.y+4*a,25*a,30*a},">",18*a,kSilver);
            const auto pages=std::to_string(page+1)+" / "+std::to_string(effectPages);MagicTitle(dl,{pager.x+25*a,pager.y,pager.w-50*a,pager.h},pages,s*(18.f/23.f));
        }
        const auto count=std::to_string(shown.size())+" effects";FitLabel(dl,OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SourceCount),count.c_str(),22*a,kSilver);
        if(page!=oldPage&&!shown.empty()){chosen=shown[page*capacity];selectedKey=chosen->key;}
        if(chosen){const auto&e=*chosen;
            MagicTitle(dl,OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SourceDetailTitle),e.name,s*(28.f/23.f),0.f);
            MagicTitle(dl,{detail.x,detail.y+70*a,477*a,52*a},e.source,s*(22.f/23.f));
            MagicTitle(dl,{detail.x,detail.y+218*a,225*a,33*a},"Duration",s*(18.f/23.f));
            const auto time=EffectTime(e.remaining,e.permanent);MagicTitle(dl,{detail.x,detail.y+255*a,225*a,56*a},time,s*(28.f/23.f));
            if(!e.strength.empty()){MagicTitle(dl,{detail.x+263*a,detail.y+218*a,214*a,33*a},"Magnitude",s*(18.f/23.f));MagicTitle(dl,{detail.x+263*a,detail.y+255*a,214*a,56*a},e.strength,s*(28.f/23.f));}
            if(!e.permanent){const float fraction=(std::clamp)(e.duration>0?e.remaining/e.duration:0.f,0.f,1.f);const Rect fill{detail.x,detail.y+355*a,477*a*fraction,12*a};if(fraction>0)dl->AddRectFilled({fill.x,fill.y},{fill.Right(),fill.Bottom()},e.accent);}
            PagedProse("effect_description",OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SourceDescription),e.description.empty()?"This effect has no additional description in its game record.":e.description,s,RE::FormID(e.key));
        }else MagicTitle(dl,OuroborosConceptWorld62::Screen(l,OuroborosMagicLayout::SourceDetailTitle),"No active effects in this category",s,0.f);
        ImGui::PopFont();
    }
}
