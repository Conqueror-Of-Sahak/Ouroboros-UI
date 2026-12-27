#!/usr/bin/env python3
"""Compile and run the production R64 geometry/header paths with a draw adapter.
This is a portable verification, not a Windows/Skyrim plugin build or game run.
"""
from pathlib import Path
import argparse
import json
import platform
import subprocess
import tempfile


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--compiler',default='g++')
    parser.add_argument('--output',type=Path)
    args=parser.parse_args()
    here=Path(__file__).resolve().parent
    root=here.parents[1]
    compiler=subprocess.check_output([args.compiler,'--version'],text=True).splitlines()[0]
    results=[]
    with tempfile.TemporaryDirectory(prefix='ouroboros-r64-header-') as scratch:
        for name in ('header_geometry','header_render'):
            output=Path(scratch)/name
            command=[args.compiler,'-std=c++20','-I',str(here/'stubs'),'-I',str(root/'native/GridInventory/src'),str(here/(name+'.cpp')),'-o',str(output)]
            subprocess.run(command,check=True)
            subprocess.run([str(output)],check=True)
            results.append({'check':name,'compiled':True,'executed':True,'exitCode':0})
    report={'revision':64,'scope':'portable geometry and production header draw adapter; no Windows DLL or Skyrim runtime',
            'compiler':compiler,'platform':platform.platform(),'results':results,
            'profiles':8,'sourceScene':'02_Inventory','canonicalRail':[379,7,916,92],
            'renderCases':64,'viewports':[[1280,720],[1672,941],[2560,1440],[3440,1440]],
            'inputModes':['controller','keyboard'],'pass':True}
    data=json.dumps(report,indent=2)+'\n'
    if args.output:args.output.write_text(data)
    print(data,end='')

if __name__=='__main__':main()
