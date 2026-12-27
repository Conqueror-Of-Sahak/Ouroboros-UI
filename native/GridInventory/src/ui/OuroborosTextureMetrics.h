#pragma once
#include <algorithm>
#include <cmath>
#include <string_view>
namespace FUI::OuroborosTextureMetrics {
// Historical artwork retains its 2560-pixel ceiling. Approved R82 menu
// textures use a true 2048-pixel export/upload tier; logical UVs stay separate.
inline constexpr int MaxOwnedTextureExtent = 2560;
inline constexpr int SilverFrameMasterExtent = MaxOwnedTextureExtent;
inline constexpr int R82MenuTextureExtent = 2048;
// Authored coordinates, independent of physical 2K texture dimensions.
inline void Resolve(std::string_view name, int& width, int& height) {
    if (name == "ouroboros_hooked_frame_r25.png") { width=1105; height=1424; return; }
    if (name == "ouroboros_housing_infill_r23.png") { width=292; height=180; return; }
    if (name == "ouroboros_housing_top_joined_r22.png") { width=176; height=152; return; }
    if (name == "ouroboros_housing_bottom_joined_r22.png" || name == "ouroboros_housing_footer_return_r22.png") { width=176; height=120; return; }
    if (name == "ouroboros_selection_book_v048.png") { width=1111; height=1416; return; }
    if (name == "ouroboros_housing_cap_top_v035.png") { width=126; height=152; return; }
    if (name == "ouroboros_housing_cap_bottom_v035.png") { width=126; height=120; return; }
    if (name == "ouroboros_housing_side_v035.png") { width=126; height=351; return; }
    if (name == "ouroboros_housing_rail_v035.png") { width=814; height=52; return; }
    if (name == "ouroboros_housing_surface_v035.png") { width=1111; height=1416; return; }
    if (name == "ouroboros_housing_finial_v035.png") { width=43; height=53; return; }
    if (name == "ouroboros_lock_x_v035.png") { width=192; height=192; return; }
    if (name == "ouroboros_quest_metal_v035.png") { width=799; height=40; return; }
    if (name.rfind("ouroboros_label_",0)==0 && name.ends_with("_v035.png")) { width=800; height=200; return; }
    if (name == "ouroboros_carved_brown.png") { width=1111; height=1416; return; }
    if (name == "ouroboros_compass_dial_frame.png") { width=300; height=294; return; }
    if (name == "ouroboros_constellation_iron_v033.png") { width=1111; height=1416; return; }
    if (name == "ouroboros_empty_accessory.png") { width=237; height=207; return; }
    if (name == "ouroboros_empty_ammo.png") { width=107; height=264; return; }
    if (name == "ouroboros_empty_amulet.png") { width=205; height=264; return; }
    if (name == "ouroboros_empty_belt.png") { width=264; height=119; return; }
    if (name == "ouroboros_empty_body.png") { width=245; height=264; return; }
    if (name == "ouroboros_empty_boots.png") { width=238; height=264; return; }
    if (name == "ouroboros_empty_circlet.png") { width=264; height=121; return; }
    if (name == "ouroboros_empty_gaunt.png") { width=257; height=263; return; }
    if (name == "ouroboros_empty_head.png") { width=264; height=173; return; }
    if (name == "ouroboros_empty_ring.png") { width=203; height=159; return; }
    if (name == "ouroboros_empty_shield.png") { width=183; height=264; return; }
    if (name == "ouroboros_empty_weapon.png") { width=120; height=264; return; }
    if (name == "ouroboros_enchantment_runes.png") { width=384; height=256; return; }
    if (name == "ouroboros_enchantment_runes_v024.png") { width=384; height=256; return; }
    if (name == "ouroboros_equipment_knot_dial.png") { width=512; height=512; return; }
    if (name == "ouroboros_equipment_rune_brown.png") { width=1111; height=1416; return; }
    if (name == "ouroboros_norse_stats_approved.png") { width=1122; height=1402; return; }
    if (name == "ouroboros_norse_journal_approved.png") { width=1672; height=941; return; }
    if (name == "ouroboros_menu_logo_approved.png") { width=2560; height=1440; return; }
    if (name == "ouroboros_continue_idle_approved.png") { width=2048; height=744; return; }
    if (name == "ouroboros_continue_pressed_approved.png") { width=2048; height=744; return; }
    if (name == "ouroboros_folio_leather_v033.png") { width=1111; height=1416; return; }
    if (name == "ouroboros_frame_main_ice.png") { width=1200; height=460; return; }
    if (name == "ouroboros_frame_small_ice.png") { width=300; height=660; return; }
    if (name == "ouroboros_gauge_fill.png") { width=385; height=42; return; }
    if (name == "ouroboros_gold_coins_v024.png") { width=144; height=112; return; }
    if (name == "ouroboros_grape_leaf_centre.png") { width=745; height=400; return; }
    if (name == "ouroboros_grape_leaf_clasp.png") { width=1990; height=400; return; }
    if (name == "ouroboros_grid_metal_strip.png") { width=320; height=5; return; }
    if (name == "ouroboros_housing_arch.png") { width=422; height=635; return; }
    if (name == "ouroboros_housing_frame.png") { width=646; height=623; return; }
    if (name == "ouroboros_journal_centered.png") { width=2408; height=1272; return; }
    if (name == "ouroboros_levelup_plus_v027.png") { width=256; height=256; return; }
    if (name == "ouroboros_lore_frame_v024.png") { width=724; height=543; return; }
    if (name == "ouroboros_menu_carved_v030.png") { width=1111; height=1416; return; }
    if (name == "ouroboros_nordic_brown_translucent.png") { width=1111; height=1416; return; }
    if (name == "ouroboros_panel_grit.png") { width=1111; height=1416; return; }
    if (name == "ouroboros_panel_joint_bracket.png") { width=128; height=320; return; }
    if (name == "ouroboros_pearl_blue_fill.png") { width=348; height=19; return; }
    if (name == "ouroboros_perk_magic_norse.png") { width=512; height=512; return; }
    if (name == "ouroboros_perk_magic_v031.png") { width=1254; height=1254; return; }
    if (name == "ouroboros_perk_nodes_norse.png") { width=512; height=512; return; }
    if (name == "ouroboros_potion_consume_spark.png") { width=29; height=28; return; }
    if (name == "ouroboros_progress_frame_v033.png") { width=2172; height=724; return; }
    if (name == "ouroboros_raster_bar_source.png") { width=2008; height=124; return; }
    if (name == "ouroboros_raster_equipment_source.png") { width=2047; height=482; return; }
    if (name == "ouroboros_raster_main_source.png") { width=1420; height=921; return; }
    if (name == "ouroboros_raster_portrait_source.png") { width=937; height=1283; return; }
    if (name == "ouroboros_raster_slot_source.png") { width=96; height=96; return; }
    if (name == "ouroboros_skill_glyphs_norse.png") { width=768; height=512; return; }
    if (name == "ouroboros_skill_glyphs_v031.png") { width=1536; height=1024; return; }
    if (name == "ouroboros_socket_vignette.png") { width=128; height=128; return; }
    if (name == "ouroboros_sort_button_v025.png") { width=256; height=256; return; }
    if (name == "ouroboros_sort_restore_v024.png") { width=128; height=128; return; }
    if (name == "ouroboros_stats_equipment_joint.png") { width=326; height=36; return; }
    if (name == "ouroboros_tab_bolt_v024.png") { width=128; height=128; return; }
    if (name == "ouroboros_tab_face_v023.png") { width=1111; height=1416; return; }
    if (name == "ouroboros_tab_mount_v025.png") { width=510; height=102; return; }
    if (name == "ouroboros_tab_plate_v024.png") { width=800; height=200; return; }
    if (name == "ouroboros_tab_rim.png") { width=440; height=64; return; }
    if (name == "ouroboros_title_medallion_v030.png") { width=768; height=768; return; }
    if (name == "ouroboros_vine_rail.png") { width=814; height=52; return; }
    if (name == "ouroboros_worn_metal_face.png") { width=799; height=40; return; }
    if (name == "ouroboros_worn_metal_strip.png") { width=320; height=20; return; }
    if (name == "ouroboros_xp_frame_source.png") { width=2008; height=124; return; }
}
// Select upload density without changing authored UVs. Unknown names keep existing behavior.
inline int UploadLimit(std::string_view name, float viewportWidth) {
    // Missing/invalid display information uses the authored reference density.
    // In particular, +infinity must not select a high-density window branch.
    if (!std::isfinite(viewportWidth) || viewportWidth <= 0.f) viewportWidth = 1920.f;
    // Several current atlas callers pass the full game-relative path, unlike
    // the shared ink loader. Apply the same limit to both forms.
    constexpr std::string_view inkWindows = "Data\\SKSE\\Plugins\\GridInventory_ink\\";
    constexpr std::string_view inkPortable = "Data/SKSE/Plugins/GridInventory_ink/";
    if (name.starts_with(inkWindows)) name.remove_prefix(inkWindows.size());
    else if (name.starts_with(inkPortable)) name.remove_prefix(inkPortable.size());
    if (name.starts_with("r82/") || name.starts_with("r82\\")) return R82MenuTextureExtent;
    if (name.starts_with("r81/") || name.starts_with("r81\\")) return MaxOwnedTextureExtent;
    // Preserve the complete 2K frame at every viewport. Image loading never
    // upsizes smaller sources; authored UVs remain independent of this cap.
    if (name == "r77/frame-inner.png" || name == "r77\\frame-inner.png")
        return SilverFrameMasterExtent;
    if (name.starts_with("concepts-v2/") || name.starts_with("concepts-v2\\") ||
        name.starts_with("concepts-r63/") || name.starts_with("concepts-r63\\") ||
        name.starts_with("r66/perks/") || name.starts_with("r66\\perks\\"))
        return MaxOwnedTextureExtent;
    if (name == "r60/party-divider.png") {
        // Area-filter the small metal silhouette to its display size before upload.
        const float width=std::isfinite(viewportWidth)?viewportWidth:1920.f;
        return static_cast<int>(std::ceil(std::clamp(width*77.f/960.f,154.f,308.f)));
    }
    if (name.starts_with("r60/tabs/")) {
        // These tiny cutouts use a single GPU level. Area-filter the 512px
        // masters before upload to preserve thin metal edges at gameplay size.
        const float width=std::isfinite(viewportWidth) ? viewportWidth : 1920.f;
        return static_cast<int>(std::ceil(std::clamp(width/16.f,96.f,512.f)));
    }
    // Keep the sharp 2K source masters without allowing a 4K upload. The
    // texture loader does not upscale smaller source images to this ceiling.
    if (name.starts_with("book-covers/") || name.starts_with("book-covers\\")) return MaxOwnedTextureExtent;
    if (name == "r60/tab-backdrop.png") return 2560;
    if (name == "r60/window-inventory-2k.png") return 2266;
    if (name == "r60/window-wide.png" || name == "r60/window.png" || name == "r60/housing.png" || name == "r58/window.png" || name == "r58/cover.png")
        return viewportWidth > 1920.f ? 2560 : 1920;
    if (name == "r58/backpack.png" || name == "r58/hero.png" || name == "r59/arch.png" || name.starts_with("r58/stats"))
        return viewportWidth>2560.f?2048:viewportWidth>1920.f?1536:1080;
    if (name == "r57/stats-base.png") return 490;
    if (name == "r55/journal-cover.png") return 2464;
    if (name == "r55/grid-silver.png") return 1024;
    if (name == "ouroboros_norse_book_cover_r49.png")
        return viewportWidth > 1920.f ? 2560 : 1920;
    if (name == "ouroboros_tab_mist_v062.png") {
        const float density=std::isfinite(viewportWidth)?(std::max)(1.0f,viewportWidth/1920.0f):1.0f;
        return static_cast<int>(std::ceil((std::min)(1024.0f,256.0f*density)));
    }
    if ((name.starts_with("ouroboros_tab_") || name.starts_with("ouroboros_magic_")) && name.ends_with("_v061.png")) {
        const float density=std::isfinite(viewportWidth)?(std::max)(1.0f,viewportWidth/1920.0f):1.0f;
        return static_cast<int>(std::ceil((std::min)(512.0f,192.0f*density)));
    }
    if (name == "ouroboros_inventory_fog_v061.png") return 1536;
    int width = 0, height = 0;
    Resolve(name, width, height);
    if (width <= 0 || height <= 0) return 0;
    const float density = std::isfinite(viewportWidth)
        ? (std::max)(1.0f, viewportWidth / 1920.0f) : 1.0f;
    return static_cast<int>(std::ceil((std::min)(2048.0f,
        (std::max)(width, height) * density)));
}
}
