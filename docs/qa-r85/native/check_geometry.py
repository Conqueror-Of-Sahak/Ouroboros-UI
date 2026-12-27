from pathlib import Path
import hashlib
import json
import re
import subprocess

ROOT = Path('/workspace/scratch/dd0598cc2770/Ouroboros_UI_R85').resolve()
OUT = Path(__file__).resolve().parent
cpp = r'''#include "ui/OuroborosMagicLayout.h"
#include <iostream>
#include <iomanip>
int main(){using namespace FUI::OuroborosMagicLayout;bool first=true;std::cout<<std::setprecision(9)<<"{";
auto emit=[&](const char*name,Rect r){if(!first)std::cout<<",";first=false;std::cout<<"\""<<name<<"\":["<<r.x<<","<<r.y<<","<<r.w<<","<<r.h<<"]";};
emit("schools",SourceSchools);emit("list",SourceNames);emit("detail",SourceInformation);emit("filter",SourceFilter);emit("count",SourceCount);emit("pager",SourcePager);emit("archive",SourceArchive);emit("facts",SourceFacts);emit("description",SourceDescription);emit("detailTitle",SourceDetailTitle);emit("listTitle",SourceListTitle);emit("schoolTitle",SourceSchoolTitle);emit("footer",SourceFooter);emit("preview",{LivePreview.x/K,LivePreview.y/K,LivePreview.w/K,LivePreview.h/K});
for(int i=0;i<9;++i)emit(("schoolRow"+std::to_string(i)).c_str(),SchoolRowSource(i));
for(int i=0;i<6;++i)emit(("spellRow"+std::to_string(i)).c_str(),SpellRowSource(i));std::cout<<"}\n";}
'''
source = OUT / 'geometry-snapshot.cpp'
source.write_text(cpp)
exe = OUT / 'geometry-snapshot'
command = ['g++', '-std=c++20', '-O2', '-I', str(ROOT/'native/GridInventory/src'), str(source), '-o', str(exe)]
compiled = subprocess.run(command, text=True, capture_output=True)
(OUT/'geometry-snapshot.compile.log').write_text(compiled.stdout+compiled.stderr)
assert compiled.returncode == 0, compiled.stderr
native = json.loads(subprocess.check_output([str(exe)], text=True))
(OUT/'native-geometry.json').write_text(json.dumps(native, indent=2)+'\n')
records = {mode: json.loads(subprocess.check_output(['node', 'authoring/record_menu_contents_r82.cjs', mode], cwd=ROOT, text=True)) for mode in ['magic', 'journal']}
checks = []

def check(name, actual, expected):
    passed = len(actual) == len(expected) and all(abs(float(a)-float(b)) < .002 for a, b in zip(actual, expected))
    checks.append({'name': name, 'passed': passed, 'native': actual, 'preview': expected})
    assert passed, (name, actual, expected)

def nodes(data):
    result = []
    def walk(node, x=0, y=0):
        style = node.get('style', {})
        def px(key):
            value = str(style.get(key, '0'))
            return float(value.replace('px', '')) if re.fullmatch(r'-?[\d.]+(?:px)?', value) else 0
        x, y = x+px('left'), y+px('top')
        result.append((node, [x/data['unit'], y/data['unit'], px('width')/data['unit'], px('height')/data['unit']]))
        for child in node.get('children', []):
            walk(child, x, y)
    walk(data['dom'])
    return result

magic = records['magic']
entries = nodes(magic)
def classes(node):
    return node.get('attrs', {}).get('class', '').split()
def by_class(name):
    return next((n, r) for n, r in entries if name in classes(n))
def by_id(name):
    return next((n, r) for n, r in entries if name == n.get('attrs', {}).get('id'))

for field, selector in [('schools', 'magic61-categories'), ('list', 'magic42-names'), ('detail', 'magic42-info'), ('filter', 'magic61-filter'), ('count', 'magic42-count'), ('pager', 'magic42-pager'), ('archive', 'magic62-archive'), ('facts', 'spell34-facts'), ('description', 'magic42-prose'), ('preview', 'magic42-live-preview')]:
    check('C++ / executed preview '+field, native[field], by_class(selector)[1])
for field, selector in [('listTitle', 'magicListTitle84'), ('schoolTitle', 'magicSchools80'), ('footer', 'referenceControls34')]:
    check('C++ / executed preview '+field, native[field], by_id(selector)[1])
detail = by_class('magic42-info')[0]
def descendants(node):
    for child in node.get('children', []):
        yield child
        yield from descendants(child)
title = next(n for n in descendants(detail) if 'magic42-title' in classes(n))
check('C++ / executed preview detailTitle', native['detailTitle'], next(r for n, r in entries if n is title))
for i, (node, rect) in enumerate((n, r) for n, r in entries if 'magic61-category' in classes(n)):
    check('C++ / executed category '+str(i), native['schoolRow'+str(i)], rect)
rows, rect = by_class('magic42-rows')
offset = index = 0
for node in rows['children']:
    if 'magic42-row' not in classes(node):
        continue
    height = float(node['style']['height'].replace('px', ''))/magic['unit']
    check('C++ / executed spell flow '+str(index), native['spellRow'+str(index)], [rect[0], rect[1]+offset, rect[2], height])
    offset += height
    index += 1
assert index == 6, index

layout = json.loads((ROOT/'authoring/system-stats-layout-r82.json').read_text())
system = (ROOT/'authoring/theme/OuroborosSystemLayout82.as').read_text()
declarations = re.findall(r'static var (\w+):(Array|Number)=([^;]+);', system)
assert len(declarations) == 29
for name, kind, value in declarations:
    actual, expected = json.loads(value), layout[name[0].lower()+name[1:]]
    checks.append({'name': 'AS2 / JSON System '+name, 'passed': actual == expected})
    assert actual == expected

journal = records['journal']['layout']
world = (ROOT/'authoring/theme/OuroborosConceptWorld62.as').read_text()
ledger = (ROOT/'authoring/theme/OuroborosQuestLedger80.as').read_text()
def array_after(source, pattern):
    return json.loads('['+re.search(pattern+r'\[([\d.,]+)\]', source).group(1)+']')
check('AS2 / preview Journal mask', array_after(ledger, r'fit\.rect\(mask,'), journal['list'])
check('AS2 / preview Journal footer', array_after(world, r'rect\(bottom\._parent,'), journal['footer'])
check('AS2 / preview Journal date', array_after(world, r'text\(date,'), journal['date'])
for variable, key in [('familyHeight', 'familyHeight'), ('questHeight', 'questHeight'), ('viewportHeight', None)]:
    value = float(re.search(r'var '+variable+r':Number=([\d.]+)', ledger).group(1))
    check('AS2 / preview Journal '+variable, [value], [journal[key] if key else journal['list'][3]])

files = ['native/GridInventory/src/ui/OuroborosMagicLayout.h', 'PC-Preview/concept-world-r62.js', 'authoring/theme/OuroborosConceptWorld62.as', 'authoring/theme/OuroborosQuestLedger80.as', 'authoring/theme/OuroborosSystemLayout82.as', 'authoring/system-stats-layout-r82.json']
report = {'label': 'Executed shipping preview DOM compared with compiled native geometry; AS2 declarations compared with the shared authoring contract. No browser or Skyrim execution.', 'checksPassed': sum(c['passed'] for c in checks), 'checksFailed': sum(not c['passed'] for c in checks), 'checks': checks, 'sources': {name: hashlib.sha256((ROOT/name).read_bytes()).hexdigest() for name in files}}
(OUT/'cross-runtime-parity.json').write_text(json.dumps(report, indent=2)+'\n')
print(json.dumps({k: v for k, v in report.items() if k not in ['checks', 'sources']}, indent=2))
