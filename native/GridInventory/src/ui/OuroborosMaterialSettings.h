#pragma once
#include <Windows.h>
#include <cstring>

namespace FUI::OuroborosMaterialSettings {
// FOMOD owns this stable material setting. Cache it once per game session;
// changing an installed material requires the same restart as texture loading.
enum class Finish { Crimson, Silver };
inline Finish Active() {
    static const Finish value=[] {
        char theme[32]{};
        GetPrivateProfileStringA("Material", "Theme", "ultra-silver", theme,
            sizeof(theme), ".\\Data\\SKSE\\Plugins\\OuroborosCrimsonMaterial.ini");
        return std::strcmp(theme,"crimson")==0 ? Finish::Crimson : Finish::Silver;
    }();
    return value;
}
inline bool UltraSilver() { return Active()==Finish::Silver; }
}
