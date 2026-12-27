// Passive geometry fitted after the native loader supplies its actual bounds.
// Every bitmap has one global scale; long runs repeat and the last run clips.
class OuroborosFittedArt {
    var mc:MovieClip;
    var layer:MovieClip;
    var surface:MovieClip;
    var mode:String;
    var filled:Boolean;
    var key:String;
    var sx:Number;
    var sy:Number;
    var depth:Number;
    var progress:Number;
    var meterW:Number;
    var meterH:Number;
    var meterMask:MovieClip;
    function OuroborosFittedArt(target:MovieClip,kind:String,background:Boolean) {
        mc=target;mode=kind;filled=background;key="";progress=0;mc.__OuroborosStableArt=true;
        var self:OuroborosFittedArt=this;
        mc.__OuroborosFitArtwork=function(w:Number,h:Number):Void {self.fit(w,h);};
        if(mode=="level")mc.__OuroborosSetMeter=function(value:Number):Void {
            var n:Number=Math.max(0,Math.min(value,100));
            if(n!=self.progress){self.progress=n;self.meterProgress();}
        };
    }
    function piece(name:String,x:Number,y:Number,w:Number,h:Number,iw:Number,ih:Number,s:Number,mirror:Boolean):Void {
        if(!(w>0 && h>0 && s>0))return;
        var shell:MovieClip=layer.createEmptyMovieClip("part"+depth,depth++);
        shell._x=x/sx;shell._y=y/sy;shell.hitTestDisable=true;
        var art:MovieClip=shell.attachMovie(name,"image",1);
        art._xscale=(mirror?-1:1)*s/sx*100;art._yscale=s/sy*100;
        if(mirror)art._x=w/sx;
        art.hitTestDisable=true;
        if(w<iw*s-.001 || h<ih*s-.001) {
            var mask:MovieClip=shell.createEmptyMovieClip("clip",2);
            mask.beginFill(0xFFFFFF,100);mask.moveTo(0,0);mask.lineTo(w/sx,0);
            mask.lineTo(w/sx,h/sy);mask.lineTo(0,h/sy);mask.lineTo(0,0);mask.endFill();
            mask.hitTestDisable=true;art.setMask(mask);
        }
    }
    function backdrop(x:Number,y:Number,w:Number,h:Number):Void {
        if(!filled)return;
        if(surface==undefined) {
            surface=mc.createEmptyMovieClip("background52",1);surface.hitTestDisable=true;
            surface.attachMovie("Surface","Image",1).hitTestDisable=true;
            surface.createEmptyMovieClip("clip",2).hitTestDisable=true;
            surface.Image.setMask(surface.clip);
        }
        var mask:MovieClip=surface.clip;
        mask.clear();mask.beginFill(0xFFFFFF,100);mask.moveTo(x/sx,y/sy);
        mask.lineTo((x+w)/sx,y/sy);mask.lineTo((x+w)/sx,(y+h)/sy);
        mask.lineTo(x/sx,(y+h)/sy);mask.lineTo(x/sx,y/sy);mask.endFill();
        if(typeof(_root.__OuroborosFitSurface)=="function")
            _root.__OuroborosFitSurface(surface,x/sx,y/sy,w/sx,h/sy,1111,1416,mode=="plaque" || mc.__OuroborosPlainBacking==true?0:1);
    }
    function fit(nw:Number,nh:Number):Void {
        if(mode=="book")mc._alpha=_root.__OuroborosSurfaceAlpha==undefined?90:Math.max(70,Math.min(90,_root.__OuroborosSurfaceAlpha));
        var o:Object={x:0,y:0},a:Object={x:1,y:0},b:Object={x:0,y:1};
        mc.localToGlobal(o);mc.localToGlobal(a);mc.localToGlobal(b);
        sx=Math.sqrt((a.x-o.x)*(a.x-o.x)+(a.y-o.y)*(a.y-o.y));
        sy=Math.sqrt((b.x-o.x)*(b.x-o.x)+(b.y-o.y)*(b.y-o.y));
        if(!(sx>0 && sy>0 && nw>0 && nh>0))return;
        var next:String=nw+":"+nh+":"+sx+":"+sy;if(key==next)return;key=next;
        if(layer!=undefined)layer.removeMovieClip();
        layer=mc.createEmptyMovieClip("perimeter52",100);layer.hitTestDisable=true;
        layer.enabled=false;layer.tabEnabled=false;depth=1;
        if(mode!="book" && mode!="leaf" && mode!="quest"){
            layer.__OuroborosMetalR28=true;
            if(typeof(_root.__OuroborosRegisterMetalR28)=="function")_root.__OuroborosRegisterMetalR28(layer);
        }
        var w:Number=nw*sx,h:Number=nh*sy;
        if(mode=="housing")housing(w,h);
        else if(mode=="book")book(w,h);
        else if(mode=="plaque")plaque(w,h);
        else if(mode=="quest")quest(w,h);
        else if(mode=="level")level(w,h);
        else if(mode=="vrail")rail(w,h,true);
        else if(mode=="spine") {
            var s:Number=w/252,step:Number=351*s;
            for(var side:Number=0;side<2;++side)
                for(var y:Number=0;y<h-.001;y+=step)
                    piece("HousingSide",side*w*.5,y,w*.5,Math.min(step,h-y),126,351,s,side==1);
        }
        else if(mode=="leaf") {
            var s:Number=Math.min(w/745,h/400)*.5;
            piece("Leaf",(w-745*s)*.5,(h-400*s)*.5,745*s,400*s,745,400,s,false);
        } else rail(w,h,false);
    }
    function housing(w:Number,h:Number):Void {
        var d:Number=40*OuroborosFrameR25.scale(w,h,29.45)*.8;
        backdrop(d,d,w-2*d,h-2*d);
        OuroborosFrameR25.draw(this,w,h,29.45,"Panel");
    }
    function book(w:Number,h:Number):Void {
        // Only the original leather interior; the external frame owns the edge.
        var grain:Number=.5,stepX:Number=911*grain,stepY:Number=1216*grain;
        for(var y:Number=0;y<h-.001;y+=stepY)
            for(var x:Number=0;x<w-.001;x+=stepX)
                piece("Book11",x,y,Math.min(stepX,w-x),Math.min(stepY,h-y),911,1216,grain,false);
        mc._alpha=_root.__OuroborosSurfaceAlpha==undefined?90:Math.max(70,Math.min(90,_root.__OuroborosSurfaceAlpha));
    }
    function plaque(w:Number,h:Number):Void {
        var width:Number=Math.min(w,h*3.6),x:Number=(w-width)*.5,s:Number=h/520;
        backdrop(x+90*s,52*s,width-180*s,h-104*s);
        OuroborosControlFrameR27.draw(this,w,h);
    }
    function quest(w:Number,h:Number):Void {
        // Match quest_sides_r27.py. Keep the original emblems as separate content.
        backdrop(0,0,w,h);
        var s:Number=OuroborosFrameR25.scale(w,h,16),t:Number=40*s,d:Number=48*s;
        for(var right:Number=0;right<2;++right) {
            var side:String=right?"R":"L",x:Number=right?w-t:0;
            piece("QuestT"+side,x,0,t,d,40,48,s,false);
            piece("QuestB"+side,x,h-d,t,d,40,48,s,false);
            for(var y:Number=d;y<h-d-.001;y+=1240*s)
                piece("Quest"+side,x,y,t,Math.min(1240*s,h-d-y),40,1240,s,false);
        }
    }
    function rail(w:Number,h:Number,vertical:Boolean):Void {
        var length:Number=vertical?h:w,t:Number=Math.min((vertical?w:h)*.5,10),s:Number=t/52,step:Number=814*s;
        if(vertical) {
            layer._rotation=90;layer._x=w/sx;
            // Rotation exchanges parent axes. Compensate each bitmap axis.
            var swap:Number=sx;sx=sy;sy=swap;
        }
        for(var x:Number=0;x<length-.001;x+=step)
            piece("Vine",x,((vertical?w:h)-t)*.5,Math.min(step,length-x),t,814,52,s,false);
    }
    function rectangle(target:MovieClip,x:Number,y:Number,w:Number,h:Number,colour:Number,alpha:Number):Void {
        target.beginFill(colour,alpha);target.moveTo(x/sx,y/sy);target.lineTo((x+w)/sx,y/sy);
        target.lineTo((x+w)/sx,(y+h)/sy);target.lineTo(x/sx,(y+h)/sy);target.lineTo(x/sx,y/sy);target.endFill();
    }
    function meterProgress():Void {
        if(meterMask==undefined)return;
        var t:Number=Math.min(meterH*.2,meterW*.11),edge:Number=t*2;
        meterMask.clear();rectangle(meterMask,edge,t,Math.max(0,meterW-2*edge)*progress/100,meterH-2*t,0xFFFFFF,100);
    }
    function level(w:Number,h:Number):Void {
        var d:Number=Math.min(11.55,Math.min(w,h)/3),s:Number=d/120;
        var u:Array=[0,120,1927,2047],v:Array=[0,120,362,482];
        var xx:Array=[0,d,w-d,w],yy:Array=[0,d,h-d,h];
        for(var row:Number=0;row<3;++row)for(var col:Number=0;col<3;++col) {
            if(row==1 && col==1)continue;
            var iw:Number=u[col+1]-u[col],ih:Number=v[row+1]-v[row];
            for(var y:Number=yy[row];y<yy[row+1]-.001;y+=ih*s)
                for(var x:Number=xx[col];x<xx[col+1]-.001;x+=iw*s)
                    piece("Legacy"+row+col,x,y,Math.min(iw*s,xx[col+1]-x),Math.min(ih*s,yy[row+1]-y),iw,ih,s,false);
        }
        var r:Number=Math.min(h*.2,w*.11),edge:Number=r*2,rs:Number=r/52;
        for(var side:Number=0;side<2;++side)
            for(var x:Number=edge;x<w-edge-.001;x+=814*rs)
                piece("Vine",x,side?h-r:0,Math.min(814*rs,w-edge-x),r,814,52,rs,false);
        var ls:Number=edge/400,lh:Number=745*ls;
        for(var side:Number=0;side<2;++side) {
            var terminal:MovieClip=layer.createEmptyMovieClip("terminal"+side,depth++);
            terminal._x=(side?w:0)/sx;terminal._y=(h*.5+(side?-1:1)*lh*.5)/sy;
            var leaf:MovieClip=terminal.attachMovie("Leaf","image",1);
            leaf._rotation=side?90:-90;leaf._xscale=ls/sy*100;leaf._yscale=ls/sx*100;
            terminal.hitTestDisable=true;leaf.hitTestDisable=true;
        }
        // The game still supplies progress. A mask reveals fixed-size grain;
        // neither the fill texture nor the perimeter scales with the percent.
        meterW=w;meterH=h;
        if(mc.track52!=undefined)mc.track52.removeMovieClip();
        if(mc.fill52!=undefined)mc.fill52.removeMovieClip();
        var track:MovieClip=mc.createEmptyMovieClip("track52",2);
        var fill:MovieClip=mc.createEmptyMovieClip("fill52",3);
        track.hitTestDisable=true;fill.hitTestDisable=true;
        var cw:Number=Math.max(0,w-2*edge),ch:Number=h-2*r;
        rectangle(track,edge,r,cw,ch,0x050B12,100);
        rectangle(fill,edge,r,cw,ch,0xB1D4EA,100);
        // The neutral HUD energy image keeps one uniform scale and one crop.
        // It never repeats or changes UVs when the game changes the XP value.
        var grain:MovieClip=fill.attachMovie("Energy","grain",1);
        grain.hitTestDisable=true;
        var gs:Number=Math.max(cw/1600,ch/1600);
        grain._x=(edge+(cw-1600*gs)*.5)/sx;
        grain._y=(r+(ch-1600*gs)*.5)/sy;
        grain._xscale=gs/sx*100;grain._yscale=gs/sy*100;
        var colour:Color=new Color(grain);
        colour.setTransform({ra:69.411765,ga:83.137255,ba:91.764706,aa:100,rb:0,gb:0,bb:0,ab:0});
        var lens:MovieClip=fill.createEmptyMovieClip("glass",2);lens.hitTestDisable=true;
        lens.beginGradientFill("linear",[0x040D18,0xE1F4FF,0xF5FBFF,0xEBF6FF,0x020710,0x020710],
            [74.509804,43.137255,56.862745,0,0,66.666667],[0,31,56,89,184,255],
            {matrixType:"box",x:edge/sx,y:r/sy,w:cw/sx,h:ch/sy,r:Math.PI/2});
        lens.moveTo(edge/sx,r/sy);lens.lineTo((edge+cw)/sx,r/sy);
        lens.lineTo((edge+cw)/sx,(r+ch)/sy);lens.lineTo(edge/sx,(r+ch)/sy);
        lens.lineTo(edge/sx,r/sy);lens.endFill();
        meterMask=mc.createEmptyMovieClip("fillMask52",4);meterMask.hitTestDisable=true;
        fill.setMask(meterMask);meterProgress();
    }
}
