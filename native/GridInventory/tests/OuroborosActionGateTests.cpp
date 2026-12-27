#include "ui/OuroborosActionGate.h"
#include "../../OuroborosHUD/src/HUDRevealClock.h"
#include <cassert>
int main(){
 FUI::OuroborosActionGate gate;int state=0;
 assert(gate.Queue([&]{assert(gate.Forwarding());state=1;},true));
 assert(!gate.Queue([&]{state=99;},true));assert(!gate.Dispatch());assert(state==0);
 gate.RenderedExit();assert(state==0);assert(gate.Dispatch());assert(state==1);assert(gate.Busy());
 assert(!gate.Dispatch());gate.RenderedEntry();assert(!gate.Busy());
 assert(gate.Queue([&]{state=2;},false));gate.Reset();gate.RenderedExit();assert(!gate.Dispatch());assert(state==1);
 assert(gate.Queue([&]{state=3;gate.Reset();},true));gate.RenderedExit();assert(!gate.Dispatch());assert(!gate.Busy());assert(state==3);
 assert(gate.Queue([&]{state=4;},false));gate.RenderedExit();assert(!gate.Dispatch());assert(state==4&&gate.Busy());gate.Reset();
 // Rapid category requests keep the last destination; no intermediate commit.
 assert(gate.QueueNavigation([&]{state=10;})==2);
 assert(gate.QueueNavigation([&]{state=11;})==1);
 gate.RenderedExit();assert(gate.QueueNavigation([&]{state=12;})==1);
 assert(gate.Dispatch());assert(state==12);assert(!gate.Dispatch());
 // A new navigation request can interrupt entry without dispatching twice.
 assert(gate.QueueNavigation([&]{state=13;})==2);gate.RenderedExit();
 assert(gate.Dispatch());assert(state==13);gate.RenderedEntry();
 // A terminal request cannot be replaced by navigation.
 assert(gate.Queue([&]{state=14;},false));assert(gate.QueueNavigation([&]{state=99;})==0);
 gate.RenderedExit();assert(!gate.Dispatch());assert(state==14);gate.Reset();
 OuroborosHUDReveal::Clock clock;auto s=clock.Read();assert(clock.Progress(1000,1075)==0);
 assert(!clock.Ready(s.generation+1,1200,1000));assert(clock.Ready(s.generation,1200,1000));assert(!clock.Ready(s.generation,1300,1000));
 assert(clock.Progress(1199,1075)==0);assert(clock.Progress(1200,1075)==0);assert(clock.Progress(1737,1075)>.49&&clock.Progress(1737,1075)<.51);assert(clock.Progress(2275,1075)==1);
 clock.Arm();assert(clock.Progress(5000,1075)==0);assert(!clock.Ready(s.generation,5200,5000));
 assert(clock.Ready(clock.Read().generation,5000,5000,true));
 assert(clock.Progress(5000,900)==1);
 clock.Arm();assert(clock.Ready(clock.Read().generation,7020,7000));
 assert(clock.Progress(7470,900)==.5);
}
