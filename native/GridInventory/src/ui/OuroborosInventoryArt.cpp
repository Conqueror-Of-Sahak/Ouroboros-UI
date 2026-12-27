#include "ui/OuroborosInventoryArt.h"
#include "ui/OuroborosMenuFinish80.h"
#include <Windows.h>
// R81: artwork choices from old INIs cannot replace the approved renderers.
// Contact-shadow preference is independent of menu materials and remains live.
namespace FUI::OuroborosInventoryArt {
namespace {
constexpr const char* file=".\\Data\\SKSE\\Plugins\\OuroborosInventoryArt.ini";
Light ReadLighting(){char value[24]{};GetPrivateProfileStringA("Lighting","ContactShadows","Soft",value,sizeof(value),file);Profile p;p.SetLighting(value);return p.lighting;}
Light& CurrentLight(){static Light value=ReadLighting();return value;}
}
bool Paint(Place id,ImDrawList* dl,ImVec2 lo,ImVec2 hi,float){
 if(!dl||hi.x<=lo.x||hi.y<=lo.y)return false;
 if(id>=Place::EquipHead&&id<=Place::EquipRingR){OuroborosMenuFinish80::InkSlot(dl,{lo.x,lo.y,hi.x-lo.x,hi.y-lo.y});return true;}
 return false;
}
bool PaintOverride(Place,ImDrawList*,ImVec2,ImVec2,float){return false;}
Light Lighting(){return CurrentLight();}
void ContactQuad(ImDrawList* dl,ImTextureID texture,const ImVec2 points[4],float scale,ImVec2 uv0,ImVec2 uv1){
    const auto mode=Lighting();if(!dl||!texture||mode==Light::Off||scale<=0)return;
    const int shade=mode==Light::Deep?82:55;
    // Same alpha and rotation as the live sprite. Consecutive taps share one texture.
    const ImVec2 taps[]={{0,.65f},{-.65f,1.4f},{.65f,1.4f},{0,2.2f}};
    for(const auto& d:taps){
        ImVec2 p[4];for(int i=0;i<4;++i)p[i]={points[i].x+d.x*scale,points[i].y+d.y*scale};
        dl->AddImageQuad(texture,p[0],p[1],p[2],p[3],uv0,{uv1.x,uv0.y},uv1,{uv0.x,uv1.y},IM_COL32(1,2,4,shade));
    }
}
void ContactRect(ImDrawList* dl,ImTextureID texture,ImVec2 a,ImVec2 b,float scale,ImVec2 uv0,ImVec2 uv1){
    const ImVec2 p[]={a,{b.x,a.y},b,{a.x,b.y}};ContactQuad(dl,texture,p,scale,uv0,uv1);
}
bool UsingReference(Place){return false;}
bool UsingOriginal(Place id){return id!=Place::Count;}
void Editor(float){
 ImGui::TextUnformatted("Menu artwork: approved R81 originals");
 int light=static_cast<int>(CurrentLight());
 if(ImGui::Combo("Contact shadows",&light,lights,3)){
  if(WritePrivateProfileStringA("Lighting","ContactShadows",lights[light],file))CurrentLight()=static_cast<Light>(light);
 }
}
}
