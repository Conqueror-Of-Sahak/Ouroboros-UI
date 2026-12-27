// Artwork sprite 1217 is a sibling of the game's loading-text fader.
// Only this decorative sprite is modified. The game retains ownership of
// text, fader animation, input buttons and the loading-screen 3D model.
this._visible = false;
onEnterFrame = function() {
    var fader = this._parent.LoadingTextFader;
    var tip = fader.LoadingText;
    var content = tip.textField.text.split(" ").join("")
        .split("\t").join("").split("\r").join("").split("\n").join("");
    this._visible = fader._visible && tip._visible && content.length > 0;
    this._alpha = fader._alpha * tip._alpha / 100;
};
