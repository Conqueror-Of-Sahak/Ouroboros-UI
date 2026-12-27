#include "compat/ExternalDescriptions.h"

#include <RE/B/BSScaleformTranslator.h>
#include <RE/B/BSScaleformManager.h>
#include <RE/G/GFxLoader.h>
#include <chrono>

#include <algorithm>
#include <cctype>
#include <filesystem>
#include <fstream>
#include <optional>
#include <string>
#include <string_view>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>

namespace FUI::ExternalDescriptions
{
    namespace
    {
        constexpr std::string_view kLoreBoxPrefix = "lorebox_";
        constexpr std::string_view kDescriptionSuffix = "_DESC.ini";

        struct DescriptionEntry
        {
            std::string text;
            int priority{};
        };

        bool g_initialized = false;
        std::unordered_map<RE::FormID, DescriptionEntry> g_descriptionDatabase;
        // The revision-1 ABI is optional. DF 3 fixes the lifetime of its result;
        // copy it before a subsequent call. Never bind older implementations.
        struct DescriptionAPI {
            virtual unsigned int GetBuildNumber() = 0;
            virtual const char* GetDescription(RE::TESForm*) = 0;
        };
        struct APIMessage { void* (*get)(unsigned int) = nullptr; };
        DescriptionAPI* g_api = nullptr;
        struct CacheEntry {
            std::vector<Block> blocks;
            std::chrono::steady_clock::time_point expires{};
        };
        std::unordered_map<RE::FormID, CacheEntry> g_cache;
        void BindAPI() {
            const auto module=GetModuleHandleW(L"DescriptionFramework.dll");
            const auto* plugin=module?reinterpret_cast<const SKSE::PluginVersionData*>(GetProcAddress(module,"SKSEPlugin_Version")):nullptr;
            // The exported metadata uses REL::Version's packed major << 24.
            // Inspect only a loaded DLL; never load a missing optional provider.
            if (!plugin || plugin->dataVersion!=1 || (plugin->pluginVersion >> 24) < 3) return;
            const auto* messaging=SKSE::GetMessagingInterface();
            APIMessage message;
            if (messaging && messaging->Dispatch(0xfbdfacfe,&message,sizeof(message),"DescriptionFramework") && message.get)
                g_api=static_cast<DescriptionAPI*>(message.get(1));
            SKSE::log::info("[COMPAT] Description Framework 3 live API: {}",g_api?"connected":"unavailable; static fallback");
        }
        const std::vector<Block> g_empty;

        void TrimInPlace(std::string& a_text)
        {
            const auto isSpace = [](unsigned char a_ch) {
                return std::isspace(a_ch) != 0;
            };

            const auto first = std::find_if_not(a_text.begin(), a_text.end(), [&](char ch) {
                return isSpace(static_cast<unsigned char>(ch));
            });
            if (first == a_text.end()) {
                a_text.clear();
                return;
            }

            const auto last = std::find_if_not(a_text.rbegin(), a_text.rend(), [&](char ch) {
                return isSpace(static_cast<unsigned char>(ch));
            }).base();

            a_text.assign(first, last);
        }

        [[nodiscard]] bool StartsWithI(std::string_view a_text, std::string_view a_prefix)
        {
            if (a_text.size() < a_prefix.size()) {
                return false;
            }

            for (std::size_t i = 0; i < a_prefix.size(); ++i) {
                const auto lhs = static_cast<unsigned char>(a_text[i]);
                const auto rhs = static_cast<unsigned char>(a_prefix[i]);
                if (std::tolower(lhs) != std::tolower(rhs)) {
                    return false;
                }
            }
            return true;
        }

        [[nodiscard]] bool EndsWith(std::string_view a_text, std::string_view a_suffix)
        {
            return a_text.size() >= a_suffix.size() &&
                   a_text.substr(a_text.size() - a_suffix.size()) == a_suffix;
        }

        [[nodiscard]] std::string LowerCopy(std::string a_text)
        {
            std::transform(a_text.begin(), a_text.end(), a_text.begin(), [](unsigned char ch) {
                return static_cast<char>(std::tolower(ch));
            });
            return a_text;
        }

        void AppendEntity(std::string& a_out, std::string_view a_entity)
        {
            if (a_entity == "amp") {
                a_out += '&';
            } else if (a_entity == "lt") {
                a_out += '<';
            } else if (a_entity == "gt") {
                a_out += '>';
            } else if (a_entity == "quot") {
                a_out += '"';
            } else if (a_entity == "apos" || a_entity == "#39") {
                a_out += '\'';
            } else if (a_entity == "nbsp") {
                a_out += ' ';
            } else {
                a_out += '&';
                a_out.append(a_entity);
                a_out += ';';
            }
        }

        // LoreBox strings are Scaleform/HTML-ish. ImGui cannot render those tags,
        // so keep readable text and paragraph breaks while dropping formatting and
        // embedded image tags. Numeric Skyrim placeholders such as <30> are kept.
        [[nodiscard]] std::string CleanMarkup(std::string_view a_input)
        {
            std::string raw;
            raw.reserve(a_input.size());

            for (std::size_t i = 0; i < a_input.size();) {
                if (a_input[i] == '<' && i + 1 < a_input.size()) {
                    const char lead = a_input[i + 1];
                    const bool tagLike = std::isalpha(static_cast<unsigned char>(lead)) != 0 ||
                                         lead == '/' || lead == '!';
                    if (tagLike) {
                        const auto close = a_input.find('>', i + 1);
                        if (close != std::string_view::npos) {
                            const auto tag = a_input.substr(i + 1, close - i - 1);
                            if (StartsWithI(tag, "br") || StartsWithI(tag, "/p") ||
                                StartsWithI(tag, "p ") || tag == "p" || tag == "P") {
                                if (!raw.empty() && raw.back() != '\n') {
                                    raw.push_back('\n');
                                }
                            }
                            i = close + 1;
                            continue;
                        }
                    }
                }

                if (a_input[i] == '&') {
                    const auto semi = a_input.find(';', i + 1);
                    if (semi != std::string_view::npos && semi - i <= 12) {
                        AppendEntity(raw, a_input.substr(i + 1, semi - i - 1));
                        i = semi + 1;
                        continue;
                    }
                }

                if (a_input[i] == '\r') {
                    if (i + 1 < a_input.size() && a_input[i + 1] == '\n') {
                        ++i;
                    }
                    raw.push_back('\n');
                } else {
                    raw.push_back(a_input[i]);
                }
                ++i;
            }

            std::string out;
            std::size_t pos = 0;
            bool previousBlank = false;
            while (pos <= raw.size()) {
                const auto end = raw.find('\n', pos);
                std::string line = end == std::string::npos
                    ? raw.substr(pos)
                    : raw.substr(pos, end - pos);
                TrimInPlace(line);

                const bool blank = line.empty();
                if (!blank) {
                    if (!out.empty()) {
                        out.push_back('\n');
                    }
                    out += line;
                    previousBlank = false;
                } else if (!out.empty() && !previousBlank && end != std::string::npos) {
                    out.push_back('\n');
                    previousBlank = true;
                }

                if (end == std::string::npos) {
                    break;
                }
                pos = end + 1;
            }

            TrimInPlace(out);
            return out;
        }

        [[nodiscard]] std::vector<std::string> SplitPipe(const std::string& a_line)
        {
            std::vector<std::string> out;
            std::size_t start = 0;
            while (start <= a_line.size()) {
                const auto split = a_line.find('|', start);
                if (split == std::string::npos) {
                    out.push_back(a_line.substr(start));
                    break;
                }
                out.push_back(a_line.substr(start, split - start));
                start = split + 1;
            }
            return out;
        }

        [[nodiscard]] RE::TESForm* ResolveDescriptionTarget(std::string token)
        {
            TrimInPlace(token);
            if (token.empty()) {
                return nullptr;
            }

            if (auto* byEditorID = RE::TESForm::LookupByEditorID(token)) {
                return byEditorID;
            }

            const auto tilde = token.find('~');
            if (tilde == std::string::npos || tilde == 0 || tilde + 1 >= token.size()) {
                return nullptr;
            }

            auto formIDText = token.substr(0, tilde);
            auto plugin = token.substr(tilde + 1);
            TrimInPlace(formIDText);
            TrimInPlace(plugin);
            if (formIDText.empty() || plugin.empty()) {
                return nullptr;
            }

            try {
                const auto raw = std::stoul(formIDText, nullptr, 16);
                if (raw > 0xFFFFFFFFull) {
                    return nullptr;
                }
                if (auto* data = RE::TESDataHandler::GetSingleton()) {
                    return data->LookupForm(static_cast<RE::FormID>(raw), plugin);
                }
            } catch (...) {
            }
            return nullptr;
        }

        void ParseDescriptionFile(const std::filesystem::path& a_path,
                                  std::size_t& a_linesAccepted,
                                  std::size_t& a_linesUnresolved)
        {
            std::ifstream file(a_path);
            if (!file.is_open()) {
                SKSE::log::warn("[COMPAT] Description Framework file could not be opened: {}", a_path.string());
                return;
            }

            std::string line;
            while (std::getline(file, line)) {
                if (!line.empty() && line.back() == '\r') {
                    line.pop_back();
                }

                std::string check = line;
                TrimInPlace(check);
                if (check.empty() || check.front() == '#' || check.front() == ';') {
                    continue;
                }

                const auto tokens = SplitPipe(line);
                if (tokens.size() < 2) {
                    continue;
                }

                auto* form = ResolveDescriptionTarget(tokens[0]);
                if (!form) {
                    ++a_linesUnresolved;
                    continue;
                }

                std::string description = tokens[1];
                int priority = 0;
                if (tokens.size() >= 3) {
                    std::string priorityText = tokens[2];
                    TrimInPlace(priorityText);
                    try {
                        priority = std::stoi(priorityText);
                    } catch (...) {
                        continue;
                    }
                }

                if (description.empty()) {
                    continue;
                }

                const auto id = form->GetFormID();
                const auto found = g_descriptionDatabase.find(id);
                // Match Description Framework: earlier file/line wins ties;
                // only a strictly higher priority can overwrite an entry.
                if (found != g_descriptionDatabase.end() && found->second.priority >= priority) {
                    continue;
                }

                g_descriptionDatabase[id] = DescriptionEntry{ std::move(description), priority };
                ++a_linesAccepted;
            }
        }

        void LoadDescriptionFrameworkDatabase()
        {
            g_descriptionDatabase.clear();

            const std::filesystem::path dataPath{ "Data" };
            std::vector<std::filesystem::path> files;
            try {
                for (const auto& entry : std::filesystem::directory_iterator(dataPath)) {
                    try {
                        if (!entry.is_regular_file()) {
                            continue;
                        }
                        const auto name = entry.path().filename().string();
                        if (EndsWith(name, kDescriptionSuffix)) {
                            files.push_back(entry.path());
                        }
                    } catch (...) {
                    }
                }
            } catch (const std::exception& e) {
                SKSE::log::warn("[COMPAT] Could not scan Data for Description Framework configs: {}", e.what());
                return;
            }

            std::sort(files.begin(), files.end(), [](const auto& lhs, const auto& rhs) {
                return LowerCopy(lhs.string()) < LowerCopy(rhs.string());
            });

            std::size_t accepted = 0;
            std::size_t unresolved = 0;
            for (const auto& path : files) {
                try {
                    ParseDescriptionFile(path, accepted, unresolved);
                } catch (const std::exception& e) {
                    SKSE::log::warn("[COMPAT] Error reading {}: {}", path.string(), e.what());
                } catch (...) {
                    SKSE::log::warn("[COMPAT] Error reading {}", path.string());
                }
            }

            SKSE::log::info(
                "[COMPAT] Description Framework bridge loaded {} descriptions from {} *_DESC.ini files ({} unresolved targets)",
                g_descriptionDatabase.size(), files.size(), unresolved);
        }

        [[nodiscard]] const DescriptionEntry* FindDescriptionEntry(
            RE::TESForm* a_form,
            std::unordered_set<RE::FormID>& a_seen,
            std::uint32_t a_depth = 0)
        {
            if (!a_form || a_depth > 16) {
                return nullptr;
            }

            const auto id = a_form->GetFormID();
            if (!a_seen.insert(id).second) {
                return nullptr;
            }

            if (const auto direct = g_descriptionDatabase.find(id); direct != g_descriptionDatabase.end()) {
                return std::addressof(direct->second);
            }

            // Match Description Framework's fallback: if a form has no direct
            // entry, walk its keywords in order and return the first description.
            if (auto* keywordForm = a_form->As<RE::BGSKeywordForm>()) {
                for (auto* keyword : keywordForm->GetKeywords()) {
                    if (const auto* result = FindDescriptionEntry(keyword, a_seen, a_depth + 1)) {
                        return result;
                    }
                }
            }
            return nullptr;
        }

        [[nodiscard]] std::optional<std::string> DescriptionFrameworkText(RE::TESForm* a_form)
        {
            if (g_api) {
                // An empty live result is authoritative (ResetDescription etc.).
                const char* value=g_api->GetDescription(a_form);
                return value ? std::optional<std::string>(CleanMarkup(std::string(value))) : std::nullopt;
            }
            std::unordered_set<RE::FormID> seen;
            if (const auto* entry = FindDescriptionEntry(a_form, seen)) {
                auto cleaned = CleanMarkup(entry->text);
                if (!cleaned.empty()) {
                    return cleaned;
                }
            }
            return std::nullopt;
        }

        [[nodiscard]] std::optional<std::string> TranslateLoreBoxKey(std::string_view a_editorID)
        {
            std::string lookup = "$";
            lookup.append(a_editorID);

            auto wide = SKSE::stl::utf8_to_utf16(lookup);
            if (!wide || wide->empty()) {
                return std::nullopt;
            }

            // GetCachedString interns its INPUT; it is not a translation lookup.
            const auto* manager=RE::BSScaleformManager::GetSingleton();
            if (!manager || !manager->loader) return std::nullopt;
            auto* state=manager->loader->GetStateAddRef(RE::GFxState::StateType::kTranslator);
            if (!state) return std::nullopt;
            auto* translator=static_cast<RE::BSScaleformTranslator*>(state);
            const auto found=translator->translator.translationMap.find(RE::BSFixedStringW(wide->c_str()));
            std::optional<std::string> utf8;
            if (found!=translator->translator.translationMap.end())
                utf8=SKSE::stl::utf16_to_utf8(found->second.c_str());
            state->Release();
            if (!utf8 || utf8->empty() || *utf8==lookup) return std::nullopt;

            auto cleaned = CleanMarkup(*utf8);
            if (cleaned.empty()) {
                return std::nullopt;
            }
            return cleaned;
        }

        void PushUnique(std::vector<Block>& a_blocks, Source a_source, std::string a_text)
        {
            a_text = CleanMarkup(a_text);
            if (a_text.empty()) {
                return;
            }

            const auto duplicate = std::ranges::find_if(a_blocks, [&](const Block& a_block) {
                return a_block.text == a_text;
            });
            if (duplicate == a_blocks.end()) {
                a_blocks.push_back(Block{ a_source, std::move(a_text) });
            }
        }

        [[nodiscard]] std::vector<Block> Build(RE::TESForm* a_form)
        {
            std::vector<Block> blocks;
            if (!a_form) {
                return blocks;
            }

            if (auto description = DescriptionFrameworkText(a_form); description && !description->empty()) {
                PushUnique(blocks, Source::kDescriptionFramework, std::move(*description));
            }

            std::unordered_set<RE::FormID> seenKeywords;
            const auto keywords=[&](RE::TESForm* form) {
                auto* keywordForm=form?form->As<RE::BGSKeywordForm>():nullptr;
                if (!keywordForm) return;
                for (auto* keyword:keywordForm->GetKeywords()) {
                    if (!keyword || !seenKeywords.insert(keyword->GetFormID()).second) continue;
                    const char* id=keyword->GetFormEditorID();
                    if (id && StartsWithI(id,kLoreBoxPrefix))
                        if (auto lore=TranslateLoreBoxKey(id); lore && !lore->empty())
                            PushUnique(blocks,Source::kLoreBox,std::move(*lore));
                }
            };
            keywords(a_form);
            // LoreBox uses effectKeywords for spells, powers and shouts.
            const auto effects=[&](RE::MagicItem* magic) {
                if (magic) for (auto* effect:magic->effects)
                    if (effect && effect->baseEffect) keywords(effect->baseEffect);
            };
            effects(a_form->As<RE::MagicItem>());
            if (auto* shout=a_form->As<RE::TESShout>())
                for (const auto& variation:shout->variations) effects(variation.spell);

            return blocks;
        }
    }

    void Init()
    {
        if (g_initialized) {
            return;
        }
        g_initialized = true;
        g_cache.clear();

        BindAPI();
        if (!g_api) LoadDescriptionFrameworkDatabase();
        SKSE::log::info("[COMPAT] Inventory Interface Information Injector: {} (native 3D item models retained)",
            GetModuleHandleW(L"InventoryInjector.dll")?"loaded":"not loaded");

        // LoreBox's public data contract is the Lorebox_* keyword + matching
        // $translation entry, resolved on first hover.
        SKSE::log::info("[COMPAT] LoreBox keyword/translation bridge ready");
    }

    const std::vector<Block>& Get(RE::TESForm* a_form)
    {
        if (!a_form) {
            return g_empty;
        }

        const auto id = a_form->GetFormID();
        const auto now=std::chrono::steady_clock::now();
        // Bounded, short-lived snapshots: Papyrus updates become visible while
        // hovering without rebuilding the inventory or accumulating every form.
        if (g_cache.size()>256) g_cache.clear();
        auto& entry=g_cache[id];
        if (now>=entry.expires) {
            entry.blocks=Build(a_form);
            entry.expires=now+std::chrono::milliseconds(250);
        }
        return entry.blocks;
    }
}
