#ifdef NDEBUG
#undef NDEBUG
#endif
#include "ui/GridSortPacking.h"
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosProfile.h"
#include "ui/OuroborosFocusModel.h"
#include <cassert>
#include <iostream>
#include <random>
using namespace FUI::GridSortPacking;
Shape box(int w,int h,int family=0,bool rotate=false) {
    return {w,h,family,rotate,std::vector<unsigned char>(w*h,1)};
}
void verify(const std::vector<Shape>& shapes,int cols,int rows,const std::vector<Position>& p) {
    assert(p.size()==shapes.size());
    std::vector<int> occ(cols*rows);
    for(std::size_t i=0;i<p.size();++i) {
        const auto& s=shapes[i];const auto& q=p[i];
        int w=q.rotation?s.height:s.width,h=q.rotation?s.width:s.height;
        assert(q.col>=0&&q.row>=0&&q.col+w<=cols&&q.row+h<=rows);
        for(int y=0;y<h;++y) for(int x=0;x<w;++x) {
            bool cell=q.rotation?s.cells[(s.height-1-x)*s.width+y]:s.cells[y*s.width+x];
            if(cell) assert(++occ[(q.row+y)*cols+q.col+x]==1);
        }
    }
}
int main() {
    std::vector<Shape> shapes={box(1,4,0),box(1,4,0),box(2,3,1),box(2,3,1)};
    for(int i=0;i<16;++i) shapes.push_back(box(1,1,5));
    std::vector<Position> p;
    assert(Arrange(shapes,12,8,p));verify(shapes,12,8,p);
    assert(p[0].col==p[1].col&&p[1].row==4); // equal-size weapons stack neatly
    assert(p[2].col>p[0].col&&p[4].col>=p[2].col+2); // type bands
    assert(p[4].col==p[11].col&&p[12].col==p[4].col+1); // potion columns
    std::vector<Position> same;assert(Arrange(shapes,12,8,same));
    for(std::size_t i=0;i<p.size();++i) assert(p[i].col==same[i].col&&p[i].row==same[i].row);
    shapes={box(1,4,0,true)};assert(Arrange(shapes,4,1,p));verify(shapes,4,1,p);assert(p[0].rotation==1);
    shapes={{2,2,0,false,{1,0,1,1}},{2,2,1,false,{0,1,0,0}}};
    assert(Arrange(shapes,2,2,p));verify(shapes,2,2,p); // real mask fallback
    p={{7,8,1}};shapes={box(4,4)};assert(!Arrange(shapes,2,2,p));assert(p[0].col==7);
    std::mt19937 rng(2609);
    int successful=0;
    for(int trial=0;trial<500;++trial) {
        shapes.clear();
        for(int i=0,n=1+rng()%30;i<n;++i) shapes.push_back(box(1+rng()%3,1+rng()%5,i/6,true));
        if(Arrange(shapes,22,8,p)) { verify(shapes,22,8,p);++successful; }
    }
    assert(successful>350);
    // Fixed-grid sorting has no artificial page boundaries or reserved gaps.
    shapes={box(5,5),box(5,5)};
    assert(ReservedRows(11,3)==11&&Arrange(shapes,6,11,p,{},3,6));
    verify(shapes,6,11,p);assert(p[0].row==0&&p[1].row==5);
    // Capacity stays 170 with all ten by seventeen cells on screen.
    shapes.assign(FUI::OuroborosProfile::TotalCells,box(1,1));
    std::vector<unsigned char> padding(FUI::OuroborosProfile::Columns*FUI::OuroborosProfile::LogicalRows,0);
    assert(Arrange(shapes,FUI::OuroborosProfile::Columns,FUI::OuroborosProfile::LogicalRows,p,padding));
    verify(shapes,FUI::OuroborosProfile::Columns,FUI::OuroborosProfile::LogicalRows,p);
    int finalRowItems=0;for(const auto& item:p){finalRowItems+=item.row==16;assert(item.row*10+item.col<170);}
    assert(finalRowItems==10);
    for(auto size:std::vector<std::pair<float,float>>{{1280,720},{1920,1080},{2560,1440},{3440,1440}}) {
        auto l=FUI::OuroborosLayout::FitInventory(size.first,size.second,FUI::OuroborosProfile::Columns);
        assert(std::abs(l.cell*FUI::OuroborosLayout::kVisibleMainRows-l.grid.h)<.01f);
        assert(std::abs(l.cell*FUI::OuroborosProfile::Columns-l.grid.w)<.01f);
        assert(l.grid.Bottom()<=l.inventoryPanel.Bottom());
        FUI::OuroborosFocusModel::Grid focus;
        focus.Fit(FUI::OuroborosProfile::Columns,FUI::OuroborosProfile::LogicalRows,
            FUI::OuroborosLayout::kVisibleMainRows,FUI::OuroborosProfile::TotalCells);
        focus.Move(0,8);assert(focus.row==8&&focus.firstRow==0);
        for(int col=0;col<10;++col){
            const float x=l.grid.x+col*l.cell,y=l.grid.y+(focus.row-focus.firstRow)*l.cell;
            assert(x>=l.grid.x&&x+l.cell<=l.grid.Right()+.01f);
            assert(y>=l.grid.y&&y+l.cell<=l.grid.Bottom()+.01f);
        }
        assert((l.prompts.x>=l.grid.Right()||l.prompts.Right()<=l.grid.x||l.prompts.y>=l.grid.Bottom()||l.prompts.Bottom()<=l.grid.y));
        for(const auto& tab:l.navNeighbours)assert(FUI::OuroborosLayout::NavigationHit(l,{tab.x+tab.w*.5f,tab.y+tab.h*.5f}));
    }
    std::cout<<"Packing: deterministic type bands, rotations, masks, failure rollback; "<<successful<<" random layouts verified.170 cells pack in17 logical rows; all17 square rows remain visible at4 resolutions.\n";
}
