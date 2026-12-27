#pragma once
#include <cstddef>
#include <cstdint>
#include <optional>
#include <span>
#include <string>
#include <string_view>

namespace FUI::OuroborosAudioRules {
inline constexpr std::size_t MaxWaveBytes = 64 * 1024 * 1024;
// Sound editor IDs and override filenames are flat, bounded keys. Never use
// localized status text or accept a path from Scaleform/an INI entry.
inline std::string QuestKey(std::string_view text) {
    if (text.empty() || text.size() > 96) return {};
    std::string key;
    for (char c : text) {
        if (c >= 'A' && c <= 'Z') c = char(c + ('a' - 'A'));
        if (!((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '_')) return {};
        key.push_back(c);
    }
    return key;
}
struct QuestAlias { const char* soundID; const char* file; };
inline constexpr QuestAlias QuestAliases[] = {
    {"UIQuestNew","started"}, {"UIQuestComplete","completed"},
    {"UIQuestUpdate","updated"}, {"UIQuestFailed","failed"}, {"UIQuestFail","failed"},
    {"UIObjectiveNew","objective_new"}, {"UIObjectiveComplete","objective_completed"},
    {"UIObjectiveFailed","objective_failed"}, {"UIObjectiveFail","objective_failed"}
};
inline bool ValidCue(std::string_view cue) {
    if (cue.empty() || cue.size() > 96 || cue.front() == '/' || cue.back() == '/') return false;
    for (char c : cue) if (!((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '_' || c == '/')) return false;
    return cue.find("//") == std::string_view::npos;
}
struct Wave {
    std::uint16_t channels{}, blockAlign{};
    std::uint32_t sampleRate{}, offset{}, bytes{};
};
// Fixed-layout cross-DLL snapshot. No engine pointers or audio work on the UI thread.
enum ClockStatus : std::uint32_t { Unavailable, Waiting, Playing, Ended };
struct TitleClock { std::uint32_t status{}, ms{}, duration{}; };
static_assert(sizeof(TitleClock) == 12);
inline std::uint32_t StartFrame(const Wave& wave, std::uint32_t ms) {
    const auto total = wave.blockAlign ? wave.bytes / wave.blockAlign : 0;
    if (!total) return 0;
    const auto wanted = std::uint64_t(ms) * wave.sampleRate / 1000;
    return static_cast<std::uint32_t>(wanted < total ? wanted : total - 1);
}
inline TitleClock SampleClock(const Wave& wave, std::uint32_t offset, std::uint64_t played, bool ended = false) {
    if (!wave.sampleRate || !wave.blockAlign) return {};
    const std::uint64_t frames = wave.bytes / wave.blockAlign;
    const auto position = ended || played >= frames || offset >= frames - played ? frames : offset + played;
    return {ended ? Ended : Playing, static_cast<std::uint32_t>(position * 1000 / wave.sampleRate),
        static_cast<std::uint32_t>(frames * 1000 / wave.sampleRate)};
}
// Parse RIFF chunks rather than assuming a 44-byte header. FFmpeg adds LIST
// metadata; user overrides may contain odd-sized chunks. Reject truncation,
// overflow, compressed formats and inconsistent PCM framing before XAudio2.
inline std::optional<Wave> ParseWave(std::span<const std::uint8_t> b) {
    if (b.size() < 44 || b.size() > MaxWaveBytes) return {};
    const auto tag = [&](std::size_t p, std::string_view s) {
        return p + s.size() <= b.size() && std::string_view(reinterpret_cast<const char*>(b.data() + p), s.size()) == s;
    };
    const auto u16 = [&](std::size_t p) { return std::uint16_t(b[p] | (std::uint16_t(b[p+1]) << 8)); };
    const auto u32 = [&](std::size_t p) { return std::uint32_t(b[p]) | (std::uint32_t(b[p+1]) << 8) | (std::uint32_t(b[p+2]) << 16) | (std::uint32_t(b[p+3]) << 24); };
    if (!tag(0,"RIFF") || !tag(8,"WAVE")) return {};
    const std::uint64_t end = std::uint64_t(u32(4)) + 8;
    if (end != b.size()) return {};
    Wave w; bool format = false, data = false;
    std::size_t p = 12;
    while (p + 8 <= end) {
        const auto n = u32(p + 4);
        const std::uint64_t next = std::uint64_t(p) + 8 + n + (n & 1);
        if (next > end) return {};
        if (tag(p,"fmt ")) {
            if (format || n < 16 || u16(p+8) != 1 || u16(p+22) != 16) return {};
            w.channels = u16(p+10); w.sampleRate = u32(p+12); w.blockAlign = u16(p+20);
            if ((w.channels != 1 && w.channels != 2) || w.sampleRate < 8000 || w.sampleRate > 192000 ||
                w.blockAlign != w.channels * 2 || u32(p+16) != w.sampleRate * w.blockAlign) return {};
            format = true;
        } else if (tag(p,"data")) {
            if (data || !n) return {};
            w.offset = static_cast<std::uint32_t>(p + 8); w.bytes = n; data = true;
        }
        p = static_cast<std::size_t>(next);
    }
    if (p != end || !format || !data || w.bytes % w.blockAlign != 0) return {};
    return w;
}

// One owner in GridInventory. UI and SKSE events share this under its mutex.
// A generation invalidates asynchronous prepare/start work across transitions.
struct Transport {
    bool mainOpen{}, ready{}, loading{}, title{};
    std::uint32_t titleSeekMs{};
    std::uint64_t generation{1};
    bool WantsMusic() const { return mainOpen && (title || ready) && !loading; }
    bool Open(bool open) {
        if (mainOpen == open) return false;
        mainOpen = open; ready = title = false; ++generation; return true;
    }
    bool Title(bool active) {
        if (!mainOpen || loading || title == active) return false;
        title = active; ready = false; titleSeekMs = 0; ++generation; return true;
    }
    bool ContinueTitleInMenu() {
        if (!mainOpen || loading || !title) return false;
        title=false;ready=true;return true; // Preserve the playing voice generation.
    }
    bool SeekTitle(std::uint32_t ms) {
        if (!mainOpen || loading || !title) return false;
        titleSeekMs = ms; ++generation; return true;
    }
    bool Ready() {
        if (!mainOpen || loading || title || ready) return false;
        ready = true; ++generation; return true;
    }
    bool BeginLoad() {
        if (loading) return false;
        loading = true; ++generation; return true;
    }
    void EndLoad(bool success, bool menuStillOpen) {
        loading = false;
        if (success || !menuStillOpen) { mainOpen = false; ready = title = false; }
        ++generation;
    }
    void NewGame() { mainOpen = ready = loading = title = false; ++generation; }
    bool Current(std::uint64_t epoch) const { return epoch == generation && WantsMusic(); }
};
struct ClickGate {
    std::string previous;
    std::uint64_t at{};
    bool Accept(std::string_view cue, std::uint64_t now) {
        if (!ValidCue(cue)) return false;
        if (previous == cue && now >= at && now - at < 90) return false;
        previous = cue; at = now; return true;
    }
};
}
