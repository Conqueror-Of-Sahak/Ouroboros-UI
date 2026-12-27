// Stable API; R82 independently authored whole-image libraries.
class OuroborosOriginal81 {
 static var Keys:Array=["main","college","companions","thieves","brotherhood","daedric","civilwar","dawnguard","dragonborn","side"];
 static function paint(parent:MovieClip,key:String,r:Array):MovieClip {
   var a:Object=OuroborosArtMetadata82.info(key);if(parent==undefined||a==undefined||a.movie==undefined||r==undefined||!(r[2]>0&&r[3]>0))return undefined;
  var depth:Number=parent.getNextHighestDepth();
  var holder:MovieClip=parent.createEmptyMovieClip("Original82_"+depth,depth);
  OuroborosConceptArt62.passive(holder);holder._x=r[0];holder._y=r[1];holder.__artKey82=key;
  var lib:MovieClip=holder.createEmptyMovieClip("Library82",1),loader:MovieClipLoader=new MovieClipLoader(),listener:Object={};
  holder.__loader82=loader;holder.__listener82=listener;
  listener.onLoadInit=function(target:MovieClip):Void {
   if(holder.Library82!=target||holder.__artKey82!=key)return;
   var art:MovieClip=target.attachMovie("Original82","Image82",1),b:Array=a.optical,s:Number=Math.min(r[2]/b[2],r[3]/b[3]);
   if(art==undefined){holder.__failed82=true;return;}
   OuroborosConceptArt62.passive(art);art._x=(r[2]-b[2]*s)*(a.alignX=="end"?1:.5)-b[0]*s;art._y=(r[3]-b[3]*s)/2-b[1]*s;art._xscale=art._yscale=s*100;holder.__ready82=true;
  };
  listener.onLoadError=function():Void {holder.__failed82=true;};
   loader.addListener(listener);loader.loadClip("Ouroboros/"+a.movie,lib);return holder;
 }
 static function quest(parent:MovieClip,family:Number,r:Object):MovieClip {
  return paint(parent,"quest-"+Keys[family],[r.x,r.y,r.w,r.h]);
 }
}
