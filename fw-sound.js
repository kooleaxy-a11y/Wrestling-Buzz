/* WRESTLING BUZZ FREE WORLD: sound (Phase 17). Everything is synthesised with Web Audio, so there is nothing to download.
   Button clicks, doors, footsteps, car engine, and, ONLY when the site music is off, the sounds of the world:
   city hum, wind, waves at the beach, birds by day, crickets at night, a quiet room tone indoors.
   Players can switch all of it off in the Free World menu. Needs freeworld.js (it calls start / frame / stop). */
(function(){
"use strict";
var KEY = "fw_sound", S = null, ctx = null, out = null, amb = null, noiseBuf = null, L = {}, eng = null;
var enabled = true, musicOn = false, musT = 0, birdT = 3, stepT = 0, wired = false, lastX = null, lastZ = null, mv = 0;
try{ enabled = localStorage.getItem(KEY) !== "0"; }catch(e){}
function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
function ac(){
  if(ctx) return ctx; var AC = window.AudioContext || window.webkitAudioContext; if(!AC) return null;
  try{ ctx = new AC(); }catch(e){ ctx = null; return null; }
  out = ctx.createGain(); out.gain.value = enabled ? 1 : 0; out.connect(ctx.destination); amb = ctx.createGain(); amb.gain.value = 0; amb.connect(out);
  var n = ctx.sampleRate*2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), last = 0;
  for(var i = 0; i < n; i++){ var w = Math.random()*2 - 1; last = (last + 0.04*w)/1.04; d[i] = last*3.2; } noiseBuf = b;   /* soft, brown-ish noise */
  try{ layers(); }catch(e){}
  return ctx;
}
function noiseSrc(){ var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.loopStart = Math.random(); s.start(0, Math.random()); return s; }
function layer(name, filt, f, q){ var s = noiseSrc(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); fl.type = filt; fl.frequency.value = f; if(q) fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(amb); L[name] = g; return g; }
function lfo(rate, depth, target){ var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(target); o.start(); return o; }
function layers(){
  layer("city", "lowpass", 700, 0.4); layer("wind", "bandpass", 650, 0.6); layer("room", "lowpass", 380, 0.3);
  var wv = layer("wave", "lowpass", 900, 0.5), wm = ctx.createGain(); wm.gain.value = 0.5; /* waves swell slowly */
  var wo = ctx.createOscillator(), wg = ctx.createGain(); wo.frequency.value = 0.11; wg.gain.value = 0.45; wo.connect(wg); wg.connect(wv.gain); wo.start();
  var co = ctx.createOscillator(), cg = ctx.createGain(), cl = ctx.createGain(); co.type = "sine"; co.frequency.value = 4300; cg.gain.value = 0.5; co.connect(cg); cg.connect(cl); cl.gain.value = 0; L.cricket = cl; cl.connect(amb);
  lfo(11, 0.5, cg.gain); co.start();   /* crickets: a tone pulsing 11 times a second */
  var wi = L.wind; lfo(0.17, 0.4, wi.gain);
}
function tone(f0, f1, dur, vol, type, when){
  var c = ctx, t = c.currentTime + (when || 0), o = c.createOscillator(), g = c.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f0, t); if(f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function burst(freq, dur, vol, type, when){
  var c = ctx, t = c.currentTime + (when || 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseBuf; f.type = type || "lowpass"; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
var SFX = {
  click:function(){ tone(1250, 760, 0.06, 0.09, "sine"); burst(2600, 0.02, 0.05, "highpass"); },
  buy:function(){ tone(1568, 0, 0.32, 0.1, "sine"); tone(2093, 0, 0.32, 0.09, "sine", 0.08); tone(2637, 0, 0.5, 0.09, "sine", 0.16); burst(5000, 0.05, 0.05, "highpass", 0.02); },
  error:function(){ tone(190, 130, 0.2, 0.09, "sawtooth"); },
  door:function(){ burst(360, 0.28, 0.22, "lowpass"); tone(95, 60, 0.3, 0.3, "sine"); tone(1900, 1500, 0.05, 0.05, "square", 0.01); },
  ding:function(){ tone(1320, 0, 0.5, 0.08, "sine"); tone(1760, 0, 0.6, 0.06, "sine", 0.1); },
  step:function(indoor){ burst(indoor ? 330 : 900, 0.07, (indoor ? 0.07 : 0.06)*(musicOn ? 0.7 : 1)*(0.8 + Math.random()*0.4), "lowpass"); if(!indoor) burst(2200, 0.02, 0.025, "bandpass"); }
};
function play(name, a){
  if(!enabled) return; if(!ctx && !ac()) return; if(ctx.state === "suspended") ctx.resume();
  try{ if(SFX[name]) SFX[name](a); }catch(e){}
}
function chirp(){
  var f = 2300 + Math.random()*1900, n = 2 + (Math.random()*3 | 0);
  for(var i = 0; i < n; i++) tone(f + i*120, f + 700 + i*80, 0.07, 0.022, "sine", i*0.11);
}
function setLevel(name, v){ if(L[name]) L[name].gain.setTargetAtTime(v, ctx.currentTime, 0.8); }
function wire(){
  if(wired) return; wired = true;
  function unlock(){ if(!enabled) return; ac(); if(ctx && ctx.state === "suspended") ctx.resume(); }
  document.addEventListener("pointerdown", unlock, true); document.addEventListener("touchend", unlock, true); document.addEventListener("keydown", unlock, true);
  document.addEventListener("click", function(e){
    if(!S || !S.alive || !enabled || !e.target || !e.target.closest) return; if(!e.target.closest("#fw-root, #fw-panel, .fwpanel")) return;
    var b = e.target.closest("button, select, a, [role=button]"); if(!b || b.disabled || b.closest("#fw-joy")) return; play("click");
  }, true);
  document.addEventListener("visibilitychange", function(){ if(!ctx) return; if(document.hidden) ctx.suspend(); else if(enabled && S) ctx.resume(); });
}
function start(s){
  S = s; wire(); lastX = null; stepT = 0; birdT = 3;
  if(enabled){ ac(); if(ctx && ctx.state === "suspended") ctx.resume(); }   /* usually allowed: the player just tapped to enter Free World */
}
function frame(s, dt){
  if(!S || s !== S || !ctx || !enabled) return; var P = s.p, now = ctx.currentTime;
  musT -= dt; if(musT <= 0){ musT = 0.5; var mb = document.getElementById("mus"); musicOn = !!(mb && mb.getAttribute("aria-pressed") === "true"); }
  var H = window.FWHousing, inH = !!(H && H.isInside && H.isInside()), ty = inH && H.insideType ? H.insideType() : null, night = s.tod ? (s.tod.night || 0) : 0, base = musicOn ? 0 : 1;
  amb.gain.setTargetAtTime(base, now, 0.5);   /* the world falls quiet when music is playing and returns when it is turned off */
  if(base){
    var d = Math.sqrt(P.x*P.x + P.z*P.z), bw = clamp(1 - Math.sqrt((P.x + 420)*(P.x + 420) + (P.z + 300)*(P.z + 300))/150, 0, 1);
    if(inH){ setLevel("city", 0); setLevel("wind", 0); setLevel("wave", ty === "beach" ? 0.05 : 0); setLevel("cricket", 0); setLevel("room", 0.06); }
    else { setLevel("city", 0.1*clamp(1 - d/430, 0, 1)); setLevel("wind", 0.02 + 0.07*clamp(d/520, 0, 1)); setLevel("wave", 0.2*bw); setLevel("cricket", 0.013*clamp((night - 0.25)/0.6, 0, 1)); setLevel("room", 0); }
    if(!inH && night < 0.35){ birdT -= dt; if(birdT <= 0){ birdT = 2.5 + Math.random()*6; chirp(); } }
  }
  /* footsteps and engine */
  var drv = !!(s.car && s.car.driving);
  if(lastX === null){ lastX = P.x; lastZ = P.z; }
  var dx = P.x - lastX, dz = P.z - lastZ; lastX = P.x; lastZ = P.z; var sp = dt > 0 ? Math.sqrt(dx*dx + dz*dz)/dt : 0; mv += (sp - mv)*Math.min(1, dt*8);
  if(!drv && !s.paused && mv > 0.9 && mv < 30){ stepT += dt*(mv > 5.2 ? 3.4 : 2.3); if(stepT >= 1){ stepT -= 1; SFX.step(inH); } } else stepT = 0.6;
  if(drv && !inH){
    if(!eng){ var o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = "sawtooth"; o2.type = "square"; f.type = "lowpass"; f.frequency.value = 420; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(out); o.start(); o2.start(); eng = {o:o, o2:o2, g:g, f:f}; }
    var cs = Math.abs(s.car.st ? s.car.st.speed : 0), fr = 48 + cs*3.2; eng.o.frequency.setTargetAtTime(fr, now, 0.1); eng.o2.frequency.setTargetAtTime(fr*0.5, now, 0.1); eng.f.frequency.setTargetAtTime(320 + cs*18, now, 0.15); eng.g.gain.setTargetAtTime((0.018 + Math.min(cs, 30)*0.0016)*(musicOn ? 0.6 : 1), now, 0.15);
  } else if(eng){ eng.g.gain.setTargetAtTime(0, now, 0.12); }
}
function stop(){
  if(eng){ try{ eng.o.stop(); eng.o2.stop(); }catch(e){} eng = null; }
  if(ctx){ try{ amb.gain.value = 0; ctx.suspend(); }catch(e){} } S = null;
}
function setEnabled(on){
  enabled = !!on; try{ localStorage.setItem(KEY, enabled ? "1" : "0"); }catch(e){}
  if(enabled){ ac(); if(ctx){ out.gain.value = 1; if(ctx.state === "suspended") ctx.resume(); } play("click"); } else if(ctx){ out.gain.value = 0; }
}
window.FWSound = {version:"phase-17", start:start, frame:frame, stop:stop, play:play, setEnabled:setEnabled, isEnabled:function(){ return enabled; }};
})();
