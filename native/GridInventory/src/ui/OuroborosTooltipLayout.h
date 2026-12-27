#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

// Pure text and placement rules. The renderer supplies the real font metrics;
// item facts and their instance identity remain owned by Grid::DrawItemTooltip.
namespace FUI::OuroborosTooltipLayout {
struct Rect {
    float x=0,y=0,w=0,h=0;
    constexpr float Right() const { return x+w; }
    constexpr float Bottom() const { return y+h; }
    constexpr bool Contains(float px,float py) const {
        return px>=x && py>=y && px<=Right() && py<=Bottom();
    }
};
struct Run { std::string text; std::uint32_t colour=0xffffffffu; float gap=0; };
// Typed visual roles avoid parsing translated labels or guessing that a Slots
// value is the item's gold value. The existing owners still supply every fact.
enum class RowRole { Body,Title,Rarity,Category,Weight,Value,Effect,Metadata,Context };
struct Row { std::vector<Run> runs; float indent=0; bool separator=false; RowRole role=RowRole::Body; std::string value{}; };
// Display grouping is separate from the provider's numeric value and role.
inline std::string GroupInteger(std::string_view value){
    const std::size_t first=!value.empty()&&(value[0]=='-'||value[0]=='+')?1u:0u;
    if(value.size()<=first)return std::string(value);
    for(std::size_t i=first;i<value.size();++i)if(value[i]<'0'||value[i]>'9')return std::string(value);
    std::string result(value);
    for(std::size_t at=result.size();at>first+3;){at-=3;result.insert(at,1,',');}
    return result;
}
struct PlacedRun { std::string text; std::uint32_t colour; float x,y,w,fontSize; };
struct FontMetrics { float height,linePitch; };
struct TextBlock {
    std::vector<PlacedRun> runs;
    std::vector<float> rules;
    float height=0;
};

// Advance by a complete UTF-8 code point, including for a long unbroken word.
// Invalid bytes are kept as individual bytes for the font's replacement glyph.
inline std::size_t NextCodePoint(std::string_view text,std::size_t at) {
    if(at>=text.size())return text.size();
    const auto c=static_cast<unsigned char>(text[at]);
    const std::size_t n=c<0x80?1:(c&0xe0)==0xc0?2:(c&0xf0)==0xe0?3:(c&0xf8)==0xf0?4:1;
    if(at+n>text.size())return at+1;
    for(std::size_t i=1;i<n;++i)
        if((static_cast<unsigned char>(text[at+i])&0xc0)!=0x80)return at+1;
    return at+n;
}

template<class Measure>
std::string OneLine(std::string_view text,float width,const Measure& measure){
    std::string flat(text);for(char& c:flat)if(c=='\r'||c=='\n')c=' ';
    if(measure(flat)<=width)return flat;
    const std::string ellipsis="…";if(measure(ellipsis)>width)return {};
    std::size_t at=0,best=0;
    while(at<flat.size()){at=NextCodePoint(flat,at);if(measure(std::string_view(flat).substr(0,at))+measure(ellipsis)>width)break;best=at;}
    while(best&&flat[best-1]==' ')--best;
    return flat.substr(0,best)+ellipsis;
}

template<class MetricsForRow,class Measure>
TextBlock FlowWithStyles(const std::vector<Row>& rows,std::size_t first,std::size_t last,
                        float width,float ruleGap,const MetricsForRow& metricsForRow,
                        const Measure& measureAtSize) {
    TextBlock result;
    if(width<=0 || first>=rows.size())return result;
    last=(std::min)(last,rows.size());
    float y=0,lastDescent=0;
    for(std::size_t ri=first;ri<last;++ri) {
        const auto& row=rows[ri];
        if(row.separator) {
            if(y>0) {result.rules.push_back(y+ruleGap*.5f);y+=ruleGap;}
            continue;
        }
        if(row.runs.empty())continue;
        const auto metrics=metricsForRow(ri);
        const float fontHeight=metrics.height;
        if(fontHeight<=0)continue;
        const float linePitch=(std::max)(fontHeight,metrics.linePitch);
        const auto measure=[&](std::string_view text){return measureAtSize(text,fontHeight);};
        const float indent=(std::clamp)(row.indent,0.f,(std::max)(0.f,width-fontHeight));
        float x=indent;
        bool emitted=false;
        const auto newline=[&]{x=indent;y+=linePitch;};
        const auto put=[&](std::string_view text,std::uint32_t colour,float advance) {
            if(!text.empty())result.runs.push_back({std::string(text),colour,x,y,advance,fontHeight});
            x+=advance;emitted=true;
        };
        for(const auto& run:row.runs) {
            if(x>indent) x+=(std::max)(0.f,run.gap);
            const std::string_view text=run.text;
            for(std::size_t at=0;at<text.size();) {
                if(text[at]=='\r'){++at;continue;}
                if(text[at]=='\n'){newline();emitted=true;++at;continue;}
                if(text[at]==' ' || text[at]=='\t') {
                    const auto start=at;
                    while(at<text.size() && (text[at]==' ' || text[at]=='\t'))++at;
                    // Preserve deliberate leading spaces in provider text.
                    // A wrap never carries a trailing space to the next line.
                    if(x>indent || !emitted) {
                        const float advance=measure(text.substr(start,at-start));
                        if(x+advance<=width)x+=advance;else newline();
                    }
                    continue;
                }
                const auto start=at;
                while(at<text.size() && text[at]!=' ' && text[at]!='\t' && text[at]!='\n' && text[at]!='\r')
                    at=NextCodePoint(text,at);
                auto word=text.substr(start,at-start);
                float advance=measure(word);
                if(x>indent && x+advance>width)newline();
                while(!word.empty()) {
                    advance=measure(word);
                    if(x+advance<=width+.01f){put(word,run.colour,advance);break;}
                    // Find a complete-code-point prefix that fits. This path
                    // is for unusually long names, IDs and unspaced scripts.
                    std::size_t cut=0,next=0;
                    float fitting=0;
                    while(next<word.size()) {
                        next=NextCodePoint(word,next);
                        const float candidate=measure(word.substr(0,next));
                        if(x+candidate>width+.01f)break;
                        cut=next;fitting=candidate;
                    }
                    if(!cut) {cut=NextCodePoint(word,0);fitting=measure(word.substr(0,cut));}
                    put(word.substr(0,cut),run.colour,fitting);
                    word.remove_prefix(cut);
                    if(!word.empty())newline();
                }
            }
        }
        if(emitted){y+=linePitch;lastDescent=linePitch-fontHeight;}
    }
    result.height=result.runs.empty()?0.f:y-lastDescent;
    if(!result.rules.empty())result.height=(std::max)(result.height,result.rules.back()+ruleGap*.5f);
    return result;
}

template<class Measure>
TextBlock Flow(const std::vector<Row>& rows,std::size_t first,std::size_t last,
               float width,float fontHeight,float linePitch,float ruleGap,const Measure& measure) {
    return FlowWithStyles(rows,first,last,width,ruleGap,
        [=](std::size_t){return FontMetrics{fontHeight,linePitch};},
        [&](std::string_view text,float){return measure(text);});
}

struct Metrics {
    float width=420,headerHeight=144,footerHeight=32,sideInset=26;
    // Final art supplies this safe text origin. Long titles extend into the
    // quiet middle; the entire ornamental header always retains its aspect.
    float titleTop=32,bodyGap=8,tailGap=8,screenMargin=8,pairGap=10;
};
struct Card {
    Rect outer{},header{},footer{},pinned{},body{},model{},contentClip{};
    float artScale=1,contentHeight=0,maxScroll=0;
    bool allTextScrolls=false;
};
// Legacy source geometry is retained for archived reference readers. Active
// R79 tooltip sizing is content-driven in OuroborosTooltipContent79.h.
struct ReferenceSpec {
    Rect bounds,title,rarity,category,model,weight,value,body,footer,bodyText;
    std::array<float,6> fonts{}; // title, rarity, category, facts, body, footer
    float rowPitch=0,bulletTextOffset=0;
};
inline Rect ReferenceRect(const Rect& source,const ReferenceSpec& spec,float factor) {
    return {(source.x-spec.bounds.x)*factor,(source.y-spec.bounds.y)*factor,source.w*factor,source.h*factor};
}
inline float ReferenceWidth(float viewportWidth,float scale,bool comparison,bool detail=false) {
    const float margin=8.f*scale,gap=10.f*scale;
    const float available=(std::max)(1.f,viewportWidth-2*margin-(comparison?gap:0.f));
    return (std::min)((detail?790.f:600.f)*scale,available/(comparison?2.f:1.f));
}
inline Card FitReference(float width,float viewportHeight,float scale,const ReferenceSpec& spec) {
    Card card;
    const float maximum=(std::max)(1.f,viewportHeight-16.f*scale);
    const float a=(std::min)(width/spec.bounds.w,maximum/spec.bounds.h);
    card.artScale=a;card.outer={0,0,spec.bounds.w*a,spec.bounds.h*a};
    card.pinned=ReferenceRect(spec.title,spec,a);
    card.model=ReferenceRect(spec.model,spec,a);
    card.body=ReferenceRect(spec.body,spec,a);
    card.footer=ReferenceRect(spec.footer,spec,a);
    card.header={0,0,card.outer.w,card.body.y};
    card.contentClip=card.body;
    return card;
}
// Remove an unused horizontal reading band while translating, never scaling,
// the original lower corners. The renderer clips source UVs at both cut edges.
struct ReferenceCut {
    float begin=0,end=0;
    float Removed() const {return (std::max)(0.f,end-begin);}
};
inline ReferenceCut CompactReference(Card& card,const ReferenceSpec& spec,
                                    float contentHeight,float ledgerRule,float lowerCap) {
    const float a=card.artScale;
    if(!(a>0))return {};
    const float visible=(std::min)(card.body.h,(std::max)(0.f,contentHeight));
    const float begin=contentHeight<=.01f?ledgerRule:spec.body.y+visible/a+16.f;
    ReferenceCut cut{(std::min)(begin,lowerCap),lowerCap};
    if(cut.Removed()<=.01f)return {};
    card.outer.h-=cut.Removed()*a;
    card.footer.y-=cut.Removed()*a;
    card.body.h=visible;card.contentClip=card.body;
    card.maxScroll=(std::max)(0.f,contentHeight-visible);
    return cut;
}
inline float Width(float viewportWidth,float scale,bool comparison,const Metrics& m={}) {
    const float margin=m.screenMargin*scale;
    const float available=(std::max)(1.f,viewportWidth-2*margin-(comparison?m.pairGap*scale:0.f));
    return (std::max)(1.f,(std::min)(m.width*scale,available/(comparison?2.f:1.f)));
}
inline Card Fit(float width,float viewportHeight,float scale,float pinnedHeight,
                float bodyHeight,float allHeight,const Metrics& m={}) {
    Card c;
    c.artScale=width/m.width;
    const float a=c.artScale;
    const float maximum=(std::max)(1.f,viewportHeight-2*m.screenMargin*scale);
    const float header=m.headerHeight*a,footer=m.footerHeight*a;
    const float titleTop=m.titleTop*a,bodyGap=m.bodyGap*a,tail=m.tailGap*a;
    float pinnedBottom=(std::max)(header,titleTop+pinnedHeight);
    // A pathological multi-paragraph item name must not consume the entire
    // reading viewport. In that case all text scrolls together, at the same
    // font size. Nothing is removed or hidden behind a permanent title block.
    c.allTextScrolls=pinnedBottom>maximum*.48f;
    if(c.allTextScrolls) {pinnedHeight=0;pinnedBottom=header;bodyHeight=allHeight;}
    const float bodyTop=pinnedBottom+bodyGap;
    const float natural=bodyTop+bodyHeight+tail+footer;
    const float height=(std::min)(maximum,(std::max)(header+footer+2*bodyGap,natural));
    c.outer={0,0,width,height};
    c.header={0,0,width,header};
    c.footer={0,height-footer,width,footer};
    c.pinned={m.sideInset*a,titleTop,width-2*m.sideInset*a,pinnedHeight};
    c.body={m.sideInset*a,bodyTop,width-2*m.sideInset*a,(std::max)(1.f,height-footer-tail-bodyTop)};
    c.contentHeight=bodyHeight;
    c.maxScroll=(std::max)(0.f,bodyHeight-c.body.h);
    return c;
}
inline void Move(Card& c,float x,float y) {
    const auto place=[&](Rect& r){r.x+=x;r.y+=y;};
    place(c.outer);place(c.header);place(c.footer);place(c.pinned);place(c.body);place(c.model);place(c.contentClip);
}
// Content uses the user's font scale, independent of card width. If two cards
// leave too little room for a side-by-side header, put the model above the
// title. No text or ornament is squashed to keep an arbitrary column count.
struct ModelHeader {Rect title{},model{};float bottom=0;bool stacked=false;};
inline ModelHeader Header(float width,float scale,float titleHeight,const Metrics& m={}) {
    const float inset=(std::min)(m.sideInset*scale,width*.15f);
    const float inner=(std::max)(1.f,width-2*inset),top=m.titleTop*scale;
    const float size=(std::min)(112.f*scale,inner),gap=16.f*scale;
    ModelHeader h;h.stacked=inner-size-gap<160.f*scale;
    h.model={width-inset-size,top,size,size};
    h.title={inset,top,h.stacked?inner:inner-size-gap,titleHeight};
    if(h.stacked){h.model.x=inset+(inner-size)*.5f;h.title.y=h.model.Bottom()+12.f*scale;}
    h.bottom=(std::max)(h.title.Bottom(),h.model.Bottom());return h;
}
inline Card FitModel(float width,float viewportHeight,float scale,float titleHeight,
                     float bodyHeight,const Metrics& m={}) {
    Card c;c.artScale=scale;
    const auto header=Header(width,scale,titleHeight,m);
    const float maximum=(std::max)(1.f,viewportHeight-2*m.screenMargin*scale);
    const float footer=m.footerHeight*scale,tail=m.tailGap*scale,gap=m.bodyGap*scale;
    const float bodyTop=header.bottom+gap;
    const float natural=bodyTop+bodyHeight+tail+footer;
    const float height=(std::min)(maximum,natural);
    const float inset=header.title.x,inner=width-2*inset;
    c.outer={0,0,width,height};c.header={0,0,width,header.bottom};
    c.footer={0,height-footer,width,footer};c.pinned=header.title;c.model=header.model;
    c.contentClip={inset,m.titleTop*scale,inner,(std::max)(1.f,height-footer-tail-m.titleTop*scale)};
    c.allTextScrolls=header.bottom>maximum*.48f;
    c.body={inset,bodyTop,inner,c.allTextScrolls?bodyHeight:(std::max)(1.f,height-footer-tail-bodyTop)};
    c.contentHeight=c.allTextScrolls?bodyTop+bodyHeight-c.contentClip.y:bodyHeight;
    c.maxScroll=(std::max)(0.f,c.contentHeight-(c.allTextScrolls?c.contentClip.h:c.body.h));
    return c;
}
// Hover cards share the inventory content area. Its existing screen margin
// becomes the clearance above the live gamepad footer; Details is a separate
// focus owner and continues to use the complete screen.
inline Rect AboveFooter(Rect viewport,float footerTop) {
    if(!std::isfinite(footerTop))return viewport;
    const float bottom=(std::clamp)(footerTop,viewport.y+1.f,(std::max)(viewport.y+1.f,viewport.Bottom()));
    viewport.h=bottom-viewport.y;return viewport;
}
struct Placement { Rect primary,comparison; };
// Inventory hover cards occupy the character bay. Their placement is stable
// while focus walks between cells, and never uses the hovered grid cell as an
// anchor. Details retains its independent, full-screen reading layout.
inline Rect CharacterHoverArea(Rect viewport,Rect character,float footerTop) {
    viewport=AboveFooter(viewport,footerTop);
    if(character.w<=0||character.h<=0||
       !std::isfinite(character.x+character.y+character.w+character.h))return viewport;
    const float left=(std::max)(viewport.x,character.x),top=(std::max)(viewport.y,character.y);
    const float right=(std::min)(viewport.Right(),character.Right());
    const float bottom=(std::min)(viewport.Bottom(),character.Bottom());
    return right>left&&bottom>top?Rect{left,top,right-left,bottom-top}:viewport;
}
inline float CharacterReadingHeight(Rect area,bool comparison,float scale) {
    // Two hover cards stack at their normal width. Reserve caption clearance
    // above each card; FitReference supplies the remaining reading margins.
    return comparison?(std::max)(1.f,(area.h-40.f*scale)*.5f):area.h;
}
inline Placement PlaceOverCharacter(Rect area,Rect primary,Rect comparison,float scale) {
    const bool paired=comparison.w>0&&comparison.h>0;
    const float margin=8.f*scale,gap=32.f*scale,caption=paired?24.f*scale:0.f;
    const float total=primary.h+(paired?comparison.h+gap:0.f);
    const float top=area.y+margin+caption,bottom=area.Bottom()-margin;
    const float y=(std::clamp)(area.y+caption+(area.h-caption-total)*.5f,
                               top,(std::max)(top,bottom-total));
    const auto center=[&](float width){return area.x+(area.w-width)*.5f;};
    return {{center(primary.w),y,primary.w,primary.h},
            paired?Rect{center(comparison.w),y+primary.h+gap,comparison.w,comparison.h}:Rect{}};
}
inline Placement Place(Rect viewport,Rect primary,Rect comparison,float anchorX,float anchorY,
                       float cursorX,float cursorY,float scale,const Metrics& m={}) {
    const float margin=m.screenMargin*scale,gap=m.pairGap*scale;
    const float left=viewport.x+margin,right=viewport.Right()-margin;
    const float top=viewport.y+margin,bottom=viewport.Bottom()-margin;
    float x=std::isfinite(anchorX)?anchorX:cursorX+24*scale;
    float y=std::isfinite(anchorY)?anchorY:cursorY-20*scale;
    if(x+primary.w>right)x=cursorX-primary.w-24*scale;
    x=(std::clamp)(x,left,(std::max)(left,right-primary.w));
    y=(std::clamp)(y,top,(std::max)(top,bottom-primary.h));
    Placement p{{x,y,primary.w,primary.h},{}};
    if(comparison.w>0 && comparison.h>0) {
        float cx=x+primary.w+gap;
        if(cx+comparison.w>right)cx=x-comparison.w-gap;
        if(cx<left) {
            // Width() has already reserved two readable columns. Reposition
            // the pair together rather than overlapping or shrinking fonts.
            cx=left;p.primary.x=left+comparison.w+gap;
        }
        p.comparison={cx,(std::clamp)(y,top,(std::max)(top,bottom-comparison.h)),comparison.w,comparison.h};
    }
    return p;
}
inline float Scroll(float offset,float wheel,float linePitch,float maximum) {
    if(!std::isfinite(offset))offset=0;
    if(!std::isfinite(wheel))wheel=0;
    return (std::clamp)(offset-wheel*linePitch*3.f,0.f,(std::max)(0.f,maximum));
}
} // namespace FUI::OuroborosTooltipLayout
