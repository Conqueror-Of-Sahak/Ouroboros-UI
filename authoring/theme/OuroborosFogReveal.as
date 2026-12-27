// Scaleform AS2 supports vector masks, but not BitmapData.draw. Dissolve the
// real menu display list; never duplicate native controls or their callbacks.
// Idle cost is a small state fingerprint; geometry exists only while active.
class OuroborosFogReveal {
    var localFade:Boolean;
    var owner:OuroborosTheme;
    var host:MovieClip;
    var targets:Array;
    var nodes:Array;
    var values:Array;
    var stamp:String;
    var started:Number;
    var duration:Number;
    var active:Boolean;
    var white:Boolean;
    var generation:Number;
    var closing:Boolean;
    var finish:Function;
    var span:Number;
    var pending:Object;
    var forwarding:Boolean;
    var scanTick:Number;
    var settling:Number;
    var hudLast:Number;
    var terminalCalls:Object;
    var externalExit:Boolean;
    var terminalPending:Object;
    var scopeName:String;

    function OuroborosFogReveal(theme:OuroborosTheme, localOnly:Boolean) {
        owner=theme;host=theme.host;targets=[];nodes=[];values=[];
        stamp="";active=false;generation=0;closing=false;forwarding=false;scanTick=0;
        duration=Number(host.__OuroborosFogDurationMs);
        if(isNaN(duration))duration=1075;
        localFade=localOnly==true;
        duration=localFade?1075:0; // Local title fades use opacity, never mist.
        settling=0;hudLast=-1;terminalCalls={};externalExit=false;scopeName="all";
        white=host.__OuroborosFogWhite==true;
        // A stationary, multi-scale scalar field. Surviving artwork never
        // translates, resamples or blurs just because a sibling is hovered.
        for(var y:Number=0;y<=14;++y)for(var x:Number=0;x<=24;++x) {
            var n:Number=.5+.17*Math.sin(x*.79+y*.87)+.14*Math.sin(x*1.73-y*1.27)+.11*Math.cos(x*2.91+y*2.13);
            values.push(Math.max(.04,Math.min(.96,n)));
        }
        if(localOnly==true)return;
        var self:OuroborosFogReveal=this;
        if(owner.kind.toLowerCase().indexOf("hudmenu")>=0){
            host.__OuroborosHUDMorph=function(progress:Number):Void {self.hudPhase(progress);};
        } else {
            host.__OuroborosBeginExternalExit=function():Void {
                if(self.owner.journal() && !OuroborosMenuLayout.interiorMotion59){self.host.__OuroborosExitFinished=true;return;}
                self.externalExit=true;
            };
        }
    }
    function supported():Boolean {
        var k:String=owner.kind.toLowerCase();
        return k.indexOf("mainmenu")>=0 || k.indexOf("startmenu")>=0 ||
               k.indexOf("loading")>=0 || k.indexOf("journal")>=0 ||
               k.indexOf("pause")>=0 || k.indexOf("save")>=0 || k.indexOf("loadmenu")>=0 || k.indexOf("messagebox")>=0;
    }
    function fingerprint():String {
        var menu:MovieClip=host.Menu_mc;
        var journal:MovieClip=host.QuestJournalFader.Menu_mc;
        var system:MovieClip=journal.SystemFader.Page_mc;
        // Deliberately exclude row selection, pointer position and button
        // frames: hovering another tab must not restart or warp this menu.
        return [owner.kind,menu.currentState,journal.iCurrentTab,system.currentState,
                system.iCurrentState,host.ConfigPanelFader._visible,
                host.ConfigPanelFader.configPanel._visible].join("|");
    }
    function stop():Void {
        for(var i:Number=0;i<nodes.length;++i) {
            if(nodes[i].localFade==true){nodes[i].target._alpha=nodes[i].originalAlpha;continue;}
            if(OuroborosTheme.clip(nodes[i].target))nodes[i].target.setMask(null);
            nodes[i].mask.removeMovieClip();nodes[i].edge.removeMovieClip();
            if(OuroborosTheme.clip(nodes[i].edgeClip))nodes[i].edgeClip.removeMovieClip();
            if(nodes[i].sourceText!=undefined){
                nodes[i].sourceText._alpha=nodes[i].textAlpha;
                nodes[i].target.removeMovieClip();
            }
        }
        nodes=[];active=false;closing=false;
    }
    function add(target:MovieClip):Void {
        if(localFade){
            if(!OuroborosTheme.clip(target))return;
            for(var n:Number=0;n<nodes.length;++n)if(nodes[n].target==target)return;
            nodes.push({target:target,localFade:true,originalAlpha:target._alpha});return;
        }
        if(duration<=0)return;
        if(!OuroborosTheme.clip(target) || target==owner.driver || backdrop(target) || containsStable(target,0))return;
        for(var i:Number=0;i<nodes.length;++i)if(nodes[i].target==target)return;
        var p:MovieClip=target._parent;
        var b:Object=target.getBounds(p);
        if(!(b.xMax>b.xMin && b.yMax>b.yMin))return;
        var prefix:String="__OuroborosFog"+generation+"_"+nodes.length;
        var mask:MovieClip=p.createEmptyMovieClip(prefix+"Mask",p.getNextHighestDepth());
        var edge:MovieClip=p.createEmptyMovieClip(prefix+"Edge",p.getNextHighestDepth());
        owner.live.passive(mask);owner.live.passive(edge);
        target.setMask(mask);
        var edgeClip:MovieClip;
        if(target.__OuroborosFrame==true){
            edgeClip=p.createEmptyMovieClip(prefix+"EdgeClip",p.getNextHighestDepth());owner.live.passive(edgeClip);
            var d:Number=Math.min(32,(b.xMax-b.xMin)*.08,(b.yMax-b.yMin)*.15);
            var boxes:Array=[[b.xMin,b.yMin,b.xMax,b.yMin+d],[b.xMin,b.yMax-d,b.xMax,b.yMax],
                [b.xMin,b.yMin,b.xMin+d,b.yMax],[b.xMax-d,b.yMin,b.xMax,b.yMax]];
            for(var j:Number=0;j<boxes.length;++j){var q:Array=boxes[j];edgeClip.beginFill(0xFFFFFF);edgeClip.moveTo(q[0],q[1]);edgeClip.lineTo(q[2],q[1]);edgeClip.lineTo(q[2],q[3]);edgeClip.lineTo(q[0],q[3]);edgeClip.lineTo(q[0],q[1]);edgeClip.endFill();}
            edge.setMask(edgeClip);
        }
        var screen:Object=target.getBounds(host);
        var cols:Number=Math.max(3,Math.min(24,Math.ceil((screen.xMax-screen.xMin)/44)));
        var rows:Number=Math.max(2,Math.min(14,Math.ceil((screen.yMax-screen.yMin)/44)));
        var verts:Array=[];
        for(var yy:Number=0;yy<=rows;++yy)for(var xx:Number=0;xx<=cols;++xx){
            var gx:Number=xx*24/cols,gy:Number=yy*14/rows;
            var n:Number=.5+.17*Math.sin(gx*.79+gy*.87)+.14*Math.sin(gx*1.73-gy*1.27)+.11*Math.cos(gx*2.91+gy*2.13);
            verts.push({x:b.xMin+xx*(b.xMax-b.xMin)/cols,y:b.yMin+yy*(b.yMax-b.yMin)/rows,v:Math.max(.04,Math.min(.96,n))});
        }
        nodes.push({target:target,mask:mask,edge:edge,edgeClip:edgeClip,b:b,cols:cols,rows:rows,verts:verts});
    }
    function addText(field:TextField):Void {
        // TextField has no MovieClip mask API. A passive paint layer lets text
        // beside an unchanged background participate in the same phase.
        // The actual input control and all its callbacks stay in place.
        if(!OuroborosTheme.text(field) || field._visible==false || field._alpha<=0)return;
        var p:MovieClip=field._parent;
        var shell:MovieClip=p.createEmptyMovieClip("__OuroborosFogText"+generation+"_"+nodes.length,p.getNextHighestDepth());
        owner.live.passive(shell);
        shell._x=field._x;shell._y=field._y;shell._rotation=field._rotation;
        shell._xscale=field._xscale;shell._yscale=field._yscale;shell._alpha=field._alpha;
        shell.createTextField("label",1,0,0,field._width*100/Math.max(1,Math.abs(field._xscale)),field._height*100/Math.max(1,Math.abs(field._yscale)));
        var copy:TextField=shell.label;
        copy.embedFonts=field.embedFonts;copy.multiline=field.multiline;copy.wordWrap=field.wordWrap;
        copy.selectable=false;copy.type="dynamic";copy.setNewTextFormat(field.getNewTextFormat());
        copy.html=field.html;
        if(field.html)copy.htmlText=field.htmlText;
        else {copy.text=field.text;copy.setTextFormat(field.getTextFormat());}
        copy.scroll=field.scroll;copy.hscroll=field.hscroll;
        var before:Number=nodes.length;add(shell);
        if(nodes.length==before){shell.removeMovieClip();return;}
        nodes[before].sourceText=field;nodes[before].textAlpha=field._alpha;field._alpha=0;
    }
    function backdrop(node:MovieClip):Boolean {
        if(node.__OuroborosTransientControl==true || node.__OuroborosLocalReveal==true)return false;
        var name:String=String(node._name).toLowerCase();
        return node.__OuroborosBackdrop==true || name=="backgroundmovie" ||
            name=="backgroundimage" || name=="mainart" || name.indexOf("wallpaper")>=0 ||
            name.indexOf("blur")>=0 || name.indexOf("darken")>=0 ||
            node.__OuroborosAmbient==true || name.indexOf("mist")>=0;
    }
    function containsStable(node:MovieClip,depth:Number):Boolean {
        if(persistent(node))return true;
        if(node.__OuroborosTransientControl==true || node.__OuroborosLocalReveal==true)return false;
        if(backdrop(node))return true;
        if(depth>=14)return false;
        for(var key:String in node){
            var child=node[key];
            if(OuroborosTheme.clip(child) && child._parent==node && child!=node &&
                key.indexOf("__OuroborosFog")!=0 && containsStable(child,depth+1))return true;
        }
        return false;
    }
    function contentScope():String {
        var k:String=owner.kind.toLowerCase();
        if(k.indexOf("startmenu")>=0 || k.indexOf("mainmenu")>=0)return "main-panel";
        if(k.indexOf("journal")>=0 || k.indexOf("pause")>=0)return "journal-content";
        return "all";
    }
    function persistent(node:MovieClip):Boolean {
        if(node.__OuroborosStationaryFrame79==true)return true;
        if(scopeName=="all")return false;
        if(node.__OuroborosPersistentNav==true || node.__OuroborosStationaryFrame79==true || node.__OuroborosSharedShell79==true)return true;
        var name:String=String(node._name).toLowerCase();
        if(scopeName=="main-panel")return name=="mainrowbackground_mc" ||
            name=="mainlist" || name=="mainlistholder" || name=="logo_mc" ||
            name=="gamelogo_mc" || name=="versiontext" || name=="hversiontext" ||
            name=="footerrule_mc" || name=="footerlowerrule_mc" ||
            name=="__ouroborosmaincaption60";
        if(scopeName=="journal-content")return name=="queststab" || name=="statstab" ||
            name=="systemtab" || name=="__ouroborospanel" ||
            name=="__ouroborosedging" || name=="__ouroborosfooter";
        return false;
    }
    function covered(node:MovieClip):Boolean {
        var p:MovieClip=node;
        for(var k:Number=0;k<20 && OuroborosTheme.clip(p);++k){
            for(var i:Number=0;i<nodes.length;++i)if(nodes[i].target==p)return true;
            if(p==host)break;p=p._parent;
        }
        return false;
    }
    function collect(node:MovieClip,depth:Number):Void {
        if(!OuroborosTheme.clip(node) || node==owner.driver || depth>14 ||
           (node._visible==false && !(node==host && host.__OuroborosGateStart!=undefined)) || node._alpha<=0 || node.__OuroborosLocalReveal==true || backdrop(node) || persistent(node) || covered(node))return;
        var name:String=String(node._name);
        if(name.indexOf("__OuroborosFog")==0)return;
        // A changed component owns its frame. Descend only past genuinely
        // persistent backgrounds or navigation, never past art just for being metal.
        var stableChildren:Boolean=containsStable(node,0);
        if(!stableChildren && (node.__crLoaded==true || node.__OuroborosComponent==true)){add(node);return;}
        var b:Object=node.getBounds(host),w:Number=b.xMax-b.xMin,h:Number=b.yMax-b.yMin;
        var broad:Boolean=node==host || node==host.Menu_mc ||
            name.indexOf("Fader")>=0 || (w>=1100 && h>=620);
        var clips:Array=[],fields:Array=[],hasText:Boolean=false;
        for(var key:String in node){
            var c=node[key];
            if(OuroborosTheme.clip(c) && c._parent==node && c!=node && key.indexOf("__cr")!=0 && key.indexOf("__OuroborosFog")!=0)clips.push(c);
            else if(OuroborosTheme.text(c) && c._parent==node && c._visible!=false && c._alpha>0){hasText=true;fields.push(c);}
        }
        // Never mask root/Menu_mc/fader or any full-stage wallpaper wrapper.
        // The only large accepted components are explicitly authored panels.
        if(!broad && !stableChildren && (hasText || clips.length==0 || name.toLowerCase().indexOf("meter")>=0))add(node);
        else {
            for(var i:Number=0;i<clips.length;++i)collect(clips[i],depth+1);
            for(var j:Number=0;j<fields.length;++j)addText(fields[j]);
        }
    }
    function begin(out:Boolean,callback:Function,milliseconds:Number):Void {
        stop();if(duration<=0 || (owner.journal() && !OuroborosMenuLayout.interiorMotion59)){if(callback!=undefined)callback();return;}
        generation++;started=getTimer();active=true;closing=out==true;finish=callback;
        var journal:Boolean=contentScope()=="journal-content";
        span=(milliseconds==undefined?duration:milliseconds)/(closing || journal?1:1.08);
        collect(host,0);
        // Install the first mask synchronously; no one-frame flash at entry.
        for(var i:Number=0;i<nodes.length;++i)draw(nodes[i],out?1:0);
        if(nodes.length==0){active=false;if(callback!=undefined)callback();}
    }
    function busy():Boolean {return active || pending!=undefined || terminalPending!=undefined || settling>0 || host.__OuroborosFogClosed==true;}
    // A notification owns its complete supplied panel, including its backing.
    function reveal(items:Array):Void {
        stop();if(duration<=0 || (owner.journal() && !OuroborosMenuLayout.interiorMotion59))return;
        generation++;started=getTimer();span=duration/1.08;
        for(var i:Number=0;i<items.length;++i)add(items[i]);
        for(var j:Number=0;j<nodes.length;++j)draw(nodes[j],0);
        active=nodes.length>0;
    }
    function advanceLocal():Void {
        if(!active)return;
        var t:Number=Math.max(0,Math.min(1,(getTimer()-started)/span));
        for(var i:Number=0;i<nodes.length;++i)draw(nodes[i],t*t*(3-2*t));
        if(t>=1)stop();
    }
    // Native notification timelines still own their queues and lifetime.
    // Map their exit visibility to a complete panel mask instead of leaving
    // the backing outside the ornament/text dissolve.
    function localVisibility(items:Array,visibility:Number,exactProgress:Boolean):Void {
        if(duration<=0 || (owner.journal() && !OuroborosMenuLayout.interiorMotion59))return;
        if(nodes.length==0)generation++;
        if(nodes.length==0 || exactProgress==true)for(var i:Number=0;i<items.length;++i)add(items[i]);
        var p:Number=Math.max(0,Math.min(1,visibility));
        var phase:Number=exactProgress==true?p:p*p*(3-2*p);
        for(var j:Number=0;j<nodes.length;++j)draw(nodes[j],phase);
        active=false;
    }
    function curve(t:Number):Number {
        // Match the shipped Load-panel curve; Journal/HUD keep their existing curve.
        return contentScope()=="main-panel"?t*t*t*(t*(t*6-15)+10):t*t*(3-2*t);
    }
    function request(call:Object):Boolean {
        if(forwarding || duration<=0 || (owner.journal() && !OuroborosMenuLayout.interiorMotion59))return false;
        if(busy())return true; // retain the first request, consume subsequent input
        pending=call;terminalCalls={};host.__OuroborosExitFinished=false;
        scopeName=call.scope==undefined?(call.exit?"all":contentScope()):call.scope;
        _global.__OuroborosActionOwner=this;
        begin(true,function(){},duration);
        // Home has no outgoing subpanel. Open Load/New Game immediately and
        // reveal only that new panel; never dissolve the standing navigation.
        if(!active && pending!=undefined)dispatch();
        return true;
    }
    function requestTerminal(call:Object):Boolean {
        // A scoped confirmation can commit a real load/new game. Its native
        // action still needs a full exit, even when called inside dispatch.
        if(forwarding && scopeName!="all"){queueTerminal(call);return true;}
        // Asynchronous native validation can finish while the new panel is
        // forming. Retain that completion rather than dropping a load/save.
        if(busy()){
            queueTerminal(call);
            return true;
        }
        return request(call);
    }
    function queueTerminal(call:Object):Void {
        if(terminalPending==undefined){terminalPending=call;return;}
        var queued:Array=[terminalPending];
        if(terminalPending.after!=undefined)queued=queued.concat(terminalPending.after);
        for(var i:Number=0;i<queued.length;++i)
            if(queued[i].node==call.node && queued[i].fn==call.fn && queued[i].args[0]==call.args[0])return;
        if(terminalPending.after==undefined)terminalPending.after=[];
        terminalPending.after.push(call);
    }
    function invoke(call:Object):Void {
        var run:Boolean=true;
        if(call.nativeCommand!=undefined){
            run=terminalCalls[call.nativeCommand]!=true;
            terminalCalls[call.nativeCommand]=true;
        }
        if(run)call.fn.apply(call.node,call.args);
        if(run && call.follow!=undefined)invoke(call.follow);
        if(run && call.release!=undefined)invoke(call.release);
        if(call.after!=undefined)for(var i:Number=0;i<call.after.length;++i)invoke(call.after[i]);
    }
    function dispatch():Void {
        var call:Object=pending;pending=undefined;
        if(call==undefined)return;
        forwarding=true;host.__OuroborosFogClosed=call.exit;
        invoke(call);
        var system:MovieClip=host.QuestJournalFader.Menu_mc.SystemFader.Page_mc;
        if(system.bMenuClosing==true && scopeName=="all")host.__OuroborosFogClosed=true;
        forwarding=false;stamp=fingerprint();
        if(terminalPending!=undefined){
            var terminal:Object=terminalPending;terminalPending=undefined;
            if(scopeName=="all" && host.__OuroborosFogClosed==true){forwarding=true;invoke(terminal);forwarding=false;}
            else{stop();settling=0;host.__OuroborosFogClosed=false;request(terminal);return;}
        }
        // Keep the empty source masks until the new native panel has settled.
        // Two unchanged movie frames let the original StartState timeline run.
        if(host.__OuroborosFogClosed!=true){
            settling=2;closing=true;
            collect(host,0);for(var j:Number=0;j<nodes.length;++j)draw(nodes[j],0);
        }
    }
    function wrap(node:MovieClip,name:String,exit:Boolean):Void {
        if(!OuroborosTheme.clip(node) || typeof(node[name])!="function" || node[name]==node["__crFog_"+name])return;
        var original:Function=node[name],self:OuroborosFogReveal=this;
        var wrapper:Function=function(){
            if(self.host.__OuroborosTitleActive==true)return true;
            var args:Array=[];for(var i:Number=0;i<arguments.length;++i)args.push(arguments[i]);
            if(exit && self.forwarding && self.scopeName!="all")
                return self.requestTerminal({node:this,fn:original,args:args,exit:true});
            if(self.forwarding || self.duration<=0 || (exit && self.host.__OuroborosFogClosed==true)){
                if(exit)self.host.__OuroborosFogClosed=true;
                return original.apply(this,args);
            }
            if(self.ticksCold())return original.apply(this,args);
            var call:Object={node:this,fn:original,args:args,exit:exit};
            if(exit?self.requestTerminal(call):self.request(call))return true;
            return original.apply(this,args);
        };
        node["__crFog_"+name]=wrapper;node[name]=wrapper;
    }
    function ticksCold():Boolean {return owner.ticks<2 && stamp=="";}
    function wrapInput(node:MovieClip):Void {
        if(!OuroborosTheme.clip(node) || typeof(node.handleInput)!="function" || (node.__crFogInput==node.handleInput || node.handleInput.__crFogInputOwner==this))return;
        var original:Function=node.handleInput,self:OuroborosFogReveal=this;
        var wrapper:Function=function(event,path){
            if(self.owner.intro!=undefined && self.owner.intro.input(event))return true;
            if(self.forwarding)return original.apply(this,arguments);
            var code:String=String(event.navEquivalent).toLowerCase();
            if(self.busy()){
                if(event.value=="keyUp"){
                    var press:Object=self.pending==undefined?undefined:self.pending.input;
                    if(press!=undefined && self.pending.node==this &&
                        (press.nav==code || (press.code!=undefined && press.code==event.code))){
                        // The physical release may precede delayed dispatch.
                        // Replay it AFTER its own press so native held-key
                        // latches cannot remain stuck after the fog exits.
                        self.pending.release={node:this,fn:original,args:[event,path]};
                        return true;
                    }
                    // A press that already ran still needs its release while
                    // its panel is dissolving or forming.
                    return original.apply(this,arguments);
                }
                return true;
            }
            if(event.value!="keyUp" && (code=="gamepad_l2" || code=="gamepad_r2" || code=="tab")){
                if(self.request({node:this,fn:original,args:[event,path],exit:false,input:{nav:code,code:event.code}}))return true;
            }
            return original.apply(this,arguments);
        };
        wrapper.__crFogInputOwner=this;wrapper.__crVerticalOwner60=original.__crVerticalOwner60;
        node.__crFogInput=wrapper;node.handleInput=wrapper;
    }
    function wrapTabChange(journal:MovieClip):Void {
        if(!OuroborosTheme.clip(journal) || typeof(journal.onTabChange)!="function" || journal.onTabChange==journal.__crFogTabChange)return;
        var original:Function=journal.onTabChange,self:OuroborosFogReveal=this;
        var wrapper:Function=function(event){
            if(self.forwarding || !self.busy())return original.apply(this,arguments);
            // CLIK emits change separately from click. It must not startPage
            // before the click's queued onTabClick has committed iCurrentTab.
            if(self.pending!=undefined && self.pending.args[0].item==event.item)
                self.pending.follow={node:this,fn:original,args:[event]};
        };
        journal.__crFogTabChange=wrapper;journal.onTabChange=wrapper;
    }
    function wrapShow(node:MovieClip,name:String):Void {
        if(!OuroborosTheme.clip(node) || typeof(node[name])!="function" || node[name]==node["__crFogShow_"+name])return;
        var original:Function=node[name],self:OuroborosFogReveal=this;
        var wrapper:Function=function(){
            var result=original.apply(this,arguments);
            if(!self.forwarding && self.pending==undefined){
                self.host.__OuroborosFogClosed=false;self.terminalCalls={};self.stamp=self.fingerprint();self.scopeName="all";self.begin(false,undefined);
            }
            return result;
        };
        node["__crFogShow_"+name]=wrapper;node[name]=wrapper;
    }
    function delegateGuard():Void {
        var delegate=_global.gfx.io.GameDelegate;
        if(typeof(delegate.call)!="function" || delegate.__crFogCall==delegate.call)return;
        var original:Function=delegate.call;
        var wrapper:Function=function(command,args,scope,callback){
            var gate:OuroborosFogReveal=_global.__OuroborosActionOwner;
            var terminal:Boolean=command=="StartNewGame" || command=="ContinueLastSavedGame" ||
                command=="LoadGame" || command=="SaveGame" || command=="QuitToMainMenu" ||
                command=="QuitToDesktop" || command=="CloseMenu";
            if(terminal && gate!=undefined && OuroborosTheme.clip(gate.host)){
                if(gate.host.__OuroborosTitleActive==true)return;
                if(gate.forwarding && gate.scopeName!="all"){
                    var deferred:Array=[];for(var d:Number=0;d<arguments.length;++d)deferred.push(arguments[d]);
                    gate.requestTerminal({node:this,fn:original,args:deferred,exit:true,nativeCommand:command});return;
                }
                if(gate.forwarding || gate.host.__OuroborosFogClosed==true){
                    gate.host.__OuroborosFogClosed=true;
                    if(gate.terminalCalls[command]==true)return;
                    gate.terminalCalls[command]=true;
                } else {
                    var a:Array=[];for(var i:Number=0;i<arguments.length;++i)a.push(arguments[i]);
                    if(gate.requestTerminal({node:this,fn:original,args:a,exit:true,nativeCommand:command}))return;
                }
            }
            return original.apply(this,arguments);
        };
        delegate.__crFogCall=wrapper;delegate.call=wrapper;
    }
    function lifecycle():Void {
        var menu:MovieClip=host.Menu_mc,journal:MovieClip=host.QuestJournalFader.Menu_mc;
        var system:MovieClip=journal.SystemFader.Page_mc;
        // Interior actions affect only their content panel. A committed
        // SAVE/LOAD/new game still receives one complete menu exit.
        wrap(journal,"onTabClick",false);wrap(journal,"ConfigPanelOpen",false);wrap(journal,"ConfigPanelClose",false);wrapTabChange(journal);wrapInput(journal);
        wrap(journal,"CloseMenu",true);wrap(journal,"DoHideMenu",false);wrapShow(journal,"DoShowMenu");
        var routes:Array=["onMainButtonPress","onMainListPress","onAcceptPress","onAcceptMousePress",
            "onCancelPress","onCancelMousePress","OnSaveLoadPanelBackClicked","OnSaveLoadPanelSelectClicked",
            "onSaveLoadListPress","ConfirmNewGame","ConfirmContinue","ConfirmLoadGame","ConfirmDeleteSave",
            "SmrContinueYes","SmrContinueNo","SmrLoadConfirmYes","SmrLoadConfirmNo","onCategoryButtonPress","onCategoryListPress",
            "ConfirmSaveGame","onQuitButtonPress","onQuitListPress",
            "SmrStartSettings","SmrCancelSettings","ConfirmDefaultSettings"];
        for(var i:Number=0;i<routes.length;++i){wrap(menu,routes[i],false);wrap(system,routes[i],false);}
        // The save timer runs after onAcceptPress returns. A completed outgoing
        // action owns that timer too; it must not schedule a second dissolve.
        wrap(menu,"FadeOutAndCall",true);wrap(menu,"FadeOutMenu",true);wrap(menu,"DoFadeOutMenu",true);
        wrapInput(menu);wrapInput(system);wrapShow(menu,"FadeInMenu");wrapShow(menu,"DoFadeInMenu");
        if(owner.kind.toLowerCase().indexOf("messagebox")>=0){
            var modal:MovieClip=owner.layout.modalOwner;
            wrap(modal,"onButtonPress",true);wrap(modal,"onButtonClick",true);wrapInput(modal);
            for(var b:Number=0;b<owner.layout.modalButtons.length;++b)wrap(owner.layout.modalButtons[b],"onRelease",true);
        }
        if(_global.__OuroborosActionOwner==undefined || !OuroborosTheme.clip(_global.__OuroborosActionOwner.host))
            _global.__OuroborosActionOwner=this;
        if(host.__OuroborosTitleActive==true)_global.__OuroborosActionOwner=this;
        delegateGuard();
    }
    function hudPhase(progress:Number):Void {
        if(isNaN(progress))return;
        progress=Math.max(0,Math.min(1,progress));
        if(progress>=1){if(hudLast<1)stop();hudLast=1;return;}
        if(hudLast<0 || hudLast>=1){stop();generation++;}
        hudLast=progress;collect(host,0);
        var phase:Number=progress*progress*(3-2*progress);
        for(var i:Number=0;i<nodes.length;++i)draw(nodes[i],phase);
    }
    function triangle(mask:MovieClip,edge:MovieClip,a:Object,b:Object,c:Object,cut:Number,phase:Number):Void {
        var v:Array=[a,b,c],poly:Array=[],cross:Array=[];
        for(var i:Number=0;i<3;++i) {
            var p:Object=v[i],q:Object=v[(i+1)%3];
            if(p.v>=cut)poly.push(p);
            if((p.v>=cut)!=(q.v>=cut)) {
                var f:Number=(cut-p.v)/(q.v-p.v);
                var hit:Object={x:p.x+(q.x-p.x)*f,y:p.y+(q.y-p.y)*f};
                poly.push(hit);cross.push(hit);
            }
        }
        if(poly.length>=3) {
            mask.beginFill(0xFFFFFF,100);mask.moveTo(poly[0].x,poly[0].y);
            for(var k:Number=1;k<poly.length;++k)mask.lineTo(poly[k].x,poly[k].y);
            mask.lineTo(poly[0].x,poly[0].y);mask.endFill();
        }
        if(cross.length==2) {
            var s:Object=cross[0],e:Object=cross[1];
            var rise:Number=10+28*phase;
            // The plume grows out of the current burn boundary, upwards.
            // Its gradient becomes transparent at the free end.
            // White changes only vapor RGB. Keep black's mask, alpha, rise and
            // silver boundary exactly, so selecting white cannot reshape it.
            edge.lineStyle();
            edge.beginGradientFill("linear",[white?0xDDE2E7:0x080B12,white?0xC7D0DB:0x030508],
                [0,72],[0,255],{matrixType:"box",x:Math.min(s.x,e.x),y:Math.min(s.y,e.y)-rise,w:Math.max(2,Math.abs(e.x-s.x)),h:rise,r:Math.PI/2});
            edge.moveTo(s.x,s.y);edge.lineTo(e.x,e.y);
            edge.lineTo(e.x+3,e.y-rise);edge.lineTo(s.x-3,s.y-rise);edge.lineTo(s.x,s.y);edge.endFill();
            edge.lineStyle(3,0x090B10,82);edge.moveTo(s.x,s.y);edge.lineTo(e.x,e.y);
            edge.lineStyle(.85,0xB8BDC7,78);edge.moveTo(s.x,s.y);edge.lineTo(e.x,e.y);
        }
    }
    function draw(entry:Object,phase:Number):Void {
        if(entry.localFade==true){entry.target._alpha=entry.originalAlpha*Math.max(0,Math.min(1,phase));return;}
        if(duration<=0){if(entry.target!=undefined)entry.target.setMask(null);return;}
        var m:MovieClip=entry.mask,e:MovieClip=entry.edge,b:Object=entry.b;
        m.clear();e.clear();
        var cut:Number=.99-phase*1.04;
        var cols:Number=entry.cols,rows:Number=entry.rows,v:Array=entry.verts;
        for(var y:Number=0;y<rows;++y)for(var x:Number=0;x<cols;++x){
            var i:Number=y*(cols+1)+x;
            triangle(m,e,v[i],v[i+1],v[i+cols+2],cut,phase);
            triangle(m,e,v[i],v[i+cols+2],v[i+cols+1],cut,phase);
        }
    }
    function tick():Void {
        if(owner.journal() && !OuroborosMenuLayout.interiorMotion59)return;
        if(owner.kind.toLowerCase().indexOf("hudmenu")>=0){
            if(host.__OuroborosHUDProgress!=undefined)hudPhase(Number(host.__OuroborosHUDProgress));
            return;
        }
        if(!supported())return;
        lifecycle();
        if(terminalPending!=undefined && pending==undefined && !active && host.__OuroborosFogClosed!=true){
            // A native save/load may deliberately remain TRANSITIONING until
            // this completion runs. Do not wait for that same state to settle.
            var terminal:Object=terminalPending;terminalPending=undefined;
            stop();settling=0;request(terminal);
        }
        if(externalExit && !busy()){
            externalExit=false;
            var self:OuroborosFogReveal=this;
            request({node:this,fn:function(){self.host.__OuroborosExitFinished=true;},args:[],exit:true,scope:host.__OuroborosExitScope48});
        }
        var next:String=fingerprint();
        if(settling>0){
            // New panels join the closed mask before their first paint.
            collect(host,0);for(var j:Number=0;j<nodes.length;++j)draw(nodes[j],0);
            var system:MovieClip=host.QuestJournalFader.Menu_mc.SystemFader.Page_mc;
            var waiting:Boolean=system.TRANSITIONING_STATE!=undefined && system.iCurrentState==system.TRANSITIONING_STATE;
            if(next!=stamp || waiting){stamp=next;settling=2;}else if(--settling==0)begin(false,undefined);
            return;
        }
        if(!closing && !active && pending==undefined && host.__OuroborosFogClosed!=true && next!=stamp){scopeName=stamp==""?"all":contentScope();stamp=next;begin(false,undefined);}
        if(!active)return;
        if(!closing)collect(host,0);
        if(host.__OuroborosGateStart!=undefined && !closing)started=getTimer();
        var t:Number=Math.max(0,Math.min(1,(getTimer()-started)/span));
        var phase:Number=curve(t);if(closing)phase=1-phase;
        for(var i:Number=0;i<nodes.length;++i)draw(nodes[i],phase);
        if(t>=1){
            active=false;finish=undefined;
            // Leave an entirely empty frame on screen, then dispatch on the
            // NEXT movie frame. No load/navigation can overtake the exit.
            if(closing && pending!=undefined){settling=-1;return;}
            if(!closing){stop();stamp=fingerprint();}
        }
    }
    function advance():Void {
        if(settling==-1){settling=0;dispatch();return;}
        tick();
    }
}
