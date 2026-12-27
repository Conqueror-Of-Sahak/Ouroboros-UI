#pragma once
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosBookCoverStyles.h"
#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <optional>

// One authored image per surface. Framed artwork is contained intact using
// one scale; only explicitly unframed material regions may be cover-cropped.
// Subregion and arch clips preserve the coordinates of that same image.
namespace FUI::OuroborosBookCoverFit {
using OuroborosLayout::Point;
using OuroborosLayout::Rect;
enum class Mode { Intact,Material };
struct Patch { Rect source,area; };
using Quad=std::array<Point,4>;
struct Polygon { std::array<Point,64> points{}; std::size_t size=0; };

inline bool Valid(Rect r) {
    return std::isfinite(r.x) && std::isfinite(r.y) && std::isfinite(r.w) && std::isfinite(r.h) && r.w>0 && r.h>0;
}
inline std::optional<Rect> Intersection(Rect a,Rect b) {
    if(!Valid(a)||!Valid(b))return std::nullopt;
    const float x=(std::max)(a.x,b.x),y=(std::max)(a.y,b.y);
    const float right=(std::min)(a.Right(),b.Right()),bottom=(std::min)(a.Bottom(),b.Bottom());
    if(right<=x || bottom<=y)return std::nullopt;
    return Rect{x,y,right-x,bottom-y};
}
inline std::optional<Patch> Place(Rect bounds,Rect source,Mode mode=Mode::Intact) {
    if(!Valid(bounds) || !Valid(source))return std::nullopt;
    if(mode==Mode::Material) {
        const float scale=(std::max)(bounds.w/source.w,bounds.h/source.h);
        const float width=bounds.w/scale,height=bounds.h/scale;
        return Patch{{source.x+(source.w-width)*.5f,source.y+(source.h-height)*.5f,width,height},bounds};
    }
    const float scale=(std::min)(bounds.w/source.w,bounds.h/source.h);
    const float width=source.w*scale,height=source.h*scale;
    return Patch{source,{bounds.x+(bounds.w-width)*.5f,bounds.y+(bounds.h-height)*.5f,width,height}};
}

inline Point SourcePoint(const Patch& patch,Point point) {
    const float x=(std::clamp)((point.x-patch.area.x)/patch.area.w,0.f,1.f);
    const float y=(std::clamp)((point.y-patch.area.y)/patch.area.h,0.f,1.f);
    return {patch.source.x+x*patch.source.w,patch.source.y+y*patch.source.h};
}
inline std::optional<Patch> Clip(const Patch& patch,Rect bounds) {
    const auto area=Intersection(patch.area,bounds);if(!area)return std::nullopt;
    const auto lo=SourcePoint(patch,{area->x,area->y}),hi=SourcePoint(patch,{area->Right(),area->Bottom()});
    return Patch{{lo.x,lo.y,hi.x-lo.x,hi.y-lo.y},*area};
}

inline Polygon Rectangle(Rect r) {
    Polygon result{};if(!Valid(r))return result;
    result.size=4;result.points[0]={r.x,r.y};result.points[1]={r.Right(),r.y};
    result.points[2]={r.Right(),r.Bottom()};result.points[3]={r.x,r.Bottom()};return result;
}
inline Polygon From(Quad shape) {
    Polygon result{};result.size=shape.size();
    std::copy(shape.begin(),shape.end(),result.points.begin());return result;
}
inline Rect Bounds(const Polygon& polygon) {
    if(polygon.size<3)return {};
    float left=polygon.points[0].x,top=polygon.points[0].y,right=left,bottom=top;
    for(std::size_t i=1;i<polygon.size;++i){
        const auto p=polygon.points[i];left=(std::min)(left,p.x);top=(std::min)(top,p.y);
        right=(std::max)(right,p.x);bottom=(std::max)(bottom,p.y);
    }
    return {left,top,right-left,bottom-top};
}
inline double SignedArea(const Polygon& polygon) {
    double area=0;
    for(std::size_t i=0;i<polygon.size;++i){const auto a=polygon.points[i],b=polygon.points[(i+1)%polygon.size];area+=double(a.x)*b.y-double(a.y)*b.x;}
    return area*.5;
}
inline Polygon Clip(Polygon polygon,const Polygon& boundary) {
    if(polygon.size<3||boundary.size<3)return {};
    const float direction=SignedArea(boundary)>=0?1.f:-1.f;
    for(std::size_t edge=0;edge<boundary.size && polygon.size;++edge) {
        Polygon next{};const auto a=boundary.points[edge],b=boundary.points[(edge+1)%boundary.size];
        const auto distance=[&](Point p){return direction*((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x));};
        const auto append=[&](Point p){
            if(next.size && std::abs(next.points[next.size-1].x-p.x)<.00001f && std::abs(next.points[next.size-1].y-p.y)<.00001f)return;
            if(next.size<next.points.size())next.points[next.size++]=p;
        };
        auto previous=polygon.points[polygon.size-1];float pa=distance(previous);
        for(std::size_t i=0;i<polygon.size;++i){
            const auto current=polygon.points[i];const float pb=distance(current);
            if((pa>=0)!=(pb>=0)){const float t=pa/(pa-pb);append({previous.x+(current.x-previous.x)*t,previous.y+(current.y-previous.y)*t});}
            if(pb>=0)append(current);
            previous=current;pa=pb;
        }
        if(next.size>1 && std::abs(next.points[0].x-next.points[next.size-1].x)<.00001f && std::abs(next.points[0].y-next.points[next.size-1].y)<.00001f)--next.size;
        polygon=next;
    }
    return polygon.size>=3?polygon:Polygon{};
}
inline Polygon Clip(Polygon polygon,Rect bounds) {return Clip(polygon,Rectangle(bounds));}

inline Rect Source(const std::array<float,4>& box) {return {box[0],box[1],box[2],box[3]};}
inline Point DestinationPoint(const Patch& patch,Point source) {
    return {patch.area.x+(source.x-patch.source.x)*patch.area.w/patch.source.w,
            patch.area.y+(source.y-patch.source.y)*patch.area.h/patch.source.h};
}
// A material's grain has one reference density. Longer panels expose more of
// the master instead of magnifying the grain or restarting a repeated tile.
inline std::optional<Patch> Material(Rect bounds,const OuroborosBookCoverStyles::Region& region,float uiScale) {
    const auto source=Source(region.source);
    if(!Valid(bounds)||!Valid(source)||!(uiScale>0))return std::nullopt;
    const float density=(std::max)(region.reference[0]/source.w,region.reference[1]/source.h)*uiScale;
    const float scale=(std::max)({density,bounds.w/source.w,bounds.h/source.h});
    if(!(scale>0)||!std::isfinite(scale))return std::nullopt;
    const float w=bounds.w/scale,h=bounds.h/scale;
    return Patch{{source.x+(source.w-w)*.5f,source.y+(source.h-h)*.5f,w,h},bounds};
}
inline float FrameScale(Rect bounds,const OuroborosBookCoverStyles::FrameSpec& frame) {
    return Valid(bounds)&&frame.image.reference[0]>0&&frame.image.reference[1]>0?
        (std::min)(bounds.w/frame.image.reference[0],bounds.h/frame.image.reference[1]):0;
}
inline Polygon MaterialMask(Rect bounds,const OuroborosBookCoverStyles::FrameSpec& frame) {
    if(!Valid(bounds))return {};
    if(frame.assembled){
        const float s=FrameScale(bounds,frame);const auto& m=frame.materialInset;
        return Rectangle({bounds.x+m[0]*s,bounds.y+m[1]*s,bounds.w-(m[0]+m[2])*s,bounds.h-(m[1]+m[3])*s});
    }
    const auto placement=Place(bounds,Source(frame.image.source));
    if(!placement)return {};
    if(frame.clipSize<3)return Rectangle(placement->area);
    Polygon mask{};mask.size=(std::min)(frame.clipSize,frame.materialClip.size());
    for(std::size_t i=0;i<mask.size;++i)mask.points[i]=DestinationPoint(*placement,{frame.materialClip[i][0],frame.materialClip[i][1]});
    return mask;
}

struct RailNode {float along=0,cross=0,thickness=0;};
struct RailRun {bool vertical=false;std::array<RailNode,4> nodes{};bool active=false;};
struct Assembly {float scale=0;std::array<Patch,4> corners{};std::array<RailRun,4> rails{};};
inline Rect Anchor(Rect bounds,Rect source,float scale,std::size_t corner) {
    const float w=source.w*scale,h=source.h*scale;
    return {bounds.x+(corner%2?bounds.w-w:0),bounds.y+(corner>=2?bounds.h-h:0),w,h};
}
inline RailRun Rail(Rect bounds,const std::array<Patch,4>& corners,
                    const OuroborosBookCoverStyles::FrameRail& rail,std::size_t side,float scale) {
    RailRun run{};run.vertical=side>=2;
    const std::size_t first=side==0?0:side==1?2:side==2?0:1;
    const std::size_t last=side==0?1:side==1?3:side==2?2:3;
    const auto a=corners[first],b=corners[last];
    const float start=(run.vertical?a.area.Bottom():a.area.Right())-rail.overlap*scale;
    const float end=(run.vertical?b.area.y:b.area.x)+rail.overlap*scale;
    if(!(end>start&&rail.thickness>0))return run;
    const float ka=a.area.w/a.source.w,kb=b.area.w/b.source.w;
    const auto source=Source(rail.source);
    const float beginCross=run.vertical?a.area.x+(source.x-a.source.x)*ka:a.area.y+(source.y-a.source.y)*ka;
    const float endCross=run.vertical?b.area.x+(source.x-b.source.x)*kb:b.area.y+(source.y-b.source.y)*kb;
    const float beginWidth=(run.vertical?source.w:source.h)*ka,endWidth=(run.vertical?source.w:source.h)*kb;
    const float width=rail.thickness*scale;
    const float middle=side==0?bounds.y+rail.inset*scale:side==1?bounds.Bottom()-(rail.inset+rail.thickness)*scale:
        side==2?bounds.x+rail.inset*scale:bounds.Right()-(rail.inset+rail.thickness)*scale;
    const float join=(std::min)(rail.joinLength*scale,(end-start)*.5f);
    if(join>0)run.nodes={{{start,beginCross,beginWidth},{start+join,middle,width},{end-join,middle,width},{end,endCross,endWidth}}};
    else run.nodes={{{start,middle,width},{start,middle,width},{end,middle,width},{end,middle,width}}};
    run.active=true;return run;
}
inline std::optional<Assembly> Assemble(Rect bounds,const OuroborosBookCoverStyles::FrameSpec& frame,float upperMultiplier=1.f) {
    if(!frame.assembled||!Valid(bounds)||!(upperMultiplier>0)||!std::isfinite(upperMultiplier))return std::nullopt;
    Assembly result{};result.scale=FrameScale(bounds,frame);if(!(result.scale>0))return std::nullopt;
    for(std::size_t i=0;i<4;++i){
        const auto source=Source(frame.corners[i].source);
        const float scale=frame.corners[i].referenceScale*result.scale*(i<2?upperMultiplier:1.f);
        if(!Valid(source)||!(scale>0))return std::nullopt;
        result.corners[i]={source,Anchor(bounds,source,scale,i)};
    }
    for(std::size_t i=0;i<4;++i)result.rails[i]=Rail(bounds,result.corners,frame.rails[i],i,result.scale);
    return result;
}
struct DynamicPlacement {Rect bounds;Polygon materialMask;Assembly frame;};
inline std::optional<DynamicPlacement> Dynamic(Rect content,const OuroborosBookCoverStyles::DynamicSpec& spec,float uiScale,bool dialogue) {
    if(!Valid(content)||!(uiScale>0))return std::nullopt;
    const float outset=(dialogue?spec.dialogueOutset:0)*uiScale;
    const Rect bounds{content.x-outset,content.y-outset,content.w+outset*2,content.h+outset*2};
    const float extent=(dialogue?spec.dialogueExtent:spec.roomyExtent)*uiScale;
    float maxDimension=0;for(const auto& b:spec.corners)maxDimension=(std::max)({maxDimension,b[2],b[3]});
    if(!(maxDimension>0))return std::nullopt;
    float scale=extent/maxDimension;
    for(std::size_t row=0;row<2;++row)scale=(std::min)(scale,bounds.w/(spec.corners[row*2][2]+spec.corners[row*2+1][2]));
    for(std::size_t col=0;col<2;++col)scale=(std::min)(scale,bounds.h/(spec.corners[col][3]+spec.corners[col+2][3]));
    DynamicPlacement result{};result.bounds=bounds;result.frame.scale=uiScale*(dialogue?spec.dialogueExtent:spec.roomyExtent)/40.f;
    for(std::size_t i=0;i<4;++i){const auto source=Source(spec.corners[i]);result.frame.corners[i]={source,Anchor(bounds,source,scale,i)};}
    for(std::size_t i=0;i<4;++i)result.frame.rails[i]=Rail(bounds,result.frame.corners,spec.rails[i],i,result.frame.scale);
    const auto& m=spec.materialInset;
    result.materialMask=Rectangle({bounds.x+m[0]*uiScale,bounds.y+m[1]*uiScale,bounds.w-(m[0]+m[2])*uiScale,bounds.h-(m[1]+m[3])*uiScale});
    return result;
}

// Sutherland-Hodgman clipping lets the single authored image stop at the
// exact curved arch silhouette without painting over the live world opening.
inline Polygon Clip(Quad shape,Rect bounds) {
    Polygon polygon{};polygon.size=shape.size();
    std::copy(shape.begin(),shape.end(),polygon.points.begin());
    if(!Valid(bounds))return {};
    for(int edge=0;edge<4 && polygon.size;++edge) {
        Polygon next{};
        const auto distance=[&](Point p) {
            return edge==0?p.x-bounds.x:edge==1?bounds.Right()-p.x:edge==2?p.y-bounds.y:bounds.Bottom()-p.y;
        };
        const auto append=[&](Point p) {
            if(next.size && std::abs(next.points[next.size-1].x-p.x)<.00001f && std::abs(next.points[next.size-1].y-p.y)<.00001f)return;
            if(next.size<next.points.size())next.points[next.size++]=p;
        };
        auto previous=polygon.points[polygon.size-1];float a=distance(previous);
        for(std::size_t i=0;i<polygon.size;++i) {
            const auto current=polygon.points[i];const float b=distance(current);
            if((a>=0)!=(b>=0)) {
                const float t=a/(a-b);
                append({previous.x+(current.x-previous.x)*t,previous.y+(current.y-previous.y)*t});
            }
            if(b>=0)append(current);
            previous=current;a=b;
        }
        if(next.size>1 && std::abs(next.points[0].x-next.points[next.size-1].x)<.00001f &&
            std::abs(next.points[0].y-next.points[next.size-1].y)<.00001f)--next.size;
        polygon=next;
    }
    if(polygon.size<3)return {};
    return polygon;
}
}
