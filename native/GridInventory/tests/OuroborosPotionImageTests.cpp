#include "api/OuroborosPotionImageState.h"

#include <atomic>
#include <cassert>
#include <cstdint>
#include <iostream>
#include <limits>
#include <thread>

#ifdef NDEBUG
#error OuroborosPotionImageTests requires active assertions
#endif

using namespace FUI::OuroborosPotionImages;
using Info = OuroborosPotionImageAPI::InfoV1;
using State = OuroborosPotionImageAPI::State;

namespace
{
    RGBAImage Pixel(std::uint32_t form)
    {
        return {1, 1, {static_cast<std::uint8_t>(form),
            static_cast<std::uint8_t>(form >> 8), static_cast<std::uint8_t>(form >> 16), 255}};
    }

    unsigned checks = 0;
    template <class Fn> void Check(const char* name, Fn fn)
    {
        fn();
        ++checks;
        std::cout << "PASS " << name << '\n';
    }
}

int main()
{
    Check("fixed ABI layout and maximums", [] {
        assert(sizeof(Info) == 40 && offsetof(Info, token) == 8);
        assert(OuroborosPotionImageAPI::kSlotCount == 3);
        assert(OuroborosPotionImageAPI::kMaxEdge == 512);
        assert(OuroborosPotionImageAPI::kMaxBytes == 1048576);
    });
    Check("only three slots and no repeated-request queue growth", [] {
        StateStore state;
        assert(state.Request(3, 0x1234) == 0);
        assert(state.Request(std::numeric_limits<std::uint32_t>::max(), 1) == 0);
        std::array<std::uint64_t, 3> tokens{};
        for (unsigned i = 0; i < 3; ++i) tokens[i] = state.Request(i, 0x100 + i);
        for (unsigned repeat = 0; repeat < 300; ++repeat) {
            for (unsigned i = 0; i < 3; ++i) assert(state.Request(i, 0x100 + i) == tokens[i]);
        }
        for (unsigned i = 0; i < 3; ++i) {
            auto claim = state.NextRequest();
            assert(claim && claim->slot == i && claim->token == tokens[i]);
        }
        assert(!state.NextRequest());
    });
    Check("pending metadata contains no fabricated image", [] {
        StateStore state;
        auto token = state.Request(0, 0x1234);
        Info info;
        assert(state.Copy(0, token, info, nullptr, 0));
        assert(info.state == static_cast<unsigned>(State::kPending));
        assert(info.formID == 0x1234 && info.token == token);
        assert(info.width == 0 && info.height == 0 && info.byteCount == 0 && info.bytesCopied == 0);
        assert(!state.Publish({0, 0x1234, token}, Pixel(0x1234)));  // no capture claimed
    });
    Check("only the exact claimed form and token can publish", [] {
        StateStore state;
        auto token = state.Request(0, 0x1234);
        auto claim = *state.NextRequest();
        assert(state.Active(claim));
        assert(!state.Publish({0, 0x5678, token}, Pixel(0x5678)));
        assert(!state.Publish({0, 0x1234, token + 1}, Pixel(0x1234)));
        assert(state.Publish(claim, Pixel(0x1234)));
        assert(!state.Publish(claim, Pixel(0x5678)));  // ready images are immutable
        Info info;
        assert(state.Copy(0, token, info, nullptr, 0));
        assert(info.state == static_cast<unsigned>(State::kReady) && info.formID == 0x1234);
    });
    Check("metadata query and small buffers never partially write", [] {
        StateStore state;
        auto token = state.Request(1, 0x30201);
        assert(state.Publish(*state.NextRequest(), Pixel(0x30201)));
        Info info;
        assert(state.Copy(1, token, info, nullptr, 0));
        assert(info.byteCount == 4 && info.bytesCopied == 0 && info.pixelFormat == OuroborosPotionImageAPI::kPixelFormatRGBA8);
        std::array<std::uint8_t, 6> buffer{99, 99, 99, 99, 99, 99};
        assert(state.Copy(1, token, info, buffer.data(), 3));
        assert(info.bytesCopied == 0 && buffer == (std::array<std::uint8_t, 6>{99,99,99,99,99,99}));
        assert(state.Copy(1, token, info, buffer.data(), 4));
        assert(info.bytesCopied == 4 && buffer == (std::array<std::uint8_t, 6>{1,2,3,255,99,99}));
        info.structSize = 8;
        assert(!state.Copy(1, token, info, buffer.data(), 4));
    });
    Check("replacement and cancellation reject old captures and copies", [] {
        StateStore state;
        auto first = state.Request(0, 0x100);
        auto old = *state.NextRequest();
        auto second = state.Request(0, 0x200);
        assert(second != first && !state.Active(old));
        assert(!state.Publish(old, Pixel(0x100)));
        Info info;
        assert(!state.Copy(0, first, info, nullptr, 0));
        auto current = *state.NextRequest();
        assert(state.Request(0, 0) == 0);
        assert(!state.Publish(current, Pixel(0x200)));
        assert(!state.Copy(0, second, info, nullptr, 0));
        assert(state.Request(0, 0x200) != second);
    });
    Check("save/reset cannot reuse ready pixels or preceding-save tokens", [] {
        StateStore state;
        auto first = state.Request(0, 0xFF001000);
        auto old = *state.NextRequest();
        assert(state.Publish(old, Pixel(old.formID)));
        auto pendingToken = state.Request(1, 0xFF002000);
        auto pending = *state.NextRequest();
        state.Reset();
        Info info;
        assert(!state.Copy(0, first, info, nullptr, 0));
        assert(!state.Copy(1, pendingToken, info, nullptr, 0));
        auto fresh = state.Request(1, 0xFF002000);
        assert(fresh != pendingToken && fresh != first);
        assert(!state.Publish(pending, Pixel(pending.formID)));
        assert(state.Copy(1, fresh, info, nullptr, 0));
        assert(info.state == static_cast<unsigned>(State::kPending) && info.byteCount == 0);
    });
    Check("failed models do not requeue each packet", [] {
        StateStore state;
        auto token = state.Request(2, 0x1234);
        auto claim = *state.NextRequest();
        state.Fail(claim);
        for (unsigned i = 0; i < 300; ++i) assert(state.Request(2, 0x1234) == token);
        assert(!state.NextRequest());
        Info info;
        assert(state.Copy(2, token, info, nullptr, 0));
        assert(info.state == static_cast<unsigned>(State::kFailed) && info.byteCount == 0);
    });
    Check("leaving Backpack defers only the active matching request", [] {
        StateStore state;
        const auto token = state.Request(0, 0x1234);
        const auto claim = *state.NextRequest();
        state.Defer(claim);
        assert(!state.Active(claim));
        assert(!state.Publish(claim, Pixel(claim.formID)));
        Info info;
        assert(state.Copy(0, token, info, nullptr, 0));
        assert(info.state == static_cast<unsigned>(State::kPending) && info.byteCount == 0);
        const auto resumed = *state.NextRequest();
        assert(resumed.token == token && state.Publish(resumed, Pixel(resumed.formID)));
        state.Defer(claim);
        assert(state.Copy(0, token, info, nullptr, 0));
        assert(info.state == static_cast<unsigned>(State::kReady));
    });
    Check("pixel size bounds reject malformed inputs", [] {
        std::array<std::uint8_t, 4> px{1,2,3,255};
        assert(!BoundedRGBA(nullptr, 4, 1, 1));
        assert(!BoundedRGBA(px.data(), 4, 0, 1));
        assert(!BoundedRGBA(px.data(), 4, std::numeric_limits<std::uint32_t>::max(), 1));
        assert(!BoundedRGBA(px.data(), 3, 1, 1));
        StateStore state;
        state.Request(0, 1);
        auto claim = *state.NextRequest();
        assert(!state.Publish(claim, {513, 1, std::vector<std::uint8_t>(513 * 4, 255)}));
        assert(!state.Publish(claim, {1, 1, {1,2,3}}));
    });
    Check("bounded alpha-aware image preserves detail and aspect", [] {
        constexpr unsigned width = 1024, height = 512;
        std::vector<std::uint8_t> source(width * height * 4, 0);
        for (unsigned y = 0; y < height; ++y) for (unsigned x = 0; x < width; ++x) {
            auto* px = source.data() + (y * width + x) * 4;
            px[x % 2 ? 2 : 0] = 255;
            px[3] = x % 2 ? 0 : 255;
        }
        auto image = BoundedRGBA(source.data(), source.size(), width, height);
        assert(image && image->width == 512 && image->height == 256);
        assert(image->pixels.size() == 512 * 256 * 4);
        for (std::size_t i = 0; i < image->pixels.size(); i += 4) {
            assert(image->pixels[i] == 255 && image->pixels[i+1] == 0 && image->pixels[i+2] == 0 && image->pixels[i+3] == 128);
        }
        auto same = BoundedRGBA(image->pixels.data(), image->pixels.size(), 512, 256);
        assert(same && same->pixels == image->pixels);
        std::fill(source.begin(), source.end(), 0);
        assert(!BoundedRGBA(source.data(), source.size(), width, height));
    });
    Check("ready readback cannot bypass its bounded deadline", [] {
        assert(CaptureWindowOpen(45, false));
        assert(!CaptureWindowOpen(46, false));
        assert(CaptureWindowOpen(46, true));
        assert(!CaptureWindowOpen(47, true));
        assert(!CaptureWindowOpen(100000, true));
    });
    Check("concurrent requests, capture publication, reset and copy remain paired", [] {
        StateStore state;
        std::array<std::atomic<std::uint64_t>, 3> tokens{};
        std::atomic<bool> done{false};
        std::thread capture([&] {
            while (!done.load()) {
                if (auto claim = state.NextRequest()) state.Publish(*claim, Pixel(claim->formID));
                else std::this_thread::yield();
            }
        });
        std::thread reader([&] {
            while (!done.load()) {
                for (unsigned slot = 0; slot < 3; ++slot) {
                    Info info;
                    std::array<std::uint8_t, 4> pixel{};
                    if (state.Copy(slot, tokens[slot].load(), info, pixel.data(), pixel.size()) &&
                        info.state == static_cast<unsigned>(State::kReady)) {
                        assert(info.bytesCopied == 4 && pixel[3] == 255);
                        const auto form = static_cast<std::uint32_t>(pixel[0]) |
                            (static_cast<std::uint32_t>(pixel[1]) << 8) | (static_cast<std::uint32_t>(pixel[2]) << 16);
                        assert(form == info.formID);
                    }
                }
            }
        });
        for (unsigned i = 1; i <= 1000; ++i) {
            if (i % 17 == 0) state.Reset();
            auto slot = i % 3;
            tokens[slot].store(state.Request(slot, i));
        }
        done.store(true);
        capture.join();
        reader.join();
    });
    std::cout << checks << " potion image checks passed\n";
}
