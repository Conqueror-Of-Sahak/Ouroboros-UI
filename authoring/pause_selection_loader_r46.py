"""Install the scoped Pause selector dispatch in the shipped AVM1 controller.

The handoff is deliberately located from the function arguments and final
loadClip expression. Repair both the inner CodeSize and outer relative jumps.
The corresponding editable AS2 is in theme/OuroborosThemeAssets.as.
"""
import struct

def actions(data,start=0,end=None):
    stop=len(data) if end is None else end
    while start<stop:
        op=data[start];pos=start+1
        if op>=128:
            size=struct.unpack_from('<H',data,pos)[0];pos+=2
        else:size=0
        body=data[pos:pos+size];finish=pos+size
        if op in (0x8e,0x9b):finish+=int.from_bytes(body[-2:],'little')
        if finish>stop:raise ValueError('Invalid AVM1 action length')
        yield start,finish,op,body
        start=finish

def action(op,payload):return bytes([op])+struct.pack('<H',len(payload))+payload
def string(value):return b'\x00'+value.encode('ascii')+b'\x00'
def reg(index):return bytes([4,index])
def skip_if_false(n):return b'\x12'+action(0x9d,struct.pack('<h',n))

def selector_program():
    assign=action(0x96,string('pause_selection_r46'))+action(0x87,b'\x0c')+b'\x17'
    owner=action(0x96,b'\x07\x00\x00\x00\x00'+reg(2)+string('journal'))+b'\x52'+skip_if_false(len(assign))
    test=action(0x96,reg(5)+string('selection_plate'))+b'\x49'
    return test+skip_if_false(len(owner)+len(assign))+owner+assign

def patch(code):
    block=selector_program()
    if code.count(block)==1:return code
    record=list(actions(code))
    pool=next(body[2:].split(b'\0') for _,_,op,body in record if op==0x88)
    pre=bytes([4,9,8,pool.index(b'Ouroboros/'),4,12])
    matches=[]
    for _,end,op,body in record:
        if op!=0x8e or b'\x02owner\0\x03parent\0\x04clipName\0\x05asset\0' not in body:continue
        length=int.from_bytes(body[-2:],'little');start=end-length
        inner=list(actions(code,start,end))
        matches.extend((offset,start,length,inner) for offset,_,o,p in inner if o==0x96 and p==pre)
    if len(matches)!=1:raise ValueError('Cannot locate unique loadArt URL handoff')
    split,start,length,inner=matches[0];buf=bytearray(code)
    for offset,end,op,arg in record+inner:
        if op not in (0x99,0x9d):continue
        target=end+int.from_bytes(arg,'little',signed=True)
        # An old jump landing on the insertion boundary must execute the guard.
        delta=(len(block) if target>split else 0)-(len(block) if offset>=split else 0)
        struct.pack_into('<h',buf,end-2,target-end+delta)
    struct.pack_into('<H',buf,start-2,length+len(block))
    return bytes(buf[:split])+block+bytes(buf[split:])

def install(movie):
    count=0;out=[]
    for c,d in movie.tags:
        if c==59 and b'|journal_frame|journal_well|' in d:
            count+=1;d=d[:2]+patch(d[2:])
        out.append((c,d))
    if count!=1:raise ValueError('Expected exactly one theme assets class')
    movie.tags=out
