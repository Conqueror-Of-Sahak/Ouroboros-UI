// Keep asset loading outside the 32 KiB AVM1 class initialization limit.
class OuroborosThemeAssets {
    function OuroborosThemeAssets() {}
    static function saveList(node:MovieClip):Boolean {
        for(var i:Number=0;i<14 && OuroborosTheme.clip(node);i++,node=node._parent){
            var instanceName:String=String(node._name).toLowerCase();
            if(instanceName.indexOf("saveload")>=0 || instanceName.indexOf("saveslist")>=0 || instanceName.indexOf("savelist")>=0 ||
               instanceName.indexOf("loadlist")>=0 || instanceName.indexOf("savegame")>=0 || instanceName.indexOf("loadgame")>=0)return true;
        }
        return false;
    }
    static function horizontalRail(node:MovieClip):Boolean{
        var bar:MovieClip=node._parent._parent;
        if(!OuroborosTheme.clip(bar))return false;
        if(String(bar._name).toLowerCase().indexOf("horizontal")>=0)return true;
        if(!OuroborosTheme.clip(bar.track))return false;
        var b:Object=bar.track.getBounds(bar);
        return b.xMax-b.xMin>2*(b.yMax-b.yMin);
    }
    static function loadArt(owner:OuroborosTheme,parent:MovieClip, clipName:String, asset:String, box:Object, behind:Boolean):MovieClip {
        if (parent[clipName] != undefined) {
            owner.fitArt(parent[clipName],box);
            return parent[clipName];
        }
        var depth:Number = behind ? -16384 : parent.getNextHighestDepth();
        if (behind && parent.getInstanceAtDepth(depth) != undefined) return undefined;
        var holder:MovieClip = parent.createEmptyMovieClip(clipName, depth);
        owner.live.passive(holder);
        holder.__OuroborosComponent=true;
        holder.__OuroborosTransientControl=asset=="prompt_plate" || asset=="dialogue_exit" ||
            asset=="selection_plate" || asset=="dialogue_selection" || asset.indexOf("engraved_")==0;
        holder.__OuroborosFrame=asset=="journal_frame" || asset=="journal_well";
        // This is a UI container's paper, not the scene wallpaper. It follows
        // the owning panel through its reveal, replacement and dismissal.
        holder.__OuroborosPanelSurface=asset=="journal_panel" || asset=="journal_surface";
        holder.__OuroborosStableArt=asset=="journal_frame" || asset=="journal_well" ||
            asset=="journal_panel" || asset=="journal_surface" || asset=="journal_footer" ||
            asset=="message_panel" || asset=="dialogue_choices" || asset.indexOf("ornate_rail")==0;
        owner.fitArt(holder,box);
        var art:MovieClip = holder.createEmptyMovieClip("art", 1);
        owner.live.passive(art);
        var loader:MovieClipLoader = new MovieClipLoader();
        var listener:Object = {};
        var self:OuroborosTheme=owner;
        listener.onLoadInit = function(target:MovieClip):Void {
            self.live.passive(target);
            var current:Object = holder.__crBox;
            self.scaleArt(target,current);
            target.__OuroborosButtonOutline=current.buttonOutline==true;
            holder.__crLoaded = true;
            if(typeof(target.__OuroborosFitSelector)=="function")target.__OuroborosFitSelector();
            if(typeof(target.__OuroborosFitArtwork)=="function")target.__OuroborosFitArtwork(current.nativeW,current.nativeH);
        };
        listener.onLoadError = function():Void { holder.__crFailed = true; };
        loader.addListener(listener);
        holder.__crLoader = loader;
        holder.__crListener = listener;
        // R43 menu chrome is isolated from the locked Player HUD assets.
        var resource:String=asset;
        var nordic:String="|journal_frame|journal_well|message_panel|dialogue_choices|selection_plate|dialogue_selection|reference_tab_r37|journal_footer|prompt_plate|dialogue_exit|ornate_rail_h|ornate_rail_v|ornate_rail_tile|ornate_rail_centre|scroll_track|scroll_thumb|";
        if(owner.kind.toLowerCase().indexOf("hudmenu")<0 &&
           (nordic.indexOf("|"+asset+"|")>=0 || asset.indexOf("engraved_")==0))resource+="_r43";
        if(asset=="selection_plate" && owner.journal()) resource="pause_selection_r46";
        if(owner.journal() && (asset=="selection_plate" || asset=="scroll_track" || asset=="scroll_thumb") && saveList(parent)){
            if(asset=="selection_plate")resource="save_focus_r55";
            else if(horizontalRail(parent))resource="save_blank_r55";
            else resource=asset=="scroll_track"?"save_track_r55":"save_thumb_r55";
        }
        loader.loadClip("Ouroboros/" + resource + ".swf", art);
        return holder;
    }

}
