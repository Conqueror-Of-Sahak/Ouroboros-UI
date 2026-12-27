"""Keep the dialogue renderer identical to the shared weathered frame renderer.

PrismaUI loads its assets relative to its view. The complete PC previews use
their existing runtime resolver instead. Only URLs differ between renderers.
"""
from pathlib import Path
import hashlib
import json
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
VIEW = ROOT / 'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue'
MARKER = '/* R62 concept 10:'
EMBEDDED = re.compile(r'(<script id="embedded" type="application/json">)(.*?)(</script>)', re.S)
CANONICAL = ROOT / 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'


def main():
    helper = (ROOT / 'PC-Preview/nordic-frame-r71.js').read_text()
    assert 'weathered-silver-frame.png' in helper, 'Build the R73 frame renderer first'
    helper = helper.replace('../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/', 'assets/')
    target = VIEW / 'book-cover-speech.js'
    speech = target.read_text()
    assert MARKER in speech
    target.write_text(helper.rstrip() + '\n\n' + MARKER + speech.split(MARKER, 1)[1])
    assets = ['r73/weathered-silver-frame.png', 'concepts-v2/black-leather-r62.png']
    for name in assets:
        src, dest = CANONICAL / name, VIEW / 'assets' / name
        assert src.is_file(), f'Missing canonical frame asset: {src}'
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dest)
    # The embedding synchronizer rewrites literal assets/* URLs to PreviewAsset.
    # Register these new names in both editions so the nested iframe can resolve
    # them without an external preview-assets duplicate or a broken relative URL.
    for edition in ('Silver', 'Crimson'):
        page = ROOT / 'PC-Preview' / f'Ouroboros_{edition}_Fix62_PC_Preview.html'
        html = page.read_text()
        match = EMBEDDED.search(html)
        assert match, f'Missing runtime payload in {page.name}'
        data = json.loads(match[2])
        data['dialogue']['assets'].pop('concepts-v2/10_Dialogue.png', None)
        for name in assets:
            data['dialogue']['assets'][name] = '../' + (CANONICAL / name).relative_to(ROOT).as_posix()
        packed = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
        page.write_text(html[:match.start(2)] + packed + html[match.end(2):])
    print(json.dumps({'dialogueFrameSynced': True, 'assets': assets,
                      'helperSHA256': hashlib.sha256(helper.encode()).hexdigest()}))


if __name__ == '__main__':
    main()
