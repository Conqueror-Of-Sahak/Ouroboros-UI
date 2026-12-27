// LocationFader's native TR lock handles screen aspect ratio and safe area.
// Correct only the obsolete ribbon offset applied by SetLocationText.
onEnterFrame = function() {
    this._x = 0;
    this._y = 0;
};
