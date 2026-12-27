// R62 Loading chrome. Existing MistMenu keeps the actual 3D model, record
// transforms, rotation, progress timeline, input and engine handoff. The three
// existing frame gates now own exact concept relief artwork.
class OuroborosLoadingLayout61 {
    static var SCALE:Number=720/941;
    static var FIT69:Number=.82;
    var owner:OuroborosTheme;
    var host:MovieClip;
    function OuroborosLoadingLayout61(theme:OuroborosTheme){owner=theme;host=theme.host;}
    static function placed(parent:MovieClip,depth:Number):MovieClip {
        var n:MovieClip=parent.getInstanceAtDepth(depth-16384);return OuroborosTheme.clip(n)?n:parent.getInstanceAtDepth(depth);
    }
    function R(x:Number,y:Number,w:Number,h:Number):Object{return{x:x*SCALE,y:y*SCALE,w:w*SCALE,h:h*SCALE};}
    function fit69(r:Object,source:Array,destination:Array):Object {
        return R(destination[0]+(r.x/SCALE-source[0])*FIT69,destination[1]+(r.y/SCALE-source[1])*FIT69,r.w/SCALE*FIT69,r.h/SCALE*FIT69);
    }
    function localBox(space:MovieClip,parent:MovieClip,box:Object):Object {
        var a:Object={x:box.x,y:box.y},z:Object={x:box.x+box.w,y:box.y+box.h};
        space.localToGlobal(a);parent.globalToLocal(a);space.localToGlobal(z);parent.globalToLocal(z);
        return{x:a.x,y:a.y,w:z.x-a.x,h:z.y-a.y};
    }
    function field(text:TextField,space:MovieClip,box:Object,sourceSize:Number,wrap:Boolean):Void {
        if(!OuroborosTheme.text(text))return;var r:Object=localBox(space,text._parent,box);
        var size:Number=sourceSize*SCALE*r.w/box.w;
        text.__crConceptFace63="Ouroboros System Reference";text.__crPoetry60=true;text.__crConceptFont62=size;text.__crConceptAlign62="left";text.__crStableSize=size;text._x=r.x;text._y=r.y;text._width=r.w;text._height=r.h;
        text.wordWrap=wrap;text.multiline=wrap;text.selectable=false;text.autoSize="none";text.textAutoSize="none";text.hscroll=0;
        var f:TextFormat=new TextFormat("Ouroboros System Reference",size,0xEEE3D0);f.leading=7*SCALE*r.w/box.w;text.setTextFormat(f);text.setNewTextFormat(f);
    }
    function frame(parent:MovieClip,space:MovieClip,box:Object,source:Array,holes:Array):MovieClip {
        if(!OuroborosTheme.clip(parent))return undefined;
        var state:Object=parent.__crConceptFrame62;
        if(state==undefined){
            var old:MovieClip=parent.__LoadingFrameArtR42;if(OuroborosTheme.clip(old))old._visible=false;
            var layer:MovieClip=parent.createEmptyMovieClip("__ConceptLoadingChrome62",parent.getNextHighestDepth());owner.live.passive(layer);
            var wells:Array=[],sample:Array=[820,714,700,150];
            if(source[0]==36){holes=OuroborosSystemGlyphs63.loadingLevel().concat([[88,93,309,24]]);wells=OuroborosSystemGlyphs63.loadingLevelWells().concat([[88,93,309,24]]);sample=[80,132,335,40];}
            else if(source[0]==1143){holes=OuroborosSystemGlyphs63.loadingLocation();wells=OuroborosSystemGlyphs63.loadingLocationWells();sample=[1200,124,350,40];}
            else {holes=OuroborosSystemGlyphs63.loadingTitle().concat(OuroborosSystemGlyphs63.loadingBody(),OuroborosSystemGlyphs63.loadingFooter());wells=OuroborosSystemGlyphs63.loadingTitleWells().concat(OuroborosSystemGlyphs63.loadingBodyWells(),OuroborosSystemGlyphs63.loadingFooterWells());}
            var shape:String=source[0]==36?"loadingLevel":source[0]==1143?"loadingLocation":"loadingLore";
            var liveHoles:Array=[source];wells=[]; // R73 shared silver replaces the complete old plate.
            var art:MovieClip=OuroborosMainLayout61.referencePlate(layer,"11_Loading",source,{x:0,y:0,w:source[2],h:source[3]},liveHoles,OuroborosSurfaceOutlines64.shapes(shape),wells,"11_Loading",sample);
            state={layer:layer,art:art,source:source};parent.__crConceptFrame62=state;
            // Existing frame-reveal code deliberately follows this owner.
            parent.__LoadingFrameArtR42=layer;
        }
        var r:Object=localBox(space,parent,box),s:Number=Math.min(r.w/source[2],r.h/source[3]);
        state.layer._x=r.x+(r.w-source[2]*s)/2;state.layer._y=r.y+(r.h-source[3]*s)/2;
        state.layer._xscale=state.layer._yscale=100*s;
        OuroborosWaterRestore70.loadingReceiver(parent,state.layer,source);
        if(parent.__LoadingFrameGateR42!=undefined)parent.__LoadingFrameGateR42.tick();
        return state.layer;
    }
    function level(menu:MovieClip):Void {
        var group:MovieClip=menu.LevelMeterRect;if(!OuroborosTheme.clip(group))return;
        var bar:MovieClip=group.LevelProgressBar;if(!OuroborosTheme.clip(bar))return;
        group._x=44*SCALE;group._y=48*SCALE;
        bar._x=(242.5-36)*SCALE*FIT69;bar._y=(105-48)*SCALE*FIT69;
        // One uniform scale retains the engine's complete 140-frame fill/mask
        // timeline and its percentage. No progress frame is replaced by art.
        var bs:Number=321*SCALE*FIT69/177;bar._xscale=bar._yscale=100*bs;
        var depths:Array=[2,6,8],baseline:Array=[-6.5,-6.7,-6.5];
        for(var i:Number=0;i<depths.length;++i){var p:MovieClip=placed(bar,depths[i]);if(OuroborosTheme.clip(p))p._y=baseline[i];}
        frame(placed(bar,1),menu,R(44,48,414*FIT69,76*FIT69),[36,48,414,76],[[169,54,153,31],[88,93,309,24]]);
        var number:TextField=group.LevelNumberLabel,label:TextField;if(!OuroborosTheme.text(number))return;
        for(var key:String in group)if(OuroborosTheme.text(group[key])&&group[key]!=number&&group[key]._parent==group){label=group[key];break;}
        if(!OuroborosTheme.text(label))return;
        var fields:Array=[label,number],widths:Array=[];
        for(var j:Number=0;j<fields.length;++j){
            field(fields[j],menu,fit69(R(72,53,338,35),[36,48],[44,48]),25,false);var f:TextFormat=fields[j].getTextFormat();f.align="left";fields[j].setTextFormat(f);
            var w:Number=fields[j].textWidth+4;if(!(w>0))w=fields[j]._width;widths.push(w);fields[j]._width=w;
        }
        label._x=((242.5-36)*SCALE*FIT69)-(widths[0]+10*SCALE+widths[1])/2;number._x=label._x+widths[0]+10*SCALE;
    }
    function location(menu:MovieClip):Void {
        var location:MovieClip=menu.LocationFader;if(!OuroborosTheme.clip(location))return;
        // Native Lock("TR") remains responsible for safe-area anchoring.
        var b:Object=R(-441,48,489*FIT69,69*FIT69);
        frame(location.background,location,b,[1143,47,489,69],[[1231,69,320,32]]);
        var text:TextField=location.textField;if(!OuroborosTheme.text(text))return;
        var tb:Object=fit69(R(-458,61,362,43),[-529,47],[-441,48]);field(text,location,tb,24,false);
        text.__crLoadingLocationBox61=tb;var f:TextFormat=text.getTextFormat();
        // Location labels are fitted text, never horizontally scrolling widgets.
        if(text.textWidth>text._width-6){f.size=Math.max(12,Number(f.size)*(text._width-6)/text.textWidth);text.__crConceptFont62=f.size;text.__crStableSize=f.size;}f.align="center";text.__crConceptAlign62="center";text.setTextFormat(f);text.setNewTextFormat(f);
    }
    function copy(parent:MovieClip,id:String):TextField {
        if(!OuroborosTheme.text(parent[id])){parent.createTextField(id,parent.getNextHighestDepth(),0,0,1,1);parent[id].selectable=false;}
        return parent[id];
    }
    function scrollInput(menu:MovieClip,body:TextField):Void {
        menu.__ConceptLoreBody62=body;
        if(menu.__ConceptLoreInput62 || typeof(menu.handleInput)!="function")return;
        menu.__ConceptLoreInput62=true;var original:Function=menu.handleInput;
        menu.handleInput=function(event,path){
            var text:TextField=this.__ConceptLoreBody62;
            var nav:String=String(event.navEquivalent).toLowerCase();
            var delta:Number=nav=="up"||event.code==38?-1:nav=="down"||event.code==40?1:0;
            if(delta!=0&&text!=undefined&&text.maxscroll>1){if(event.value!="keyUp")text.scroll=Math.max(1,Math.min(text.maxscroll,text.scroll+delta));return true;}
            return original.apply(this,arguments);
        };
    }
    function lore(menu:MovieClip):Void {
        if(!OuroborosTheme.clip(menu.LoadingTextFader))return;
        var tip:MovieClip=menu.LoadingTextFader.LoadingText;if(!OuroborosTheme.clip(tip)||!OuroborosTheme.text(tip.textField))return;
        // The lore owner is intentionally frame/material free. Retire only its
        // decorative timeline; text and previous/next controls remain native.
        var oldLore:MovieClip=placed(menu,11);if(OuroborosTheme.clip(oldLore)){oldLore._visible=false;if(oldLore.__ConceptLoadingChrome62!=undefined)oldLore.__ConceptLoadingChrome62._visible=false;}
        var original:TextField=tip.textField,title:TextField=copy(tip,"__ConceptLoreTitle62"),body:TextField=copy(tip,"__ConceptLoreBody62");
        var raw:String=String(original.text);if(tip.__ConceptLoreText62!=raw){
            tip.__ConceptLoreText62=raw;var split:Number=raw.indexOf("\n");if(split<0)split=raw.indexOf("\r");
            title.text=split>=0?raw.substr(0,split):"";body.text=split>=0?raw.substr(split+1):raw;body.scroll=1;
        }
        original._visible=false;title._visible=title.text.length>0;body._visible=true;
        field(title,menu,R(914,506,660,44),32,true);title.textAutoSize="shrink";var tf:TextFormat=title.getTextFormat();tf.align="left";title.__crConceptAlign62="left";title.setTextFormat(tf);
        field(body,menu,title.text.length>0?R(914,566,660,180):R(914,506,660,240),24,true);
        scrollInput(menu,body);
        var controls:Array=[tip.prevButton,tip.nextButton];
        for(var i:Number=0;i<controls.length;++i){
            var key:MovieClip=controls[i];if(!OuroborosTheme.clip(key))continue;key.__crInputGlyph=true;
            if(key.__crLoadingPrompt61==undefined||key.__crLoadingPrompt61.frame!=key._currentframe){var bb:Object=key.getBounds(tip);key.__crLoadingPrompt61={x:bb.xMin-key._x,y:bb.yMin-key._y,w:bb.xMax-bb.xMin,h:bb.yMax-bb.yMin,frame:key._currentframe};}
            var glyph:Object=key.__crLoadingPrompt61,point:Object={x:(i?1574:914)*SCALE,y:766*SCALE};menu.localToGlobal(point);tip.globalToLocal(point);
            key._x=point.x-(i?glyph.w:0)-glyph.x;key._y=point.y-glyph.y;
        }
    }
    function spinner(menu:MovieClip):Void {
        var indicator:MovieClip=menu.CrimsonRelicSpinner;if(!OuroborosTheme.clip(indicator))return;
        var ring:MovieClip=indicator.__ConceptRing62;
        if(!OuroborosTheme.clip(ring)){
            ring=indicator.createEmptyMovieClip("__ConceptRing62",indicator.getNextHighestDepth());owner.live.passive(ring);ring.__OuroborosConcept62=true;
            var outer:Array=[],inner:Array=[];
            for(var i:Number=0;i<48;++i){var a:Number=i*Math.PI/24;outer.push([1594.5+26.5*Math.cos(a),860.5+26.5*Math.sin(a)]);inner.push([1594.5+21.2*Math.cos(a),860.5+21.2*Math.sin(a)]);}
            ring.__chrome=OuroborosConceptArt62.attach(ring,"11_Loading",[1566,832,57,57],{x:-28.5,y:-28.5,w:57,h:57},[inner],[outer]);
        }
        var r:Object=localBox(menu,indicator._parent,R(1566,832,57,57));
        indicator._x=r.x+r.w/2;indicator._y=r.y+r.h/2;indicator._xscale=indicator._yscale=100*Math.min(r.w,r.h)/57;
        // The native 360-frame clock remains the animation owner. No new
        // timer, delay, progress estimate or loading handoff is introduced.
        ring._rotation=360*(Math.max(1,indicator._currentframe)-1)/Math.max(1,indicator._totalframes);
        if(ring.__chrome.__ready)for(var key:String in indicator){var child=indicator[key];if(OuroborosTheme.clip(child)&&child._parent==indicator&&child!=ring)child._visible=false;}
    }
    function tick():Void {
        if(owner.kind.indexOf("loadingmenu")<0)return;
        var menu:MovieClip=OuroborosTheme.clip(host.Menu_mc)?host.Menu_mc:host;level(menu);location(menu);lore(menu);spinner(menu);
    }
}
