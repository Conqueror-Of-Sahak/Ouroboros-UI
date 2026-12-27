// Compact vertical navigation and one passive, focus-driven companion line.
// The native menu remains responsible for activation, disabled rows and saves.
class OuroborosMainMenu {
    var owner:OuroborosTheme;
    var caption:MovieClip;
    var config:MovieClip;
    var defaults:Array;
    var lastText:String;
    var pointerX:Number;
    var pointerY:Number;
    var mouseActive:Boolean;
    var lastSelected:Number;
    var settings:MovieClip;
    var preferences:MovieClip;
    var virtualFocus:Boolean;
    var captions:Boolean;
    var buttonSounds:Boolean;
    var menuFocus:Number;
    var panelOwner51:Number;
    var lastChoice51:Number;
    var pressNode51:Number;
    var pressTime51:Number;
    var modernLayout:OuroborosMainLayout61;


    function OuroborosMainMenu(theme:OuroborosTheme) {
        owner=theme;virtualFocus=false;menuFocus=0;captions=true;buttonSounds=false;
        modernLayout=new OuroborosMainLayout61(theme);
        panelOwner51=-1;lastChoice51=-1;pressNode51=-1;pressTime51=-2000;
        if(owner.kind!=undefined && owner.kind.indexOf("startmenu")>=0)try { var pref=SharedObject.getLocal("OuroborosPortal49");
            if(pref.data.captions!=undefined)captions=pref.data.captions==true;
        } catch(error) {}

        defaults=["Continue your journey","The road ahead calls to you","Remember your path","Rest until the road calls again"];
        pointerX=-10000;pointerY=-10000;lastSelected=-10000;mouseActive=false;
    }

    function home(menu):Boolean {
        return menu.currentState=="Main" && menu.ShouldProcessInputs!=false;
    }

    function remap(details,menu) {
        if(!home(menu) || details==undefined)return details;
        var nav:String=String(details.navEquivalent).toLowerCase();
        var up:Boolean=nav=="up" || details.code==38;
        var down:Boolean=nav=="down" || details.code==40;
        if(!up && !down)return details;
        var copy:Object={};
        for(var key:String in details)copy[key]=details[key];
        copy.navEquivalent=up?"left":"right";
        copy.code=up?37:39;
        return copy;
    }

    function input(node,menu):Void {
        if(node==undefined || typeof(node.handleInput)!="function" || (node.handleInput==node.__crVerticalInput60 || node.handleInput.__crVerticalOwner60==this))return;
        var original:Function=node.handleInput;
        var self:OuroborosMainMenu=this;
        node.__crVerticalInput60=function(details,pathToFocus) {
            if(self.owner.intro!=undefined && self.owner.intro.input(details))return true;
            if(self.portalInput(details,menu))return true;
            var args:Array=[];
            for(var i:Number=0;i<arguments.length;++i)args.push(arguments[i]);
            args[0]=self.remap(details,menu);
            return original.apply(this,args);
        };
        // The fog wrapper retains this ownership marker. Both decorators
        // must share one stable chain rather than wrapping each other per frame.
        node.__crVerticalInput60.__crVerticalOwner60=this;
        node.__crVerticalInput60.__crFogInputOwner=original.__crFogInputOwner;
        node.handleInput=node.__crVerticalInput60;
    }

    function lines():Array {
        if(!OuroborosTheme.clip(config)) {
            config=owner.loadArt(owner.driver,"__OuroborosMainCopy60","main_menu_text",
                {x:0,y:0,w:1,h:1,nativeW:1,nativeH:1},false);
            if(OuroborosTheme.clip(config))config._visible=false;
        }
        if(!OuroborosTheme.clip(config) || config.__crFailed)return defaults;
        if(!config.__crLoaded)return undefined;
        var a= config.art;
        if(typeof(a.line0)!="string" || typeof(a.line1)!="string" ||
           typeof(a.line2)!="string" || typeof(a.line3)!="string")return defaults;
        return [a.line0,a.line1,a.line2,a.line3];
    }

    function rowText(root:MovieClip,key:String,x:Number,y:Number,w:Number,size:Number,text:String):TextField {
        root.createTextField(key,root.getNextHighestDepth(),x,y,w,size+12);
        var field:TextField=root[key];field.selectable=false;field.__crPoetry60=true;field.__crConceptFont62=size;field.__crConceptAlign62="left";field.wordWrap=false;field.multiline=false;
        field.setNewTextFormat(new TextFormat("Ouroboros Reference",size,0xE0E0E0));
        field.text=text;field.setTextFormat(new TextFormat("Ouroboros Reference",size,0xE0E0E0));return field;
    }
    function toggleCaptions():Void {
        captions=!captions;
        try {var pref=SharedObject.getLocal("OuroborosPortal49");pref.data.captions=captions;pref.flush();}catch(error){}
        updateSettings();
    }
    function toggleButtonSounds():Void {
        if(typeof(owner.host.__OuroborosButtonSoundsSetting)=="function")buttonSounds=owner.host.__OuroborosButtonSoundsSetting(!buttonSounds)==true;
        updateSettings();
    }
    function updateSettings():Void {
        if(!OuroborosTheme.clip(preferences))return;
        preferences.Toggle.Label.text="Companion captions   "+(captions?"On":"Off");
        preferences.Toggle._alpha=menuFocus==0?100:70;preferences.Sounds._alpha=menuFocus==1?100:70;preferences.Back._alpha=menuFocus==2?100:70;
        preferences.Sounds.Label.text="Button press sounds   "+(buttonSounds?"On":"Off");
    }
    function prefsOpen():Boolean {return OuroborosTheme.clip(preferences) && preferences._visible;}
    function closePrefs():Void {preferences._visible=false;virtualFocus=true;}
    function openPrefs():Void {
        press51(4);panelOwner51=4;
        if(!OuroborosTheme.clip(preferences)){
            preferences=owner.host.createEmptyMovieClip("__OuroborosPortalSettings49",owner.host.getNextHighestDepth());
            preferences._x=530;preferences._y=300;
            var shield:MovieClip=preferences.createEmptyMovieClip("Shield",-1);
            shield.beginFill(0,0);shield.moveTo(-530,-300);shield.lineTo(750,-300);shield.lineTo(750,420);shield.lineTo(-530,420);shield.endFill();shield.onRelease=function(){};
            modernLayout.surface(preferences,345,188);
            rowText(preferences,"Heading",16,9,305,22,"Main-menu settings");
            var self:OuroborosMainMenu=this;
            var a:MovieClip=preferences.createEmptyMovieClip("Toggle",2);a._x=16;a._y=55;
            rowText(a,"Label",0,0,310,19,"");a.onRelease=function(){self.toggleCaptions();};
            var sounds:MovieClip=preferences.createEmptyMovieClip("Sounds",4);sounds._x=16;sounds._y=96;
            rowText(sounds,"Label",0,0,310,19,"");sounds.onRelease=function(){self.toggleButtonSounds();};
            var back:MovieClip=preferences.createEmptyMovieClip("Back",3);back._x=16;back._y=137;
            rowText(back,"Label",0,0,190,19,"Back");back.onRelease=function(){self.closePrefs();};
        }
        if(typeof(owner.host.__OuroborosButtonSoundsSetting)=="function")buttonSounds=owner.host.__OuroborosButtonSoundsSetting()==true;
        preferences._visible=true;menuFocus=0;updateSettings();
    }
    function portalInput(event,menu):Boolean {
        if(!home(menu) || event==undefined)return false;
        var nav:String=String(event.navEquivalent).toLowerCase();
        var up:Boolean=nav=="up" || nav=="left" || event.code==38 || event.code==37;
        var down:Boolean=nav=="down" || nav=="right" || event.code==40 || event.code==39;
        var accept:Boolean=nav=="enter" || nav=="accept" || event.code==13 || event.code==32;
        var cancel:Boolean=nav=="escape" || nav=="back" || event.code==27;
        var list=menu.MainList;if(list==undefined && menu.MainListHolder!=undefined)list=menu.MainListHolder.List_mc;
        if(prefsOpen()){
            if(event.value!="keyUp"){
                if(cancel)closePrefs();else if(up || down){menuFocus=(menuFocus+(down?1:2))%3;updateSettings();}
                else if(accept){if(menuFocus==0)toggleCaptions();else if(menuFocus==1)toggleButtonSounds();else closePrefs();}
            }
            return true;
        }
        if(accept && event.value!="keyUp" && !virtualFocus && list!=undefined &&
           list.selectedIndex>=0 && (typeof(list.isEnabledIndex)!="function" || list.isEnabledIndex(list.selectedIndex)))press51(list.selectedIndex);
        if(event.value=="keyUp")return virtualFocus && (accept || up || down);
        if(virtualFocus && (accept || cancel)){if(accept)openPrefs();else virtualFocus=false;return true;}
        if(virtualFocus && (up || down)){virtualFocus=false;list.selectedIndex=up?2:3;return true;}
        if((down && list.selectedIndex==2)||(up && list.selectedIndex==3)){virtualFocus=true;return true;}
        return false;
    }
    function makeRow(x:Number,y:Number,text:String,id:String):MovieClip {
        var row:MovieClip=owner.host.createEmptyMovieClip(id,owner.host.getNextHighestDepth());
        row._x=x;row._y=y;row.__OuroborosComponent=true;
        var scale:Number=OuroborosMainLayout61.SCALE;
        var label:TextField=rowText(row,"Label",0,-20*scale,235*scale,27*scale,text);
        var style:TextFormat=new TextFormat();style.align="center";label.__crConceptAlign62="center";label._x=0;
        label.setTextFormat(style);label.setNewTextFormat(style);
        // Retain the established focus observer's child name, with a single
        // slim underline instead of the retired large gem/painted canopy.
        var line:MovieClip=row.createEmptyMovieClip("Gem",row.getNextHighestDepth());
        owner.live.passive(line);
        OuroborosConceptArt62.attach(line,"silver-main-underline-r79",[46,229,2080,221],
            {x:-7*scale,y:0,w:231*scale,h:31*scale},[],[]);line._alpha=0;
        return row;
    }
    function rowsVisible():Boolean {
        return owner.intro==undefined || owner.intro.phase=="entering" || !owner.intro.blocked();
    }
    function press51(index:Number):Void {
        if(index<0 || index>4)return;
        lastChoice51=index;pressNode51=index;pressTime51=getTimer();
    }
    function pressAmount51(index:Number):Number {
        return pressNode51==index?Math.max(0,1-(getTimer()-pressTime51)/340):0;
    }
    function updateOwner51(menu,list,chosen,isHome:Boolean):Void {
        if(prefsOpen()){panelOwner51=4;return;}
        if(isHome){panelOwner51=-1;if(chosen!=undefined)lastChoice51=chosen.index;return;}
        if(panelOwner51>=0)return;
        // Continue also uses the native save list. An explicit activation wins
        // over the name of a child movie, and lasts through nested confirmations.
        var state:String=String(menu.currentState).toLowerCase();
        if(pressNode51>=0 && getTimer()-pressTime51<1600)panelOwner51=pressNode51;
        else if(menu.smrContinueActive || state.indexOf("continue")>=0)panelOwner51=0;
        else if(state.indexOf("saveload")>=0 || state.indexOf("character")>=0 || state=="load")panelOwner51=2;
        else if(state.indexOf("quit")>=0)panelOwner51=3;
        else if(state.indexOf("newgame")>=0)panelOwner51=1;
        else panelOwner51=lastChoice51>=0?lastChoice51:list.selectedIndex;
    }
    function portalRow(e:Object,pop:Number,glow:Number):Void {
        if(!OuroborosTheme.clip(e.portal))return;
        var locked:Boolean=panelOwner51==e.index;
        e.portal._visible=(locked || owner.layout.visible(e.control) || panelOwner51>=0) && rowsVisible();
        var pulse:Number=pressAmount51(e.index);
        if(panelOwner51>=0)glow=locked?100:0;
        else if(virtualFocus)glow=0;
        if(locked || panelOwner51<0 && pulse>0)pop=Math.max(pop,1.06+.10*pulse);
        e.portal.Gem._alpha=panelOwner51<0?Math.max(glow,100*pulse):glow;
        e.portal.Gem._xscale=e.portal.Gem._yscale=100;e.portal.Gem._x=e.portal.Gem._y=0;
        e.portal.Label.textColor=(e.portal.Gem._alpha>40)?0xF3E9D4:0xE0E0E0;
        e.node._alpha=0;
    }
    function tick(entries:Array):Void {
        if(owner.kind.indexOf("startmenu")<0)return;
        var menu=owner.host.Menu_mc;
        if(!OuroborosTheme.clip(menu))menu=owner.host;
        var list=menu.MainList;
        if(list==undefined && menu.MainListHolder!=undefined)list=menu.MainListHolder.List_mc;
        if(list==undefined)return;
        modernLayout.tick(menu,rowsVisible());
        if(!OuroborosTheme.clip(settings)){
            settings=makeRow(60*OuroborosMainLayout61.SCALE,596*OuroborosMainLayout61.SCALE,"Settings","__OuroborosPortalSettingsRow49");
            var self:OuroborosMainMenu=this;
            settings.onRollOver=function(){if(self.home(menu))self.virtualFocus=true;};
            settings.onPress=function(){if(self.home(menu))self.press51(4);};
            settings.onRelease=function(){if(self.home(menu) && (self.owner.intro==undefined || !self.owner.intro.blocked())){self.virtualFocus=true;self.openPrefs();}};
        }
        settings._visible=rowsVisible();settings.enabled=home(menu) && !prefsOpen();
        if(!home(menu)){if(OuroborosTheme.clip(preferences))preferences._visible=false;virtualFocus=false;}

        // Load, confirmation and new-game settings share these standing
        // controls. Only their adjacent panel participates in an interior
        // mist transition; native focus/activation still owns the controls.
        list.__OuroborosPersistentNav=true;
        if(OuroborosTheme.clip(menu.MainListHolder))menu.MainListHolder.__OuroborosPersistentNav=true;
        if(OuroborosTheme.clip(menu.MainRowBackground_mc))menu.MainRowBackground_mc.__OuroborosPersistentNav=true;
        input(menu,menu);input(list,menu);
        var isHome:Boolean=home(menu);
        // Every menu state keeps the same five-row plaque. The real adjacent
        // save/settings owners are reflowed by modernLayout, not replaced.
        var mx:Number=_root._xmouse,my:Number=_root._ymouse;
        if(mx!=pointerX || my!=pointerY)mouseActive=true;
        else if(list.selectedIndex!=lastSelected)mouseActive=false;
        pointerX=mx;pointerY=my;lastSelected=list.selectedIndex;
        var hovered=-1,selected=-1,chosen:Object;
        for(var i:Number=0;i<entries.length;++i) {
            var e:Object=entries[i];
            if(!e.main)continue;
            // Cache authored coordinates, not changing selection-art bounds.
            var yy:Array=[411,470,532,656];
            var x:Number=60*OuroborosMainLayout61.SCALE,y:Number=yy[e.index]*OuroborosMainLayout61.SCALE;
            if(!OuroborosTheme.clip(e.portal)){
                var text:String=e.control.textField.text;
                if(text==undefined || text=="")text=["Continue","New Game","Load","Quit"][e.index];
                e.portal=makeRow(x,y,text,"__OuroborosPortalRow"+e.index);
                owner.live.passive(e.portal);
            }
            var p:Object={x:x,y:y};owner.host.localToGlobal(p);e.node._parent.globalToLocal(p);
            e.node._x=p.x;e.node._y=p.y;
            if(e.hitOffset62==undefined) {
                var c:Object=e.control.getBounds(e.control._parent);
                e.hitOffset62={x:e.control._x-(c.xMin+c.xMax)*.5,
                    y:e.control._y-(c.yMin+c.yMax)*.5,
                    sx:e.control._xscale,sy:e.control._yscale};
            }
            // The live native control follows the fixed row centre. Its
            // callback, disabled-state model and focus order remain native.
            var hit:Object={x:x+117.5*OuroborosMainLayout61.SCALE,y:y};owner.host.localToGlobal(hit);e.control._parent.globalToLocal(hit);
            e.control._x=hit.x+e.hitOffset62.x;e.control._y=hit.y+e.hitOffset62.y;
            e.control._xscale=e.hitOffset62.sx;e.control._yscale=e.hitOffset62.sy;
            var enabled:Boolean=e.control.enabled!=false;
            if(typeof(list.isEnabledIndex)=="function")enabled=list.isEnabledIndex(e.index);
            e.mainActive62=isHome && enabled && owner.layout.visible(e.control) &&
                list.bDisableInput!=true && list.bDisableSelection!=true;
            if(!enabled || !owner.layout.visible(e.control))continue;
            if(e.index==list.selectedIndex)selected=i;
            if(mouseActive && e.control.hitTest(_root._xmouse,_root._ymouse,false)){hovered=i;if(!prefsOpen())virtualFocus=false;}
        }
        if(hovered>=0)chosen=entries[hovered];else if(selected>=0)chosen=entries[selected];
        updateOwner51(menu,list,chosen,isHome);
        var settingLit:Boolean=panelOwner51==4 || (panelOwner51<0 && virtualFocus);
        settings.Gem._alpha=settingLit?100:0;
        settings.Gem._xscale=settings.Gem._yscale=100;
        settings.Gem._x=settings.Gem._y=0;
        settings.Label.textColor=settingLit?0xF3E9D4:0xE0E0E0;
        if(!OuroborosTheme.clip(caption)) {
            caption=owner.host.createEmptyMovieClip("__OuroborosMainCaption60",owner.host.getNextHighestDepth());
            caption.__OuroborosPersistentNav=true;
            owner.live.passive(caption);
            caption.createTextField("line",1,0,0,680,30);
            caption.line.__crPoetry60=true;caption.line.selectable=false;
            caption.line.multiline=false;caption.line.wordWrap=false;
            caption.line.setNewTextFormat(new TextFormat("Ouroboros Reference",16,0xB7B7B7));
        }
        var copy:Array=lines();
        caption._visible=captions && !virtualFocus && !prefsOpen() && isHome && chosen!=undefined && copy!=undefined && copy[chosen.index]!="" &&
            owner.layout.visible(chosen.control) && list.bDisableInput!=true && list.bDisableSelection!=true;
        if(!caption._visible)return;
        var line:String=copy[chosen.index];
        if(line!=lastText) {
            caption.line.text=line;
            caption.line.setTextFormat(new TextFormat("Ouroboros Reference",16,0xB7B7B7));
            lastText=line;
        }
        caption._x=38*OuroborosMainLayout61.SCALE;caption._y=696*OuroborosMainLayout61.SCALE;
        caption.line._width=255*OuroborosMainLayout61.SCALE;caption.line._height=105*OuroborosMainLayout61.SCALE;
        caption.line.multiline=true;caption.line.wordWrap=true;caption.line.textAutoSize="none";
        var captionStyle:TextFormat=new TextFormat("Ouroboros Reference",17*OuroborosMainLayout61.SCALE,0xB7B1A5);captionStyle.align="center";caption.line.__crConceptFont62=captionStyle.size;caption.line.__crConceptAlign62="center";caption.line.setTextFormat(captionStyle);
        caption._alpha=Math.min(100,chosen.control._alpha);
    }
}
