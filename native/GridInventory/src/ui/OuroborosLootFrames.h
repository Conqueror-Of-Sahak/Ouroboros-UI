#pragma once
#include <algorithm>
#include <array>
#include <cstdint>

namespace FUI::OuroborosLootFrames {
struct Metal { const char* name; unsigned face, bevel; };
inline constexpr Metal tiers[]{
    {"Common",   0xa7a9a6,0xd6d8d2},
    {"Uncommon", 0x72ca67,0xc1f6a3},
    {"Rare",     0x59b4ed,0xbbe6ff},
    {"Exquisite",0xb18ae8,0xe5c4ff},
    {"Gold",     0xe5b340,0xffe9a4}
};
enum class School { None, Alteration, Conjuration, Destruction, Illusion, Restoration };
inline constexpr Metal schools[]{
    {"",0,0},{"Alteration",0x59b798,0x98e2be},{"Conjuration",0x8773cd,0xb7a7fb},
    {"Destruction",0xcb7952,0xf5ae74},{"Illusion",0x5cb5c3,0xa5edf1},
    {"Restoration",0xcead64,0xf6da99}
};
constexpr unsigned Band(unsigned providerTier) { return (std::min)(4u,providerTier); }

// Disjoint scissors cover the occupied footprint exactly. Rectangular items
// need only one draw pass; custom shapes use horizontal runs, without gutters.
template<class Solid,class Emit>
void FootprintRects(int cols,int rows,float cw,float ch,const Solid& solid,const Emit& emit) {
    if(cols<1 || rows<1 || cw<=0 || ch<=0)return;
    bool rectangle=true;
    for(int y=0;y<rows && rectangle;++y)for(int x=0;x<cols;++x)
        if(!solid(x,y)){rectangle=false;break;}
    if(rectangle){emit(0.f,0.f,cols*cw,rows*ch);return;}
    for(int y=0;y<rows;++y)for(int x=0;x<cols;) {
        if(!solid(x,y)){++x;continue;}
        const int start=x;
        while(x<cols && solid(x,y))++x;
        emit(start*cw,y*ch,x*cw,(y+1)*ch);
    }
}

// Corner engravings in a ten-unit square, mirrored at convex corners. Dark and
// light facets share an edge. Grid focus uses a clipped blue halo; equipment
// sockets retain their existing inset metal treatment.
struct Cut { unsigned tier; float x0,y0,x1,y1; bool bright; };
inline constexpr Cut cuts[]{
    {1,0,5,5,0,true},
    {2,0,6,3,6,false},{2,3,6,3,3,true},{2,3,3,6,3,false},{2,6,3,6,0,true},
    {3,0,6,4,2,true},{3,4,2,7,3,false},{3,7,3,3,7,true},{3,3,7,2,4,false},{3,2,4,6,0,true},
    {4,0,10,4,6,true},{4,4,6,3,3,false},{4,3,3,6,4,true},{4,6,4,10,0,false},
    {4,1,7,4,6,false},{4,4,6,6,4,true},{4,6,4,7,1,true},
    {4,1,1,3,1,true},{4,3,1,4,2,false},{4,4,2,3,3,true},{4,3,3,1,1,false}
};

template<class Solid,class Emit>
void Draw(int cols,int rows,float cw,float ch,unsigned tier,School school,bool selected,
          const Solid& occupied,const Emit& emit,bool socket=false) {
    const float unit=(std::min)(cw,ch);
    if(cols<1 || rows<1 || unit<8.f)return;
    const auto solid=[&](int x,int y){return x>=0&&y>=0&&x<cols&&y<rows&&occupied(x,y);};
    const auto& metal=tiers[Band(tier)];
    const auto& edgeMetal=school==School::None?metal:schools[static_cast<unsigned>(school)];
    const float width=1.15f;
    const float inset=socket?(std::min)(2.5f,unit*.15f):width*.5f;
    const float cutSize=(std::min)(12.f,unit*.34f);
    const unsigned baseAlpha=socket?255u:selected?166u:Band(tier)?107u:46u;
    const unsigned facetAlpha=socket?255u:selected?166u:Band(tier)?87u:64u;
    const unsigned railAlpha=school==School::None?baseAlpha:socket||selected?255u:179u;
    const auto rim=[&](int x,int y,float gap,const Metal& m,float stroke,unsigned opacity,bool marked) {
        const bool left=!solid(x-1,y),right=!solid(x+1,y),top=!solid(x,y-1),bottom=!solid(x,y+1);
        const float ox=x*cw,oy=y*ch;
        // A continuation reaches the cell seam. At a re-entrant corner the
        // offset rails meet in the neighboring occupied cell.
        const auto line=[&](float x0,float y0,float x1,float y1,bool bright){
            emit(ox+x0,oy+y0,ox+x1,oy+y1,bright?m.bevel:m.face,stroke,opacity);
        };
        if(top)line(left?gap:solid(x-1,y-1)?-gap:0.f,gap,
                     right?cw-gap:solid(x+1,y-1)?cw+gap:cw,gap,false);
        if(bottom)line(left?gap:solid(x-1,y+1)?-gap:0.f,ch-gap,
                        right?cw-gap:solid(x+1,y+1)?cw+gap:cw,ch-gap,false);
        if(left)line(gap,top?gap:solid(x-1,y-1)?-gap:0.f,
                      gap,bottom?ch-gap:solid(x-1,y+1)?ch+gap:ch,false);
        if(right)line(cw-gap,top?gap:solid(x+1,y-1)?-gap:0.f,
                       cw-gap,bottom?ch-gap:solid(x+1,y+1)?ch+gap:ch,false);
        if(!marked)return;
        for(int dy : {1,-1})for(int dx : {1,-1}) {
            if(!(dx>0?left:right) || !(dy>0?top:bottom))continue;
            const float cx=dx>0?gap:cw-gap,cy=dy>0?gap:ch-gap;
            const auto cut=[&](float x0,float y0,float x1,float y1,bool bright){
                const float k=cutSize*.1f;
                // Keep rarity engravings distinct from a tome's school rim.
                emit(ox+cx+dx*x0*k,oy+cy+dy*y0*k,ox+cx+dx*x1*k,oy+cy+dy*y1*k,
                    bright?metal.bevel:metal.face,stroke,bright?facetAlpha:baseAlpha);
            };
            cut(0,0,5,0,true);cut(0,0,0,3,true);
            for(const auto& c:cuts)if(c.tier==Band(tier))cut(c.x0,c.y0,c.x1,c.y1,c.bright);
            if(selected&&socket){cut(7,2,10,2,true);cut(2,7,2,10,true);}
        }
    };
    for(int y=0;y<rows;++y)for(int x=0;x<cols;++x)if(solid(x,y)){
        rim(x,y,inset,edgeMetal,width,railAlpha,true);
        if(selected){
            if(socket)rim(x,y,inset+2.5f,Metal{"Selected",0xd6d8d2,0xe4e7e4},1.8f,255,false);
            else {
                // Footprint scissors keep the broad halo out of empty notches.
                // The sharp inner stroke remains fully inside the item edge.
                rim(x,y,1.4f,Metal{"Focus glow",0x168cd8,0x168cd8},6.f,61,false);
                rim(x,y,1.4f,Metal{"Focus",0x9be9ff,0x9be9ff},1.7f,255,false);
            }
        }
    }
}
} // namespace FUI::OuroborosLootFrames
