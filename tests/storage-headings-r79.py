"""Compile actual production storage-heading helpers with text/input recorders.

This isolates the native draw and control contract without loading Skyrim or
substituting a copy of the production helper. It does not render glyph pixels.
"""
from pathlib import Path
import hashlib
import json
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
source_path = ROOT / 'native/GridInventory/src/ui/OuroborosForged.h'
source = source_path.read_text()


def block(needle):
    start = source.index(needle)
    end = source.index('{', start) + 1
    depth = 1
    while depth:
        depth += (source[end] == '{') - (source[end] == '}')
        end += 1
    return source[start:end]


helpers = '\n'.join(block(name) for name in (
    'inline void BoxText(', 'inline bool Button(', 'inline int StorageHeadings('))
preview = (ROOT / 'PC-Preview/concept-inventory-r62.js').read_text()
assert re.search(r"text\(\$\(key\+'Heading65'\),D\.storage\.tabs\[i\],D\.storage\.frame,17\.5,'center',true\)", preview)
assert "write(node,'font-family','var(--concept62-type)')" in preview
fonts = (ROOT / 'native/GridInventory/src/ui/UIRoot.cpp').read_text()
assert 'ImFont* ReferenceFont() {return ReadableFont();}' in fonts
assert 'g_fontReadable = g_fontMain;' in fonts
assert 'ConceptRoman-Regular.ttf' in fonts

fixture = r'''
#include "ui/OuroborosLayout.h"
#include <cassert>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <iostream>
#include <string>
#include <vector>
using ImU32=std::uint32_t;
#define IM_COL32(R,G,B,A) (ImU32(R)|(ImU32(G)<<8)|(ImU32(B)<<16)|(ImU32(A)<<24))
struct ImVec2{float x,y;};
struct ImFont {
    ImVec2 CalcTextSizeA(float px,float,float,const char* value) {
        return {float(std::strlen(value))*px*.55f,px};
    }
};
struct Clip {ImVec2 lo,hi;};
struct Text {ImFont* font;float size;ImVec2 at;ImU32 colour;std::string value;Clip clip;};
struct ImDrawList {
    std::vector<Text> texts;std::vector<Clip> clips,highlights;
    void PushClipRect(ImVec2 lo,ImVec2 hi,bool intersect) {
        assert(intersect && lo.x<hi.x && lo.y<hi.y);clips.push_back({lo,hi});
    }
    void PopClipRect() {assert(!clips.empty());clips.pop_back();}
    void AddText(ImFont* font,float size,ImVec2 at,ImU32 colour,const char* value) {
        assert(!clips.empty());texts.push_back({font,size,at,colour,value,clips.back()});
    }
    void AddRectFilled(ImVec2 lo,ImVec2 hi,ImU32 colour) {
        assert((colour>>24)>0);highlights.push_back({lo,hi});
    }
};
namespace ImGui {
struct ButtonRecord {std::string id;ImVec2 at,size;};
ImDrawList draw;ImVec2 cursor{};std::vector<ButtonRecord> buttons;
std::vector<std::string> tips;int picked=0,hovered=0;
ImDrawList* GetWindowDrawList(){return &draw;}
void SetCursorScreenPos(ImVec2 p){cursor=p;}
bool InvisibleButton(const char* id,ImVec2 size) {
    buttons.push_back({id,cursor,size});return int(buttons.size())==picked;
}
bool IsItemHovered(){return int(buttons.size())==hovered;}
void SetTooltip(const char* format,const char* value){assert(std::string(format)=="%s");tips.emplace_back(value);}
void Reset(int click,int hover){draw={};buttons.clear();tips.clear();picked=click;hovered=hover;}
}
namespace FUI::Theme {float SnapAbs(float px){return (std::max)(1.f,std::round(px));}}
namespace FUI::UIRoot {ImFont reference;ImFont* ReferenceFont(){return &reference;}}
namespace FUI::OuroborosForged {
using Rect=OuroborosLayout::Rect;using Layout=OuroborosLayout::Layout;
'''+helpers+r'''
}
bool near(float a,float b){return std::abs(a-b)<.002f;}
int main(){
    using namespace FUI;
    constexpr std::array<std::array<float,2>,7> viewports{{
        {1280,720},{1920,1080},{2560,1440},{3840,2160},
        {3440,1440},{1600,1200},{1024,768}}};
    constexpr const char* labels[]={"Quest Items","Keys"};
    constexpr const char* captions[]={"QUEST ITEMS","KEYS"};
    int cases=0;
    for(const auto& viewport:viewports) {
        const auto layout=OuroborosLayout::FitInventory(viewport[0],viewport[1],17);
        const float expectedSize=Theme::SnapAbs(17.5f*OuroborosLayout::kConceptToReference*layout.scale);
        for(int selected:{0,1,2})for(int clicked:{0,1,2})for(int hovered:{0,1,2}) {
            ImGui::Reset(clicked,hovered);
            assert(OuroborosForged::StorageHeadings(layout,selected)==clicked);
            assert(ImGui::buttons.size()==2 && ImGui::draw.texts.size()==2);
            assert(ImGui::draw.clips.empty());
            assert(ImGui::draw.highlights.size()==(selected?1u:0u));
            assert(ImGui::tips.size()==(hovered?1u:0u));
            if(hovered)assert(ImGui::tips[0]==labels[hovered-1]);
            for(int i=0;i<2;++i) {
                const auto box=layout.Map(OuroborosLayout::kStorageTabs[i]);
                const auto& button=ImGui::buttons[i];const auto& text=ImGui::draw.texts[i];
                assert(button.id==labels[i]);
                assert(near(button.at.x,box.x)&&near(button.at.y,box.y));
                assert(near(button.size.x,box.w)&&near(button.size.y,box.h));
                assert(text.value==captions[i] && text.font==UIRoot::ReferenceFont());
                assert(text.size==expectedSize && (text.colour>>24)==255);
                assert(near(text.clip.lo.x,box.x)&&near(text.clip.lo.y,box.y));
                assert(near(text.clip.hi.x,box.Right())&&near(text.clip.hi.y,box.Bottom()));
                const auto extent=text.font->CalcTextSizeA(text.size,10000,0,text.value.c_str());
                assert(near(text.at.x+extent.x*.5f,box.x+box.w*.5f));
                assert(near(text.at.y+extent.y*.5f,box.y+box.h*.5f));
                assert(text.at.x>=box.x && text.at.y>=box.y);
                assert(text.at.x+extent.x<=box.Right() && text.at.y+extent.y<=box.Bottom());
            }
            if(selected) {
                const auto box=layout.Map(OuroborosLayout::kStorageTabs[selected-1]);
                const auto& highlight=ImGui::draw.highlights[0];
                assert(near(highlight.lo.x,box.x+2)&&near(highlight.lo.y,box.y+2));
                assert(near(highlight.hi.x,box.Right()-2)&&near(highlight.hi.y,box.Bottom()-2));
            }
            ++cases;
        }
    }
    assert(cases==189);
    std::cout<<"Production storage headings passed: 189 viewport/selection/click/hover cases, two live captions per case, shared reference font, centered clipped text, unchanged button rectangles/IDs/tooltips and selection wash.\n";
}
'''

with tempfile.TemporaryDirectory(prefix='ouroboros-storage-r79-') as temporary:
    temporary = Path(temporary)
    cpp = temporary / 'storage.cpp'
    binary = temporary / 'storage'
    cpp.write_text(fixture)
    subprocess.run(['g++', '-std=c++23', '-O2', '-UNDEBUG', '-I'+str(ROOT/'native/GridInventory/src'),
                    str(cpp), '-o', str(binary)], check=True)
    result = subprocess.run([str(binary)], capture_output=True, text=True, check=True)
    print(result.stdout, end='')

report = {
    'revision': 'R79', 'passed': True, 'cases': 189, 'captionDraws': 378,
    'productionSource': source_path.relative_to(ROOT).as_posix(),
    'sourceSha256': hashlib.sha256(source.encode()).hexdigest(),
    'helpersCompiled': ['BoxText', 'Button', 'StorageHeadings'],
    'previewAuthoredFontSize': 17.5, 'nativeFont': 'UIRoot::ReferenceFont()',
    'captions': ['QUEST ITEMS', 'KEYS'],
    'preserved': ['button rectangles', 'button IDs', 'tooltips', 'selection wash', 'clicked return values'],
    'gpuRendered': False, 'windowsPluginsCompiled': False, 'skyrimTested': False,
    'output': result.stdout.strip(),
}
(ROOT/'docs/qa-r79/storage-heading-check.json').write_text(json.dumps(report, indent=2)+'\n')
