"""Exact inert AVM1 metadata for structural loading artwork."""
import struct
PANELS=(165,162,1001,1217,1219,1221,166)
def marker():
    def push(value):
        raw=b'\0'+value.encode()+b'\0'
        return b'\x96'+struct.pack('<H',len(raw))+raw
    return b''.join(push('this')+b'\x1c'+push(flag)+b'\x96\x02\0\x05\x01\x4f'
                    for flag in ('__OuroborosComponent','__OuroborosStableArt'))+b'\0'
def is_marker(parent,action):
    return parent in PANELS and action==marker()
