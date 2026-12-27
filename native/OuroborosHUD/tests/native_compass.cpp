#include "../src/NativeCompassRules.h"
#include <cassert>
#include <cmath>
#include <limits>
#include <set>
#include <string_view>

int main() {
    using namespace OuroborosNativeCompass;
    // Bounds come from the pinned official Vanilla and Nordic CNO FLA frames.
    for (const Bounds b : {Bounds{-180.65,8.60,182.10,36.60},
                           Bounds{-186.55,8.45,188.10,35.05},
                           Bounds{-203.55,11.90,204.40,36.50}}) {
        assert(Valid(b));
        const auto paths=Ornament(b),plates=Backplates(b);
        assert(paths.empty() && plates.empty()); // No obsolete box behind the native markers.
        const auto art=Materials(b);
        assert(art.size()==1);
        const auto& frame=art[0];
        assert(std::string_view(frame.asset)=="Ouroboros/compass_frame_r86.swf");
        for (double value:{frame.x,frame.y,frame.width,frame.height,frame.nativeWidth,frame.nativeHeight,frame.rotation})
            assert(std::isfinite(value));
        assert(frame.width>0 && frame.height>0 && frame.nativeWidth==1016. && frame.nativeHeight==161. && frame.rotation==0.);
        // Wider horizontal span with vanilla-compact vertical height and transparent interior.
        assert(std::abs(frame.width-(b.right-b.left)*1.16)<.01);
        const double expectedH=frame.nativeHeight*((b.right-b.left)*.88/frame.nativeWidth);
        assert(std::abs(frame.height-expectedH)<.01);
        assert(std::abs((frame.x+frame.width*.5)-(b.left+b.right)*.5)<.01);
        assert(std::abs((frame.y+frame.height*.5)-(b.top+b.bottom)*.5)<.5);
    }
    for (const Bounds b : {Bounds{0,0,0,0},Bounds{0,0,2000,30},
                           Bounds{0,0,300,std::numeric_limits<double>::infinity()}}) {
        assert(Ornament(b).empty());
        assert(Backplates(b).empty());
        assert(Materials(b).empty());
    }
    for (double width:{80.,1600.}) for (double height:{4.,180.}) {
        const auto art=Materials({0,0,width,height});
        assert(art.size()==1);
    }
    for(unsigned material:{0u,1u,2u}) {
        const auto ink=MetalInks(material);
        for(unsigned i=0;i<ink.size();++i){assert(ink[i].width==kMetalInks[i].width);assert(ink[i].offsetY==kMetalInks[i].offsetY);assert(ink[i].alpha==kMetalInks[i].alpha);}
        assert(BaseColour(material)!=0);
    }
    assert(MetalInks(1)[1].colour!=MetalInks(0)[1].colour);
    assert(MetalInks(2)[1].colour!=MetalInks(0)[1].colour);
    assert(kMaxArtChecks==600);
    assert(FrameAlpha(100,0)==0);
    assert(FrameAlpha(25,80)==25);
    assert(FrameAlpha(-5,100)==0);
    assert(FrameAlpha(100,std::numeric_limits<double>::quiet_NaN())==0);
}
