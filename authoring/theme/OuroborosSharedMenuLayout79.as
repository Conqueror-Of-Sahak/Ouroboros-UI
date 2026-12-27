// One canonical shell for Journal, Stats, System and MCM. Native MenuTabs owns
// the six fixed navigation hitboxes; only each route's body is contained.
class OuroborosSharedMenuLayout79 {
    static var Outer:Array=[56, 70, 1560, 860];
    static var Navigation:Array=[536, 5, 610, 74];
    static var Content:Array=[92, 116, 1488, 728];
    static var AllUI:Array=[28, 4, 1616, 930];
    static function source(scene:String):Array {
        if(scene=="map")return [0,0,1672,941];
        if(scene=="magic")return Content;
        if(scene=="journal")return Content;
        if(scene=="stats")return Content;
        if(scene=="system")return Content;
        if(scene=="mcm")return [153.5,111,1367,763];
        return undefined;
    }
    static function fit(width:Number,height:Number):Object {
        var u:Number=Math.min(width*.988/AllUI[2],height*.988/AllUI[3]);
        return {scale:u,x:(width-AllUI[2]*u)/2-AllUI[0]*u,y:(height-AllUI[3]*u)/2-AllUI[1]*u};
    }
    static function body(scene:String):Object {
        var r:Array=source(scene),c:Array=Content;
        if(r==undefined)return {scale:1,x:0,y:0};
        var u:Number=Math.min(c[2]/r[2],c[3]/r[3]);
        return {scale:u,x:c[0]+(c[2]-r[2]*u)/2-r[0]*u,y:c[1]+(c[3]-r[3]*u)/2-r[1]*u};
    }
    static function point(scene:String,x:Number,y:Number):Object {
        var a:Object=body(scene),f:Object=fit(1280,720);
        return {x:f.x+(a.x+x*a.scale)*f.scale,y:f.y+(a.y+y*a.scale)*f.scale};
    }
    static function scale(scene:String):Number {return body(scene).scale*fit(1280,720).scale;}
    static function rect(scene:String,r:Array):Object {var a:Object=point(scene,r[0],r[1]),s:Number=scale(scene);return {x:a.x,y:a.y,w:r[2]*s,h:r[3]*s};}
    static function shell(parent:MovieClip,host:MovieClip):MovieClip {
        var existing:MovieClip=parent.__SharedShell79;if(existing!=undefined)return existing;
        var holder:MovieClip=parent.createEmptyMovieClip("__SharedShell79",parent.getNextHighestDepth());OuroborosConceptArt62.passive(holder);
        var f:Object=fit(1280,720),r:Array=Outer,p:Object={x:f.x+r[0]*f.scale,y:f.y+r[1]*f.scale},q:Object={x:f.x+(r[0]+r[2])*f.scale,y:f.y+(r[1]+r[3])*f.scale};
        host.localToGlobal(p);parent.globalToLocal(p);host.localToGlobal(q);parent.globalToLocal(q);
        holder._x=p.x;holder._y=p.y;holder._xscale=100*(q.x-p.x)/r[2];holder._yscale=100*(q.y-p.y)/r[3];
        var ground:MovieClip=holder.createEmptyMovieClip("Ground79",0);OuroborosConceptArt62.passive(ground);OuroborosConceptArt62.material(ground,{x:0,y:0,w:r[2],h:r[3]});
        var seal:MovieClip=holder.createEmptyMovieClip("Seal79",1);OuroborosConceptArt62.passive(seal);OuroborosOuterFrame79.seal(seal,0,0,r[2],r[3]);ground.setMask(seal);
        var frame:MovieClip=holder.createEmptyMovieClip("Frame79",4);OuroborosConceptArt62.passive(frame);OuroborosNordicFrame71.draw(frame,0,0,r[2],r[3],32,"Outer");
        holder.__ready=true;holder.__OuroborosSharedShell79=true;return holder;
    }
}
