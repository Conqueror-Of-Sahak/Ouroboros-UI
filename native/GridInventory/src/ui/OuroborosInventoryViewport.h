#pragma once
#include "ui/OuroborosFocusModel.h"
#include "ui/OuroborosProfile.h"

namespace FUI::OuroborosInventoryViewport {
// Fixed dimensions: neither contents nor controller focus may grow the grid.
// Recovery records remain intact, but never change visible geometry.
inline int Rows(int usedRows,int ownedCells,bool holding,int visible=OuroborosProfile::VisibleRows) {
    (void)ownedCells;(void)holding;
    (void)usedRows;return (std::max)(1,visible);
}
inline bool HasOverflow(int rows,int visible=OuroborosProfile::VisibleRows) {return rows>visible;}
struct Span {int column,row,width,height;};
struct Backing {int columns,rows;};
inline Backing BackingFor(int columns,int minimumRows,const std::vector<Span>& items) {
    Backing result{(std::max)(1,columns),(std::max)(1,minimumRows)};
    // Enough room even for the worst case of one complete footprint per row.
    for(const auto& item:items){
        result.columns=(std::max)(result.columns,item.width);
        result.rows+=(std::max)(1,item.height);
    }
    result.rows=(std::max)(4096,result.rows);
    return result;
}
inline Backing Surface(int columns,int minimumRows,int usedRows,const std::vector<Span>& items={}) {
    Backing result{(std::max)(1,columns),(std::max)((std::max)(1,minimumRows),usedRows)};
    for(const auto& item:items){
        result.columns=(std::max)(result.columns,item.column+item.width);
        result.rows=(std::max)(result.rows,item.row+item.height);
    }
    return result;
}
inline void Fit(OuroborosFocusModel::Grid& focus,int usedRows,int ownedCells,bool holding,
                int visible=OuroborosProfile::VisibleRows) {
    const int rows=Rows(usedRows,ownedCells,holding,visible);
    focus.Fit(OuroborosProfile::Columns,rows,rows,OuroborosProfile::TotalCells);
}

inline constexpr int BookSocket=13,BookTarget=BookSocket+3;
inline constexpr int QuestTabTarget=14,KeysTabTarget=15;
struct Storage {
    bool open{};
    int selected{1};
    int TabTarget() const {return selected==2?KeysTabTarget:QuestTabTarget;}
    void Select(int tab) {selected=(std::clamp)(tab,1,2);open=true;}
    bool Close() {const bool wasOpen=open;open=false;return wasOpen;}
};

// The tray overlaps the main board, so spatial non-overlap tests alone cannot
// express its navigation. Its two headings and book form explicit entry/exit
// targets; normal grid/item/equipment movement keeps the shared focus model.
template<std::size_t N>
int Move(std::array<OuroborosFocusModel::Grid,3>& boards,
         const std::array<OuroborosFocusModel::Surface,3>& surfaces,
         const std::array<OuroborosFocusModel::Box,N>& sockets,
         Storage& storage,int active,int dx,int dy,
         OuroborosFocusModel::ItemSpan item={},bool holding=false) {
    static_assert(N>BookSocket);
    if(dx&&dy) {
        active=Move(boards,surfaces,sockets,storage,active,dx,0,item,holding);
        return Move(boards,surfaces,sockets,storage,active,0,dy,{},holding);
    }
    if(active==BookTarget&&dx>0) {storage.open=true;return storage.TabTarget();}
    if(storage.open&&(active==QuestTabTarget||active==KeysTabTarget)) {
        if(dx<0) {
            if(active==KeysTabTarget){storage.Select(1);return QuestTabTarget;}
            storage.Close();return BookTarget;
        }
        if(dx>0&&active==QuestTabTarget){storage.Select(2);return KeysTabTarget;}
        if(dy>0) {storage.Select(active==KeysTabTarget?2:1);boards[storage.selected].Reveal();return storage.selected;}
        if(dy<0){storage.Close();return BookTarget;}
    }
    if(storage.open&&(active==1||active==2)&&dy<0&&boards[active].row==0)return storage.TabTarget();
    auto visibleSurfaces=surfaces;
    auto visibleSockets=sockets;
    visibleSurfaces[3-storage.selected]={};
    if(storage.open)visibleSurfaces[0]={};
    else {visibleSurfaces[1]={};visibleSurfaces[2]={};visibleSockets[11]={};visibleSockets[12]={};}
    const int previousColumn=active<3?boards[active].column:-1,previousRow=active<3?boards[active].row:-1;
    int next=OuroborosFocusModel::MoveInventory(boards,visibleSurfaces,visibleSockets,active,dx,dy,item,holding);
    if(storage.open&&(active==1||active==2)&&next==active&&
       boards[active].column==previousColumn&&boards[active].row==previousRow) {
        const auto& grid=boards[active];
        if(dy<0&&grid.row==0)return storage.TabTarget();
        if(dy>0&&grid.row==grid.rows-1){storage.Close();return 0;}
        if(dx<0&&grid.column==0){storage.Close();return BookTarget;}
    }
    if(next==0||next==BookTarget||(next>=3&&next<=12))storage.Close();
    return next;
}
}
