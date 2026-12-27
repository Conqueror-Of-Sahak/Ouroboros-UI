#pragma once

#include "api/OuroborosPotionImageAPI.h"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstring>
#include <mutex>
#include <optional>
#include <utility>
#include <vector>

namespace FUI::OuroborosPotionImages
{
    struct Claim
    {
        std::uint32_t slot = 0;
        std::uint32_t formID = 0;
        std::uint64_t token = 0;
    };

    struct RGBAImage
    {
        std::uint32_t width = 0;
        std::uint32_t height = 0;
        std::vector<std::uint8_t> pixels;
    };

    // The capture already owns its source pixels. This bounds the additional
    // publication allocation, retaining straight alpha and aspect ratio. The
    // alpha-weighted area filter prevents transparent margins darkening edges.
    inline std::optional<RGBAImage> BoundedRGBA(const std::uint8_t* data,
        std::size_t size, std::uint32_t width, std::uint32_t height)
    {
        constexpr std::uint32_t kMaxSourceEdge = 2048;  // existing ItemPreview target
        if (!data || !width || !height || width > kMaxSourceEdge || height > kMaxSourceEdge ||
            size != static_cast<std::uint64_t>(width) * height * 4) return std::nullopt;

        const auto limit = OuroborosPotionImageAPI::kMaxEdge;
        const auto side = (std::max)(width, height);
        RGBAImage out;
        out.width = side > limit ? (std::max)(1u, width * limit / side) : width;
        out.height = side > limit ? (std::max)(1u, height * limit / side) : height;
        out.pixels.resize(static_cast<std::size_t>(out.width) * out.height * 4);
        if (side <= limit) {
            std::memcpy(out.pixels.data(), data, size);
        } else {
            const double fx = static_cast<double>(width) / out.width;
            const double fy = static_cast<double>(height) / out.height;
            for (std::uint32_t y = 0; y < out.height; ++y) {
                const double y0 = y * fy, y1 = (y + 1) * fy;
                const auto sy0 = static_cast<std::uint32_t>(y0);
                const auto sy1 = (std::min)(height - 1, static_cast<std::uint32_t>(std::ceil(y1)) - 1);
                for (std::uint32_t x = 0; x < out.width; ++x) {
                    const double x0 = x * fx, x1 = (x + 1) * fx;
                    const auto sx0 = static_cast<std::uint32_t>(x0);
                    const auto sx1 = (std::min)(width - 1, static_cast<std::uint32_t>(std::ceil(x1)) - 1);
                    double weight = 0, alpha = 0, colour[3] = {0, 0, 0};
                    for (auto sy = sy0; sy <= sy1; ++sy) {
                        const double wy = (std::min)(y1, sy + 1.0) - (std::max)(y0, static_cast<double>(sy));
                        if (wy <= 0) continue;
                        for (auto sx = sx0; sx <= sx1; ++sx) {
                            const double wx = (std::min)(x1, sx + 1.0) - (std::max)(x0, static_cast<double>(sx));
                            if (wx <= 0) continue;
                            const auto* px = data + (static_cast<std::size_t>(sy) * width + sx) * 4;
                            const double w = wx * wy, a = px[3] * w;
                            weight += w;
                            alpha += a;
                            for (int channel = 0; channel < 3; ++channel) colour[channel] += px[channel] * a;
                        }
                    }
                    auto* px = out.pixels.data() + (static_cast<std::size_t>(y) * out.width + x) * 4;
                    for (int channel = 0; channel < 3; ++channel) {
                        px[channel] = alpha > 0 ? static_cast<std::uint8_t>(
                            std::clamp<long>(std::lround(colour[channel] / alpha), 0, 255)) : 0;
                    }
                    px[3] = weight > 0 ? static_cast<std::uint8_t>(
                        std::clamp<long>(std::lround(alpha / weight), 0, 255)) : 0;
                }
            }
        }
        bool hasAlpha = false;
        for (std::size_t i = 3; i < out.pixels.size(); i += 4) hasAlpha |= out.pixels[i] != 0;
        if (!hasAlpha) return std::nullopt;
        return out;
    }

    // A ready gate is allowed on exactly one deadline grace frame. Pixel
    // readback can still fail after that gate, so readiness cannot waive expiry.
    inline constexpr bool CaptureWindowOpen(int frames, bool ready)
    {
        return frames <= 45 || (frames == 46 && ready);
    }

    class StateStore
    {
    public:
        using State = OuroborosPotionImageAPI::State;
        using Info = OuroborosPotionImageAPI::InfoV1;

        std::uint64_t Request(std::uint32_t index, std::uint32_t formID)
        {
            std::scoped_lock lock(m_mutex);
            if (index >= m_slots.size()) return 0;
            auto& slot = m_slots[index];
            if (!formID) { slot = Slot{}; return 0; }
            if (slot.formID == formID && slot.token) return slot.token;
            slot = Slot{};
            if (++m_sequence == 0) ++m_sequence;
            slot.token = m_sequence;
            slot.formID = formID;
            slot.state = State::kPending;
            return slot.token;
        }

        std::optional<Claim> NextRequest()
        {
            std::scoped_lock lock(m_mutex);
            for (std::uint32_t offset = 0; offset < m_slots.size(); ++offset) {
                const auto index = (m_next + offset) % static_cast<std::uint32_t>(m_slots.size());
                auto& slot = m_slots[index];
                if (slot.state != State::kPending) continue;
                slot.state = State::kCapturing;
                m_next = (index + 1) % static_cast<std::uint32_t>(m_slots.size());
                return Claim{index, slot.formID, slot.token};
            }
            return std::nullopt;
        }

        bool Active(const Claim& claim) const
        {
            std::scoped_lock lock(m_mutex);
            return Matches(claim) && m_slots[claim.slot].state == State::kCapturing;
        }

        void Fail(const Claim& claim)
        {
            std::scoped_lock lock(m_mutex);
            if (Matches(claim) && m_slots[claim.slot].state == State::kCapturing) {
                m_slots[claim.slot].state = State::kFailed;
            }
        }

        void Defer(const Claim& claim)
        {
            std::scoped_lock lock(m_mutex);
            if (Matches(claim) && m_slots[claim.slot].state == State::kCapturing) {
                m_slots[claim.slot].state = State::kPending;
            }
        }

        bool Publish(const Claim& claim, RGBAImage image)
        {
            if (!image.width || !image.height ||
                image.width > OuroborosPotionImageAPI::kMaxEdge || image.height > OuroborosPotionImageAPI::kMaxEdge ||
                image.pixels.size() != static_cast<std::uint64_t>(image.width) * image.height * 4 ||
                image.pixels.size() > OuroborosPotionImageAPI::kMaxBytes) return false;
            std::scoped_lock lock(m_mutex);
            if (!Matches(claim) || m_slots[claim.slot].state != State::kCapturing) return false;
            auto& slot = m_slots[claim.slot];
            slot.image = std::move(image);
            slot.state = State::kReady;
            return true;
        }

        bool Copy(std::uint32_t index, std::uint64_t token, Info& info,
            std::uint8_t* buffer, std::uint32_t capacity) const
        {
            if (info.structSize != OuroborosPotionImageAPI::kInfoSizeV1) return false;
            std::scoped_lock lock(m_mutex);
            info = Info{};
            if (index >= m_slots.size() || !token || m_slots[index].token != token) return false;
            const auto& slot = m_slots[index];
            info.state = static_cast<std::uint32_t>(slot.state);
            info.token = slot.token;
            info.formID = slot.formID;
            if (slot.state != State::kReady) return true;
            info.width = slot.image.width;
            info.height = slot.image.height;
            info.byteCount = static_cast<std::uint32_t>(slot.image.pixels.size());
            if (buffer && capacity >= info.byteCount) {
                std::memcpy(buffer, slot.image.pixels.data(), info.byteCount);
                info.bytesCopied = info.byteCount;
            }
            return true;
        }

        void Reset()
        {
            std::scoped_lock lock(m_mutex);
            for (auto& slot : m_slots) slot = Slot{};
            m_next = 0;
            // The token sequence deliberately survives resets: a preceding
            // save's asynchronous capture cannot publish into a new request.
        }

    private:
        struct Slot
        {
            std::uint32_t formID = 0;
            std::uint64_t token = 0;
            State state = State::kUnavailable;
            RGBAImage image;
        };
        bool Matches(const Claim& claim) const
        {
            return claim.slot < m_slots.size() && claim.token &&
                m_slots[claim.slot].token == claim.token && m_slots[claim.slot].formID == claim.formID;
        }
        mutable std::mutex m_mutex;
        std::array<Slot, OuroborosPotionImageAPI::kSlotCount> m_slots{};
        std::uint64_t m_sequence = 0;
        std::uint32_t m_next = 0;
    };
}
