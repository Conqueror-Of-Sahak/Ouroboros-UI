#pragma once

#include <algorithm>
#include <numeric>
#include <vector>

namespace FUI::GridSortPacking
{
    struct Shape
    {
        int width{}, height{}, family{};
        bool canRotate{};
        std::vector<unsigned char> cells;
    };
    struct Position { int col{-1}, row{-1}, rotation{}; };
    inline int ReservedRows(int usedRows,int pageRows) {
        (void)pageRows;return usedRows;
    }

    // Input is ordered by type, upright height/width, then name. Prefer tidy
    // type columns with rectangular envelopes. Fall back to denser packing
    // only when that presentation will not fit the existing board.
    inline bool Arrange(const std::vector<Shape>& shapes, int cols, int rows,
                        std::vector<Position>& result,
                        const std::vector<unsigned char>& blocked={}, int pageRows=0,int pageColumns=0)
    {
        (void)pageRows;(void)pageColumns;
        if (cols<=0 || rows<=0 || (!blocked.empty() && blocked.size()!=static_cast<std::size_t>(cols)*rows)) return false;
        for (const auto& s : shapes)
            if (s.width<=0 || s.height<=0 ||
                s.cells.size()!=static_cast<std::size_t>(s.width*s.height)) return false;
        for (int mode=0; mode<3; ++mode) {
            std::vector<unsigned char> occupied=blocked.empty()?std::vector<unsigned char>(static_cast<std::size_t>(cols)*rows,0):blocked;
            std::vector<Position> trial(shapes.size());
            std::vector<std::size_t> order(shapes.size());
            std::iota(order.begin(),order.end(),0);
            if (mode==2) {
                std::stable_sort(order.begin(),order.end(),[&](auto a,auto b) {
                    return shapes[a].width*shapes[a].height > shapes[b].width*shapes[b].height;
                });
            }
            int family=-1, groupLeft=0, groupRight=0;
            bool complete=true;
            for (const auto i : order) {
                const auto& s=shapes[i];
                if (mode==0 && s.family!=family) {
                    family=s.family;
                    groupLeft=groupRight;
                }
                auto cell=[&](int x,int y,int rotation) {
                    if (mode!=2) return true;
                    return rotation ? s.cells[(s.height-1-x)*s.width+y]!=0
                                    : s.cells[y*s.width+x]!=0;
                };
                bool placed=false;
                for (int rot=0;rot<(s.canRotate?2:1) && !placed;++rot) {
                    const int w=rot?s.height:s.width, h=rot?s.width:s.height;
                    for (int c=mode==0?groupLeft:0;c+w<=cols && !placed;++c) {
                        for (int r=0;r+h<=rows && !placed;++r) {
                            bool fits=true;
                            for (int y=0;y<h && fits;++y) for(int x=0;x<w;++x)
                                if(cell(x,y,rot) && occupied[(r+y)*cols+c+x]) { fits=false; break; }
                            if(!fits) continue;
                            for(int y=0;y<h;++y) for(int x=0;x<w;++x)
                                if(cell(x,y,rot)) occupied[(r+y)*cols+c+x]=1;
                            trial[i]={c,r,rot};
                            groupRight=(std::max)(groupRight,c+w);
                            placed=true;
                        }
                    }
                }
                if(!placed) { complete=false; break; }
            }
            if(complete) { result=std::move(trial); return true; }
        }
        // Caller keeps all original positions if no complete plan fits.
        return false;
    }
}
