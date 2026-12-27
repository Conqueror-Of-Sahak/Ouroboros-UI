"""Refresh only the R71 repair inputs in the existing complete previews.

The manifest identifies the source modules changed by this repair. Historical
generators are deliberately not rerun: unrelated embedded fixtures stay intact.
"""
from pathlib import Path
import hashlib
import json
import re

ROOT = Path(__file__).resolve().parents[1]
PREVIEW = ROOT / "PC-Preview"
EMBEDDED = re.compile(r'(<script id="embedded" type="application/json">)(.*?)(</script>)', re.S)
TAG = re.compile(r'<(?P<tag>script|style)\b(?P<attrs>[^>]*)>(?P<body>.*?)</(?P=tag)>', re.S)


def synchronize():
    manifest = json.loads((ROOT / "R71-REPAIR-MANIFEST.json").read_text())
    inputs = manifest["previewInputs"]
    modules = {Path(p).name for p in inputs if p.startswith("PC-Preview/") and Path(p).suffix in (".js", ".css")}
    reports = []
    for edition in ("Silver", "Crimson"):
        path = PREVIEW / f"Ouroboros_{edition}_Fix62_PC_Preview.html"
        html = path.read_text(encoding="utf-8")
        seen = set()

        def replace(match):
            source = re.search(r'data-(?:preview-source|r37-light)="([^"]+)"', match["attrs"])
            if not source or source[1] not in modules:
                return match[0]
            name = source[1]
            if name in seen:
                raise ValueError(f"Duplicate embedded repair module: {edition}/{name}")
            seen.add(name)
            raw = (PREVIEW / name).read_text(encoding="utf-8")
            digest = hashlib.sha256(raw.encode()).hexdigest()
            attrs = re.sub(r'\sdata-sha256="[^"]*"', '', match["attrs"])
            body = raw.replace('</script', '<\\/script') if match["tag"] == 'script' else raw
            return f'<{match["tag"]}{attrs} data-sha256="{digest}">{body}</{match["tag"]}>'

        html = TAG.sub(replace, html)
        # Linked inputs are already loaded from source; do not introduce a
        # second copy of the same controller or stylesheet.
        for name in modules - seen:
            if not re.search(r'(?:src|href)="' + re.escape(name) + '"', html):
                raise ValueError(f"Repair module is neither embedded nor linked: {name}")
        match = EMBEDDED.search(html)
        if not match:
            raise ValueError("Missing complete preview runtime payload")
        data = json.loads(match[2])
        retired = {str((ROOT / item["path"]).resolve()) for item in
                   json.loads((ROOT / "docs/qa-r77/retired-files.json").read_text())["removed"]}
        for kind in ("hud", "dialogue"):
            data[kind]["assets"] = {
                name: relative for name, relative in data[kind]["assets"].items()
                if relative.startswith(('data:', 'http:', 'https:')) or
                str((PREVIEW / relative).resolve()) not in retired
            }
        runtime_updates = []
        for rel in inputs:
            for kind, prefix in (
                ("hud", "runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/"),
                ("dialogue", "runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/"),
            ):
                if not rel.startswith(prefix):
                    continue
                name = rel[len(prefix):]
                if name in ("material-option.js", "background-option.js", "hud-layout-option.js"):
                    raise ValueError("Per-edition installer option must not be copied over the preview choice")
                if name.endswith((".css", ".js")) and '/' not in name:
                    group = "css" if name.endswith(".css") else "js"
                    if name not in data[kind][group]:
                        raise ValueError(f"Runtime input absent from payload: {kind}/{name}")
                    raw = (ROOT / rel).read_text(encoding="utf-8")
                    if group == "js":
                        # Nested runtime assets need the existing preview asset
                        # resolver, because the legacy inline helper only
                        # rewrites flat assets/name.ext strings.
                        def resolve_asset(asset_match):
                            name = asset_match[2]
                            asset = ROOT / prefix / "assets" / name
                            if asset.is_file():
                                data[kind]["assets"][name] = "../" + asset.relative_to(ROOT).as_posix()
                            elif name not in data[kind]["assets"]:
                                raise ValueError(f"Missing nested preview asset: {kind}/{name}")
                            return "window.PreviewAsset(" + json.dumps(name) + ")"
                        raw = re.sub(r"(['\"])assets/([^'\"]+/[^'\"]+\.(?:png|webp|ttf))\1",
                                     resolve_asset, raw)
                    data[kind][group][name] = raw
                    runtime_updates.append(f"{kind}/{name}")
        data["previewBuild"].update(version="R79 Weathered Silver", native_windows_built=False,
                                      in_game_render_verified=False, rendered_browser_verified=False)
        packed = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
        html = html[:match.start(2)] + packed + html[match.end(2):]
        path.write_text(html, encoding="utf-8")
        reports.append({"edition": edition, "modules": sorted(seen), "runtimes": runtime_updates,
                        "sha256": hashlib.sha256(path.read_bytes()).hexdigest()})
    from compact_preview_r72 import main as compact_preview
    compact_preview()
    for report in reports:
        page = PREVIEW / f"Ouroboros_{report['edition']}_Fix62_PC_Preview.html"
        report['sha256'] = hashlib.sha256(page.read_bytes()).hexdigest()
    output = ROOT / "docs/qa-r71"
    output.mkdir(parents=True, exist_ok=True)
    (output / "preview-sync.json").write_text(json.dumps(reports, indent=2) + '\n')
    print(json.dumps(reports, indent=2))


if __name__ == "__main__":
    synchronize()
