"""Read shipped option bytecode independently: only four local text variables."""
from pathlib import Path
import base64,json,struct,sys,unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'authoring'))
from swf import Movie

class MainTextTest(unittest.TestCase):
    def test_shipped_fomod_choices_preserve_exact_words_without_input_code(self):
        copy=json.loads((ROOT/'authoring/mainmenu_copy.json').read_text())
        spec=json.loads((ROOT/'build-tools/FixedPackage.json').read_text())
        group=next(g for g in spec['installer']['groups'] if g['field']=='maintext')
        self.assertEqual(group['default'],'journey')
        for item,choice in zip(copy['sets'],group['options']):
            self.assertEqual(item['id'],choice['id'])
            path=ROOT/'installer'/choice['source']/group['movie']
            self.assertEqual(path.read_bytes(),base64.b64decode(choice['movieBase64']))
            movie=Movie.read(path);self.assertEqual([code for code,_ in movie.tags],[12,1,0])
            actions=movie.tags[0][1];pos=0;actual={}
            while actions[pos]==0x96:
                size=struct.unpack_from('<H',actions,pos+1)[0];push=actions[pos+3:pos+3+size]
                self.assertEqual(push[0],0);end=push.index(0,1);name=push[1:end].decode()
                self.assertEqual(push[end+1],0);self.assertEqual(push[-1],0)
                actual[name]=push[end+2:-1].decode('utf-8');pos+=3+size
                self.assertEqual(actions[pos],0x1d);pos+=1
            self.assertEqual(actions[pos:],b'\x07\0')
            self.assertEqual(actual,{f'line{i}':s for i,s in enumerate(item['lines'])})
            if choice['id']=='journey':
                self.assertEqual(actual['line1'],'The road ahead calls to you')
                self.assertEqual(actual['line0'],'Continue your journey')
                self.assertEqual(actual['line2'],'Remember your path')
                self.assertEqual(path.read_bytes(),(ROOT/'runtime/15-Ouroboros-Menu-Theme'/group['movie']).read_bytes())
if __name__=='__main__':unittest.main()
