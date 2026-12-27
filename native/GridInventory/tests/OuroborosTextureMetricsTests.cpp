#include "ui/OuroborosTextureMetrics.h"
#include "ui/OuroborosBookCoverAssets.h"
#include <array>
#include <cassert>
#include <limits>

int main() {
    using namespace FUI::OuroborosTextureMetrics;
    int width = 2048, height = 1328;
    Resolve("ouroboros_raster_main_source.png", width, height);
    assert(width == 1420 && height == 921);
    Resolve("third_party.png", width, height);
    assert(width == 1420 && height == 921);

    // Tiny static sprites must not occupy a 2K surface; higher viewport density
    // still earns additional detail, and sub-1080 widths retain authored detail.
    assert(UploadLimit("ouroboros_potion_consume_spark.png", 1920) == 29);
    assert(UploadLimit("ouroboros_potion_consume_spark.png", 3840) == 58);
    assert(UploadLimit("ouroboros_empty_gaunt.png", 1280) == 263);
    assert(UploadLimit("ouroboros_empty_gaunt.png", 2560) == 351);
    assert(UploadLimit("ouroboros_empty_gaunt.png", 3840) == 526);
    // Fix47 uses the user's 1111x1416 book cover for every shared surface.
    // Keep its authored detail at 1080p and the existing 2048 upload ceiling
    // at higher densities. The former 512px background is no longer shipped.
    constexpr std::array<std::string_view, 9> surfaces{
        "ouroboros_housing_surface_v035.png", "ouroboros_menu_carved_v030.png",
        "ouroboros_carved_brown.png", "ouroboros_equipment_rune_brown.png",
        "ouroboros_folio_leather_v033.png", "ouroboros_panel_grit.png",
        "ouroboros_nordic_brown_translucent.png", "ouroboros_constellation_iron_v033.png",
        "ouroboros_tab_face_v023.png"
    };
    for (const auto name : surfaces) {
        int surfaceWidth = 0, surfaceHeight = 0;
        Resolve(name, surfaceWidth, surfaceHeight);
        assert(surfaceWidth == 1111 && surfaceHeight == 1416);
        assert(UploadLimit(name, 1920) == 1416);
        assert(UploadLimit(name, 2560) == 1888);
        assert(UploadLimit(name, 3840) == 2048);
        assert(UploadLimit(name, 1000000) == 2048);
        assert(UploadLimit(name, 0) == 1416);
    }
    assert(UploadLimit("ouroboros_progress_frame_v033.png", 1920) == 2048);
    assert(UploadLimit("ouroboros_progress_frame_v033.png", 3840) == 2048);
    assert(UploadLimit("ouroboros_raster_main_source.png", 1000000) == 2048);

    // Unavailable viewport information uses authored density. Names outside
    // our owned manifest preserve the generic loader's original behavior.
    assert(UploadLimit("ouroboros_empty_gaunt.png", 0) == 263);
    assert(UploadLimit("ouroboros_empty_gaunt.png", -1) == 263);
    assert(UploadLimit("ouroboros_empty_gaunt.png", std::numeric_limits<float>::infinity()) == 263);
    assert(UploadLimit("ouroboros_empty_gaunt.png", std::numeric_limits<float>::quiet_NaN()) == 263);
    assert(UploadLimit("third_party.png", 3840) == 0);
    assert(UploadLimit("ouroboros_perk_martial_v031.png", 3840) == 0);

    // Full-screen and window artwork never requests an upload above the 2K release.
    for (const auto name : {"r60/window-wide.png", "r58/window.png", "r60/housing.png",
                            "r58/cover.png", "ouroboros_norse_book_cover_r49.png"}) {
        assert(UploadLimit(name, 1280) == 1920);
        assert(UploadLimit(name, 1920) == 1920);
        assert(UploadLimit(name, 1921) == 2560);
        assert(UploadLimit(name, 2560) == 2560);
        assert(UploadLimit(name, 5120) == 2560);
        for (float invalid : {0.f, -1.f, std::numeric_limits<float>::infinity(),
                              -std::numeric_limits<float>::infinity(),
                              std::numeric_limits<float>::quiet_NaN()}) {
            assert(UploadLimit(name, invalid) == 1920);
        }
    }
    assert(UploadLimit("r60/tab-backdrop.png", 5120) == 2560);
    // New source masters retain detail even when drawn in a short header. The
    // loader never upsizes a smaller PNG; this is only the maximum upload size.
    const auto check=[](const FUI::OuroborosBookCoverStyles::Region& surface){
        if(!surface.Present())return;
        for (float viewport : {0.f,1280.f,1920.f,2560.f,3440.f,5120.f,1000000.f,
                               std::numeric_limits<float>::infinity(),
                               std::numeric_limits<float>::quiet_NaN()}) {
            const auto expected=std::string_view(surface.asset).starts_with("r82/")?R82MenuTextureExtent:MaxOwnedTextureExtent;
            assert(UploadLimit(surface.asset,viewport)==expected);
            int imageWidth=int(surface.imageWidth),imageHeight=int(surface.imageHeight);
            Resolve(surface.asset,imageWidth,imageHeight);
            assert(imageWidth==surface.imageWidth&&imageHeight==surface.imageHeight);
        }
    };
    for(const auto& material:FUI::OuroborosBookCoverAssets::Materials)check(material);
    for(const auto& crest:FUI::OuroborosBookCoverAssets::Crests)check(crest);
    for(const auto& frame:FUI::OuroborosBookCoverAssets::Frames)check(frame.image);
    check(FUI::OuroborosBookCoverAssets::Dynamic.image);

    // Current R82 originals retain the requested 2048-pixel upload tier at
    // every viewport, including Windows and game-relative path spellings.
    for(auto name:{"r82/menu-frame.png","r82/menu-leather.png","r82\\tab-magic.png",
                   "Data/SKSE/Plugins/GridInventory_ink/r82/menu-frame.png",
                   "Data\\SKSE\\Plugins\\GridInventory_ink\\r82\\menu-frame.png"})
        for(float viewport:{0.f,1280.f,1920.f,3840.f,1000000.f})
            assert(UploadLimit(name,viewport)==2048);

    // Legacy artwork retains its bounded upload policy at every viewport.
    constexpr std::array<std::string_view, 24> owned{
        "r81/menu-frame.png", "r81/menu-leather.png", "Data\\SKSE\\Plugins\\GridInventory_ink\\r81\\tab-magic.png",
        "r60/party-divider.png", "r60/tabs/inventory.png", "book-covers/ash-silver-material.png",
        "r60/tab-backdrop.png", "r60/window-inventory-2k.png", "r60/window-wide.png",
        "r58/backpack.png", "r57/stats-base.png", "r55/journal-cover.png", "r55/grid-silver.png",
        "ouroboros_norse_book_cover_r49.png", "ouroboros_tab_mist_v062.png",
        "ouroboros_tab_inventory_v061.png", "ouroboros_inventory_fog_v061.png",
        "ouroboros_housing_surface_v035.png",
        "concepts-v2/02_Inventory.png", "concepts-r63/tooltips/common.png",
        "r66/perks/perk-bg-mage-r66.png",
        "Data\\SKSE\\Plugins\\GridInventory_ink\\r66\\perks\\perk-bg-mage-r66.png",
        "Data\\SKSE\\Plugins\\GridInventory_ink\\concepts-r63\\tooltips\\common.png",
        "Data/SKSE/Plugins/GridInventory_ink/book-covers/ash-silver-material.png"
    };
    for (auto name : owned) {
        for (float viewport : {0.f, 1920.f, 2560.f, 3440.f, 5120.f, 1000000.f,
                               std::numeric_limits<float>::max(),
                               std::numeric_limits<float>::infinity(),
                               std::numeric_limits<float>::quiet_NaN()}) {
            const int limit = UploadLimit(name, viewport);
            assert(limit > 0 && limit <= MaxOwnedTextureExtent);
        }
    }

    // The frame follows the same 2K ceiling at every viewport and path style.
    static_assert(SilverFrameMasterExtent == 2560);
    static_assert(SilverFrameMasterExtent == MaxOwnedTextureExtent);
    constexpr std::array<std::string_view, 4> silverFrames{
        "r77/frame-inner.png", "r77\\frame-inner.png",
        "Data/SKSE/Plugins/GridInventory_ink/r77/frame-inner.png",
        "Data\\SKSE\\Plugins\\GridInventory_ink\\r77\\frame-inner.png"
    };
    for (auto name : silverFrames) {
        for (float viewport : {0.f, -1.f, 1280.f, 1920.f, 2560.f, 3840.f, 5120.f,
                               1000000.f, std::numeric_limits<float>::infinity(),
                               std::numeric_limits<float>::quiet_NaN()})
            assert(UploadLimit(name, viewport) == SilverFrameMasterExtent);
        int frameWidth=2560, frameHeight=1440;
        Resolve(name, frameWidth, frameHeight);
        assert(frameWidth == 2560 && frameHeight == 1440);
    }
    for (const auto name : {"r77/frame-message.png", "r77\\frame-message.png",
                           "Data/SKSE/Plugins/GridInventory_ink/r77/frame-message.png",
                           "Data\\SKSE\\Plugins\\GridInventory_ink\\r77\\frame-message.png"}) {
        assert(UploadLimit(name,3840)==0);
        int messageWidth=1671,messageHeight=941;
        Resolve(name,messageWidth,messageHeight);
        assert(messageWidth==1671 && messageHeight==941);
    }
    assert(UploadLimit("r77/frame-inner-third-party.png",3840) == 0);
    assert(UploadLimit("other/r77/frame-inner.png",3840) == 0);
    assert(UploadLimit("book-covers/ash-silver-material.png",3840) == MaxOwnedTextureExtent);

    // Upload density never mutates the frame's authored slice coordinates.
    assert(width == 1420 && height == 921);
}
