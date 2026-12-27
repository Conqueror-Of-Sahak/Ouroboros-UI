#include "ui/OuroborosMagicFocusR68.h"
#include "ui/OuroborosMagicCategories.h"
#include <cassert>
int main(){
  using namespace FUI;
  using namespace OuroborosMagicFocusR68;
  auto stage=Stage::kSchools;
  assert(OnBack(stage)==BackAction::kExitMenu); // B at schools closes inventory.
  stage=Stage::kSpells;                         // A enters Destruction.
  assert(OnBack(stage)==BackAction::kReturnToSchools);
  stage=AfterBack(stage);                      // first B navigates up a level.
  assert(stage==Stage::kSchools);
  assert(OnBack(stage)==BackAction::kExitMenu); // second B closes the menu.
  using namespace OuroborosMagicCategories;
  for(int i=0;i<9;i++)assert(Step(i,1)==(i+1)%9);
  assert(Step(0,-1)==8);
  assert(Items[0].school==3);                // Destruction filters real school 3.
}
