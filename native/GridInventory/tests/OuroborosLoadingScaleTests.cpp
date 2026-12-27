#include "game/OuroborosLoadingScale.h"
#include "ui/OuroborosBookSelection.h"
#include <array>
#include <cassert>
#include <cmath>
#include <limits>
#include <vector>
#include <iostream>
struct Data {void* loadNIF;float initialScale;std::array<float,3> initialTranslationOffset;};
struct Form {Data* loadNIFData;};
int main() {
    int model=1;
    Data normal{&model,2,{1,2,3}},zero{&model,0,{}},negative{&model,-1,{}},
        nan{&model,std::numeric_limits<float>::quiet_NaN(),{}},
        inf{&model,std::numeric_limits<float>::infinity(),{}},missing{nullptr,5,{}};
    Form a{&normal},alias{&normal},b{&zero},c{&negative},d{&nan},e{&inf},f{&missing},empty{nullptr};
    std::array<Form*,9> forms{&a,&alias,&b,&c,&d,&e,&f,&empty,nullptr};
    assert(FUI::OuroborosLoadingScale::Apply(forms)==0);
    assert(normal.initialScale==2 && (normal.initialTranslationOffset==std::array<float,3>({1,2,3})));
    assert(FUI::OuroborosLoadingScale::Apply(forms)==0); // Legacy callers cannot compound a transform.
    assert(normal.initialScale==2 && (normal.initialTranslationOffset==std::array<float,3>({1,2,3})));
    assert(zero.initialScale==0 && negative.initialScale==-1 && std::isnan(nan.initialScale));
    assert(std::isinf(inf.initialScale) && missing.initialScale==5);
    Data invalidOffset{&model,2,{0,std::numeric_limits<float>::infinity(),0}};
    Form badOffset{&invalidOffset};std::array<Form*,1> invalidForms{&badOffset};
    assert(FUI::OuroborosLoadingScale::Apply(invalidForms)==0);
    assert(invalidOffset.initialScale==2 && std::isinf(invalidOffset.initialTranslationOffset[1]));
    // The model keeps both its original centering and full record scale.
    Data centred{&model,4,{-8,12,-20}};Form centredForm{&centred};
    std::array<Form*,1> centredForms{&centredForm};
    assert(FUI::OuroborosLoadingScale::Apply(centredForms)==0);
    assert(centred.initialScale==4 && (centred.initialTranslationOffset==std::array<float,3>({-8,12,-20})));
    const std::array<float,3> pivot{2,-3,5};
    for(int i=0;i<3;++i)assert(centred.initialScale*pivot[i]+centred.initialTranslationOffset[i]==0);
    for(float w:{12.f,32.f,101.f,324.f,1920.f})for(float h:{12.f,32.f,65.f,230.f}) {
        double area=0;int count=0;const float scale=FUI::OuroborosFrameR25::Scale(w,h,7),cap=48*scale,rail=40*scale;
        assert(FUI::OuroborosBookSelection::Frame(0,0,w,h,7,
            [&](float x,float y,float pw,float ph,float u,float v,float uw,float vh){
                ++count;area+=pw*ph;
                assert(pw>0&&ph>0&&x>=0&&y>=0&&x+pw<w+.001f&&y+ph<h+.001f);
                assert(u>=0&&v>=0&&u+uw<=1105.001f&&v+vh<=1424.001f);
                assert(std::abs(pw/uw-ph/vh)<.00001f);
                assert(x+pw<=cap+.001f || x>=w-cap-.001f || y+ph<=cap+.001f || y>=h-cap-.001f);
            }));
        assert(count>=8);
        assert(std::abs(area-(4*cap*cap+2*(h-2*cap)*rail+2*(w-2*cap)*rail))<.04);
    }
    assert(!FUI::OuroborosBookSelection::Frame(0,0,0,5,2,[](auto...){assert(false);}));
    const std::array<std::uint8_t,12> original{0,20,40,0,30,60,90,128,100,128,255,255};
    auto pixels=original;
    FUI::OuroborosBookSelection::ApplyContrast("Data/SKSE/Plugins/GridInventory_ink/ouroboros_housing_surface_v035.png",pixels.data(),pixels.size());
    assert(pixels==original); // Container backgrounds never receive selection contrast.
    for(const auto path:{"ouroboros_hooked_frame_r25.png","Data/SKSE/Plugins/GridInventory_ink/ouroboros_hooked_frame_r25.png","Data\\SKSE\\Plugins\\GridInventory_ink\\ouroboros_hooked_frame_r25.png"}) {
        pixels=original;FUI::OuroborosBookSelection::ApplyContrast(path,pixels.data(),pixels.size());
        assert(pixels==original); // Preserve recesses and highlights; no blanket gain.
    }
    std::cout<<"Loading records remain unmodified at full authored scale, including aliases/repeated calls, and 20 proportional border sizes passed.\n";
}
