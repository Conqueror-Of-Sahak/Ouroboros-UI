const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/main.cpp'),'utf8');
function between(start,end){
 const a=source.indexOf(start),b=source.indexOf(end,a+start.length);
 assert.ok(a>=0&&b>a,`Missing source boundary: ${start}`);
 return source.slice(a,b);
}
const restore=between('void RestoreNativeCompassAlpha(', 'struct CompassState');
const tint=between('void TintStaticCompassFrame(', 'bool DrawOuroborosCompassFrame(');
const drawing=between('bool DrawOuroborosCompassFrame(', 'bool MountOuroborosCompassArt(');
const material=between('bool MountOuroborosCompassArt(', 'bool LayoutOuroborosCompassArt(');
const materialLayout=between('bool LayoutOuroborosCompassArt(', 'CompassState LayoutCompass(');
const layout=between('CompassState LayoutCompass(', 'void HideReplacedIndicators(');
const indicators=between('void HideReplacedIndicators(', 'void MoveSubtitles(');

test('native compass is reacquired without retaining or reprojecting its movie objects',()=>{
 assert.match(layout,/GetVariable\(&holder,"HUDMovieBaseInstance\.CompassShoutMeterHolder"\)/);
 assert.match(layout,/holder\.GetMember\("Compass",&source\)/);
 assert.doesNotMatch(layout,/static\s+RE::GFx|Clone|duplicateMovieClip|attachMovie|GlobalScale|GlobalAnchor|SetScale|SetPosition|SetRotation/);
 assert.doesNotMatch(layout,/Set(?:Number|Bool)\((?:source|holder|direction),/);
 assert.match(layout,/source\.CreateEmptyMovieClip\(&layer,"__OuroborosCompassFrame22"\)/);
 assert.doesNotMatch(indicators,/HideMember\([^;]*"(?:Compass|DirectionRect|CompassFrame|CompassFrameAlt)"/);
});
test('engraved journal material loads once into disabled private decoration children',()=>{
 assert.match(drawing,/OuroborosNativeCompass::Backplates\(bounds\)/);
 assert.match(drawing,/OuroborosNativeCompass::MetalInks/);
 assert.match(material,/const auto name="__OuroborosPart"\+std::to_string\(piece\.id\)/);
 assert.match(material,/layer\.CreateEmptyMovieClip\(&holder,name\.c_str\(\),static_cast<std::int32_t>\(piece\.id\+1\)\)/);
 assert.match(material,/if \(!BoolMember\(holder,"__cr22Requested"\)\) \{/);
 assert.equal((material.match(/Invoke\("loadMovie"/g)||[]).length,1);
 assert.match(material,/RE::GFxValue source\(piece\.asset\)/);
 assert.match(material,/GetBounds\(art,art,measured\)/);
 assert.match(material,/piece\.nativeWidth/);
 assert.match(material,/piece\.nativeHeight/);
 assert.match(material,/checks>=OuroborosNativeCompass::kMaxArtChecks/);
 assert.doesNotMatch(material,/static\s+RE::GFx|SetCxform|new\s+RE::|AddTask|GetSingleton|on(?:EnterFrame|Load|Press)|Set(?:Number|Bool)\(layer,/);
 for(const object of ['holder','art']) for(const field of ['enabled','tabEnabled'])
  assert.ok(material.includes(`SetBool(${object},"${field}",false)`));
 assert.match(layout,/SetBool\(layer,"enabled",false\);SetBool\(layer,"tabEnabled",false\)/);
});
test('material refresh stops after settling and native resizes reuse stable bounded tile IDs',()=>{
 assert.match(layout,/if \(!BoolMember\(layer,"__cr22ArtSettled"\)\)/);
 assert.match(layout,/SetBool\(layer,"__cr22ArtSettled",false\)/);
 assert.match(materialLayout,/std::clamp\(previous,0\.,48\.\)/);
 assert.match(materialLayout,/SetBool\(extra,"_visible",false\)/);
 assert.doesNotMatch(materialLayout,/loadMovie|removeMovieClip|duplicateMovieClip|GetVariable/);
});
test('old self-owned alpha is released and static RGB tint preserves both alpha terms',()=>{
 assert.match(restore,/if \(!BoolMember\(compass,"_ouroboros045Held"\)\) return;/);
 assert.match(restore,/Number\(compass,"_ouroboros045Alpha",alpha\)/);
 assert.match(restore,/SetBool\(compass,"_ouroboros045Held",false\)/);
 assert.doesNotMatch(restore,/_visible/);
 assert.match(tint,/frame\.GetCxform\(&colour\)/);
 assert.match(tint,/for \(auto channel : \{C::kR,C::kG,C::kB\}\)/);
 assert.doesNotMatch(tint,/C::kA\b|SetAlpha|_alpha|_visible/);
 assert.equal((layout.match(/TintStaticCompassFrame\(/g)||[]).length,1);
 assert.match(layout,/for \(const char\* name : \{"CompassFrame","CompassFrameAlt"\}\)/);
});
test('ornament uses only stable frame or mask bounds and respects intentional frame hiding',()=>{
 assert.match(layout,/GetBounds\(frame,source,candidate\)/);
 assert.match(layout,/if \(!hasStaticFrame\)\s*\{[\s\S]*?GetMember\("CompassMask_mc",&mask\)/);
 assert.match(layout,/!foundBounds \|\| \(hasStaticFrame && !visibleStaticFrame\)/);
 assert.doesNotMatch(layout,/GetBounds\((?:source|holder|direction),|GetMember\("[^\"]*(?:Focused|Marker)[^\"]*"/);
 assert.match(layout,/if \(!cfg\.themeCompass\) \{ hide\(\);return state; \}/);
 assert.match(layout,/if \(!show\) \{ hide\(\);return state; \}/);
});
test('native visibility controls the ornament and unchanged bounds do not redraw it',()=>{
 for(const name of ['sourceInfo','holderInfo','directionInfo']){
  assert.ok(layout.includes(`${name}.GetVisible() && ${name}.GetAlpha()>0.`));
 }
 assert.match(layout,/FrameAlpha\(frameAlpha,directionInfo\.GetAlpha\(\)\)/);
 assert.match(layout,/SetBool\(layer,"_visible",state\.visible\)/);
 assert.match(layout,/if \(!same\) \{\s*if \(!DrawOuroborosCompassFrame\(/);
 assert.match(layout,/l==bounds\.left && t==bounds\.top && r==bounds\.right && b==bounds\.bottom/);
});
