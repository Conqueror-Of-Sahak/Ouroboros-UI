#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>

// Partner focus is restricted to the fixed visible grid; no pages or scrolling.
namespace FUI::OuroborosContainerFocus62 {
inline constexpr bool UsePartner(bool conceptTheme,bool compact,bool partnerSelected) {
    return conceptTheme && compact && partnerSelected;
}
struct Focus {
    std::uint32_t source{};
    int column{},row{},columns{17},rows{1},visibleRows{15};
    float x{},y{},cell{},width{},height{};
    bool ready{};

    void Reset() {*this=Focus{};}
    void Invalidate() {ready=false;}
    void Fit(std::uint32_t owner,int c,int r,int visible) {
        if(source!=owner){Reset();source=owner;}
        columns=(std::max)(1,c);visibleRows=(std::max)(1,visible);rows=(std::min)((std::max)(1,r),visibleRows);
        column=(std::clamp)(column,0,columns-1);row=(std::clamp)(row,0,rows-1);
    }
    void Move(int dx,int dy) {
        column=(std::clamp)(column+dx,0,columns-1);
        row=(std::clamp)(row+dy,0,rows-1);
    }
    void Publish(float left,float top,float size,float w,float h) {
        x=left;y=top;cell=size;width=w;height=h;
        ready=std::isfinite(x)&&std::isfinite(y)&&std::isfinite(cell)&&cell>0&&
            std::isfinite(width)&&std::isfinite(height)&&
            width+.01f>=columns*cell&&height+.01f>=(std::min)(rows,visibleRows)*cell;
    }
    [[nodiscard]] bool Point(float& px,float& py) const {
        if(!ready)return false;
        px=x+(column+.5f)*cell;py=y+(row+.5f)*cell;
        return px>=x&&px<x+width&&py>=y&&py<y+height;
    }
    void FollowPoint(float px,float py) {
        if(!ready||!std::isfinite(px)||!std::isfinite(py)||px<x||px>=x+columns*cell||
           py<y||py>=y+rows*cell)return;
        column=(std::clamp)(int((px-x)/cell),0,columns-1);
        row=int((py-y)/cell);
    }
};
}
