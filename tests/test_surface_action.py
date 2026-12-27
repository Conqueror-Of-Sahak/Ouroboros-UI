"""Execute the emitted surface registration bytecode, including late binding."""
import sys,struct,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'authoring'))
from approved_background import surface_action
class SurfaceAction(unittest.TestCase):
 def test_late_binding_registers_correct_geometry_once(self):
  code=surface_action(12,9,360,200,1111,1416)
  self.assertEqual(code[0],0x9b)
  end=3+struct.unpack_from('<H',code,1)[0]
  header=code[3:end]
  self.assertEqual(header[:-4],b'onEnterFrame\0')
  size=struct.unpack_from('<H',header,len(header)-2)[0]
  body=code[end:end+size];self.assertEqual(code[end+size:],b'\0')
  def run(callback):
   surface={'onEnterFrame':'registered'};variables={'this':surface,'_root.__OuroborosFitSurface':callback};stack=[];pc=0;calls=[]
   while pc<len(body):
    op=body[pc];pc+=1
    if op==0:break
    data=b''
    if op>=128:
     length=struct.unpack_from('<H',body,pc)[0];pc+=2;data=body[pc:pc+length];pc+=length
    if op==0x96:
     kind=data[0]
     stack.append(data[1:-1].decode() if kind==0 else struct.unpack('<f',data[1:])[0] if kind==1 else None)
    elif op==0x1c:stack.append(variables.get(stack.pop()))
    elif op==0x49:stack.append(stack.pop()==stack.pop())
    elif op==0x9d:
     if stack.pop():pc+=struct.unpack('<h',data)[0]
    elif op==0x3d:
     name=stack.pop();argc=int(stack.pop());args=[stack.pop() for _ in range(argc)];self.assertIs(variables[name],callback);calls.append(args);stack.append(None)
    elif op==0x3a:
     key=stack.pop();owner=stack.pop();del owner[key];stack.append(True)
    elif op==0x17:stack.pop()
    else:self.fail(hex(op))
   return surface,calls
  surface,calls=run(None);self.assertEqual(calls,[]);self.assertIn('onEnterFrame',surface)
  surface,calls=run(object());self.assertEqual(calls,[[surface,12,9,360,200,1111,1416,1]]);self.assertNotIn('onEnterFrame',surface)
if __name__=='__main__':unittest.main()
