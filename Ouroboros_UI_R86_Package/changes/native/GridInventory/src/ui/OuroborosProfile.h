#pragma once
#include "ui/OuroborosBulkBands.h"
#include "ui/OuroborosStackBulk.h"
#include <algorithm>
#include <cmath>
#include <string>
#include <string_view>
#include <vector>
#include <utility>

namespace FUI::OuroborosProfile {
//170 total slots:80 usable and90 padlocked initially. Fixed cell dimensions;
// no pages or scrolling. The final row contains ten actual cells.
inline constexpr int Columns=10;
inline constexpr int VisibleRows=17;
inline constexpr int BaseCells = 80, TotalCells = 170;
inline constexpr int Rows = (BaseCells+Columns-1)/Columns;
inline constexpr int LogicalRows = (TotalCells+Columns-1)/Columns;
inline bool ValidCell(int col,int row) {
    return col>=0 && col<Columns && row>=0 && row*Columns+col<TotalCells;
}
inline constexpr int CellsPerInvestment = 4;
inline constexpr int LockedCells = TotalCells-BaseCells;
inline int StaminaInvestments(float permanent, float racialBase, float gain, unsigned level) {
    if (!std::isfinite(permanent) || !std::isfinite(racialBase) ||
        !std::isfinite(gain) || gain <= 0 || level <= 1) return 0;
    const float levels = (std::min)((std::max)(0.0f, permanent-racialBase)/gain,
                                    static_cast<float>(level-1));
    return static_cast<int>(std::floor(levels+0.001f));
}
inline int StaminaCells(float permanent, float racialBase, float gain, unsigned level) {
    return (std::min)(LockedCells, StaminaInvestments(permanent,racialBase,gain,level)*CellsPerInvestment);
}
inline bool Owned(int col, int row, int bonus) {
    return ValidCell(col,row) &&
        row*Columns+col < BaseCells+(std::clamp)(bonus,0,LockedCells);
}
// Items stay whole on discrete inventory and storage pages.
inline bool OnOnePage(int row, int height, int pageRows=VisibleRows) {
    return row>=0 && height>0 && pageRows>0 && row/pageRows==(row+height-1)/pageRows;
}
// Rectangular legacy presets still supply the camera, artwork and stack limits.
// Carry dimensions come from the category and the weight of one unit. Bags
// retain their authored external size as a floor and their interior verbatim.
template <class Def>
Def Proportional(Def d, std::string_view category, float weight=0, int extentX=0, int extentY=0, int extentZ=0) {
    if constexpr(requires { d.bulkStack; })d.bulkStack=OuroborosStackBulk::Counted(category);
    auto target=OuroborosBulk::Cells(category,weight);
    if (category=="misc" || category=="misc_clutter" || category=="misc_tool" || category=="weap_other")
        target=OuroborosBulk::RigidBounds(target,extentX,extentY,extentZ);
    const bool container=d.bag || d.pouchCap || category=="container_pouch";
    if (container) {
        const float factor=std::isfinite(weight) ? (std::min)(3.f,std::sqrt((std::max)(1.f,weight/10.f))) : 1.f;
        const auto side=[factor](int n) { return (std::max)(n,(std::min)(6,static_cast<int>(std::floor(n*factor+.25f)))); };
        target={side(d.w),side(d.h)};
    }
    // Some legacy definitions encode a plain rectangle as a mask of ones.
    // It represents the same shape as w/h and must obey the same new bands.
    const auto solidCells=static_cast<std::size_t>(std::count(d.shape.begin(),d.shape.end(),'1'));
    if (d.shape.empty() || solidCells==static_cast<std::size_t>(d.w)*d.h) {
        d.shape.clear();
        d.w=target.w;
        d.h=target.h;
        return d;
    }
    // Explicit polyominoes keep their authored holes and orientation. With
    // known weight they can grow, but do not collapse into a new silhouette.
    if (!std::isfinite(weight) || weight<=0) return d;
    std::vector<std::string> shape;
    {
        std::size_t start=0; int width=0;
        do { const auto end=d.shape.find('|',start);
            shape.emplace_back(d.shape.substr(start,end==std::string::npos?end:end-start));
            width=(std::max)(width,static_cast<int>(shape.back().size()));
            if(end==std::string::npos) break;
            start=end+1;
        } while(start<d.shape.size());
        d.w=(std::max)(1,width); d.h=static_cast<int>(shape.size());
        for(auto& row:shape) row.resize(d.w,'0');
    }
    const int w=(std::max)(d.w,target.w),h=(std::max)(d.h,target.h);
    if (w!=d.w || h!=d.h) {
        std::string enlarged;
        for(int y=0;y<h;++y) {
            if(y) enlarged+='|';
            for(int x=0;x<w;++x) enlarged+=shape[y*d.h/h][x*d.w/w];
        }
        d.shape=std::move(enlarged);
    }
    d.w=w; d.h=h;
    return d;
}
// The immutable OBND is available on standard Skyrim records. Compatible SDKs
// without extents and unbounded records use the weight/type table by itself.
template <class Def, class Record>
Def FromRecord(Def d, std::string_view category, Record& obj) {
    if constexpr (requires { obj.boundData.boundMin.x; obj.boundData.boundMin.y; obj.boundData.boundMin.z;
                             obj.boundData.boundMax.x; obj.boundData.boundMax.y; obj.boundData.boundMax.z; }) {
        const auto& bounds=obj.boundData;
        return Proportional(std::move(d),category,obj.GetWeight(),
            bounds.boundMax.x-bounds.boundMin.x,bounds.boundMax.y-bounds.boundMin.y,
            bounds.boundMax.z-bounds.boundMin.z);
    } else {
        return Proportional(std::move(d),category,obj.GetWeight());
    }
}

}
