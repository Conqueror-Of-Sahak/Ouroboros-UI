"""Check delivered source/compiled/preview agreement; not a rendering test."""
from pathlib import Path
import hashlib
import json
import re
import subprocess
import tempfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
read = lambda rel: (ROOT / rel).read_text(encoding="utf-8")
digest = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()


def verify():
    spec = json.loads(read("build-tools/FixedPackage.json"))
    repair = json.loads(read("R70-REPAIR-MANIFEST.json"))
    compilation = json.loads(read("docs/qa-r70/scaleform-build.json"))
    for rel, expected in compilation["sourceInputs"].items():
        assert digest(ROOT / rel) == expected, f"Recompile changed AS2 source: {rel}"
    for record in compilation["records"]:
        assert digest(ROOT / record["path"]) == record["sha256"], record["path"]
    assert len(compilation["records"]) == 9
    for rel in ("RUN-ME.bat", "BUILD-AIO.bat", "Build-AIO.ps1"):
        assert spec["version"] in read(rel), f"Build identity mismatch: {rel}"
    assert spec["archive"] in read("BUILD-AIO.bat")
    assert ET.parse(ROOT / "installer/fomod/ModuleConfig.xml").getroot().findtext("moduleName") == "Ouroboros UI - " + spec["version"]
    info = ET.parse(ROOT / "installer/fomod/info.xml").getroot()
    assert info.findtext("Version") == spec["packageVersion"]
    expected_missing = set(json.loads(read("SOURCE-MANIFEST.json"))["windows_generated_font_outputs"] +
                           json.loads(read("SOURCE-MANIFEST.json"))["unbuilt_windows_dll_outputs"])
    missing = [rel for rel in spec["required"] if not any((ROOT / "runtime" / part / rel).is_file() for part in spec["components"])]
    assert set(missing) <= expected_missing, f"Missing authored runtime inputs: {set(missing) - expected_missing}"
    parsed = 0
    unused_aliases = []
    modules = [Path(p).name for p in repair["previewInputs"] if p.startswith("PC-Preview/")]
    with tempfile.TemporaryDirectory(prefix="ouroboros-r70-js-") as temporary:
        for edition in ("Silver", "Crimson"):
            html = read(f"PC-Preview/Ouroboros_{edition}_Fix62_PC_Preview.html")
            for name in modules:
                matches = list(re.finditer(r'<(script|style)\b([^>]*data-(?:preview-source|r37-light)="' + re.escape(name) + r'"[^>]*)>(.*?)</\1>', html, re.S))
                assert len(matches) == 1, (edition, name, len(matches))
                expected = read("PC-Preview/" + name)
                if matches[0][1] == "script":
                    expected = expected.replace('</script', '<\\/script')
                assert matches[0][3] == expected, f"Stale embedded source: {edition}/{name}"
            payload = json.loads(re.search(r'<script id="embedded" type="application/json">(.*?)</script>', html, re.S)[1])
            assert payload["dialogue"]["css"]["modern-dialogue.css"] == read("runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/modern-dialogue.css")
            for match in re.finditer(r'<script\b([^>]*)>(.*?)</script>', html, re.S):
                if 'application/json' in match[1] or 'src=' in match[1]:
                    continue
                script = Path(temporary) / "block.js"
                script.write_text(match[2])
                result = subprocess.run(["node", "--check", str(script)], capture_output=True, text=True)
                assert result.returncode == 0, result.stderr
                parsed += 1
            for name, relative in payload["dialogue"]["assets"].items():
                if not relative.startswith(('data:', 'http:', 'https:')):
                    if not (ROOT / "PC-Preview" / relative).resolve().is_file():
                        # R68.1 retains unused V12 wide-surface map entries.
                        # V13 code requests the existing material PNGs instead.
                        code = '\n'.join(payload["dialogue"]["js"].values()) + '\n'.join(payload["dialogue"]["css"].values())
                        replacement = name.replace('-wide.png', '-material.png')
                        assert name.endswith('-wide.png') and '-wide.png' not in code and replacement in payload["dialogue"]["assets"], f"Missing dialogue asset: {name}"
                        unused_aliases.append(edition + '/' + name)
    report = {"passed": True, "compiledMovieCopies": len(compilation["records"]),
              "previewEditions": 2, "parsedEmbeddedScriptBlocks": parsed,
              "requiredRuntimeInputs": len(spec["required"]), "pendingWindowsOutputs": missing,
              "unusedHistoricalAliases": unused_aliases,
              "browserRendered": False, "windowsNativeBuilt": False, "skyrimTested": False}
    (ROOT / "docs/qa-r70/delivery-check.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    verify()
