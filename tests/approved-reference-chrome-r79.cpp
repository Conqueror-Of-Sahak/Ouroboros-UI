// Production-header integration check. Records draw commands; no GPU/game.
#include "ui/OuroborosConceptInventory62.h"
#include <cassert>
#include <cmath>
#include <iostream>
#include <iomanip>
#include <string>

namespace I=FUI::OuroborosConceptInventory62;
namespace R=FUI::OuroborosApprovedReference79;
namespace A=FUI::OuroborosInventoryLayout79;
namespace L=FUI::OuroborosLayout;
namespace {
int atlasToken,outerToken;
constexpr std::string_view OuterAsset="r79/approved-outer-frame.png";
bool outerMissing=false;
int outerWidth=2048,outerHeight=1152;
bool atlasMissing=false;
int atlasWidth=1585,atlasHeight=992;
std::vector<std::string> requestedAssets;
std::size_t checkedCommands=0,checkedComponents=0,worldProbes=0,partyStates=0,outerPieces=0,repeatPieces=0;
float maximumBraidResidual=0;
constexpr std::array<std::array<float,2>,7> Viewports{{
    {1280,720},{1920,1080},{2560,1440},{3840,2160},
    {3440,1440},{1600,1200},{1024,768}}};
bool Near(float a,float b){return std::abs(a-b)<.004f;}
bool Finite(ImVec2 p){return std::isfinite(p.x)&&std::isfinite(p.y);}
ImVec2 Map(const L::Layout& l,float x,float y){
    constexpr float factor=1536.f/1672.f;
    return {l.offset.x+x*factor*l.scale,l.offset.y+y*factor*l.scale};
}
ImVec2 AtlasPoint(const L::Layout& l,float x,float y){
    constexpr float scale=941.f/992.f,offset=(1672.f-1585.f*scale)*.5f;
    return Map(l,offset+x*scale,y*scale);
}
L::Rect Dest(const L::Layout& l,L::Rect r){auto p=Map(l,r.x,r.y),q=Map(l,r.Right(),r.Bottom());return {p.x,p.y,q.x-p.x,q.y-p.y};}
void PointEqual(ImVec2 actual,ImVec2 expected){assert(Near(actual.x,expected.x)&&Near(actual.y,expected.y));}
std::size_t CommandCount(const R::Component& part){return part.patches.size()+part.quads.size();}
void CheckDraw(const ImDrawList& draw,float width,float height){
    assert(draw.textures==0&&draw.strokes==0);
    assert(draw.VtxBuffer.Size==static_cast<int>(draw.images.size()*4));
    for(const auto& image:draw.images){
        assert((image.texture==&atlasToken||image.texture==&outerToken)&&image.tint==IM_COL32_WHITE);
        for(const auto uv:{image.uv0,image.uv1}){
            assert(Finite(uv)&&uv.x>=0&&uv.x<=1&&uv.y>=0&&uv.y<=1);
        }
        ++checkedCommands;
    }
    for(const auto& vertex:draw.VtxBuffer.data){
        assert(Finite(vertex.pos));
        assert(vertex.pos.x>=0&&vertex.pos.x<=width+.004f);
        assert(vertex.pos.y>=0&&vertex.pos.y<=height+.004f);
    }
}
void CheckPart(const ImDrawList& draw,std::size_t start,const R::Component& part,L::Rect dest){
    assert(start+CommandCount(part)<=draw.images.size());
    assert(part.bounds.w>0&&part.bounds.h>0&&dest.w>0&&dest.h>0);
    const auto point=[&](float x,float y){return ImVec2{
        dest.x+(x-part.bounds.x)*dest.w/part.bounds.w,
        dest.y+(y-part.bounds.y)*dest.h/part.bounds.h};};
    std::size_t index=start;
    for(const auto& patch:part.patches){
        const auto& command=draw.images[index++];assert(command.texture==&atlasToken);
        PointEqual(command.lo,point(patch.target.x,patch.target.y));
        PointEqual(command.hi,point(patch.target.Right(),patch.target.Bottom()));
        PointEqual(command.uv0,{patch.source.x/1585.f,patch.source.y/992.f});
        PointEqual(command.uv1,{patch.source.Right()/1585.f,patch.source.Bottom()/992.f});
    }
    for(const auto& q:part.quads){
        const std::array<ImVec2,4> source{{{q.tl,q.top},{q.tr,q.top},{q.br,q.bottom},{q.bl,q.bottom}}};
        for(std::size_t j=0;j<4;++j){
            assert(Finite(source[j])&&source[j].x>=0&&source[j].x<=1585&&source[j].y>=0&&source[j].y<=992);
            PointEqual(draw.VtxBuffer.data[index*4+j].pos,point(source[j].x,source[j].y));
        }
        const auto& command=draw.images[index++];assert(command.texture==&atlasToken);
        PointEqual(command.uv0,{q.tl/1585.f,q.top/992.f});
        PointEqual(command.uv1,{q.br/1585.f,q.bottom/992.f});
    }
    ++checkedComponents;
}
int Hits(const ImDrawList& draw,ImVec2 point){
    int count=0;
    for(int i=0;i<draw.VtxBuffer.Size;i+=4){
        bool positive=false,negative=false;
        for(int j=0;j<4;++j){
            auto a=draw.VtxBuffer.data[i+j].pos,b=draw.VtxBuffer.data[i+(j+1)%4].pos;
            float cross=(b.x-a.x)*(point.y-a.y)-(b.y-a.y)*(point.x-a.x);
            positive|=cross>.0001f;negative|=cross<-.0001f;
        }
        if(!(positive&&negative))++count;
    }
    return count;
}
void DrawAll(ImDrawList& draw,const L::Layout& layout){
    I::Underlay(&draw,layout);I::Shell(&draw,layout);I::GridFrame(&draw,layout);
    I::Party(&draw,layout);I::Stats(&draw,layout);
}
}
namespace FUI::Theme {
bool RasterAssetInfo(const char* name,ImTextureID& texture,int& width,int& height){
    requestedAssets.emplace_back(name);
    // The newly approved2048x1152 outer frame is the only additional owner.
    // Arch, base, grid, portraits and stats still use the exact reference atlas.
    if(requestedAssets.back()==OuterAsset){texture=&outerToken;width=outerWidth;height=outerHeight;return !outerMissing;}
    assert(requestedAssets.back()==R::Asset);
    texture=&atlasToken;width=atlasWidth;height=atlasHeight;
    return !atlasMissing;
}
}
int main(int argc,char** argv){
    const bool geometry=argc==2&&std::string_view(argv[1])=="--geometry";
    if(geometry)std::cout<<std::setprecision(9)<<"[";
    assert(std::string_view(FUI::OuroborosConceptMaterial62::Asset())=="concepts-v2/black-leather-r62.png");
    assert(std::string_view(R::Asset)=="r79/approved-inventory-reference.png");
    assert(R::EquipmentArch.bounds.x==574&&R::EquipmentArch.bounds.y==170);
    assert(R::EquipmentBase.bounds.y==858&&R::EquipmentBase.patches.size()==2);
    assert(R::Grid.bounds.x==121&&R::Grid.bounds.y==265);
    const R::Component* partyParts[]{&R::Party0,&R::Party1,&R::Party2,&R::Party3,&R::Party4};
    for(const auto& viewport:Viewports){
        const auto layout=L::FitInventory(viewport[0],viewport[1],10);
        ImDrawList shell;I::Shell(&shell,layout);CheckDraw(shell,viewport[0],viewport[1]);
        std::size_t start=0;
        while(start<shell.images.size()&&shell.images[start].texture==&outerToken)++start;
        const std::size_t outerCount=start;
        assert(outerCount>8&&outerCount<=256);outerPieces+=outerCount;
        const auto outer=layout.outerFrame;
        const std::array<std::array<float,4>,4> corners{{{30,79,162,163},{1856,79,161,163},{30,906,162,163},{1856,906,161,163}}};
        std::array<std::size_t,4> cornerIndices{};std::array<unsigned,4> cornerMatches{};
        std::array<std::vector<ImDrawList::Image>,4> rails;
        const auto texelNear=[](float x,float y){return std::abs(x-y)<.003f;};
        for(std::size_t j=0;j<outerCount;++j){
            const auto& command=shell.images[j];const float x=command.uv0.x*2048,y=command.uv0.y*1152;
            const float w=(command.uv1.x-command.uv0.x)*2048,h=(command.uv1.y-command.uv0.y)*1152;
            assert(w>0&&h>0);const float sx=(command.hi.x-command.lo.x)/w,sy=(command.hi.y-command.lo.y)/h;
            assert(sx>0&&sy>0);const float residual=std::abs(sx/sy-1.f);
            assert(command.lo.x>=outer.x-.004f&&command.lo.y>=outer.y-.004f&&command.hi.x<=outer.Right()+.004f&&command.hi.y<=outer.Bottom()+.004f);
            bool corner=false;
            for(std::size_t k=0;k<corners.size();++k){const auto r=corners[k];if(texelNear(x,r[0])&&texelNear(y,r[1])&&texelNear(w,r[2])&&texelNear(h,r[3])){corner=true;cornerIndices[k]=j;++cornerMatches[k];assert(residual<.0001f);}}
            if(corner)continue;
            if((texelNear(y,79)||texelNear(y,906))&&texelNear(h,163)){
                const bool bottom=texelNear(y,906);const float repeatX=bottom?945.f:865.f;
                rails[bottom?1:0].push_back(command);
                if(texelNear(x,repeatX)){
                    const float periods=w/154.f;assert(periods>=.9999f&&periods<=4.0001f&&std::abs(periods-std::round(periods))<.0001f);
                    // Whole original braid periods, with only the small residual
                    // needed to meet the intact right transition. A stretched
                    // full rail (the4x flattened-braid regression) fails here.
                    assert(residual<.02f);maximumBraidResidual=(std::max)(maximumBraidResidual,residual);++repeatPieces;
                }else{
                    assert((texelNear(x,192)&&texelNear(w,repeatX-192))||(texelNear(x,repeatX+616)&&texelNear(w,1856-repeatX-616)));
                    assert(residual<.0001f);
                }
            }else{
                const bool right=texelNear(x,1856);assert(texelNear(x,30)||right);
                assert(texelNear(y,242)&&texelNear(w,right?161:162)&&h<=664.003f);
                assert(residual<.0001f);rails[right?3:2].push_back(command);
            }
        }
        for(auto count:cornerMatches)assert(count==1);
        const auto& tl=shell.images[cornerIndices[0]];const auto& tr=shell.images[cornerIndices[1]];
        const auto& bl=shell.images[cornerIndices[2]];const auto& br=shell.images[cornerIndices[3]];
        for(int edge=0;edge<4;++edge){
            auto& tiles=rails[edge];assert(!tiles.empty());const bool horizontal=edge<2;
            std::sort(tiles.begin(),tiles.end(),[&](const auto& a,const auto& b){return horizontal?a.lo.x<b.lo.x:a.lo.y<b.lo.y;});
            float at=horizontal?tl.hi.x:tl.hi.y;
            for(const auto& tile:tiles){assert(Near(horizontal?tile.lo.x:tile.lo.y,at));at=horizontal?tile.hi.x:tile.hi.y;}
            assert(Near(at,horizontal?tr.lo.x:bl.lo.y));
        }
        for(const auto* part:{&R::EquipmentArch,&R::EquipmentBase}){
            CheckPart(shell,start,*part,Dest(layout,part->target));start+=CommandCount(*part);
            // Reflow moves the center column; its artwork must retain uniform
            // source proportions rather than stretching to fill the new gap.
            assert(Near(part->target.w/part->bounds.w,part->target.h/part->bounds.h));
        }
        assert(start==shell.images.size());
        ImDrawList grid;I::GridFrame(&grid,layout);CheckDraw(grid,viewport[0],viewport[1]);
        assert(grid.images.size()>CommandCount(R::Grid));
        const auto gridDest=Dest(layout,R::Grid.target);const float cornerScale=gridDest.h/R::Grid.bounds.h;
        const auto mapAxis=[](float p,float start,float length,float out,float extent,float scale){
            const float distance=p-start,corner=48.f*scale;
            if(distance<=48.f)return out+distance*scale;
            if(distance>=length-48.f)return out+extent-(length-distance)*scale;
            return out+corner+(distance-48.f)*(extent-2*corner)/(length-96.f);
        };
        for(std::size_t n=0;n<grid.images.size();++n)for(std::size_t k=0;k<4;++k){
            const auto uv=grid.images[n].uv[k];
            PointEqual(grid.VtxBuffer.data[n*4+k].pos,{
                mapAxis(uv.x*1585.f,R::Grid.bounds.x,R::Grid.bounds.w,gridDest.x,gridDest.w,cornerScale),
                mapAxis(uv.y*992.f,R::Grid.bounds.y,R::Grid.bounds.h,gridDest.y,gridDest.h,cornerScale)});
        }
        ++checkedComponents;
        ImDrawList stats;I::Stats(&stats,layout);CheckDraw(stats,viewport[0],viewport[1]);start=0;
        for(const auto* part:{&R::Stats,&R::IdentityPortrait,&R::IdentityXP}){
            CheckPart(stats,start,*part,Dest(layout,part->target));start+=CommandCount(*part);
        }
        assert(start==stats.images.size());
        ImDrawList underlay;I::Underlay(&underlay,layout);CheckDraw(underlay,viewport[0],viewport[1]);
        assert(!underlay.images.empty());
        for(const auto& image:underlay.images){
            PointEqual(image.uv0,{600.5f/1585.f,160.5f/992.f});PointEqual(image.uv1,image.uv0);
        }
        if(geometry){
            if(viewport!=Viewports.front())std::cout<<",";
            std::cout<<"{\"viewport\":["<<viewport[0]<<","<<viewport[1]<<"],\"outer\":[";
            for(std::size_t i=0;i<outerCount;++i){if(i)std::cout<<",";const auto& q=shell.images[i];std::cout<<"{\"rect\":["<<q.lo.x<<","<<q.lo.y<<","<<q.hi.x<<","<<q.hi.y<<"],\"uv\":["<<q.uv0.x<<","<<q.uv0.y<<","<<q.uv1.x<<","<<q.uv1.y<<"]}";}
            std::cout<<"],\"underlay\":[";
            for(std::size_t i=0;i<underlay.images.size();++i){if(i)std::cout<<",";std::cout<<"[";for(int j=0;j<4;++j){if(j)std::cout<<",";const auto p=underlay.VtxBuffer.data[i*4+j].pos;std::cout<<"["<<p.x<<","<<p.y<<"]";}std::cout<<"]";}
            std::cout<<"]}";
        }
        // The scalloped aperture exposes the world; surrounding material stays filled.
        for(const auto p:{ImVec2{802.3f,240.7f},ImVec2{680.3f,325.7f},ImVec2{925.3f,325.7f},ImVec2{802.3f,500.7f},ImVec2{802.3f,850.7f}}){
            auto at=AtlasPoint(layout,p.x,p.y);at.x+=50.757271f*1536.f/1672.f*layout.scale;
            assert(Hits(underlay,at)==0);++worldProbes;
        }
        for(const auto p:{ImVec2{280.3f,500.7f},ImVec2{1260.3f,600.7f},ImVec2{680.3f,285.7f}}){
            auto at=AtlasPoint(layout,p.x,p.y);
            if(p.x<700&&p.x>600)at.x+=50.757271f*1536.f/1672.f*layout.scale;
            assert(Hits(underlay,at)==1);++worldProbes;
        }
        // Each selection raises only that portrait; all five lower edges stay attached.
        for(int selected=-1;selected<5;++selected){
            ImDrawList party;start=0;
            for(std::size_t slot=0;slot<5;++slot){
                const auto before=party.images.size();I::PartySlot(&party,layout,slot,static_cast<int>(slot)==selected);
                const auto r=static_cast<int>(slot)==selected?A::PartySelectedRects[slot]:A::PartyRects[slot];
                CheckPart(party,before,*partyParts[slot],Dest(layout,{r.x,r.y,r.w,r.h}));
                assert(Near(A::PartySelectedRects[slot].Bottom(),A::PartyRects[slot].Bottom()));
                assert(A::PartySelectedRects[slot].y<A::PartyRects[slot].y);
                start+=CommandCount(*partyParts[slot]);
            }
            assert(start==party.images.size());CheckDraw(party,viewport[0],viewport[1]);++partyStates;
        }
        ImDrawList invalidSlot;const auto count=requestedAssets.size();I::PartySlot(&invalidSlot,layout,5,true);
        assert(invalidSlot.images.empty()&&requestedAssets.size()==count);
    }
    const auto layout=L::FitInventory(1920,1080,10);auto previous=requestedAssets.size();
    I::Underlay(nullptr,layout);I::Shell(nullptr,layout);I::GridFrame(nullptr,layout);I::Party(nullptr,layout);I::Stats(nullptr,layout);
    assert(requestedAssets.size()==previous);
    for(int failure=0;failure<4;++failure){
        atlasMissing=failure==0;atlasWidth=failure==1?0:failure==2?1584:1585;atlasHeight=failure==3?991:992;
        ImDrawList unavailable;DrawAll(unavailable,layout);
        assert(unavailable.images.size()>8&&unavailable.images.size()<=256&&unavailable.VtxBuffer.Size==static_cast<int>(unavailable.images.size()*4)&&unavailable.textures==0);
        for(const auto& image:unavailable.images)assert(image.texture==&outerToken);
    }
    atlasMissing=false;atlasWidth=1585;atlasHeight=992;
    for(int failure=0;failure<4;++failure){
        outerMissing=failure==0;outerWidth=failure==1?0:failure==2?2047:2048;outerHeight=failure==3?1151:1152;
        ImDrawList unavailable;I::Shell(&unavailable,layout);
        assert(unavailable.images.size()==CommandCount(R::EquipmentArch)+CommandCount(R::EquipmentBase));
        for(const auto& image:unavailable.images)assert(image.texture==&atlasToken);
    }
    outerMissing=false;outerWidth=2048;outerHeight=1152;
    ImDrawList restored;DrawAll(restored,layout);assert(!restored.images.empty());CheckDraw(restored,1920,1080);
    if(geometry){std::cout<<"]\n";return 0;}
    std::cout<<"{\"passed\":true,\"viewports\":7,\"commandsChecked\":"<<checkedCommands
        <<",\"outerPiecesChecked\":"<<outerPieces<<",\"braidRepeatPiecesChecked\":"<<repeatPieces<<",\"maximumBraidAspectResidual\":"<<maximumBraidResidual
        <<",\"componentMappingsChecked\":"<<checkedComponents<<",\"worldOpeningProbes\":"<<worldProbes
        <<",\"partyCompositionStates\":"<<partyStates<<",\"missingOrInvalidAtlasCases\":4,\"missingOrInvalidOuterCases\":4,"
          "\"oldSubstituteAssetRequests\":0,\"gpuRendered\":false,\"skyrimTested\":false}\n";
}
