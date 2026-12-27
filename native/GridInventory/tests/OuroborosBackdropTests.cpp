// Compile against the pinned ImGui core; no Skyrim or Windows claims.
#include "ui/OuroborosBackdrop.h"
#include <cassert>
#include <iostream>
int main() {
    ImGui::CreateContext();
    int calls=0;
    for(int frame=0;frame<200;++frame) {
        FUI::OuroborosBackdrop::Draw({1920,1080},[](ImDrawList* list) {
            list->AddImage(ImTextureID(7),{100,100},{500,900});
            list->AddImage(ImTextureID(8),{600,100},{1200,900});
        },[&](ImDrawData* pass) {
            ++calls;assert(pass->Valid&&pass->CmdListsCount==1);
            assert(pass->TotalVtxCount==8&&pass->TotalIdxCount==12);
            assert(pass->DisplaySize.x==1920&&pass->DisplaySize.y==1080);
            const auto* list=pass->CmdLists[0];int visible=0;
            for(const auto& command:list->CmdBuffer)if(command.ElemCount) {
                ++visible;assert(command.ClipRect.z==1920&&command.ClipRect.w==1080);
                assert(command.GetTexID()==ImTextureID(visible==1?7:8));
            }
            assert(visible==2);
        });
    }
    FUI::OuroborosBackdrop::Draw({1920,1080},[](ImDrawList*){},[&](ImDrawData*){++calls;});
    assert(calls==200);ImGui::DestroyContext();
    std::cout<<"200 standalone background passes and empty-pass suppression passed\n";
}
