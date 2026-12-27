// R77: compatibility adapter for existing loading timelines. No vapor or masks.
class OuroborosLoadingFrameFogR43 {
 var target:MovieClip;
 function OuroborosLoadingFrameFogR43(clip:MovieClip,visibleEdge:Boolean) {target=clip;}
 function clear():Void {target.setMask(null);target._alpha=100;}
 function apply(progress:Number,b:Object):Void {clear();}
}
