#ifdef NDEBUG
#undef NDEBUG
#endif
#include "ui/OuroborosCatalogue.h"
#include "ui/OuroborosCarrySlots.h"
#include "ui/OuroborosFocusModel.h"
#include "ui/OuroborosProfile.h"
#include <cassert>
#include <iostream>

int main() {
    using namespace FUI;
    using namespace OuroborosProfile;
    static_assert(Columns == 17 && VisibleRows == 9 && LogicalRows == 9 && TotalCells == 153);
    static_assert(CellsPerInvestment == 4 && BaseCells == 77);
    for (int group=OuroborosCatalogue::All; group<=OuroborosCatalogue::Goods; ++group) {
        for (int item=OuroborosCatalogue::Arms; item<=OuroborosCatalogue::Goods; ++item) {
            assert(OuroborosCatalogue::Matches(group,item) == (!group || group==item));
        }
    }
    for (int n=0; n<=35; ++n) {
        const int permanent=StaminaCells(100.f+10*n,100.f,10.f,1+n);
        for (int temporary : {0,5,50}) {
            const int bonus=OuroborosCarrySlots::Combined(permanent,temporary,LockedCells);
            const int unlocked=(std::min)(TotalCells,77+4*n+temporary);
            for (int cell=0; cell<TotalCells; ++cell)
                assert(Owned(cell%Columns,cell/Columns,bonus) == (cell<unlocked));
        }
    }
    OuroborosFocusModel::Grid cursor;
    cursor.Fit(Columns,LogicalRows,VisibleRows,TotalCells);
    for (int n=0; n<100; ++n) cursor.Move(1,1);
    assert(cursor.row==8 && cursor.column==16 && cursor.firstRow==0);
    cursor.Scroll(50);
    assert(cursor.firstRow==0);
    std::cout << "Physical board, all Stamina thresholds, temporary slots, focus and filters passed.\n";
}
