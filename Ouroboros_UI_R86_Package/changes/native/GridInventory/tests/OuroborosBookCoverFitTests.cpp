#include "ui/OuroborosBookCoverFit.h"
#include "ui/OuroborosBookCoverAssets.h"
#include "ui/OuroborosStatsLayout.h"
#include "ui/OuroborosBrownLeather.h"
#include "ui/OuroborosBackdropFeather.h"
#include <cassert>
#include <cmath>
#include <iostream>
#include <limits>

namespace {
using namespace FUI;
using namespace OuroborosLayout;
namespace Cover=OuroborosBookCoverFit;
namespace Styles=OuroborosBookCoverStyles;
using Kind=Styles::SurfaceKind;
bool Inside(Rect inner,Rect outer) {
    return inner.x>=outer.x-.002f && inner.y>=outer.y-.002f &&
        inner.Right()<=outer.Right()+.002f && inner.Bottom()<=outer.Bottom()+.002f;
}
bool Close(double a,double b,double tolerance=.002) { return std::abs(a-b)<=tolerance; }
double Area(const Cover::Polygon& polygon) {
    double area=0;
    for(std::size_t i=0;i<polygon.size;++i) {
        const auto& a=polygon.points[i];const auto& b=polygon.points[(i+1)%polygon.size];
        area+=double(a.x)*b.y-double(a.y)*b.x;
    }
    return std::abs(area)*.5;
}
double Area(const Cover::Quad& quad) {
    Cover::Polygon polygon{};polygon.size=quad.size();
    std::copy(quad.begin(),quad.end(),polygon.points.begin());return Area(polygon);
}
Rect Source(const Styles::Region& region) {
    return {region.source[0],region.source[1],region.source[2],region.source[3]};
}
void Surface(Rect target,const Styles::Region& region,Cover::Mode mode=Cover::Mode::Intact) {
    const auto source=Source(region);const auto placement=Cover::Place(target,source,mode);assert(placement);
    assert(Inside(placement->source,source) && Inside(placement->area,target));
    const auto& from=placement->source;const auto& to=placement->area;
    assert(Close(to.w/from.w,to.h/from.h,.000005)); // one uniform physical scale
    if(mode==Cover::Mode::Intact) {
        // All four corners and complete rails remain in the one source region.
        assert(from.x==source.x && from.y==source.y && from.w==source.w && from.h==source.h);
        assert(Close(to.x+to.w*.5f,target.x+target.w*.5f));
        assert(Close(to.y+to.h*.5f,target.y+target.h*.5f));
        assert(Close(to.w,target.w)||Close(to.h,target.h));
    }else {
        assert(to.x==target.x && to.y==target.y && to.w==target.w && to.h==target.h);
        assert(Close(from.x+from.w*.5f,source.x+source.w*.5f));
        assert(Close(from.y+from.h*.5f,source.y+source.h*.5f));
    }
    // Adjacent UI regions are clipped samples of one placement. They cannot
    // restart the material phase or draw an enclosing frame around the grid.
    const float middle=to.x+to.w*.47f;
    const Rect a{to.x,to.y,middle-to.x,to.h},b{middle,to.y,to.Right()-middle,to.h};
    const auto left=Cover::Clip(*placement,a),right=Cover::Clip(*placement,b);assert(left&&right);
    assert(Close(left->source.Right(),right->source.x,.001));
    assert(Close(left->area.w+right->area.w,to.w));
    for(const auto& piece:{*left,*right}) {
        assert(Inside(piece.source,source));
        const Point p{piece.area.x+piece.area.w*.37f,piece.area.y+piece.area.h*.53f};
        const auto before=Cover::SourcePoint(*placement,p),after=Cover::SourcePoint(piece,p);
        assert(Close(before.x,after.x,.001)&&Close(before.y,after.y,.001));
    }
}
void Arch(const Styles::Region& source) {
    const auto layout=FitInventory(2560,1440,10);
    const auto shell=InventoryShell(layout);const auto placement=Cover::Material(shell,source,layout.scale);assert(placement);
    assert(Inside(layout.grid,placement->area));
    double metal=0,painted=0;
    for(const auto& region:OuroborosBrownLeather::HousingAreas(layout))
        if(const auto patch=Cover::Clip(*placement,region))painted+=double(patch->area.w)*patch->area.h;
    OuroborosBrownLeather::ArchStrips(layout,[&](const auto& strip) {
        metal+=Area(strip.metal);
        for(const auto* shape:{&strip.left,&strip.right}) {
            const auto polygon=Cover::Clip(*shape,placement->area);
            assert(Close(Area(polygon),Area(*shape),.15));painted+=Area(polygon);
            for(std::size_t i=0;i<polygon.size;++i) {
                const auto point=Cover::SourcePoint(*placement,polygon.points[i]);
                assert(point.x>=placement->source.x-.01f&&point.x<=placement->source.Right()+.01f);
                assert(point.y>=placement->source.y-.01f&&point.y<=placement->source.Bottom()+.01f);
            }
        }
    });
    // Material ends at the original silhouette. The complete original arch
    // mapping (including its transparent world opening) is the only overlay.
    assert(Close(painted+metal,double(placement->area.w)*placement->area.h,2));
}
}
int main() {
    static_assert(Styles::Styles.size()==1 && Styles::Default==0);
    static_assert(Styles::Brightness==1.f && Styles::Channel==255 && Styles::FrameBrightness==1.f);
    static_assert(Styles::Resolve("broken-umber").id=="ash-silver");
    static_assert(Styles::Resolve("  MOSS-EMERALD\t").id=="ash-silver");
    static_assert(Styles::Resolve("../outside.png").id=="ash-silver");
    static_assert(Styles::Resolve("").id=="ash-silver");
    namespace Assets=OuroborosBookCoverAssets;
    unsigned materials=0,crests=0,frames=0;
    for(std::size_t index=0;index<Styles::Styles.size();++index) {
        const auto& material=Assets::Material(index);assert(material.Present());
        assert(Inside(Source(material),{0,0,material.imageWidth,material.imageHeight}));
        for(const float scale:{.65f,1.f,1.5f,2.5f}) {
            // Long and short material regions keep identical source density.
            // Their one contiguous crop exposes more height, never tiles.
            const auto shortFit=Cover::Material({19,27,360*scale,150*scale},material,scale);
            const auto tallFit=Cover::Material({19,27,360*scale,700*scale},material,scale);
            assert(shortFit&&tallFit);
            assert(Inside(shortFit->source,Source(material))&&Inside(tallFit->source,Source(material)));
            assert(Close(shortFit->source.w,tallFit->source.w));
            assert(Close(shortFit->area.w/shortFit->source.w,shortFit->area.h/shortFit->source.h,.000005));
            assert(Close(tallFit->area.w/tallFit->source.w,tallFit->area.h/tallFit->source.h,.000005));
            const auto large=Cover::Material({0,0,2800*scale,1500*scale},material,scale);assert(large);
            assert(Inside(large->source,Source(material)));
            ++materials;
        }
        Arch(material);
        const auto& crest=Assets::Crest(index);
        const bool expected=false;assert(crest.Present()==expected);
        if(expected){++crests;Surface({870,-20,90,90},crest);}
    }
    assert(crests==0);
    for(std::size_t kind=1;kind<5;++kind) {
        const auto& frame=Assets::Frame(static_cast<Kind>(kind));assert(frame.assembled);
        for(const float scale:{.65f,1.f,1.5f,2.5f}){
            const Rect bounds{19,27,frame.image.reference[0]*scale,frame.image.reference[1]*scale};
            const auto fit=Cover::Assemble(bounds,frame);assert(fit);
            const auto mask=Cover::MaterialMask(bounds,frame);assert(mask.size==4);
            for(const auto& corner:fit->corners){
                assert(Inside(corner.area,bounds));
                assert(Inside(corner.source,{0,0,frame.image.imageWidth,frame.image.imageHeight}));
                assert(Close(corner.area.w/corner.source.w,corner.area.h/corner.source.h,.000001));
            }
            assert(fit->corners[0].area.Right()<fit->corners[1].area.x);
            assert(fit->corners[0].area.Bottom()<fit->corners[2].area.y);
            for(const auto& rail:fit->rails)assert(rail.active);
            assert(Area(Cover::Clip(Cover::Rectangle(bounds),mask))<=double(bounds.w)*bounds.h+.1);
            ++frames;
        }
    }
    const auto& wide=Assets::Frame(Kind::Wide);assert(wide.assembled);
    for(const Rect bounds:{Rect{-76.933333f,-40,1642.933333f,865},Rect{10,20,1516,800},Rect{0,0,1280,720}}){
        const auto fit=Cover::Assemble(bounds,wide);assert(fit);
        const float s=(std::min)(bounds.w/1642.933333f,bounds.h/865.f);
        assert(Close(s,fit->scale,.000001));
        for(std::size_t i=0;i<4;++i){
            const auto& patch=fit->corners[i];const auto source=Cover::Source(wide.corners[i].source);
            assert(Inside(patch.area,bounds));
            assert(patch.source.x==source.x&&patch.source.y==source.y&&patch.source.w==source.w&&patch.source.h==source.h);
            assert(Close(patch.area.w/source.w,patch.area.h/source.h,.000001));
            assert(Close(patch.area.w/source.w,wide.corners[i].referenceScale*s,.000001));
            const auto& rail=fit->rails[i];const auto& spec=wide.rails[i];assert(rail.active&&spec.profileSize>2);
            assert(Close(rail.nodes[1].thickness,spec.thickness*s));
            assert(Close(rail.nodes[2].thickness,spec.thickness*s));
            assert(Close(rail.nodes[1].along-rail.nodes[0].along,spec.joinLength*s));
            assert(Close(rail.nodes[3].along-rail.nodes[2].along,spec.joinLength*s));
            assert(rail.nodes[2].along>rail.nodes[1].along);
            for(std::size_t j=0;j<spec.profileSize;++j)for(float channel:spec.profile[j])assert(channel>=0&&channel<=255);
        }
        // Full source corners remain comfortably visible without occupying
        // the previous 230px of live menu content.
        for(const auto& corner:fit->corners)assert(corner.area.w>=65*s && corner.area.w<=80*s);
        const auto mask=Cover::MaterialMask(bounds,wide);assert(mask.size==4);
        assert(Close(mask.points[0].x,bounds.x+2*s));
        assert(Close(mask.points[0].y,bounds.y+2*s));
        ++frames;
    }
    // Compact Norse corners now clear the spell artwork at their normal size.
    // The Magic owner keeps the same intact ornaments and all live content.
    static_assert(Assets::MagicUpperCornerMultiplier==1.f);
    const Rect menu{10,20,1516,800};
    const auto regular=Cover::Assemble(menu,wide);
    const auto magic=Cover::Assemble(menu,wide,Assets::MagicUpperCornerMultiplier);
    assert(regular&&magic);
    for(std::size_t i=0;i<4;++i){
        const auto& a=regular->corners[i];const auto& b=magic->corners[i];
        const float factor=1.f;
        assert(a.source.x==b.source.x&&a.source.y==b.source.y&&a.source.w==b.source.w&&a.source.h==b.source.h);
        assert(Close(b.area.w,a.area.w*factor)&&Close(b.area.h,a.area.h*factor));
        if(i>=2)assert(a.area.x==b.area.x&&a.area.y==b.area.y);
    }
    assert(Close(magic->corners[1].area.Right(),regular->corners[1].area.Right()));
    assert(Close(magic->rails[0].nodes[0].along,magic->corners[0].area.Right()-wide.rails[0].overlap*magic->scale));
    assert(Close(magic->rails[3].nodes[0].along,magic->corners[1].area.Bottom()-wide.rails[3].overlap*magic->scale));
    for(const float scale:{.65f,1.f,1.5f,2.5f})for(const bool dialogue:{false,true}){
        const Rect content{100,90,480*scale,260*scale};
        const auto fit=Cover::Dynamic(content,Assets::Dynamic,scale,dialogue);assert(fit);
        assert(Inside(content,fit->bounds));
        const float outset=dialogue?4*scale:0;
        assert(Close(fit->bounds.x,content.x-outset));
        assert(Close(fit->bounds.h,content.h+2*outset));
        for(const auto& corner:fit->frame.corners){
            assert(Close(corner.area.w/corner.source.w,corner.area.h/corner.source.h,.000001));
            assert(Close((std::max)(corner.area.w,corner.area.h),(dialogue?32:38)*scale));
            assert(Inside(corner.area,fit->bounds));
        }
        for(const auto& rail:fit->frame.rails)assert(rail.active);
    }
    assert(!Cover::Place({0,0,0,40},{0,0,100,100}));
    assert(!Cover::Place({0,0,40,40},{0,0,0,100}));
    assert(!Cover::Place({0,0,40,std::numeric_limits<float>::quiet_NaN()},{0,0,100,100}));
    assert(!Cover::Clip(Cover::Patch{{0,0,100,100},{0,0,10,10}},{11,11,20,20}));
    assert(!Cover::Material({0,0,100,100},Assets::Material(0),0));
    assert(OuroborosBackdropFeather::kCenterAlpha==204);
    assert(OuroborosBackdropFeather::Alpha(0)==0 && OuroborosBackdropFeather::Alpha(1)==204);
    std::cout<<"R61: "<<materials<<" stable material fits, "<<frames<<" complete assembled frame fits, proportional corners, continuous rails, authored colour, two optional crests and measured arch aperture passed.\n";
}
