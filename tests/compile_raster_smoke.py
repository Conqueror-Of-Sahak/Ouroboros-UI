"""Compile the actual raster renderer on Linux against the real ImGui headers.

Usage: python3 tests/compile_raster_smoke.py --imgui /path/to/imgui-1.92.8
This checks the entire translation unit, including fallback drawing branches.
Only the Win32 INI function and two opaque engine types are declared locally.
It does not link a Windows DLL or test Skyrim rendering.
"""
from pathlib import Path
import argparse
import subprocess
import tempfile


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--imgui", required=True, type=Path)
    parser.add_argument("--compiler", default="g++")
    args = parser.parse_args()
    imgui = args.imgui.resolve()
    if not (imgui / "imgui.h").is_file():
        parser.error("--imgui must contain the real imgui.h used by this build")
    root = Path(__file__).resolve().parents[1]
    source = root / "native/GridInventory/src"
    with tempfile.TemporaryDirectory(prefix="ouroboros-raster-check-") as temp:
        platform = Path(temp)
        (platform / "Windows.h").write_text(
            "#pragma once\n"
            "unsigned int GetPrivateProfileIntA(const char*, const char*, int, const char*);\n"
        )
        forward = platform / "engine_fwd.h"
        forward.write_text(
            "#pragma once\n"
            "namespace RE { class TESBoundObject; class ThumbstickEvent; class InputEvent; }\n"
        )
        subprocess.run([
            args.compiler, "-std=c++23", "-fsyntax-only", "-fmax-errors=8",
            "-I" + str(platform), "-I" + str(imgui), "-I" + str(source),
            "-include", str(forward), str(source / "ui/OuroborosRaster.cpp"),
        ], check=True)
    print("PASS: complete OuroborosRaster.cpp compile check against real ImGui headers")


if __name__ == "__main__":
    main()
