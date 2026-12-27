#include "ui/OuroborosFogMorphMath.h"
#include <cassert>
#include <limits>
using namespace FUI::OuroborosFogMorphMath;
int main() {
    // Open from an empty surface; switching must start with the old page intact.
    auto open=At(0,2.f,true),tab=At(0,2.f,false);
    assert(open.active&&open.outgoing==1&&open.incoming==1);
    assert(open.incomingCoverage==1.f&&Coverage(.9f,open.incomingCoverage)==0);
    assert(tab.active&&tab.outgoing==0&&tab.incoming==1);
    assert(std::abs(At(.26875f,1.075f,true).incoming-.84375f)<.00001f);
    float old=0,next=1;
    for(int i=0;i<1000;++i){
        const float t=i/1000.f,phase=t*t*(3-2*t);
        const auto value=At(t,1.f,false);
        assert(value.active&&std::abs(value.outgoing-phase)<.00001f);
        assert(std::abs(value.incomingCoverage-(1-phase))<.00001f);
        assert(value.outgoing>=old&&value.incoming<=next);
        old=value.outgoing;next=value.incoming;
    }
    for(bool opening:{false,true}) {
        for(float age:{2.f,3.f,9.f,-.1f,std::numeric_limits<float>::quiet_NaN()}) {
            const auto p=At(age,2.f,opening);
            assert(!p.active&&p.incoming==0); // settled rendering returns to sharp original
        }
        assert(!At(.1f,0,opening).active);
        assert(!At(.1f,std::numeric_limits<float>::infinity(),opening).active);
    }
    // At a shared time, different spatial samples have different coverage.
    // A single global opacity would fail this check.
    assert(Coverage(.2f,.5f)==0&&Coverage(.8f,.5f)==1);
    for(int i=0;i<=100;++i) {
        const float n=i/100.f;
        assert(Coverage(n,0)==1&&Coverage(n,1)==0);
        float previous=1;
        for(int j=0;j<=100;++j){const float v=Coverage(n,j/100.f);assert(v<=previous);previous=v;}
    }
}
