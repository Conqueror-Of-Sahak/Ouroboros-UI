"""R64 source contour geometry. No bitmap pixels are altered.

Coordinates follow the outer metal silhouette, including projecting corner
points. The same limits are consumed by SVG, Scaleform masks and C++ UV mesh
compilation. Top replacements are supplied by the Inventory navigation manifest.
"""
PERIMETERS = {
 '03_Magic': [[[43,134],[54,119],[68,111],[229,111],[253,97],[1498,97],[1527,111],[1606,111],[1618,120],[1628,134],[1628,872],[1626,890],[1619,902],[1602,904],[1487,901],[184,901],[67,904],[49,901],[43,889]]],
 '04_Perk_Tree': [
  [[16,72],[319,72],[319,861],[16,861]],
  [[319,71],[1300,71],[1300,863],[319,863]],
  [[1300,73],[1657,73],[1657,861],[1300,861]],
  [[17,879],[1655,879],[1655,928],[17,928]]
 ],
 '06_Journal': [[[93,148],[90,137],[100,124],[112,116],[135,113],[185,113],[204,98],[217,94],[1459,94],[1476,100],[1489,113],[1540,114],[1557,119],[1572,131],[1582,138],[1579,148],[1579,871],[1581,893],[1585,911],[1570,905],[1549,903],[119,903],[103,904],[89,911],[91,896],[93,873]]],
 '07_General_Stats': [[[146,108],[1529,108],[1542,122],[1542,822],[1545,847],[1495,869],[175,869],[128,848],[130,824],[130,123]]],
 '08_System_Load': [[[164,109],[1510,109],[1527,125],[1527,841],[1530,873],[1480,894],[194,894],[143,873],[147,839],[147,126]]],
 '09_Mod_Configuration': [[[172,112],[1501,112],[1516,128],[1516,820],[1519,852],[1466,872],[204,872],[154,852],[157,820],[157,128]]]
}
# Full source viewports include every original corner tip. Content owners use
# their original coordinates; this only enlarges passive chrome when required.
BODY_RECTS = {
 '03_Magic':[39,94,1595,812],
 '04_Perk_Tree':[319,71,981,792],
 '06_Journal':[87,88,1500,824],
 '07_General_Stats':[126,107,1421,764],
 '08_System_Load':[141,108,1391,788],
 '09_Mod_Configuration':[150,111,1371,763]
}
GROUND_SAMPLES = {
 '03_Magic':[435,680,539,42],
 '06_Journal':[535,640,1005,170],
 '07_General_Stats':[520,730,980,72],
 '08_System_Load':[540,710,904,42],
 '09_Mod_Configuration':[540,660,900,118]
}
# R70: the former 22px top strip stopped inside the source corner knots.
# Retire each complete obsolete corner, then use the SAME occupancy polygons
# for its leather ground. Below y151 the narrow source side rail is retained:
# the replacement Inventory shoulder ends there and joins that vertical rail.
# These cuts never enter the inner quest well, title plaques or list dividers.
CORNER_RETIREMENTS69 = {
 '03_Magic': [[39,94],[254,94],[254,120],[104,120],[76,143],[61,166],[54,197],[52,197],[52,151],[39,151]],
 '06_Journal': [[87,88],[219,88],[219,113],[151,136],[105,174],[103,151],[87,151]],
 '07_General_Stats': [[126,107],[246,107],[246,129],[191,150],[144,181],[143,151],[126,151]],
 '08_System_Load': [[141,108],[264,108],[264,130],[208,151],[161,183],[159,151],[141,151]],
 '09_Mod_Configuration': [[150,111],[270,111],[270,133],[214,153],[173,183],[170,151],[150,151]],
}
def retired_corners(scene):
 if scene not in CORNER_RETIREMENTS69:return []
 left=CORNER_RETIREMENTS69[scene]
 x,_,w,_=BODY_RECTS[scene]
 corners=[left,[[2*x+w-px,py] for px,py in reversed(left)]]
 # The Stats source is not perfectly mirrored: its right knot tail curves
 # inward and below the left tail. Keep the side rail at x1530+ intact.
 if scene=='07_General_Stats':
  corners.append([[1502,157],[1529,157],[1529,193],[1513,193]])
 return corners
# A caption plaque is moved as a whole below the Inventory pendant. Its source
# crop therefore must not be retired at its old source coordinates.
def is_moved_title(scene, r):
 return scene == '04_Perk_Tree' and list(r) == [548,89,574,54]

# R63 cropped inside these silver rails and accidentally retained adjacent sky.
# Keep the actual metal at x319–322 / x1293–1299 plus its complete bottom arc.
PERK_TREE_KEEP = [
 [[319,110],[323,110],[323,821],[319,821]],
 [[1293,110],[1300,110],[1300,821],[1293,821]],
 [[319,810],[323,810],[326,829],[331,839],[341,849],[351,854],[367,856],[367,862],[325,862],[325,835],[319,820]],
 [[1300,810],[1293,810],[1290,829],[1285,839],[1275,849],[1265,854],[1249,856],[1249,862],[1291,862],[1291,835],[1300,820]],
 [[367,855],[1249,855],[1249,862],[367,862]]
]
SHELL_KEEPS={'04_Perk_Tree':PERK_TREE_KEEP}

# Complete Map footer tips and metal silhouette; source world above/below is clear.
MAP_FOOTER_KEEP=[[[0,880],[10,881],[20,884],[30,890],[35,892],[1637,892],[1642,887],[1653,883],[1664,881],[1672,880],[1672,924],[1654,924],[1642,926],[1637,928],[35,928],[20,925],[0,925]]]

# R71 panel silhouettes: no rectangular source-world corners.
MAGIC_CONTOURS71 = {'schools': [[81, 169], [100, 148], [384, 148], [403, 169], [403, 774], [385, 791], [100, 791], [81, 774]], 'names': [[414, 156], [436, 135], [597, 135], [646, 122], [700, 106], [755, 122], [805, 135], [965, 135], [986, 156], [986, 776], [965, 794], [436, 794], [414, 776]], 'info': [[994, 183], [1002, 169], [1012, 158], [1024, 148], [1042, 138], [1073, 128], [1120, 124], [1254, 120], [1288, 98], [1325, 120], [1468, 124], [1525, 132], [1558, 148], [1583, 169], [1592, 183], [1592, 773], [1570, 795], [1016, 795], [994, 773]]}

# R73: follow the INNER edge of the raised arch. The former aperture traced
# its outer shoulder and painted a black wedge over the silver knotwork.
# One contour is shared by the browser clip, artwork hole and native model well.
MAGIC_PREVIEW73 = [[1022, 144], [1566, 144], [1580, 158], [1580, 463], [1566, 477], [1022, 477], [1008, 463], [1008, 158]]
