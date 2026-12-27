"""Compile the shared Scaleform adapters after the R79 UI consistency fixes.

The native overlay owns all seven menu tabs. These passive AS2 adapters own
the menu body, frame and scrollbar artwork; no second navigation layer is
created. All outputs compile and validate before any runtime file is replaced.
"""
from pathlib import Path
import argparse
import hashlib
import json
import subprocess
import tempfile

from swf import Movie
from build_book_cover_backgrounds import compile_movie, bitmap_sizes
from build_repair_r71 import ENTRIES, material_compositions

ROOT = Path(__file__).resolve().parents[1]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def build(mtasc, std):
    compiler = subprocess.run([str(mtasc), "-help"], capture_output=True,
                              text=True, check=True).stdout.splitlines()[0]
    records, pending = [], []
    with tempfile.TemporaryDirectory(prefix="ouroboros-r79-ui-") as temporary:
        for relative, entry in ENTRIES.items():
            source = ROOT / relative
            stage = Movie.read(source).header
            output = Path(temporary) / source.name
            Movie(8, stage, [(1, b""), (0, b"")]).write(output)
            compile_movie(mtasc, std, output, ROOT / "authoring/theme" / (entry + ".as"))
            movie = Movie.read(output)
            assert movie.header == stage, f"Stage changed: {relative}"
            assert not bitmap_sizes(output), f"Adapter embedded raster artwork: {relative}"
            actions = b"".join(data for code, data in movie.tags if code in (12, 59))
            assert entry.encode() in actions, f"Compiled entry missing: {entry}"
            pending.append((source, output.read_bytes()))
            records.append({"path": relative, "entry": entry,
                            "sha256": digest(output), "bytes": output.stat().st_size,
                            "stagePreserved": True, "embeddedRasters": 0,
                            "compiledEntryPresent": True})
        # Resolve the final install owners before committing the compiled bytes.
        spec = json.loads((ROOT / "build-tools/FixedPackage.json").read_text())
        compositions = material_compositions(records, spec)
        for source, data in pending:
            source.write_bytes(data)
    report = {
        "revision": "R79 UI consistency", "passed": True,
        "compiler": compiler, "compilerSha256": digest(mtasc),
        "entriesCompiled": len(records), "records": records,
        "materialCompositions": compositions,
        "sourceInputs": {p.relative_to(ROOT).as_posix(): digest(p)
                         for p in sorted((ROOT / "authoring/theme").glob("*.as"))},
        "navigationOwner": "Native OuroborosMenuTabs; JournalHeader hides legacy Scaleform tabs",
        "scaleformRendered": False, "windowsNativeBuilt": False, "skyrimTested": False,
    }
    target = ROOT / "docs/qa-r79-ui-fixes"
    target.mkdir(parents=True, exist_ok=True)
    (target / "scaleform-build.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({"passed": True, "entriesCompiled": len(records),
                      "report": "docs/qa-r79-ui-fixes/scaleform-build.json"}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--mtasc", type=Path, required=True)
    parser.add_argument("--std", type=Path, required=True)
    args = parser.parse_args()
    build(args.mtasc.resolve(), args.std.resolve())
