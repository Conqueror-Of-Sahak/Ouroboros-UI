#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <vector>

// Controller navigation addresses cells and rows, never an integrated pointer.
namespace FUI::OuroborosFocusModel {
struct Grid {
 int column{},row{},firstRow{},columns{12},rows{22},visibleRows{14},validCells{};
 int excludedBegin{-1},excludedEnd{-1};
 bool Valid(int c,int r) const {
  const int index=r*columns+c;
  return c>=0&&c<columns&&r>=0&&r<rows&&(validCells<=0||index<validCells)&&
      !(excludedBegin>=0&&index>=excludedBegin&&index<excludedEnd);
 }
 void ClampCell() {
  column=(std::clamp)(column,0,columns-1);row=(std::clamp)(row,0,rows-1);
  int index=row*columns+column;
  if(validCells>0)index=(std::min)(index,validCells-1);
  if(excludedBegin>=0&&index>=excludedBegin&&index<excludedEnd)
   index=excludedBegin>0?excludedBegin-1:(std::min)(excludedEnd,columns*rows-1);
  row=index/columns;column=index%columns;
 }
 void Exclude(int begin=-1,int end=-1) {excludedBegin=begin;excludedEnd=end;ClampCell();}
 void Fit(int c,int r,int visible,int valid=0) {
  validCells=valid;
  columns=(std::max)(1,c);rows=(std::max)(1,r);visibleRows=(std::max)(1,visible);
  ClampCell();
  firstRow=(std::clamp)(firstRow,0,(std::max)(0,rows-visibleRows));
 }
 void Reveal() {
  ClampCell();
  if(row<firstRow)firstRow=row;
  if(row>=firstRow+visibleRows)firstRow=row-visibleRows+1;
  firstRow=(std::clamp)(firstRow,0,(std::max)(0,rows-visibleRows));
 }
 void Move(int dx,int dy) {column=(std::clamp)(column+dx,0,columns-1);row=(std::clamp)(row+dy,0,rows-1);Reveal();}
 void Scroll(int delta) {
  firstRow=(std::clamp)(firstRow+delta,0,(std::max)(0,rows-visibleRows));
  row=(std::clamp)(row,firstRow,(std::min)(rows-1,firstRow+visibleRows-1));
  ClampCell();
 }
};
// Published by the three visible player boards after layout. Crossing a border
// picks the nearest cell on the neighbouring board, including after it resizes.
struct Surface {float x{},y{},cell{};};
struct Box {float x{},y{},w{},h{};};
struct ItemSpan {int column{},row{},width{},height{};};
// Grid IDs precede socket IDs. Empty cells and placement advance one cell;
// browsing leaves the current item's footprint in a single directional step.
template<std::size_t N>
int MoveInventory(std::array<Grid,3>& boards,const std::array<Surface,3>& surfaces,
                  const std::array<Box,N>& sockets,int active,int dx,int dy,
                  ItemSpan item={},bool holding=false) {
 if(dx&&dy){active=MoveInventory(boards,surfaces,sockets,active,dx,0,item,holding);return MoveInventory(boards,surfaces,sockets,active,0,dy,{},holding);}
 if(!dx&&!dy)return active;
 std::array<Box,3+N> frames{};
 for(int i=0;i<3;++i){const auto& s=surfaces[i];const auto& g=boards[i];frames[i]={s.x,s.y,g.columns*s.cell,(std::min)(g.rows,g.visibleRows)*s.cell};}
 for(std::size_t i=0;i<N;++i)frames[i+3]=sockets[i];
 if(active<0||active>=static_cast<int>(frames.size()))active=0;
 const auto src=frames[active];
 float x=src.x+src.w*.5f,y=src.y+src.h*.5f;
 int column=0,row=0;
 if(active<3){
  auto& g=boards[active];const auto& s=surfaces[active];
  x=s.x+(g.column+.5f)*s.cell;y=s.y+(g.row-g.firstRow+.5f)*s.cell;
  column=g.column+dx;row=g.row+dy;
  if(!holding&&item.width>0&&item.height>0&&g.column>=item.column&&g.column<item.column+item.width&&g.row>=item.row&&g.row<item.row+item.height){
   if(dx)column=dx>0?item.column+item.width:item.column-1;
   if(dy)row=dy>0?item.row+item.height:item.row-1;
  }
  // Padding at the end of a capacity band is not a selectable cell. Skip it
  // vertically when recovery rows follow; horizontally it is a region edge.
  if(dy)while(column>=0&&column<g.columns&&row>=0&&row<g.rows&&!g.Valid(column,row))row+=dy>0?1:-1;
  if(g.Valid(column,row)){g.column=column;g.row=row;g.Reveal();return active;}
 }
 int next=active;float best=1e30f;
 for(int i=0;i<static_cast<int>(frames.size());++i)if(i!=active){
  const auto& r=frames[i];if(r.w<=0||r.h<=0)continue;
  if((dx<0&&r.x+r.w>src.x+.01f)||(dx>0&&r.x<src.x+src.w-.01f)||
     (dy<0&&r.y+r.h>src.y+.01f)||(dy>0&&r.y<src.y+src.h-.01f))continue;
  const float inset=i<3?surfaces[i].cell*.5f:0;
  const float cx=i<3?(std::clamp)(x,r.x+inset,r.x+r.w-inset):r.x+r.w*.5f;
  const float cy=i<3?(std::clamp)(y,r.y+inset,r.y+r.h-inset):r.y+r.h*.5f;
  const float distance=(cx-x)*(cx-x)+(cy-y)*(cy-y);
  if(distance<best){best=distance;next=i;}
 }
 if(next<3){
  auto& g=boards[next];const auto& s=surfaces[next];
  if(next==active){g.column=(std::clamp)(column,0,g.columns-1);g.row=(std::clamp)(row,0,g.rows-1);}
  else if(s.cell>0){g.column=(std::clamp)(int(std::floor((x-s.x)/s.cell)),0,g.columns-1);g.row=(std::clamp)(g.firstRow+int(std::floor((y-s.y)/s.cell)),g.firstRow,(std::min)(g.rows-1,g.firstRow+g.visibleRows-1));}
  g.Reveal();
 }
 return next;
}
inline int MoveAcross(std::array<Grid,3>& boards,const std::array<Surface,3>& surfaces,int active,int dx,int dy) {
 auto& from=boards[active];
 const auto& src=surfaces[active];
 int next=active;
 const float x=src.x+(from.column+.5f)*src.cell, y=src.y+(from.row-from.firstRow+.5f)*src.cell;
 const bool edge=(dx<0&&from.column==0)||(dx>0&&from.column==from.columns-1)||
     (dy<0&&from.row==0)||(dy>0&&from.row==from.rows-1);
 if(edge) {
   float best=1e30f;
   for(int i=0;i<3;++i)if(i!=active&&surfaces[i].cell>0) {
     const auto& s=surfaces[i];const auto& g=boards[i];
     const float right=s.x+g.columns*s.cell,bottom=s.y+(std::min)(g.rows,g.visibleRows)*s.cell;
     if((dx<0&&right>src.x+.01f)||(dx>0&&s.x<src.x+from.columns*src.cell-.01f)||
        (dy<0&&bottom>src.y+.01f)||(dy>0&&s.y<src.y+(std::min)(from.rows,from.visibleRows)*src.cell-.01f))continue;
     const float cx=(std::clamp)(x,s.x+s.cell*.5f,right-s.cell*.5f);
     const float cy=(std::clamp)(y,s.y+s.cell*.5f,bottom-s.cell*.5f);
     const float distance=(cx-x)*(cx-x)+(cy-y)*(cy-y);
     if(distance<best){best=distance;next=i;}
   }
 }
 const auto& dst=surfaces[next];
 if(next==active || dst.cell<=0 || src.cell<=0){from.Move(dx,dy);return active;}
 auto& to=boards[next];
 to.column=(std::clamp)(static_cast<int>(std::floor((x-dst.x)/dst.cell)),0,to.columns-1);
 to.row=(std::clamp)(to.firstRow+static_cast<int>(std::floor((y-dst.y)/dst.cell)),to.firstRow,(std::min)(to.rows-1,to.firstRow+to.visibleRows-1));
 to.Reveal();
 return next;
}
struct Repeat {
 int direction{};float elapsed{};
 int Update(float value,float dt) {
  const int next=std::isfinite(value)?value>.55f?1:value<-.55f?-1:0:0;
  if(next!=direction){direction=next;elapsed=.34f;return next;}
  if(!next)return 0;
  elapsed-=(std::clamp)(dt,0.f,.1f);
  if(elapsed>0)return 0;
  elapsed=.09f;return next;
 }
};
}
