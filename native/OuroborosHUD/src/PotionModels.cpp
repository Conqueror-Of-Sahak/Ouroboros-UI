#include "PCH.h"
#include "PotionModels.h"
#include "TrueFlasksAPI.h"
#include "ExtraPotionRules.h"
#include "PerformanceRules.h"
#include <Windows.h>
#include <wincodec.h>
#include <wrl/client.h>
#include <cstring>

namespace OuroborosPotionModels {
namespace {
namespace API = OuroborosPotionImageAPI;
namespace Rules = OuroborosPotionModelRules;
using Microsoft::WRL::ComPtr;
TrueFlasksAPI::IVTrueFlasks1* flasks = nullptr;
API::RequestV1 request = nullptr;
API::CopyV1 copy = nullptr;
std::atomic_uint64_t generation{1};
std::atomic_bool dirty{true};
std::mutex eventMutex, packetMutex;
std::vector<Rules::Use> queuedUses;
std::shared_ptr<const std::string> packet;

// The following state is owned exclusively by the existing game task.
struct ImageSlot {
    std::uint32_t formID = 0, width = 0, height = 0;
    std::uint64_t token = 0;
    bool requested = false, encodeFailed = false;
    std::string name, source = "none", status = "unavailable", image;
};
std::array<ImageSlot, 3> slots;
std::array<std::optional<Rules::Candidate>, 3> consumed;
std::array<Rules::Charge, 3> oldCharges;
std::array<std::int64_t, 3> droppedAt{};
std::vector<Rules::Candidate> candidates, previousCandidates;
std::vector<Rules::Use> uses;
OuroborosPerformance::InventoryRefresh refresh;
std::uint64_t activeGeneration = 0, revision = 0;
std::int64_t nextImagePoll = 0;

std::int64_t NowMS() {
    return std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::steady_clock::now().time_since_epoch()).count();
}
std::string Base64(const unsigned char* bytes, std::size_t n) {
    constexpr char alphabet[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    std::string result; result.reserve((n + 2) / 3 * 4);
    for (std::size_t i = 0; i < n; i += 3) {
        unsigned value = static_cast<unsigned>(bytes[i]) << 16;
        if (i + 1 < n) value |= static_cast<unsigned>(bytes[i + 1]) << 8;
        if (i + 2 < n) value |= bytes[i + 2];
        result += alphabet[value >> 18]; result += alphabet[(value >> 12) & 63];
        result += i + 1 < n ? alphabet[(value >> 6) & 63] : '=';
        result += i + 2 < n ? alphabet[value & 63] : '=';
    }
    return result;
}
std::string EncodePNG(std::vector<std::uint8_t>& rgba, UINT width, UINT height) {
    // WIC's PNG encoder accepts BGRA reliably on the supported Windows target.
    // Only our owned copy is converted; straight alpha and model colors survive.
    for (std::size_t i = 0; i < rgba.size(); i += 4) std::swap(rgba[i], rgba[i + 2]);
    const HRESULT co = CoInitializeEx(nullptr, COINIT_MULTITHREADED);
    struct Uninit { bool call; ~Uninit() { if (call) CoUninitialize(); } } uninit{SUCCEEDED(co)};
    if (FAILED(co) && co != RPC_E_CHANGED_MODE) return {};
    ComPtr<IWICImagingFactory> factory;
    if (FAILED(CoCreateInstance(CLSID_WICImagingFactory, nullptr, CLSCTX_INPROC_SERVER, IID_PPV_ARGS(&factory)))) return {};
    ComPtr<IStream> stream;
    if (FAILED(CreateStreamOnHGlobal(nullptr, TRUE, &stream))) return {};
    ComPtr<IWICBitmapEncoder> encoder;
    ComPtr<IWICBitmapFrameEncode> frame;
    ComPtr<IPropertyBag2> properties;
    if (FAILED(factory->CreateEncoder(GUID_ContainerFormatPng, nullptr, &encoder)) ||
        FAILED(encoder->Initialize(stream.Get(), WICBitmapEncoderNoCache)) ||
        FAILED(encoder->CreateNewFrame(&frame, &properties)) || FAILED(frame->Initialize(properties.Get())) ||
        FAILED(frame->SetSize(width, height))) return {};
    WICPixelFormatGUID format = GUID_WICPixelFormat32bppBGRA;
    if (FAILED(frame->SetPixelFormat(&format)) || !IsEqualGUID(format, GUID_WICPixelFormat32bppBGRA) ||
        FAILED(frame->WritePixels(height, width * 4, static_cast<UINT>(rgba.size()), rgba.data())) ||
        FAILED(frame->Commit()) || FAILED(encoder->Commit())) return {};
    STATSTG stat{};
    if (FAILED(stream->Stat(&stat, STATFLAG_NONAME)) || stat.cbSize.HighPart ||
        !stat.cbSize.LowPart || stat.cbSize.LowPart > Rules::kMaxPNGBytes) return {};
    HGLOBAL memory{};
    if (FAILED(GetHGlobalFromStream(stream.Get(), &memory))) return {};
    const auto* bytes = static_cast<const unsigned char*>(GlobalLock(memory));
    if (!bytes) return {};
    struct Unlock { HGLOBAL memory; ~Unlock() { GlobalUnlock(memory); } } unlock{memory};
    return "data:image/png;base64," + Base64(bytes, stat.cbSize.LowPart);
}

std::string Serialize(std::uint64_t gen, std::uint64_t rev, const std::array<ImageSlot, 3>& values) {
    std::ostringstream out; out.imbue(std::locale::classic());
    out << "{\"generation\":\"" << gen << "\",\"revision\":" << rev << ",\"slots\":[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i) out << ',';
        const auto& slot = values[i];
        out << "{\"typeIndex\":" << i << ",\"formId\":" << slot.formID
            << ",\"name\":" << OuroborosPotions::JsonString(slot.name)
            << ",\"source\":\"" << slot.source << "\",\"status\":\"" << slot.status
            << "\",\"width\":" << slot.width << ",\"height\":" << slot.height
            << ",\"image\":" << OuroborosPotions::JsonString(slot.image) << '}';
    }
    out << "]}"; return out.str();
}
void Publish() {
    auto next = std::make_shared<const std::string>(Serialize(activeGeneration, ++revision, slots));
    std::lock_guard lock(packetMutex);
    if (generation.load() == activeGeneration) packet = std::move(next);
}
void ClearGameState(std::uint64_t gen) {
    activeGeneration = gen; revision = 0; slots = {}; consumed = {}; oldCharges = {}; droppedAt = {};
    candidates.clear(); previousCandidates.clear(); uses.clear(); refresh = {}; dirty = true; nextImagePoll = 0;
    if (request) for (std::uint32_t i = 0; i < API::kSlotCount; ++i) request(i, 0);
}
void ScanInventory(RE::PlayerCharacter* player) {
    previousCandidates = std::move(candidates); candidates.clear();
    if (!flasks || !player) return;
    auto inventory = player->GetInventory([](RE::TESBoundObject& object) { return object.Is(RE::FormType::AlchemyItem); });
    candidates.reserve(std::min(inventory.size(), Rules::kMaxCandidates));
    for (auto& [object, data] : inventory) {
        if (!object || data.first <= 0) continue;
        auto* potion = object->As<RE::AlchemyItem>();
        if (!potion || potion->IsFood() || potion->IsPoison()) continue;
        const auto info = flasks->GetFlaskInfo(potion);
        if (!info.second || info.first < 0 || info.first > 2) continue;
        Rules::Candidate candidate;
        candidate.id = potion->GetFormID(); candidate.type = info.first;
        candidate.favorite = data.second && data.second->IsFavorited();
        const char* name = potion->GetName(); candidate.name = name ? std::string(name).substr(0, 256) : "Potion";
        candidates.push_back(std::move(candidate));
        if (candidates.size() == Rules::kMaxCandidates) break;
    }
}
bool SetSource(std::uint32_t index, const std::optional<Rules::Candidate>& candidate, bool actualUse) {
    auto& slot = slots[index];
    const auto id = candidate ? candidate->id : 0;
    const std::string source = candidate ? (actualUse ? "consumed" : "representative") : "none";
    const std::string name = candidate ? candidate->name : "";
    bool changed = slot.formID != id || slot.source != source || slot.name != name;
    if (slot.formID != id) {
        if (request && slot.formID) request(index, 0);
        slot = {}; slot.formID = id;
        slot.status = id && request && copy ? "waiting" : "unavailable";
    }
    slot.source = source; slot.name = name;
    return changed;
}
bool PollImages() {
    bool changed = false, encoded = false;
    if (!request || !copy) return false;
    for (std::uint32_t i = 0; i < API::kSlotCount; ++i) {
        auto& slot = slots[i]; if (!slot.formID) continue;
        const auto oldStatus = slot.status;
        if (!slot.requested) {
            slot.token = request(i, slot.formID); slot.requested = true;
            if (!slot.token) slot.status = "unavailable";
        }
        if (slot.token) {
            API::InfoV1 info;
            if (!copy(i, slot.token, &info, nullptr, 0)) {
                // Revert/cache clear invalidates tokens. Re-request on a later
                // bounded poll; a failed same-token capture is never requeued.
                slot.token = 0; slot.requested = false; slot.encodeFailed = false;
                slot.image.clear(); slot.width = slot.height = 0; slot.status = "waiting"; changed = true;
            } else if (!Rules::Matches(info, slot.token, slot.formID)) {
                slot.status = "unavailable"; slot.encodeFailed = true;
                slot.image.clear(); slot.width = slot.height = 0;
            } else if (info.state == static_cast<std::uint32_t>(API::State::kReady)) {
                if (!Rules::ValidReady(info, slot.token, slot.formID, false)) {
                    slot.status = "unavailable"; slot.encodeFailed = true;
                    slot.image.clear(); slot.width = slot.height = 0;
                } else if (slot.image.empty() && !slot.encodeFailed && !encoded) {
                    encoded = true; // At most one bounded PNG encode per game task.
                    std::vector<std::uint8_t> pixels(info.byteCount);
                    API::InfoV1 result;
                    const auto copied = copy(i, slot.token, &result, pixels.data(), static_cast<std::uint32_t>(pixels.size()));
                    if (!copied) {
                        slot.token = 0; slot.requested = false; slot.status = "waiting";
                    } else if (!Rules::SameCopy(info, result)) {
                        slot.encodeFailed = true; slot.status = "unavailable";
                    } else if (generation.load() == activeGeneration) {
                        auto image = EncodePNG(pixels, result.width, result.height);
                        if (!image.empty()) {
                            slot.image = std::move(image); slot.width = result.width; slot.height = result.height;
                            slot.status = "ready"; changed = true;
                        } else { slot.encodeFailed = true; slot.status = "unavailable"; }
                    }
                }
            } else if (info.state == static_cast<std::uint32_t>(API::State::kFailed) ||
                info.state == static_cast<std::uint32_t>(API::State::kUnavailable)) {
                slot.status = "unavailable"; slot.image.clear(); slot.width = slot.height = 0;
            } else {
                slot.status = "waiting"; slot.image.clear(); slot.width = slot.height = 0;
            }
        }
        changed |= slot.status != oldStatus;
    }
    return changed;
}
}

void Initialize(TrueFlasksAPI::IVTrueFlasks1* api) noexcept {
    flasks = api;
    if (auto module = GetModuleHandleW(L"GridInventory.dll")) {
        request = reinterpret_cast<API::RequestV1>(GetProcAddress(module, API::kRequestExport));
        copy = reinterpret_cast<API::CopyV1>(GetProcAddress(module, API::kCopyExport));
    }
    logger::info("Installed potion model bridge: {} (fresh inventory captures only)", request && copy && flasks);
}
void RecordUse(std::uint32_t formID) noexcept {
    if (!formID) return;
    try {
        std::lock_guard lock(eventMutex);
        if (queuedUses.size() < Rules::kMaxEvents) queuedUses.push_back({formID, NowMS()});
        dirty = true;
    } catch (...) { /* A display observation must never interrupt an equip event. */ }
}
void InventoryChanged() noexcept { dirty = true; }
void Reset() noexcept {
    try {
        const auto gen = ++generation;
        { std::lock_guard lock(eventMutex); queuedUses.clear(); }
        auto empty = std::make_shared<const std::string>(Serialize(gen, 0, {}));
        std::lock_guard lock(packetMutex); packet = std::move(empty);
    } catch (...) { std::lock_guard lock(packetMutex); packet.reset(); }
}
void Capture(RE::PlayerCharacter* player, const std::array<Rules::Charge, 3>& charges) noexcept {
    try {
        const auto gen = generation.load();
        bool changed = activeGeneration != gen;
        if (changed) ClearGameState(gen);
        const auto now = NowMS();
        {
            std::lock_guard lock(eventMutex);
            for (const auto& event : queuedUses) if (uses.size() < Rules::kMaxEvents) uses.push_back(event);
            queuedUses.clear();
        }
        std::erase_if(uses, [now](const auto& use) { return use.at > now || now - use.at > Rules::kUseWindowMS; });
        if (refresh.Poll(now, dirty.exchange(false))) ScanInventory(player);
        for (std::uint32_t i = 0; i < API::kSlotCount; ++i) {
            if (Rules::ChargeDropped(oldCharges[i], charges[i])) droppedAt[i] = now;
            oldCharges[i] = charges[i];
            if (auto used = Rules::ConfirmedUse(candidates, previousCandidates, uses, i, droppedAt[i], now)) {
                consumed[i] = std::move(used); droppedAt[i] = 0;
                const auto id = consumed[i]->id;
                std::erase_if(uses, [id](const auto& event) { return event.id == id; });
            }
            const auto source = charges[i].enabled ?
                (consumed[i] ? consumed[i] : Rules::Representative(candidates, i)) : std::nullopt;
            changed |= SetSource(i, source, consumed[i].has_value());
        }
        if (now >= nextImagePoll) { nextImagePoll = now + 100; changed |= PollImages(); }
        if (changed) Publish();
    } catch (...) {
        // Failure is isolated to optional art. Existing game state and True
        // Flasks calls remain entirely in their original capture path.
        logger::warn("Installed potion image update skipped after a display-only failure");
    }
}
std::shared_ptr<const std::string> Packet() noexcept {
    std::lock_guard lock(packetMutex); return packet;
}
}
