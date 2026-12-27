#!/usr/bin/env python3
import json
import re
import hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PREVIEW = ROOT / 'PC-Preview'
HUD_DIR = ROOT / 'runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD'

def sha256_text(s: str) -> str:
    return hashlib.sha256(s.encode('utf-8')).hexdigest()

def sync_hud_payload(html: str) -> str:
    m = re.search(r'(<script id="embedded" type="application/json">)(.*?)(</script>)', html, re.S)
    if not m or not HUD_DIR.is_dir():
        return html
    data = json.loads(m.group(2))
    hud = data.get('hud')
    if not isinstance(hud, dict):
        return html
    hud['html'] = (HUD_DIR / 'index.html').read_text(encoding='utf-8')
    hud['css'] = {
        name: (HUD_DIR / name).read_text(encoding='utf-8')
        for name in re.findall(r'<link[^>]*href="([^"]+\.css)"', hud['html'])
        if (HUD_DIR / name).is_file()
    }
    hud['js'] = {
        name: (HUD_DIR / name).read_text(encoding='utf-8')
        for name in re.findall(r'<script[^>]*src="([^"]+\.js)"', hud['html'])
        if (HUD_DIR / name).is_file()
    }
    assets = dict(hud.get('assets') or {})
    for obsolete in ('hud-bars-chassis-r86.png', 'hud-orb-dragon-r86.png', 'hud-potion-housing-r86.png'):
        assets.pop(obsolete, None)
    for png in sorted((HUD_DIR / 'assets').glob('*-r91.png')):
        assets[png.name] = f'../runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/assets/{png.name}?v=131'
    for png in sorted((HUD_DIR / 'assets').glob('*-r92.png')):
        assets[png.name] = f'../runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/assets/{png.name}?v=131'
    for png in sorted((HUD_DIR / 'assets').glob('*-r93.png')):
        assets[png.name] = f'../runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/assets/{png.name}?v=131'
    if (HUD_DIR / 'assets' / 'hud-compass-frame-r86.png').is_file():
        assets['hud-compass-frame-r86.png'] = '../runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/assets/hud-compass-frame-r86.png?v=131'
    if (HUD_DIR / 'assets' / 'CAROLING.TTF').is_file():
        assets['CAROLING.TTF'] = '../runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/assets/CAROLING.TTF?v=131'
    if (HUD_DIR / 'assets' / 'ConceptSystemRoman-Regular.ttf').is_file():
        assets['ConceptSystemRoman-Regular.ttf'] = '../runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/assets/ConceptSystemRoman-Regular.ttf?v=131'
    if (HUD_DIR / 'assets' / 'Ouroboros-Ironbound-Regular.ttf').is_file():
        assets['Ouroboros-Ironbound-Regular.ttf'] = '../runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/assets/Ouroboros-Ironbound-Regular.ttf?v=131'
    hud['assets'] = assets
    data['previewBuild']['material'] = 'silver'
    encoded = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    return html[:m.start(2)] + encoded + html[m.end(2):]

def reembed_file(html_path: Path):
    if not html_path.is_file():
        return
    html = html_path.read_text(encoding='utf-8')
    count = 0
    def replace_block(match):
        nonlocal count
        tag = match.group(1)
        attrs = match.group(2)

        m_owner = re.search(r'\bdata-(?:preview-source|r37-light)="([^"]+)"', attrs)
        if not m_owner:
            return match.group(0)
        owner = m_owner.group(1)
        src_path = PREVIEW / owner
        if not src_path.is_file():
            return match.group(0)

        raw = src_path.read_text(encoding='utf-8')
        h = sha256_text(raw)

        if 'data-sha256="' in attrs:
            new_attrs = re.sub(r'data-sha256="[^"]*"', f'data-sha256="{h}"', attrs)
        else:
            new_attrs = attrs + f' data-sha256="{h}"'

        new_body = raw.replace('</script', '<\\/script') if tag == 'script' else raw
        count += 1
        return f'<{tag}{new_attrs}>{new_body}</{tag}>'

    pattern = re.compile(r'<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>')
    new_html = pattern.sub(replace_block, html)
    new_html = sync_hud_payload(new_html)
    # Remove Crimson material picker control from topbar if present
    new_html = re.sub(r'<label class="material-picker">.*?</label>', '', new_html)
    if new_html != html:
        html_path.write_text(new_html, encoding='utf-8')
        print(f'Updated {html_path.name} ({count} embedded blocks + HUD runtime checked)')
    else:
        print(f'No changes needed in {html_path.name} ({count} embedded blocks checked)')

def main():
    reembed_file(PREVIEW / 'Ouroboros_Silver_Fix62_PC_Preview.html')

if __name__ == '__main__':
    main()
