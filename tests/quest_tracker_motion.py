"""Exercise the shipped CNO action bytes, native keyframes and lifecycle labels."""
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'authoring'))
from swf import Bits, Movie, read_matrix, tags
from build_quest_tracker_motion import WATCHER_ID, IDLE_SHOW, original_frames

def run_driver(code, scope):
    stack = []
    pos = 0
    while pos < len(code):
        op = code[pos]
        pos += 1
        length = 0
        if op >= 128:
            length = int.from_bytes(code[pos:pos+2], 'little')
            pos += 2
        data = code[pos:pos+length]
        pos += length
        if op == 0:
            break
        if op == 0x96:
            if data[0] == 0:
                stack.append(data[1:-1].decode())
            elif data[0] == 3:
                stack.append(None)
            elif data[0] == 7:
                stack.append(struct.unpack('<i', data[1:])[0])
            else:
                raise AssertionError(data)
        elif op == 0x1c:
            stack.append(scope.get(stack.pop()))
        elif op == 0x1d:
            value, key = stack.pop(), stack.pop()
            scope[key] = value
        elif op == 0x4e:
            key = stack.pop()
            stack.append(stack.pop().get(key))
        elif op in (0x10, 0x21, 0x49):
            right, left = stack.pop(), stack.pop()
            stack.append((left and right) if op == 0x10 else str(left)+str(right) if op == 0x21 else left == right)
        elif op == 0x12:
            stack.append(not stack.pop())
        elif op == 0x9d:
            if stack.pop():
                pos += struct.unpack('<h', data)[0]
        elif op == 0x52:
            method, obj, count = stack.pop(), stack.pop(), stack.pop()
            assert method == 'gotoAndPlay' and count == 1
            obj['calls'].append(stack.pop())
            stack.append(None)
        elif op == 0x17:
            stack.pop()
        else:
            raise AssertionError(op)
    assert not stack and pos == len(code)

def records(frames):
    labels, keys = {}, {}
    for i, fs in enumerate(frames, 1):
        for c,d in fs:
            if c == 43:
                labels[d[:-1].decode()] = i
            if c == 26 and d.startswith(b'\x0d\x01\x00'):
                mat,n = read_matrix(d[3:])
                assert mat[:4] == [1,0,0,1] and mat[5] == 0
                colors = Bits(d[3+n:])
                assert colors.u(1) == 0 and colors.u(1) == 1
                width = colors.u(4)
                r,g,b,a = (colors.s(width) for _ in range(4))
                assert r == g == b == 256 and 0 <= a <= 256
                keys[i] = (mat[4]/20, a)
    return labels, keys

def test_movies():
    upstream = Movie.read(ROOT/'authoring/upstream/cno_2_2_0_quest_list.swf')
    original_api = [(c,d) for c,d in upstream.tags if c in (12,56,59)]
    files = [p for folder in ('runtime','installer') for p in (ROOT/folder).rglob('QuestItemList.swf')]
    assert len(files) == 4
    for p in files:
        m = Movie.read(p)
        assert [(c,d) for c,d in m.tags if c in (12,56,59)] == original_api
        definitions = {int.from_bytes(d[:2],'little'):d for c,d in m.tags if c == 39}
        for cid in (27,42):
            frames = original_frames(definitions[cid][4:])
            labels, keys = records(frames)
            assert labels['IdleShow'] == IDLE_SHOW
            enter = [keys[i] for i in range(labels['FadeIn'], labels['IdleShow']+1)]
            leave = [keys[i] for i in range(labels['FadeOut'], labels['FadeOut']+15)]
            assert enter[0] == (37,0) and enter[-1] == leave[0] == (46,256) and leave[-1] == (39,0)
            assert all(a[0] <= b[0] and a[1] <= b[1] for a,b in zip(enter,enter[1:]))
            assert all(a[0] >= b[0] and a[1] >= b[1] for a,b in zip(leave,leave[1:]))
            if cid == 27:
                f = frames[labels['Remove']-1]
                assert any(c == 12 and b'removeMovieClip' in d for c,d in f)
            else:
                pulse = [keys[i] for i in range(labels['OuroborosUpdate'], labels['OuroborosUpdate']+17)]
                assert pulse[0] == pulse[-1] == (46,256) and 146 <= min(a for _,a in pulse) <= 152
                assert 48.9 <= max(x for x,_ in pulse) <= 49
        actions = [d for c,d in tags(definitions[WATCHER_ID][4:]) if c == 12]
        assert len(actions) == 2 and actions[0] == actions[1]
        row = {'_currentframe':IDLE_SHOW,'Objective':{'textField':{'text':'First'},'_currentframe':1},'calls':[]}
        scope = {'this':{'_parent':row}}
        tick = lambda:run_driver(actions[0],scope)
        tick();tick()
        assert row['calls'] == []
        row['Objective']['textField']['text'] = 'Next'
        tick();tick()
        row['Objective']['_currentframe'] = 5
        tick();tick()
        assert row['calls'] == ['OuroborosUpdate']*2
        row['_currentframe'] = labels['FadeOut']
        row['Objective']['_currentframe'] = 9
        tick()
        assert len(row['calls']) == 2
        row['_currentframe'] = IDLE_SHOW
        tick()
        assert len(row['calls']) == 2
    print('Four native CNO variants passed original API, removal, motion and changed-objective bytecode checks.')

if __name__ == '__main__':
    test_movies()
