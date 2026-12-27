// R80 presentation of the real StatsPage.CategoryList.entryList[*].stats data.
// Verified against the user's SkyUI 6.11 quest_journal.swf. No sample values.
class OuroborosLedger80 {
    var fit:OuroborosConceptSystem62;
    var page:MovieClip;
    var layer:MovieClip;
    var offsets:Array;
    var cards:Array;
    function OuroborosLedger80(f:OuroborosConceptSystem62,p:MovieClip){
        fit=f;page=p;offsets=[0,0,0,0,0,0];cards=[];
        layer=p.createEmptyMovieClip("ApprovedLedger80",p.getNextHighestDepth());
        layer.__OuroborosConcept62=true;
        var self:OuroborosLedger80=this;
        page.__LedgerNativeStick80=page.onRightStickInput;
        page.onRightStickInput=function(x,y){if(Math.abs(y)>.25)self.scroll(Number(this.CategoryList.selectedIndex),y<0?1:-1);};
        var wheel:Object={};wheel.onMouseWheel=function(delta){
            if(!self.fit.visible(self.page))return;
            for(var i:Number=0;i<self.cards.length;++i)if(self.cards[i].hitTest(_root._xmouse,_root._ymouse,true)){self.scroll(i,delta<0?1:-1);break;}
        };Mouse.addListener(wheel);layer.onUnload=function(){Mouse.removeListener(wheel);};
    }
    function scroll(i:Number,d:Number):Void {
        var cats:Array=page.CategoryList.entryList;if(!(cats instanceof Array)||cats[i]==undefined)return;
        offsets[i]=Math.max(0,Math.min(Math.max(0,cats[i].stats.length-4),offsets[i]+d));
        page.CategoryList.selectedIndex=i;page.onCategoryHighlight();render();
    }
    function label(parent:MovieClip,name:String,value:String,r:Array,size:Number,align:String):TextField {
        var f:TextField=parent[name];if(f==undefined){parent.createTextField(name,parent.getNextHighestDepth(),0,0,1,1);f=parent[name];}
        if(f.text!=value){if(typeof(f.SetText)=="function")f.SetText(value);else f.text=value;}fit.field(f,r,size,align);f.wordWrap=false;f.multiline=false;f.hscroll=0;return f;
    }
    function render():Void {
        var cats:Array=page.CategoryList.entryList;if(!(cats instanceof Array))return;
        page.CategoryList_mc._alpha=0;page._StatsList._alpha=0;
        fit.hideOld(page);layer._visible=true;
        label(layer,"Heading","General Stats",[OuroborosSystemLayout82.StatsColumns[0],OuroborosSystemLayout82.PrimaryHeading[1],510,36],32,"left");
        // Reposition a genuine native identity field only when the page exposes one.
        // No Dovahkiin/example identity is supplied by this runtime adapter.
        var identity=fit.first(page,["PlayerInfoText","PlayerInfo","CharacterNameText"]);
        var identityText:TextField=OuroborosTheme.text(identity)?identity:fit.fieldOf(identity);
        if(OuroborosTheme.text(identityText))fit.field(identityText,OuroborosSystemLayout82.Identity,24,"right");
        for(var i:Number=0;i<Math.min(6,cats.length);++i){
            var card:MovieClip=cards[i],self:OuroborosLedger80=this;
            if(card==undefined){card=layer.createEmptyMovieClip("Section"+i,layer.getNextHighestDepth());cards[i]=card;}
            var x:Number=OuroborosSystemLayout82.StatsColumns[i<3?0:1],y:Number=OuroborosSystemLayout82.StatsSectionY[i%3],w:Number=OuroborosSystemLayout82.StatsWidth;
            // Keep the section itself out of button mode so its paging buttons
            // receive mouse events. Only the heading selects the category.
            var heading:MovieClip=card.SelectHeading;
            if(heading==undefined){heading=card.createEmptyMovieClip("SelectHeading",card.getNextHighestDepth());heading.which=i;heading.onRelease=function(){self.page.CategoryList.selectedIndex=this.which;self.page.onCategoryHighlight();self.render();};}
            var headingHit:Object=fit.rectangle([x,y,w,36],heading);heading.clear();heading.beginFill(0,0);heading.moveTo(headingHit.x,headingHit.y);heading.lineTo(headingHit.x+headingHit.w,headingHit.y);heading.lineTo(headingHit.x+headingHit.w,headingHit.y+headingHit.h);heading.lineTo(headingHit.x,headingHit.y+headingHit.h);heading.endFill();
            card.clear();
            label(card,"Title",String(cats[i].text),[x,y,w-72,40],30,"left");
            var data:Array=cats[i].stats;if(!(data instanceof Array))data=[];
            offsets[i]=Math.max(0,Math.min(offsets[i],Math.max(0,data.length-4)));
            for(var j:Number=0;j<4;++j){
                var row:Object=data[offsets[i]+j],ry:Number=y+41+j*OuroborosSystemLayout82.StatsRowHeight,h:Number=OuroborosSystemLayout82.StatsRowHeight-1;
                label(card,"Name"+j,row==undefined?"":String(row.text),[x+9,ry,402,h],23,"left");
                label(card,"Value"+j,row==undefined||row.value==undefined?"":String(row.value),[x+420,ry,80,h],23,"right");
                if(row!=undefined){var b:Object=fit.rectangle([x+9,ry+h,w-9,1],card);card.lineStyle(fit.S,0xB4AD96,60);card.moveTo(b.x,b.y);card.lineTo(b.x+b.w,b.y);}
            }
            for(var dir:Number=0;dir<2;++dir){var key:String=dir==0?"Prev":"Next",button:MovieClip=card[key];
                if(button==undefined){button=card.createEmptyMovieClip(key,card.getNextHighestDepth());button.which=i;button.delta=dir==0?-4:4;button.onRelease=function(){self.scroll(this.which,this.delta);};}
                button._visible=data.length>4;label(button,"Text",dir==0?"‹":"›",[x+438+dir*32,y+3,29,28],23,"center");
                var hit:Object=fit.rectangle([x+438+dir*32,y+3,29,28],button);button.clear();button.beginFill(0,0);button.moveTo(hit.x,hit.y);button.lineTo(hit.x+hit.w,hit.y);button.lineTo(hit.x+hit.w,hit.y+hit.h);button.lineTo(hit.x,hit.y+hit.h);button.endFill();
            }
        }
    }
}
