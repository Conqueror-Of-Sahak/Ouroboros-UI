#include "ui/OuroborosLockedCell.h"
#include <cassert>
#include <cmath>
#include <iostream>
#include <limits>
#include <vector>

namespace S=FUI::OuroborosLockedCell;
struct Triangle { S::Point a,b,c; S::Colour colour; };
float Cross(S::Point a,S::Point b,S::Point c) {
    return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
}
bool Contains(const Triangle& t,S::Point p) {
    constexpr float e=.00001f;
    return Cross(t.a,t.b,p)>=-e && Cross(t.b,t.c,p)>=-e && Cross(t.c,t.a,p)>=-e;
}
int main() {
    float area=0;
    for(unsigned i=0;i<S::Outline.size();++i) {
        const auto a=S::Outline[i],b=S::Outline[(i+1)%S::Outline.size()];
        area+=a.x*b.y-a.y*b.x;
    }
    area*=.5f;
    for(float cell:{16.0f,24.0f,28.0f,42.75f,64.0f,96.0f,171.0f}) {
        std::vector<Triangle> triangles;
        S::Triangles(cell,[&](auto a,auto b,auto c,auto colour) {triangles.push_back({a,b,c,colour});});
        // The renderer reserves an exact-size mesh; every reserved vertex and
        // index must be written, and none may reach a neighbouring cell.
        assert(triangles.size()==S::TriangleCount);
        float faceArea=0;
        for(const auto& t:triangles) {
            assert(Cross(t.a,t.b,t.c)>0);
            for(auto p:{t.a,t.b,t.c}) {
                assert(std::isfinite(p.x) && std::isfinite(p.y));
                assert(std::abs(p.x)<cell*.35f && std::abs(p.y)<cell*.35f);
            }
            if(t.colour.a==255)faceArea+=Cross(t.a,t.b,t.c)*.5f;
        }
        assert(std::abs(faceArea-area*cell*cell)<.00001f*cell*cell);
        auto insideFace=[&](S::Point p) {
            for(const auto& t:triangles)
                if(t.colour.r==S::Face.r && t.colour.g==S::Face.g &&
                   t.colour.b==S::Face.b && t.colour.a==S::Face.a && Contains(t,p)) return true;
            return false;
        };
        float glossArea=0;
        unsigned glossCount=0;
        for(const auto& t:triangles) if(t.colour.a==S::Gloss.a) {
            // Gloss may decorate the face, but cannot widen the X, spill into
            // its bevel, or replace a significant part of the dark material.
            assert(insideFace(t.a) && insideFace(t.b) && insideFace(t.c));
            glossArea+=Cross(t.a,t.b,t.c)*.5f;
            ++glossCount;
        }
        assert(glossCount==S::GlossEdges.size());
        assert(glossArea>0 && glossArea<area*cell*cell*.12f);
        auto covered=[&](S::Point p) {
            p.x*=cell;p.y*=cell;
            for(const auto& t:triangles)if(t.colour.a==255 && Contains(t,p))return true;
            return false;
        };
        // A connected X with four visible diagonal arms, not a dot or a plus.
        assert(covered({0,0}));
        for(float x:{-.17f,.17f})for(float y:{-.17f,.17f})assert(covered({x,y}));
        assert(!covered({0,.24f}) && !covered({.24f,0}));
        assert(!covered({0,-.24f}) && !covered({-.24f,0}));
    }
    int invalid=0;
    for(float size:{0.0f,-1.0f,std::numeric_limits<float>::infinity(),
                    std::numeric_limits<float>::quiet_NaN()})
        S::Triangles(size,[&](auto...){++invalid;});
    assert(invalid==0);
    std::cout<<"7 cell scales: complete mesh, positive facets, cell containment, connected X, contained narrow gloss and invalid-size guards passed.\n";
}
