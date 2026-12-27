"""Exercise DrawSkills' actual input branch with mouse and parked-pointer pad IO."""
from pathlib import Path
import subprocess
import tempfile

native = Path(__file__).resolve().parents[1]
source = (native / "src/ui/OuroborosPages.cpp").read_text()
start = source.index("const bool gamepad=UIRoot::GamepadInputActive();", source.index("void DrawSkills("))
end = source.index("camera.Step(", start)
branch = source[start:end]
fixture = r'''
#include "ui/OuroborosPageModel.h"
#include "ui/OuroborosLayout.h"
#include <cassert>
#include <cmath>
#include <iostream>
#include <limits>
namespace Model=FUI::OuroborosPageModel;
using Rect=FUI::OuroborosLayout::Rect;
using ImVec2=Model::Point;
constexpr int ImGuiMouseButton_Right=1;
namespace UIRoot { bool pad=false;bool GamepadInputActive(){return pad;} }
namespace ImGui {
struct IO {float MouseWheel=0;ImVec2 MousePos{},MouseDelta{};} io;
bool hover=false,drag=false;
IO& GetIO(){return io;}
bool IsMouseHoveringRect(ImVec2,ImVec2){return hover;}
bool IsMouseDragging(int,float){return drag;}
}
Model::Camera camera;
void Apply(bool interactive){
 const Rect viewport{0,0,300,300};const ImVec2 centre{150,150};
''' + branch + r'''
}
void Reset(){camera.Reset();UIRoot::pad=false;ImGui::hover=ImGui::drag=false;ImGui::io={};}
int main(){
 Reset();UIRoot::pad=true;ImGui::io.MouseWheel=2;
 ImGui::io.MousePos={std::numeric_limits<float>::lowest(),std::numeric_limits<float>::lowest()};
 Apply(true);assert(camera.target>1&&camera.anchor.x==0&&camera.anchor.y==0);
 camera.Step(.1f);assert(camera.zoom>1&&camera.pan.x==0&&camera.pan.y==0);
 Reset();ImGui::io.MouseWheel=2;Apply(true);assert(camera.target==1);
 ImGui::hover=true;ImGui::io.MousePos={190,170};Apply(true);
 assert(camera.target>1&&camera.anchor.x==40&&camera.anchor.y==20);
 camera.Step(.1f);assert(camera.pan.x<0&&camera.pan.y<0);
 Reset();UIRoot::pad=true;ImGui::io.MouseWheel=1;Apply(false);assert(camera.target==1);
 Reset();ImGui::hover=ImGui::drag=true;ImGui::io.MouseDelta={6,-4};Apply(true);
 assert(camera.pan.x==6&&camera.pan.y==-4);
 Reset();UIRoot::pad=true;ImGui::drag=true;ImGui::io.MouseDelta={6,-4};Apply(true);
 assert(camera.pan.x==0&&camera.pan.y==0);
 Reset();UIRoot::pad=true;ImGui::io.MouseWheel=std::numeric_limits<float>::quiet_NaN();Apply(true);
 assert(camera.target==1&&std::isfinite(camera.target));
 std::cout<<"Actual perk camera input: parked-pointer pad zoom, mouse anchoring, blocked input and pan isolation passed\n";
}
'''
with tempfile.TemporaryDirectory() as temp:
    code = Path(temp) / "perk-camera.cpp"
    binary = Path(temp) / "perk-camera"
    code.write_text(fixture)
    subprocess.run(["g++", "-std=c++20", "-Wall", "-Wextra", "-Werror", "-I", str(native / "src"),
                    str(code), "-o", str(binary)], check=True)
    subprocess.run([str(binary)], check=True)
