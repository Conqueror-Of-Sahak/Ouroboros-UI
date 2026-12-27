#pragma once
#include <algorithm>
#include <initializer_list>

namespace FUI::OuroborosSelection {
// Continuous boundary rails plus their inward normal. No internal cell seam
// is emitted, including irregular masks, holes and disconnected components.
template<class Solid,class Emit>
void Edges(int width,int height,float cell,Solid solid,Emit emit) {
    if(width<=0||height<=0||cell<=0)return;
    auto occupied=[&](int x,int y){return x>=0&&y>=0&&x<width&&y<height&&solid(x,y);};
    for(int y=0;y<height;++y)for(int side:{-1,1})
        for(int x=0;x<width;) {
            if(!occupied(x,y)||occupied(x,y+side)){++x;continue;}
            const int first=x;
            while(x<width&&occupied(x,y)&&!occupied(x,y+side))++x;
            const float edge=(y+(side>0))*cell;
            emit(first*cell,edge,x*cell,edge,0.0f,float(-side));
        }
    for(int x=0;x<width;++x)for(int side:{-1,1})
        for(int y=0;y<height;) {
            if(!occupied(x,y)||occupied(x+side,y)){++y;continue;}
            const int first=y;
            while(y<height&&occupied(x,y)&&!occupied(x+side,y))++y;
            const float edge=(x+(side>0))*cell;
            emit(edge,first*cell,edge,y*cell,float(-side),0.0f);
        }
}

// Texture patches stay inside occupied cells, including holes and L-shaped
// footprints. The source is the existing 2047 x 482 Ouroboros equipment frame.
// Emit receives destination x/y/w/h followed by source x/y/w/h.
template<class Solid, class Emit>
void Patches(int width, int height, float cell, float corner, Solid solid, Emit emit)
{
    if (width <= 0 || height <= 0 || cell <= 0) return;
    bool rectangle=true;
    for(int y=0;y<height;++y) for(int x=0;x<width;++x)
        if(!solid(x,y)) rectangle=false;
    const float span=rectangle?(std::min)(width,height)*cell:cell;
    const float d = (std::min)(corner, span / 3.0f);
    if (d <= 0) return;
    auto occupied = [&](int x, int y) {
        return x >= 0 && y >= 0 && x < width && y < height && solid(x,y);
    };
    // Coalesce collinear edges so the original rail runs continuously.
    for (int y=0; y<height; ++y) for (int side : {-1,1}) {
        for (int x=0; x<width;) {
            if (!occupied(x,y) || occupied(x,y+side)) { ++x; continue; }
            const int first=x;
            while (x<width && occupied(x,y) && !occupied(x,y+side)) ++x;
            const bool left=!occupied(first-1,y), right=!occupied(x,y);
            const float top=(y+(side>0?1:0))*cell-(side>0?d:0);
            const float start=first*cell+(left?d:0), end=x*cell-(right?d:0);
            emit(start,top,end-start,d,120.0f,side<0?0.0f:362.0f,1807.0f,120.0f);
        }
    }
    for (int x=0; x<width; ++x) for (int side : {-1,1}) {
        for (int y=0; y<height;) {
            if (!occupied(x,y) || occupied(x+side,y)) { ++y; continue; }
            const int first=y;
            while (y<height && occupied(x,y) && !occupied(x+side,y)) ++y;
            const bool top=!occupied(x,first-1), bottom=!occupied(x,y);
            const float left=(x+(side>0?1:0))*cell-(side>0?d:0);
            const float start=first*cell+(top?d:0), end=y*cell-(bottom?d:0);
            emit(left,start,d,end-start,side<0?0.0f:1927.0f,120.0f,120.0f,242.0f);
        }
    }
    for (int y=0; y<height; ++y) for (int x=0; x<width; ++x) {
        if (!occupied(x,y)) continue;
        for (int dx : {-1,1}) for (int dy : {-1,1}) {
            if (occupied(x+dx,y) || occupied(x,y+dy)) continue;
            emit((x+(dx>0?1:0))*cell-(dx>0?d:0),
                 (y+(dy>0?1:0))*cell-(dy>0?d:0), d,d,
                 dx<0?0.0f:1927.0f,dy<0?0.0f:362.0f,120.0f,120.0f);
        }
    }
}
}
