"""Compile the scene's ownership operation against an unchanged pinned header.

Run with --header PATH/TO/CommonLib/include/RE/N/NiSmartPointer.h.
This is an isolated C++ compatibility/refcount test, not a Skyrim/MSVC build.
Only the unrelated CRC hash declaration is stubbed; NiPointer is not mocked.
"""
import argparse
import hashlib
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

p = argparse.ArgumentParser()
p.add_argument('--header', type=Path, required=True)
p.add_argument('--compiler', default=shutil.which('c++'))
args = p.parse_args()
if not args.compiler:
    p.error('A C++20 compiler is required for this isolated test.')
root = Path(__file__).resolve().parents[1]
cmake = (root / 'native/GridInventory/CMakeLists.txt').read_text()
pin = '0e167dd4c3981d586a53953e2c1a608e2c4ccedf'
assert pin in cmake, 'Revalidate the fixture against the new CommonLib pin.'
scene = (root / 'native/GridInventory/src/game/OuroborosCharacterScene.cpp').read_text()
statement = re.search(r'^\s*(source(?:\.[A-Za-z]+\([^;]*\)|\s*=[^;]*)?);shownActor=actor.GetFormID\(\);portrait=\{\};', scene, re.M)
assert statement, 'Could not isolate the scene source-ownership operation.'
operation = statement.group(1) + ';'
common = '''#include <cassert>
#include <cstdint>
#include <memory>
#include <type_traits>
#include <utility>
#include "NiSmartPointer.h"
struct Body {
    int refs=0, acquired=0, released=0;
    void IncRefCount() { ++refs; ++acquired; }
    void DecRefCount() { assert(refs>0); --refs; ++released; }
};
'''
with tempfile.TemporaryDirectory(prefix='ouroboros-pointer-') as temp:
    temp = Path(temp)
    shutil.copyfile(args.header, temp/'NiSmartPointer.h')
    assert (temp/'NiSmartPointer.h').read_bytes() == args.header.read_bytes()
    crc = temp/'RE/C/CRC.h'
    crc.parent.mkdir(parents=True)
    crc.write_text('#pragma once\nnamespace RE { template<class T> struct BSCRC32_; }\n')
    def compile_case(name, source):
        cpp = temp/(name+'.cpp')
        exe = temp/name
        cpp.write_text(common + source)
        result = subprocess.run([args.compiler, '-std=c++20', '-Wall', '-Wextra', '-Werror', '-I', str(temp), str(cpp), '-o', str(exe)], capture_output=True, text=True)
        return result, exe
    negative, _ = compile_case('original', 'int main(){Body actor;Body* body=&actor;RE::NiPointer<Body> source;source=body;}\n')
    assert negative.returncode != 0, 'Original invalid raw assignment unexpectedly compiled.'
    assert 'operator=' in negative.stderr or 'no viable overloaded' in negative.stderr, negative.stderr
    print('PASS: original raw-pointer assignment rejected by the pinned NiPointer header.')
    positive, exe = compile_case('repaired', '''
void Retain(RE::NiPointer<Body>& source, Body* body) { ''' + operation + ''' }
int main() {
    Body first, second;
    {
        RE::NiPointer<Body> source;
        Retain(source, &first);
        assert(source.get()==&first && first.refs==1 && first.acquired==1);
        Retain(source, &first);
        assert(first.refs==1 && first.acquired==1 && first.released==0);
        Retain(source, &second);
        assert(first.refs==0 && first.released==1 && second.refs==1);
        source.reset();
        assert(!source && second.refs==0 && second.released==1);
        Retain(source, &first);
        assert(first.refs==1);
    }
    assert(first.refs==0 && first.acquired==first.released);
    assert(second.refs==0 && second.acquired==second.released);
}
''')
    assert positive.returncode == 0, positive.stderr
    subprocess.run([str(exe)], check=True)
    print('PASS: production operation compiles; retain, same-pointer reuse, replacement, reset and scope release balance reference counts.')
print('Header SHA256:', hashlib.sha256(args.header.read_bytes()).hexdigest())
print('CommonLib pin:', pin)
print('Windows/MSVC plugin build and Skyrim runtime were not executed by this test.')
