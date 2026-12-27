#pragma once
#include <algorithm>
#include <cstdint>
#include <string>
#include <vector>

namespace FUI::OuroborosPartyRules {
inline constexpr unsigned PortraitInterval=7, MaxPortraits=32, VisibleTabs=5;
inline bool PortraitDue(unsigned level,unsigned captured,bool image) {
    return level>0&&(!image||(level>=captured&&level-captured>=PortraitInterval));
}
struct Tile { int w=1,h=1; std::string shape; };
struct Placement { int x=0,y=0,w=1,h=1,cells=0,surfaceColumns=0,surfaceRows=0; };
inline bool Occupied(const Tile& tile,int x,int y) {
    if(tile.shape.empty())return true;
    int row=0,col=0;
    for(char c:tile.shape){if(c=='|'){++row;col=0;}else {if(row==y&&col==x)return c=='1';++col;}}
    return false;
}
// Stable first-fit packing, biggest footprints first. It never mutates the
// player's saved grid, shrinks items, or hides overflow behind a scrollbar.
inline std::vector<Placement> Pack(const std::vector<Tile>& tiles,int cols,int rows) {
    if(cols<1||rows<1||cols>64||rows>64)return {};
    std::vector<Placement> result(tiles.size());
    std::vector<std::size_t> order;
    for(std::size_t i=0;i<tiles.size();++i)order.push_back(i);
    std::stable_sort(order.begin(),order.end(),[&](auto a,auto b){return tiles[a].w*tiles[a].h>tiles[b].w*tiles[b].h;});
    std::vector<bool> used(cols*rows,false);
    int usedRows=rows;
    for(auto i:order){
        const auto& t=tiles[i];auto& p=result[i];p.w=(std::max)(1,t.w);p.h=(std::max)(1,t.h);
        for(int y=0;y<t.h;++y)for(int x=0;x<t.w;++x)if(Occupied(t,x,y))++p.cells;
        // Invalid/empty masks retain their identity as a labelled rectangle.
        const auto occupied=[&](int x,int y){return !p.cells||Occupied(t,x,y);};
        if(p.w>cols||p.h>rows){p.x=0;p.y=-1;continue;}
        bool found=false;
        for(int y=0;!found;++y){
            if(int(used.size())<(y+p.h)*cols)used.resize((y+p.h)*cols,false);
            for(int x=0;x+p.w<=cols&&!found;++x){
                bool free=true;
                for(int dy=0;dy<p.h&&free;++dy)for(int dx=0;dx<p.w;++dx)
                    if(occupied(dx,dy)&&used[(y+dy)*cols+x+dx]){free=false;break;}
                if(!free)continue;
                p.x=x;p.y=y;usedRows=(std::max)(usedRows,y+p.h);
                for(int dy=0;dy<p.h;++dy)for(int dx=0;dx<p.w;++dx)
                    if(occupied(dx,dy))used[(y+dy)*cols+x+dx]=true;
                found=true;
            }
        }
    }
    for(auto& p:result)if(p.y<0){p.y=usedRows;usedRows+=p.h;}
    for(auto& p:result){p.surfaceColumns=(std::max)(cols,p.w);p.surfaceRows=usedRows;}
    return result;
}
inline std::size_t PageStart(std::size_t selected,std::size_t count) {
    return count?((std::min)(selected,count-1)/VisibleTabs)*VisibleTabs:0;
}
}
