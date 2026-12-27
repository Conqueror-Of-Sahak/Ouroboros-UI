// Production draw-command regression check using the existing recorder fixture.
// No GPU rendering, Windows build, or Skyrim runtime verification is claimed.
#ifdef NDEBUG
#undef NDEBUG
#endif
#include "ui/OuroborosConceptWorld62.h"
#include <cassert>
#include <cmath>
#include <iostream>
#include <string>
#include <vector>

namespace {
int textureToken;
bool missing = false;
std::vector<std::string> requested;
}

namespace FUI::Theme {
bool RasterAssetInfo(const char* path, ImTextureID& texture, int& width, int& height) {
    requested.emplace_back(path);
    texture = &textureToken;
    const bool standalone = requested.back() == "r60/sigil-magicka.png";
    width = standalone ? 256 : 1774;
    height = standalone ? 256 : 887;
    return !missing;
}
}

int main() {
    namespace World = FUI::OuroborosConceptWorld62;
    const FUI::OuroborosLayout::Rect target{100, 100, 55, 53};

    // Every category needs a visible glyph even after the retired menu atlas
    // has been removed. All must use its complete standalone image.
    for (int category = 0; category < 9; ++category) {
        requested.clear();
        ImDrawList draw;
        World::SchoolGlyph78(&draw, category, target);
        assert(requested.size() == 1);
        assert(draw.images.size() == 1);
        assert(requested.front() == (category == 8
            ? "r60/sigil-magicka.png" : "r80/magic-sigils.png"));
        const auto& image = draw.images.front();
        assert(image.lo.x >= target.x - .001f);
        assert(image.lo.y >= target.y - .001f);
        assert(image.hi.x <= target.Right() + .001f);
        assert(image.hi.y <= target.Bottom() + .001f);
        assert(std::abs((image.hi.x - image.lo.x) - (image.hi.y - image.lo.y)) < .001f);
        if (category == 8) {
            assert(image.uv0.x == 0 && image.uv0.y == 0);
            assert(image.uv1.x == 1 && image.uv1.y == 1);
        }
    }

    // A missing current asset must not resurrect a deleted screenshot atlas.
    missing = true;
    for (int category = 0; category < 9; ++category) {
        requested.clear();
        ImDrawList draw;
        World::SchoolGlyph78(&draw, category, target);
        assert(draw.images.empty());
        assert(requested.size() == 1);
        assert(requested.front().find("concepts-v2") == std::string::npos);
    }
    std::cout << "Nine visible category glyphs; square aspect and bounded placement; "
                 "All uses full UVs; nine missing-asset cases never request retired artwork.\n";
}
