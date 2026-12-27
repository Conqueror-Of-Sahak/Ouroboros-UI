// Visual ordering is separate from native IDX_* values; every action delegates.
class OuroborosSystemSidebar80 {
    var fit:OuroborosConceptSystem62;
    var page:MovieClip;
    var system:MovieClip;
    var menu:MovieClip;
    var layer:MovieClip;
    var entries:Array;
    var cursor:Number=0;
    var isStats:Boolean;
    var sideFocused:Boolean=false;
    var syncedIndex:Number=-999;
    function OuroborosSystemSidebar80(f:OuroborosConceptSystem62,p:MovieClip,stats:Boolean){
        fit=f;page=p;isStats=stats;menu=f.host.QuestJournalFader.Menu_mc;system=menu.SystemFader.Page_mc;
        layer=p.createEmptyMovieClip("ApprovedSystemSidebar80",p.getNextHighestDepth());layer.__OuroborosConcept62=true;
        if(stats&&!p.__SidebarInput80){
            p.__SidebarInput80=true;var prior:Function=p.handleInput,view:OuroborosSystemSidebar80=this;
            p.handleInput=function(event,path){
                var nav:String=String(event.navEquivalent),category:Number=this.CategoryList.selectedIndex;
                if(event.value=="keyUp")return prior.apply(this,arguments);
                if(nav=="escape"||nav=="gamepadB"||event.code==27){view.menu.onTabClick({item:view.menu.SystemTab});view.menu.TabButtonGroup.setSelectedButton(view.menu.SystemTab);return true;}
                if(view.sideFocused){
                    if(nav=="up"||nav=="down"){view.cursor=Math.max(0,Math.min(view.entries.length-1,view.cursor+(nav=="down"?1:-1)));view.render();return true;}
                    if(nav=="enter"&&event.value=="keyDown"){view.activate(view.cursor);return true;}
                    if(nav=="right"){view.sideFocused=false;view.render();return true;}
                }else{
                    if(nav=="left"&&category<3){view.sideFocused=true;for(var entryIndex:Number=0;entryIndex<view.entries.length;++entryIndex)if(view.entries[entryIndex].index==-80)view.cursor=entryIndex;view.render();return true;}
                    if(nav=="left"||nav=="right"||nav=="up"||nav=="down"){
                        var next:Number=category+(nav=="left"?-3:nav=="right"?3:nav=="up"?-1:1);
                        next=Math.max(0,Math.min(5,next));this.CategoryList.selectedIndex=next;this.onCategoryHighlight();view.page.__ApprovedLedger80.render();return true;
                    }
                }
                return prior.apply(this,arguments);
            };
        }
        if(!stats&&!p.__SidebarInput80){
            p.__SidebarInput80=true;var old:Function=p.handleInput,self:OuroborosSystemSidebar80=this;
            p.handleInput=function(event,path){
                if(this.iCurrentState==_global.SystemPage.MAIN_STATE&&event.value!="keyUp"){
                    var nav:String=String(event.navEquivalent);
                    if(nav=="up"||nav=="down"){
                        self.cursor=Math.max(0,Math.min(self.entries.length-1,self.cursor+(nav=="down"?1:-1)));
                        var n:Number=self.entries[self.cursor].index;if(n>=0)this.CategoryList.selectedIndex=n;self.render();return true;
                    }
                    if(nav=="enter"&&event.value=="keyDown"){self.activate(self.cursor);return true;}
                }
                return old.apply(this,arguments);
            };
        }
    }
    function activate(index:Number):Void {
        var record:Object=entries[index];if(record==undefined||record.disabled)return;
        if(record.index==-80){
            menu.onTabClick({item:menu.StatsTab});menu.TabButtonGroup.setSelectedButton(menu.StatsTab);return;
        }
        if(isStats){menu.onTabClick({item:menu.SystemTab});menu.TabButtonGroup.setSelectedButton(menu.SystemTab);}
        if(system.bRemapMode||system.bSavingSettings||system.bMenuClosing)return;
        system.onCategoryListPress({target:system.CategoryList});
        system.CategoryList.selectedIndex=record.index;
        system.onCategoryButtonPress({index:record.index,entry:system.CategoryList.entryList[record.index],target:system.CategoryList});
        cursor=index;syncedIndex=record.index;
    }
    function render():Void {
        var native:Array=system.CategoryList.entryList;if(!(native instanceof Array))return;
        var used:Object={},order:Array=[system.IDX_QUICKSAVE,system.IDX_SAVE,system.IDX_LOAD,system.IDX_SETTINGS,system.IDX_CONTROLS,-80,system.IDX_MOD_CONFIG];entries=[];
        for(var i:Number=0;i<order.length;++i){var n:Number=Number(order[i]);if(n==-80)entries.push({index:-80,text:"General Stats"});else if(!isNaN(n)&&native[n]!=undefined&&!used[n]){entries.push({index:n,text:native[n].text,disabled:native[n].disabled});used[n]=true;}}
        for(var j:Number=0;j<native.length;++j)if(!used[j])entries.push({index:j,text:native[j].text,disabled:native[j].disabled});
        if(!isStats){system.CategoryList_mc._alpha=0;
            var actual:Number=Number(system.CategoryList.selectedIndex);
            if(actual!=syncedIndex){for(var c:Number=0;c<entries.length;++c)if(entries[c].index==actual)cursor=c;syncedIndex=actual;}
        }
        var step:Number=Math.min(OuroborosSystemLayout82.SidebarRowHeight,(OuroborosSystemLayout82.Sidebar[3]-OuroborosSystemLayout82.QuitGap)/Math.max(1,entries.length)),self:OuroborosSystemSidebar80=this;
        for(var k:Number=0;k<entries.length;++k){
            var b:MovieClip=layer["Option"+k];if(b==undefined){b=layer.createEmptyMovieClip("Option"+k,layer.getNextHighestDepth());b.which=k;b.onRelease=function(){self.activate(this.which);};b.createTextField("label",1,0,0,1,1);}
            b._visible=true;
            var isQuit:Boolean=String(entries[k].text)=="$QUIT"||String(entries[k].text).toLowerCase()=="quit";
            var rowY:Number=OuroborosSystemLayout82.Sidebar[1]+k*step+(isQuit?OuroborosSystemLayout82.QuitGap:0);
            var r:Array=[OuroborosSystemLayout82.Sidebar[0],rowY,OuroborosSystemLayout82.Sidebar[2],step],a:Object=fit.rectangle(r,b);b.clear();
            var selected:Boolean=isStats?entries[k].index==-80:entries[k].index==Number(system.CategoryList.selectedIndex);
            if(isStats&&sideFocused)selected=k==cursor;
            if(!isStats&&system.iCurrentState==_global.SystemPage.MAIN_STATE&&entries[cursor]!=undefined&&entries[cursor].index==-80)selected=k==cursor;
            b.beginFill(selected?0x1D4B5B:0x101211,selected?45:1);b.moveTo(a.x,a.y);b.lineTo(a.x+a.w,a.y);b.lineTo(a.x+a.w,a.y+a.h);b.lineTo(a.x,a.y+a.h);b.endFill();
            b.lineStyle(.65,0xAAA493,42);b.moveTo(a.x,a.y+a.h);b.lineTo(a.x+a.w,a.y+a.h);
            if(selected){b.lineStyle(2*fit.S,0x73CFE5,100);b.moveTo(a.x,a.y+5*fit.S);b.lineTo(a.x,a.y+a.h-5*fit.S);}
            var value:String=String(entries[k].text),keys:Array=["$QUICKSAVE","$SAVE","$LOAD","$SETTINGS","$CONTROLS","$MOD CONFIGURATION","$QUIT"],names:Array=["Quicksave","Save","Load","Settings","Controls","Mod Configuration","Quit"];
            for(var t:Number=0;t<keys.length;++t)if(value==keys[t])value=names[t];
            if(typeof(b.label.SetText)=="function")b.label.SetText(value);else b.label.text=value;
            fit.field(b.label,[126,rowY+6,254,step-10],24,"left");fit.fitLine(b.label,20);b.label.selectable=false;b._alpha=entries[k].disabled?45:100;
        }
        for(var extra:Number=entries.length;extra<20;++extra)if(layer["Option"+extra]!=undefined)layer["Option"+extra]._visible=false;
    }
}
