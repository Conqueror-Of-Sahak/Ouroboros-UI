// Presentation only. Native lists, hit targets, focus and callbacks remain
// the input owners. Mouse observation never cancels or forwards an event.
class OuroborosEngravedLabels {
    var owner:OuroborosTheme;
    var entries:Array;
    var mouseListener:Object;
    var mousePulse:Number;
    var main:OuroborosMainMenu;

    function OuroborosEngravedLabels(theme:OuroborosTheme) {
        owner=theme;entries=[];mousePulse=-10000;main=new OuroborosMainMenu(theme);
        var self:OuroborosEngravedLabels=this;
        mouseListener={};
        mouseListener.onMouseDown=function():Void { self.mousePulse=getTimer(); };
        Mouse.addListener(mouseListener);
        theme.driver.onUnload=function():Void { Mouse.removeListener(self.mouseListener); };
    }

    function register(node:MovieClip,key:String):Void {
        if(!OuroborosTheme.clip(node) || node.__crEngravedOwner==owner.driver)return;
        var field:TextField=OuroborosTheme.text(node.textField)?node.textField:node.label;
        if(!OuroborosTheme.text(field))return;
        var b:Object=owner.fieldBox(field,node);
        if(!(b.w>0 && b.h>0))return;
        if(owner.journal()) {
            owner.loadArt(node,"__OuroborosReferenceTab37","reference_tab_r37",
                {x:b.x-12,y:b.y-6,w:b.w+24,h:b.h+12,nativeW:180,nativeH:44},true);
            node.__OuroborosPersistentNav=true;node.__OuroborosTransientControl=true;
            node.__crEngravedOwner=owner.driver;owner.font(field,20);return;
        }
        // Other tabs use the same fitted frame and retain their live,
        // localized label. No old raster lettering can replace the new face.
        owner.loadArt(node,"__OuroborosReferenceTab37","reference_tab_r37",
            {x:b.x-8,y:b.y-5,w:b.w+16,h:b.h+10,nativeW:180,nativeH:44},true);
        node.__crEngravedOwner=owner.driver;node.__OuroborosPersistentNav=true;node.__OuroborosTransientControl=true;
        field.__crBakedLabel=false;owner.font(field,20);
    }

    function mainMenu():Void {
        if(owner.kind.indexOf("startmenu")<0)return;
        var menu:MovieClip=owner.host.Menu_mc;
        if(!OuroborosTheme.clip(menu))menu=owner.host;
        var plates:MovieClip=menu.MainRowBackground_mc;
        var list=menu.MainList;
        if(list==undefined && menu.MainListHolder!=undefined)list=menu.MainListHolder.List_mc;
        if(!OuroborosTheme.clip(plates) || list==undefined)return;
        var keys:Array=["continue","new_game","load","quit"];
        for(var i:Number=0;i<4;++i) {
            var node:MovieClip=plates["__OuroborosPlate"+keys[i]];
            var control:MovieClip=list["Entry"+i];
            if(!OuroborosTheme.clip(node) || !OuroborosTheme.clip(control) || node.__crEngravedOwner==owner.driver)continue;
            // The native entry remains the input owner. Its visible text is
            // the live portal label created by MainMenu, so loading the old
            // engraved bitmap here only wastes memory and risks a first-
            // frame flash. Keep a passive state holder for the focus observer.
            var holder:MovieClip=node.createEmptyMovieClip("__OuroborosEngraved",node.getNextHighestDepth());
            owner.live.passive(holder);
            holder.__crBox={x:8.4,y:0,w:111.2,h:128,nativeW:800,nativeH:200};
            holder.__crLoaded=true;
            var art:MovieClip=holder.createEmptyMovieClip("art",1);
            art.createEmptyMovieClip("Idle",1);art.createEmptyMovieClip("Pressed",2);art.createEmptyMovieClip("Glow",3);
            node._alpha=0;
            node.__crEngravedOwner=owner.driver;node.__OuroborosPersistentNav=true;node.__OuroborosTransientControl=true;
            if(control.__crMainSize59==undefined) {
                // Resize the real native hit target with its visible plate.
                var before:Object=node.getBounds(control._parent);
                var cx:Number=(before.xMin+before.xMax)*.5,cy:Number=(before.yMin+before.yMax)*.5;
                control._xscale*=.65;control._yscale*=.65;
                var after:Object=control.getBounds(control._parent);
                control._x+=cx-(after.xMin+after.xMax)*.5;
                control._y+=cy-(after.yMin+after.yMax)*.5;
                control.__crMainSize59=true;
            }
            entries.push({node:node,control:control,field:control.textField,
                holder:holder,list:list,index:i,main:true,fade:0,
                wasHeld:false,pulseAt:-10000,savedAlpha:100});
        }
    }

    function tick():Void {
        main.tick(entries);
        var now:Number=getTimer();
        for(var i:Number=entries.length-1;i>=0;--i) {
            var e:Object=entries[i];
            if(!OuroborosTheme.clip(e.node) || !OuroborosTheme.clip(e.node._parent)) {
                entries.splice(i,1);continue;
            }
            var field:TextField=e.main?e.control.textField:
                (OuroborosTheme.text(e.node.textField)?e.node.textField:e.node.label);
            if(!e.holder.__crLoaded || !OuroborosTheme.clip(e.holder.art.Idle) ||
                !OuroborosTheme.clip(e.holder.art.Pressed) || !OuroborosTheme.clip(e.holder.art.Glow)) {
                // A missing asset must never remove the native journal label.
                if(!e.main && OuroborosTheme.text(field))field._alpha=e.savedAlpha;
                continue;
            }
            if(OuroborosTheme.text(field)) {field._alpha=0;field.__crBakedLabel=true;}
            owner.layout.markers(e.control);
            var hovered:Boolean=e.control._visible && e.control.hitTest(_root._xmouse,_root._ymouse,false);
            var selected:Boolean=e.main?e.list.selectedIndex==e.index:
                (e.control.selected==true || e.control.bSelected==true ||
                 (e.control.selected==undefined && e.control._currentframe==2));
            if(e.main && !e.mainActive62){hovered=false;selected=false;}
            var pop:Number=mainPop(e,hovered || selected,now);
            var held:Boolean=(hovered || selected) && (Key.isDown(13) || Key.isDown(32) || Key.isDown(276));
            if((held && !e.wasHeld) || (hovered && mousePulse>e.pulseAt && now-mousePulse<90)){
                e.pulseAt=now;if(e.main && e.mainActive62)main.press51(e.index);
            }
            e.wasHeld=held;
            var target:Number=selected?100:hovered?55:0;
            e.fade+=(target-e.fade)*.32;
            var pulse:Number=Math.max(0,1-(now-e.pulseAt)/240)*28;
            var pressed:Boolean=false;
            e.holder.art.Idle._visible=!pressed;
            e.holder.art.Idle._alpha=100;
            e.holder.art.Pressed._visible=pressed;
            e.holder.art.Pressed._alpha=100;
            e.holder.art.Glow._alpha=Math.min(100,e.fade+pulse);
            e.holder.art.Glow._y=0;
            if(e.main)main.portalRow(e,pop,Math.min(100,e.fade+pulse));
            e.holder._visible=e.control._visible;
            // The frame belongs to the plate. A second selection movie used
            // to double the carving and spill over neighbouring controls.
            var frame:MovieClip=e.holder.art.Frame;
            if(!OuroborosTheme.clip(frame) && OuroborosTheme.clip(e.holder.art.Surface))frame=e.holder.art.Surface.Frame;
            if(OuroborosTheme.clip(frame))frame._alpha=100;
            halo(e,Math.min(100,e.fade+(hovered?15:0)));
            if(OuroborosTheme.clip(e.node.__OuroborosBookSelect))e.node.__OuroborosBookSelect.removeMovieClip();
            {
                popArt(e.holder,pop);
                if(OuroborosTheme.clip(e.node.__OuroborosBookSelect))popArt(e.node.__OuroborosBookSelect,pop);
            }
        }
    }

    function halo(e:Object,alpha:Number):Void {
        var parent:MovieClip=e.holder.art,light:MovieClip=parent.FocusHaloR27;
        if(!OuroborosTheme.clip(light)) {
            light=parent.createEmptyMovieClip("FocusHaloR27",0);owner.live.passive(light);
            light.__OuroborosStableArt=true;
            for(var side:Number=0;side<2;++side) {
                var cy:Number=side?212:-12;
                light.beginGradientFill("radial",[0xCBD8E5,0xCBD8E5,0xCBD8E5],
                    [44,18,0],[0,92,255],
                    {matrixType:"box",x:100,y:cy-24,w:600,h:48,r:0});
                light.moveTo(100,cy-24);light.lineTo(700,cy-24);
                light.lineTo(700,cy+24);light.lineTo(100,cy+24);
                light.lineTo(100,cy-24);light.endFill();
            }
        }
        light._alpha=alpha;
    }
    function mainPop(e:Object,active:Boolean,now:Number):Number {
        if(e.popValue==undefined){e.popValue=0;e.popFrom=0;e.popTarget=false;e.popStarted=now;}
        if(active!=e.popTarget){e.popFrom=e.popValue;e.popTarget=active;e.popStarted=now;}
        var t:Number=Math.max(0,Math.min(1,(now-e.popStarted)/220));
        e.popValue=e.popFrom+((active?1:0)-e.popFrom)*t*t*(3-2*t);
        return 1+(e.main ? .20 : .08)*e.popValue;
    }

    function popArt(holder:MovieClip,scale:Number):Void {
        // Scale presentation around its own centre. Never scale the native
        // entry, parent layout, hit region or the neighbouring buttons.
        var b:Object=holder.__crBox;
        holder._x=b.x+b.w*(1-scale)*.5;holder._y=b.y+b.h*(1-scale)*.5;
        holder._xscale=scale*100;holder._yscale=scale*100;
    }
}
