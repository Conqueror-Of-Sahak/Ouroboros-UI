"""Check SWF symbol references and preserve supplied actions and export names."""
from collections import Counter
from pathlib import Path
import hashlib
import json
import struct
from swf import Bits, Movie, read_rect, read_matrix, walk
from loading_layout import loading_art_action

ROOT = Path(__file__).resolve().parents[1]
DEFINITIONS = {2, 6, 7, 10, 11, 14, 20, 21, 22, 32, 33, 34, 35, 36, 37, 39,
               46, 48, 60, 75, 83, 84, 87, 90, 91}

def u16(data, offset=0):
    return struct.unpack_from("<H", data, offset)[0]

def shape_refs(data, version):
    references = set()
    color_size = 4 if version >= 3 else 3
    def fill(offset):
        kind = data[offset]; offset += 1
        if kind == 0:
            return offset + color_size
        if kind in (0x10, 0x12, 0x13):
            _, count = read_matrix(data[offset:]); offset += count
            count = data[offset] & 15
            return offset + 1 + count * (1 + color_size) + (2 if kind == 0x13 else 0)
        assert kind in (0x40, 0x41, 0x42, 0x43), kind
        references.add(u16(data, offset)); offset += 2
        _, count = read_matrix(data[offset:])
        return offset + count
    def array_count(offset):
        count = data[offset]; offset += 1
        if count == 255:
            count = u16(data, offset); offset += 2
        return count, offset
    def styles(offset):
        count, offset = array_count(offset)
        for _ in range(count): offset = fill(offset)
        count, offset = array_count(offset)
        for _ in range(count):
            offset += 2
            if version < 4:
                offset += color_size
                continue
            bits = Bits(data[offset:]); bits.u(2); join = bits.u(2); has_fill = bits.u(1)
            bits.u(11); offset += 2
            if join == 2: offset += 2
            offset = fill(offset) if has_fill else offset + 4
        return offset
    _, n = read_rect(data[2:]); offset = 2 + n
    if version == 4:
        _, n = read_rect(data[offset:]); offset += n + 1
    offset = styles(offset); bits = Bits(data[offset:]); fb, lb = bits.u(4), bits.u(4)
    while True:
        if bits.u(1):
            straight, count = bits.u(1), bits.u(4) + 2
            if straight:
                if bits.u(1): bits.u(count * 2)
                else: bits.u(1); bits.u(count)
            else: bits.u(count * 4)
        else:
            flags = bits.u(5)
            if not flags: break
            if flags & 1: bits.u(bits.u(5) * 2)
            if flags & 2: bits.u(fb)
            if flags & 4: bits.u(fb)
            if flags & 8: bits.u(lb)
            if flags & 16:
                offset = styles(offset + bits.offset)
                bits = Bits(data[offset:]); fb, lb = bits.u(4), bits.u(4)
    return references

def check(name, component):
    original = Movie.read(ROOT / "authoring/upstream" / (name + ".swf"))
    revised = Movie.read(ROOT / "runtime" / component / "Interface" / (name + ".swf"))
    definitions, references = [], set()
    for parent, kind, data in walk(revised.tags):
        if kind in DEFINITIONS: definitions.append(u16(data))
        if kind in (57, 71):
            offset = data.index(0) + 1 + (2 if kind == 71 else 0)
            count = u16(data, offset); offset += 2
            for _ in range(count):
                definitions.append(u16(data, offset)); offset = data.index(0, offset + 2) + 1
        if kind in (2, 22, 32, 83): references |= shape_refs(data, {2:1, 22:2, 32:3, 83:4}[kind])
        if kind == 4: references.add(u16(data))
        if kind == 26 and data[0] & 2: references.add(u16(data, 3))
        if kind == 70:
            offset = 4
            if data[1] & 8 or ((data[1] & 16) and (data[0] & 2)): offset = data.index(0, offset) + 1
            if data[0] & 2: references.add(u16(data, offset))
        if kind == 56:
            offset = 2
            for _ in range(u16(data)):
                references.add(u16(data, offset)); offset = data.index(0, offset + 2) + 1
        if kind in (59, 78): references.add(u16(data))
    duplicates = [cid for cid, count in Counter(definitions).items() if count > 1]
    assert not duplicates, (name, "duplicate definitions", duplicates)
    missing = references - set(definitions) - {0, 65535}
    assert not missing, (name, "missing references", sorted(missing))
    font_alias = b'$StartMenuFont\0' if name == 'startmenu' else b'$EverywhereMediumFont\0'
    for kind in (12, 59, 56, 71):
        a = [data for _, code, data in walk(original.tags) if code == kind]
        b = [data for parent, code, data in walk(revised.tags) if code == kind
             and not (name=="loadingmenu" and code==12 and loading_art_action(parent,data))]
        if kind == 71:
            # Only the imported text alias changes. Character IDs, import URL,
            # all other symbols, native code and export names remain exact.
            a = [data.replace(b'$SkyrimBooks\0', font_alias) for data in a]
        assert a == b, (name, "modified action/export/import", kind)
    return {"file": name + ".swf", "defined_symbols": len(definitions),
            "referenced_symbols_checked": len(references), "missing_symbols": [],
            "original_actions_and_exports_unchanged": True,
            "imports_unchanged_except_text_alias": font_alias.rstrip(b'\0').decode(),
            "added_background_frame_drivers": 2 if name=="loadingmenu" else 0}

if __name__ == "__main__":
    report = [check("startmenu", "20-Main-Menu"), check("loadingmenu", "30-Loading-Menu")]
    print(json.dumps(report, indent=2))
