#pragma once

// Inventory3DManager member functions absent from CommonLibSSE-NG (main).
// Address Library IDs verified against alandtse/CommonLibVR (ng branch) and
// already proven in-game by the preview-queue path in main.cpp.
// Render() itself exists natively in NG (RE/I/Inventory3DManager.h).
namespace FUI::Inv3D
{
    inline void Begin3D(RE::Inventory3DManager* a_mgr, RE::INTERFACE_LIGHT_SCHEME a_scheme)
    {
        using func_t = void (*)(RE::Inventory3DManager*, RE::INTERFACE_LIGHT_SCHEME);
        static REL::Relocation<func_t> func{ RELOCATION_ID(50881, 51754) };
        func(a_mgr, a_scheme);
    }

    inline void End3D(RE::Inventory3DManager* a_mgr)
    {
        using func_t = void (*)(RE::Inventory3DManager*);
        static REL::Relocation<func_t> func{ RELOCATION_ID(50883, 51756) };
        func(a_mgr);
    }

    // There is a known naming mismatch here. Do not "fix" it without reading
    // this first. NG maps this exact ID to
    // Inventory3DManager::UpdateMagic3D(TESForm*, uint32_t), while this wrapper
    // (inherited from the Modex port) names the second parameter
    // ExtraDataList* and passes null. It loads and renders items correctly, so
    // one of the two names must be wrong.
    //
    // Version 1.0.5 measured the alternative. RELOCATION_ID(50884, 51757),
    // which NG calls UpdateItem3D(InventoryEntryData*), really is the item
    // loader and really does attach an enchantment's effect pass -- the shader
    // property appears in the model tree with its texture and GPU data ready.
    // It still gains us nothing:
    //
    //   - the FIRST capture of a freshly loaded model renders without the pass
    //     anyway (measured byte-identical to this path: rgb 59,54,46, 0.0%
    //     tint)
    //   - a second capture reaches only about 11% of the tint that a
    //     long-lived model shows, and the value keeps climbing for seconds
    //     afterwards
    //
    // EDIT mode appeared to work only because a rotation drag re-shoots the
    // same model continuously. Paying for this properly would mean seconds per
    // item across an 1800-item precache, in exchange for something the rarity
    // halo already conveys for free. It was reverted deliberately, and the
    // finding is kept here so nobody rediscovers it from scratch.
    inline void Load(RE::Inventory3DManager* a_mgr, RE::TESBoundObject* a_obj, RE::ExtraDataList* a_extra)
    {
        using func_t = void (*)(RE::Inventory3DManager*, RE::TESBoundObject*, RE::ExtraDataList*);
        static REL::Relocation<func_t> func{ RELOCATION_ID(50885, 51758) };
        func(a_mgr, a_obj, a_extra);
    }

    // The magic-menu entry point takes the selected form. Passing its MDOB
    // static record did not populate loadedModels in the supplied log. Use
    // the selected spell/shout, as the magic-menu API specifies. IDs match
    // CommonLibSSE-NG Inventory3DManager::UpdateMagic3D; the pinned fork names
    // the same item-loader overload differently. Keep inventory calls intact.
    inline void LoadMagic(RE::Inventory3DManager* mgr, RE::TESForm* selected)
    {
        using func_t = void (*)(RE::Inventory3DManager*, RE::TESForm*, std::uint32_t);
        static REL::Relocation<func_t> func{ RELOCATION_ID(50885, 51758) };
        func(mgr, selected, 0);
    }

    // Long-lived tooltip models use the inventory entry point. Unlike the
    // mass icon cache, their actual selected unit must keep its enchantment
    // effect pass. These are the UpdateItem3D IDs documented above and in
    // CommonLibSSE-NG's Inventory3DManager.cpp.
    inline void LoadInventoryItem(RE::Inventory3DManager* mgr, RE::InventoryEntryData* entry)
    {
        using func_t = void (*)(RE::Inventory3DManager*, RE::InventoryEntryData*);
        static REL::Relocation<func_t> func{ RELOCATION_ID(50884, 51757) };
        func(mgr, entry);
    }

    inline void Unload(RE::Inventory3DManager* a_mgr)
    {
        using func_t = void (*)(RE::Inventory3DManager*);
        static REL::Relocation<func_t> func{ RELOCATION_ID(50886, 51759) };
        func(a_mgr);
    }
}
