"""List files that differ between two trees (content), plus added/removed files."""
import sys, os, hashlib, json
from pathlib import Path
def sha(p):
    h=hashlib.sha256()
    with open(p,'rb') as f:
        for b in iter(lambda:f.read(1<<20),b''): h.update(b)
    return h.hexdigest()
def scan(root):
    out={}
    for dp,dn,fn in os.walk(root):
        dn[:]=[d for d in dn if d not in ('.git','__pycache__','.build','dist','node_modules')]
        for f in fn:
            p=Path(dp)/f
            if p.is_symlink(): continue
            st=p.stat(); out[str(p.relative_to(root))]=(st.st_size,st.st_mtime_ns)
    return out
def diff(work, base):
    a,b=scan(work),scan(base)
    changed=[];added=sorted(set(a)-set(b));removed=sorted(set(b)-set(a))
    for k in sorted(set(a)&set(b)):
        if a[k]==b[k]: continue
        if a[k][0]!=b[k][0] or sha(Path(work)/k)!=sha(Path(base)/k): changed.append(k)
    return changed,added,removed
if __name__=='__main__':
    c,a,r=diff(sys.argv[1],sys.argv[2])
    for k in c: print('M',k)
    for k in a: print('A',k)
    for k in r: print('D',k)
    print(f'changed={len(c)} added={len(a)} removed={len(r)}')
