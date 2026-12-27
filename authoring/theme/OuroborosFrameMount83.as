// Keep banner caps attached to the visible top rail, not the PNG canvas edge.
class OuroborosFrameMount83 {
 static function banner(r:Array):Array {
  var frame:Array=OuroborosSharedMenuLayout79.Outer;
  var a:Object=OuroborosArtMetadata82.info("menu-frame"),b:Object=OuroborosArtMetadata82.info("banner");
  var s:Number=Math.min(frame[2]/a.optical[2],frame[3]/a.optical[3]);
  var t:Number=Math.min(r[2]/b.optical[2],r[3]/b.optical[3]);
  var top:Number=frame[1]+(frame[3]-a.optical[3]*s)/2;
  return [r[0],top+4-(r[3]-b.optical[3]*t)/2,r[2],r[3]];
 }
}
