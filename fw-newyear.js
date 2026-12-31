/* WRESTLING BUZZ FREE WORLD: HAPPY NEW YEAR THEME (temporary).
   Fireworks bursting over Buzz City, gold and white twinkling lights on the shops and houses, and a big glowing HAPPY NEW YEAR 2027 board in front of Buzz Arena.
   It only changes how things LOOK. Nothing about the game plays differently.
   It switches itself OFF at the start of 2 January 2027 (the phone's own clock), so there is nothing to change back.
   To turn it off by hand at any time: set ENABLED = false below, or remove the fw-newyear line from freeworld.js. */
(function(){
"use strict";
var ENABLED = true;
var MID = new Date(2027, 0, 1, 0, 0, 0).getTime(), END = new Date(2027, 0, 2, 0, 0, 0).getTime();
var T = null, S = null, grp = null, fw = null, bulbs = null, bulbN = 0, bulbCol = null, LOW = false, tw = 0, chk = 0, next = 1, shown = false, N = 0, running = false;
var POS, COL, VEL, LIFE, DEC, BASE;
var GOLD = [[1, 0.84, 0.42], [1, 1, 1], [0.8, 0.85, 1], [1, 0.7, 0.2]];
var FIRE = [[1, 0.84, 0.42], [1, 1, 1], [1, 0.35, 0.35], [0.35, 0.85, 1], [1, 0.45, 0.9], [0.55, 1, 0.65]];

function live(){ return ENABLED && Date.now() < END; }
function abroad(){ try{ return !!(window.FWTravel && window.FWTravel.abroad && window.FWTravel.abroad()); }catch(e){ return false; } }

/* ---------- fireworks ---------- */
function buildFireworks(){
  N = LOW ? 420 : 960; POS = new Float32Array(N*3); COL = new Float32Array(N*3); VEL = new Float32Array(N*3); LIFE = new Float32Array(N); DEC = new Float32Array(N); BASE = new Float32Array(N*3);
  var i; for(i = 0; i < N; i++){ POS[i*3+1] = -500; }
  var g = new T.BufferGeometry(), set = g.setAttribute || g.addAttribute; set.call(g, "position", new T.Float32BufferAttribute(POS, 3)); set.call(g, "color", new T.Float32BufferAttribute(COL, 3));
  fw = new T.Points(g, new T.PointsMaterial({size:1.7, vertexColors:true, transparent:true, depthWrite:false, blending:T.AdditiveBlending})); fw.frustumCulled = false; grp.add(fw);
}
function burst(x, y, z, big){
  var n = big ? 130 : 80, c1 = FIRE[(Math.random()*FIRE.length)|0], c2 = FIRE[(Math.random()*FIRE.length)|0], i, k = 0, a, b, sp, c, start = (Math.random()*N)|0;
  for(i = 0; i < N && k < n; i++){ var j = (start + i) % N; if(LIFE[j] > 0) continue;
    a = Math.random()*6.2832; b = Math.acos(2*Math.random() - 1); sp = (big ? 14 : 10) + Math.random()*(big ? 14 : 9); c = (k % 3 === 0) ? c2 : c1;
    POS[j*3] = x; POS[j*3+1] = y; POS[j*3+2] = z; VEL[j*3] = Math.sin(b)*Math.cos(a)*sp; VEL[j*3+1] = Math.cos(b)*sp; VEL[j*3+2] = Math.sin(b)*Math.sin(a)*sp;
    BASE[j*3] = c[0]; BASE[j*3+1] = c[1]; BASE[j*3+2] = c[2]; LIFE[j] = 1; DEC[j] = 0.35 + Math.random()*0.3; k++; }
}
function stepFireworks(dt){
  var i, l;
  for(i = 0; i < N; i++){ l = LIFE[i]; if(l <= 0) continue; l -= dt*DEC[i];
    if(l <= 0){ LIFE[i] = 0; POS[i*3+1] = -500; COL[i*3] = COL[i*3+1] = COL[i*3+2] = 0; continue; }
    LIFE[i] = l; VEL[i*3+1] -= 7*dt; VEL[i*3] *= 0.985; VEL[i*3+2] *= 0.985; POS[i*3] += VEL[i*3]*dt; POS[i*3+1] += VEL[i*3+1]*dt; POS[i*3+2] += VEL[i*3+2]*dt;
    var f = l*l; COL[i*3] = BASE[i*3]*f; COL[i*3+1] = BASE[i*3+1]*f; COL[i*3+2] = BASE[i*3+2]*f; }
  fw.geometry.attributes.position.needsUpdate = true; fw.geometry.attributes.color.needsUpdate = true;
}

/* ---------- gold lights on the buildings ---------- */
function addString(P, C, x0, x1, y, z, step, seed){
  var n = Math.max(2, Math.round(Math.abs(x1 - x0)/step)), i, t, c;
  for(i = 0; i <= n; i++){ t = i/n; P.push(x0 + (x1 - x0)*t, y - Math.sin(t*3.1416)*0.28, z); c = GOLD[(i + seed) % GOLD.length]; C.push(c[0], c[1], c[2]); }
}
function buildLights(){
  var P = [], C = [], FR = !!window.FWReal, k = 0, W = null;
  try{ W = window.FWCore && window.FWCore.WORLD; }catch(e){}
  [[-42,-24,26,18,8,1], [42,-24,26,18,8,1], [-42,26,26,18,9,-1], [72,-20,22,14,9,1], [40,-148.5,40,14,10,1], [0,-66,44,30,12,1], [42,29,16,10,6,-1]].forEach(function(b){
    var top = FR ? Math.max(1, Math.round(b[4]/3.6))*3.6 + 1.15 : b[4] + 0.5, fz = b[1] + b[5]*(b[3]/2 + 0.25);
    addString(P, C, b[0] - b[2]/2 + 0.6, b[0] + b[2]/2 - 0.6, top, fz, 0.9, k++); });
  if(W && W.boxes){ W.boxes.forEach(function(b){ if(b.id !== "house") return; var f = b.z < 0 ? 1 : -1, y = FR ? 7.0 : 5.3; addString(P, C, b.x - b.w/2 - 0.6, b.x + b.w/2 + 0.6, y, b.z + f*(b.d/2 + 0.6), 0.8, k++); }); }
  if(LOW && P.length > 1500) P.length = 1500;
  bulbN = P.length/3; bulbCol = new Float32Array(C);
  var g = new T.BufferGeometry(), set = g.setAttribute || g.addAttribute; set.call(g, "position", new T.Float32BufferAttribute(P, 3)); set.call(g, "color", new T.Float32BufferAttribute(bulbCol, 3));
  bulbs = new T.Points(g, new T.PointsMaterial({size:0.55, vertexColors:true, transparent:true, opacity:0.95, depthWrite:false, blending:T.AdditiveBlending})); bulbs.frustumCulled = false; grp.add(bulbs);
}
function twinkle(){
  var a = bulbs.geometry.attributes.color, i, c, br; for(i = 0; i < bulbN; i++){ c = GOLD[(i + (tw|0)) % GOLD.length]; br = ((i + (tw*2|0)) % 6 === 0) ? 0.3 : 1; a.array[i*3] = c[0]*br; a.array[i*3+1] = c[1]*br; a.array[i*3+2] = c[2]*br; }
  a.needsUpdate = true;
}

/* ---------- the big board ---------- */
function buildBoard(){
  var g = new T.Group(), c = document.createElement("canvas"); c.width = 1024; c.height = 256; var x = c.getContext("2d");
  var bg = x.createLinearGradient(0, 0, 0, 256); bg.addColorStop(0, "#1a1030"); bg.addColorStop(1, "#0b0614"); x.fillStyle = bg; x.fillRect(0, 0, 1024, 256);
  x.strokeStyle = "#ffd76a"; x.lineWidth = 10; x.strokeRect(10, 10, 1004, 236); x.strokeStyle = "rgba(255,255,255,.5)"; x.lineWidth = 3; x.strokeRect(24, 24, 976, 208);
  x.textAlign = "center"; x.shadowColor = "#ffb300"; x.shadowBlur = 28; x.fillStyle = "#ffd76a"; x.font = "bold 104px Impact, Arial Black, sans-serif"; x.fillText("HAPPY NEW YEAR", 512, 125);
  x.fillStyle = "#ffffff"; x.font = "bold 88px Impact, Arial Black, sans-serif"; x.fillText("2027", 512, 222);
  var tex = new T.CanvasTexture(c); tex.anisotropy = 4;
  var board = new T.Mesh(new T.PlaneGeometry(22, 5.5), new T.MeshBasicMaterial({map:tex})); board.position.set(0, 9.6, 0); g.add(board);
  var back = new T.Mesh(new T.BoxGeometry(22.6, 6.1, 0.3), new T.MeshLambertMaterial({color:0x14101c})); back.position.set(0, 9.6, -0.2); g.add(back);
  [-10.6, 10.6].forEach(function(px){ var p = new T.Mesh(new T.CylinderGeometry(0.22, 0.28, 12.4, 8), new T.MeshLambertMaterial({color:0x2a2630})); p.position.set(px, 6.2, -0.4); g.add(p); });
  g.position.set(0, 0, -46); return g;
}

/* ---------- hooks ---------- */
function start(s){
  if(!live()) return;
  try{ T = window.THREE; S = s; try{ LOW = window.localStorage.getItem("wb_fw_gfx") === "low"; }catch(e){}
    grp = new T.Group(); buildFireworks(); buildLights(); grp.add(buildBoard()); s.scene.add(grp); running = true; }catch(e){ try{ console.warn("fw-newyear", e); }catch(x){} }
}
function frame(s, dt){
  if(!grp || !s.p) return; tw += dt; chk += dt;
  if(chk > 20){ chk = 0; if(!live()){ stop(); return; } }
  var away = abroad(); grp.visible = !away; running = !away; if(away) return;
  next -= dt;
  if(next <= 0){ var a = Math.random()*6.2832, d = 35 + Math.random()*55, post = Date.now() >= MID; burst(s.p.x + Math.cos(a)*d, 38 + Math.random()*30, s.p.z + Math.sin(a)*d, post && Math.random() < 0.4); next = post ? 0.9 + Math.random()*1.1 : 1.6 + Math.random()*1.8; }
  if(!shown && Date.now() >= MID){ shown = true; for(var k = 0; k < 7; k++){ (function(n){ setTimeout(function(){ if(grp && S && S.p){ var a2 = Math.random()*6.2832, d2 = 30 + Math.random()*40; burst(S.p.x + Math.cos(a2)*d2, 45 + Math.random()*25, S.p.z + Math.sin(a2)*d2, true); } }, n*450); })(k); } }
  stepFireworks(dt); if(((tw*3)|0) !== (((tw - dt)*3)|0)) twinkle();
}
function stop(){
  try{ running = false; if(grp){ if(grp.parent) grp.parent.remove(grp); grp.traverse(function(o){ if(o.geometry) o.geometry.dispose(); if(o.material){ if(o.material.map) o.material.map.dispose(); o.material.dispose(); } }); grp = null; } fw = null; bulbs = null; }catch(e){}
}
window.FWNewYear = {start:start, frame:frame, stop:stop, live:live, active:function(){ return !!(grp && running); }};
})();
