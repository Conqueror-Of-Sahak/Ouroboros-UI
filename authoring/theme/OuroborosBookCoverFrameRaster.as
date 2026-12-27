// Shared alpha-only silver. Complete corner pixels remain uniform; measured
// straight-metal profiles join them once without repeating or stretching art.
class OuroborosBookCoverFrameRaster {
    var mc:MovieClip;
    var layer:MovieClip;
    var key:String;
    function OuroborosBookCoverFrameRaster(target:MovieClip) {
        mc=target;key="";passive(mc);mc.__OuroborosStableArt=true;
        var self:Object=this;
        mc.__OuroborosFitArtwork=function(w:Number,h:Number,role:String):Void {self.fit(w,h,role);};
        mc.__OuroborosSharedSilverFrame=true;
    }
    static function passive(node:MovieClip):Void {
        node.hitTestDisable=true;node.enabled=false;node.tabEnabled=false;
    }
    static function metrics(node:MovieClip):Object {
        var o:Object={x:0,y:0},a:Object={x:1,y:0},b:Object={x:0,y:1};
        node.localToGlobal(o);node.localToGlobal(a);node.localToGlobal(b);
        return {sx:Math.sqrt((a.x-o.x)*(a.x-o.x)+(a.y-o.y)*(a.y-o.y)),
                sy:Math.sqrt((b.x-o.x)*(b.x-o.x)+(b.y-o.y)*(b.y-o.y)),x:o.x,y:o.y};
    }
    static function unit():Number {
        var m:Object=metrics(_root);return Math.min(m.sx,m.sy)/1.2;
    }
    static function spare(node:MovieClip,w:Number,h:Number):Number {
        var a:Object={x:0,y:0},b:Object={x:1280,y:720},m:Object=metrics(node);
        _root.localToGlobal(a);_root.localToGlobal(b);
        return Math.max(0,Math.min(Math.min(m.x-a.x,m.y-a.y),Math.min(b.x-m.x-w,b.y-m.y-h)));
    }
    static function geometry(role:String,w:Number,h:Number,u:Number,available:Number):Object {
        var names:Array=["topLeft","topRight","bottomLeft","bottomRight"];
        var sides:Array=["top","bottom","left","right"];
        var isDynamic:Boolean=role.indexOf("dynamic-")==0;
        var data:Object=isDynamic?OuroborosBookCoverData.dynamicSpec():OuroborosBookCoverData.frame(role);
        var box:Object={x:0,y:0,w:w,h:h};
        if(!isDynamic && data.fit!="assembled") {
            var r:Array=data.sourceRect;
            var k:Number=Math.min(w/r[2],h/r[3]);
            return {kind:"intact",data:data,source:r,k:k,x:(w-r[2]*k)/2,y:(h-r[3]*k)/2,box:box};
        }
        var scale:Number=isDynamic?u:Math.min(w/data.referenceSize[0],h/data.referenceSize[1]);
        var corners:Array=[];
        var common:Number=0;
        if(isDynamic) {
            var profile:Object=data.profiles[role=="dynamic-dialogue"?"dialogue":"roomy"];
            var requested:Number=(profile.outsetReferencePixels==undefined?0:profile.outsetReferencePixels)*u;
            var outset:Number=Math.min(requested,available);
            box={x:-outset,y:-outset,w:w+2*outset,h:h+2*outset};
            var extent:Number=Math.max(1,profile.cornerReferenceExtent*u-(requested-outset));
            var mw:Number=0,mh:Number=0;
            for(var n:Number=0;n<4;++n){var cr:Array=data.corners[names[n]];mw=Math.max(mw,cr[2]);mh=Math.max(mh,cr[3]);}
            common=Math.min(extent/Math.max(mw,mh),Math.min(box.w/(2*mw),box.h/(2*mh)));
            scale=extent/data.railStyle.referenceExtent;
        }
        for(var i:Number=0;i<4;++i) {
            var name:String=names[i];
            var spec:Object=isDynamic?undefined:data.assembly.corners[name];
            var src:Array=isDynamic?data.corners[name]:spec.sourceRect;
            var cs:Number=isDynamic?common:spec.referenceScale*scale;
            corners.push({name:name,source:src,k:cs,x:box.x+(i%2==1?box.w-src[2]*cs:0),
                          y:box.y+(i>=2?box.h-src[3]*cs:0),w:src[2]*cs,h:src[3]*cs});
        }
        var rails:Array=[];
        for(var j:Number=0;j<4;++j) {
            var side:String=sides[j],horizontal:Boolean=j<2;
            var rail:Object=isDynamic?data.railStyle:data.assembly.rails[side];
            var rs:Array=isDynamic?data.cleanRails[side]:rail.sourceRect;
            var first:Object=corners[j==0?0:j==1?2:j==2?0:1];
            var last:Object=corners[j==0?1:j==1?3:j==2?2:3];
            var overlap:Number=rail.referenceOverlap*scale;
            var start:Number=(horizontal?first.x+first.w:first.y+first.h)-overlap;
            var end:Number=(horizontal?last.x:last.y)+overlap;
            if(end<=start)continue;
            var thickness:Number=rail.referenceThickness*scale;
            var inset:Number=rail.referenceInset*scale;
            var centre:Number=horizontal?(j==0?box.y+inset:box.y+box.h-inset-thickness):
                                         (j==2?box.x+inset:box.x+box.w-inset-thickness);
            var firstCross:Number=horizontal?first.y+(rs[1]-first.source[1])*first.k:first.x+(rs[0]-first.source[0])*first.k;
            var lastCross:Number=horizontal?last.y+(rs[1]-last.source[1])*last.k:last.x+(rs[0]-last.source[0])*last.k;
            var firstSize:Number=rs[horizontal?3:2]*first.k,lastSize:Number=rs[horizontal?3:2]*last.k;
            var join:Number=Math.min(rail.referenceJoinLength*scale,(end-start)/2);
            var nodes:Array=join>0?[[start,firstCross,firstSize],[start+join,centre,thickness],
                [end-join,centre,thickness],[end,lastCross,lastSize]]:[[start,centre,thickness],[end,centre,thickness]];
            rails.push({side:side,horizontal:horizontal,nodes:nodes,
                        profile:isDynamic?rail.profilesRgba[side]:rail.profileRgba});
        }
        return {kind:isDynamic?"dynamic":"assembled",data:data,box:box,scale:scale,
                corners:corners,rails:rails,insetScale:isDynamic?u:scale};
    }
    static function mask(target:MovieClip,layout:Object,sx:Number,sy:Number):Void {
        target.clear();target.beginFill(0xFFFFFF,100);
        var points:Array=[];var clip:Object=layout.data.materialClip;
        if(layout.kind=="intact" && clip.type=="polygon") {
            for(var i:Number=0;i<clip.points.length;++i)points.push([
                layout.x+(clip.points[i][0]-layout.source[0])*layout.k,
                layout.y+(clip.points[i][1]-layout.source[1])*layout.k]);
        }else {
            var b:Object=layout.box;var ins:Array=clip.referenceInsets;
            var k:Number=layout.insetScale;var x:Number=b.x+ins[0]*k,y:Number=b.y+ins[1]*k;
            var r:Number=b.x+b.w-ins[2]*k,bt:Number=b.y+b.h-ins[3]*k;
            points=[[x,y],[r,y],[r,bt],[x,bt]];
        }
        target.moveTo(points[0][0]/sx,points[0][1]/sy);
        for(var p:Number=1;p<points.length;++p)target.lineTo(points[p][0]/sx,points[p][1]/sy);
        target.lineTo(points[0][0]/sx,points[0][1]/sy);target.endFill();passive(target);
    }
    static function colour(row:Array):Number {return (Math.round(row[0])<<16)|(Math.round(row[1])<<8)|Math.round(row[2]);}
    static function point(horizontal:Boolean,along:Number,cross:Number):Object {
        return horizontal?{x:along,y:cross}:{x:cross,y:along};
    }
    static function paintRail(target:MovieClip,rail:Object):Void {
        var nodes:Array=rail.nodes,profile:Array=rail.profile;var count:Number=profile.length-1;
        for(var i:Number=0;i<nodes.length-1;++i) {
            var a:Array=nodes[i],b:Array=nodes[i+1];if(b[0]<=a[0])continue;
            for(var j:Number=0;j<count;++j) {
                var t:Number=j/count,v:Number=(j+1)/count;
                var p0:Object=point(rail.horizontal,a[0],a[1]+a[2]*t);
                var p1:Object=point(rail.horizontal,b[0],b[1]+b[2]*t);
                var p2:Object=point(rail.horizontal,b[0],b[1]+b[2]*v);
                var p3:Object=point(rail.horizontal,a[0],a[1]+a[2]*v);
                var cross:Number=(a[1]+b[1])/2+(a[2]+b[2])/2*t;
                var thick:Number=Math.max(.01,(a[2]+b[2])/(2*count));
                target.beginGradientFill("linear",[colour(profile[j]),colour(profile[j+1])],
                    [profile[j][3]*100/255,profile[j+1][3]*100/255],[0,255],
                    {matrixType:"box",x:rail.horizontal?a[0]:cross,y:rail.horizontal?cross:a[0],
                     w:rail.horizontal?b[0]-a[0]:thick,h:rail.horizontal?thick:b[0]-a[0],r:rail.horizontal?Math.PI/2:0});
                target.moveTo(p0.x,p0.y);target.lineTo(p1.x,p1.y);target.lineTo(p2.x,p2.y);
                target.lineTo(p3.x,p3.y);target.lineTo(p0.x,p0.y);target.endFill();
            }
        }
    }
    function fit(nw:Number,nh:Number,role:String):Void {
        if(role==undefined)role="wide";
        var m:Object=metrics(mc),u:Number=unit();if(!(nw>0&&nh>0&&m.sx>0&&m.sy>0&&u>0))return;
        var available:Number=spare(mc,nw*m.sx,nh*m.sy);
        var next:String=[nw,nh,m.sx,m.sy,u,available,role].join(":");if(next==key)return;key=next;
        if(layer!=undefined)layer.removeMovieClip();layer=mc.createEmptyMovieClip("sharedFrame",100);passive(layer);
        layer._xscale=100/m.sx;layer._yscale=100/m.sy;
        var layout:Object=geometry(role,nw*m.sx,nh*m.sy,u,available);
        if(layout.kind=="intact") {
            var art:MovieClip=layer.attachMovie("Frame_"+role,"whole",1);passive(art);
            art._x=layout.x;art._y=layout.y;art._xscale=art._yscale=layout.k*100;return;
        }
        for(var i:Number=0;i<layout.rails.length;++i)paintRail(layer,layout.rails[i]);
        for(var c:Number=0;c<4;++c) {
            var part:Object=layout.corners[c];
            var id:String="Frame_"+(layout.kind=="dynamic"?"dynamic":"wide")+"_"+part.name;
            var corner:MovieClip=layer.attachMovie(id,"corner"+c,10+c);passive(corner);
            corner._x=part.x;corner._y=part.y;corner._xscale=corner._yscale=part.k*100;
        }
    }
}
