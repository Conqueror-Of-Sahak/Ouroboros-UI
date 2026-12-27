"""Compile measured passive world-menu chrome. Source bitmaps are never edited.
All labels, numbers, selection state, actor/item views and quest emblems are
holes; those remain native live owners. Output contains geometry and UVs only.
"""
from pathlib import Path
import json, hashlib, re
from build_concept_inventory_r62 import rect, intervals, f
import math
from reference_menu_edges_r64 import PERIMETERS, BODY_RECTS, is_moved_title, SHELL_KEEPS, MAP_FOOTER_KEEP, MAGIC_CONTOURS71, MAGIC_PREVIEW73
def mesh(keep,holes,clip=(),retired=(),preserved=()):
    # Include all edge crossings so changes in Boolean topology have a band
    # boundary. Every generated quad keeps exact source UVs.
    polys=list(keep)+list(holes)+list(clip)+list(retired)+list(preserved);edges=[(a,b) for p in polys for a,b in zip(p,p[1:]+p[:1])]
    ys=set(y for p in polys for _,y in p)
    for i,(a,b) in enumerate(edges):
      for c,d in edges[i+1:]:
        rx,ry=b[0]-a[0],b[1]-a[1];sx,sy=d[0]-c[0],d[1]-c[1]
        den=rx*sy-ry*sx
        if abs(den)<1e-9:continue
        qx,qy=c[0]-a[0],c[1]-a[1]
        t=(qx*sy-qy*sx)/den;u=(qx*ry-qy*rx)/den
        if 0<t<1 and 0<u<1:ys.add(a[1]+t*ry)
    ys=sorted(ys);out=[]
    for ya,yb in zip(ys,ys[1:]):
      if yb-ya<1e-5:continue
      count=max(1,math.ceil((yb-ya)/6))
      for i in range(count):
        a=ya+(yb-ya)*i/count;b=ya+(yb-ya)*(i+1)/count;e=min(1e-4,(b-a)*1e-3)
        def bands(y):
          result=intervals(keep,holes,y)
          if clip:result=[(max(x,u),min(z,v)) for x,z in result for u,v in intervals(clip,[],y) if min(z,v)>max(x,u)+1e-7]
          for lo,hi in intervals(retired,preserved,y):
            cut=[]
            for left,right in result:
              if hi<=left or lo>=right:cut.append((left,right))
              else:
                if left<lo:cut.append((left,min(lo,right)))
                if hi<right:cut.append((max(left,hi),right))
            result=cut
          return result
        top=bands(a+e);bot=bands(b-e)
        if len(top)!=len(bot):raise ValueError((a,b,top,bot))
        for (tl,tr),(bl,br) in zip(top,bot):out.append([round(tl,4),round(tr,4),round(bl,4),round(br,4),round(a,4),round(b,4)])
    return out
ROOT=Path(__file__).resolve().parents[1]
def part(scene,r,holes=(),keep=None):
    return dict(scene=scene,rect=r,keep=keep or [rect(*r)],holes=[rect(*x) if len(x)==4 and isinstance(x[0],(int,float)) else x for x in holes])
navkeep=[[[303,66],[318,52],[376,52],[381,84],[318,84]],[[1369,66],[1353,52],[1298,52],[1291,84],[1354,84]],rect(469,40,729,55),[[373,13],[405,13],[440,27],[476,30],[476,58],[448,56],[466,78],[477,88],[473,99],[402,96],[373,81],[387,52]],[[1297,13],[1265,13],[1230,27],[1194,30],[1194,58],[1222,56],[1204,78],[1193,88],[1197,99],[1268,96],[1297,81],[1283,52]],[[714,40],[947,40],[969,65],[947,93],[853,93],[835,107],[818,93],[714,93],[733,66]]]
preview=MAGIC_PREVIEW73
outer=[[39,132],[65,107],[229,107],[255,94],[1497,94],[1530,107],[1606,107],[1634,130],[1634,901],[39,901]]
data={
'MagicNav':part('03_Magic',[303,9,1068,99],[[522,49,188,34],[759,49,163,36],[981,49,182,34],[326,56,35,26],[1310,56,38,26]],navkeep),
'StatsNav':part('07_General_Stats',[394,57,903,50],[[556,64,155,25],[757,64,187,25],[1039,64,110,25],[469,68,28,19],[1203,68,28,19]],[
 [[447,76],[463,59],[1226,59],[1245,76],[1225,96],[465,96]],[[708,59],[969,59],[988,76],[969,95],[861,95],[847,108],[835,95],[708,95],[727,77]],
 [[394,62],[416,61],[432,58],[443,67],[428,67],[419,76],[426,86],[439,86],[431,94],[415,93],[405,82]],
 [[1297,62],[1275,61],[1259,58],[1248,67],[1263,67],[1272,76],[1265,86],[1252,86],[1260,94],[1276,93],[1286,82]]]),
'SystemNav':part('08_System_Load',[282,48,1109,57],[[480,62,197,28],[780,61,123,28],[1011,62,176,28],[378,67,28,20],[1269,67,28,20]],[
 [[347,76],[370,55],[1298,55],[1323,76],[1297,98],[369,98]],[[709,76],[732,54],[939,54],[965,76],[941,98],[848,98],[835,109],[823,98],[731,98]],
 [[283,52],[307,52],[329,47],[351,58],[334,59],[322,70],[328,84],[346,85],[336,98],[317,100],[299,81]],
 [[1390,52],[1366,52],[1344,47],[1322,58],[1339,59],[1351,70],[1345,84],[1327,85],[1337,98],[1356,100],[1374,81]]]),
'McmNav':part('09_Mod_Configuration',[353,41,970,65],[[517,56,197,28],[793,56,109,28],[1006,56,169,28],[437,62,28,19],[1213,62,28,19]],[
 [[417,69],[436,48],[1240,48],[1260,69],[1240,92],[435,92]],[[727,69],[749,48],[942,48],[968,69],[945,92],[853,92],[841,106],[829,92],[751,92]],
 [[353,45],[373,44],[391,39],[413,51],[400,51],[387,60],[394,76],[414,79],[401,91],[384,91],[370,77]],
 [[1320,45],[1300,44],[1282,39],[1260,51],[1273,51],[1286,60],[1279,76],[1259,79],[1272,91],[1289,91],[1303,77]]]),
'JournalNav':part('06_Journal',[328,18,1011,77],[[546,43,76,29],[769,40,147,34],[1008,43,200,29],[406,48,26,20],[1241,48,28,20]],[
 [[365,57],[389,34],[1284,34],[1308,57],[1285,84],[389,84]],[[694,58],[717,35],[955,35],[979,58],[956,82],[849,82],[836,96],[822,82],[715,82]],
 [[328,52],[332,37],[349,23],[362,20],[354,35],[363,43],[379,42],[396,30],[390,47],[373,57],[379,74],[396,82],[367,94],[341,94],[353,75]],
 [[1340,52],[1336,37],[1319,23],[1306,20],[1314,35],[1305,43],[1289,42],[1272,30],[1278,47],[1295,57],[1289,74],[1272,82],[1301,94],[1327,94],[1315,75]]]),
'PerkNav':part('04_Perk_Tree',[401,24,871,39],[[577,30,82,24],[767,30,133,24],[1021,30,64,24],[482,35,23,18],[1173,35,23,18]],[
 [[465,43],[478,28],[1202,28],[1215,43],[1202,60],[478,60]],[[720,43],[740,24],[933,24],[953,43],[934,61],[850,61],[838,67],[826,61],[738,61]],
 [[402,29],[422,27],[442,31],[453,41],[437,36],[433,45],[441,54],[454,54],[447,61],[433,62],[418,52]],
 [[1272,29],[1252,27],[1232,31],[1221,41],[1237,36],[1241,45],[1233,54],[1220,54],[1227,61],[1241,62],[1256,52]]]),
'MapNav':part('05_World_Map',[364,22,943,53],[[581,32,136,27],[805,32,65,28],[961,32,116,27],[390,34,26,22],[1261,34,26,22]],[
 [[365,45],[380,31],[421,31],[435,45],[420,62],[380,62]],[[1237,45],[1251,31],[1293,31],[1306,45],[1293,62],[1251,62]],
 [[481,44],[515,28],[1155,28],[1192,45],[1154,65],[515,65]],[[751,44],[772,27],[897,27],[921,44],[900,65],[851,65],[838,77],[826,65],[774,65]],
 [[436,28],[458,25],[475,21],[496,29],[487,37],[475,34],[464,39],[467,49],[482,54],[496,50],[489,62],[472,65],[450,55]],
 [[1236,28],[1214,25],[1197,21],[1176,29],[1185,37],[1197,34],[1208,39],[1205,49],[1190,54],[1176,50],[1183,62],[1200,65],[1222,55]]]),
'ContainerNav':part('13_Container_Loot',[412,15,847,88],[[779,47,116,30]],[
 rect(493,46,688,38),[[688,63],[713,42],[958,42],[982,63],[960,85],[846,85],[835,103],[824,85],[713,85]],
 [[413,21],[435,26],[466,16],[489,23],[504,36],[487,33],[473,38],[469,53],[478,69],[498,72],[497,82],[474,87],[451,81],[412,82],[433,65],[440,44]],
 [[1258,21],[1236,26],[1205,16],[1182,23],[1167,36],[1184,33],[1198,38],[1202,53],[1193,69],[1173,72],[1174,82],[1197,87],[1220,81],[1259,82],[1238,65],[1231,44]]]),
'MagicBody':part('03_Magic',[39,94,1595,810],[],[outer]),
'MagicListBody':part('03_Magic',[414,106,572,688],[],[[[414,156],[436,135],[597,135],[646,122],[700,106],[755,122],[805,135],[965,135],[986,156],[986,776],[965,794],[436,794],[414,776]]]),
'MagicInfoBody':part('03_Magic',[994,98,598,697],[],[[[994,202],[1014,181],[1088,136],[1254,123],[1288,98],[1325,123],[1494,136],[1572,181],[1592,202],[1592,773],[1570,795],[1016,795],[994,773]]]),
'MagicShell':part('03_Magic',[39,94,1595,810],[[73,146,1530,647],[105,841,1463,44]], [outer]),
'MagicSchools':part('03_Magic',[81,146,322,645],[],[rect(81,146,322,26),rect(81,756,322,35)]),
'MagicList':part('03_Magic',[414,106,572,688],[],[rect(414,132,572,15),rect(414,143,12,636),rect(979,143,7,636),rect(414,778,572,16),rect(594,106,216,41),rect(431,197,540,13),rect(435,722,539,25),rect(435,753,147,18),rect(829,753,145,18)]),
'MagicInfo':part('03_Magic',[994,98,598,697],[preview,[1030,487,526,48],[1036,552,523,70],[1025,675,550,91]]),
'EffectList':part('18_Active_Effects',[414,106,572,688],[[432,152,537,47],[450,208,503,51],[435,283,539,405],[451,741,510,40]]),
'EffectInfo':part('18_Active_Effects',[994,98,598,697],[[1150,151,296,40],[1102,207,364,85],[1068,291,477,50],[1084,342,420,39],[1040,418,517,98],[1067,533,453,23],[1044,610,511,59]]),
'PerkNode':part('04_Perk_Tree',[737,164,104,98],[[763,189,49,49]],[[[788,166],[801,181],[817,187],[832,186],[825,200],[839,214],[824,227],[824,244],[807,244],[789,261],[773,246],[756,247],[751,230],[737,215],[751,200],[751,184],[769,184]]]),
'PerkTitle':part('04_Perk_Tree',[548,89,574,54],[[684,98,305,35]],[[[550,116],[594,108],[628,108],[652,91],[1014,91],[1037,108],[1078,110],[1122,117],[1078,120],[1037,124],[1015,137],[651,137],[630,124],[592,120]]]),
'PerkRail':part('04_Perk_Tree',[17,73,302,788],[[131,83,89,24],[83,125,180,27],[21,163,295,663]]),
'PerkTree':part('04_Perk_Tree',[327,73,963,788],[[339,85,939,764]]),
'PerkLabel':part('04_Perk_Tree',[541,417,133,48],[[558,425,99,32]],[[[550,418],[661,418],[674,441],[662,465],[548,465],[541,442]]]),
'PerkInfo':part('04_Perk_Tree',[1300,73,356,788],[[1340,112,279,39],[1352,680,260,32]], [rect(1300,73,356,10),rect(1300,851,356,10),rect(1300,83,10,768),rect(1646,83,10,768),[[1300,73],[1346,73],[1300,119]],[[1656,73],[1610,73],[1656,119]],[[1300,861],[1346,861],[1300,815]],[[1656,861],[1610,861],[1656,815]],[[1320,128],[1341,105],[1610,105],[1636,128],[1610,153],[1341,153]],rect(1329,262,293,6),[[1346,256],[1356,265],[1346,274],[1336,265]],[[1606,256],[1616,265],[1606,274],[1596,265]],[[1477+18*math.cos(i*math.pi/24),264+18*math.sin(i*math.pi/24)] for i in range(48)],rect(1327,411,300,5),[[1462,414],[1477,402],[1493,414],[1477,425]],rect(1327,510,300,3),rect(1327,555,300,3),rect(1327,603,300,3),rect(1327,638,300,5),[[1462,640],[1477,629],[1493,640],[1477,650]],[[1320,695],[1341,669],[1618,669],[1639,695],[1619,723],[1341,723]]]),
'PerkFooter':part('04_Perk_Tree',[17,879,1638,49],[[41,888,1590,31]]),
'JournalShell':part('06_Journal',[87,88,1496,818],[[119,134,392,712],[512,147,1050,699],[138,852,1380,40],[661,99,405,37]]),
'JournalList':part('06_Journal',[119,135,392,712],[[136,273,353,542],[256,194,153,42]]),
'JournalInfo':part('06_Journal',[511,148,1052,697],[[547,216,981,107],[565,328,958,103],[932,454,193,45],[565,512,958,288]]),
'MapFooter':part('05_World_Map',[0,880,1672,49],[[24,897,1624,27]],MAP_FOOTER_KEEP),
'MapSelection':part('05_World_Map',[1095,826,564,58],[[1155,839,447,33]]),
'DialogueChoices':part('10_Dialogue',[1075,587,566,270],[],[rect(1075,587,36,270),rect(1611,587,30,270),rect(1114,635,482,8)]),
'Container':part('13_Container_Loot',[118,80,1434,793],[[173,153,661,637],[846,154,659,636],[331,119,348,35],[994,119,368,35],[161,809,1350,45]]),
'Actions':part('15_Item_Actions',[637,75,400,787],[[678,124,317,42],[659,171,356,607],[676,784,326,47]]),
'Inspect':part('16_Item_Inspect',[45,32,1581,872],[[73,184,1526,629],[73,92,1526,103],[93,824,1477,60]],[[[45,97],[68,70],[301,70],[338,57],[494,57],[515,55],[798,55],[835,32],[872,55],[1158,55],[1183,69],[1601,69],[1626,97],[1626,878],[1604,904],[67,904],[45,878]]]),
'Archive':part('17_Forgotten_Spells',[409,176,854,611],[[581,231,522,49],[540,295,630,43],[460,348,746,267],[800,632,104,41],[779,682,115,31],[587,727,514,48]])}
data['PerkTitleBody']=part('04_Perk_Tree',[548,89,574,54],[],data['PerkTitle']['keep'])
data['PerkLabelBody']=part('04_Perk_Tree',[541,417,133,48],[],data['PerkLabel']['keep'])
# R63: retain the actual source contour, material, fixed lettering and ornament
# weight. Only data/model fields are removed; no replacement outline is drawn.
data['MagicShell']=part('03_Magic',[39,94,1595,810],[MAGIC_CONTOURS71['schools'],MAGIC_CONTOURS71['names'],MAGIC_CONTOURS71['info'],[105,841,1463,44]],[outer])
data['MagicPreviewAperture']=part('03_Magic',[1008,144,572,337],[],[preview])
data['MagicSchools']=part('03_Magic',[81,146,322,645])
data['MagicList']=part('03_Magic',[414,106,572,688],[[751,152,85,35],[881,152,52,35],[774,749,64,31],[426,211,553,511]])
data['MagicNeutralRow']=part('03_Magic',[434,519,544,77],[[442,519,88,76],[541,535,365,40],[918,535,49,40]])
data['MagicInfo']=part('03_Magic',[994,98,598,697],[preview,[1106,489,384,39],[1043,552,510,67],[1040,719,156,42],[1219,719,160,42],[1412,719,146,42]])
data['EffectList']=part('18_Active_Effects',[414,106,572,688],[[434,283,544,396],[454,746,93,35],[683,746,52,35]])
data['EffectNeutralRow']=part('18_Active_Effects',[434,283,544,99],[[442,287,87,89],[541,291,426,79]])
data['EffectInfo']=part('18_Active_Effects',[994,98,598,697],[[1068,291,477,50],[1084,342,420,39],[1086,462,168,47],[1359,462,189,47],[1071,535,453,15],[1044,610,511,59]])
effect_cap=[[780,211],[932,211],[940,219],[951,233],[940,248],[932,257],[780,257]]
data['EffectFilterBody']=part('18_Active_Effects',[448,207,507,53],[],[[[448,233],[467,207],[935,207],[955,233],[935,260],[467,260]]])
data['EffectFilterRight']=part('18_Active_Effects',[780,209,173,49],[],[effect_cap])
data['EffectFilterLeft']=part('18_Active_Effects',[780,209,173,49],[[800,218,132,29]],[effect_cap])
data['EffectFilterMiddle']=part('18_Active_Effects',[620,209,167,49],[],[rect(620,211,167,46)])
data['EffectFilterSelected']=part('18_Active_Effects',[449,209,175,49],[[472,218,132,29]],[[[451,233],[467,212],[474,210],[607,210],[624,233],[607,256],[474,257],[467,254]]])
data['PerkRail']=part('04_Perk_Tree',[17,73,302,788],[[77,124,38,29],[23,167,295,42]]+[[263,177+i*34.5,43,26] for i in range(1,18)])
data['PerkInfo']=part('04_Perk_Tree',[1300,73,356,788],[[1340,112,279,39],[1390,165,180,28],[1489,208,62,27],[1332,318,301,60],[1326,517,304,85],[1356,680,257,33],[1385,737,190,30]])
data['JournalShell']=part('06_Journal',[87,88,1496,818],[[119,134,392,712],[512,147,1050,699],[696,852,298,38],[702,102,270,29]])
data['JournalList']=part('06_Journal',[119,135,392,712],[[134,275+i*65,363,65] for i in range(6)])
data['JournalInfo']=part('06_Journal',[511,148,1052,697],[[547,216,981,107],[577,337,932,81],[580,525,930,103]])
data['MapSelection']=part('05_World_Map',[1095,826,564,58],[[1144,837,157,35],[1314,839,139,33]],[[[1095,853],[1115,826],[1636,826],[1659,853],[1636,880],[1115,880]]])
data['InspectBody']=part('16_Item_Inspect',[45,32,1581,872],[],data['Inspect']['keep'])
data['Inspect']=part('16_Item_Inspect',[45,32,1581,872],[[620,95,432,57],[73,184,1526,629],[1400,149,180,40]],data['Inspect']['keep'])
data['Actions']=part('15_Item_Actions',[637,75,400,787],[[678,124,317,42],[659,171,356,607],[676,784,326,47]],[[[637,121],[659,103],[811,103],[836,75],[861,103],[1016,103],[1037,121],[1037,828],[1017,846],[854,846],[836,862],[818,846],[657,846],[637,828]]])
data['ArchiveRow']=part('17_Forgotten_Spells',[459,438,755,89],[[491,448,66,62],[593,448,392,38],[593,486,392,28],[1001,459,199,42]])
data['Archive']=part('17_Forgotten_Spells',[409,176,854,611],[[459,349,755,267],[800,632,104,41]],[[[409,217],[431,198],[757,198],[790,193],[837,176],[884,193],[913,198],[1241,198],[1263,217],[1263,766],[1244,787],[428,787],[409,766]]])
for component,key in [('MagicSchools','schools'),('MagicList','names'),('MagicListBody','names'),('MagicInfo','info'),('MagicInfoBody','info')]:
 data[component]['keep']=[MAGIC_CONTOURS71[key]]

# R64: source silhouette and retired top rails agree with SVG/Scaleform.
nav_profiles=json.loads((ROOT/'authoring/reference-navigation-r63.json').read_text())['profiles']
for name,d in data.items():
 if name in ('MagicBody','MagicShell','JournalShell','PerkTree'):
  d['keep']=SHELL_KEEPS.get(d['scene'],PERIMETERS[d['scene']])
  d['rect']=BODY_RECTS[d['scene']]
  if name=='PerkTree':d['holes']=[]
 d['limits']=[] if name.endswith('Nav') else PERIMETERS.get(d['scene'],[])
 rim=nav_profiles.get(d['scene'],{}).get('rim',{})
 d['retiredHeader']=[] if is_moved_title(d['scene'],d['rect']) or name.endswith('Nav') else rim.get('retired',[])
 d['preservedHeader']=rim.get('protected',[])
from nordic_frame_r71 import FRAMES
frame_owners={'MagicShell':'magic','JournalShell':'journal','PerkRail':'perkRail','PerkTree':'perkTree','PerkInfo':'perkInfo','PerkFooter':'perkFooter','MapFooter':'mapFooter','Container':'container','Actions':'actions','Inspect':'inspect','Archive':'archive','DialogueChoices':'dialogueChoices'}
for name,key in frame_owners.items():
 d=data[name];spec=FRAMES[key];d['holes'] += [rect(*r) if len(r)==4 and isinstance(r[0],(int,float)) else r for r in spec['holes']];d['nordicFrame71']=key
for d in data.values():
 p=ROOT/'authoring/reference-concepts-v2'/ (d['scene']+'.png');d['sourceSha256']=hashlib.sha256(p.read_bytes()).hexdigest();d['sourcePixelsUnmodified']=True
(ROOT/'authoring/concept-world-r62.json').write_text(json.dumps({'revision':64,'reference':[1672,941],'components':data,'nativeContentOwners':['actual spell records and rendered spell models','actual NPC portrait','original eleven Skyrim quest-family ornaments','native perk graph and actor values','native map and travel','actual item instance 3D inspection','native forgotten spell archive']},indent=2)+'\n')
code=['#pragma once','#include <array>','namespace FUI::OuroborosConceptWorldData62 {','struct Quad {float tl,tr,bl,br,top,bottom;};']
for name,d in data.items():
 qs=mesh(d['keep'],d['holes'],d['limits'],d['retiredHeader'],d['preservedHeader']);code.append(f'inline constexpr std::array<Quad,{len(qs)}> {name}{{{{');code += [' {'+','.join(f(v) for v in q)+'},' for q in qs];code+=['}};']
code+=['}'];(ROOT/'native/GridInventory/src/ui/OuroborosConceptWorldData62.h').write_text('\n'.join(code)+'\n')
# The artwork mask, the live CSS clip and the native model well must use the
# identical contour; independent approximations caused the cut-off arch.
js=ROOT/'PC-Preview/concept-world-r62.js';text=js.read_text()
for name,value in [('magicContours71',MAGIC_CONTOURS71),('magicPreview73',MAGIC_PREVIEW73)]:
 text=re.sub(r'^const '+name+r'=.*?;$','const '+name+'='+json.dumps(value,separators=(',',':'))+';',text,flags=re.M)
js.write_text(text)
print('Generated',len(data),'world chrome components; original pixels unchanged.')
