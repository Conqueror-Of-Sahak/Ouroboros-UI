#!/usr/bin/env python3
import json
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PREVIEW = ROOT / 'PC-Preview'

def sha256(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()

def check_html(html_path: Path):
    html = html_path.read_text(encoding='utf-8')
    pattern = re.compile(r'<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>')
    errors = []
    checked = 0
    
    for match in pattern.finditer(html):
        tag, attrs, body = match.group(1), match.group(2), match.group(3)
        m_owner = re.search(r'\bdata-(?:preview-source|r37-light)="([^"]+)"', attrs)
        if not m_owner:
            continue
        owner = m_owner.group(1)
        src_path = PREVIEW / owner
        if not src_path.is_file():
            errors.append(f"Missing source file: {owner}")
            continue
            
        raw = src_path.read_text(encoding='utf-8')
        raw_hash = sha256(raw.encode('utf-8'))
        
        m_hash = re.search(r'\bdata-sha256="([^"]+)"', attrs)
        if not m_hash:
            errors.append(f"No data-sha256 attribute for {owner}")
        elif m_hash.group(1) != raw_hash:
            errors.append(f"Stale declared hash for {owner}: declared {m_hash.group(1)}, actual {raw_hash}")
            
        expected = raw.replace('</script', '<\\/script') if tag == 'script' else raw
        if body.strip() != expected.strip():
            errors.append(f"Stale bundled source body for {owner}")

        checked += 1

    # Also verify runtime HUD views embedded in #embedded match runtime/41-Ouroboros-HUD
    hud_dir = ROOT / 'runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD'
    m_emb = re.search(r'<script id="embedded" type="application/json">(.*?)</script>', html, re.S)
    if m_emb and hud_dir.is_dir():
        import json as _json
        emb_hud = _json.loads(m_emb.group(1)).get('hud', {})
        if emb_hud.get('html', '') != (hud_dir / 'index.html').read_text(encoding='utf-8'):
            errors.append("Stale embedded HUD index.html")
        for fname, content in (emb_hud.get('css') or {}).items():
            f = hud_dir / fname
            if not f.is_file() or content != f.read_text(encoding='utf-8'):
                errors.append(f"Stale embedded HUD CSS: {fname}")
        for fname, content in (emb_hud.get('js') or {}).items():
            f = hud_dir / fname
            if not f.is_file() or content != f.read_text(encoding='utf-8'):
                errors.append(f"Stale embedded HUD JS: {fname}")

    return checked, errors

def main():
    total_errors = 0
    for edition in ['Silver']:
        path = PREVIEW / f'Ouroboros_{edition}_Fix62_PC_Preview.html'
        checked, errors = check_html(path)
        print(f"{path.name}: checked {checked} embedded modules, {len(errors)} errors")
        for err in errors:
            print(f"  ERROR: {err}")
            total_errors += 1

    if total_errors == 0:
        print("ALL PREVIEW SOURCES VERIFIED IDENTICAL AND IN SYNC!")
    else:
        print(f"FAILED WITH {total_errors} ERRORS!")

if __name__ == '__main__':
    main()
