// Compatibility handoff for an original HTML document winning a file conflict.
(function(){'use strict';
window.firstInitDom=window.updateFlaskData=window.setWidgetSettings=window.setWidgetSettingsInit=window.setWidgetFont=window.Show=window.Hide=function(){};
const hide=function(){document.documentElement.style.setProperty('opacity','0','important');document.documentElement.style.setProperty('pointer-events','none','important');};
hide();document.addEventListener('DOMContentLoaded',hide);
}());
