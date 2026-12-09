/* WRESTLING BUZZ: click sounds for the main site (outside Free World). Synthesised, nothing to download.
   Free World has its own sounds (fw-sound.js), so taps inside it are skipped here. Uses the same on/off setting as Free World. */
(function(){
"use strict";
if(window.WBSound) return;
var KEY = "fw_sound", ctx = null, out = null, enabled = true, last = 0;
try{ enabled = localStorage.getItem(KEY) !== "0"; }catch(e){}
function ac(){
  if(ctx) return ctx; var AC = window.AudioContext || window.webkitAudioContext; if(!AC) return null;
  try{ ctx = new AC(); out = ctx.createGain(); out.gain.value = 1; out.connect(ctx.destination); }catch(e){ ctx = null; }
  return ctx;
}
function click(){
  if(!enabled || !ac()) return; if(ctx.state === "suspended") ctx.resume();
  var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.setValueAtTime(1250, t); o.frequency.exponentialRampToValueAtTime(760, t + 0.06);
  g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.07); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.09);
}
document.addEventListener("click", function(e){
  var el = e.target; if(!el || !el.closest) return; if(el.closest("#fw-root, #fw-panel, .fwpanel")) return;
  var b = el.closest("button, a[href], select, summary, [role=button], [role=tab], .chip, input[type=checkbox], input[type=radio]");
  if(!b || b.disabled || b.getAttribute("aria-disabled") === "true") return;
  var now = Date.now(); if(now - last < 60) return; last = now; click();
}, true);
window.WBSound = {setEnabled:function(on){ enabled = !!on; try{ localStorage.setItem(KEY, enabled ? "1" : "0"); }catch(e){} }, isEnabled:function(){ return enabled; }};
})();
