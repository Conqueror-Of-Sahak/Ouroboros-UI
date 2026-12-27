#pragma once

#include "api/OuroborosPotionImageState.h"

namespace FUI::OuroborosPotionImages
{
    // Only IconCache's existing render pass calls these. The public C exports
    // merely request/query synchronized scalar state and copied CPU pixels.
    std::optional<Claim> NextRequest() noexcept;
    bool Active(const Claim& claim) noexcept;
    void Fail(const Claim& claim) noexcept;
    void Defer(const Claim& claim) noexcept;
    void Publish(const Claim& claim, const std::uint8_t* data, std::size_t size,
        std::uint32_t width, std::uint32_t height) noexcept;
    void Reset() noexcept;
}
