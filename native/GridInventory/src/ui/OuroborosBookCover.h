#pragma once
#include "ui/OuroborosNordicFrame71.h"
#include "ui/OuroborosBackdropFeather.h"
#include "ui/OuroborosBookCoverAssets.h"
#include "ui/OuroborosBookCoverFit.h"
#include "ui/OuroborosBookCoverSettings.h"
#include "ui/Theme.h"
#include <array>
#include <optional>

namespace FUI::OuroborosBookCover {
using Rect=OuroborosLayout::Rect;
using Point=OuroborosLayout::Point;
using Kind=OuroborosBookCoverStyles::SurfaceKind;
using FrameProfile=OuroborosBookCoverStyles::FrameProfile;
namespace Fit=OuroborosBookCoverFit;
inline std::size_t StyleIndex(){return OuroborosBookCoverStyles::Index(OuroborosBookCoverSettings::Selected().id);}
inline const auto& Region(Kind family=Kind::Wide) {
    return family==Kind::Crest?OuroborosBookCoverAssets::Crest(StyleIndex()):OuroborosBookCoverAssets::Material(StyleIndex());
}
inline const char* Asset(Kind family=Kind::Wide){return Region(family).asset;}
inline constexpr ImU32 Fallback=IM_COL32(24,20,16,255);
inline ImU32 Tint(unsigned alpha=255){return IM_COL32(255,255,255,alpha);}
inline ImU32 CrestTint(unsigned alpha=255){return IM_COL32(102,102,102,alpha);}
inline unsigned Byte(float value){return static_cast<unsigned>((std::clamp)(std::round(value),0.f,255.f));}
inline ImU32 Colour(const std::array<float,4>& rgba){return IM_COL32(Byte(rgba[0]),Byte(rgba[1]),Byte(rgba[2]),Byte(rgba[3]));}

// Move only the four owned vertices of an untextured colour quad. A rail is a
// continuous measured metal profile, never a stretched or repeated image.
inline void ColourQuad(ImDrawList* draw,const std::array<ImVec2,4>& p,const std::array<ImU32,4>& colour){
    const int first=draw->VtxBuffer.Size;
    float left=p[0].x,top=p[0].y,right=left,bottom=top;
    for(const auto& v:p){left=(std::min)(left,v.x);top=(std::min)(top,v.y);right=(std::max)(right,v.x);bottom=(std::max)(bottom,v.y);}
    draw->AddRectFilledMultiColor({left,top},{right,bottom},colour[0],colour[1],colour[2],colour[3]);
    if(draw->VtxBuffer.Size-first==4)for(int i=0;i<4;++i)draw->VtxBuffer[first+i].pos=p[i];
}
inline void PaintRail(ImDrawList* draw,const Fit::RailRun& run,const OuroborosBookCoverStyles::FrameRail& rail){
    if(!draw||!run.active||rail.profileSize<2)return;
    const auto size=(std::min)(rail.profileSize,rail.profile.size());
    for(std::size_t segment=0;segment<3;++segment){
        const auto a=run.nodes[segment],b=run.nodes[segment+1];if(!(b.along>a.along))continue;
        for(std::size_t i=0;i+1<size;++i){
            const float t0=float(i)/float(size-1),t1=float(i+1)/float(size-1);
            const float a0=a.cross+a.thickness*t0,a1=a.cross+a.thickness*t1;
            const float b0=b.cross+b.thickness*t0,b1=b.cross+b.thickness*t1;
            const auto low=Colour(rail.profile[i]),high=Colour(rail.profile[i+1]);
            if(run.vertical)ColourQuad(draw,{{{a0,a.along},{a1,a.along},{b1,b.along},{b0,b.along}}},{{low,high,high,low}});
            else ColourQuad(draw,{{{a.along,a0},{b.along,b0},{b.along,b1},{a.along,a1}}},{{low,low,high,high}});
        }
    }
}

struct Raster {
    const OuroborosBookCoverStyles::Region* source=nullptr;
    ImTextureID texture{};int width=0,height=0;bool loaded=false;
    explicit Raster(const OuroborosBookCoverStyles::Region& region):source(&region){
        loaded=region.Present()&&Theme::RasterAssetInfo(region.asset,texture,width,height)&&width>0&&height>0;
    }
    ImVec2 UV(Point point)const{return {point.x/source->imageWidth,point.y/source->imageHeight};}
    void Image(ImDrawList* draw,const Fit::Patch& patch,ImU32 tint=IM_COL32_WHITE)const{
        if(!loaded||!draw)return;
        const auto& r=patch.area;const auto& s=patch.source;
        draw->AddImage(texture,{r.x,r.y},{r.Right(),r.Bottom()},UV({s.x,s.y}),UV({s.Right(),s.Bottom()}),tint);
    }
};

// Material only. One source mapping remains continuous through the arch and
// upper fade. Its authored dark pixels are rendered at gain1.0.
struct Surface:Raster {
    Rect canvas;float scale=1;Kind family=Kind::Wide;
    std::optional<Fit::Patch> placement;Fit::Polygon mask;
    explicit Surface(Rect bounds,float uiScale=Theme::Scale(),Kind role=Kind::Wide):Raster(Region(role)),canvas(bounds),scale(uiScale),family(role){
        if(family==Kind::Crest){
            placement=Fit::Place(canvas,Fit::Source(source->source));mask=placement?Fit::Rectangle(placement->area):Fit::Polygon{};
        }else{
            placement=Fit::Material(canvas,*source,scale);
            // The shared R73 frame owns a rectangular content boundary. Only the
            // upper-tab assembly retains its authored shaped material mask.
            mask=family==Kind::Upper?Fit::MaterialMask(canvas,OuroborosBookCoverAssets::Frame(family)):Fit::Rectangle(canvas);
        }
        loaded=loaded&&placement.has_value();
    }
    template<class Opacity>
    void Polygon(ImDrawList* draw,Fit::Polygon polygon,Opacity&& opacity)const{
        if(!draw)return;
        polygon=Fit::Clip(Fit::Clip(polygon,mask),loaded?placement->area:canvas);if(polygon.size<3)return;
        if(!loaded&&family==Kind::Crest)return;
        const auto colour=[&](Point p){const auto alpha=opacity(p);return loaded?(family==Kind::Crest?CrestTint(alpha):Tint(alpha)):
            (Fallback&~IM_COL32_A_MASK)|(ImU32(alpha)<<IM_COL32_A_SHIFT);};
        const auto piece=[&](Point a,Point b,Point c,Point d){
            const std::array<ImVec2,4> xy{{{a.x,a.y},{b.x,b.y},{c.x,c.y},{d.x,d.y}}};
            const std::array<ImU32,4> colours{{colour(a),colour(b),colour(c),colour(d)}};
            if(!loaded){ColourQuad(draw,xy,colours);return;}
            const int first=draw->VtxBuffer.Size;
            draw->AddImageQuad(texture,xy[0],xy[1],xy[2],xy[3],UV(Fit::SourcePoint(*placement,a)),UV(Fit::SourcePoint(*placement,b)),
                UV(Fit::SourcePoint(*placement,c)),UV(Fit::SourcePoint(*placement,d)),Tint());
            if(draw->VtxBuffer.Size-first==4)for(int i=0;i<4;++i)draw->VtxBuffer[first+i].col=colours[i];
        };
        if(polygon.size==4)piece(polygon.points[0],polygon.points[1],polygon.points[2],polygon.points[3]);
        else for(std::size_t i=1;i+1<polygon.size;++i)piece(polygon.points[0],polygon.points[i],polygon.points[i+1],polygon.points[i+1]);
    }
    void Paint(ImDrawList* draw,Rect area,unsigned alpha=255)const{
        Polygon(draw,Fit::Rectangle(area),[&](Point){return alpha;});
    }
    void PaintQuad(ImDrawList* draw,const Fit::Quad& shape)const{
        Polygon(draw,Fit::From(shape),[](Point){return 255u;});
    }
    void PaintFeathered(ImDrawList* draw)const{
        if(!draw)return;
        // Transparent curls lie outside the material polygon. Fade the actual
        // material bounds so its upper/bottom cut cannot bypass the fade.
        const auto fadeBounds=Fit::Bounds(mask);
        OuroborosBackdropFeather::Quads(fadeBounds,float(width),float(height),scale,[&](const auto& quad){
            const Rect cell{quad[0].position.x,quad[0].position.y,quad[2].position.x-quad[0].position.x,quad[2].position.y-quad[0].position.y};
            Polygon(draw,Fit::Rectangle(cell),[&](Point p){
                const float x=(p.x-cell.x)/cell.w,y=(p.y-cell.y)/cell.h;
                const float value=(quad[0].opacity*(1-x)+quad[1].opacity*x)*(1-y)+(quad[3].opacity*(1-x)+quad[2].opacity*x)*y;
                return OuroborosBackdropFeather::Alpha(value);
            });
        });
    }
};

struct Frame {
    Rect canvas;Kind family;FrameProfile profile;
    explicit Frame(Rect bounds,Kind role=Kind::Wide,FrameProfile use=FrameProfile::Standard):canvas(bounds),family(role),profile(use){}
    void Paint(ImDrawList* draw)const{
        if(!draw)return;
        OuroborosNordicFrame71::Paint(draw,canvas,48.f*Theme::Scale(),Theme::Scale());
    }
};
inline bool Paint(ImDrawList* draw,Rect shell,Rect area,float scale=Theme::Scale(),unsigned alpha=255,Kind family=Kind::Wide){
    if(!draw||!Fit::Valid(shell)||!Fit::Valid(area))return false;
    Surface(shell,scale,family).Paint(draw,area,alpha);return true;
}
inline void PaintFramed(ImDrawList* draw,Rect bounds,float scale=Theme::Scale(),Kind family=Kind::Compact){
    Surface(bounds,scale,family).Paint(draw,bounds);Frame(bounds,family).Paint(draw);
}
inline void PaintDynamicFrame(ImDrawList* draw,Rect content,float scale=Theme::Scale(),bool dialogue=false){
    OuroborosNordicFrame71::Paint(draw,content,44.f*scale,scale);
}
inline void PaintDynamicPanel(ImDrawList* draw,Rect content,float scale=Theme::Scale(),bool dialogue=false,unsigned alpha=255){
    if(!draw||!Fit::Valid(content))return;
    Surface(content,scale,Kind::Material).Paint(draw,content,alpha);
    PaintDynamicFrame(draw,content,scale,dialogue);
}
}
