#include "game/DualRing.h"
#include "ui/Grid.h"

namespace FUI::DualRing {
    namespace {
        bool pending=false;
        RE::TESObjectARMO* Carrier(){
            auto* data=RE::TESDataHandler::GetSingleton();
            return data?data->LookupForm<RE::TESObjectARMO>(0x84A,"Grid Inventory.esp"):nullptr;
        }
    }
    bool IsCarrier(const RE::TESForm* form){
        // Reject almost every form before looking up the plugin-owned record.
        return form && (form->GetFormID() & 0xFFFu)==0x84Au && form==Carrier();
    }
    void OnLoad(){pending=true;}
    void RevertGame(SKSE::SerializationInterface*){pending=false;}
    void Tick(){
        if(!pending)return;
        auto* player=RE::PlayerCharacter::GetSingleton();
        auto* equip=RE::ActorEquipManager::GetSingleton();
        if(!player || !player->Is3DLoaded() || !equip || !RE::TESDataHandler::GetSingleton())return;
        auto* carrier=Carrier();
        if(!carrier){pending=false;return;}
        const int count=player->GetItemCount(carrier);
        if(count<=0){pending=false;return;}
        // The real (possibly player-enchanted) ring already lives in the backpack.
        equip->UnequipObject(player,carrier,nullptr,1,nullptr,false,false,false,true);
        player->RemoveItem(carrier,count,RE::ITEM_REMOVE_REASON::kRemove,nullptr,nullptr);
        Grid::RequestRebuild();
    }
}
