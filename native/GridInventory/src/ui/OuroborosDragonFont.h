#pragma once
// Bounded, engine-free decoder for the ORIGINAL Dragon_script outlines in
// Skyrim's fonts_en.swf. No substitute font, transliteration table or redrawn glyph.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <map>
#include <span>
#include <stdexcept>
#include <string>
#include <vector>
namespace FUI::OuroborosDragonFont {
struct Point { float x{},y{}; };
struct Edge { Point a,b; };
struct Glyph { std::vector<Edge> edges;float advance{}; };
struct Font { std::map<std::uint16_t,Glyph> glyphs;float units=1024; };
struct Reader {
    std::span<const std::uint8_t> data;std::size_t bit{};
    std::uint32_t u(unsigned n) {
        if(n>32||bit+n>data.size()*8)throw std::runtime_error("Truncated SWF font");
        std::uint32_t value=0;while(n--){value=(value<<1)|((data[bit/8]>>(7-bit%8))&1);++bit;}return value;
    }
    std::int32_t s(unsigned n) {if(!n)return 0;const auto value=u(n);return n==32?std::int32_t(value):std::int32_t(value<<(32-n))>>(32-n);}
    std::uint8_t byte(){return std::uint8_t(u(8));}
    std::uint16_t word(){const auto a=byte();return a|(std::uint16_t(byte())<<8);}
    std::uint32_t dword(){const auto a=word();return a|(std::uint32_t(word())<<16);}
    void align(){bit=(bit+7)&~std::size_t(7);}
    std::size_t position()const{return bit/8;}
    void seek(std::size_t p){if(p>data.size())throw std::runtime_error("Invalid font offset");bit=p*8;}
};
inline Glyph Shape(std::span<const std::uint8_t> bytes) {
    Reader r{bytes};const auto fills=r.u(4),lines=r.u(4);Point p{};Glyph glyph;
    for(std::size_t count=0;count<20000;++count) {
        if(!r.u(1)) {
            const auto flags=r.u(5);if(!flags)return glyph;
            if(flags&1){const auto n=r.u(5);p={float(r.s(n)),float(r.s(n))};}
            if(flags&2)r.u(fills);
            if(flags&4)r.u(fills);
            if(flags&8)r.u(lines);
            if(flags&16)throw std::runtime_error("Unexpected font shape styles");
        } else {
            const bool straight=r.u(1)!=0;const auto n=r.u(4)+2;Point next=p;
            if(straight) {
                if(r.u(1)){next.x+=r.s(n);next.y+=r.s(n);}
                else if(r.u(1))next.y+=r.s(n);else next.x+=r.s(n);
                glyph.edges.push_back({p,next});
            } else {
                const Point control{p.x+r.s(n),p.y+r.s(n)};
                next={control.x+r.s(n),control.y+r.s(n)};Point last=p;
                // Quadratic curves retain their original contour; flattening is
                // solely a rasterisation step, at finer than the atlas pixel size.
                for(int k=1;k<=24;++k){const float t=k/24.f,v=1-t;Point q{v*v*p.x+2*v*t*control.x+t*t*next.x,v*v*p.y+2*v*t*control.y+t*t*next.y};glyph.edges.push_back({last,q});last=q;}
            }
            p=next;if(std::fabs(p.x)>1e7f||std::fabs(p.y)>1e7f)throw std::runtime_error("Invalid font coordinate");
        }
    }
    throw std::runtime_error("Font outline limit");
}
inline bool DefineFont(std::span<const std::uint8_t> data,bool version3,Font& out) {
    Reader r{data};r.word();const auto flags=r.byte();r.byte();const auto length=r.byte();
    std::string name;for(unsigned i=0;i<length;++i)name+=char(r.byte());
    while(!name.empty()&&name.back()==0)name.pop_back();
    if(name!="Dragon_script")return false;
    const auto count=r.word();if(!count||count>4096)throw std::runtime_error("Font glyph count");
    const auto base=r.position();std::vector<std::uint32_t> offsets(count+1);
    for(auto& offset:offsets)offset=(flags&8)?r.dword():r.word();
    r.seek(base+offsets.back());std::vector<std::uint16_t> codes(count);
    for(auto& code:codes)code=(flags&4)?r.word():r.byte();
    std::vector<std::int16_t> advance(count);out.units=version3?20480.f:1024.f;
    if(flags&128){r.word();r.word();r.word();for(auto& a:advance)a=std::int16_t(r.word());}
    for(unsigned i=0;i<count;++i) {
        if(offsets[i]>offsets[i+1]||base+offsets[i+1]>data.size())throw std::runtime_error("Font glyph offsets");
        if(codes[i]>255)continue; // Dragon_script's native code page is byte based.
        auto glyph=Shape(data.subspan(base+offsets[i],offsets[i+1]-offsets[i]));
        glyph.advance=advance[i]>0?float(advance[i]):out.units*.7f;
        out.glyphs.emplace(codes[i],std::move(glyph));
    }
    return !out.glyphs.empty();
}
inline Font Parse(std::span<const std::uint8_t> fws) {
    if(fws.size()<12||fws.size()>32*1024*1024||fws[0]!='F'||fws[1]!='W'||fws[2]!='S')throw std::runtime_error("Unsupported SWF font");
    Reader r{fws};r.seek(8);const auto n=r.u(5);for(int i=0;i<4;++i)r.s(n);r.align();r.word();r.word();
    Font font;
    while(r.position()+2<=fws.size()) {
        const auto header=r.word();const auto type=header>>6;std::uint32_t length=header&63;if(length==63)length=r.dword();
        const auto offset=r.position();if(length>fws.size()-offset)throw std::runtime_error("SWF tag bounds");
        if((type==48||type==75)&&DefineFont(fws.subspan(offset,length),type==75,font))return font;
        if(!type)break;
        r.seek(offset+length);
    }
    throw std::runtime_error("Original Dragon_script not found");
}
struct Tile { float x0{},y0{},x1{},y1{},advance{},left{},top{}; };
struct Atlas { static constexpr int Size=2048,Cell=128;std::vector<std::uint8_t> alpha;std::map<std::uint16_t,Tile> tiles;float height{}; };
inline Atlas Rasterize(const Font& font) {
    Atlas atlas;atlas.alpha.resize(Atlas::Size*Atlas::Size);float minY=0,maxY=0,maxWidth=font.units;
    for(const auto& [code,glyph]:font.glyphs) {
        float minX=0,maxX=0;
        for(const auto& edge:glyph.edges)for(auto p:{edge.a,edge.b}){minY=(std::min)(minY,p.y);maxY=(std::max)(maxY,p.y);minX=(std::min)(minX,p.x);maxX=(std::max)(maxX,p.x);}
        maxWidth=(std::max)(maxWidth,maxX-minX);
    }
    const float scale=104.f/(std::max)({maxY-minY,maxWidth,1.f});atlas.height=(maxY-minY)*scale;
    for(const auto& [code,glyph]:font.glyphs) {
        float minX=0,maxX=0;for(const auto& edge:glyph.edges)for(auto p:{edge.a,edge.b}){minX=(std::min)(minX,p.x);maxX=(std::max)(maxX,p.x);}
        if((maxX-minX)*scale>120)continue;
        const int bx=(code%16)*128,by=(code/16)*128;const float tx=4-minX*scale,ty=4-minY*scale;
        atlas.tiles[code]={float(bx),float(by),float(bx+128),float(by+128),glyph.advance*scale,-tx,-ty};
        // Scanline winding is the SWF fill rule. Four subpixel samples avoid
        // both lost hairlines and enlarged/generic replacement silhouettes.
        for(int sy=0;sy<256;++sy) {
            const float y=((sy+.5f)*.5f-ty)/scale;std::vector<std::pair<float,int>> intersections;
            for(const auto& edge:glyph.edges) {
                const auto a=edge.a,b=edge.b;
                if((a.y<=y&&b.y>y)||(b.y<=y&&a.y>y))intersections.emplace_back((a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y))*scale+tx,b.y>a.y?1:-1);
            }
            std::sort(intersections.begin(),intersections.end());int winding=0;float start=0;
            for(const auto& [x,delta]:intersections) {
                const auto old=winding;winding+=delta;if(old==0&&winding!=0)start=x;
                if(old!=0&&winding==0)for(int sx=(std::max)(0,int(std::ceil(start*2-.5f)));sx<256&&(sx+.5f)*.5f<x;++sx) {
                    auto& value=atlas.alpha[(by+sy/2)*Atlas::Size+bx+sx/2];value=std::uint8_t((std::min)(255,int(value)+64));
                }
            }
        }
    }
    return atlas;
}
}
