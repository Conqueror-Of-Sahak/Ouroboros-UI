#pragma once

#include <cstddef>
#include <cstdint>
#include <type_traits>

// Additive C exports from GridInventory.dll. The original GridInventory host
// interface is unchanged. All functions exchange scalars and caller-owned bytes;
// they never return engine, GPU, allocator, or STL objects across the DLL boundary.
namespace OuroborosPotionImageAPI
{
    inline constexpr std::uint32_t kSlotCount = 3;
    inline constexpr std::uint32_t kMaxEdge = 512;
    inline constexpr std::uint32_t kMaxBytes = kMaxEdge * kMaxEdge * 4;
    inline constexpr std::uint32_t kPixelFormatRGBA8 = 1;  // straight alpha, row-major
    inline constexpr std::uint32_t kInfoSizeV1 = 40;

    enum class State : std::uint32_t
    {
        kUnavailable = 0,
        kPending = 1,
        kCapturing = 2,
        kReady = 3,
        kFailed = 4
    };

    struct InfoV1
    {
        std::uint32_t structSize = kInfoSizeV1;
        std::uint32_t state = static_cast<std::uint32_t>(State::kUnavailable);
        std::uint64_t token = 0;
        std::uint32_t formID = 0;
        std::uint32_t width = 0;
        std::uint32_t height = 0;
        std::uint32_t byteCount = 0;
        std::uint32_t bytesCopied = 0;
        std::uint32_t pixelFormat = kPixelFormatRGBA8;
    };
    static_assert(sizeof(InfoV1) == kInfoSizeV1);
    static_assert(offsetof(InfoV1, token) == 8);
    static_assert(std::is_standard_layout_v<InfoV1> && std::is_trivially_copyable_v<InfoV1>);

    inline constexpr const char* kRequestExport = "OuroborosHUD_RequestPotionImageV1";
    inline constexpr const char* kCopyExport = "OuroborosHUD_CopyPotionImageV1";

    // Slot order: 0 Health, 1 Stamina, 2 Magicka. formID 0 cancels a slot.
    // Repeating a request for the same form returns the same token without
    // requeueing it. Failed requests also stay failed until explicitly cancelled
    // or invalidated by a load/cache reset. A token is process-local and must not
    // be saved. It identifies only a fresh capture requested through this API;
    // pre-existing disk/pak images cannot satisfy it.
    using RequestV1 = std::uint64_t (*)(std::uint32_t slot, std::uint32_t formID) noexcept;

    // Set info.structSize before every call. Returns 1 for a matching current
    // request, including pending/failed states, or 0 for an invalid/stale request.
    // A null buffer queries metadata. Ready pixels copy only if capacity is at
    // least byteCount; bytesCopied is otherwise 0, with no partial write. The
    // immutable image has width*height*4 bytes and row pitch width*4. Validate
    // state, token, formID, bounds, format, and bytesCopied before displaying it.
    // Calls touch only synchronized copied data; they do not start a menu, resolve
    // a form, render a model, or retain any caller pointer.
    using CopyV1 = std::uint32_t (*)(std::uint32_t slot, std::uint64_t token,
        InfoV1* info, std::uint8_t* buffer, std::uint32_t capacity) noexcept;
}
