#include "PCH.h"
#include "HUDRevealClock.h"
#include "../../GridInventory/src/ui/OuroborosFogSettings.h"
#include <charconv>
#include "PrismaUI_API.h"
#include "TrueFlasksAPI.h"
#include "HUDRules.h"
#include "VisualRules.h"
#include "NavigationRules.h"
#include "NativeCompassRules.h"
#include "ExtraPotionRules.h"
#include "PerformanceRules.h"
#include "LiquidMotionRules.h"
#include "WheelRules.h"
#include "LootRules.h"
#include "PotionModels.h"

namespace {
using namespace std::chrono_literals;
PRISMA_UI_API::IVPrismaUI1* prisma = nullptr;
TrueFlasksAPI::IVTrueFlasks1* flasks = nullptr;
std::atomic<PrismaView> view{0};
std::atomic_bool inGame{false}, pending{false}, uiPending{false}, ready{false};
std::uint64_t session = 0;
bool warnedCompass = false;
using GridMenuQuery = std::uint32_t (*)() noexcept;
GridMenuQuery gridMenuQuery = nullptr;
OuroborosRules::Surface lastSurface = OuroborosRules::Surface::Hidden;
std::string lastContextLog;
std::optional<bool> lastNativeHudSuppressed;
std::string lastPacket;
// The UI task publishes one latest frame. Only browserWorker sends it to
// Prisma, so a slow renderer never accumulates a backlog of stale HUD updates.
struct BrowserFrame {
    std::string packet;
    std::shared_ptr<const std::string> images;
    std::uint64_t epoch = 0, revision = 0;
    bool wheel = false;
};
std::shared_ptr<const BrowserFrame> latestPresentation;
std::uint64_t presentationRevision = 0;
std::atomic_uint64_t deliveredRevision{0};
std::atomic<std::int64_t> presentationAt{0};
std::atomic_bool viewShown{false};
std::mutex focusMutex;
OuroborosPerformance::FocusSample focusSample;
std::atomic_uint64_t gameCoalesced{0}, uiCoalesced{0}, frameCoalesced{0}, staleFocusBlocks{0}, staleFrames{0};
enum class PerfStage : std::size_t { Capture, NativeUI, Serialize, BrowserSend, FocusWait, NativeSuppress, Count };
struct PerfMeter {
    std::atomic_uint64_t count{0}, totalUS{0}, maxUS{0};
    void Record(std::uint64_t us) {
        ++count; totalUS += us;
        auto previous = maxUS.load();
        while (previous < us && !maxUS.compare_exchange_weak(previous, us)) {}
    }
};
std::array<PerfMeter, static_cast<std::size_t>(PerfStage::Count)> perf;
struct PerfScope {
    PerfStage stage;
    std::chrono::steady_clock::time_point start = std::chrono::steady_clock::now();
    explicit PerfScope(PerfStage value) : stage(value) {}
    ~PerfScope() {
        perf[static_cast<std::size_t>(stage)].Record(static_cast<std::uint64_t>(
            std::chrono::duration_cast<std::chrono::microseconds>(std::chrono::steady_clock::now() - start).count()));
    }
};
std::mutex presentationMutex;
std::atomic_uint64_t visibilityEpoch{0};
std::atomic_bool loading{true}, wheelVisible{false}, packetReset{true};
// Presentation only: observe actual input without consuming or changing it.
// -1 uses Skyrim's current input mode until the first real device event.
std::atomic_int promptDevice{-1};
std::atomic<std::int64_t> wheelStep{0}, gamepadFlaskStep{0}, lastVisibleAt{0};

std::int64_t NowMS() {
    return std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::steady_clock::now().time_since_epoch()).count();
}
void MenuChanged(const RE::MenuOpenCloseEvent* event);
void HideViewImmediately();

struct Config {
    bool enabled = true;
    double hudX = 46, hudY = 42, hudBottom = 42, hudWidth = 220;
    double compassWidth = 320, compassLeft = 20, compassBottom = 18, subtitleY = 800;
    double compassMarkerSize = 20;
    double messagesRight = 32, messagesBottom = 32;
    bool extraIndicators = true, themeCompass = true, moveSubtitles = true, resourcesInGameplay = true;
    int extraPotionSlots = 3;
    bool moveMessages = true, skinEnemies = false;
    bool wheelKeys = true, gamepadPotionControls = true, pickupMessages = true, performanceLog = true;
    unsigned previousKey = 16, nextKey = 18, useKey = 19;
} cfg;
std::array<RE::TESGlobal*, 3> survivalPenalties{};
RE::TESGlobal* survivalEnabled = nullptr;
double shoutPeak = 0;

double IniNumber(const char* key, double fallback) {
    char text[64]{};
    GetPrivateProfileStringA("Layout", key, "", text, sizeof(text),
        ".\\Data\\SKSE\\Plugins\\OuroborosHUD.ini");
    if (!*text) return fallback;
    char* end = nullptr;
    double value = std::strtod(text, &end);
    return end != text && *end == '\0' && std::isfinite(value) ? value : fallback;
}

void ReadConfig() {
    cfg.enabled = IniNumber("Enabled", 1) != 0;
    cfg.hudX = IniNumber("HudX", cfg.hudX);
    cfg.hudY = IniNumber("HudY", cfg.hudY);
    cfg.hudBottom = std::clamp(IniNumber("HudBottom", cfg.hudBottom), 12., 400.);
    cfg.hudWidth = std::clamp(IniNumber("HudWidth", cfg.hudWidth), 160., 800.);
    cfg.compassWidth = std::clamp(IniNumber("CompassWidth", cfg.compassWidth), 240., 600.);
    cfg.compassMarkerSize = std::clamp(IniNumber("CompassMarkerSize", cfg.compassMarkerSize), 12., 28.);
    cfg.compassLeft = std::clamp(IniNumber("ClockLeft", IniNumber("CompassLeft", cfg.compassLeft)), 0., 1720.);
    cfg.compassBottom = std::clamp(IniNumber("ClockBottom", IniNumber("CompassBottom", cfg.compassBottom)), 0., 400.);
    cfg.subtitleY = IniNumber("SubtitleY", cfg.subtitleY);
    cfg.extraIndicators = IniNumber("ExtraIndicators", 1) != 0;
    cfg.resourcesInGameplay = IniNumber("ResourcesInGameplay", 1) != 0;
    cfg.themeCompass = IniNumber("ThemeCompass", 1) != 0;
    cfg.moveSubtitles = IniNumber("MoveSubtitles", 1) != 0;
    cfg.skinEnemies = false; // preserved CTD fix: no enemy widget traversal
    cfg.extraPotionSlots = static_cast<int>(std::clamp(IniNumber("ExtraPotionSlots", 3), 0., 3.));
    cfg.pickupMessages = IniNumber("PickupMessages", 1) != 0;
    cfg.performanceLog = IniNumber("PerformanceLog", 1) != 0;
    cfg.wheelKeys = false; // Fix 06: True Flasks NG keeps its own keyboard controls.
    cfg.gamepadPotionControls = IniNumber("GamepadPotionControls", 1) != 0;
    cfg.previousKey = static_cast<unsigned>(std::clamp(IniNumber("WheelPreviousKey", 16), 1., 254.));
    cfg.nextKey = static_cast<unsigned>(std::clamp(IniNumber("WheelNextKey", 18), 1., 254.));
    cfg.useKey = static_cast<unsigned>(std::clamp(IniNumber("WheelUseKey", 19), 1., 254.));
    if (cfg.previousKey == cfg.nextKey || cfg.previousKey == cfg.useKey || cfg.nextKey == cfg.useKey) {
        cfg.wheelKeys = false;
        logger::error("Wheel keys must be distinct; shortcuts disabled");
    }
    cfg.moveMessages = IniNumber("MoveNotifications", 1) != 0;
    cfg.messagesRight = std::clamp(IniNumber("MessagesRight", 32), 0., 900.);
    cfg.messagesBottom = std::clamp(IniNumber("MessagesBottom", 32), 0., 800.);
}

// True Flasks NG owns its original Prisma view and its gameplay.
// Read its public API; do not intercept CreateView or replace its files.
struct Flask { int count = 0, capacity = 0; double progress = 0; bool enabled = false; };
struct Resource {
    double value = 0, phantom = 0, penalty = 0, flash = 0;
    double current = -1, max = 0;
    bool native = false;
};
struct Snapshot {
    bool show = false, hasFlasks = false, resourcesVisible = false, compassVisible = false, paused = false;
    bool valuesReady = false;
    OuroborosRules::Surface surface = OuroborosRules::Surface::Hidden;
    std::uint64_t epoch = 0;
    double hour = 12, shoutSeconds = 0, shoutFraction = 0;
    OuroborosLiquid::Motion liquidMotion{};
    std::array<Resource, 3> resources;
    std::array<double, 2> charges{-1, -1};
    std::array<bool, 2> poisoned{false, false};
    int ammo = -1;
    bool bolts = false;
    std::array<Flask, 4> flask;
    OuroborosPotions::Slots extraPotions;
    std::vector<OuroborosLoot::Entry> pickups;
};

std::mutex snapshotMutex;
Snapshot lastSnapshot;
std::mutex potionMutex;
std::unordered_map<RE::FormID, std::uint64_t> potionUses;
std::atomic_bool potionSessionReset{true};
OuroborosPotions::Slots selectedPotions{};
OuroborosPerformance::InventoryRefresh potionRefresh;
std::atomic_bool potionDirty{true};
struct PickupEvent { RE::FormID id; int count; std::int64_t at; };
std::mutex pickupMutex;
std::vector<PickupEvent> pendingPickups;
OuroborosLoot::Queue pickupQueue;

class PotionUseSink final : public RE::BSTEventSink<RE::TESEquipEvent>,
    public RE::BSTEventSink<RE::TESContainerChangedEvent>,
    public RE::BSTEventSink<RE::MenuOpenCloseEvent> {
public:
    RE::BSEventNotifyControl ProcessEvent(const RE::TESEquipEvent* event,
        RE::BSTEventSource<RE::TESEquipEvent>*) override {
        // Do not resolve forms from equip events. Skyrim can emit transient/empty
        // baseObject IDs while inventory state is changing; LookupByID from this
        // callback caused the 0.4.8 null-read CTD. Recording the FormID is enough:
        // only IDs that also exist in selectedPotions are ever consumed by the HUD.
        if (inGame && event && event->equipped && event->baseObject != 0 &&
            event->actor && event->actor->GetFormID() == 0x14) {
            OuroborosPotionModels::RecordUse(event->baseObject);
            std::lock_guard lock(potionMutex);
            ++potionUses[event->baseObject];
            potionDirty = true;
        }
        return RE::BSEventNotifyControl::kContinue;
    }
    RE::BSEventNotifyControl ProcessEvent(const RE::TESContainerChangedEvent* event,
        RE::BSTEventSource<RE::TESContainerChangedEvent>*) override {
        // Any player inventory change can affect favourite potion candidates.
        // Mark the cache dirty without dereferencing event->baseObj.
        if (inGame && event && (event->oldContainer == 0x14 || event->newContainer == 0x14)) {
            potionDirty = true;
            OuroborosPotionModels::InventoryChanged();
        }
        if (cfg.pickupMessages && inGame && !loading && event && event->newContainer==0x14 &&
            event->oldContainer!=0x14 && event->baseObj && event->itemCount>0) {
            std::lock_guard lock(pickupMutex);
            if (pendingPickups.size()<64) pendingPickups.push_back({event->baseObj,event->itemCount,NowMS()});
        }
        return RE::BSEventNotifyControl::kContinue;
    }
    RE::BSEventNotifyControl ProcessEvent(const RE::MenuOpenCloseEvent* event,
        RE::BSTEventSource<RE::MenuOpenCloseEvent>*) override {
        if (event && !event->opening) {
            potionDirty = true;
            OuroborosPotionModels::InventoryChanged();
        }
        MenuChanged(event);
        return RE::BSEventNotifyControl::kContinue;
    }
} potionUseSink;

bool RestoresMainResource(const RE::AlchemyItem* potion) {
    using AV = RE::ActorValue;
    using Archetype = RE::EffectArchetype;
    using Flag = RE::EffectSetting::EffectSettingData::Flag;
    auto mainAV = [](AV av) { return av == AV::kHealth || av == AV::kMagicka || av == AV::kStamina; };
    for (const auto* effect : potion->effects) {
        if (!effect || !effect->baseEffect) continue;
        const auto& data = effect->baseEffect->data;
        if (data.flags.any(Flag::kDetrimental)) continue;
        // Restore effects use ValueModifier; fortification uses PeakValueModifier.
        if ((data.archetype == Archetype::kValueModifier && mainAV(data.primaryAV)) ||
            (data.archetype == Archetype::kDualValueModifier &&
                (mainAV(data.primaryAV) || mainAV(data.secondaryAV)))) return true;
    }
    return false;
}

OuroborosPotions::Slots CaptureExtraPotions(RE::PlayerCharacter* player) {
    if (potionSessionReset.exchange(false)) {
        selectedPotions = {};
        potionRefresh = {};
        potionDirty = true;
        std::lock_guard lock(potionMutex);
        potionUses.clear();
    }
    const auto now = std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::steady_clock::now().time_since_epoch()).count();
    if (potionRefresh.Poll(now, potionDirty.exchange(false))) {
        std::vector<OuroborosPotions::Potion> candidates;
        if (cfg.extraPotionSlots > 0) {
            auto inventory = player->GetInventory([](RE::TESBoundObject& object) { return object.Is(RE::FormType::AlchemyItem); });
            for (auto& [object, data] : inventory) {
                auto* potion = object->As<RE::AlchemyItem>();
                auto* entry = data.second.get();
                if (!potion || data.first <= 0 || !entry || !entry->IsFavorited() ||
                    potion->IsFood() || potion->IsPoison() || RestoresMainResource(potion)) continue;
                const auto flask = flasks ? flasks->GetFlaskInfo(potion) : std::pair<int, bool>{-1, false};
                if (flask.first >= 0 && flask.first <= 2) continue;
                OuroborosPotions::Potion item;
                item.id = potion->GetFormID(); item.name = potion->GetName() ? potion->GetName() : "Potion"; item.count = data.first;
                item.sharedCooldown = flask.first == 3 && flask.second;
                if (entry->extraLists) for (auto* extra : *entry->extraLists) {
                    if (!extra) continue;
                    if (auto* hotkey = extra->GetByType<RE::ExtraHotkey>(); hotkey && hotkey->hotkey.underlying() < 8)
                        item.hotkey = static_cast<int>(hotkey->hotkey.underlying()) + 1;
                }
                candidates.push_back(std::move(item));
            }
        }
        selectedPotions = OuroborosPotions::Select(selectedPotions, std::move(candidates), cfg.extraPotionSlots);
    }
    {
        std::lock_guard lock(potionMutex);
        for (auto& item : selectedPotions) {
            const auto it = potionUses.find(item.id);
            item.useSequence = it != potionUses.end() ? it->second : 0;
        }
    }
    return selectedPotions;
}

std::vector<OuroborosLoot::Entry> CapturePickups(RE::PlayerCharacter* player) {
    const auto now=NowMS();pickupQueue.Expire(now);
    std::vector<PickupEvent> events;
    { std::lock_guard lock(pickupMutex);events.swap(pendingPickups); }
    if (!events.empty()) {
        // Resolve only through current inventory objects on the game thread;
        // never dereference a transient form inside a container callback.
        auto inventory=player->GetInventory();
        for (const auto& event:events) {
            if (now-event.at>4500) continue;
            for (auto& [object,data]:inventory) {
                if (!object || object->GetFormID()!=event.id || data.first<=0) continue;
                const char* name=object->GetName();
                std::string kind="item";
                if (event.id==0xF) kind="gold";
                else if (object->Is(RE::FormType::Book)) kind="book";
                else if (object->Is(RE::FormType::AlchemyItem)) kind="potion";
                else if (object->Is(RE::FormType::Weapon)) kind="weapon";
                else if (object->Is(RE::FormType::Armor)) kind="armor";
                else if (object->Is(RE::FormType::Ingredient)) kind="ingredient";
                pickupQueue.Push(event.id,name?name:"Item",kind,event.count,now);break;
            }
        }
    }
    return pickupQueue.Rows();
}

OuroborosRules::Context CaptureContext(std::string& menus, std::string& blockers) {
    OuroborosRules::Context c;
    auto ui = RE::UI::GetSingleton();
    c.inGame = inGame && !loading;
    c.player = RE::PlayerCharacter::GetSingleton() != nullptr;
    if (!c.inGame || !ui || !c.player) return c;
    c.hudOpen = ui->IsMenuOpen(RE::HUDMenu::MENU_NAME);
    c.paused = ui->GameIsPaused();
    c.vanillaInventory = ui->IsMenuOpen("InventoryMenu");
    c.gridOpen = ui->IsMenuOpen("GridInventoryMenu");
    if (c.gridOpen && gridMenuQuery) c.gridState = gridMenuQuery();
    {
        OuroborosPerformance::FocusSample sample;
        { std::lock_guard lock(focusMutex); sample = focusSample; }
        c.prismaFocus = OuroborosPerformance::FocusBlocks(sample, visibilityEpoch.load(), NowMS());
        if (c.prismaFocus && !sample.focused) ++staleFocusBlocks;
    }
    // Background services such as Fader remain open during gameplay. Open
    // alone is not a reason to hide: classify actual input/pause menus instead.
    using Flag = RE::UI_MENU_FLAGS;
    constexpr auto interactionFlags = static_cast<std::uint32_t>(Flag::kPausesGame) |
        static_cast<std::uint32_t>(Flag::kUsesCursor) | static_cast<std::uint32_t>(Flag::kUsesMenuContext) |
        static_cast<std::uint32_t>(Flag::kModal) | static_cast<std::uint32_t>(Flag::kFreezeFrameBackground) |
        static_cast<std::uint32_t>(Flag::kInventoryItemMenu) | static_cast<std::uint32_t>(Flag::kApplicationMenu) |
        static_cast<std::uint32_t>(Flag::kUsesBlurredBackground) | static_cast<std::uint32_t>(Flag::kFreezeFramePause);
    static_assert(interactionFlags == OuroborosRules::InteractiveMenuFlags);
    static_assert(static_cast<std::uint32_t>(Flag::kAlwaysOpen) == OuroborosRules::AlwaysOpenFlag);
    for (const auto& entry : ui->menuMap) {
        if (!entry.second.menu || !ui->IsMenuOpen(entry.first)) continue;
        const std::string_view name = entry.first.c_str();
        const auto& menu = entry.second.menu;
        const auto input = menu->inputContext.get();
        const auto flags = menu->menuFlags.underlying();
        if (!menus.empty()) menus += "; ";
        menus += fmt::format("{} flags=0x{:X} input={}", name, flags, static_cast<int>(input));
        if (OuroborosRules::BlocksMenu(name, flags)) {
            c.blockingMenu = true;
            if (!blockers.empty()) blockers += "; ";
            blockers += name;
        }
    }
    return c;
}

Snapshot CaptureGameState() {
    PerfScope timer(PerfStage::Capture);
    Snapshot s;
    s.epoch = visibilityEpoch.load();
    std::string menus, blockers;
    const auto context = CaptureContext(menus, blockers);
    s.surface = OuroborosRules::ChooseSurface(context);
    const auto contextLog = fmt::format(
        "surface={} inGame={} player={} hudOpen={} paused={} inventory={} grid={} gridState={} prismaFocus={} blockers=[{}] open=[{}]",
        OuroborosRules::SurfaceName(s.surface), context.inGame, context.player, context.hudOpen,
        context.paused, context.vanillaInventory, context.gridOpen, context.gridState,
        context.prismaFocus, blockers, menus);
    if (contextLog != lastContextLog) {
        logger::info("Visibility: {}", contextLog);
        lastContextLog = contextLog;
    }
    s.resourcesVisible = OuroborosRules::ShowResources(s.surface, cfg.resourcesInGameplay);
    s.compassVisible = s.surface == OuroborosRules::Surface::Gameplay;
    s.paused = context.paused;
    s.show = s.resourcesVisible || s.compassVisible;
    static OuroborosLiquid::CameraMotion cameraMotion;
    if (!s.show) { cameraMotion.Reset(); return s; }
    auto player = RE::PlayerCharacter::GetSingleton();
    auto* camera=RE::PlayerCamera::GetSingleton();
    if(s.surface==OuroborosRules::Surface::Gameplay && !s.paused && camera && camera->cameraRoot) {
        const auto& world=camera->cameraRoot->world;
        float rx=0,ry=0,rz=0;world.rotate.ToEulerAnglesXYZ(rx,ry,rz);
        const auto right=OuroborosLiquid::CameraRight(world.rotate);
        s.liquidMotion=cameraMotion.Sample(NowMS()/1000.,rz,rx,
            {world.translate.x,world.translate.y,world.translate.z},
            right,reinterpret_cast<std::uintptr_t>(camera->currentState.get()),true);
    } else cameraMotion.Reset();
    if (s.compassVisible) {
        s.extraPotions = CaptureExtraPotions(player);
        if (cfg.pickupMessages) s.pickups = CapturePickups(player);
    }
    if (auto calendar = RE::Calendar::GetSingleton())
        s.hour = std::floor(calendar->GetHour() * 60.) / 60.; // clock changes once per game minute
    constexpr std::array avs{RE::ActorValue::kHealth, RE::ActorValue::kMagicka, RE::ActorValue::kStamina};
    RE::ActorPtr mount;
    const bool mounted = player->GetMount(mount) && mount;
    for (std::size_t i = 0; i < avs.size(); ++i) {
        RE::Actor* actor = i == 2 && mounted ? mount.get() : player;
        auto owner = actor->AsActorValueOwner();
        auto& r = s.resources[i];
        if (actor == player && survivalEnabled && survivalEnabled->value == 1 && survivalPenalties[i])
            r.penalty = std::clamp(static_cast<double>(survivalPenalties[i]->value) / 100., 0., .99);
        const double max = owner->GetPermanentActorValue(avs[i]) +
            actor->GetActorValueModifier(RE::ACTOR_VALUE_MODIFIER::kTemporary, avs[i]);
        const double current = owner->GetActorValue(avs[i]);
        // Fix19: carry the already-read actor values to the Ouroboros HP caption.
        // Existing normalized/TrueHUD fills and survival penalties stay intact.
        r.current = std::isfinite(current) ? std::max(0., current) : -1.;
        r.max = std::isfinite(max) && max > 0 ? max : 0.;
        r.value = max > 0 && std::isfinite(current) ? std::clamp(current * (1. - r.penalty) / max, 0., 1.) : 0.;
        r.phantom = r.value;
    }
    const double remaining = player->GetVoiceRecoveryTime();
    s.shoutSeconds = std::isfinite(remaining) ? std::max(0., remaining) : 0.;
    if (s.shoutSeconds <= .05) shoutPeak = 0;
    else shoutPeak = std::max(shoutPeak, s.shoutSeconds);
    s.shoutFraction = shoutPeak > 0 ? std::clamp(s.shoutSeconds / shoutPeak, 0., 1.) : 0.;
    if (cfg.extraIndicators) {
        for (int i = 0; i < 2; ++i) {
            if (auto entry = player->GetEquippedEntryData(i == 0);
                entry && entry->object && entry->object->As<RE::TESObjectWEAP>()) {
                if (auto charge = entry->GetEnchantmentCharge(); charge && std::isfinite(*charge))
                    s.charges[i] = std::clamp(*charge / 100., 0., 1.);
                s.poisoned[i] = entry->IsPoisoned();
            }
        }
        // AE exposes ActorState through its runtime-aware accessor.
        const auto* actorState = player->AsActorState();
        const bool weaponDrawn = actorState && actorState->IsWeaponDrawn();
        for (bool left : {false, true}) {
            auto item = player->GetEquippedObject(left);
            auto weapon = item ? item->As<RE::TESObjectWEAP>() : nullptr;
            if (weapon && (weapon->IsBow() || weapon->IsCrossbow()) && weaponDrawn) {
                s.bolts = weapon->IsCrossbow();
                auto ammo = player->GetCurrentAmmo();
                s.ammo = ammo ? std::max(0, player->GetItemCount(ammo)) : 0;
                break;
            }
        }
    }
    s.hasFlasks = flasks != nullptr;
    if (flasks) for (int i = 0; i < 4; ++i) {
        const auto type = static_cast<TrueFlasksAPI::FlaskType>(i);
        auto& f = s.flask[i];
        auto settings = flasks->GetFlaskSettings(type);
        f.enabled = settings && settings->enable && settings->player;
        if (!f.enabled) continue;
        f.capacity = std::max(0, flasks->GetMaxSlots(player, type));
        f.count = std::clamp(flasks->GetCurrentSlots(player, type), 0, f.capacity);
        const float p = flasks->GetCooldownPct(player, type);
        f.progress = std::isfinite(p) ? std::clamp(static_cast<double>(p), 0., 1.) : 0.;
    }
    std::array<OuroborosPotionModelRules::Charge, 3> modelCharges;
    for (std::size_t i = 0; i < modelCharges.size(); ++i)
        modelCharges[i] = {s.flask[i].count, s.flask[i].capacity, s.flask[i].enabled};
    OuroborosPotionModels::Capture(player, modelCharges);
    s.valuesReady = true;
    return s;
}

bool Number(const RE::GFxValue& o, const char* name, double& result) {
    RE::GFxValue v;
    if (!o.IsObject() || !o.GetMember(name, &v) || !v.IsNumber()) return false;
    result = v.GetNumber();
    return std::isfinite(result);
}
void SetNumber(RE::GFxValue& o, const char* name, double value) {
    RE::GFxValue v; v.SetNumber(value); o.SetMember(name, v);
}
void SetBool(RE::GFxValue& o, const char* name, bool value) {
    RE::GFxValue v; v.SetBoolean(value); o.SetMember(name, v);
}
struct Bounds { double left = 0, top = 0, right = 0, bottom = 0; };
bool GetBounds(RE::GFxValue& o, RE::GFxValue& relativeTo, Bounds& b) {
    RE::GFxValue result;
    return o.IsDisplayObject() && o.Invoke("getBounds", &result, &relativeTo, 1) &&
        Number(result, "xMin", b.left) && Number(result, "xMax", b.right) &&
        Number(result, "yMin", b.top) && Number(result, "yMax", b.bottom) &&
        b.right > b.left && b.bottom > b.top;
}
RE::GFxValue Point(RE::GFxMovieView* movie, double x, double y) {
    RE::GFxValue p; movie->CreateObject(&p); SetNumber(p, "x", x); SetNumber(p, "y", y); return p;
}
bool GlobalPoint(RE::GFxMovieView* movie, RE::GFxValue& o, double x, double y, double& gx, double& gy) {
    auto p = Point(movie, x, y);
    return o.Invoke("localToGlobal", nullptr, &p, 1) && Number(p, "x", gx) && Number(p, "y", gy);
}
bool GlobalScale(RE::GFxMovieView* movie, RE::GFxValue& o, double wantedX, double wantedY) {
    double x0, y0, x1, y1;
    if (!GlobalPoint(movie, o, 0, 0, x0, y0) || !GlobalPoint(movie, o, 1, 1, x1, y1)) return false;
    const double sx = x1 - x0, sy = y1 - y0;
    if (std::abs(sx) < 0.00001 || std::abs(sy) < 0.00001) return false;
    RE::GFxValue::DisplayInfo d;
    if (!o.GetDisplayInfo(&d)) return false;
    d.SetScale(d.GetXScale() * wantedX / sx, d.GetYScale() * wantedY / sy);
    return o.SetDisplayInfo(d);
}
bool GlobalAnchor(RE::GFxMovieView* movie, RE::GFxValue& o,
    double localX, double localY, double targetX, double targetY) {
    RE::GFxValue parent;
    double ax, ay;
    if (!o.GetMember("_parent", &parent) || !parent.IsObject() ||
        !GlobalPoint(movie, o, localX, localY, ax, ay)) return false;
    auto a = Point(movie, ax, ay), t = Point(movie, targetX, targetY);
    if (!parent.Invoke("globalToLocal", nullptr, &a, 1) ||
        !parent.Invoke("globalToLocal", nullptr, &t, 1)) return false;
    double x1, y1, x2, y2;
    if (!Number(a, "x", x1) || !Number(a, "y", y1) ||
        !Number(t, "x", x2) || !Number(t, "y", y2)) return false;
    RE::GFxValue::DisplayInfo d;
    if (!o.GetDisplayInfo(&d)) return false;
    d.SetPosition(d.GetX() + x2 - x1, d.GetY() + y2 - y1);
    return o.SetDisplayInfo(d);
}
struct Stage {
    double scale, x, y;
    explicit Stage(RE::GFxMovieView* movie) {
        const auto r = movie->GetVisibleFrameRect();
        const double w = r.right - r.left, h = r.bottom - r.top;
        scale = std::min(w / 1920., h / 1080.);
        if (!(scale > 0)) scale = 2. / 3.;
        x = r.left + (w - 1920. * scale) / 2.;
        y = r.top + (h - 1080. * scale) / 2.;
    }
    double X(double v) const { return x + v * scale; }
    double Y(double v) const { return y + v * scale; }
};

void HideMember(RE::GFxValue& o, const char* name);

bool PathMember(const RE::GFxValue& base, const char* path, RE::GFxValue& result) {
    result = base;
    std::istringstream parts(path);
    std::string name;
    while (std::getline(parts, name, '.')) {
        RE::GFxValue next;
        if (!result.IsObject() || !result.GetMember(name.c_str(), &next)) return false;
        result = next;
    }
    return true;
}

bool BoolMember(const RE::GFxValue& object, const char* name) {
    RE::GFxValue v;
    return object.IsObject() && object.GetMember(name, &v) && v.IsBool() && v.GetBool();
}
// Enemy/boss repainting remains disabled, matching the working CTD hotfix.

// Resource values are captured from actor values on the game thread. Do not
// traverse TrueHUD's private Scaleform movie: it can contain managed objects
// whose backing interface is absent during a new game or a loading transition,
// even when the menu and uiMovie pointers are non-null (0.4.10 startup CTD).
// The existing frontend animates the drain when Resource::native is false.

void ReadNativeShout(RE::GFxMovieView* movie, Snapshot& s) {
    if (s.shoutSeconds <= .05) { s.shoutFraction = 0; return; }
    RE::GFxValue meter, clip;
    double empty = 0, full = 0, frame = 0;
    if (movie->GetVariable(&meter, "HUDMovieBaseInstance.ShoutMeter_mc") &&
        Number(meter, "MeterEmtpy", empty) && Number(meter, "MeterFull", full) &&
        meter.GetMember("ProgressClip", &clip) && Number(clip, "_currentframe", frame) &&
        full != empty && frame >= std::min(empty, full) && frame <= std::max(empty, full))
        s.shoutFraction = std::clamp(1. - (frame - empty) / (full - empty), 0., 1.);
}

void HideMember(RE::GFxValue& o, const char* name) {
    RE::GFxValue member;
    if (o.GetMember(name, &member) && member.IsDisplayObject()) SetBool(member, "_visible", false);
}

void RestoreNativeCompassAlpha(RE::GFxValue& compass) {
    // Release only our old circular replacement's hold, if it still exists.
    // Never force a visible/alpha value on an unheld native or CNO component.
    if (!BoolMember(compass,"_ouroboros045Held")) return;
    double alpha=100.;
    Number(compass,"_ouroboros045Alpha",alpha);
    SetNumber(compass,"_alpha",std::clamp(alpha,0.,100.));
    SetBool(compass,"_ouroboros045Held",false);
}

struct CompassState { bool ready=false, visible=false, themed=false; };

unsigned CompassMaterial20() {
    return 2u; // Silver only
}

void TintStaticCompassFrame(RE::GFxValue& frame) {
    RE::GRenderer::Cxform colour;
    if (!frame.GetCxform(&colour)) return;
    using C=RE::GRenderer::Cxform;
    // These three RGB multipliers affect only the named, decorative static
    // frame. Preserve both alpha terms, all marker colours and their parents.
    const auto material=CompassMaterial20();
    colour.matrix[C::kR][C::kMult]=material==2?.62f:material==1?.56f:.56f;
    colour.matrix[C::kG][C::kMult]=material==2?.65f:material==1?.53f:.21f;
    colour.matrix[C::kB][C::kMult]=material==2?.67f:material==1?.54f:.29f;
    for (auto channel : {C::kR,C::kG,C::kB}) colour.matrix[channel][C::kAdd]=0.f;
    frame.SetCxform(colour);
}

bool DrawOuroborosCompassFrame(RE::GFxValue& layer,const OuroborosNativeCompass::Bounds& bounds) {
    const auto paths=OuroborosNativeCompass::Ornament(bounds);
    const auto plates=OuroborosNativeCompass::Backplates(bounds);
    if (!OuroborosNativeCompass::Valid(bounds) || !layer.Invoke("clear",nullptr)) return false;
    if (paths.empty()) return true; // R79 uses the texture braid without a second bevel box.
    // A narrow dark metal body and offset bevel carry the actual engraved
    // journal material. There is no filled backdrop across the marker strip.
    if (!layer.Invoke("lineStyle",nullptr)) return false;
    for (const auto& path:plates) {
        std::array<RE::GFxValue,2> fill{
            RE::GFxValue(static_cast<double>(OuroborosNativeCompass::BaseColour(CompassMaterial20()))),
            RE::GFxValue(OuroborosNativeCompass::kBaseAlpha)};
        if (!layer.Invoke("beginFill",nullptr,fill.data(),2)) return false;
        bool first=true;
        for (const auto& p:path) {
            std::array<RE::GFxValue,2> point{RE::GFxValue(p.x),RE::GFxValue(p.y)};
            if (!layer.Invoke(first?"moveTo":"lineTo",nullptr,point.data(),2)) return false;
            first=false;
        }
        if (!layer.Invoke("endFill",nullptr)) return false;
    }
    for (const auto ink:OuroborosNativeCompass::MetalInks(CompassMaterial20())) {
        std::array<RE::GFxValue,3> style{RE::GFxValue(ink.width),
            RE::GFxValue(static_cast<double>(ink.colour)),RE::GFxValue(ink.alpha)};
        if (!layer.Invoke("lineStyle",nullptr,style.data(),3)) return false;
        for (const auto& path:paths) {
            bool first=true;
            for (const auto& p:path) {
                std::array<RE::GFxValue,2> point{RE::GFxValue(p.x),RE::GFxValue(p.y+ink.offsetY)};
                if (!layer.Invoke(first?"moveTo":"lineTo",nullptr,point.data(),2)) return false;
                first=false;
            }
        }
    }
    return true;
}

bool MountOuroborosCompassArt(RE::GFxValue& layer,const OuroborosNativeCompass::Artwork& piece) {
    // Only our private wrapper keeps state. loadMovie can replace the inner
    // clip, so reacquire that child on the next UI update before inspecting it.
    RE::GFxValue holder,art;
    const auto name="__OuroborosPart"+std::to_string(piece.id);
    if ((!layer.GetMember(name.c_str(),&holder) || !holder.IsDisplayObject()) &&
        !layer.CreateEmptyMovieClip(&holder,name.c_str(),static_cast<std::int32_t>(piece.id+1))) return false;
    SetBool(holder,"enabled",false);SetBool(holder,"tabEnabled",false);
    SetNumber(holder,"_x",piece.x);SetNumber(holder,"_y",piece.y);
    SetNumber(holder,"_rotation",piece.rotation);
    if (BoolMember(holder,"__cr22Failed")) { SetBool(holder,"_visible",false);return true; }
    if (!holder.GetMember("art",&art) || !art.IsDisplayObject()) {
        if (!holder.CreateEmptyMovieClip(&art,"art",1)) return false;
    }
    if (!BoolMember(holder,"__cr22Requested")) {
        SetBool(holder,"_visible",false);
        SetBool(holder,"__cr22Requested",true);
        RE::GFxValue source(piece.asset);
        if (!art.Invoke("loadMovie",nullptr,&source,1)) SetBool(holder,"__cr22Failed",true);
        return false;
    }
    if (!BoolMember(holder,"__cr22Ready")) {
        double checks=0.;Number(holder,"__cr22Checks",checks);
        if (checks>=OuroborosNativeCompass::kMaxArtChecks) {
            SetBool(holder,"__cr22Failed",true);SetBool(holder,"_visible",false);return true;
        }
        SetNumber(holder,"__cr22Checks",checks+1.);
        Bounds measured;
        if (!GetBounds(art,art,measured) ||
            std::abs(measured.right-measured.left-piece.nativeWidth)>.25 ||
            std::abs(measured.bottom-measured.top-piece.nativeHeight)>.25) return false;
        SetBool(holder,"__cr22Ready",true);
    }
    SetNumber(art,"_xscale",piece.width/piece.nativeWidth*100.);
    SetNumber(art,"_yscale",piece.height/piece.nativeHeight*100.);
    SetBool(art,"enabled",false);SetBool(art,"tabEnabled",false);
    SetBool(holder,"_visible",true);
    return true;
}

bool LayoutOuroborosCompassArt(RE::GFxValue& layer,const OuroborosNativeCompass::Bounds& bounds) {
    const auto pieces=OuroborosNativeCompass::Materials(bounds);
    if (pieces.empty()) return false;
    bool settled=true;
    for (const auto& piece:pieces) if (!MountOuroborosCompassArt(layer,piece)) settled=false;
    double previous=0.;Number(layer,"__cr22TileCount",previous);
    const auto count=static_cast<unsigned>(pieces.size());
    for (unsigned i=count;i<static_cast<unsigned>(std::clamp(previous,0.,48.));++i) {
        RE::GFxValue extra;
        const auto name="__OuroborosPart"+std::to_string(i);
        if (layer.GetMember(name.c_str(),&extra) && extra.IsDisplayObject()) SetBool(extra,"_visible",false);
    }
    SetNumber(layer,"__cr22TileCount",static_cast<double>(count));
    return settled;
}

CompassState LayoutCompass(RE::GFxMovieView* movie,bool show) {
    CompassState state;
    RE::GFxValue holder,source,layer,oldLayer;
    if (!movie->GetVariable(&holder,"HUDMovieBaseInstance.CompassShoutMeterHolder") ||
        !holder.IsDisplayObject()) return state;
    if (holder.GetMember("_Ouroboros0412Navigation",&oldLayer) && oldLayer.IsDisplayObject())
        SetBool(oldLayer,"_visible",false);
    // Reacquire the actual patched component on every UI update. Infinity UI
    // can replace this MovieClip after HUD creation; no GFx handle is retained.
    if (!holder.GetMember("Compass",&source) || !source.IsDisplayObject()) return state;
    if (source.GetMember("_OuroborosCrimsonFrame21",&oldLayer) && oldLayer.IsDisplayObject())
        SetBool(oldLayer,"_visible",false);
    source.GetMember("__OuroborosCompassFrame22",&layer);
    auto hide=[&] { if (layer.IsDisplayObject()) SetBool(layer,"_visible",false); };
    if (!show) { hide();return state; }
    RestoreNativeCompassAlpha(source);
    RE::GFxValue direction;
    RE::GFxValue::DisplayInfo sourceInfo,holderInfo,directionInfo;
    if (!source.GetDisplayInfo(&sourceInfo) || !holder.GetDisplayInfo(&holderInfo) ||
        !source.GetMember("DirectionRect",&direction) || !direction.IsDisplayObject() ||
        !direction.GetDisplayInfo(&directionInfo)) { hide();return state; }
    state.ready=true;
    state.visible=sourceInfo.GetVisible() && sourceInfo.GetAlpha()>0. &&
        holderInfo.GetVisible() && holderInfo.GetAlpha()>0. &&
        directionInfo.GetVisible() && directionInfo.GetAlpha()>0.;
    if (!cfg.themeCompass) { hide();return state; }

    Bounds bounds;
    bool foundBounds=false,hasStaticFrame=false,visibleStaticFrame=false;
    double frameAlpha=100.;
    // Official vanilla/CNO static frame children only. Marker and focused
    // label bounds expand dynamically and must never size this decoration.
    for (const char* name : {"CompassFrame","CompassFrameAlt"}) {
        RE::GFxValue frame;
        RE::GFxValue::DisplayInfo info;
        if (!source.GetMember(name,&frame) || !frame.IsDisplayObject() || !frame.GetDisplayInfo(&info)) continue;
        hasStaticFrame=true;
        if (!info.GetVisible()) continue;
        visibleStaticFrame=true;
        TintStaticCompassFrame(frame);
        Bounds candidate;
        if (!foundBounds && GetBounds(frame,source,candidate) &&
            OuroborosNativeCompass::Valid({candidate.left,candidate.top,candidate.right,candidate.bottom})) {
            bounds=candidate;frameAlpha=info.GetAlpha();foundBounds=true;
        }
    }
    // A custom skin may expose only the stable mask. Its shape is never changed.
    if (!hasStaticFrame) {
        RE::GFxValue mask;
        if (source.GetMember("CompassMask_mc",&mask) && mask.IsDisplayObject() &&
            GetBounds(mask,source,bounds) &&
            OuroborosNativeCompass::Valid({bounds.left,bounds.top,bounds.right,bounds.bottom})) foundBounds=true;
    }
    if (!foundBounds || (hasStaticFrame && !visibleStaticFrame)) { hide();return state; }
    if (!layer.IsDisplayObject() && !source.CreateEmptyMovieClip(&layer,"__OuroborosCompassFrame22")) return state;
    SetBool(layer,"_visible",false);
    double l=0,t=0,r=0,b=0;
    const bool same=BoolMember(layer,"_ouroboros22Drawn") &&
        Number(layer,"_ouroboros22L",l) && Number(layer,"_ouroboros22T",t) &&
        Number(layer,"_ouroboros22R",r) && Number(layer,"_ouroboros22B",b) &&
        l==bounds.left && t==bounds.top && r==bounds.right && b==bounds.bottom;
    if (!same) {
        if (!DrawOuroborosCompassFrame(layer,{bounds.left,bounds.top,bounds.right,bounds.bottom})) return state;
        SetNumber(layer,"_ouroboros22L",bounds.left);SetNumber(layer,"_ouroboros22T",bounds.top);
        SetNumber(layer,"_ouroboros22R",bounds.right);SetNumber(layer,"_ouroboros22B",bounds.bottom);
        SetBool(layer,"_ouroboros22Drawn",true);
        SetBool(layer,"__cr22ArtSettled",false);
    }
    if (!BoolMember(layer,"__cr22ArtSettled"))
        SetBool(layer,"__cr22ArtSettled",LayoutOuroborosCompassArt(layer,{bounds.left,bounds.top,bounds.right,bounds.bottom}));
    SetBool(layer,"enabled",false);SetBool(layer,"tabEnabled",false);
    SetNumber(layer,"_alpha",OuroborosNativeCompass::FrameAlpha(frameAlpha,directionInfo.GetAlpha()));
    SetBool(layer,"_visible",state.visible);
    state.themed=true;
    static bool logged=false;
    if (!logged) {
        logger::info("Ouroboros Crimson engraved compass decoration installed; vanilla/Infinity UI/CNO markers and focus remain native");
        logged=true;
    }
    return state;
}

OuroborosHUDReveal::Clock hudReveal;
std::int64_t WallMS(){return std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::system_clock::now().time_since_epoch()).count();}
int HUDMorphDuration(){
    const int fog=FUI::OuroborosFogSettings::DurationMs();
    return fog ? (std::min)(5000,(fog*7+1)/2) : 900;
}
// The movie is confined to the native HUD. Its children's visibility and
// gameplay-controlled alpha keep operating underneath this entrance fade.
void FadeHUDMovie(RE::GFxValue& root,double phase){
    RE::GFxValue::DisplayInfo display;
    if(!root.GetDisplayInfo(&display))return;
    RE::GFxValue original,last;
    double alpha=display.GetAlpha();
    if(root.GetMember("__OuroborosFadeBase",&original) && original.IsNumber() &&
       root.GetMember("__OuroborosFadeLast",&last) && last.IsNumber() &&
       std::abs(alpha-last.GetNumber())<.25)alpha=original.GetNumber();
    if(phase>=1.){
        if(!original.IsNumber())return;
        root.DeleteMember("__OuroborosFadeBase");root.DeleteMember("__OuroborosFadeLast");
    }else root.SetMember("__OuroborosFadeBase",RE::GFxValue(alpha));
    display.SetAlpha(alpha*(phase*phase*(3.-2.*phase)));
    root.SetDisplayInfo(display);
    if(phase<1. && root.GetDisplayInfo(&display))root.SetMember("__OuroborosFadeLast",RE::GFxValue(display.GetAlpha()));
}
void ApplyHUDMorph(RE::GFxMovieView* movie){
    if(!movie || !ready)return;
    const auto clock=hudReveal.Read();
    static std::uint64_t completed=0;
    const auto duration=HUDMorphDuration();
    const double phase=(!inGame || loading)?0.:duration==0?1.:hudReveal.Progress(WallMS(),duration);
    if(phase>=1 && completed==clock.generation)return; // no idle mask/GFx work
    RE::GFxValue root;
    if(!movie->GetVariable(&root,"_root") || !root.IsObject())return;
    if(!FUI::OuroborosFogSettings::Enabled()){
        // If gameplay packets are blocked (for example by another focused
        // Prisma view), leave native HUD ownership with the game until shown.
        const bool waitingForView=!clock.start && !viewShown;
        FadeHUDMovie(root,(!inGame || loading || waitingForView)?1.:phase);
        if(phase>=1)completed=clock.generation;
        return;
    }
    root.SetMember("__OuroborosHUDProgress",RE::GFxValue(phase));
    RE::GFxValue value(phase);
    if(root.Invoke("__OuroborosHUDMorph",nullptr,&value,1) && phase>=1)completed=clock.generation;
}

void HideReplacedIndicators(RE::GFxMovieView* movie) {
    RE::GFxValue root, holder;
    if (!movie->GetVariable(&root, "HUDMovieBaseInstance") || !root.IsObject()) return;
    HideMember(root, "Health"); HideMember(root, "Magica"); HideMember(root, "Stamina");
    if (root.GetMember("CompassShoutMeterHolder", &holder)) {
        HideMember(holder, "ShoutMeterInstance"); HideMember(holder, "ShoutWarningInstance");
    }
    if (cfg.extraIndicators) {
        HideMember(root, "BottomLeftLockInstance"); HideMember(root, "BottomRightLockInstance");
        HideMember(root, "ArrowInfoInstance");
    }
}

// Native HUD animation/message handlers can re-enable their meters between
// 33 ms polls, including while a pause menu is opening. Apply the replacement
// policy immediately after those native writes, on the same UI thread and
// current movie. No input processing, menu flags or retained GFx handles.
struct NativeHUDVisibility {
    static void Suppress(RE::HUDMenu* menu) {
        if (!menu || !menu->uiMovie || !ready || !inGame || loading) return;
        auto* ui = RE::UI::GetSingleton();
        if (!ui || ui->IsMenuOpen("Loading Menu") || ui->IsMenuOpen("Main Menu")) return;
        PerfScope timer(PerfStage::NativeSuppress);
        HideReplacedIndicators(menu->uiMovie.get());
    }
    static void Advance(RE::HUDMenu* menu, float interval, std::uint32_t time) {
        // Publish before native AdvanceMovie so a newly attached theme starts
        // closed, then mask any native/CNO children created by that frame.
        if(menu && menu->uiMovie)ApplyHUDMorph(menu->uiMovie.get());
        advance(menu, interval, time);
        Suppress(menu);
        if(menu && menu->uiMovie)ApplyHUDMorph(menu->uiMovie.get());
    }
    static RE::UI_MESSAGE_RESULTS Message(RE::HUDMenu* menu, RE::UIMessage& message) {
        const auto result = processMessage(menu, message);
        Suppress(menu);
        if(menu && menu->uiMovie)ApplyHUDMorph(menu->uiMovie.get());
        return result;
    }
    static void Install() {
        static bool installed = false;
        if (installed) return;
        REL::Relocation<std::uintptr_t> table{RE::VTABLE_HUDMenu[0]};
        advance = table.write_vfunc(0x05, Advance);
        processMessage = table.write_vfunc(0x04, Message);
        installed = true;
        logger::info("Native HUD replacement visibility: chained AdvanceMovie/ProcessMessage hooks installed");
    }
    static inline REL::Relocation<decltype(Advance)> advance;
    static inline REL::Relocation<decltype(Message)> processMessage;
};

void MoveSubtitles(RE::GFxMovieView* movie) {
    if (!cfg.moveSubtitles) return;
    RE::GFxValue sub;
    if (!movie->GetVariable(&sub, "HUDMovieBaseInstance.SubtitleTextHolder") || !sub.IsDisplayObject()) return;
    double x, y;
    if (!GlobalPoint(movie, sub, 0, 0, x, y)) return;
    const Stage stage(movie);
    GlobalAnchor(movie, sub, 0, 0, x, stage.Y(cfg.subtitleY));
}

void MoveNotifications(RE::GFxMovieView* movie) {
    if (!cfg.moveMessages) return;
    RE::GFxValue messages;
    if (!movie->GetVariable(&messages, "HUDMovieBaseInstance.MessagesBlock") || !messages.IsDisplayObject()) return;
    Bounds b;
    if (!GetBounds(messages, messages, b)) return;
    const Stage stage(movie);
    // Move the native queue as a whole; preserve every message, icon, scale,
    // fade and timer. Reapply after HUD locking/layout changes and resolutions.
    if (GlobalAnchor(movie, messages, b.right, b.bottom,
        stage.X(1920. - cfg.messagesRight), stage.Y(1080. - cfg.messagesBottom))) {
        static bool logged = false;
        if (!logged) { logger::info("Native notifications anchored bottom-right"); logged = true; }
    }
}

bool CanTouchScaleformNow() {
    auto ui = RE::UI::GetSingleton();
    if (!inGame || loading || !ui || ui->GameIsPaused()) return false;
    // Re-check the live UI state on the UI thread. The Snapshot is captured on
    // the game thread and can be one frame stale while MapMenu closes and the
    // loading screen opens during fast travel.
    for (const auto& entry : ui->menuMap) {
        if (!entry.second.menu || !ui->IsMenuOpen(entry.first)) continue;
        const std::string_view name = entry.first.c_str();
        if (OuroborosRules::BlocksMenu(name, entry.second.menu->menuFlags.underlying()))
            return false;
    }
    return true;
}

void HideViewImmediately() {
    // No renderer wait while holding this lock. Hide and InteropCall enqueue
    // work inside Prisma; the synchronous focus query lives on browserWorker.
    std::lock_guard lock(presentationMutex);
    wheelVisible = false; packetReset = true;
    latestPresentation.reset(); presentationAt = 0;
    const auto id = view.load();
    if (prisma && id && viewShown.exchange(false)) {
        prisma->Hide(id);
        const auto hidden = fmt::format("{{\"epoch\":{}}}", visibilityEpoch.load());
        prisma->InteropCall(id, "ouroborosHide", hidden.c_str());
    }
}
void UpdateUI(Snapshot s);
void QueueUIUpdate();
void MenuChanged(const RE::MenuOpenCloseEvent* event) {
    if (!event || event->menuName.empty()) return;
    const std::string_view name = event->menuName.c_str();
    if (name == "Loading Menu" || name == "Main Menu") {
        if(event->opening)hudReveal.Arm();
        auto* ui = RE::UI::GetSingleton();
        const auto other = name == "Loading Menu" ? "Main Menu" : "Loading Menu";
        loading = event->opening || (ui && ui->IsMenuOpen(other));
    }
    if (OuroborosRules::PassiveMenu(name) || name == "Fader Menu" || name == "Overlay Menu" || name == "Debug Text Menu") return;
    ++visibilityEpoch;
    HideViewImmediately();
    // Inventory can pause game tasks. Render its corner from the last safe
    // game snapshot; the live UI context is checked again by UpdateUI.
    QueueUIUpdate();
}

bool WheelAllowed(bool gamepad = false) {
    const bool enabled = gamepad ? cfg.gamepadPotionControls : cfg.wheelKeys;
    if (!enabled || !wheelVisible || !inGame || loading || NowMS()-lastVisibleAt.load()>600) return false;
    auto controls = RE::ControlMap::GetSingleton();
    auto player = RE::PlayerCharacter::GetSingleton();
    if (!controls || controls->textEntryCount>0 || !controls->IsMovementControlsEnabled() ||
        !player || player->IsDead()) return false;
    std::string menus, blockers;
    return OuroborosRules::ChooseSurface(CaptureContext(menus,blockers)) == OuroborosRules::Surface::Gameplay;
}

bool MatchesFallbackResourcePotion(const RE::AlchemyItem* potion, int slot) {
    using AV = RE::ActorValue;
    using Archetype = RE::EffectArchetype;
    using Flag = RE::EffectSetting::EffectSettingData::Flag;
    const AV target = slot == 0 ? AV::kHealth : slot == 1 ? AV::kStamina : AV::kMagicka;
    for (const auto* effect : potion->effects) {
        if (!effect || !effect->baseEffect) continue;
        const auto& data = effect->baseEffect->data;
        if (data.flags.any(Flag::kDetrimental)) continue;
        if ((data.archetype == Archetype::kValueModifier && data.primaryAV == target) ||
            (data.archetype == Archetype::kDualValueModifier && (data.primaryAV == target || data.secondaryAV == target)))
            return true;
    }
    return false;
}

void UseWheelPotion(int slot, std::uint64_t epoch, RE::FormID selectedID, bool gamepad = false) {
    if (epoch != visibilityEpoch.load() || !WheelAllowed(gamepad)) return;
    auto* player = RE::PlayerCharacter::GetSingleton();
    auto* equip = RE::ActorEquipManager::GetSingleton();
    if (!player || !equip) return;
    RE::AlchemyItem* chosen = nullptr;
    bool chosenFavourite = false;
    RE::FormID wanted = 0;
    if (slot >= 3) {
        if (slot >= 3+cfg.extraPotionSlots) return;
        wanted = selectedID;
        if (!wanted) { RE::DebugNotification("Favourite a potion to assign this socket."); return; }
    }
    auto inventory = player->GetInventory([](RE::TESBoundObject& object) { return object.Is(RE::FormType::AlchemyItem); });
    for (auto& [object, data] : inventory) {
        auto* potion = object->As<RE::AlchemyItem>();
        auto* entry = data.second.get();
        if (!potion || !entry || data.first<=0 || potion->IsFood() || potion->IsPoison()) continue;
        if (slot>=3) { if (potion->GetFormID()==wanted) { chosen=potion;break; } continue; }
        if (flasks) { if (flasks->GetFlaskInfo(potion).first != slot) continue; }
        else if (!MatchesFallbackResourcePotion(potion, slot)) continue;
        const bool favourite=entry->IsFavorited();
        if (!chosen || (favourite&&!chosenFavourite) || (favourite==chosenFavourite&&potion->GetFormID()<chosen->GetFormID())) {
            chosen=potion;chosenFavourite=favourite;
        }
    }
    if (!chosen) { RE::DebugNotification("No potion available in this socket."); return; }
    if (flasks) {
        const auto info=flasks->GetFlaskInfo(chosen);
        const auto settings = info.first>=0&&info.first<=3 ?
            flasks->GetFlaskSettings(static_cast<TrueFlasksAPI::FlaskType>(info.first)) : std::nullopt;
        if (info.second && settings && settings->enable && settings->player &&
            flasks->GetCurrentSlots(player,static_cast<TrueFlasksAPI::FlaskType>(info.first))<=0) {
            RE::DebugNotification("That flask is still recharging.");return;
        }
    }
    // Go through Skyrim's normal equip/consume path. TrueFlasks owns charges,
    // cooldowns and effects; never apply magic or debit a charge twice.
    equip->EquipObject(player,chosen,nullptr,1,nullptr,true,false,true,false);
    potionDirty=true;
}

class WheelInputSink final : public RE::BSTEventSink<RE::InputEvent*> {
    OuroborosWheel::Keys keys;
    OuroborosWheel::GamepadFlaskKeys gamepadKeys;
public:
    RE::BSEventNotifyControl ProcessEvent(RE::InputEvent* const* events, RE::BSTEventSource<RE::InputEvent*>*) override {
        if (!events) return RE::BSEventNotifyControl::kContinue;
        const bool keyboardAllowed = WheelAllowed(false);
        const bool gamepadAllowed = WheelAllowed(true);
        for (auto* event=*events;event;event=event->next) {
            auto* button=event->AsButtonEvent();
            if (!button) continue;
            bool consume = false;
            if (button->device==RE::INPUT_DEVICE::kKeyboard) {
                const auto decision=keys.Process(button->GetIDCode(),button->IsDown(),button->IsUp(),keyboardAllowed,
                    cfg.previousKey,cfg.nextKey,cfg.useKey);
                if (decision.action==OuroborosWheel::Action::Previous) --wheelStep;
                if (decision.action==OuroborosWheel::Action::Next) ++wheelStep;
                if (decision.action==OuroborosWheel::Action::Use) {
                    const auto epoch=visibilityEpoch.load();
                    const int slot=OuroborosWheel::Slot(wheelStep.load(),3+cfg.extraPotionSlots);
                    RE::FormID selectedID=0;
                    if (slot>=3) { std::lock_guard lock(snapshotMutex);selectedID=lastSnapshot.extraPotions[slot-3].id; }
                    SKSE::GetTaskInterface()->AddTask([slot,epoch,selectedID] { UseWheelPotion(slot,epoch,selectedID,false); });
                }
                consume = decision.consume;
            } else if (button->device==RE::INPUT_DEVICE::kGamepad) {
                using K=RE::BSWin32GamepadDevice::Keys;
                const auto decision=gamepadKeys.Process(button->GetIDCode(),button->IsDown(),button->IsUp(),gamepadAllowed,
                    K::kDown, K::kX);
                if (decision.action==OuroborosWheel::GamepadAction::NextPotion) {
                    ++gamepadFlaskStep;
                    promptDevice = 1;
                }
                if (decision.action==OuroborosWheel::GamepadAction::UsePotion) {
                    const auto epoch=visibilityEpoch.load();
                    const int slot=OuroborosWheel::FlaskTypeForStep(gamepadFlaskStep.load());
                    promptDevice = 1;
                    SKSE::GetTaskInterface()->AddTask([slot,epoch] { UseWheelPotion(slot,epoch,0,true); });
                }
                consume = decision.consume;
            }
            if (consume) {
                button->userEvent=RE::BSFixedString();button->idCode=0xFF;
                button->value=0;button->heldDownSecs=0;
            }
        }
        return RE::BSEventNotifyControl::kContinue; // preserve every unrelated input
    }
} wheelInput;
void InstallWheelInput() {
    auto* input=RE::BSInputDeviceManager::GetSingleton();
    if (!input || (!cfg.wheelKeys && !cfg.gamepadPotionControls)) return;
    input->AddEventSink(&wheelInput);
    RE::BSSpinLockGuard lock(input->lock);
    if (!input->notifying) {
        const auto it=std::find(input->sinks.begin(),input->sinks.end(),&wheelInput);
        if (it!=input->sinks.end()) std::rotate(input->sinks.begin(),it,it+1);
    }
}

class PromptInputSink final : public RE::BSTEventSink<RE::InputEvent*> {
public:
    RE::BSEventNotifyControl ProcessEvent(RE::InputEvent* const* events, RE::BSTEventSource<RE::InputEvent*>*) override {
        if (!events) return RE::BSEventNotifyControl::kContinue;
        for (auto* event=*events;event;event=event->next) {
            if (auto* button=event->AsButtonEvent();button && button->IsDown()) {
                if (button->device==RE::INPUT_DEVICE::kGamepad) promptDevice=1;
                else if (button->device==RE::INPUT_DEVICE::kKeyboard || button->device==RE::INPUT_DEVICE::kMouse) promptDevice=0;
            } else if (event->GetEventType()==RE::INPUT_EVENT_TYPE::kThumbstick) {
                const auto* stick=static_cast<const RE::ThumbstickEvent*>(event);
                // Ignore neutral packets and ordinary analogue-stick drift.
                if (stick->xValue*stick->xValue+stick->yValue*stick->yValue>.1225f) promptDevice=1;
            } else if (event->GetEventType()==RE::INPUT_EVENT_TYPE::kMouseMove) {
                const auto* mouse=static_cast<const RE::MouseMoveEvent*>(event);
                // A one-count sensor twitch should not flicker controller labels.
                if (std::fabs(static_cast<float>(mouse->mouseInputX))>1 ||
                    std::fabs(static_cast<float>(mouse->mouseInputY))>1) promptDevice=0;
            }
        }
        return RE::BSEventNotifyControl::kContinue;
    }
} promptInput;

bool PromptGamepad() {
    const int device=promptDevice.load();
    if (device>=0) return device==1;
    auto* input=RE::BSInputDeviceManager::GetSingleton();
    return input && input->IsGamepadEnabled();
}

std::string GamepadPrompt(std::uint32_t code) {
    using K=RE::BSWin32GamepadDevice::Keys;
    static constexpr struct { std::uint32_t code; const char* label; } names[]={
        {K::kA,"A"},{K::kB,"B"},{K::kX,"X"},{K::kY,"Y"},
        {K::kLeftShoulder,"LB"},{K::kRightShoulder,"RB"},
        {K::kLeftTrigger,"LT"},{K::kRightTrigger,"RT"},
        {K::kLeftThumb,"LS"},{K::kRightThumb,"RS"},
        {K::kBack,"Back"},{K::kStart,"Start"},
        {K::kUp,"D-Up"},{K::kDown,"D-Down"},{K::kLeft,"D-Left"},{K::kRight,"D-Right"}
    };
    for (const auto& entry:names) if (entry.code==code) return entry.label;
    return {}; // An unbound/unknown action must not advertise an invented key.
}

std::string KeyboardPrompt(std::uint32_t code) {
    if (code==0 || code==0xFF || code==0xFFFFFFFF || code>254) return {};
    wchar_t name[64]{};
    const LONG scan=(static_cast<LONG>(code&0x7F)<<16) | ((code&0x80)?(1L<<24):0);
    const int length=GetKeyNameTextW(scan,name,static_cast<int>(std::size(name)));
    if (length<=0) return {};
    const int bytes=WideCharToMultiByte(CP_UTF8,0,name,length,nullptr,0,nullptr,nullptr);
    if (bytes<=0) return {};
    std::string result(static_cast<std::size_t>(bytes),'\0');
    WideCharToMultiByte(CP_UTF8,0,name,length,result.data(),bytes,nullptr,nullptr);
    return result;
}

std::string MappedPrompt(const RE::BSFixedString& action,bool pad) {
    auto* controls=RE::ControlMap::GetSingleton();
    if (!controls || action.empty()) return {};
    const auto code=controls->GetMappedKey(action.c_str(),pad?RE::INPUT_DEVICE::kGamepad:RE::INPUT_DEVICE::kKeyboard,
                                         RE::ControlMap::InputContextID::kGameplay);
    if (pad) return GamepadPrompt(code);
    if (const auto key=KeyboardPrompt(code);!key.empty()) return key;
    const auto mouse=controls->GetMappedKey(action.c_str(),RE::INPUT_DEVICE::kMouse,RE::ControlMap::InputContextID::kGameplay);
    switch(mouse) {
        case 0:return "LMB";case 1:return "RMB";case 2:return "MMB";
        case 3:return "Mouse4";case 4:return "Mouse5";
        case 8:return "WheelUp";case 9:return "WheelDown";
        default:return {};
    }
}

std::string InputPromptPacket() {
    const auto* events=RE::UserEvents::GetSingleton();
    if (!events || !RE::ControlMap::GetSingleton()) return "{}";
    const bool pad=PromptGamepad();
    static std::string cached;
    static bool cachedPad = false;
    static std::uint64_t cachedEpoch = 0;
    static std::int64_t nextRefresh = 0;
    const auto now = NowMS();
    const auto epoch = visibilityEpoch.load();
    if (!cached.empty() && cachedPad == pad && cachedEpoch == epoch && now < nextRefresh) return cached;
    std::ostringstream out;
    out << "{\"device\":\"" << (pad?"gamepad":"keyboard") << "\"";
    const auto add=[&](const char* key,const RE::BSFixedString& event) {
        out << ",\"" << key << "\":" << OuroborosPotions::JsonString(MappedPrompt(event,pad));
    };
    add("left",events->leftAttack);add("right",events->rightAttack);
    add("favorites",events->favorites);add("shout",events->shout);add("menu",events->tweenMenu);
    if (pad && cfg.gamepadPotionControls) {
        out << ",\"potionNext\":\"D-Down\",\"potionUse\":\"X\"";
    }
    const std::array<RE::BSFixedString,8> hotkeys={events->hotkey1,events->hotkey2,events->hotkey3,events->hotkey4,
                                                events->hotkey5,events->hotkey6,events->hotkey7,events->hotkey8};
    out << ",\"hotkeys\":[";
    for (std::size_t i=0;i<hotkeys.size();++i) {
        if (i) out << ',';
        out << OuroborosPotions::JsonString(MappedPrompt(hotkeys[i],pad));
    }
    out << "]}";
    cached = out.str(); cachedPad = pad; cachedEpoch = epoch; nextRefresh = now + 1000;
    return cached;
}

void OnDOM(PrismaView v) {
    view = v;
    prisma->SetOrder(v, 10);
    prisma->Hide(v);
    viewShown = false;
    ready = true;
    packetReset=true;
    logger::info("HUD document ready");
    // Browser acknowledges fully prepared gameplay artwork. Both renderers
    // then use this ONE wall-clock deadline, including the native quest list.
    prisma->RegisterJSListener(v,"ouroborosHUDRevealReady",[](const char* text){
        if(!text || !inGame || loading)return;
        std::string_view value(text);
        const bool reduced=value.ends_with(",reduce");if(reduced)value.remove_suffix(7);
        const auto comma=value.find(',');if(comma==value.npos)return;
        std::uint64_t token{};std::int64_t start{};
        const auto a=std::from_chars(value.data(),value.data()+comma,token);
        const auto b=std::from_chars(value.data()+comma+1,value.data()+value.size(),start);
        if(a.ec!=std::errc{} || a.ptr!=value.data()+comma || b.ec!=std::errc{} || b.ptr!=value.data()+value.size())return;
        if(hudReveal.Ready(token,start,WallMS(),reduced))packetReset=true;
    });
    if(cfg.performanceLog)prisma->RegisterJSListener(v,"ouroborosRenderPerformance",[](const char* report){
        if(report)logger::info("HUD liquid rendering: {}",std::string_view(report).substr(0,512));
    });
    prisma->Invoke(v,
        "JSON.stringify({client:window.OuroborosHUD&&window.OuroborosHUD.version,update:typeof window.ouroborosUpdate,hide:typeof window.ouroborosHide})",
        [](const char* result) { logger::info("HUD frontend: {}", result ? result : "(no script result)"); });
}

void UpdateUI(Snapshot s) {
    if (!prisma) return;
    if (!inGame) {
        HideViewImmediately();
        return;
    }
    if (!view || !prisma->IsValid(view)) {
        ready = false;
        view = prisma->CreateView("OuroborosHUD/index.html", OnDOM);
        logger::info("HUD CreateView: {}", view.load());
        if (view) { prisma->Hide(view); viewShown = false; }
        return;
    }
    if (!ready) return;
    if (packetReset.exchange(false)) lastPacket.clear();

    std::string menus, blockers;
    const auto context=CaptureContext(menus,blockers);
    s.surface=OuroborosRules::ChooseSurface(context);
    if (s.surface == OuroborosRules::Surface::Inventory) s.epoch = visibilityEpoch.load();
    if (s.epoch != visibilityEpoch.load()) return; // reject pre-menu gameplay snapshots
    s.paused=context.paused;
    s.resourcesVisible=OuroborosRules::ShowResources(s.surface,cfg.resourcesInGameplay);
    s.compassVisible=s.surface==OuroborosRules::Surface::Gameplay;
    s.show=s.resourcesVisible||s.compassVisible;
    if (!s.compassVisible) s.pickups.clear();
    const bool touchNative=s.surface==OuroborosRules::Surface::Gameplay && CanTouchScaleformNow();
    if (!touchNative && !loading && inGame) {
        // Only touch our own child of the current vanilla HUD in a stable menu.
        // Never probe native/TrueHUD movies during load or main-menu teardown.
        auto* currentUI=RE::UI::GetSingleton();
        auto currentHUD=currentUI?currentUI->GetMenu(RE::HUDMenu::MENU_NAME):nullptr;
        if (currentUI && !currentUI->IsMenuOpen("Loading Menu") && !currentUI->IsMenuOpen("Main Menu") && currentHUD && currentHUD->uiMovie) LayoutCompass(currentHUD->uiMovie.get(),false);
    }
    if (!s.show) {
        if (lastSurface!=OuroborosRules::Surface::Hidden || viewShown) HideViewImmediately();
        lastPacket.clear();lastSurface=OuroborosRules::Surface::Hidden;
        return;
    }
    if (!s.valuesReady) return; // wait for the first complete safe game capture

    const auto nativeStart = std::chrono::steady_clock::now();
    auto ui = RE::UI::GetSingleton();
    auto hud = ui ? ui->GetMenu(RE::HUDMenu::MENU_NAME) : nullptr;
    CompassState compassState;
    bool compassOK = false;
    if (touchNative && hud && hud->uiMovie) {
        RE::GFxValue base;
        if (hud->uiMovie->GetVariable(&base, "HUDMovieBaseInstance") && base.IsDisplayObject()) {
            RE::GFxValue::DisplayInfo d;
            if (s.surface == OuroborosRules::Surface::Gameplay && base.GetDisplayInfo(&d)) {
                bool suppressed = !d.GetVisible() || d.GetAlpha() <= 0;
                RE::GFxValue modes,mode;
                if (base.GetMember("HUDModes",&modes) && modes.IsArray() && modes.GetArraySize()>0 &&
                    modes.GetElement(modes.GetArraySize()-1,&mode) && mode.IsString())
                    suppressed |= !OuroborosRules::GameplayHUDMode(mode.GetString());
                if (!lastNativeHudSuppressed || *lastNativeHudSuppressed != suppressed) {
                    logger::info("Native HUD root: suppressed={} visible={} alpha={}", suppressed, d.GetVisible(), d.GetAlpha());
                    lastNativeHudSuppressed = suppressed;
                }
                if (suppressed) {
                    s.surface = OuroborosRules::Surface::Hidden;
                    s.show = s.resourcesVisible = s.compassVisible = false;
                }
            }
        }
        compassState = LayoutCompass(hud->uiMovie.get(),s.compassVisible);
        compassOK = compassState.ready;
        if (s.compassVisible) MoveSubtitles(hud->uiMovie.get());
        ReadNativeShout(hud->uiMovie.get(), s);
        MoveNotifications(hud->uiMovie.get());
    }
    perf[static_cast<std::size_t>(PerfStage::NativeUI)].Record(static_cast<std::uint64_t>(
        std::chrono::duration_cast<std::chrono::microseconds>(std::chrono::steady_clock::now() - nativeStart).count()));
    if (!s.show || s.epoch != visibilityEpoch.load()) {
        HideViewImmediately();lastPacket.clear();lastSurface=OuroborosRules::Surface::Hidden;return;
    }
    if (lastSurface != s.surface) {
        logger::info("HUD surface: {}", OuroborosRules::SurfaceName(s.surface));
        lastSurface = s.surface;
    }
    if (s.compassVisible && cfg.themeCompass && compassOK && !compassState.themed && !warnedCompass) {
        logger::warn("Static compass frame unavailable or hidden; native compass and CNO behavior retained");
        warnedCompass = true;
    }
    PerfScope serializeTimer(PerfStage::Serialize);
    const auto hudRevealState=hudReveal.Read();
    std::ostringstream j; j.imbue(std::locale::classic());
    j << std::fixed << std::setprecision(3);
    j << "{\"session\":" << session << ",\"epoch\":" << s.epoch << ",\"hour\":" << s.hour
      << ",\"surface\":\"" << OuroborosRules::SurfaceName(s.surface) << "\""
      << ",\"paused\":" << (s.paused ? "true" : "false")
      << ",\"liquidMotion\":{\"x\":" << s.liquidMotion.x << ",\"y\":" << s.liquidMotion.y << '}'
      << ",\"visibility\":{\"resources\":" << (s.resourcesVisible ? "true" : "false")
      << ",\"compass\":" << (s.compassVisible ? "true" : "false")
      << ",\"ammo\":" << (s.compassVisible && cfg.extraIndicators ? "true" : "false") << '}' 
      << ",\"hudReveal\":{\"generation\":" << hudRevealState.generation
      << ",\"start\":" << hudRevealState.start << ",\"duration\":" << HUDMorphDuration()
      << ",\"fog\":" << (FUI::OuroborosFogSettings::Enabled()?"true":"false")
      << '}'
      << ",\"nativeCompass\":" << (compassOK ? "true" : "false")
      << ",\"compassMarkerSize\":" << cfg.compassMarkerSize
      << ",\"navigationVisible\":" << (compassState.visible ? "true" : "false")
      << ",\"wheelStep\":" << wheelStep.load()
      << ",\"wheelKeys\":" << (cfg.wheelKeys ? "true" : "false")
      << ",\"gamepadFlasks\":" << (cfg.gamepadPotionControls ? "true" : "false")
      << ",\"selectedFlask\":" << OuroborosWheel::FlaskTypeForStep(gamepadFlaskStep.load())
      << ",\"input\":" << InputPromptPacket()
      << ",\"trueHUD\":false"
      << ",\"extras\":" << (cfg.extraIndicators ? "true" : "false")
      << ",\"shoutSeconds\":" << s.shoutSeconds << ",\"shoutFraction\":" << s.shoutFraction
      << ",\"ammo\":" << s.ammo << ",\"bolts\":" << (s.bolts ? "true" : "false")
      << ",\"charges\":[" << s.charges[0] << ',' << s.charges[1] << ']'
      << ",\"poisoned\":[" << (s.poisoned[0] ? "true" : "false") << ',' << (s.poisoned[1] ? "true" : "false") << ']'
      << ",\"hasFlasks\":" << (s.hasFlasks ? "true" : "false")
      << ",\"layout\":{\"hudX\":" << cfg.hudX << ",\"hudY\":" << cfg.hudY
      << ",\"hudBottom\":" << cfg.hudBottom
      << ",\"hudWidth\":" << cfg.hudWidth << ",\"compassWidth\":" << cfg.compassWidth
      << ",\"compassLeft\":" << cfg.compassLeft
      << ",\"compassBottom\":" << cfg.compassBottom << "},\"resources\":[";
    for (std::size_t i = 0; i < s.resources.size(); ++i) {
        if (i) j << ',';
        const auto& r = s.resources[i];
        j << "{\"value\":" << r.value << ",\"phantom\":" << r.phantom
          << ",\"penalty\":" << r.penalty << ",\"flash\":" << r.flash
          << ",\"current\":" << r.current << ",\"max\":" << r.max
          << ",\"native\":" << (r.native ? "true" : "false") << '}';
    }
    j << "],\"extraPotions\":[";
    for (std::size_t i=0;i<s.extraPotions.size();++i) {
        if(i) j << ',';
        const auto& p=s.extraPotions[i];
        j << "{\"id\":" << p.id << ",\"name\":" << OuroborosPotions::JsonString(p.name)
          << ",\"count\":" << p.count << ",\"capacity\":" << p.capacity << ",\"hotkey\":" << p.hotkey
          << ",\"sharedCooldown\":" << (p.sharedCooldown ? "true" : "false")
          << ",\"useSequence\":" << p.useSequence << '}';
    }
    j << "],\"pickups\":[";
    for (std::size_t i=0;i<s.pickups.size();++i) {
        if (i) j << ',';
        const auto& p=s.pickups[i];
        j << "{\"serial\":" << p.serial << ",\"name\":" << OuroborosPotions::JsonString(p.name)
          << ",\"kind\":" << OuroborosPotions::JsonString(p.kind) << ",\"count\":" << p.count << '}';
    }
    j << "],\"extraPotionSlots\":" << cfg.extraPotionSlots << ",\"flasks\":[";
    for (int i = 0; i < 4; ++i) {
        if (i) j << ',';
        const auto& f = s.flask[i];
        j << "{\"typeIndex\":" << i << ",\"count\":" << f.count
          << ",\"enabled\":" << (f.enabled ? "true" : "false")
          << ",\"max_slots\":" << f.capacity << ",\"percent\":" << f.progress << '}';
    }
    j << "]}";
    const auto packet = j.str();
    const auto images = OuroborosPotionModels::Packet();
    std::lock_guard presentLock(presentationMutex);
    if (s.epoch != visibilityEpoch.load() || loading || !inGame) return;
    presentationAt = NowMS();
    if (!latestPresentation || packet != lastPacket || images != latestPresentation->images) {
        if (latestPresentation && latestPresentation->revision > deliveredRevision.load()) ++frameCoalesced;
        auto next = std::make_shared<BrowserFrame>();
        next->packet = packet; next->images = images; next->epoch = s.epoch;
        next->revision = ++presentationRevision;
        next->wheel = s.compassVisible && compassOK && compassState.visible;
        latestPresentation = std::move(next); lastPacket = packet;
    }
}

void LogPerformance() {
    if (!cfg.performanceLog) return;
    constexpr const char* names[] = {"capture", "native-ui", "serialize", "browser-send", "focus-worker-wait", "native-suppress"};
    std::ostringstream text; text.imbue(std::locale::classic()); text << std::fixed << std::setprecision(3);
    for (std::size_t i = 0; i < perf.size(); ++i) {
        const auto count = perf[i].count.exchange(0);
        const auto total = perf[i].totalUS.exchange(0), maximum = perf[i].maxUS.exchange(0);
        text << names[i] << "=" << count << "/" << (count ? total / (1000. * count) : 0.) << "/" << maximum / 1000. << "ms ";
    }
    OuroborosPerformance::FocusSample sample;
    { std::lock_guard lock(focusMutex); sample = focusSample; }
    logger::info("HUD performance 10s [count/average/max]: {} focusAge={}ms coalesced(game/ui/browser)={}/{}/{} staleFocus={} staleFrames={}",
        text.str(), sample.at ? NowMS() - sample.at : -1, gameCoalesced.exchange(0), uiCoalesced.exchange(0),
        frameCoalesced.exchange(0), staleFocusBlocks.exchange(0), staleFrames.exchange(0));
}

void QueueUIUpdate() {
    if (uiPending.exchange(true)) { ++uiCoalesced; return; }
    SKSE::GetTaskInterface()->AddUITask([] {
        struct Release { ~Release() { uiPending = false; } } release;
        Snapshot s;
        { std::lock_guard lock(snapshotMutex); s = lastSnapshot; }
        UpdateUI(std::move(s));
    });
}

// SKSE has no shutdown message, and Prisma's public focus query has no cancel
// operation. A global jthread destructor must therefore never wait for that
// query while Windows is tearing down the DLLs under the loader lock.
//
// These handles have process lifetime, as do the installed native vtable/event
// hooks. Pin both modules before starting the workers so neither API nor worker
// code can disappear through FreeLibrary. At process exit Windows terminates
// the other threads before DLL_PROCESS_DETACH and reclaims their handles and
// this small allocation. No detach-time join or forced thread termination is
// performed here. Updating/unloading these hooked plugins requires a restart.
struct ProcessWorkers { std::jthread browser, poller; };
ProcessWorkers* processWorkers = nullptr;

bool PinWorkerModules() {
    HMODULE ownModule = nullptr, prismaModule = nullptr;
    if (!GetModuleHandleExW(GET_MODULE_HANDLE_EX_FLAG_FROM_ADDRESS | GET_MODULE_HANDLE_EX_FLAG_PIN,
            reinterpret_cast<LPCWSTR>(&prisma), &ownModule) ||
        !GetModuleHandleExW(GET_MODULE_HANDLE_EX_FLAG_PIN, L"PrismaUI.dll", &prismaModule)) {
        logger::error("Cannot retain HUD/Prisma modules for worker lifetime (Win32 {}); HUD worker disabled", GetLastError());
        return false;
    }
    return true;
}

void StartPolling() {
    if (processWorkers || !PinWorkerModules()) return;
    processWorkers = new ProcessWorkers;
    processWorkers->browser = std::jthread([](std::stop_token stop) {
        std::uint64_t sentRevision = 0;
        std::shared_ptr<const std::string> sentImages;
        std::string sentPacket;
        std::int64_t lastHeartbeat = 0;
        while (!stop.stop_requested()) {
            std::this_thread::sleep_for(33ms);
            if (!prisma || !inGame || loading || !ready || !view) continue;
            const auto epoch = visibilityEpoch.load();
            bool focused;
            {
                PerfScope timer(PerfStage::FocusWait);
                // Prisma's official implementation submits to its Ultralight
                // executor and future.get() waits. Never call this from an SKSE
                // game/UI task, event handler or Scaleform callback.
                focused = prisma->HasAnyActiveFocus();
            }
            {
                std::lock_guard lock(focusMutex);
                focusSample = {focused, NowMS(), epoch};
            }
            if (focused) { HideViewImmediately(); continue; }
            if (epoch != visibilityEpoch.load() || !inGame || loading) continue;
            // The focus query above is also an executor fence: the previous
            // batch's InteropCalls complete before this next batch is queued.
            // There is one worker and one latest-wins mailbox, not an unbounded
            // JS producer queue. All payloads are owned strings, no engine/GFx
            // objects or game APIs cross onto this thread.
            std::lock_guard lock(presentationMutex);
            const auto frame = latestPresentation;
            if (!frame || frame->epoch != visibilityEpoch.load() || !ready || loading || !inGame) continue;
            const auto now = NowMS();
            if (now - presentationAt.load() > OuroborosPerformance::kPresentationMaxAgeMS) { ++staleFrames; continue; }
            PerfScope sendTimer(PerfStage::BrowserSend);
            const auto id = view.load();
            if (frame->revision != sentRevision || !viewShown) {
                if (frame->images && (frame->images != sentImages || !viewShown)) {
                    prisma->InteropCall(id, "ouroborosPotionModelsUpdate", frame->images->c_str());
                    sentImages = frame->images;
                }
                if (frame->packet != sentPacket || !viewShown) {
                    prisma->InteropCall(id, "ouroborosUpdate", frame->packet.c_str());
                    sentPacket = frame->packet; lastHeartbeat = now;
                }
                sentRevision = frame->revision; deliveredRevision = sentRevision;
            }
            if (now - lastHeartbeat >= 200) {
                prisma->InteropCall(id, "ouroborosHeartbeat", "{}"); lastHeartbeat = now;
            }
            wheelVisible = frame->wheel; lastVisibleAt = now;
            if (!viewShown.exchange(true)) prisma->Show(id);
        }
    });
    processWorkers->poller = std::jthread([](std::stop_token stop) {
        std::int64_t nextLog = NowMS() + 10000;
        while (!stop.stop_requested()) {
            std::this_thread::sleep_for(33ms);
            if (NowMS() >= nextLog) { nextLog = NowMS() + 10000; LogPerformance(); }
            if (!prisma || !inGame || loading) continue;
            // Each SKSE lane has at most one task queued/running. A paused game
            // lane cannot hold the UI lane, the browser worker or a menu hide.
            if (!pending.exchange(true)) SKSE::GetTaskInterface()->AddTask([] {
                struct Release { ~Release() { pending = false; } } release;
                const Snapshot s = CaptureGameState();
                {
                    std::lock_guard lock(snapshotMutex);
                    if (s.valuesReady) lastSnapshot = s;
                    else {
                        // A paused inventory uses the last safe actor values.
                        // Hidden-menu captures must not overwrite those with
                        // default zero meters while the game lane is paused.
                        lastSnapshot.epoch = s.epoch;
                        lastSnapshot.surface = s.surface;
                        lastSnapshot.show = false;
                        lastSnapshot.paused = s.paused;
                    }
                }
            }); else ++gameCoalesced;
            QueueUIUpdate();
        }
    });
}

void OnMessage(SKSE::MessagingInterface::Message* m) {
    switch (m->type) {
    case SKSE::MessagingInterface::kPostLoad:
    case SKSE::MessagingInterface::kPostPostLoad:
        ReadConfig();
        break;
    case SKSE::MessagingInterface::kDataLoaded:
        prisma = PRISMA_UI_API::RequestPluginAPI<PRISMA_UI_API::IVPrismaUI1>();
        flasks = static_cast<TrueFlasksAPI::IVTrueFlasks1*>(
            TrueFlasksAPI::RequestPluginAPI(TrueFlasksAPI::InterfaceVersion::V1));
        OuroborosPotionModels::Initialize(flasks);
        ReadConfig();
        if (prisma) NativeHUDVisibility::Install();
        if (auto events = RE::ScriptEventSourceHolder::GetSingleton()) {
            events->AddEventSink<RE::TESEquipEvent>(&potionUseSink);
            events->AddEventSink<RE::TESContainerChangedEvent>(&potionUseSink);
        }
        if (auto ui = RE::UI::GetSingleton()) ui->AddEventSink<RE::MenuOpenCloseEvent>(&potionUseSink);
        InstallWheelInput();
        if (auto* input=RE::BSInputDeviceManager::GetSingleton()) input->AddEventSink(&promptInput);
        if (auto module = GetModuleHandleW(L"GridInventory.dll"))
            gridMenuQuery = reinterpret_cast<GridMenuQuery>(GetProcAddress(module, "OuroborosHUD_GetMenuStateV1"));
        logger::info("Resource bars: game actor values; TrueHUD Scaleform bridge removed (startup hotfix)");
        logger::info("GridInventory menu bridge: {}", gridMenuQuery != nullptr);
        if (!gridMenuQuery && GetModuleHandleW(L"GridInventory.dll"))
            logger::warn("Install the matching inventory compatibility DLL. Unknown Grid pages hide all HUD to avoid overlap.");
        if (auto data = RE::TESDataHandler::GetSingleton()) {
            survivalEnabled = data->LookupForm<RE::TESGlobal>(0x314A, "Update.esm");
            constexpr std::array<RE::FormID, 3> ids{0x2EDE, 0x2EE0, 0x2EDF};
            for (std::size_t i = 0; i < ids.size(); ++i)
                survivalPenalties[i] = data->LookupForm<RE::TESGlobal>(ids[i], "Update.esm");
        }
        logger::info("PrismaUI: {}; TrueFlasks API: {}", prisma != nullptr, flasks != nullptr);
        logger::info("ResourcesInGameplay={}; CompassWidth={}", cfg.resourcesInGameplay, cfg.compassWidth);
        if (prisma) StartPolling();
        else logger::error("PrismaUI V1 API missing; HUD disabled");
        break;
    case SKSE::MessagingInterface::kPreLoadGame:
        inGame = false; loading = true; ++visibilityEpoch;hudReveal.Arm();
        HideViewImmediately();
        shoutPeak = 0; potionSessionReset = true;
        OuroborosPotionModels::Reset();
        { std::lock_guard lock(pickupMutex);pendingPickups.clear(); }
        pickupQueue.Clear();
        break;
    case SKSE::MessagingInterface::kPostLoadGame:
        // Failed load notifications must not enable the HUD.
        if (!m->data) break;
        [[fallthrough]];
    case SKSE::MessagingInterface::kNewGame:
        OuroborosPotionModels::Reset();
        SKSE::GetTaskInterface()->AddUITask([] {
            potionSessionReset = true;
            lastPacket.clear();
            { std::lock_guard lock(snapshotMutex); lastSnapshot = {}; }
            ++session; ++visibilityEpoch; wheelStep=0;gamepadFlaskStep=0;hudReveal.Arm();
            warnedCompass = false; lastNativeHudSuppressed.reset(); inGame = true;
            auto* ui=RE::UI::GetSingleton();
            loading=ui && ui->IsMenuOpen("Loading Menu");
            logger::info("Game session ready: {}", session);
        });
        break;
    default: break;
    }
}
}

extern "C" __declspec(dllexport) constinit SKSE::PluginVersionData SKSEPlugin_Version = [] {
    SKSE::PluginVersionData data;
    data.PluginVersion(REL::Version(0, 4, 19, 0));
    data.PluginName("OuroborosHUD");
    data.AuthorName("Amanj");
    data.UsesAddressLibrary(true);
    data.UsesStructsPost629(true);
    data.CompatibleVersions({REL::Version(1, 6, 1170, 0)});
    return data;
}();

extern "C" __declspec(dllexport) bool SKSEPlugin_Query(const SKSE::QueryInterface* skse, SKSE::PluginInfo* info) {
    info->infoVersion = SKSE::PluginInfo::kVersion;
    info->name = "OuroborosHUD";
    info->version = 419;  // component 0.4.19 (legacy integer metadata)
    return !skse->IsEditor() && skse->RuntimeVersion() == REL::Version(1, 6, 1170, 0);
}
extern "C" __declspec(dllexport) bool SKSEPlugin_Load(const SKSE::LoadInterface* skse) {
    if (skse->IsEditor() || skse->RuntimeVersion() != REL::Version(1, 6, 1170, 0)) return false;
    SKSE::Init(skse);
    if (auto dir = SKSE::log::log_directory()) {
        *dir /= "OuroborosHUD.log";
        auto sink = std::make_shared<spdlog::sinks::basic_file_sink_mt>(dir->string(), true);
        auto log = std::make_shared<spdlog::logger>("OuroborosHUD", sink);
        spdlog::set_default_logger(log); spdlog::set_level(spdlog::level::info);
        spdlog::flush_on(spdlog::level::info);
    }
    logger::info("Ouroboros UI HUD 0.4.19 / Stability Candidate 3 / AE 1.6.1170 / source build");
    ReadConfig();
    if (!cfg.enabled) {
        logger::info("HUD disabled by Layout.Enabled=0: no HUD views, workers or hooks installed");
        return true;
    }
    return SKSE::GetMessagingInterface() && SKSE::GetMessagingInterface()->RegisterListener("SKSE", OnMessage);
}
