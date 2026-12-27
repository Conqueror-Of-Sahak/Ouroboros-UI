"""Reflow existing clips without changing their names, input code or fades.

Coordinates are pixels on the supplied 1280 x 720 stage. Menu_mc is anchored
at the bottom right, so its timeline translations use negative coordinates.
Every matrix keyframe is updated; opening/closing a panel cannot restore the
old placement. Unchanged PlaceObject payloads (filters, names, events, colour
transforms) are copied byte for byte.
"""
import struct, re
from collections import Counter
from swf import matrix, read_matrix, read_rect, rect, tag, tags

PANEL_TOP = 310
PANEL_HEIGHT = 286
PANEL_LEFT = 334
PANEL_SCALE = .75
NAV_TOP = 622
MAIN_BUTTON_SCALE = .65
MAIN_COLUMN_X = 124
MAIN_COLUMN_TOP = 382
MAIN_COLUMN_STEP = 54
FOOTER_Y = 232

def hidden_main_label_action():
    """Set the actual text field's display alpha on each native row state."""
    def push(s):
        data=b'\x00'+s.encode()+b'\0'
        return b'\x96'+struct.pack('<H',len(data))+data
    return (push('this')+b'\x1c'+push('textField')+b'\x4e'+
            push('_alpha')+b'\x96\x05\x00\x07\x00\x00\x00\x00'+b'\x4f\x00')


def screen(x=None, y=None):
    return dict(([('x', x - 1280)] if x is not None else []) +
                ([('y', y - 720)] if y is not None else []))


# Sprite id -> display-list depth -> replacement matrix components.
PLACEMENTS = {
    590: {
        3: screen(y=692),                         # version, below navigation
        4: dict(**screen(x=PANEL_LEFT+956*PANEL_SCALE, y=PANEL_TOP+FOOTER_Y*PANEL_SCALE), sx=.9*PANEL_SCALE, sy=.9*PANEL_SCALE), # delete (gamepad)
        16: dict(**screen(x=PANEL_LEFT+956*PANEL_SCALE, y=PANEL_TOP+FOOTER_Y*PANEL_SCALE), sx=.9*PANEL_SCALE, sy=.9*PANEL_SCALE),# delete (mouse)
        73: screen(y=NAV_TOP),                    # four button plates
        77: screen(y=NAV_TOP + 12.25),             # their live text/hit clips
        96: screen(y=320),                        # confirmation
        99: dict(**screen(x=PANEL_LEFT, y=PANEL_TOP), sx=PANEL_SCALE, sy=PANEL_SCALE),                  # save/load panel
        199: screen(y=320),                       # save/delete confirmation
        200: screen(x=500, y=464),                 # confirmation buttons
        150: dict(**screen(x=PANEL_LEFT, y=PANEL_TOP), sx=PANEL_SCALE, sy=PANEL_SCALE),                 # new-game settings panel
    },
    531: {
        66: dict(x=480, y=FOOTER_Y), # character selection shortcut
        77: dict(x=80, y=FOOTER_Y),  # select, gamepad
        81: dict(x=280, y=FOOTER_Y), # back, gamepad
        85: dict(x=80, y=FOOTER_Y),  # select, mouse
        87: dict(x=280, y=FOOTER_Y), # back, mouse
    },
    720: {
        106: dict(x=80, y=FOOTER_Y),
        110: dict(x=280, y=FOOTER_Y),
        114: dict(x=80, y=FOOTER_Y),
        116: dict(x=280, y=FOOTER_Y),
        118: dict(x=480, y=FOOTER_Y),
        119: dict(x=480, y=FOOTER_Y),
    },
    582: {1: dict(y=100, sy=200 / 154.8), 2: dict(y=28)},
    585: {1: dict(y=100, sy=200 / 154.8), 2: dict(y=28)},
}


def placement(kind, data):
    """Return depth and matrix byte range for PlaceObject2/3."""
    if kind not in (26, 70):
        return None
    depth_offset = 1 if kind == 26 else 2
    depth = struct.unpack_from('<H', data, depth_offset)[0]
    offset = depth_offset + 2
    if kind == 70 and (data[1] & 8 or (data[1] & 16 and data[0] & 2)):
        offset = data.index(0, offset) + 1
    if data[0] & 2:
        offset += 2
    if not data[0] & 4:
        return depth, None, None, None
    transform, count = read_matrix(data[offset:])
    return depth, offset, count, transform


def style_edittext(data, height=None, face=None):
    """Bake readable white text into every authored state, keeping alpha.

    DefineEditText colour and its HTML must agree before the runtime theme
    attaches. Do not touch input, field names, maximum lengths or behaviour.
    """
    _, count = read_rect(data[2:])
    offset = 2 + count
    flags = int.from_bytes(data[offset:offset+2], 'big')
    pos = offset + 2
    if flags & 0x100:
        pos += 2
    if flags & 0x80:
        pos = data.index(0, pos) + 1
    if flags & 0x100:
        if height is not None:
            data = data[:pos] + struct.pack('<H', round(height*20)) + data[pos+2:]
        pos += 2
    if flags & 0x400:
        data = data[:pos] + b'\xff\xff\xff' + data[pos+3:]
    data = re.sub(rb'color="#[0-9a-fA-F]{6}"', b'color="#ffffff"', data)
    if height is not None:
        data = re.sub(rb'size="[\d.]+"', f'size="{height:g}"'.encode(), data)
    if face is not None:
        data = re.sub(rb'face="[^"]*"', b'face="'+face.encode()+b'"', data)
    return data


def apply_layout(movie_tags):
    changed = Counter()

    def rewrite(items, parent=None):
        result = []
        for kind, data in items:
            if parent==621 and kind==1:
                result.append((12,hidden_main_label_action()))
            if kind == 39:
                cid = struct.unpack_from('<H', data)[0]
                data = data[:4] + b''.join(tag(c, d) for c, d in rewrite(tags(data[4:]), cid))
            elif kind == 71:
                # This source has one imported text face. Resolve the Ouroboros
                # alias from frame one instead of waiting for live restyling.
                data = data.replace(b'$SkyrimBooks\0', b'$StartMenuFont\0')
            elif kind == 37:
                cid = struct.unpack_from('<H', data)[0]
                bounds, count = read_rect(data[2:])
                if cid in (581, 584):
                    bounds[3] = 90 * 20
                    data = data[:2] + rect(bounds) + data[2 + count:]
                _, count = read_rect(data[2:])
                off = 2 + count
                flags = int.from_bytes(data[off:off+2], 'big')
                pos = off + 2
                if flags & 0x100:
                    pos += 2
                if flags & 0x80:
                    pos = data.index(0, pos) + 1
                original = int.from_bytes(data[pos:pos+2], 'little')/20 if flags & 0x100 else 18
                height = max(10, min(18, original*.72))
                if cid in (651,652,567):
                    height = max(18, min(32, original*.9))
                if cid in (524,525,527,528,529):
                    height = 14
                data = style_edittext(data, height, '$StartMenuFont')
                if cid in (535, 537, 637):
                    # The approved per-button art contains its own engraved
                    # label. Keep the native TextField, variable, geometry and
                    # input state; suppress ONLY these three visual states.
                    _, span = read_rect(data[2:]); offset=2+span
                    flags=int.from_bytes(data[offset:offset+2],'big'); pos=offset+2
                    if flags & 0x100:pos+=2
                    if flags & 0x80:pos=data.index(0,pos)+1
                    if flags & 0x100:pos+=2
                    assert flags & 0x400
                    data=data[:pos+3]+b'\0'+data[pos+4:]
            else:
                info = placement(kind, data)
                if info and parent==688 and info[0] in (2,3,4,5) and info[1] is not None:
                    # Each native square is centred on its existing position;
                    # shrink its complete engraved plate, not just the lettering.
                    depth,offset,count,old=info
                    ratio=MAIN_BUTTON_SCALE
                    new=matrix(old[0]*ratio,old[3]*ratio,
                               round((MAIN_COLUMN_X-81.3)*20),
                               round((MAIN_COLUMN_TOP+(depth-2)*MAIN_COLUMN_STEP-NAV_TOP)*20))
                    data=data[:offset]+new+data[offset+count:]
                    info=placement(kind,data)
                if info and info[0] in PLACEMENTS.get(parent, {}) and info[1] is not None:
                    depth, offset, count, old = info
                    assert old[1] == old[2] == 0, 'Do not discard rotation/skew'
                    update = PLACEMENTS[parent][depth]
                    new = matrix(update.get('sx', old[0]), update.get('sy', old[3]),
                                 round(update['x'] * 20) if 'x' in update else old[4],
                                 round(update['y'] * 20) if 'y' in update else old[5])
                    data = data[:offset] + new + data[offset + count:]
                    changed[parent, depth] += 1
            result.append((kind, data))
        return result

    result = rewrite(movie_tags)
    for parent, depths in PLACEMENTS.items():
        for depth in depths:
            assert changed[parent, depth], ('Missing layout target', parent, depth)
    return result, {f'{parent}:{depth}': n for (parent, depth), n in sorted(changed.items())}
