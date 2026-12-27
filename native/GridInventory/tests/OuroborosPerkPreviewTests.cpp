#include "ui/OuroborosPerkRules.h"
#include "ui/OuroborosPreviewRules.h"
#include "ui/OuroborosMagicLayout.h"
#include "ui/OuroborosConceptArtR43.h"
#include "ui/OuroborosNavigationRules.h"
#include <array>
#include <cassert>
#include <iostream>
int main() {
    namespace P=FUI::OuroborosPerkRules;
    namespace V=FUI::OuroborosPreviewRules;
    namespace N=FUI::OuroborosNavigationRules;
    const std::array<P::Point,6> graph{{{0,0},{0,-2},{-2,-2},{2,-2},{0,-5},{2,0}}};
    assert(P::Neighbour(graph,0,{0,-1})==1);
    assert(P::Neighbour(graph,1,{-1,0})==2);
    assert(P::Neighbour(graph,1,{1,0})==3);
    assert(P::Neighbour(graph,4,{0,-1})==4);
    assert(P::Neighbour({},0,{1,0})==0);
    FUI::OuroborosPageModel::Camera camera;camera.zoom=camera.target=6;
    P::Reveal(camera,{40,50},300,240,30);
    const auto visible=camera.Map({40,50},{});
    assert(visible.x<=120&&visible.y<=90);
    P::Confirmation confirm;confirm.Open(101,100,3);
    assert(confirm.Open()&&!confirm.CanConfirm(3)&&confirm.CanConfirm(4));
    confirm.Cancel();assert(!confirm.CanConfirm(5));
    assert(N::IsGrid(N::Destination::kSkills)&&!N::IsNative(N::Destination::kSkills));
    assert(N::Matches(N::Destination::kSkills,{true})&&!N::Matches(N::Destination::kSkills,{false,true}));
    // The old frame cannot flash on a new source, even when its MDOB is shared.
    V::CaptureGate capture;capture.Select(10,25);assert(!capture.Ready(26,true,true));
    capture.Prepare(26);assert(!capture.Ready(26,true,true));assert(capture.Ready(27,true,true));
    assert(!capture.Ready(27,true,false)); // model alone does not prove the selected source
    capture.Select(11,27);assert(!capture.Ready(27,true,true));assert(!capture.Ready(28,true,true));
    capture.Prepare(28);assert(!capture.Ready(28,true,true));
    assert(!capture.Ready(29,false,true)&&!capture.Ready(29,true,false)&&capture.Ready(29,true,true));
    capture.Select(0,29);assert(!capture.Ready(30,true,true));
    const std::array<std::uint32_t,8> candidates{10,11,10,0,12,13,14,15};
    auto window=V::Window(candidates,12,4);assert((window==std::vector<std::uint32_t>{12,10,11,13}));
    using namespace FUI::OuroborosMagicLayout;
    for(auto size:{FUI::OuroborosLayout::Point{1280,720},{1920,1080},{2560,1440},{3440,1440},{3840,2160},{1600,1200}}){
        const auto l=FUI::OuroborosMagicLayout::Fit(size.x,size.y,17);const auto square=Fixed(l,LivePreview);
        assert(std::abs(square.w/square.h-445.f/290.f)<.01f);const auto column=Panel(l,Preview);
        assert(square.x>=column.x&&square.Right()<=column.Right()&&square.y>=column.y&&square.Bottom()<=column.Bottom());
        // Keep the complete live model within the current reference column.
        const auto backing=PreviewBacking(l),aperture=PreviewAperture(l);
        assert(aperture.w>aperture.h);
        assert(aperture.x>=backing.x&&aperture.Right()<=backing.Right()+.01f);
        assert(aperture.y>=backing.y&&aperture.Bottom()<=backing.Bottom()+.01f);
        assert(std::abs(square.x-(column.x+52*K*l.scale))<.01f);
        assert(std::abs(square.y-(column.y+102*K*l.scale))<.01f);
        assert(std::abs(square.Bottom()-(column.y+392*K*l.scale))<.01f); // facts remain below the model
        float minX=square.Right(),minY=square.Bottom(),maxX=square.x,maxY=square.y;
        assert(FUI::OuroborosConceptArtR43::Frame(square.x,square.y,square.w,square.h,1.25f*l.scale,1254,1254,
            [&](float sx,float sy,float sw,float sh,float x,float y,float w,float h){
                assert(sx>=0&&sy>=0&&sx+sw<=1254&&sy+sh<=1254);
                assert(std::abs(w/sw-h/sh)<.00001f);
                minX=std::min(minX,x);minY=std::min(minY,y);maxX=std::max(maxX,x+w);maxY=std::max(maxY,y+h);
                assert(x>=square.x-.01f&&y>=square.y-.01f&&x+w<=square.Right()+.01f&&y+h<=square.Bottom()+.01f);
            }));
        assert(std::abs((maxX-minX)-square.w)<.01f&&std::abs((maxY-minY)-square.h)<.01f);
    }
    std::cout<<"Custom perk routing, directional navigation, confirmation, live source freshness, model warming and current preview geometry passed\n";
}
