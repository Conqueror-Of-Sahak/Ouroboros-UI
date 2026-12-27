// Passive source-atlas artwork. Masks are vector trapezoids, not BitmapData
// readback (unsupported by Skyrim Scaleform). Rectangles/polygons use source
// pixel coordinates. Curved silhouettes are sampled by each component owner.
class OuroborosConceptArt62 {
    static var serial:Number=0;
    static function passive(mc:MovieClip):Void {
        mc.enabled=false;mc.tabEnabled=false;mc.tabChildren=false;mc.focusEnabled=false;
        mc.__OuroborosStableArt=true;mc.__OuroborosConceptArt62=true;
    }
    static function rect(value:Object):Object {
        if(value instanceof Array)return {x:value[0],y:value[1],w:value[2],h:value[3]};
        return value;
    }
    static function polygon(value):Array {
        if(value instanceof Array&&value[0] instanceof Array)return value;
        var r:Object=rect(value);
        return [[r.x,r.y],[r.x+r.w,r.y],[r.x+r.w,r.y+r.h],[r.x,r.y+r.h]];
    }
    static function edges(poly:Array):Array {
        var out:Array=[];
        for(var i:Number=0;i<poly.length;++i){
            var a:Array=poly[i],b:Array=poly[(i+1)%poly.length];
            if(Math.abs(b[1]-a[1])<.00001)continue;
            var slope:Number=(b[0]-a[0])/(b[1]-a[1]);
            out.push({lo:Math.min(a[1],b[1]),hi:Math.max(a[1],b[1]),m:slope,b:a[0]-slope*a[1]});
        }
        return out;
    }
    static function at(edge:Object,y:Number):Number{return edge.m*y+edge.b;}
    static function mask(mc:MovieClip,source:Object,holes:Array,keep:Array,limits:Array,retired:Array,preserved:Array):Void {
        mc.clear();var sets:Array=[],all:Array=[],cuts:Array=[source.y,source.y+source.h];
        // Keep, content holes, crop, exact outer limits, retired chrome and
        // protected inner ornaments have independent Boolean occupancy sets.
        var groups:Array=[keep==undefined||keep.length==0?[source]:keep,holes==undefined?[]:holes,[source],limits==undefined||limits.length==0?[source]:limits,retired==undefined?[]:retired,preserved==undefined?[]:preserved];
        for(var kind:Number=0;kind<6;++kind)for(var k:Number=0;k<groups[kind].length;++k){
            var p:Array=polygon(groups[kind][k]),e:Array=edges(p);sets.push({kind:kind,edges:e});
            for(var j:Number=0;j<e.length;++j){all.push(e[j]);
                if(e[j].lo>source.y&&e[j].lo<source.y+source.h)cuts.push(e[j].lo);
                if(e[j].hi>source.y&&e[j].hi<source.y+source.h)cuts.push(e[j].hi);
            }
        }
        // Split at every crossing, so event ordering is constant in a band.
        for(var a:Number=0;a<all.length;++a)for(var b:Number=a+1;b<all.length;++b){
            var ea:Object=all[a],eb:Object=all[b],dm:Number=ea.m-eb.m;
            if(Math.abs(dm)<.000001)continue;
            var y:Number=(eb.b-ea.b)/dm;
            if(y>Math.max(source.y,Math.max(ea.lo,eb.lo))+.00001&&y<Math.min(source.y+source.h,Math.min(ea.hi,eb.hi))-.00001)cuts.push(y);
        }
        cuts.sort(Array.NUMERIC);var unique:Array=[];
        for(var u:Number=0;u<cuts.length;++u)if(u==0||Math.abs(cuts[u]-cuts[u-1])>.00001)unique.push(cuts[u]);
        for(var band:Number=0;band<unique.length-1;++band){
            var y0:Number=unique[band],y1:Number=unique[band+1],mid:Number=(y0+y1)/2,events:Array=[];
            for(var g:Number=0;g<sets.length;++g){
                var group:Object=sets[g],active:Array=[];
                for(var t:Number=0;t<group.edges.length;++t){var edge:Object=group.edges[t];
                    if(mid>=edge.lo&&mid<edge.hi)active.push({x:at(edge,mid),edge:edge});}
                active.sort(function(v:Object,w:Object):Number{return v.x-w.x;});
                for(var q:Number=0;q<active.length;++q)events.push({x:active[q].x,edge:active[q].edge,kind:group.kind,delta:q%2==0?1:-1});
            }
            events.sort(function(v:Object,w:Object):Number{return v.x-w.x;});
            var counts:Array=[0,0,0,0,0,0],start:Object;
            for(var n:Number=0;n<events.length;++n){
                var event:Object=events[n],before:Boolean=counts[0]>0&&counts[1]==0&&counts[2]>0&&counts[3]>0&&(counts[4]==0||counts[5]>0);
                counts[event.kind]+=event.delta;
                var after:Boolean=counts[0]>0&&counts[1]==0&&counts[2]>0&&counts[3]>0&&(counts[4]==0||counts[5]>0);
                if(!before&&after)start=event.edge;
                if(before&&!after&&start!=undefined){
                    var x00:Number=at(start,y0)-source.x,x01:Number=at(start,y1)-source.x;
                    var x10:Number=at(event.edge,y0)-source.x,x11:Number=at(event.edge,y1)-source.x;
                    if((x10+x11)-(x00+x01)>.00001){
                        mc.beginFill(0xFFFFFF,100);mc.moveTo(x00,y0-source.y);
                        mc.lineTo(x10,y0-source.y);mc.lineTo(x11,y1-source.y);
                        mc.lineTo(x01,y1-source.y);mc.lineTo(x00,y0-source.y);mc.endFill();
                    }
                    start=undefined;
                }
            }
        }
    }
    static function attach(parent:MovieClip,scene:String,regionRect:Object,destinationRect:Object,holes:Array,keep:Array):MovieClip {
        var source:Object=rect(regionRect),dest:Object=rect(destinationRect);
        var nordic:Object=OuroborosNordicFrame71.find(scene,source);
        if(nordic!=undefined)holes=(holes==undefined?[]:holes).concat(nordic.holes);
        var original:Object=source,expanded:Object=OuroborosReferenceEdges64.viewport(scene,source);
        if(expanded!=source){var pixelScale:Number=Math.min(dest.w/source.w,dest.h/source.h);dest={x:dest.x+(expanded.x-source.x)*pixelScale,y:dest.y+(expanded.y-source.y)*pixelScale,w:expanded.w*pixelScale,h:expanded.h*pixelScale};source=expanded;keep=scene=="05_World_Map"?OuroborosReferenceEdges64.mapFooter():OuroborosReferenceEdges64.shellKeep(scene);}
        if(parent==undefined||!(source.w>0&&source.h>0&&dest.w>0&&dest.h>0))return undefined;
        var holder:MovieClip=parent.createEmptyMovieClip("__Concept62_"+(++serial),parent.getNextHighestDepth());
        passive(holder);var s:Number=Math.min(dest.w/source.w,dest.h/source.h);
        holder._x=dest.x+(dest.w-source.w*s)/2;holder._y=dest.y+(dest.h-source.h*s)/2;
        holder._xscale=holder._yscale=100*s;
        // R77: numbered menu atlases no longer supply panel pixels. Only small
        // content glyphs and the original main-menu design may use the old atlas.
        var numeric:Number=Number(scene.substr(0,2));
        if(!isNaN(numeric)&&numeric!=1&&!(source.w<72&&source.h<90)){
            if(nordic!=undefined)OuroborosNordicFrame71.attach(holder,source,nordic);
            else {var metal:MovieClip=holder.createEmptyMovieClip("MetalOnly77",4);OuroborosNordicFrame71.draw(metal,0,0,source.w,source.h,13,"Plain");}
            if(scene=="06_Journal"&&source.x==119)OuroborosNordicFrame71.label(holder,"QUESTS",11,33,371,44,27);
            if(scene=="06_Journal"&&source.x==511)OuroborosNordicFrame71.label(holder,"OBJECTIVES",382,311,290,40,25);
            holder.__ready=true;holder.__OuroborosSourceScene=scene;holder.__OuroborosTransparentChrome77=true;return holder;
        }
        if(numeric==2||numeric==3||numeric==6||numeric==7||numeric==8)return holder;
        var content:MovieClip=holder.createEmptyMovieClip("Source",1);passive(content);content._visible=false;
        var boundary:MovieClip=holder.createEmptyMovieClip("Boundary",2);passive(boundary);
        var limits:Array=OuroborosReferenceEdges64.limits(scene),retired:Array=OuroborosReferenceEdges64.retired(scene);
        if(source.x==0&&source.y==0&&source.w>1600)limits=[];
        if(OuroborosReferenceEdges64.movedTitle(scene,original))retired=[];
        mask(boundary,source,holes,keep,limits,retired,OuroborosReferenceEdges64.preserved(scene));content.setMask(boundary);
        if(nordic!=undefined)OuroborosNordicFrame71.attach(holder,source,nordic);
        var loader:MovieClipLoader=new MovieClipLoader(),listener:Object={};
        holder.__loader=loader;holder.__listener=listener;holder.__source=source;
        holder.__OuroborosSourceScene=scene;holder.__OuroborosSourcePixelsUnmodified=true;
        listener.onLoadInit=function(target:MovieClip):Void {
            if(holder.Source!=target)return;
            OuroborosConceptArt62.passive(target);
            var image:MovieClip=target.attachMovie("ConceptAtlas","Artwork",1);
            if(image==undefined){holder.__failed=true;return;}
            OuroborosConceptArt62.passive(image);image._x=-source.x;image._y=-source.y;
            target.setMask(boundary);target._visible=true;holder.__ready=true;
        };
        listener.onLoadError=function():Void {holder.__failed=true;};
        loader.addListener(listener);loader.loadClip(scene=="black-leather-r62"?"Ouroboros/r81/menu-material.swf":"Ouroboros/concepts-v2/"+scene+".swf",content);
        return holder;
    }
    // One complete material in stage coordinates. Every label aperture shares
    // the same UV plane; old screenshot samples and repeated patches are gone.
    static function referenceMaterial(parent:MovieClip,scene:String,sampleRect:Object,destinationRect:Object,sourceScale:Number):MovieClip {
        if(scene!="01_Main_Menu_Load")return undefined;
        var dest:Object=rect(destinationRect);
        if(parent==undefined||!(dest.w>0&&dest.h>0))return undefined;
        var origin:Object={x:dest.x,y:dest.y},basis:Object={x:dest.x+1,y:dest.y+1};
        parent.localToGlobal(origin);parent.localToGlobal(basis);
        var sx:Number=Math.abs(basis.x-origin.x),sy:Number=Math.abs(basis.y-origin.y);
        if(!(sx>0&&sy>0))return undefined;
        var fit:Number=Math.max(Stage.width/1672,Stage.height/941);
        var ox:Number=(Stage.width-1672*fit)/2,oy:Number=(Stage.height-941*fit)/2;
        var holder:MovieClip=parent.createEmptyMovieClip("__ConceptMaterial75_"+(++serial),parent.getNextHighestDepth());
        passive(holder);holder._x=dest.x;holder._y=dest.y;
        var content:MovieClip=holder.createEmptyMovieClip("Source",1);passive(content);content._visible=false;
        var boundary:MovieClip=holder.createEmptyMovieClip("Boundary",2);passive(boundary);
        mask(boundary,{x:0,y:0,w:dest.w,h:dest.h},[],[],[],[],[]);content.setMask(boundary);
        var library:String="Ouroboros/r81/menu-assets.swf",symbol:String="MenuLeather81";
        var loader:MovieClipLoader=new MovieClipLoader(),listener:Object={};holder.__loader=loader;holder.__listener=listener;
        listener.onLoadInit=function(target:MovieClip):Void {
            if(holder.Source!=target)return;
            // Material libraries initialize a fitted surface at their root.
            // Keep only the directly placed source symbol for this aperture.
            for(var key:String in target)if(typeof(target[key])=="movieclip"&&target[key]._parent==target)target[key].removeMovieClip();
            var art:MovieClip=target.attachMovie(symbol,"Artwork",1);if(art==undefined){holder.__failed=true;return;}
            OuroborosConceptArt62.passive(art);art._x=(ox-origin.x)/sx;art._y=(oy-origin.y)/sy;
            art._xscale=100*fit/sx;art._yscale=100*fit/sy;
            target.setMask(boundary);target._visible=true;holder.__ready=true;
        };
        listener.onLoadError=function():Void{holder.__failed=true;};
        loader.addListener(listener);loader.loadClip(library,content);return holder;
    }
    static function material(parent:MovieClip,destinationRect:Object):MovieClip {
        var dest:Object=rect(destinationRect),w:Number=1672,h:Number=941;
        var s:Number=Math.max(dest.w/w,dest.h/h),sw:Number=dest.w/s,sh:Number=dest.h/s;
        return attach(parent,"black-leather-r62",{x:(w-sw)/2,y:(h-sh)/2,w:sw,h:sh},dest,[],[]);
    }
}
