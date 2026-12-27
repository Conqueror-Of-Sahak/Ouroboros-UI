"""Share byte-identical runtime art with the preview, without resampling artwork.
Rerun after a legacy generator or sync creates duplicate preview exports.
"""
from pathlib import Path
import hashlib,json,re,base64,collections
ROOT=Path(__file__).resolve().parents[1]
def sha(b):return hashlib.sha256(b).hexdigest()
def main():
 preview=ROOT/'PC-Preview';texts={p:p.read_text() for p in preview.rglob('*') if p.is_file() and p.suffix in ('.html','.js','.css','.json','.py')}
 canonical={}
 for base in [ROOT/'runtime',ROOT/'installer/options/material-ultra-silver',ROOT/'installer/options/material-crimson']:
  for p in base.rglob('*'):
   if p.is_file() and p.suffix.lower() in ('.png','.jpg','.jpeg','.webp','.ttf','.wav','.svg'):
    canonical.setdefault(sha(p.read_bytes()),p)
 removed=[];replacements=[]
 def record(p,target):
  raw=p.read_bytes();removed.append(dict(path=str(p.relative_to(ROOT)),canonical=str(target.relative_to(ROOT)),bytes=len(raw),sha256=sha(raw),reason='Preview now reads the identical canonical runtime/material asset'));p.unlink()
 # This entire dynamically named family already has matching canonical names.
 family=preview/'preview-assets/concepts-v2';target=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2'
 members=[p for p in family.glob('*') if p.is_file()]
 if members:
  assert all((target/p.name).is_file() and sha(p.read_bytes())==sha((target/p.name).read_bytes()) for p in members)
  for p in members:record(p,target/p.name)
 old='preview-assets/concepts-v2/';new='../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2/'
 for p,s in texts.items():texts[p]=s.replace(old,new)
 replacements.append({'old':old,'new':new})
 # Hashed single-file asset URLs are literals in metadata, never dynamically
 # assembled. Leave named families in place until their resolver is migrated.
 for p in list((preview/'preview-assets').glob('*')):
  if not p.is_file() or p.suffix.lower() not in ('.png','.jpg','.jpeg','.webp','.ttf','.wav','.svg'):continue
  target=canonical.get(sha(p.read_bytes()))
  if not target:continue
  old=p.relative_to(preview).as_posix();new='../'+target.relative_to(ROOT).as_posix()
  hits=sum(s.count(old) for s in texts.values())
  if not hits:continue
  for f,s in texts.items():texts[f]=s.replace(old,new)
  replacements.append({'old':old,'new':new});record(p,target)
 # Art chooser contains repeated base64 previews. Externalize exact bytes into
 # the same canonical files (or one content-addressed asset when truly unique).
 embedded=0
 for p,s in texts.items():
  if p.name!='INVENTORY-ART.html':continue
  def external(m):
   nonlocal embedded
   raw=base64.b64decode(m[2]);digest=sha(raw);target=canonical.get(digest)
   if not target:
    ext={'png':'.png','jpeg':'.jpg','webp':'.webp'}[m[1]];target=preview/'preview-assets'/('art-'+digest[:24]+ext);target.write_bytes(raw);canonical[digest]=target
   embedded+=len(m[0]);return '../'+target.relative_to(ROOT).as_posix()
  texts[p]=re.sub(r'data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)',external,s)
 changed=[]
 for p,s in texts.items():
  if p.read_text()!=s:p.write_text(s);changed.append(p.relative_to(ROOT).as_posix())
 out=ROOT/'docs/qa-r72';out.mkdir(parents=True,exist_ok=True)
 previous=json.loads((out/'preview-consolidation.json').read_text()) if (out/'preview-consolidation.json').is_file() else {}
 removed=list({x['path']:x for x in previous.get('removed',[])+removed}.values())
 report={'removed':removed,'replacements':replacements,'changed':changed,'base64CharactersExternalized':previous.get('base64CharactersExternalized',0)+embedded,'artworkBytesUnchanged':True}
 (out/'preview-consolidation.json').write_text(json.dumps(report,indent=2)+'\n')
 print({'duplicateFiles':len(removed),'duplicateBytes':sum(x['bytes'] for x in removed),'base64CharactersExternalized':previous.get('base64CharactersExternalized',0)+embedded,'textFilesChanged':len(changed)})
if __name__=='__main__':main()
