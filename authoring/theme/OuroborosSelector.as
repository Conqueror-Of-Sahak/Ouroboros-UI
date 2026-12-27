// Passive, event-fitted selection art. Native controls retain all input.
class OuroborosSelector {
    var mc:MovieClip;
    var key:String;
    var layer:MovieClip;
    var depth:Number;
    var sx:Number;
    var sy:Number;
    function OuroborosSelector(target:MovieClip) {
        mc=target;key="";
        var self:OuroborosSelector=this;
        mc.__OuroborosFitSelector=function():Void {self.fit();};
        fit();
    }
    function piece(name:String,x:Number,y:Number,w:Number,h:Number,iw:Number,ih:Number,s:Number):Void {
        var shell:MovieClip=layer.createEmptyMovieClip("part"+depth,depth++);
        shell._x=x/sx;shell._y=y/sy;shell.hitTestDisable=true;
        var exportName:String=name.substr(0,7)=="Control"?name:(mc.__OuroborosQuietBorder==true?"Book":"Control")+name;
        var art:MovieClip=shell.attachMovie(exportName,"image",1);
        art._xscale=s/sx*100;art._yscale=s/sy*100;art.hitTestDisable=true;
        if(w<iw*s-.001 || h<ih*s-.001) {
            var mask:MovieClip=shell.createEmptyMovieClip("clip",2);
            mask.beginFill(0xFFFFFF,100);mask.moveTo(0,0);mask.lineTo(w/sx,0);
            mask.lineTo(w/sx,h/sy);mask.lineTo(0,h/sy);mask.lineTo(0,0);mask.endFill();
            mask.hitTestDisable=true;art.setMask(mask);
        }
    }
    function fit():Void {
        var o:Object={x:0,y:0},a:Object={x:1,y:0},b:Object={x:0,y:1};
        mc.localToGlobal(o);mc.localToGlobal(a);mc.localToGlobal(b);
        sx=Math.sqrt((a.x-o.x)*(a.x-o.x)+(a.y-o.y)*(a.y-o.y));
        sy=Math.sqrt((b.x-o.x)*(b.x-o.x)+(b.y-o.y)*(b.y-o.y));
        if(!(sx>0 && sy>0))return;
        var button:Boolean=mc.__OuroborosButtonOutline==true;
        var next:String=String(sx)+":"+String(sy)+":"+button;if(key==next)return;key=next;
        if(layer!=undefined)layer.removeMovieClip();
        layer=mc.createEmptyMovieClip("border",100);layer.hitTestDisable=true;
        layer.enabled=false;layer.tabEnabled=false;depth=1;
        // R22: native-size control carving. The rim has its own thin budget;
        // the corner is not squeezed into the text's top/bottom padding.
        var w:Number=324*sx,h:Number=32*sy;
        if(mc.__OuroborosQuietBorder==true) {
            var colour:Color=new Color(layer);colour.setTransform({ra:140,ga:140,ba:140,aa:100,rb:0,gb:0,bb:0,ab:0});
            var d:Number=Math.min(7,Math.min(w*.22,h*.22)),s:Number=d/100;
            piece("TL",0,0,d,d,100,100,s);piece("TR",w-d,0,d,d,100,100,s);
            piece("BL",0,h-d,d,d,100,100,s);piece("BR",w-d,h-d,d,d,100,100,s);
            for(var x:Number=d;x<w-d-.001;x+=911*s){var n:Number=Math.min(911*s,w-d-x);piece("T",x,0,n,d,911,100,s);piece("B",x,h-d,n,d,911,100,s);}
            for(var y:Number=d;y<h-d-.001;y+=1216*s){var n:Number=Math.min(1216*s,h-d-y);piece("L",0,y,d,n,100,1216,s);piece("R",w-d,y,d,n,100,1216,s);}
            return;
        }
        var cap:Number=button?Math.min(w/800,h/200)*83.09859155:16;
        OuroborosFrameR25.draw(this,w,h,cap,"Control");
    }
}
