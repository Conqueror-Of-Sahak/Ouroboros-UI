#ifdef NDEBUG
#undef NDEBUG
#endif
#include "ui/OuroborosProfile.h"
#include "ui/ItemDef.h"
#include "ui/GridSortPacking.h"
#include "ui/OuroborosLayout.h"
#include <cassert>
#include <iostream>
#include <limits>
#include <iterator>

int main() {
    using FUI::OuroborosProfile::Proportional;
    FUI::ItemDef legacy;
    legacy.w=legacy.h=2; legacy.rx=17; legacy.ry=19; legacy.rz=23;
    const auto potion=Proportional(legacy,"potion");
    const auto cuirass=Proportional(legacy,"armor_body_heavy");
    const auto clothes=Proportional(legacy,"armor_cloth");
    assert(potion.w==1&&potion.h==1&&potion.scale==legacy.scale && potion.fscale==legacy.fscale);
    assert(cuirass.w==3&&cuirass.h==3&&clothes.w==1&&clothes.h==2);
    assert(potion.rx==17&&potion.ry==19&&potion.rz==23);
    auto tiny=potion;tiny.scale=.4f;assert(Proportional(tiny,"potion").scale==.4f);
    auto bag=legacy;bag.bag=1;bag.bw=8;bag.bh=5;
    assert(Proportional(bag,"potion").w==2&&Proportional(bag,"potion").bh==5);
    auto shape=legacy;shape.shape="11|10";
    assert(Proportional(shape,"armor_body_heavy").shape==shape.shape);
    assert(Proportional(shape,"armor_body_heavy").w==2);
    const auto layout=FUI::OuroborosLayout::FitInventory(1920,1080,FUI::OuroborosProfile::Columns);
    // The enlarged grid retains physical square cells and all authored columns.
    assert(std::abs(layout.cell*FUI::OuroborosProfile::Columns-layout.grid.w)<.001f);
    using FUI::OuroborosProfile::StaminaCells;
    assert(StaminaCells(100,100,10,1)==0);
    assert(StaminaCells(110,100,10,2)==4);
    assert(StaminaCells(200,100,10,11)==40);
    assert(StaminaCells(250,150,10,11)==40);
    assert(StaminaCells(1000,100,10,2)==4);
    assert(StaminaCells(90,100,10,20)==0);
    assert(StaminaCells(200,100,0,20)==0);
    assert(StaminaCells(NAN,100,10,20)==0);
    using namespace FUI::OuroborosProfile;
    assert(StaminaCells(420,100,10,33)==90);
    assert(StaminaCells(430,100,10,34)==90);
    assert(StaminaCells(10000,100,10,900)==90);
    assert(StaminaCells(INFINITY,100,10,20)==0);
    for(int bonus=-4;bonus<=LockedCells+4;++bonus) {
        int owned=0;for(int y=0;y<LogicalRows;++y)for(int x=0;x<Columns;++x) owned+=Owned(x,y,bonus);
        assert(owned==BaseCells+std::clamp(bonus,0,LockedCells));
        assert(!Owned(Columns,0,bonus));assert(!Owned(0,LogicalRows,bonus));
    }
    assert(TotalCells==170 && BaseCells==80 && VisibleRows==17 && Columns==10 && LogicalRows==17);
    // Changing the board shape preserves exact 80 starting and 170 maximum ownership.
    for(int y=0;y<LogicalRows;++y)for(int x=0;x<Columns;++x) {
        assert(ValidCell(x,y)==(y*Columns+x<TotalCells));
        assert(Owned(x,y,0)==(y*Columns+x<BaseCells));
        assert(Owned(x,y,LockedCells)==ValidCell(x,y));
    }
    assert(ValidCell(9,16)&&!ValidCell(10,16)&&!ValidCell(0,17));
    // The complete 170-cell board fits without scrolling.
    assert(std::abs(layout.cell*FUI::OuroborosLayout::kVisibleMainRows-layout.grid.h)<.001f);
    assert(layout.grid.Bottom()<layout.shell.Bottom());
    assert(OnOnePage(VisibleRows,6));assert(!OnOnePage(VisibleRows-2,4));
    const auto heavy=Proportional(legacy,"armor_body_heavy",50);
    const auto veryHeavy=Proportional(legacy,"armor_body_heavy",90);
    assert(heavy.w==5 && heavy.h==5 && veryHeavy.w==6 && veryHeavy.h==6);
    assert(Proportional(legacy,"potion",.5f).w==1);
    auto weightedBag=Proportional(bag,"misc",60);assert(weightedBag.bw==8&&weightedBag.bh==5&&weightedBag.w>bag.w);
    assert(Proportional(shape,"armor_body_heavy",90).shape!=shape.shape);
    const auto check=[&](std::string_view name,float weight,int w,int h) {
        const auto d=Proportional(legacy,name,weight);
        assert(d.w==w && d.h==h);
    };
    check("armor_body_heavy",38,5,5); check("weap_greatsword",24,2,5); check("ammo_arrow",0,1,4);
    check("armor_body_light",6,3,3); check("armor_cape",2,1,1); check("misc_ingot",1,2,1);
    check("misc_ingot",10,2,1); check("unknown-mod-category",8,2,2);
    check("misc_lantern",0,1,2); check("misc_lantern",1,1,2); check("misc_lantern",24,2,3);
    const auto lantern=Proportional(legacy,"misc_lantern",1,96,96,96);
    assert(lantern.w==1&&lantern.h==2);
    check("potion",1.49f,1,1); check("potion",1.5f,1,2);
    check("ammo_arrow",9999,1,4); check("ammo_bolt",0,1,3);
    auto oldSword=FUI::ParseItemDef("shape:1|1|1|1, ry:19, fx:0.2",legacy);
    auto sword=Proportional(oldSword,"weap_greatsword",22);
    assert(sword.w==2 && sword.h==5 && sword.shape.empty() && sword.ry==19 && sword.fx==oldSword.fx);
    auto pouch=legacy;
    assert(Proportional(pouch,"container_pouch",1).w==2);
    for(std::size_t i=0;i<std::size(FUI::OuroborosBulk::profiles);++i) {
        const auto& p=FUI::OuroborosBulk::profiles[i];
        if(i) assert(FUI::OuroborosBulk::profiles[i-1].category<p.category);
        const auto* previous=&p.bands[0];
        check(p.category,-1,previous->w,previous->h);
        check(p.category,NAN,previous->w,previous->h);
        for(const auto& band:p.bands) {
            if(!band.w)break;
            check(p.category,std::nextafter(band.weight,-INFINITY),previous->w,previous->h);
            check(p.category,band.weight,band.w,band.h);
            check(p.category,std::nextafter(band.weight,INFINITY),band.w,band.h);
            assert(band.w>=previous->w && band.h>=previous->h && band.w<=6 && band.h<=6);
            previous=&band;
        }
        check(p.category,std::numeric_limits<float>::max(),previous->w,previous->h);
    }
    struct NoBounds { float GetWeight() const {return 2.f;} };
    struct Point {short x,y,z;};
    struct BoundRecord:NoBounds {struct {Point boundMin,boundMax;} boundData;};
    NoBounds unbounded; BoundRecord wide{{},{{-5,-1,-47},{5,1,47}}};
    const auto pole=FromRecord(legacy,"misc_tool",wide);
    assert(pole.w==1 && pole.h==3);
    assert(FromRecord(legacy,"misc_tool",unbounded).h==2);
    assert(FromRecord(legacy,"armor_cape",wide).h==1);
    assert(Proportional(legacy,"misc",0,65,65,0).w==3);
    assert(Proportional(legacy,"misc",0,-1,8,240).h==1);
    assert(Proportional(legacy,"misc",0,2147483647,0,0).h==6);
    using namespace FUI::GridSortPacking;
    std::vector<Shape> shapes;
    for (int i=0;i<32;++i)shapes.push_back({1,1,0,false,{1}});
    for (int i=0;i<8;++i)shapes.push_back({cuirass.w,cuirass.h,1,true,std::vector<unsigned char>(9,1)});
    for (int i=0;i<4;++i)shapes.push_back({clothes.w,clothes.h,2,true,std::vector<unsigned char>(clothes.w*clothes.h,1)});
    std::vector<Position> positions;
    assert(Arrange(shapes,22,8,positions));
    assert(positions.size()==shapes.size());
    std::vector<int> occupied(22*8);
    for (size_t i=0;i<positions.size();++i){
        const auto& p=positions[i];const auto& s=shapes[i];
        int w=p.rotation?s.height:s.width,h=p.rotation?s.width:s.height;
        assert(p.col>=0&&p.row>=0&&p.col+w<=22&&p.row+h<=8);
        for(int y=0;y<h;++y)for(int x=0;x<w;++x)assert(++occupied[(p.row+y)*22+p.col+x]==1);
    }
    std::vector<unsigned char> sealed(Columns*LogicalRows*2,0);
    for(int y=0;y<LogicalRows;++y)for(int x=0;x<Columns;++x) sealed[y*Columns+x]=!Owned(x,y,4);
    shapes.assign(35,Shape{2,2,0,true,{1,1,1,1}});
    assert(Arrange(shapes,Columns,LogicalRows*2,positions,sealed));
    for(size_t i=0;i<positions.size();++i) {
        const auto p=positions[i];
        for(int y=0;y<2;++y)for(int x=0;x<2;++x)assert(!sealed[(p.row+y)*Columns+p.col+x]);
    }
    std::cout<<"Physical item sizes, preserved bag/custom shape data and mixed-item packing passed.\n";
}
