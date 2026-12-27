// Passive foreground metal response. Never tints the wallpaper, fills or text.
class OuroborosSurfaceLightR28 {
    var owner:OuroborosTheme;
    var entries:Array;
    var started:Number;
    var last:Number;
    var enabled:Boolean;
    function OuroborosSurfaceLightR28(theme:OuroborosTheme) {
        owner=theme;entries=[];started=getTimer();last=-1;
        var kind:String=owner.kind.toLowerCase();
        enabled=false; // R37 caustics replace the old canopy/glint clock.
    }
    function register(node:MovieClip):Void {
        if(!enabled || !OuroborosTheme.clip(node) || node.__crLightOwnerR28==owner.driver)return;
        node.__crLightOwnerR28=owner.driver;
        var color:Color=new Color(node);
        entries.push({node:node,color:color,base:color.getTransform()});
    }
    static function field(index:Number,m:Array,x:Number,y:Number):Number {
        var dx:Number=x-m[4],dy:Number=y-m[5],det:Number=m[0]*m[3]-m[1]*m[2];
        var px:Number=Math.max(0,Math.min(63,((m[3]*dx-m[2]*dy)/det+1024)/32-.5));
        var py:Number=Math.max(0,Math.min(43,((-m[1]*dx+m[0]*dy)/det+704)/32-.5));
        var ix:Number=Math.min(62,Math.floor(px)),iy:Number=Math.min(42,Math.floor(py));
        var fx:Number=px-ix,fy:Number=py-iy,at:Number=iy*64+ix;
        var data:String=OuroborosSurfaceLightDataR28.fields[index];
        var a:Number=parseInt(data.substr(at*2,2),16),b:Number=parseInt(data.substr((at+1)*2,2),16);
        var c:Number=parseInt(data.substr((at+64)*2,2),16),d:Number=parseInt(data.substr((at+65)*2,2),16);
        return ((a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy)/255;
    }
    static function matrix(x:Number,y:Number,angle:Number):Array {
        var c:Number=Math.cos(angle),s:Number=Math.sin(angle);return [c,s,-s,c,x,y];
    }
    static function gain(ms:Number,x:Number,y:Number):Number {
        var w:Number=2*Math.PI*(ms%12000)/12000;
        var a:Array=matrix(760+140*Math.sin(w)+25*Math.sin(3*w),280+60*Math.cos(w),Math.PI/180*2.5*Math.sin(w+.3));
        var b:Array=matrix(520+105*Math.sin(w+.8)+20*Math.sin(3*w+1),360+50*Math.cos(2*w+.4),Math.PI/180*2*Math.sin(w+1.2));
        var sun:Number=field(0,a,x,y)*field(1,b,x,y);
        var leaves:Array=OuroborosSurfaceLightDataR28.leaves,stops:Array=OuroborosSurfaceLightDataR28.stops;
        for(var i:Number=0;i<leaves.length;++i){
            var leaf:Object=leaves[i],wind:Number=Math.sin(3*w+leaf.phase)+.35*Math.sin(5*w+leaf.phase*.7);
            var dx:Number=x-leaf.x-leaf.wind*wind,dy:Number=y-leaf.y-leaf.wind*.37*Math.cos(3*w+leaf.phase);
            var angle:Number=leaf.angle+.16*Math.sin(3*w+leaf.phase),c:Number=Math.cos(angle),s:Number=Math.sin(angle);
            var u:Number=(c*dx+s*dy)/leaf.rx,v:Number=(-s*dx+c*dy)/leaf.ry,d:Number=Math.sqrt(u*u+v*v)*255;
            if(d>=255)continue;
            for(var j:Number=1;j<stops.length;++j)if(d<=stops[j][0]){
                var shadow:Number=stops[j-1][1]+(stops[j][1]-stops[j-1][1])*(d-stops[j-1][0])/(stops[j][0]-stops[j-1][0]);
                sun*=1-.88*shadow;break;
            }
        }
        var cx:Number=(x-640)/460,cy:Number=(y-360)/280;
        var centre:Number=1+.35*Math.exp(-(cx*cx+cy*cy));
        var glint:Number=Math.pow(Math.max(0,Math.cos(4*w+x*.013+y*.009)),8);
        sun=Math.sqrt(sun);
        return Math.min(1.65,.94+.08*(centre-1)/.35+.48*sun+.36*centre*sun*glint);
    }
    function tick():Void {
        if(!enabled || owner.host._visible==false)return;
        var time:Number=getTimer()-started;
        if(typeof(owner.host.__OuroborosLightTimeR28)=="number")time=Number(owner.host.__OuroborosLightTimeR28);
        var frame:Number=Math.floor(time*15/1000);if(frame==last)return;last=frame;
        for(var i:Number=entries.length-1;i>=0;--i){
            var e:Object=entries[i],n:MovieClip=e.node;
            if(!OuroborosTheme.clip(n) || n._parent==undefined){entries.splice(i,1);continue;}
            if(n._visible==false)continue;
            var bounds:Object=n.getBounds(owner.host);
            var g:Number=gain(time,(bounds.xMin+bounds.xMax)*.5,(bounds.yMin+bounds.yMax)*.5),b:Object=e.base;
            e.color.setTransform({ra:b.ra*g,ga:b.ga*g,ba:b.ba*g,aa:b.aa,rb:b.rb,gb:b.gb,bb:b.bb,ab:b.ab});
        }
    }
}
