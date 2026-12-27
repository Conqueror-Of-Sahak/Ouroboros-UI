// R27. Four-second logo reveal, prompt at six seconds; persistent menu logo.
// The title uses the shipped lettering and the same vector fog as the menus.
class OuroborosTitleScreen {
    var owner:OuroborosTheme;
    var host:MovieClip;
    var layer:MovieClip;
    var pivot:MovieClip;
    var referenceBack:MovieClip;
    var realFog:MovieClip;
    var fogLayers:Array;
    var fogTime:Number;
    var letters:MovieClip;
    var letteringColour:Color;
    var brand:MovieClip;
    var brandMorph:OuroborosFogReveal;
    var menuLogo:MovieClip;
    var prompt:MovieClip;
    var morph:OuroborosFogReveal;
    var entryMorph:OuroborosFogReveal;
    var held:Boolean;
    var pressed:Object;
    var enabled:Boolean;
    var phase:String;
    var elapsed:Number;
    var previous:Number;
    var exitAt:Number;
    var lastPress:Number;
    var listener:Object;
    var hidden:Array;
    var loaded:Boolean;
    var wait:Number;
    var audioStarted:Boolean;
    var skipTarget:Number;
    var skipSent:Boolean;

    function OuroborosTitleScreen(theme:OuroborosTheme) {
        owner=theme;host=theme.host;enabled=owner.kind.indexOf("startmenu")>=0;
        audioStarted=false;skipTarget=0;skipSent=false;phase="inactive";hidden=[];held=false;pressed={};elapsed=0;previous=getTimer();lastPress=-1000;wait=previous;
        if(!enabled)return;
        phase="forming";host.__OuroborosTitleActive=true;
        layer=host.createEmptyMovieClip("__OuroborosTitle17",host.getNextHighestDepth());
        layer.__OuroborosBackdrop=true;owner.live.passive(layer);
        referenceBack=owner.loadArt(layer,"ReferenceBackdrop","portal_intro_r49",{x:0,y:0,w:1280,h:720,nativeW:1672,nativeH:941},true);
        realFog=layer.createEmptyMovieClip("RealFog",0);owner.live.passive(realFog);realFog.__OuroborosCurrentMetal70=true;fogLayers=[];fogTime=0;
        // R37: the ambient water reflection is a separate slow surface effect.
        var reflection:MovieClip=owner.loadArt(realFog,"Reflection","water_caustics_r37",{x:0,y:0,w:1280,h:720,nativeW:1280,nativeH:720},false);
        owner.loadArt(realFog,"PortalGlint","light_intro_r39",{x:0,y:0,w:1280,h:720,nativeW:1280,nativeH:720},false);
        pivot=layer.createEmptyMovieClip("TitlePivot",1);owner.live.passive(pivot);
        // R70: exact current Main lettering crops, fitted to the same plaque.
        // The title gate, cue clock and animation owners below are unchanged.
        letters=owner.loadArt(pivot,"Letters","intro_title_r70",
            {x:29.5*720/941-640,y:154*720/941-198.68119,w:296*720/941,h:86*720/941,nativeW:296,nativeH:86},false);
        // A local morph owns ONLY this title; it must not replace the menu's
        // external-exit callback or GameDelegate owner.
        brand=owner.loadArt(pivot,"Brand","intro_brand_r70",
            {x:62.5*720/941-640,y:247*720/941-198.68119,w:230*720/941,h:58*720/941,nativeW:230,nativeH:58},false);
        brand._visible=false;brandMorph=new OuroborosFogReveal(owner,true);
        letteringColour=new Color(letters);
        morph=new OuroborosFogReveal(owner,true);entryMorph=new OuroborosFogReveal(owner,true);
        prompt=layer.createEmptyMovieClip("Prompt",2);owner.live.passive(prompt);
        prompt.createTextField("Copy",1,0,0,270*720/941,36);
        var f:TextFormat=new TextFormat("Ouroboros System Reference",16,0xDBDBDB);f.align="center";f.letterSpacing=.25;
        prompt.Copy.text="Press a key to start";prompt.Copy.selectable=false;prompt.Copy.__crPoetry60=true;
        prompt.Copy.setTextFormat(f);prompt.Copy.setNewTextFormat(f);
        prompt._x=42.5*720/941;prompt._y=410*720/941;prompt._visible=false;
        letters._visible=false;
        menuLogo=owner.loadArt(layer,"MainLogo","portal_title_r49",{x:154.6411,y:67.3326,w:297.0335,h:84.931,nativeW:388,nativeH:111},false);
        menuLogo._visible=false;
        var self:OuroborosTitleScreen=this;
        listener={};
        listener.onKeyDown=function():Void { self.press("key:"+Key.getCode()); };
        listener.onKeyUp=function():Void { self.release("key:"+Key.getCode()); };
        listener.onMouseDown=function():Void { self.press("mouse"); };
        listener.onMouseUp=function():Void { self.release("mouse"); };
        Key.addListener(listener);Mouse.addListener(listener);
        var unload:Function=owner.driver.onUnload;
        owner.driver.onUnload=function():Void {
            self.dispose();if(unload!=undefined)unload.apply(this,arguments);
        };
        hold();paint();
    }
    function notify(active:Boolean):Void {
        if(typeof(host.__OuroborosTitleScreen)=="function")host.__OuroborosTitleScreen(active);
    }
    function blocked():Boolean {return enabled && phase!="menu" && phase!="inactive";}
    function hide(node):Void {
        if(node==undefined || node==layer || node._visible==undefined)return;
        if(node.__OuroborosTitleVisible==undefined){node.__OuroborosTitleVisible=node._visible;hidden.push(node);}
        else {
            var known:Boolean=false;for(var i:Number=0;i<hidden.length;++i)if(hidden[i]==node)known=true;
            if(!known)hidden.push(node);
        }
        if(node._visible==true)node.__OuroborosTitleVisible=true;
        node._visible=false;
    }
    function hold():Void {
        if(!blocked() || phase=="entering")return;
        var menu=host.Menu_mc;if(!OuroborosTheme.clip(menu))menu=host;
        var names:Array=["MainList","MainListHolder","MainRowBackground_mc","Logo_mc","GameLogo_mc","VersionText","HVersionText","FooterRule_mc","FooterLowerRule_mc"];
        for(var i:Number=0;i<names.length;++i){hide(menu[names[i]]);if(menu!=host)hide(host[names[i]]);}
        hide(host.__OuroborosMainCaption60);
    }
    function restore():Void {
        for(var i:Number=0;i<hidden.length;++i){var n=hidden[i];n._visible=n.__OuroborosTitleVisible;delete n.__OuroborosTitleVisible;}
        hidden=[];
    }
    function release(token:String):Void {
        delete pressed[token];held=false;
        for(var key:String in pressed)if(pressed[key]==true)held=true;
    }
    function press(token:String):Void {
        if(!blocked() || pressed[token]==true)return;
        var already:Boolean=held;pressed[token]=true;held=true;if(already)return;
        var now:Number=getTimer();if(now-lastPress<180)return;lastPress=now;
        // One press may skip the flourish. It never also starts a game.
        if(phase=="forming"){skipTarget=OuroborosTitleCues.ready();elapsed=skipTarget;phase="ready";paint();return;}
        if(phase!="ready")return;
        phase="exiting";exitAt=now;morph.stop();morph.add(prompt);brandMorph.stop();
    }
    function input(event):Boolean {
        if(!blocked())return false;
        if(event==undefined)return true;
        var nav:String=String(event.navEquivalent).toLowerCase();
        var token:String=event.code==undefined?"nav:"+nav:"key:"+event.code;
        if(event.value=="keyUp"){release(token);return true;}
        // Analog motion/hover is not a start press. Native key repeats are
        // consumed and only a fresh key/button down starts the handoff.
        if(event.value=="keyDown" && nav.indexOf("stick")<0 && nav.indexOf("axis")<0 &&
           nav.indexOf("analog")<0 && nav.indexOf("mouse")<0)press(token);
        return true;
    }
    function ease(t:Number):Number {t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
    function paint():Void {
        var pose:Object=OuroborosTitleCues.pose(elapsed);
        var brandProgress:Number=ease((elapsed-4000)/1200);
        brand._visible=brandProgress>0 && brand.__crLoaded;
        if(loaded && brandProgress>0 && brandProgress<1){
            brandMorph.add(brand);for(var b:Number=0;b<brandMorph.nodes.length;++b)brandMorph.draw(brandMorph.nodes[b],brandProgress);
        }else brandMorph.stop();
        updatePrompt();
        pivot._x=640;pivot._y=pose.y-161.31881;
        pivot._xscale=pivot._yscale=pose.scale*100;
        letteringColour.setTransform({ra:pose.gain,ga:pose.gain,ba:pose.gain,aa:pose.alpha,rb:0,gb:0,bb:0,ab:0});
        if(loaded && pose.fog<1){
            morph.add(letters);for(var i:Number=0;i<morph.nodes.length;++i)morph.draw(morph.nodes[i],pose.fog);
        }else if(phase!="exiting")morph.stop();
        prompt._visible=phase=="ready" || phase=="exiting";
        if(phase=="ready")prompt._alpha=pose.prompt;

    }
    function updatePrompt():Void {
        var pad:Boolean=false;
        if(typeof(host.__OuroborosTitleGamepadConnected)=="function")pad=host.__OuroborosTitleGamepadConnected()==true;
        else {var platform=host.Menu_mc.platform;if(platform==undefined)platform=host.platform;pad=platform==1 || platform==2;}
        var platform=host.Menu_mc.platform;if(platform==undefined)platform=host.platform;
        var text:String=pad?(platform==2?"Press Cross to start":"Press A to start"):"Press a key to start";
        if(prompt.Copy.text!=text)prompt.Copy.text=text;
    }
    function advance(dt:Number):Void {
        if(!audioStarted){notify(true);audioStarted=true;}
        // A skipped flourish seeks the SAME cached PCM voice, with a fresh
        // generation. Retry while the audio worker is still preparing it.
        if(skipTarget>0 && !skipSent && typeof(host.__OuroborosSeekTitle)=="function")
            skipSent=host.__OuroborosSeekTitle(skipTarget)==true;
        var clock:Object;
        if(typeof(host.__OuroborosReadTitleClock)=="function")clock=host.__OuroborosReadTitleClock();
        if(clock!=undefined && clock.status==1)return; // No visual run-ahead while preparing/seeking.
        if(clock!=undefined && clock.status==2){elapsed=Math.max(skipTarget,clock.ms);return;}
        if(clock!=undefined && clock.status==3)elapsed=Math.max(elapsed,clock.ms);
        // Missing/disabled audio remains usable; after the one-shot ends only
        // the prompt continues its idle pulse. No repeated soundtrack.
        elapsed+=dt;
    }
    function paintFog35(dt:Number):Void {
        fogTime+=Math.min(dt,100);var t:Number=fogTime/1000;
        var visible:Boolean=phase!="entering" && phase!="menu";
        realFog._visible=visible;referenceBack._visible=visible;
        realFog._alpha=100;
    }

    function tick():Void {
        if(!enabled)return;
        var now:Number=getTimer(),dt:Number=Math.max(0,now-previous);previous=now;paintFog35(dt);
        if(phase=="menu"){keepMainLogo();return;}
        if(!loaded){
            if((letters.__crLoaded && brand.__crLoaded && referenceBack.__crLoaded) || letters.__crFailed || now-wait>3000){
                loaded=true;letters._visible=true;
                if(!letters.__crLoaded){
                    letters._visible=false;
                    // Missing decorative asset cannot strand the menu.
                    pivot.createTextField("Fallback",4,-230,-50,460,120);
                    pivot.Fallback.text="The Elder Scrolls V\nSKYRIM";pivot.Fallback.selectable=false;
                    var fallback:TextFormat=new TextFormat("$StartMenuFont",26,0xD7D7D7);fallback.align="center";
                    pivot.Fallback.setTextFormat(fallback);pivot.Fallback.setNewTextFormat(fallback);
                }
            }
        }
        if(loaded && (phase=="forming" || phase=="ready"))advance(dt);
        if(phase=="forming" && elapsed>=OuroborosTitleCues.ready())phase="ready";
        if(phase=="exiting"){
            var p:Number=ease((now-exitAt)/600);referenceBack._alpha=100;prompt._alpha=100*(1-p);
            for(var i:Number=0;i<morph.nodes.length;++i)morph.draw(morph.nodes[i],1-p);
            if(p>=1 && !held){
                morph.stop();prompt._visible=false;pivot._visible=false;phase="entering";restore();keepMainLogo();
                owner.engraved.tick();owner.engraved.mainMenu();notify(false);
                // Install incoming masks before releasing the first menu paint.
                owner.fog.stamp=owner.fog.fingerprint();
                for(var key:String in host)if(key.indexOf("__OuroborosPortalRow")==0 || key=="__OuroborosPortalSettingsButton" || key=="__OuroborosPortalSettingsRow49")entryMorph.add(host[key]);
                for(var j:Number=0;j<entryMorph.nodes.length;++j)entryMorph.draw(entryMorph.nodes[j],0);
                exitAt=now;
            }
        }else if(phase=="entering"){
            keepMainLogo();
            // The same letter layers are already fully visible on the settled plaque.
            var reveal:Number=ease((now-exitAt)/1075);
            for(var j:Number=0;j<entryMorph.nodes.length;++j)entryMorph.draw(entryMorph.nodes[j],reveal);
            if(reveal>=1 && !held){phase="menu";entryMorph.stop();morph.stop();host.__OuroborosTitleActive=false;disposeListeners();}
        }else paint();
        if(audioStarted && phase!="entering" && phase!="menu")notify(true);
        hold();
    }
    // Independent carved title, outside the native menu visibility timeline.
    function keepMainLogo():Void {
        // The settled plaque owns the exact static concept branding. Keep
        // the pre-menu lettering/reveal and all cue timing unchanged.
        menuLogo._visible=false;
        var menu=OuroborosTheme.clip(host.Menu_mc)?host.Menu_mc:host;
        if(OuroborosTheme.clip(menu.Logo_mc))menu.Logo_mc._visible=false;
        if(OuroborosTheme.clip(menu.GameLogo_mc))menu.GameLogo_mc._visible=false;
    }
    function disposeListeners():Void {Key.removeListener(listener);Mouse.removeListener(listener);}
    function dispose():Void {
        if(!enabled)return;disposeListeners();morph.stop();brandMorph.stop();entryMorph.stop();restore();notify(false);host.__OuroborosTitleActive=false;
    }
}
