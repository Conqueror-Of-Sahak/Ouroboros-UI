"""Compile the R77 alpha metal atlas into 24 Scaleform exports. Does not edit source PNG pixels."""
from pathlib import Path
import sys,json,struct,re
root=Path(__file__).resolve().parents[1];sys.path.insert(0,str(root/'authoring'))
from build_movies import Art
from build_book_cover_backgrounds import movie,finish_exports
from build_reference_tooltips_r63 import mesh,rect,f

def compile_inventory_ground():
    # R78 owns the restored architecture and the single continuous ground.
    # Rebuilding the shared frame atlas must not overwrite those masks.
    if json.loads((root/'authoring/concept-inventory-r62.json').read_text()).get('revision',0)>=78:
        return
    geometry=json.loads((root/'authoring/chrome-r77.json').read_text())
    opening=geometry['worldOpening']
    keep=[rect(*geometry['inventoryBody']),rect(*geometry['inventoryHeader'])]
    cells=[[1120,286,76,93],[1453,286,76,93],[1120,384,76,97],[1453,384,76,97],
           [1120,485,76,98],[1453,485,76,98],[1120,588,76,98],[1453,588,76,98],
           [1120,691,76,101],[1453,691,76,101]]
    def clipped(poly,box):
        x,y,w,h=box
        for axis,edge,sign in ((0,x,1),(0,x+w,-1),(1,y,1),(1,y+h,-1)):
            output=[]
            for previous,point in zip(poly[-1:]+poly[:-1],poly):
                a=sign*(previous[axis]-edge)>=0;b=sign*(point[axis]-edge)>=0
                if a!=b:
                    t=(edge-previous[axis])/(point[axis]-previous[axis])
                    output.append([previous[i]+t*(point[i]-previous[i]) for i in (0,1)])
                if b:output.append(point)
            poly=output
            if not poly:break
        return poly
    quads=mesh(keep,[opening])
    # Refill only the part of each equipment cell inside the aperture.
    # Pixels outside it already belong to the main material mesh.
    for cell in cells:
        polygon=clipped(opening,cell)
        if polygon:quads+=mesh([polygon])
    path=root/'native/GridInventory/src/ui/OuroborosConceptInventoryData62.h'
    text=path.read_text()
    replacement='inline constexpr std::array<Quad,'+str(len(quads))+'> Underlay{{\n'+\
        '\n'.join('    {'+','.join(f(value) for value in q)+'},' for q in quads)+'\n}};'
    text,count=re.subn(r'inline constexpr std::array<Quad,\d+> Underlay\{\{.*?\}\};',replacement,text,flags=re.S)
    if count!=1:raise ValueError('Missing inventory ground definition')
    path.write_text(text)
    preview=root/'PC-Preview/concept-inventory-r62.js'
    text=preview.read_text();start='/* INVENTORY62_DATA_BEGIN */';end='/* INVENTORY62_DATA_END */'
    before,rest=text.split(start,1);packed,after=rest.split(end,1);data=json.loads(packed)
    data['revision']=77;data['worldOpening']=opening
    data['underlay']={'keep':keep,'holes':[opening],'equipmentRefills':cells}
    (root/'authoring/concept-inventory-r62.json').write_text(json.dumps(data,indent=2)+'\n')
    preview.write_text(before+start+json.dumps(data,separators=(',',':'))+end+after)

compile_inventory_ground()
# Keep export bounds stable while routing Outer to the user's exact supplied
# frame. Plain and Message still use their separate approved original assets.
outer_spec=json.loads((root/'authoring/outer-frame-r79.json').read_text())
outer_cuts=outer_spec['sourceCuts']
outer_class='''// Generated from authoring/outer-frame-r79.json; do not hand-edit its contour.
class OuroborosOuterFrame79 {
    static var X:Array=__X__;
    static var Y:Array=__Y__;
    static var Ground:Array=__GROUND__;
    static var Source:Array=__SOURCE__;
    static var RepeatX:Array=__REPEAT_X__;
    static var Period:Number=__PERIOD__;
    static var BlockPeriods:Number=__BLOCK_PERIODS__;
    static function scale(w:Number,h:Number):Number {
        return Math.min(32,Math.min(w*.2,h*.45))/163;
    }
    static function axis(v:Number,cuts:Array,start:Number,length:Number,k:Number):Number {
        var left:Number=(cuts[1]-cuts[0])*k,right:Number=(cuts[3]-cuts[2])*k;
        if(v<=cuts[1])return start+(v-cuts[0])*k;
        if(v>=cuts[2])return start+length-right+(v-cuts[2])*k;
        return start+left+(v-cuts[1])*(length-left-right)/(cuts[2]-cuts[1]);
    }
    // Each entry contains export index, exact source crop, and destination rect.
    // Fit whole braid periods; only the final straight vertical strip is cropped.
    static function pieces(x:Number,y:Number,w:Number,h:Number):Array {
        var list:Array=[];if(!(w>0&&h>0)||!isFinite(x+y+w+h))return list;
        var k:Number=scale(w,h),dx:Array=[x,x+162*k,x+w-161*k,x+w],dy:Array=[y,y+163*k,y+h-163*k,y+h];
        var horizontal:Number=dx[2]-dx[1],vertical:Number=dy[2]-dy[1],block:Number=Period*BlockPeriods;
        if(2*Math.ceil(horizontal/(block*k))+2*Math.ceil(vertical/(664*k))+12>256)return list;
        var i:Number,s:Array,px:Number,py:Number;
        for(i=0;i<2;++i){
            s=Source[i];var repeatX:Number=RepeatX[i],leading:Number=repeatX-s[0],trailing:Number=s[0]+s[2]-(repeatX+block);
            px=dx[1];var end:Number=dx[2];py=i==0?dy[0]:dy[2];
            if(horizontal>(leading+trailing)*k){
                list.push([i,[s[0],s[1],leading,s[3]],[px,py,leading*k,s[3]*k]]);px+=leading*k;
                list.push([i,[repeatX+block,s[1],trailing,s[3]],[end-trailing*k,py,trailing*k,s[3]*k]]);end-=trailing*k;
            }
            var periods:Number=Math.max(1,Math.floor((end-px)/(Period*k)+.5)),pitch:Number=(end-px)/periods;
            for(var first:Number=0;first<periods;first+=BlockPeriods){var n:Number=Math.min(BlockPeriods,periods-first);list.push([i,[repeatX,s[1],Period*n,s[3]],[px+first*pitch,py,pitch*n,s[3]*k]]);}
        }
        for(i=2;i<4;++i){s=Source[i];px=i==2?dx[0]:dx[2];py=dy[1];
            for(var count:Number=0;py<dy[2]-.0001&&count<128;++count){var height:Number=Math.min(s[3],(dy[2]-py)/k);list.push([i,[s[0],s[1],s[2],height],[px,py,s[2]*k,height*k]]);py+=height*k;}
        }
        for(i=4;i<8;++i){s=Source[i];px=axis(s[0],X,x,w,k);py=axis(s[1],Y,y,h,k);list.push([i,s,[px,py,axis(s[0]+s[2],X,x,w,k)-px,axis(s[1]+s[3],Y,y,h,k)-py]]);}
        return list;
    }
    // Invert the stable library export dimensions before applying a cropped UV.
    static function transform(part:Array,logical:Array):Array {
        var full:Array=Source[part[0]],crop:Array=part[1],dest:Array=part[2],sx:Number=dest[2]/crop[2],sy:Number=dest[3]/crop[3];
        return [(full[0]-crop[0])*sx,(full[1]-crop[1])*sy,100*full[2]*sx/logical[0],100*full[3]*sy/logical[1]];
    }
    static function seal(mc:MovieClip,x:Number,y:Number,w:Number,h:Number):Void {
        var k:Number=scale(w,h);mc.clear();mc.beginFill(0xFFFFFF,100);
        for(var i:Number=0;i<Ground.length;++i){var p:Array=Ground[i],px:Number=axis(p[0],X,x,w,k),py:Number=axis(p[1],Y,y,h,k);if(i==0)mc.moveTo(px,py);else mc.lineTo(px,py);}
        mc.lineTo(axis(Ground[0][0],X,x,w,k),axis(Ground[0][1],Y,y,h,k));mc.endFill();
    }
}
'''.replace('__X__',json.dumps(outer_cuts['x'])).replace('__Y__',json.dumps(outer_cuts['y'])).replace('__GROUND__',json.dumps(outer_spec['groundContour'],separators=(',',':'))).replace('__SOURCE__',json.dumps(outer_spec['sourceRectangles'])).replace('__REPEAT_X__',json.dumps([outer_spec['railRepeats'][key][0] for key in ('T','B')])).replace('__PERIOD__',str(outer_spec['railRepeats']['periodSourcePixels'])).replace('__BLOCK_PERIODS__',str(outer_spec['railRepeats']['periodsPerBlock']))
(root/'authoring/theme/OuroborosOuterFrame79.as').write_text(outer_class)
plain=[[360,154,3120,300],[360,1699,3120,300],[60,454,300,1245],[3480,454,300,1245],[60,154,300,300],[3480,154,300,300],[60,1699,300,300],[3480,1699,300,300]]
outer=[[213,9,1245,200],[213,731,1245,200],[13,209,200,522],[1458,209,200,522],[13,9,200,200],[1458,9,200,200],[13,731,200,200],[1458,731,200,200]]
styles={
'Plain':('r77/frame-inner.png',plain,[[1404,100],[1404,100],[100,646],[100,646],[100,100],[100,100],[100,100],[100,100]]),
'Outer':(outer_spec['runtimeFile'],outer_spec['sourceRectangles'],[[1392,116],[1392,116],[116,659],[116,659],[116,116],[116,116],[116,116],[116,116]]),
'Message':('r77/frame-message.png',outer,[[1132,250],[1132,250],[250,425],[250,425],[260,250],[260,250],[260,250],[260,250]])}
art=Art();exports=[]
for style,(name,regions,sizes) in styles.items():
 for i,(x,y,w,h) in enumerate(regions):
  ow,oh=sizes[i];shape=art.picture((0,ow,0,oh),name,(x,x+w,y,y+h));symbol=art.id();art.defs.append(art.sprite(symbol,[shape]));exports.append((symbol,style+str(i)))
finish_exports(art,exports);target=root/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r77/metal-library.swf';movie(art,1672,941).write(target)
