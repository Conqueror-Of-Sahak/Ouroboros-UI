cmake_minimum_required(VERSION 3.21)

# --- Force-disable CommonLibSSE-NG test/tooling options (prevent Catch2/regex conflicts) ---
option(CommonLibSSE_POSH_GENERATION "Generate .posh.d.ts type definition file" OFF)
option(CommonLibSSE_TESTING "Build tests" OFF)
set(CommonLibSSE_TESTING OFF CACHE BOOL "" FORCE)
set(BUILD_TESTING OFF CACHE BOOL "" FORCE)
set(BUILD_TESTS OFF CACHE BOOL "" FORCE)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)
set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")

project(GridInventory VERSION 1.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_executable(OuroborosPortraitRulesTests EXCLUDE_FROM_ALL tests/OuroborosPortraitRulesTests.cpp)
target_compile_features(OuroborosPortraitRulesTests PRIVATE cxx_std_20)
target_include_directories(OuroborosPortraitRulesTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosPortraitRulesTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosRarityRulesTests EXCLUDE_FROM_ALL tests/OuroborosRarityRulesTests.cpp)
target_compile_features(OuroborosRarityRulesTests PRIVATE cxx_std_20)
target_include_directories(OuroborosRarityRulesTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosRarityRulesTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosTooltipLayoutTests EXCLUDE_FROM_ALL tests/OuroborosTooltipLayoutTests.cpp)
target_compile_features(OuroborosTooltipLayoutTests PRIVATE cxx_std_20)
target_include_directories(OuroborosTooltipLayoutTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosTooltipLayoutTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosTooltipModelRulesTests EXCLUDE_FROM_ALL tests/OuroborosTooltipModelRulesTests.cpp)
target_compile_features(OuroborosTooltipModelRulesTests PRIVATE cxx_std_20)
target_include_directories(OuroborosTooltipModelRulesTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosTooltipModelRulesTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosLootTests EXCLUDE_FROM_ALL tests/OuroborosLootTests.cpp)
target_compile_features(OuroborosLootTests PRIVATE cxx_std_20)
target_include_directories(OuroborosLootTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosLootTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosCompanionNavigationTests EXCLUDE_FROM_ALL tests/OuroborosCompanionNavigationTests.cpp)
target_compile_features(OuroborosCompanionNavigationTests PRIVATE cxx_std_20)
target_include_directories(OuroborosCompanionNavigationTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosCompanionNavigationTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosPartyRulesTests EXCLUDE_FROM_ALL tests/OuroborosPartyRulesTests.cpp)
target_compile_features(OuroborosPartyRulesTests PRIVATE cxx_std_20)
target_include_directories(OuroborosPartyRulesTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosPartyRulesTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosCharacterRulesTests EXCLUDE_FROM_ALL tests/OuroborosCharacterRulesTests.cpp)
target_compile_features(OuroborosCharacterRulesTests PRIVATE cxx_std_20)
target_include_directories(OuroborosCharacterRulesTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosCharacterRulesTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosSpellArchiveTests EXCLUDE_FROM_ALL tests/OuroborosSpellArchiveTests.cpp)
target_compile_features(OuroborosSpellArchiveTests PRIVATE cxx_std_20)
target_include_directories(OuroborosSpellArchiveTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosSpellArchiveTests PRIVATE /UNDEBUG)
endif()

# --- Packages (order matters) ---
find_package(fmt CONFIG REQUIRED)
find_package(spdlog CONFIG REQUIRED)
find_package(imgui CONFIG REQUIRED)
find_package(ZLIB REQUIRED)

add_executable(OuroborosBackdropTests EXCLUDE_FROM_ALL tests/OuroborosBackdropTests.cpp)
target_include_directories(OuroborosBackdropTests PRIVATE src)
target_link_libraries(OuroborosBackdropTests PRIVATE imgui::imgui)
if(MSVC)
    target_compile_options(OuroborosBackdropTests PRIVATE /UNDEBUG)
endif()

# CommonLibSSE-NG expects RAPIDCSV_INCLUDE_DIRS (header-only rapidcsv from vcpkg).
find_path(RAPIDCSV_INCLUDE_DIRS "rapidcsv.h")

# --- CommonLibSSE-NG from source -----------------------------------------
# ★★★MOVED OFF CharmedBaryon FOR SKYRIM 1.7.99.
#
# That tree decides the runtime from the MINOR version with a switch:
#
#     case 4: VR    case 6: AE    default: SE
#
# so 1.7.99 is classified SE. Two things follow and both are fatal: the
# address library is looked for under the SE name (version-1-7-99-0.bin
# instead of versionlib-...), which is the "failed to open address library
# file" every 1.7.99 player is reporting, and every RELOCATION_ID(se, ae)
# picks the SE id -- the wrong address for every call we make.
#
# Upstream main has not shipped a fix (checked: origin/main is the same commit
# we already had, latest tag v3.7.0). alandtse's NG line has:
#
#     if (v[1] == 4) VR; else if (v[1] >= 6) AE; else SE;
#
# and it reads the address library's FORMAT from the file rather than assuming
# it from the runtime -- which is what Address Library v12 needs.
#
# ★Pinned to a COMMIT, not to `ng`. A moving branch would put code we have not
# looked at into the next build of a plugin whose failure mode is a crash on
# someone else's machine. Bump it deliberately.
#
# Same project name and target (CommonLibSSE::CommonLibSSE), same licence
# (GPL-3.0). It brings one new dependency: directxtk.
set(ENABLE_SKYRIM_SE OFF CACHE BOOL "" FORCE)
set(ENABLE_SKYRIM_AE ON CACHE BOOL "" FORCE)
set(ENABLE_SKYRIM_VR OFF CACHE BOOL "" FORCE)
include(FetchContent)
FetchContent_Declare(
    CommonLibSSE
    GIT_REPOSITORY https://github.com/alandtse/CommonLibVR.git
    GIT_TAG 0e167dd4c3981d586a53953e2c1a608e2c4ccedf   # ng @ 2026-08-21
)
FetchContent_MakeAvailable(CommonLibSSE)

# --- Plugin target ---
set(SOURCES
    src/game/OuroborosGenericLoot.cpp
    src/game/OuroborosSpellArchive.cpp
    src/ui/OuroborosSpellArchiveUI.cpp
    src/ui/OuroborosSpellPreview.cpp
    src/ui/OuroborosConstellationArt.cpp
    src/ui/OuroborosFogMorph.cpp
    src/ui/OuroborosLoadingBackdrop.cpp
    src/ui/OuroborosDragonScript.cpp
    src/ui/OuroborosAudio.cpp
    src/ui/OuroborosMenuController.cpp
    src/ui/OuroborosStatsPanel.cpp
    src/ui/OuroborosInventoryArt.cpp
    src/game/OuroborosCharacterCopy.cpp
    src/game/OuroborosCharacterScene.cpp
    src/game/OuroborosCharacterSize.cpp
    src/game/OuroborosPlayerView.cpp
    src/game/OuroborosPortrait.cpp
    src/game/OuroborosParty.cpp
    src/game/OuroborosProgression.cpp
    src/ui/OuroborosLevelUp.cpp
    src/PCH.h
    src/main.cpp
    src/api/GridInventoryAPI.h
    src/api/HostApi.h
    src/api/HostApi.cpp
    src/compat/ExternalDescriptions.h
    src/compat/ExternalDescriptions.cpp
    src/game/Inv3D.h
    src/game/GoldCoins.h
    src/game/GoldCoins.cpp
    src/game/BagFilter.h
    src/game/BagFilter.cpp
    src/game/Costume.h
    src/game/Costume.cpp
    src/game/DualRing.h
    src/game/DualRing.cpp
    src/game/DeltaWatch.h
    src/game/DeltaWatch.cpp
    src/game/Census.h
    src/game/Census.cpp
    src/game/Ledger.h
    src/game/Ledger.cpp
    src/game/WornLedger.h
    src/game/WornLedger.cpp
    src/game/Lotd.h
    src/game/Lotd.cpp
    src/ui/ItemPreview.h
    src/ui/ItemPreview.cpp
    src/ui/GridMenu.h
    src/ui/GridMenu.cpp
    src/ui/Badges.h
    src/ui/Badges.cpp
    src/ui/UIRoot.h
    src/ui/UIRoot.cpp
    src/ui/OuroborosGridPager.h
    src/ui/OuroborosProfile.h
    src/ui/OuroborosLayout.h
    src/ui/OuroborosInventoryLayout79.h
    src/ui/OuroborosInventoryViewport.h
    src/ui/OuroborosRecoveredSilver79.h
    src/ui/OuroborosInventoryRim.h
    src/ui/OuroborosBackdropFeather.h
    src/ui/OuroborosBrownLeather.h
    src/ui/OuroborosBookCover.h
    src/ui/OuroborosBookCoverAssets.h
    src/ui/OuroborosBookCoverStyles.h
    src/ui/OuroborosBookCoverSettings.h
    src/ui/OuroborosBookCoverFit.h
    src/ui/OuroborosTooltipLayout.h
    src/ui/OuroborosTooltipArt.h
    src/ui/OuroborosTooltipContent79.h
    src/ui/OuroborosApprovedReference79.h
    src/ui/OuroborosApprovedReferenceRenderer79.h
    src/ui/OuroborosTooltipStyle79.h
    src/ui/OuroborosSlimTooltipFrames79.h
    src/ui/OuroborosItemTooltip.h
    src/ui/OuroborosItemTooltip.cpp
    src/ui/OuroborosTooltipModel.h
    src/ui/OuroborosTooltipModel.cpp
    src/ui/OuroborosTooltipModelRules.h
    src/ui/OuroborosArchOutline.h
    src/ui/OuroborosTabBar.h
    src/ui/OuroborosMenuTabs.h
    src/ui/OuroborosMenuTabs.cpp
    src/ui/OuroborosPages.h
    src/ui/OuroborosPages.cpp
    src/api/OuroborosMenuNavigationAPI.h
    src/ui/IconCache.h
    src/ui/IconCache.cpp

    src/ui/Fallback.cpp
    src/ui/WinManager.h
    src/ui/WinManager.cpp
    src/ui/Grid.h
    src/ui/Grid.cpp
    src/ui/LootBarter.h
    src/ui/LootBarter.cpp
    src/ui/Equip.h
    src/ui/Equip.cpp
    src/ui/Loadout.h
    src/ui/Loadout.cpp
    src/ui/Editor.h
    src/ui/Editor.cpp
    src/ui/Theme.h
    src/ui/Theme.cpp
    src/ui/OuroborosRaster.cpp
    src/ui/Lang.h
    src/ui/Lang.cpp
    src/ui/Wheeler.h
    src/ui/Wheeler.cpp
)

add_library(${PROJECT_NAME} SHARED ${SOURCES})

target_compile_features(${PROJECT_NAME} PRIVATE cxx_std_23)
target_compile_options(${PROJECT_NAME} PRIVATE /utf-8 /Zi)   # UTF-8 string literals (i18n) + PDB
# PDB for crash-log symbolication; keep release layout (/OPT defaults flip with /DEBUG)
target_link_options(${PROJECT_NAME} PRIVATE /DEBUG:FULL /OPT:REF /OPT:ICF)
target_precompile_headers(${PROJECT_NAME} PRIVATE src/PCH.h)
set_source_files_properties(src/ui/OuroborosAudio.cpp PROPERTIES SKIP_PRECOMPILE_HEADERS ON)
target_include_directories(${PROJECT_NAME} PRIVATE src)

target_link_libraries(${PROJECT_NAME} PRIVATE
    CommonLibSSE::CommonLibSSE
    fmt::fmt
    spdlog::spdlog
    imgui::imgui
    ZLIB::ZLIB
    d3d11
    d3dcompiler     # the silhouette pixel shader (Windows SDK, same as d3d11)
    windowscodecs   # WIC: PNG decoding for the drawn icon set (Windows SDK)
    xaudio2         # Independent click/loading/music voices (Windows 10/11 SDK)
    ole32          # COM initialized on the audio worker
)

add_executable(OuroborosAudioRulesTests EXCLUDE_FROM_ALL tests/OuroborosAudioRulesTests.cpp)
target_compile_features(OuroborosAudioRulesTests PRIVATE cxx_std_20)
target_include_directories(OuroborosAudioRulesTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosAudioRulesTests PRIVATE /UNDEBUG)
endif()

# --- Icon-capture diagnostics (OFF; never ship enabled) ---
# Builds a plugin that reads the capture rect back to the CPU and logs what it
# found. That readback stalls the render thread, so it exists only to hand a
# one-off build to a user whose environment cannot be reproduced here -- an
# upscaler changes the backbuffer's format, size and contents, and guessing at
# which one from a screenshot is how days get spent.
option(GI_CAPTURE_DIAG "Log icon capture surface + pixel stats (SLOW)" OFF)
if(GI_CAPTURE_DIAG)
    target_compile_definitions(${PROJECT_NAME} PRIVATE GI_CAPTURE_DIAG)
    message(STATUS "GridInventory: icon capture diagnostics ENABLED (slow build)")
endif()

# --- Deploy DLL + PDB to a local MO2 mod folder (developer convenience) ---
# Point MOD_ROOT at your own mod folder (-DMOD_ROOT=...). The copy step is
# skipped entirely when the folder does not exist, so a plain clone builds
# without any local setup.
set(MOD_ROOT "C:/Modding/MO2/mods/Grid Inventory - DiabloRim" CACHE PATH
    "MO2 mod folder the built DLL is copied into (skipped if absent)")
if(EXISTS "${MOD_ROOT}")
    set(DLL_DEPLOY "${MOD_ROOT}/SKSE/Plugins")
    add_custom_command(TARGET ${PROJECT_NAME} POST_BUILD
        COMMAND ${CMAKE_COMMAND} -E make_directory "${DLL_DEPLOY}"
        COMMAND ${CMAKE_COMMAND} -E copy_if_different "$<TARGET_FILE:${PROJECT_NAME}>" "${DLL_DEPLOY}/"
        VERBATIM
    )
    # ★★THE PDB TRAVELS WITH THE DLL, and it is not a convenience -- it is the
    # difference between a crash log that is right and one that is confidently
    # wrong. Copying only the DLL leaves whatever PDB was there last beside a
    # binary it no longer describes, and a mismatched symbol file does not fail
    # loudly: it resolves the log's addresses against the PREVIOUS build's
    # symbol table and names real-looking functions that are the wrong ones.
    # No PDB at all would at least say "unknown". Reported after a deployed
    # build and a hand-copied PDB drifted apart by one merge.
    #
    # ★Its own command, not a second argument to the one above: TARGET_PDB_FILE
    # is empty on any generator or configuration that produces no PDB (a
    # RelWithDebInfo-less single-config build, a non-MSVC toolchain), and an
    # empty source argument makes `copy_if_different` fail the whole step --
    # taking the DLL copy down with it. Guarded so the DLL always lands.
    if(MSVC)
        add_custom_command(TARGET ${PROJECT_NAME} POST_BUILD
            COMMAND ${CMAKE_COMMAND} -E copy_if_different
                    "$<TARGET_PDB_FILE:${PROJECT_NAME}>" "${DLL_DEPLOY}/"
            VERBATIM
        )
    endif()
endif()

# Engine-free checks for the spatial sort plan and the Ouroboros layout contract.
add_executable(OuroborosProgressionTests EXCLUDE_FROM_ALL tests/OuroborosProgressionTests.cpp)
target_compile_features(OuroborosProgressionTests PRIVATE cxx_std_20)
target_include_directories(OuroborosProgressionTests PRIVATE src)

add_executable(OuroborosProgressionFlowTests EXCLUDE_FROM_ALL tests/OuroborosProgressionFlowTests.cpp)
target_compile_features(OuroborosProgressionFlowTests PRIVATE cxx_std_20)
target_include_directories(OuroborosProgressionFlowTests PRIVATE tests/engine_stub src)

add_executable(OuroborosPackingTests EXCLUDE_FROM_ALL tests/OuroborosPackingTests.cpp)
target_compile_features(OuroborosPackingTests PRIVATE cxx_std_20)
target_include_directories(OuroborosPackingTests PRIVATE src)
target_sources(GridInventory PRIVATE src/api/OuroborosHUDMenuState.cpp)

add_executable(OuroborosPageModelTests EXCLUDE_FROM_ALL tests/OuroborosPageModelTests.cpp)
target_compile_features(OuroborosPageModelTests PRIVATE cxx_std_20)
target_include_directories(OuroborosPageModelTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosPageModelTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosMenuSoundsTests EXCLUDE_FROM_ALL tests/OuroborosMenuSoundsTests.cpp)
target_compile_features(OuroborosMenuSoundsTests PRIVATE cxx_std_20)
target_include_directories(OuroborosMenuSoundsTests PRIVATE src)

# Keep the same optimized SE/MT build while compiling independent C++ units
# in two compiler processes. MSBuild project parallelism alone leaves the
# large CommonLib static library compiling serially.
if(MSVC)
    target_compile_options(GridInventory PRIVATE /MP2)
    get_target_property(OUROBOROS_COMMONLIB_IMPORTED CommonLibSSE IMPORTED)
    if(NOT OUROBOROS_COMMONLIB_IMPORTED)
        target_compile_options(CommonLibSSE PRIVATE /MP2)
    endif()
endif()

if(MSVC)
  foreach(check OuroborosProgressionTests OuroborosProgressionFlowTests OuroborosPackingTests OuroborosPageModelTests OuroborosMenuSoundsTests)
    target_compile_options(${check} PRIVATE /UNDEBUG)
  endforeach()
endif()

add_executable(OuroborosProfileTests EXCLUDE_FROM_ALL tests/OuroborosProfileTests.cpp)
target_compile_features(OuroborosProfileTests PRIVATE cxx_std_20)
target_include_directories(OuroborosProfileTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosProfileTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosInventoryViewportTests EXCLUDE_FROM_ALL tests/OuroborosInventoryViewportTests.cpp)
target_compile_features(OuroborosInventoryViewportTests PRIVATE cxx_std_20)
target_include_directories(OuroborosInventoryViewportTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosInventoryViewportTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosTooltipContentTests EXCLUDE_FROM_ALL ../../tests/tooltip-content-r79.cpp)
target_compile_features(OuroborosTooltipContentTests PRIVATE cxx_std_20)
target_include_directories(OuroborosTooltipContentTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosTooltipContentTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosCarrySlotsTests EXCLUDE_FROM_ALL tests/OuroborosCarrySlotsTests.cpp)
target_compile_features(OuroborosCarrySlotsTests PRIVATE cxx_std_20)
target_include_directories(OuroborosCarrySlotsTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosCarrySlotsTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosSelectionTests EXCLUDE_FROM_ALL tests/OuroborosSelectionTests.cpp)
target_compile_features(OuroborosSelectionTests PRIVATE cxx_std_20)
target_include_directories(OuroborosSelectionTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosSelectionTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosLockedCellTests EXCLUDE_FROM_ALL tests/OuroborosLockedCellTests.cpp)
target_compile_features(OuroborosLockedCellTests PRIVATE cxx_std_20)
target_include_directories(OuroborosLockedCellTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosLockedCellTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosXPStateTests EXCLUDE_FROM_ALL tests/OuroborosXPStateTests.cpp)
target_compile_features(OuroborosXPStateTests PRIVATE cxx_std_20)
target_include_directories(OuroborosXPStateTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosXPStateTests PRIVATE /UNDEBUG)
endif()

# Fix21: isolated real-potion CPU image export and portable boundary checks.
target_sources(GridInventory PRIVATE src/api/OuroborosPotionImages.cpp)
add_executable(OuroborosPotionImageTests EXCLUDE_FROM_ALL tests/OuroborosPotionImageTests.cpp)
target_compile_features(OuroborosPotionImageTests PRIVATE cxx_std_20)
target_include_directories(OuroborosPotionImageTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosPotionImageTests PRIVATE /UNDEBUG)
endif()

# Check viewport-aware upload sizing and authored sprite coordinates.
add_executable(OuroborosTextureMetricsTests EXCLUDE_FROM_ALL tests/OuroborosTextureMetricsTests.cpp)
target_compile_features(OuroborosTextureMetricsTests PRIVATE cxx_std_20)
target_include_directories(OuroborosTextureMetricsTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosTextureMetricsTests PRIVATE /UNDEBUG)
endif()

# Engine-free menu routing and input preservation regression checks.
add_executable(OuroborosNavigationTests tests/OuroborosNavigationTests.cpp)
target_include_directories(OuroborosNavigationTests PRIVATE src)
target_compile_features(OuroborosNavigationTests PRIVATE cxx_std_20)

if(MSVC)
  target_compile_options(OuroborosNavigationTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosQuestNoticeTests EXCLUDE_FROM_ALL tests/OuroborosQuestNoticeTests.cpp)
target_compile_features(OuroborosQuestNoticeTests PRIVATE cxx_std_20)
target_include_directories(OuroborosQuestNoticeTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosQuestNoticeTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosMagicRulesTests EXCLUDE_FROM_ALL tests/OuroborosMagicRulesTests.cpp)
target_compile_features(OuroborosMagicRulesTests PRIVATE cxx_std_20)
target_include_directories(OuroborosMagicRulesTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosMagicRulesTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosLoadingScaleTests EXCLUDE_FROM_ALL tests/OuroborosLoadingScaleTests.cpp)
target_compile_features(OuroborosLoadingScaleTests PRIVATE cxx_std_20)
target_include_directories(OuroborosLoadingScaleTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosLoadingScaleTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosArtFitTests EXCLUDE_FROM_ALL ../../tests/art_fit52.cpp)
target_compile_features(OuroborosArtFitTests PRIVATE cxx_std_20)
target_include_directories(OuroborosArtFitTests PRIVATE src)
add_executable(OuroborosGridIconFitTests EXCLUDE_FROM_ALL tests/OuroborosGridIconFitTests.cpp)
target_compile_features(OuroborosGridIconFitTests PRIVATE cxx_std_20)
target_include_directories(OuroborosGridIconFitTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosArtFitTests PRIVATE /UNDEBUG)
    target_compile_options(OuroborosGridIconFitTests PRIVATE /UNDEBUG)
endif()

# Transition endpoints, spatial dissolve and safe disabled/invalid timing.
add_executable(OuroborosFogMorphTests EXCLUDE_FROM_ALL tests/OuroborosFogMorphTests.cpp)
target_compile_features(OuroborosFogMorphTests PRIVATE cxx_std_20)
target_include_directories(OuroborosFogMorphTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosFogMorphTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosActionGateTests EXCLUDE_FROM_ALL tests/OuroborosActionGateTests.cpp)
target_compile_features(OuroborosActionGateTests PRIVATE cxx_std_20)
target_include_directories(OuroborosActionGateTests PRIVATE src)
if(MSVC)
 target_compile_options(OuroborosActionGateTests PRIVATE /UNDEBUG)
endif()

# Runtime-independent behavior shared by the native perk and magic pages.
add_executable(OuroborosPerkPreviewTests EXCLUDE_FROM_ALL tests/OuroborosPerkPreviewTests.cpp)
target_compile_features(OuroborosPerkPreviewTests PRIVATE cxx_std_20)
target_include_directories(OuroborosPerkPreviewTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosPerkPreviewTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosReferenceControlsTests EXCLUDE_FROM_ALL tests/OuroborosReferenceControlsTests.cpp)
target_compile_features(OuroborosReferenceControlsTests PRIVATE cxx_std_20)
target_include_directories(OuroborosReferenceControlsTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosReferenceControlsTests PRIVATE /UNDEBUG)
endif()

# R41: layout contracts cover full-screen safe areas and proportional sidebar art.
add_executable(OuroborosLayoutTests EXCLUDE_FROM_ALL tests/OuroborosLayoutTests.cpp)
target_compile_features(OuroborosLayoutTests PRIVATE cxx_std_20)
target_include_directories(OuroborosLayoutTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosLayoutTests PRIVATE /UNDEBUG)
endif()

# R64: current visible modal geometry clips only overlapping foreground chrome.
add_executable(OuroborosModalOcclusionTests EXCLUDE_FROM_ALL tests/OuroborosModalOcclusionTests.cpp)
target_compile_features(OuroborosModalOcclusionTests PRIVATE cxx_std_20)
target_include_directories(OuroborosModalOcclusionTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosModalOcclusionTests PRIVATE /UNDEBUG)
endif()

# Selectable generated cover art fits wide, tall, and compact UI boundaries.
add_executable(OuroborosBookCoverFitTests EXCLUDE_FROM_ALL tests/OuroborosBookCoverFitTests.cpp)
target_compile_features(OuroborosBookCoverFitTests PRIVATE cxx_std_20)
target_include_directories(OuroborosBookCoverFitTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosBookCoverFitTests PRIVATE /UNDEBUG)
endif()

# Validate both Direct3D shader entry points with the actual Windows compiler.
add_executable(OuroborosJournalShaderTests EXCLUDE_FROM_ALL tests/OuroborosJournalShaderTests.cpp)
target_include_directories(OuroborosJournalShaderTests PRIVATE src)
target_link_libraries(OuroborosJournalShaderTests PRIVATE d3dcompiler)

add_executable(OuroborosCoinPouchTests EXCLUDE_FROM_ALL tests/OuroborosCoinPouchTests.cpp)
target_compile_features(OuroborosCoinPouchTests PRIVATE cxx_std_20)
target_include_directories(OuroborosCoinPouchTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosCoinPouchTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosCarriedUnitsTests EXCLUDE_FROM_ALL tests/OuroborosCarriedUnitsTests.cpp)
target_compile_features(OuroborosCarriedUnitsTests PRIVATE cxx_std_20)
target_include_directories(OuroborosCarriedUnitsTests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosCarriedUnitsTests PRIVATE /UNDEBUG)
endif()

add_executable(OuroborosStackBulkTests tests/OuroborosStackBulkTests.cpp)
target_include_directories(OuroborosStackBulkTests PRIVATE src)
target_compile_features(OuroborosStackBulkTests PRIVATE cxx_std_23)

# R80: long item names must clear the live model and the lower ink fade.
add_executable(OuroborosTooltipHeader80Tests EXCLUDE_FROM_ALL tests/OuroborosTooltipHeader80Tests.cpp)
target_compile_features(OuroborosTooltipHeader80Tests PRIVATE cxx_std_20)
target_include_directories(OuroborosTooltipHeader80Tests PRIVATE src)
if(MSVC)
    target_compile_options(OuroborosTooltipHeader80Tests PRIVATE /UNDEBUG)
endif()

# R71 shared open-knot renderer, portable ImGui draw-call capture.
add_executable(OuroborosNordicFrameTests EXCLUDE_FROM_ALL tests/OuroborosNordicFrameTests.cpp)
target_compile_features(OuroborosNordicFrameTests PRIVATE cxx_std_20)
target_include_directories(OuroborosNordicFrameTests PRIVATE ../../tests/fixtures/nordic-imgui src)
if(MSVC)
    target_compile_options(OuroborosNordicFrameTests PRIVATE /UNDEBUG)
endif()
