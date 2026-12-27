"""Compile the three shared menu adapters once in the required base component.

This does not regenerate artwork or replace native game menu controllers.
It preserves the SWF stage dimensions and reuses shared external art libraries.
"""
from pathlib import Path
import argparse
import hashlib
import json
import tempfile
from swf import Movie
from build_book_cover_backgrounds import compile_movie, bitmap_sizes

ROOT = Path(__file__).resolve().parents[1]
ENTRIES = {
    "runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/ouroboros_theme.swf": "OuroborosTheme",
    "runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/book_cover_loading.swf": "OuroborosBookCoverLoading",
    "runtime/30-Loading-Menu/Interface/Ouroboros/loading_backdrop_r7.swf": "OuroborosConceptBackdrop62",
}


def material_compositions(records, spec):
    """Resolve the actual final base+material installation without duplicate SWFs."""
    materials = next(g for g in spec["installer"]["groups"] if g["field"] == "material")["options"]
    result = []
    for record in records:
        installed = record["path"].split("/", 2)[2]
        # Match Stage-FixedPackage's ordered base-component merge.
        candidates = ["runtime/" + component + "/" + installed for component in spec["components"]
                      if (ROOT / "runtime" / component / installed).is_file()]
        assert candidates and candidates[-1] == record["path"], "Shared adapter is shadowed in base: " + installed
        for choice in materials:
            option = "installer/" + choice["source"] + "/" + installed
            assert installed not in choice["assetFiles"], "Shared adapter must inherit the base: " + option
            assert not (ROOT / option).exists(), "Duplicate shared adapter in material payload: " + option
            result.append({"material": choice["id"], "installedPath": installed,
                           "canonicalPath": record["path"], "sha256": record["sha256"], "inherited": True})
    return result


def build(mtasc, std):
    records = []
    spec = json.loads((ROOT / "build-tools/FixedPackage.json").read_text())
    # Compile all entries before changing any staged output. A syntax error
    # leaves the shipped runtime and edition overrides as they were.
    with tempfile.TemporaryDirectory(prefix="ouroboros-r71-") as temporary:
        outputs = []
        for rel, entry in ENTRIES.items():
            original = ROOT / rel
            stage = Movie.read(original).header
            output = Path(temporary) / original.name
            Movie(8, stage, [(1, b""), (0, b"")]).write(output)
            compile_movie(mtasc, std, output, ROOT / "authoring/theme" / (entry + ".as"))
            assert bitmap_sizes(output) == [], "Passive adapter unexpectedly embeds artwork"
            assert Movie.read(output).header == stage, "Stage dimensions changed"
            # R72: passive adapters are identical across materials; never recreate
            # removed overrides or an obsolete material edition.
            destinations = [original]
            outputs.append((entry, output.read_bytes(), destinations))
        for entry, data, destinations in outputs:
            for destination in destinations:
                destination.write_bytes(data)
                records.append({"path": destination.relative_to(ROOT).as_posix(), "entry": entry,
                                "sha256": hashlib.sha256(data).hexdigest(), "stagePreserved": True})
    compositions = material_compositions(records, spec)
    report = {"revision": "R79", "compiler": "MTASC 1.14", "compilationPerformedDuringRepair": True,
              "materialCompositions": compositions, "nativeWindowsBuilt": False,
              "skyrimTested": False, "records": records,
              "sourceInputs": {p.relative_to(ROOT).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
                               for p in sorted((ROOT / "authoring/theme").glob("*.as"))}}
    target = ROOT / "docs/qa-r71"
    target.mkdir(parents=True, exist_ok=True)
    (target / "scaleform-build.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--mtasc", type=Path, required=True)
    parser.add_argument("--std", type=Path, required=True)
    args = parser.parse_args()
    build(args.mtasc.resolve(), args.std.resolve())
