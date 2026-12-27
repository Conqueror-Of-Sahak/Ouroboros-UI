// Passive loading ground, owned exclusively by the before-MistMenu pass.
// Native InstallBookBackground supplies the authored dark landscape.
class OuroborosConceptBackdrop62 {
    static function main(host:MovieClip):Void {
        host.__OuroborosBackdrop=true;
        host.__OuroborosConceptBackdrop62=true;
        // Keep UI advances enabled for asynchronous MovieClipLoader callbacks.
        // The artwork itself has no animation or colour/brightness transform.
        host.__OuroborosAnimatedBackdrop=true;
        // Original 96-frame / 20-second reflected-water sequence, below the
        // native loading model. Current plaques have their own light receivers.
        host.__OuroborosCurrentMetal70=true;
        var water:MovieClip=host.createEmptyMovieClip("WaterCaustics37",900);
        water.enabled=false;water.tabEnabled=false;water.hitTestDisable=true;
        water.loadMovie("Ouroboros/water_caustics_r37.swf");
        host.__OuroborosSynchronizedLightR11=false;
        host.__OuroborosLoadingFrameAlphaR42=0;
        host.__OuroborosLoadingFrameProgressR43=0;
        host.__OuroborosResetLoadingR42=function():Void {
            this.__OuroborosLoadingFrameAlphaR42=0;
            this.__OuroborosLoadingFrameProgressR43=0;
        };
    }
}
