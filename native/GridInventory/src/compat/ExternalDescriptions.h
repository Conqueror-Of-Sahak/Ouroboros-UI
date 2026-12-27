#pragma once

#include <cstdint>
#include <string>
#include <vector>

namespace FUI::ExternalDescriptions
{
    enum class Source : std::uint8_t
    {
        kDescriptionFramework,
        kLoreBox
    };

    struct Block
    {
        Source source{};
        std::string text;
    };

    // Called at SKSE kDataLoaded: optional DF3 API, older static fallback,
    // and LoreBox keyword/translation support. No hard DLL dependencies.
    void Init();

    // Render-thread access. Bounded snapshots refresh within 250 ms.
    // Text content is supported; external SWF images/HTML styling are not rendered.
    [[nodiscard]] const std::vector<Block>& Get(RE::TESForm* a_form);
}
