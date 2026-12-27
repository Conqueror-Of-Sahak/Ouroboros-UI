#include <cassert>
#include "../native/OuroborosHUD/src/HUDRules.h"
#include "../native/GridInventory/src/ui/OuroborosFogSettings.h"
int main(){using namespace OuroborosRules;
 for(auto flags:{0u,AlwaysOpenFlag,InteractiveMenuFlags})assert(BlocksMenu("CharSelectMenu",flags));
 assert(!BlocksMenu("HUD Menu",0));assert(!BlocksMenu("GridInventoryMenu",0));
 Context c;c.inGame=c.player=c.hudOpen=c.gridOpen=true;c.gridState=1;c.blockingMenu=BlocksMenu("CharSelectMenu",AlwaysOpenFlag);
 assert(ChooseSurface(c)==Surface::Hidden);c.blockingMenu=false;assert(ChooseSurface(c)==Surface::Inventory);
 static_assert(!FUI::OuroborosFogSettings::Enabled());static_assert(FUI::OuroborosFogSettings::DurationMs()==0);
}
