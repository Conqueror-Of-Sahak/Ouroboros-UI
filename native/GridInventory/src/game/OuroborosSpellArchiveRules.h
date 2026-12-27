#pragma once

#include <algorithm>
#include <cstdint>
#include <optional>
#include <span>
#include <string>
#include <vector>

namespace FUI::OuroborosSpellArchiveRules
{
    constexpr std::uint32_t Record = 0x5241534F; // OSAR, separate from every existing record
    constexpr std::uint32_t Version = 1;
    constexpr std::size_t MaxEntries = 4096, MaxBytes = 4 * 1024 * 1024;
    struct Entry {
        std::uint32_t formID{}, localID{};
        std::string plugin, name;
        bool favourite{};
    };
    inline std::string Key(const Entry& entry)
    {
        auto key = entry.plugin;
        for (auto& c : key) if (c >= 'A' && c <= 'Z') c += 'a' - 'A';
        return key + ':' + std::to_string(entry.localID);
    }
    inline bool Valid(const Entry& e)
    {
        return e.localID && e.localID <= 0xFFFFFF && !e.plugin.empty() && e.plugin.size() <= 255 &&
            !e.name.empty() && e.name.size() <= 512 && e.plugin.find('\0') == std::string::npos &&
            e.name.find('\0') == std::string::npos;
    }
    enum class Result { none, pending, forgotten, restored, unavailable, failed, full };

    // Engine-independent transactions. Reserve the recovery record before mutation;
    // discard it only after the engine confirms the spell is known again.
    struct Ledger {
        std::vector<Entry> entries;
        std::uint64_t epoch{1};
        bool pending{};
        std::optional<std::uint64_t> Begin()
        {
            if (pending) return {};
            pending = true;
            return ++epoch;
        }
        bool Current(std::uint64_t token) const { return pending && token == epoch; }
        void Cancel() { ++epoch; pending = false; }
        void Revert() { Cancel(); entries.clear(); }
        template <class Remove> Result Forget(const Entry& entry, Remove remove)
        {
            if (!Valid(entry)) return Result::unavailable;
            const auto key = Key(entry);
            auto found = std::find_if(entries.begin(), entries.end(), [&](const auto& e) { return Key(e) == key; });
            const auto index = static_cast<std::size_t>(found - entries.begin());
            std::optional<Entry> previous;
            if (found != entries.end()) { previous = *found; *found = entry; }
            else {
                if (entries.size() >= MaxEntries) return Result::full;
                entries.push_back(entry);
            }
            if (remove()) return Result::forgotten;
            if (previous) entries[index] = *previous; else entries.pop_back();
            return Result::failed;
        }
        template <class Add> Result Restore(const Entry& entry, Add add)
        {
            const auto key = Key(entry);
            const auto found = std::find_if(entries.begin(), entries.end(), [&](const auto& e) { return Key(e) == key; });
            if (found == entries.end()) return Result::unavailable;
            if (!add(*found)) return Result::failed;
            entries.erase(found);
            return Result::restored;
        }
    };

    inline std::vector<std::uint8_t> Encode(const std::vector<Entry>& entries)
    {
        if (entries.size() > MaxEntries) return {};
        std::vector<std::uint8_t> out;
        auto number = [&](std::uint32_t n) { for (int i = 0; i < 4; ++i) out.push_back(static_cast<std::uint8_t>(n >> (i * 8))); };
        auto string = [&](const std::string& value) { number(static_cast<std::uint32_t>(value.size())); out.insert(out.end(), value.begin(), value.end()); };
        number(static_cast<std::uint32_t>(entries.size()));
        for (const auto& e : entries) {
            if (!Valid(e)) return {};
            number(e.formID); number(e.localID); number(e.favourite ? 1u : 0u);
            string(e.plugin); string(e.name);
        }
        return out.size() <= MaxBytes ? out : std::vector<std::uint8_t>{};
    }
    inline std::optional<std::vector<Entry>> Decode(std::uint32_t version, std::span<const std::uint8_t> bytes)
    {
        if (version != Version || bytes.size() < 4 || bytes.size() > MaxBytes) return {};
        std::size_t pos{};
        auto number = [&](std::uint32_t& n) {
            if (bytes.size() - pos < 4) return false;
            n = 0; for (int i = 0; i < 4; ++i) n |= std::uint32_t(bytes[pos++]) << (8 * i);
            return true;
        };
        auto string = [&](std::string& s, std::uint32_t max) {
            std::uint32_t n{};
            if (!number(n) || !n || n > max || n > bytes.size() - pos) return false;
            s.assign(reinterpret_cast<const char*>(bytes.data() + pos), n); pos += n;
            return s.find('\0') == std::string::npos;
        };
        std::uint32_t count{};
        if (!number(count) || count > MaxEntries) return {};
        std::vector<Entry> entries; entries.reserve(count);
        std::vector<std::string> keys; keys.reserve(count);
        for (std::uint32_t i = 0; i < count; ++i) {
            Entry e; std::uint32_t favourite{};
            if (!number(e.formID) || !number(e.localID) || !number(favourite) || favourite > 1 ||
                !string(e.plugin, 255) || !string(e.name, 512) || !Valid(e)) return {};
            e.favourite = favourite != 0;
            const auto key = Key(e);
            if (std::find(keys.begin(), keys.end(), key) != keys.end()) return {};
            keys.push_back(key); entries.push_back(std::move(e));
        }
        if (pos != bytes.size()) return {};
        return entries;
    }
}
