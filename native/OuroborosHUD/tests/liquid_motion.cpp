#ifdef NDEBUG
#undef NDEBUG
#endif
#include "LiquidMotionRules.h"
#include <cassert>
int main(){
 // This SDK-shaped matrix has no GetVectorX method. A quarter turn must
 // project movement along local right, not its transposed/left axis.
 struct Matrix { float entry[3][3]; };
 const Matrix identity{{{1,0,0},{0,1,0},{0,0,1}}};
 const Matrix quarterTurn{{{0,-1,0},{1,0,0},{0,0,1}}};
 assert((OuroborosLiquid::CameraRight(identity)==std::array<double,3>{1,0,0}));
 assert((OuroborosLiquid::CameraRight(quarterTurn)==std::array<double,3>{0,1,0}));
 OuroborosLiquid::CameraMotion turned;
 const auto right=OuroborosLiquid::CameraRight(quarterTurn);
 turned.Sample(1,0,0,{0,0,0},right,1,true);
 assert(turned.Sample(1.033,0,0,{0,1,0},right,1,true).x<0);
 turned.Reset();turned.Sample(2,0,0,{0,0,0},right,1,true);
 assert(turned.Sample(2.033,0,0,{1,0,0},right,1,true).x==0);
 OuroborosLiquid::CameraMotion m;auto a=m.Sample(1,0,0,{0,0,0},{1,0,0},1,true);assert(a.x==0);
 a=m.Sample(1.033,.1,0,{1,0,0},{1,0,0},1,true);assert(a.x<0&&a.x>=-1);
 a=m.Sample(1.066,.1,0,{10000,0,0},{1,0,0},1,true);assert(a.x==0);
 a=m.Sample(1.1,3.14,0,{10000,0,0},{1,0,0},2,true);assert(a.x==0);
 a=m.Sample(1.133,-3.14,0,{10000,0,0},{1,0,0},2,true);assert(std::abs(a.x)<.1);
 a=m.Sample(1.2,0,0,{0,0,0},{1,0,0},2,false);assert(a.x==0&&a.y==0);
 a=m.Sample(1.3,0,0,{0,0,0},{NAN,0,0},2,true);assert(a.x==0&&a.y==0);
}
