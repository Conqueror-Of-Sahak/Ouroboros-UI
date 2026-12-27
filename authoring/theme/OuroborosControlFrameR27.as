// Same untouched pixels and uniformly scaled source rectangles as control_frame_r27.py.
class OuroborosControlFrameR27 {
 static function draw(target:Object,w:Number,h:Number):Void {
  var width:Number=Math.min(w,h*3.6),x0:Number=(w-width)*.5,s:Number=h/520;
  target.piece("ControlEndL",x0,0,192*s,h,192,520,s,false);
  target.piece("ControlEndR",x0+width-192*s,0,192*s,h,192,520,s,false);
  for(var bottom:Number=0;bottom<2;++bottom)for(var x:Number=x0+182*s;x<x0+width-182*s-.001;x+=926*s*1.4)
   target.piece(bottom?"ControlScrollB":"ControlScrollT",x,bottom?h-64*s:16*s,Math.min(926*s*1.4,x0+width-182*s-x),56*s,926,40,s*1.4,false);
 }
}
