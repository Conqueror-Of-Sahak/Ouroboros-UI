// The accordion is a view of TitleList's real records. Native quest IDs,
// objective requests, tracking, filters and map callbacks remain authoritative.
class OuroborosQuestLedger80 {
    var fit:OuroborosConceptWorld62;
    var page:MovieClip;
    var list:MovieClip;
    var layer:MovieClip;
    var rows:Array;
    var controls:Array;
    var opened:Object;
    var cursor:Number=0;
    var offset:Number=0;
    var lastSelected:Number=-2;
    var familyNames:Array;
    var familyKeys:Array;
    var viewportHeight:Number=618;
    var familyHeight:Number=55;
    var questHeight:Number=31;
    function OuroborosQuestLedger80(f:OuroborosConceptWorld62,p:MovieClip){
        fit=f;page=p;list=p.TitleList;opened={};controls=[];rows=[];
        familyNames=["Main Quest","College of Winterhold","Companions","Thieves Guild","Dark Brotherhood","Daedric Quests","Civil War","Dawnguard","Dragonborn","Side Quests"];
        familyKeys=["main","college","companions","thieves","brotherhood","daedric","civilwar","dawnguard","dragonborn","side"];
        layer=p.createEmptyMovieClip("ApprovedQuestLedger80",p.getNextHighestDepth());layer.__OuroborosConcept62=true;
        var mask:MovieClip=p.createEmptyMovieClip("ApprovedQuestMask80",p.getNextHighestDepth()),r:Object=fit.rect(mask,[113,185,527,618]);
        mask.beginFill(0xFFFFFF);mask.moveTo(r.x,r.y);mask.lineTo(r.x+r.w,r.y);mask.lineTo(r.x+r.w,r.y+r.h);mask.lineTo(r.x,r.y+r.h);mask.endFill();layer.setMask(mask);
        var self:OuroborosQuestLedger80=this,old:Function=p.handleInput;
        p.handleInput=function(event,path){
            var focus=_global.gfx.managers.FocusHandler.instance.getFocus(0),nav:String=String(event.navEquivalent);
            if(focus==self.list&&event.value!="keyUp"&&self.rows.length>0){
                if(nav=="up"||nav=="down"){self.cursor=Math.max(0,Math.min(self.rows.length-1,self.cursor+(nav=="down"?1:-1)));self.ensureVisible();self.choose(false);return true;}
                if(nav=="enter"&&event.value=="keyDown"){self.choose(true);return true;}
                if(nav=="right"&&self.rows[self.cursor].header){self.openOnly(self.rows[self.cursor].family,true);self.render();return true;}
                if(nav=="left"){var family:Number=self.rows[self.cursor].family;self.opened[family]=false;self.render();self.cursor=self.findHeader(family);self.ensureVisible();self.render();return true;}
            }
            return old.apply(this,arguments);
        };
        var wheel:Object={};wheel.onMouseWheel=function(d){if(self.fit.visible(self.page)&&self.layer.hitTest(_root._xmouse,_root._ymouse,true)){self.offset=Math.max(0,self.offset+(d<0?46:-46));self.render();}};
        Mouse.addListener(wheel);layer.onUnload=function(){Mouse.removeListener(wheel);};
    }
    function family(type:Number):Number {var map:Array=[9,0,1,3,4,2,9,5,9,6,7,8];return isNaN(type)||map[type]==undefined?9:map[type];}
    function findHeader(f:Number):Number {for(var i:Number=0;i<rows.length;++i)if(rows[i].header&&rows[i].family==f)return i;return 0;}
    function selectNative(index:Number):Boolean {
        if(index<0||list.entryList[index]==undefined)return false;
        // This is the sequence used by QuestsPage.PopulateTitleList itself.
        list.RestoreScrollPosition(index,true);list.UpdateList();
        if(list.selectedEntry!=list.entryList[index]||list.centeredEntry!=list.entryList[index])return false;
        page.onQuestHighlight();lastSelected=index;return true;
    }
    function choose(activate:Boolean):Void {
        var row:Object=rows[cursor];if(row==undefined)return;
        if(row.header){if(activate){openOnly(row.family,!opened[row.family]);render();cursor=findHeader(row.family);ensureVisible();}return;}
        if(selectNative(row.index)&&activate)page.onTitleListSelect();render();
    }
    function openOnly(group:Number,value:Boolean):Void {opened={};if(value)opened[group]=true;}
    function ensureVisible():Void {
        if(rows[cursor]==undefined)return;var r:Object=rows[cursor];
        if(r.y<offset)offset=r.y;else if(r.y+r.h>offset+viewportHeight)offset=r.y+r.h-viewportHeight;
    }
    function label(parent:MovieClip,name:String,value:String,r:Array,size:Number):Void {
        if(parent[name]==undefined)parent.createTextField(name,parent.getNextHighestDepth(),0,0,1,1);
        var tf:TextField=parent[name];if(typeof(tf.SetText)=="function")tf.SetText(value);else tf.text=value;
        fit.text(tf,r,size,"left",false);tf.selectable=false;tf._visible=true;
    }
    function render():Void {
        var entries:Array=list.entryList;if(!(entries instanceof Array))return;
        list._alpha=0;
        var groups:Array=[[],[],[],[],[],[],[],[],[],[]],total:Number=0;
        for(var i:Number=0;i<entries.length;++i){var e:Object=entries[i];if(e==undefined||e.divider==true||e.formID==undefined)continue;groups[family(Number(e.type))].push(i);++total;}
        var selected:Number=Number(list.selectedIndex),changed:Boolean=selected!=lastSelected;
        if(changed&&entries[selected]!=undefined){openOnly(family(Number(entries[selected].type)),true);lastSelected=selected;}
        rows=[];var y:Number=0;
        for(var g:Number=0;g<10;++g){if(groups[g].length==0)continue;rows.push({header:true,family:g,y:y,h:familyHeight});y+=familyHeight;
            if(opened[g])for(var j:Number=0;j<groups[g].length;++j){var index:Number=groups[g][j];rows.push({header:false,family:g,index:index,y:y,h:questHeight});if(changed&&index==selected)cursor=rows.length-1;y+=questHeight;}}
        cursor=Math.max(0,Math.min(cursor,rows.length-1));if(changed)ensureVisible();offset=Math.max(0,Math.min(offset,Math.max(0,y-viewportHeight)));
        var self:OuroborosQuestLedger80=this;
        for(var k:Number=0;k<rows.length;++k){var row:Object=rows[k],mc:MovieClip=controls[k];
            if(mc==undefined){mc=layer.createEmptyMovieClip("Row"+k,layer.getNextHighestDepth());controls[k]=mc;mc.which=k;
                mc.onRelease=function(){self.cursor=this.which;self.choose(true);};mc.onRollOver=function(){self.cursor=this.which;if(!self.rows[this.which].header)self.choose(false);};}
            mc._visible=row.y+row.h>=offset&&row.y<offset+viewportHeight;if(!mc._visible)continue;
            var yy:Number=185+row.y-offset,target:Object=fit.rect(layer,[113,yy,527,row.h]);
            mc._x=target.x;mc._y=target.y;
            var a:Object=fit.rect(mc,[113,yy,527,row.h]);mc.clear();
            var isSelected:Boolean=!row.header&&row.index==selected;
            mc.beginFill(isSelected?0x294653:0x101313,isSelected?62:8);mc.moveTo(a.x,a.y);mc.lineTo(a.x+a.w,a.y);mc.lineTo(a.x+a.w,a.y+a.h);mc.lineTo(a.x,a.y+a.h);mc.endFill();
            mc.lineStyle(.7,0x73776D,40);mc.moveTo(a.x,a.y+a.h);mc.lineTo(a.x+a.w,a.y+a.h);
            // Whole PNGs may have transparent padding. The real input target
            // stays the bounded row, never the padded image's large canvas.
            var hit:MovieClip=mc.Hit82;if(hit==undefined)hit=mc.createEmptyMovieClip("Hit82",mc.getNextHighestDepth());hit.clear();
            hit.beginFill(0xFFFFFF);hit.moveTo(a.x,a.y);hit.lineTo(a.x+a.w,a.y);hit.lineTo(a.x+a.w,a.y+a.h);hit.lineTo(a.x,a.y+a.h);hit.endFill();hit._visible=false;mc.hitArea=hit;
            var art:MovieClip=mc.Art;
            if(row.header){
                art=fit.original(mc,"Art","journal-strip-"+familyKeys[row.family],[113,yy,527,familyHeight]);
                if(art!=undefined){art._visible=true;art.swapDepths(0);}
                label(mc,"Label",familyNames[row.family],[113,yy+(familyHeight-32)/2,478,32],23);
                if(mc.Mark!=undefined)mc.Mark._visible=false;
                var arrow:MovieClip=mc.Chevron82;if(arrow==undefined)arrow=mc.createEmptyMovieClip("Chevron82",mc.getNextHighestDepth());arrow._visible=true;arrow.clear();
                var cr:Object=fit.rect(arrow,[607,yy+(familyHeight-14)/2,22,14]),u:Number=cr.w/22;
                arrow.lineStyle(1.8*u,0xCCCFC5,100);arrow.moveTo(cr.x+2*u,cr.y+(opened[row.family]?11:3)*u);arrow.lineTo(cr.x+11*u,cr.y+(opened[row.family]?3:11)*u);arrow.lineTo(cr.x+20*u,cr.y+(opened[row.family]?11:3)*u);
            }else{
                if(art!=undefined)art._visible=false;if(mc.Chevron82!=undefined)mc.Chevron82._visible=false;
                label(mc,"Label",String(entries[row.index].text),[139,yy+3,456,26],20);
                label(mc,"Mark",entries[row.index].completed?"✓":entries[row.index].active?"◆":"",[608,yy+4,25,24],17);
            }
        }
        for(var n:Number=rows.length;n<controls.length;++n)controls[n]._visible=false;
        page.__ApprovedQuestCount80=total;
    }
}
