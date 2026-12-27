#include "PCH.h"
#include "api/OuroborosPotionImages.h"

namespace
{
    FUI::OuroborosPotionImages::StateStore& ImageState()
    {
        static FUI::OuroborosPotionImages::StateStore state;
        return state;
    }
}

extern "C" __declspec(dllexport) std::uint64_t OuroborosHUD_RequestPotionImageV1(
    std::uint32_t slot, std::uint32_t formID) noexcept
{
    try { return ImageState().Request(slot, formID); }
    catch (...) { return 0; }
}

extern "C" __declspec(dllexport) std::uint32_t OuroborosHUD_CopyPotionImageV1(
    std::uint32_t slot, std::uint64_t token, OuroborosPotionImageAPI::InfoV1* info,
    std::uint8_t* buffer, std::uint32_t capacity) noexcept
{
    if (!info) return 0;
    try { return ImageState().Copy(slot, token, *info, buffer, capacity) ? 1u : 0u; }
    catch (...) { return 0; }
}

namespace FUI::OuroborosPotionImages
{
    std::optional<Claim> NextRequest() noexcept
    {
        try { return ImageState().NextRequest(); }
        catch (...) { return std::nullopt; }
    }

    bool Active(const Claim& claim) noexcept
    {
        try { return ImageState().Active(claim); }
        catch (...) { return false; }
    }

    void Fail(const Claim& claim) noexcept
    {
        try { ImageState().Fail(claim); }
        catch (...) {}
    }

    void Defer(const Claim& claim) noexcept
    {
        try { ImageState().Defer(claim); }
        catch (...) {}
    }

    void Publish(const Claim& claim, const std::uint8_t* data, std::size_t size,
        std::uint32_t width, std::uint32_t height) noexcept
    {
        try {
            if (!ImageState().Active(claim)) return;
            auto image = BoundedRGBA(data, size, width, height);
            if (image && ImageState().Publish(claim, std::move(*image))) return;
        } catch (...) {}
        Fail(claim);
    }

    void Reset() noexcept
    {
        try { ImageState().Reset(); }
        catch (...) {}
    }
}
