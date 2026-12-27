"""Static integration contracts only; these do not run or compile Skyrim."""
import unittest
import json
from pathlib import Path
R=Path(__file__).resolve().parents[1]
G=R/'native/GridInventory'
class CharacterContract(unittest.TestCase):
 def test_no_gameplay_camera_ownership(self):
  view=(G/'src/game/OuroborosPlayerView.cpp').read_text()
  scene=(G/'src/game/OuroborosCharacterScene.cpp').read_text()
  for forbidden in ['ToggleFreeCameraMode','ForceThirdPerson','ForceFirstPerson','SetState(','rotationInput','translationInput','FreeCameraState','worldFOV']:
   self.assertNotIn(forbidden,view+scene)
 def test_render_order_and_no_per_frame_readback(self):
  root=(G/'src/ui/UIRoot.cpp').read_text().split('    void Render()\n',1)[1]
  self.assertLess(root.index('OuroborosPlayerView::Render()'),root.index('OuroborosPortrait::Render()'))
  grid=(G/'src/ui/GridMenu.cpp').read_text().split('    void GridInventoryMenu::PostDisplay()',1)[1]
  self.assertLess(grid.index('ItemPreview::GetSingleton()->Render()'),grid.index('UIRoot::Render()'))
  scene=(G/'src/game/OuroborosCharacterScene.cpp').read_text()
  render=scene.split('bool Render() {',1)[1]
  for forbidden in ['Clone(', 'Copy::Body(', 'CopySubresourceRegion(', 'Map(', 'SetCameraPosition(', 'SetCameraFOV(']:self.assertNotIn(forbidden,render)
  self.assertIn('scene.DetachChild(&actor)',scene)
  self.assertIn('actor.parent->DetachChild(&actor)',scene)
 def test_build_has_all_sources(self):
  cmake=(G/'CMakeLists.txt').read_text()
  for name in ['OuroborosCharacterCopy','OuroborosCharacterScene','OuroborosCharacterSize']:
   self.assertIn(f'src/game/{name}.cpp',cmake)
   self.assertTrue((G/f'src/game/{name}.cpp').is_file())
 def test_runtime_does_not_require_reference_mod(self):
  spec=json.loads((R/'build-tools/FixedPackage.json').read_text())
  self.assertFalse(any('inventoryreforged' in s.lower() for s in spec['required'] if s.lower().endswith(('.dll','.esp','.esm','.esl','.swf'))))
  for p in (R/'runtime').rglob('*'):
   if p.is_file() and p.suffix.lower() in ('.dll','.esp','.swf'):
    self.assertNotIn('inventoryreforged',p.name.lower())
  notice=R/'runtime/00-Documentation/Docs/OuroborosUI/Native-Licenses/InventoryReforged/NOTICE.txt'
  self.assertIn('LayMovi',notice.read_text())
 def test_payload_versions_match(self):
  version=json.loads((R/'build-tools/FixedPackage.json').read_text())['version']
  self.assertIn(version,(R/'Build-AIO.ps1').read_text())
  self.assertIn('Stability Candidate 4',(R/'RUN-ME.bat').read_text())
  if (R/'UPDATE-AND-BUILD.cmd').is_file():
   self.assertNotIn('CANDIDATE 3',(R/'UPDATE-AND-BUILD.cmd').read_text())
  self.assertIn("'Stability Candidate 3 (Fix 44)'",(R/'build-tools/Apply-SC4-Update.ps1').read_text())
if __name__=='__main__':unittest.main()
