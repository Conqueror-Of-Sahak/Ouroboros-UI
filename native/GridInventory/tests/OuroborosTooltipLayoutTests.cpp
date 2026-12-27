#include "ui/OuroborosTooltipLayout.h"
#include "ui/OuroborosTooltipArt.h"
#include "ui/OuroborosBookCoverFit.h"
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosBrownLeather.h"
#include <cassert>
#include <cmath>
#include <iostream>
#include <string>

namespace L=FUI::OuroborosTooltipLayout;
namespace A=FUI::OuroborosTooltipArt;
static bool Near(float a,float b){return std::fabs(a-b)<.03f;}
static std::string WithoutSpaces(std::string_view text) {
    std::string result;
    for(const char c:text)if(c!=' '&&c!='\t'&&c!='\r'&&c!='\n')result+=c;
    return result;
}
static float Measure(std::string_view text) {
    float width=0;
    for(std::size_t i=0;i<text.size();i=L::NextCodePoint(text,i))
        width+=static_cast<unsigned char>(text[i])>=0x80?17.f:text[i]==' '?4.f:8.f;
    return width;
}
int main() {
    const std::string longName="An exceptionally long item name with a forged enchantment signature "+std::string(200,'W');
    const std::string multilingual="조각된 방패 · 守护者之剑 · شمشیرِ آتش";
    const std::string description="Absorbs health and restores stamina. The full description must remain readable without reducing the text size. ";
    std::string longLore;
    for(int i=0;i<180;++i)longLore+=description;
    std::vector<L::Row> rows{
        {{{longName,0xffd6d8d2,0}},0,false},
        {{{"Common · 0 enchantment points",0xffd6d8d2,0}},0,false},
        {{{"Damage 72",0xffa0b0c0,0},{"(+14)",0xff00ff00,8}},0,false},
        {{{"Temper +25%",0xff00ff00,0}},0,false},
        {{},0,true},
        {{{multilingual,0xffffffff,0}},24,false},
        {{{longLore,0xffffffff,0}},0,false}
    };
    const auto flow=L::Flow(rows,0,rows.size(),300,17,21,8,Measure);
    std::string reconstructed;
    bool sawDamage=false,sawDiff=false;
    for(const auto& run:flow.runs) {
        assert(run.x>=0 && run.x+run.w<=300.03f);
        assert(run.y>=0 && run.y+17<=flow.height+.03f);
        reconstructed+=WithoutSpaces(run.text);
        if(run.text=="Damage")sawDamage=run.colour==0xffa0b0c0;
        if(run.text=="(+14)")sawDiff=run.colour==0xff00ff00;
        for(std::size_t i=0;i<run.text.size();) {
            const auto next=L::NextCodePoint(run.text,i);
            assert(next>i && next<=run.text.size());i=next;
        }
    }
    std::string expected;
    for(const auto& row:rows)for(const auto& run:row.runs)expected+=WithoutSpaces(run.text);
    assert(reconstructed==expected && sawDamage && sawDiff);
    assert(flow.height>10000 && flow.rules.size()==1);

    // An explicit newline and a colored same-line stat preserve their order.
    const std::vector<L::Row> lines{{{{"Alpha\nBeta",1,0},{"Gamma",2,8}},0,false}};
    const auto split=L::Flow(lines,0,lines.size(),300,17,21,8,Measure);
    assert(split.runs.size()==3 && Near(split.runs[0].y,0));
    assert(Near(split.runs[1].y,21) && Near(split.runs[2].y,21));
    assert(split.runs[2].x>split.runs[1].x+split.runs[1].w);

    // Title typography has its own measured width and height. Its larger font
    // also survives the all-text scroll path for an unusually long name.
    const auto styled=L::FlowWithStyles(rows,0,rows.size(),300,8,
        [](std::size_t row){return row==0?L::FontMetrics{22,26}:L::FontMetrics{17,21};},
        [](std::string_view text,float size){return Measure(text)*size/17.f;});
    reconstructed.clear();
    bool sawLargeTitle=false,sawNormalBody=false;
    for(const auto& run:styled.runs) {
        assert(run.x>=0 && run.x+run.w<=300.03f);
        assert(run.y+run.fontSize<=styled.height+.03f);
        sawLargeTitle|=run.fontSize==22;
        sawNormalBody|=run.fontSize==17;
        reconstructed+=WithoutSpaces(run.text);
    }
    assert(sawLargeTitle && sawNormalBody && reconstructed==expected);
    assert(styled.height>flow.height);

    for(const auto viewport: {L::Rect{0,0,1280,720},L::Rect{0,0,1920,1080},
        L::Rect{0,0,2560,1440},L::Rect{0,0,3440,1440},L::Rect{0,0,3840,2160},L::Rect{0,0,1280,1024},L::Rect{0,0,640,480}}) {
        for(const float scale:{.75f,1.f,1.5f,2.f})for(bool paired:{false,true}) {
            const float width=L::Width(viewport.w,scale,paired);
            for(unsigned tier=0;tier<5;++tier) {
                const auto m=A::Metrics(tier);
                const auto shortCard=L::FitModel(width,viewport.h,scale,38*scale,150*scale,m);
                const auto longCard=L::FitModel(width,viewport.h,scale,58*scale,12000*scale,m);
                assert(longCard.maxScroll>0);
                assert(longCard.outer.h<=viewport.h-2*m.screenMargin*scale+.03f);
                assert(longCard.pinned.Bottom()<=longCard.body.y+.03f);
                assert(longCard.model.Bottom()<=longCard.body.y+.03f);
                assert(Near(longCard.model.w,longCard.model.h));
                assert(longCard.model.w>0 && longCard.model.Right()<=longCard.outer.Right());
                assert(Near(longCard.artScale,scale)); // font/corner scale never follows a squeezed width
                const bool disjoint=longCard.pinned.Right()<=longCard.model.x || longCard.pinned.y>=longCard.model.Bottom();
                assert(disjoint); // actual model viewport cannot cover any title or rarity text
                const auto clip=longCard.allTextScrolls?longCard.contentClip:longCard.body;
                assert(clip.Bottom()<=longCard.footer.y+.03f);
                assert(Near(longCard.maxScroll,longCard.contentHeight-clip.h));
                for(const auto cursor:{L::Rect{0,0,0,0},L::Rect{viewport.w,0,0,0},
                    L::Rect{0,viewport.h,0,0},L::Rect{viewport.w,viewport.h,0,0},
                    L::Rect{viewport.w*.5f,viewport.h*.5f,0,0}}) {
                    const auto placed=L::Place(viewport,longCard.outer,paired?shortCard.outer:L::Rect{},
                        cursor.x+24*scale,cursor.y-20*scale,cursor.x,cursor.y,scale);
                    const auto inside=[&](const L::Rect& r){return r.x>=0 && r.y>=0 && r.Right()<=viewport.w+.03f && r.Bottom()<=viewport.h+.03f;};
                    assert(inside(placed.primary));
                    if(paired){assert(inside(placed.comparison));assert(placed.primary.Right()<=placed.comparison.x||placed.comparison.Right()<=placed.primary.x);}
                }
                const auto titleOverflow=L::FitModel(width,viewport.h,scale,12000*scale,150*scale,m);
                assert(titleOverflow.allTextScrolls && Near(titleOverflow.pinned.h,12000*scale));
                assert(titleOverflow.maxScroll>12000*scale-titleOverflow.outer.h);
            }
        }
    }
    // The 2K Gold hover card previously covered the live gamepad action rail.
    // Exercise all five tiers and both card modes against the actual footer,
    // including small/ultrawide viewports and independent text scales. Longer
    // copy scrolls; neither model geometry nor font/corner scale is reduced.
    for(const auto screen:{L::Rect{0,0,2560,1440},L::Rect{0,0,1920,1080},
        L::Rect{0,0,1280,720},L::Rect{0,0,3440,1440},L::Rect{0,0,640,480}}){
        {
            const auto layout=FUI::OuroborosLayout::FitInventory(screen.w,screen.h,10);
            const auto footer=FUI::OuroborosBrownLeather::Footer(layout);
            const auto viewport=L::AboveFooter(screen,footer.y);
            assert(Near(viewport.Bottom(),footer.y));
            for(float scale:{.75f,1.f,1.5f,2.f})for(bool paired:{false,true})for(unsigned tier=0;tier<5;++tier){
                const auto metrics=A::Metrics(tier);
                const float width=L::Width(viewport.w,scale,paired);
                const auto card=L::FitModel(width,viewport.h,scale,58*scale,12000*scale,metrics);
                const auto positioned=L::Place(viewport,card.outer,paired?card.outer:L::Rect{},
                    screen.w*.7f,screen.h,screen.w*.5f,screen.h,scale,metrics);
                const auto clear=[&](const L::Rect& r){return r.Bottom()<=footer.y-metrics.screenMargin*scale+.03f;};
                assert(clear(positioned.primary));if(paired)assert(clear(positioned.comparison));
                assert(card.maxScroll>0 && Near(card.artScale,scale));
                assert(Near(card.model.w,L::Header(width,scale,58*scale,metrics).model.w));
            }
        }
    }
    const auto standard=L::Header(420,1,48);
    assert(!standard.stacked && Near(standard.title.w,240) && Near(standard.model.w,112));
    const auto narrow=L::Header(300,1,48);
    assert(narrow.stacked && narrow.title.y>narrow.model.Bottom() && Near(narrow.model.w,112));
    assert(L::Scroll(0,1,21,100)==0);
    assert(L::Scroll(0,-1,21,100)==63);
    assert(L::Scroll(63,-9,21,100)==100);
    assert(L::Scroll(100,9,21,100)==0);
    assert(L::Scroll(90,0,21,20)==20);
    // R63 uses one full source plate per rarity. Every ornament shares one
    // uniform source scale; none is recreated as a thin rail or corner patch.
    namespace R=FUI::OuroborosTooltipReference63;
    for(unsigned tier=0;tier<5;++tier) {
        const auto& art=A::For(tier);const auto& ref=art.layout;
        assert(ref.bounds.w>1300 && ref.bounds.h>800);
        assert(!art.border.empty() && art.border.size()<6500);
        assert(art.patches.empty());
        assert(art.modelFeather.empty()); // one continuous material, no glyph-shaped fill patches
        for(const auto& q:art.border){
            assert(q.tl>=ref.bounds.x-.01f && q.tr<=ref.bounds.Right()+.01f);
            assert(q.bl>=ref.bounds.x-.01f && q.br<=ref.bounds.Right()+.01f);
            assert(q.top>=ref.bounds.y-.01f && q.bottom<=ref.bounds.Bottom()+.01f);
            assert(q.tr>=q.tl && q.br>=q.bl && q.bottom>q.top);
        }
        for(const auto& patch:art.patches){
            assert(Near(patch.source.w,patch.destination.w));
            assert(Near(patch.source.h,patch.destination.h)); // unchanged grain density
            assert(patch.source.x>=0 && patch.source.y>=0);
            assert(patch.source.Right()<=1671 && patch.source.Bottom()<=941);
        }
        if(tier)assert(std::string(A::For(tier-1).asset)!=art.asset);
        for(const auto screen:{L::Rect{0,0,1280,720},L::Rect{0,0,1920,1080},
            L::Rect{0,0,2560,1440},L::Rect{0,0,3440,1440},L::Rect{0,0,3840,2160},
            L::Rect{0,0,1280,1024},L::Rect{0,0,640,480}}){
            const auto layout=FUI::OuroborosLayout::FitInventory(screen.w,screen.h,10);
            const auto footer=FUI::OuroborosBrownLeather::Footer(layout);
            const auto view=L::AboveFooter(screen,footer.y);
            for(float scale:{.75f,1.f,1.5f,2.f})for(bool paired:{false,true})for(bool details:{false,true}){
                const float width=L::ReferenceWidth(view.w,scale,paired,details);
                const auto card=L::FitReference(width,view.h,scale,ref);
                assert(Near(card.outer.w/card.outer.h,ref.bounds.w/ref.bounds.h));
                assert(Near(card.outer.w/ref.bounds.w,card.outer.h/ref.bounds.h));
                assert(Near(card.model.w/card.model.h,ref.model.w/ref.model.h));
                assert(Near(card.artScale,card.outer.w/ref.bounds.w));
                const auto inside=[&](const L::Rect& r){return r.x>=0 && r.y>=0 && r.Right()<=card.outer.Right()+.03f && r.Bottom()<=card.outer.Bottom()+.03f;};
                for(const auto& r:{ref.title,ref.rarity,ref.category,ref.model,ref.weight,ref.value,ref.body,ref.footer})assert(inside(L::ReferenceRect(r,ref,card.artScale)));
                const auto disjoint=[](const L::Rect& a,const L::Rect& b){return a.Right()<=b.x||b.Right()<=a.x||a.Bottom()<=b.y||b.Bottom()<=a.y;};
                for(const auto& r:{ref.title,ref.rarity,ref.category})assert(disjoint(r,ref.model));
                assert(disjoint(ref.weight,ref.value));assert(card.body.Bottom()<card.footer.y);
                for(const auto cursor:{L::Rect{0,0,0,0},L::Rect{screen.w,0,0,0},L::Rect{0,screen.h,0,0},L::Rect{screen.w,screen.h,0,0}}){
                    const auto placed=L::Place(view,card.outer,paired?card.outer:L::Rect{},cursor.x,cursor.y,cursor.x,cursor.y,scale);
                    const auto visible=[&](const L::Rect& r){return r.x>=0 && r.y>=0 && r.Right()<=view.Right()+.03f && r.Bottom()<=view.Bottom()-8*scale+.03f;};
                    assert(visible(placed.primary));if(paired){assert(visible(placed.comparison));assert(disjoint(placed.primary,placed.comparison));}
                }
            }
        }
    }
    // R70: plain items collapse their absent effect row. Complete lower caps
    // translate at the same scale; long enchantments retain the reading window.
    const std::array<float,5> lowerCaps{837.f,811.f,837.f,837.f,846.f};
    for(unsigned tier=0;tier<5;++tier)for(float width:{280.f,600.f,790.f}){
        const auto& art=A::For(tier);const auto& ref=art.layout;
        const float tail=(std::min)(lowerCaps[tier],art.dividers[2].y);
        auto empty=L::FitReference(width,1440,1,ref),longCard=empty;
        const auto original=empty;
        const auto cut=L::CompactReference(empty,ref,0,art.dividers[1].y,tail);
        assert(cut.Removed()>0 && empty.outer.h<original.outer.h);
        assert(Near(empty.artScale,original.artScale));
        assert(Near(empty.model.x,original.model.x)&&Near(empty.model.y,original.model.y));
        assert(Near(empty.model.w,original.model.w)&&Near(empty.model.h,original.model.h));
        assert(empty.body.h==0 && empty.maxScroll==0);
        assert(Near(empty.outer.h,original.outer.h-cut.Removed()*original.artScale));
        assert(cut.begin==art.dividers[1].y && cut.end<=lowerCaps[tier]);
        assert(ref.weight.y+46.f*1.15f<cut.begin && ref.value.y+46.f*1.15f<cut.begin);
        const auto retained=L::CompactReference(longCard,ref,12000,art.dividers[1].y,tail);
        assert(retained.Removed()==0&&Near(longCard.outer.h,original.outer.h));
        auto shortCard=original;
        L::CompactReference(shortCard,ref,46*original.artScale,art.dividers[1].y,tail);
        assert(shortCard.body.h>=46*original.artScale-.03f);
        assert(shortCard.outer.h<=original.outer.h&&shortCard.outer.h>=empty.outer.h);
    }
    const L::Row weight{{{"Weight",0xffffffffu,0}},0,false,L::RowRole::Weight,"0.25"};
    const L::Row value{{{"Value",0xffffffffu,0}},0,false,L::RowRole::Value,"1200"};
    const L::Row slots{{{"Slots",0xffffffffu,0}},0,false,L::RowRole::Metadata,"1"};
    assert(weight.role!=value.role && value.role!=slots.role);
    assert(weight.value=="0.25" && value.value=="1200" && slots.value=="1");
    assert(L::OneLine("Steel Plate Armor",80,Measure).ends_with("…"));
    assert(L::OneLine("Ring",300,Measure)=="Ring");
    assert(Measure(L::OneLine(multilingual,200,Measure))<=200);
    assert(L::GroupInteger("1200")=="1,200" && L::GroupInteger("1000000")=="1,000,000");
    assert(L::GroupInteger("0")=="0" && L::GroupInteger("-1234")=="-1,234" && L::GroupInteger("0.25")=="0.25");
    std::cout<<"Five original tier borders, one continuous material, typed Weight/Value ledger, intact frame/model aspect, complete UTF-8 text, long-description scroll and paired edge fitting at seven viewport shapes passed.\n";
}
