"""Run the builder's engine-free C++ checks with a local GCC-compatible compiler.

Discovers the same test targets from Build-AIO.ps1 and their source/include
paths from each CMakeLists.txt. Does not compile or load the Windows plugins.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import argparse
import json
import re
import subprocess


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--compiler', default='g++')
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--jobs', type=int, default=2)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    wanted = set(re.findall(r"'((?:Ouroboros\w+|DialoguePresentation)Tests)'",
                           (root / 'Build-AIO.ps1').read_text()))
    targets = []
    for project in sorted((root / 'native').iterdir()):
        cmake = project / 'CMakeLists.txt'
        if not cmake.is_file():
            continue
        text = cmake.read_text()
        for name, raw in re.findall(r'add_executable\((\w+)\s+([^)]*)\)', text):
            if name not in wanted:
                continue
            sources = [project / s for s in raw.split() if s.endswith('.cpp')]
            assert sources, name
            includes = re.findall(r'target_include_directories\(' + re.escape(name)
                                  + r'\s+PRIVATE\s+([^)]*)\)', text)
            flags = ['-I' + str(project / p) for group in includes for p in group.split()]
            targets.append((name, sources, flags))
    assert {name for name, _, _ in targets} == wanted, 'A builder test was not resolved'

    def run(target):
        name, sources, includes = target
        binary = output / name
        command = [args.compiler, '-std=c++23', '-O2', '-UNDEBUG', '-pthread',
                   *includes, *map(str, sources), '-o', str(binary)]
        compiled = subprocess.run(command, cwd=root, capture_output=True, text=True)
        (output / (name + '.compile.log')).write_text(compiled.stdout + compiled.stderr)
        result = {'name': name, 'compile_exit': compiled.returncode, 'run_exit': None}
        if compiled.returncode == 0:
            extra = [str(root / 'docs/qa42-magic/synthetic-font.swf')] if name == 'OuroborosMagicRulesTests' else []
            checked = subprocess.run([str(binary), *extra], cwd=root, capture_output=True, text=True)
            (output / (name + '.run.log')).write_text(checked.stdout + checked.stderr)
            result['run_exit'] = checked.returncode
        print(('PASS ' if result['run_exit'] == 0 else 'FAIL ') + name, flush=True)
        return result

    with ThreadPoolExecutor(max_workers=max(1, args.jobs)) as pool:
        results = list(pool.map(run, targets))
    (output / 'results.json').write_text(json.dumps(results, indent=2) + '\n')
    passed = sum(r['run_exit'] == 0 for r in results)
    print(f'{passed}/{len(results)} builder native checks passed', flush=True)
    return 0 if passed == len(results) else 1


if __name__ == '__main__':
    raise SystemExit(main())
