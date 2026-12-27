#pragma once
#include <cstdint>

// Fixed-size synchronous SKSE message; no STL objects cross the DLL boundary.
namespace OuroborosNavAPI
{
    inline constexpr std::uint32_t kVersion = 2;
    inline constexpr std::uint32_t kRequestSwitch = 0x534E4156;
    inline constexpr const char* kNavbarPlugin = "SkyUINavbar";
    enum class Result : std::uint32_t { kUnhandled, kQueued, kRejected };
    struct SwitchRequest
    {
        std::uint32_t structSize = 76;
        std::uint32_t version = kVersion;
        char source[32]{};
        char target[32]{};
        Result result = Result::kUnhandled;
    };
    static_assert(sizeof(SwitchRequest) == 76);
}
