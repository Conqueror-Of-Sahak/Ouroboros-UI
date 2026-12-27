"""Package the three compiled main menus as an MO2/Vortex FOMOD overlay."""
from pathlib import Path
import argparse,hashlib,json,zipfile
from xml.etree import ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
MOVIES={'Crimson':'runtime/20-Main-Menu/Interface/startmenu.swf','Silver':'installer/options/material-crimson-silver/Interface/startmenu.swf','Ultra Silver':'installer/options/material-ultra-silver/Interface/startmenu.swf'}
README='''OUROBOROS — MAIN MENU CANOPY, FOG AND BUTTONS R14

Requires an existing complete Ouroboros UI installation.
Install this ZIP through MO2 or Vortex. Choose the SAME material as your main
Ouroboros installation: Crimson, Silver, or Ultra Silver. Place this patch after
the main Ouroboros mod in MO2's left pane so its Interface/startmenu.swf wins.
Restart Skyrim and open the main menu. No ESP/ESL and no DLL rebuild is needed
for this menu-only patch. The loading screen and other menus are unchanged.

Main now uses loading's 12-second moving canopy and 60 frame glints. Its two
original mist layers retain their separate 22/31-second drift, while the same
moving canopy spatially lights their actual pixels. Ambient shade stays dark.

The four buttons receive the SAME world-space canopy and leaf shadows. Their
frames reuse the main menu bitmap through proportional corner and rail slices.
48 local metal glints catch the light; original lettering, hit regions, input
callbacks, focus pop and native theme remain. Ultra Silver is recommended.
Install this instead of the older R13 menu patch, or let this patch win over it.

The native input, existing theme, material textures and R13 fog are unchanged.
New button timelines, image rendering and existing theme integration were checked.
This patch has not been executed in Skyrim here. To undo it, disable this patch
and let your main Ouroboros mod supply startmenu.swf again.
'''
def build(output):
 config=ET.Element('config',{'xmlns:xsi':'http://www.w3.org/2001/XMLSchema-instance','xsi:noNamespaceSchemaLocation':'http://qconsulting.ca/fo3/ModConfig5.0.xsd'})
 ET.SubElement(config,'moduleName').text='Ouroboros — Main Menu Canopy, Fog and Buttons R14'
 steps=ET.SubElement(config,'installSteps',{'order':'Explicit'});step=ET.SubElement(steps,'installStep',{'name':'Match your existing Ouroboros material'});groups=ET.SubElement(step,'optionalFileGroups',{'order':'Explicit'});group=ET.SubElement(groups,'group',{'name':'Main-menu material','type':'SelectExactlyOne'});plugins=ET.SubElement(group,'plugins',{'order':'Explicit'})
 entries={}
 for label,source in sorted(MOVIES.items(),key=lambda item:item[0]!='Ultra Silver'):
  folder=label.lower().replace(' ','-');arc=f'options/{folder}/Interface/startmenu.swf';entries[arc]=(ROOT/source).read_bytes()
  plugin=ET.SubElement(plugins,'plugin',{'name':label+' (Recommended)' if label=='Ultra Silver' else label});ET.SubElement(plugin,'description').text=f'Match an existing {label} Ouroboros installation. Adds canopy-lit buttons, matching carved button frames, and spatially illuminated main-menu fog.'
  files=ET.SubElement(plugin,'files');ET.SubElement(files,'file',{'source':arc.replace('/','\\'),'destination':'Interface\\startmenu.swf','priority':'0'})
  td=ET.SubElement(plugin,'typeDescriptor');ET.SubElement(td,'type',{'name':'Recommended' if label=='Ultra Silver' else 'Optional'})
 ET.indent(config);entries['fomod/ModuleConfig.xml']=ET.tostring(config,encoding='utf-8',xml_declaration=True)
 info=ET.Element('fomod');ET.SubElement(info,'Name').text='Ouroboros — Main Menu Canopy, Fog and Buttons';ET.SubElement(info,'Version').text='R14';ET.SubElement(info,'Description').text='Three material choices; requires the complete Ouroboros UI. Replaces only the selected startmenu.swf.';entries['fomod/info.xml']=ET.tostring(info,encoding='utf-8',xml_declaration=True)
 entries['README-MAIN-MENU-R14.txt']=README.encode()
 for file in config.findall('.//file'):
  assert file.attrib['source'].replace('\\','/') in entries
  assert file.attrib['destination']=='Interface\\startmenu.swf'
 assert len(config.findall('.//plugin'))==3 and len([p for p in config.findall('.//plugin') if p.find('typeDescriptor/type').attrib['name']=='Recommended'])==1
 output.parent.mkdir(parents=True,exist_ok=True)
 with zipfile.ZipFile(output,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
  for n,b in entries.items():z.writestr(n,b)
 with zipfile.ZipFile(output) as z:
  assert z.testzip() is None
  for n,b in entries.items():assert z.read(n)==b
 return {'file':output.name,'bytes':output.stat().st_size,'sha256':hashlib.sha256(output.read_bytes()).hexdigest(),'editions':['Ultra Silver','Crimson','Silver'],'recommended_default':'Ultra Silver','one_swf_installed_per_selection':True,'all_entries_verified':True,'requires_existing_ouroboros':True,'dll_rebuild_required':False,'skyrim_executed':False}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('output',type=Path,nargs='?',default=ROOT/'dist/Ouroboros_Main_Menu_Buttons_R14.zip');p.add_argument('--report',type=Path);a=p.parse_args();r=build(a.output)
 if a.report:a.report.write_text(json.dumps(r,indent=2)+'\n')
 print(json.dumps(r))
