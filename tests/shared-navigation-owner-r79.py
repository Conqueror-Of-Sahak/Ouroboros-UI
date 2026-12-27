"""Exercise the production legacy-tab hide/restore function with a GFx fixture.

This proves exclusive navigation ownership and preservation of the original
visibility state. It does not instantiate Skyrim, Scaleform or a native DLL.
"""
from pathlib import Path
import json
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
source = (ROOT / 'native/GridInventory/src/ui/OuroborosMenuController.cpp').read_text()
production = source[source.index('void JournalHeader('):source.index('void QueueJournalPage(')]
fixture = r'''
#include <cassert>
#include <map>
#include <memory>
#include <string>
namespace RE {
struct GFxValue {
  using Members=std::map<std::string,GFxValue>;
  std::shared_ptr<Members> members=std::make_shared<Members>();
  bool isBool=false, value=false;
  GFxValue()=default;
  GFxValue(bool v):isBool(true),value(v){}
  bool GetMember(const char* name,GFxValue* out) {
    auto it=members->find(name);if(it==members->end())return false;
    *out=it->second;return true;
  }
  void SetMember(const char* name,const GFxValue& v){(*members)[name]=v;}
  bool IsBool()const{return isBool;}
  bool GetBool()const{return value;}
};
}
bool journalHeaderHidden=false;
'''
checks = r'''
int main(){
  const char* names[]{"QuestsTab","StatsTab","SystemTab","previousTabButton","nextTabButton"};
  RE::GFxValue journal, content;
  content.SetMember("_visible",RE::GFxValue(true));journal.SetMember("Content",content);
  for(auto name:names){RE::GFxValue button;button.SetMember("_visible",RE::GFxValue(std::string(name)!="StatsTab"));journal.SetMember(name,button);}
  JournalHeader(journal,true);
  for(auto name:names){RE::GFxValue button,value;assert(journal.GetMember(name,&button));assert(button.GetMember("_visible",&value));assert(!value.GetBool());}
  // Repeated ownership updates must not overwrite saved initial visibility.
  JournalHeader(journal,true);JournalHeader(journal,false);
  for(auto name:names){RE::GFxValue button,value;assert(journal.GetMember(name,&button));assert(button.GetMember("_visible",&value));assert(value.GetBool()==(std::string(name)!="StatsTab"));}
  RE::GFxValue value;content.GetMember("_visible",&value);assert(value.GetBool());
  // Missing optional replacement-menu clips must remain absent.
  RE::GFxValue sparse; sparse.SetMember("SystemTab",content);
  JournalHeader(sparse,true); assert(sparse.members->size()==1);
  JournalHeader(sparse,false); assert(sparse.members->size()==1);
  return 0;
}
'''
with tempfile.TemporaryDirectory(prefix='ouroboros-tab-owner-') as temporary:
    cpp = Path(temporary) / 'owner.cpp'
    binary = Path(temporary) / 'owner'
    cpp.write_text(fixture + production + checks)
    subprocess.run(['g++', '-std=c++23', '-O2', '-UNDEBUG', str(cpp), '-o', str(binary)], check=True)
    subprocess.run([str(binary)], check=True)
out=ROOT/'docs/qa-r79-ui-fixes';out.mkdir(exist_ok=True)
(out/'navigation-owner.json').write_text(json.dumps({
    'passed':True,'productionFunction':'JournalHeader','legacyControls':5,
    'originalVisibilityRestored':True,'repeatedHidePreservesSavedState':True,
    'unrelatedContentUnchanged':True,'missingOptionalClipsTolerated':True,
    'fixture':'Minimal GFx member storage; no runtime rendering',
    'windowsNativeBuilt':False,'skyrimTested':False,
},indent=2)+'\n')
print('PASS: native overlay hides five old Scaleform controls, preserves initial visibility and restores it.')
