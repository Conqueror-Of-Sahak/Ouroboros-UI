// HISTORICAL fixture for the superseded standalone R79 replacement artwork.
// Its routing assertions do not describe the restored authoritative design.
// Current integration gate: tests/approved-reference-chrome-r79.cpp.
// Command recording only; no GPU texture or game.
#include "ui/OuroborosConceptInventory62.h"
#include <cassert>
#include <cmath>
#include <iostream>
#include <string>

namespace {
int atlasToken, frameToken, statsToken, archToken, partyToken;
int uploadDivisor = 1;
bool missingSilver = false, invalidSilverDimensions = false;
std::size_t requests = 0, checkedImages = 0;
bool Near(float a, float b) { return std::abs(a-b) < .002f; }
bool IsSilver(ImTextureID texture) {
    return texture == &statsToken || texture == &archToken || texture == &partyToken;
}
}

namespace FUI::Theme {
bool RasterAssetInfo(const char* name, ImTextureID& texture, int& width, int& height) {
    ++requests;
    const std::string asset(name);
    width=1672; height=941; texture=&atlasToken;
    if(asset=="r79/stats.png") {width=834; height=1885; texture=&statsToken;}
    else if(asset=="r79/equipment-arch.png") {width=999; height=1574; texture=&archToken;}
    else if(asset=="r79/party.png") {width=2170; height=725; texture=&partyToken;}
    else if(asset.starts_with("r77/")) {
        texture=&frameToken;
        if(asset=="r77/frame-outer.png" || asset=="r77/frame-message.png") {width=1671; height=941;}
        else {width=2560; height=1440;}
    }
    if(IsSilver(texture)) {
        if(missingSilver) return false;
        width/=uploadDivisor; height/=uploadDivisor;
        if(invalidSilverDimensions) width=0;
    }
    return true;
}
}

template<std::size_t N>
void CheckSlices(const char* asset, const std::array<float,2>& dimensions,
                 const std::array<FUI::OuroborosRecoveredSilver79::Slice,N>& slices,
                 ImTextureID expectedTexture) {
    using namespace FUI;
    namespace Inventory=OuroborosConceptInventory62;
    constexpr std::array<std::array<float,2>,7> viewports{{
        {1280,720},{1920,1080},{2560,1440},{3840,2160},
        {3440,1440},{1600,1200},{1024,768}}};
    for(const auto& viewport:viewports) {
        const auto layout=OuroborosLayout::FitInventory(viewport[0],viewport[1],10);
        ImDrawList original;
        uploadDivisor=1;
        assert(Inventory::RecoveredSilver(&original,layout,asset,dimensions,slices));
        assert(original.images.size()==N && original.textures==0);
        for(std::size_t i=0;i<N;++i) {
            const auto& image=original.images[i];
            const auto& slice=slices[i];
            assert(image.texture==expectedTexture && image.tint==IM_COL32_WHITE);
            assert(slice.source.w>0 && slice.source.h>0 && slice.target.w>0 && slice.target.h>0);
            assert(std::isfinite(image.uv0.x) && std::isfinite(image.uv0.y));
            assert(std::isfinite(image.uv1.x) && std::isfinite(image.uv1.y));
            assert(image.uv0.x>=0 && image.uv0.y>=0 && image.uv1.x<=1 && image.uv1.y<=1);
            assert(image.uv1.x>image.uv0.x && image.uv1.y>image.uv0.y);
            assert(image.lo.x>=0 && image.lo.y>=0);
            assert(image.hi.x<=viewport[0] && image.hi.y<=viewport[1]);
            assert(image.hi.x>image.lo.x && image.hi.y>image.lo.y);
            // Round-trip through physical authored pixels, not uploaded texture dimensions.
            assert(Near(image.uv0.x*dimensions[0],slice.source.x));
            assert(Near(image.uv1.y*dimensions[1],slice.source.Bottom()));
            ++checkedImages;
        }
        // GPU downsampling changes neither UV fractions nor placement.
        uploadDivisor=2;
        ImDrawList reduced;
        assert(Inventory::RecoveredSilver(&reduced,layout,asset,dimensions,slices));
        assert(reduced.images.size()==original.images.size());
        for(std::size_t i=0;i<N;++i) {
            const auto& a=original.images[i]; const auto& b=reduced.images[i];
            assert(a.texture==b.texture && a.tint==b.tint);
            assert(Near(a.lo.x,b.lo.x) && Near(a.lo.y,b.lo.y));
            assert(Near(a.hi.x,b.hi.x) && Near(a.hi.y,b.hi.y));
            assert(Near(a.uv0.x,b.uv0.x) && Near(a.uv0.y,b.uv0.y));
            assert(Near(a.uv1.x,b.uv1.x) && Near(a.uv1.y,b.uv1.y));
            ++checkedImages;
        }
    }
    uploadDivisor=1;
}

int main() {
    using namespace FUI;
    namespace I=OuroborosConceptInventory62;
    namespace S=OuroborosRecoveredSilver79;
    namespace D=OuroborosConceptInventoryData62;
    CheckSlices(S::StatsAsset,S::StatsSize,S::Stats,&statsToken);
    CheckSlices(S::EquipmentArchAsset,S::EquipmentArchSize,S::EquipmentArch,&archToken);
    CheckSlices(S::EquipmentBaseAsset,S::EquipmentBaseSize,S::EquipmentBase,&statsToken);
    CheckSlices(S::IdentityPortraitAsset,S::IdentityPortraitSize,S::IdentityPortrait,&partyToken);
    CheckSlices(S::IdentityXPAsset,S::IdentityXPSize,S::IdentityXP,&statsToken);
    CheckSlices(S::PartyAsset,S::PartySize,S::Party,&partyToken);
    for(std::size_t slot=0;slot<5;++slot){
        CheckSlices(S::PartyAsset,S::PartySize,S::PartyNormal[slot],&partyToken);
        CheckSlices(S::PartyAsset,S::PartySize,S::PartySelected[slot],&partyToken);
    }

    const auto layout=OuroborosLayout::FitInventory(1920,1080,10);
    ImDrawList stats;
    I::Stats(&stats,layout);
    assert(stats.textures==0 && stats.images.size()==S::Stats.size()+S::IdentityPortrait.size()+S::IdentityXP.size());
    for(std::size_t i=0;i<stats.images.size();++i)
        assert(stats.images[i].texture==(i>=S::Stats.size()&&i<S::Stats.size()+S::IdentityPortrait.size()?&partyToken:&statsToken));
    ImDrawList party;
    I::Party(&party,layout);
    assert(party.images.size()==S::Party.size());
    for(const auto& image:party.images) assert(image.texture==&partyToken);
    for(std::size_t slot=0;slot<5;++slot)for(bool selected:{false,true}){
        ImDrawList one;I::PartySlot(&one,layout,slot,selected);
        assert(one.images.size()==(selected?S::PartySelected[slot].size():S::PartyNormal[slot].size()));
        for(const auto& image:one.images)assert(image.texture==&partyToken);
    }
    ImDrawList absentSlot;I::PartySlot(&absentSlot,layout,5,false);assert(absentSlot.images.empty());
    ImDrawList shell;
    I::Shell(&shell,layout);
    std::size_t archImages=0,baseImages=0,frameImages=0;
    for(const auto& image:shell.images) {
        if(image.texture==&archToken) ++archImages;
        else if(image.texture==&statsToken)++baseImages;
        else{assert(image.texture==&frameToken);++frameImages;}
    }
    assert(archImages==S::EquipmentArch.size()&&baseImages==S::EquipmentBase.size()&&frameImages==8);
    ImDrawList grid;I::GridFrame(&grid,layout);assert(grid.images.size()==8);
    for(const auto& image:grid.images)assert(image.texture==&frameToken);
    ImDrawList underlay;I::Underlay(&underlay,layout);assert(!underlay.images.empty());
    const auto hits=[&](float sceneX,float sceneY){
        const auto source=OuroborosInventoryLayout79::Scene({sceneX,sceneY,0,0});
        const auto p=layout.Map(OuroborosLayout::Approved(source));int count=0;
        for(int i=0;i<underlay.VtxBuffer.Size;i+=4){bool positive=false,negative=false;
            for(int j=0;j<4;++j){const auto a=underlay.VtxBuffer[i+j].pos,b=underlay.VtxBuffer[i+(j+1)%4].pos;
                const float cross=(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);positive|=cross>.001f;negative|=cross<-.001f;}
            if(!(positive&&negative))++count;
        }return count;
    };
    for(auto point:{std::array<float,2>{548,300},{548,500},{550,580},{68,96}})assert(hits(point[0],point[1])==0);
    assert(hits(230,400)==1&&hits(865,400)==1);

    const auto previousRequests=requests;
    assert(!I::RecoveredSilver(nullptr,layout,S::StatsAsset,S::StatsSize,S::Stats));
    assert(requests==previousRequests);
    ImDrawList unavailable;
    missingSilver=true;
    assert(!I::RecoveredSilver(&unavailable,layout,S::StatsAsset,S::StatsSize,S::Stats));
    assert(unavailable.images.empty());
    I::Party(&unavailable,layout);
    assert(unavailable.images.empty());
    I::Stats(&unavailable,layout);
    assert(unavailable.images.empty() && unavailable.textures==0);
    missingSilver=false; invalidSilverDimensions=true;
    ImDrawList invalid;
    assert(!I::RecoveredSilver(&invalid,layout,S::StatsAsset,S::StatsSize,S::Stats));
    assert(invalid.images.empty());
    std::cout << "R79 recovered silver integration passed: " << checkedImages
              << " slice commands across7 viewports and2 upload sizes; center arch/base, right stats/identity,"
                 " normal/raised live-party chrome, rounded frame slices, central world opening and missing assets checked (recording fixture; no rendering).\n";
}
