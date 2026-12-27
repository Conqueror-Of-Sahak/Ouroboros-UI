// Passive, text-free highlights on the actual authored metal relief.
// Tile alpha comes from the caustic irradiance at the tile's world position.
import flash.filters.GlowFilter;
class OuroborosFrameLight39 {
    var host:MovieClip;
    var tiles:Array;
    var last:Number;
    var tint:Number;
    function OuroborosFrameLight39(mc:MovieClip) {
        host=mc;host.enabled=false;host.tabEnabled=false;host.hitTestDisable=true;
        tiles=[];last=-1;tint=-1;
        for(var key:String in host){var tile=host[key];if(typeof(tile)=="movieclip" && key.indexOf("Tile")==0){tile.enabled=false;tile.tabEnabled=false;tile.hitTestDisable=true;tile.blendMode="screen";tiles.push(tile);}}
        var self:OuroborosFrameLight39=this;host.onEnterFrame=function():Void{self.tick();};tick();
    }
    function tick():Void {
        var n=host;for(var j:Number=0;n!=undefined && j<24;++j){if(n._visible==false || n._alpha<=0)return;n=n._parent;}
        var s:Object=OuroborosWaterClock39.state();if(s.owner==undefined)return;
        var f:Number=Math.floor(s.elapsed/50);if(last==f)return;last=f;
        var crimson:Boolean=((s.colour>>16)&255)>((s.colour>>8)&255)*2;
        var colour:Number=crimson?0xFF6C7F:s.colour==0xEFF3F9?0xF5F8FB:0xE8F5FF;
        for(var i:Number=0;i<tiles.length;++i){var t:MovieClip=tiles[i];
            if(tint!=colour){var c:Color=new Color(t);c.setRGB(colour);t.filters=[new GlowFilter(colour,.70,5,5,1.4,1,false,false)];}
            var b:Object=t.getBounds(t),p:Object={x:(b.xMin+b.xMax)/2,y:(b.yMin+b.yMax)/2};t.localToGlobal(p);s.owner.globalToLocal(p);
            // A small polished facet concentrates light more strongly than leather.
            t._alpha=Math.min(95,Math.pow(Math.max(0,OuroborosWaterClock39.sample(p.x/1280,p.y/720)-.018)*3.8,1.2)*100);
        }
        tint=colour;
    }
    static function main(mc:MovieClip):Void {mc.__OuroborosFrameLight39=new OuroborosFrameLight39(mc);}
}
