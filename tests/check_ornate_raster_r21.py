"""Execute the actual C++ renderer against real ImGui; only texture I/O is stubbed."""
from pathlib import Path
import argparse,subprocess,tempfile
def main():
 p=argparse.ArgumentParser();p.add_argument('--imgui',required=True,type=Path);a=p.parse_args()
 root=Path(__file__).resolve().parents[1];src=root/'native/GridInventory/src';imgui=a.imgui.resolve()
 with tempfile.TemporaryDirectory(prefix='ouroboros-r21-') as directory:
  temp=Path(directory)
  (temp/'Windows.h').write_text('#pragma once\nunsigned int GetPrivateProfileIntA(const char*,const char*,int,const char*);\n')
  (temp/'engine_fwd.h').write_text('#pragma once\nnamespace RE {class TESBoundObject;class ThumbstickEvent;class InputEvent;}\n')
  executable=temp/'raster'
  subprocess.run(['g++','-std=c++23','-O1','-ffunction-sections','-fdata-sections','-Wl,--gc-sections',
   '-I'+str(temp),'-I'+str(imgui),'-I'+str(src),'-include',str(temp/'engine_fwd.h'),
   str(root/'tests/ornate-raster-r21.cpp'),str(src/'ui/OuroborosRaster.cpp'),
   *(str(imgui/n) for n in ['imgui.cpp','imgui_draw.cpp','imgui_tables.cpp','imgui_widgets.cpp']),'-o',str(executable)],check=True)
  subprocess.run([str(executable)],check=True)
if __name__=='__main__':main()
