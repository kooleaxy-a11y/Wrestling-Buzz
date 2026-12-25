/* WRESTLING BUZZ FREE WORLD: CHRISTMAS THEME (temporary).
   Snowfall, twinkling Christmas lights on the shops and houses, decorated trees, a glowing light garland and red/green glow on the screen,
   plus a Merry Christmas message. It only changes how things LOOK. Nothing about the game plays differently.
   It switches itself OFF at midnight at the end of 25 December 2026 (the phone's own clock), so there is nothing to change back.
   To turn it off by hand at any time: set ENABLED = false below, or remove the fw-xmas line from freeworld.js. */
(function(){
"use strict";
var ENABLED = true;
var END = new Date(2026, 11, 26, 0, 0, 0).getTime();      /* 26 Dec 2026, 00:00 */
var T = null, S = null, grp = null, snow = null, bulbs = null, bulbCol = null, bulbN = 0, snowN = 0, snowOff = null, tw = 0, chk = 0, ui = [], style = null, LOW = false;
var COLS = [[1, 0.15, 0.15], [0.2, 1, 0.35], [1, 0.82, 0.25], [0.35, 0.6, 1], [1, 1, 1]];

function live(){ return ENABLED && Date.now() < END; }
function abroad(){ try{ return !!(window.FWTravel && window.FWTravel.zone && window.FWTravel.zone()); }catch(e){ return false; } }
function el(tag, css, txt){ var e = document.createElement(tag); if(css) e.style.cssText = css; if(txt != null) e.textContent = txt; return e; }

/* ---------- lights ---------- */
function addString(P, C, x0, x1, y, z, step, seed){      /* a sagging string of bulbs from x0 to x1 */
  var n = Math.max(2, Math.round(Math.abs(x1 - x0)/step)), i, t;
  for(i = 0; i <= n; i++){ t = i/n; P.push(x0 + (x1 - x0)*t, y - Math.sin(t*3.1416)*0.28, z); var c = COLS[(i + seed) % COLS.length]; C.push(c[0], c[1], c[2]); }
}
function buildLights(){
  var P = [], C = [], FR = !!window.FWReal, k = 0, W = null;
  try{ W = window.FWCore && window.FWCore.WORLD; }catch(e){}
  /* the six big buildings: x, z, width, depth, height, which way the door faces */
  [[-42,-24,26,18,8,1], [42,-24,26,18,8,1], [-42,26,26,18,9,-1], [72,-20,22,14,9,1], [40,-148.5,40,14,10,1], [0,-66,44,30,12,1], [42,29,16,10,6,-1]].forEach(function(b){
    var top = FR ? Math.max(1, Math.round(b[4]/3.6))*3.6 + 1.15 : b[4] + 0.5, fz = b[1] + b[5]*(b[3]/2 + 0.25);
    addString(P, C, b[0] - b[2]/2 + 0.6, b[0] + b[2]/2 - 0.6, top, fz, 0.9, k++); });
  if(W && W.boxes){ W.boxes.forEach(function(b){ if(b.id !== "house") return; var f = b.z < 0 ? 1 : -1, y = FR ? 7.0 : 5.3;
    addString(P, C, b.x - b.w/2 - 0.6, b.x + b.w/2 + 0.6, y, b.z + f*(b.d/2 + 0.6), 0.8, k++); }); }
  if(LOW && P.length > 1500) P.length = 1500;
  bulbN = P.length/3; bulbCol = new Float32Array(C); 
  var g = new T.BufferGeometry(), set = g.setAttribute || g.addAttribute;
  set.call(g, "position", new T.Float32BufferAttribute(P, 3)); set.call(g, "color", new T.Float32BufferAttribute(bulbCol, 3));
  bulbs = new T.Points(g, new T.PointsMaterial({size:0.55, vertexColors:true, transparent:true, opacity:0.95, depthWrite:false, blending:T.AdditiveBlending}));
  bulbs.frustumCulled = false; grp.add(bulbs);
}
function twinkle(){      /* shift the colours along so the lights seem to chase each other */
  var a = bulbs.geometry.attributes.color, i, c, off = (tw|0) % COLS.length;
  for(i = 0; i < bulbN; i++){ c = COLS[(i + off) % COLS.length]; var br = ((i + tw*2|0) % 7 === 0) ? 0.35 : 1; a.array[i*3] = c[0]*br; a.array[i*3+1] = c[1]*br; a.array[i*3+2] = c[2]*br; }
  a.needsUpdate = true;
}

/* ---------- trees ---------- */
function buildTree(x, z, sc){
  var g = new T.Group(), trunk = new T.Mesh(new T.CylinderGeometry(0.35, 0.45, 1.2, 8), new T.MeshLambertMaterial({color:0x5a3a1f})), green = new T.MeshLambertMaterial({color:0x1f6b3a}), i;
  trunk.position.y = 0.6; g.add(trunk);
  [[2.3, 3.0, 1.9], [1.8, 2.6, 3.6], [1.25, 2.2, 5.1]].forEach(function(c){ var cone = new T.Mesh(new T.ConeGeometry(c[0], c[1], 12), green); cone.position.y = c[2]; g.add(cone); });
  var orn = [0xe01b32, 0xffd76a, 0x4fa3ff, 0xffffff];
  for(i = 0; i < 26; i++){ var lv = i % 3, r = [2.0, 1.55, 1.0][lv]*(0.55 + (i*0.137 % 0.4)), a = i*2.4, y = [1.4, 3.2, 4.7][lv] + (i*0.31 % 0.8);
    var o = new T.Mesh(new T.SphereGeometry(0.17, 8, 8), new T.MeshBasicMaterial({color:orn[i % 4]})); o.position.set(Math.cos(a)*r, y, Math.sin(a)*r); g.add(o); }
  var star = new T.Mesh(new T.OctahedronGeometry(0.42, 0), new T.MeshBasicMaterial({color:0xffe27a})); star.position.y = 6.4; star.scale.set(1, 1.3, 1); g.add(star);
  g.position.set(x, 0, z); g.scale.setScalar(sc || 1); return g;
}

/* ---------- snow ---------- */
function buildSnow(){
  snowN = LOW ? 700 : 1700; var P = new Float32Array(snowN*3), i; snowOff = new Float32Array(snowN*2);
  for(i = 0; i < snowN; i++){ P[i*3] = (Math.random() - 0.5)*80; P[i*3+1] = Math.random()*32; P[i*3+2] = (Math.random() - 0.5)*80; snowOff[i*2] = 1.4 + Math.random()*1.8; snowOff[i*2+1] = Math.random()*6.28; }
  var g = new T.BufferGeometry(), set = g.setAttribute || g.addAttribute; set.call(g, "position", new T.Float32BufferAttribute(P, 3));
  snow = new T.Points(g, new T.PointsMaterial({size:0.32, color:0xffffff, transparent:true, opacity:0.9, depthWrite:false})); snow.frustumCulled = false; grp.add(snow);
}

/* ---------- screen decoration ---------- */
function buildUI(){
  style = el("style"); style.textContent = "@keyframes fwxl{0%,100%{opacity:1}50%{opacity:.35}}@keyframes fwxb{0%{transform:translateY(-120%)}12%,86%{transform:translateY(0)}100%{transform:translateY(-120%)}}";
  document.head.appendChild(style);
  var rib = el("div", "position:fixed;left:0;right:0;top:0;height:12px;z-index:99990;pointer-events:none;background:repeating-linear-gradient(90deg,#e01b32 0 18px,#2fbf5a 18px 36px,#ffd76a 36px 54px,#4fa3ff 54px 72px);opacity:.95;animation:fwxl 1.1s infinite;box-shadow:0 0 14px rgba(255,215,106,.7)");
  var glow = el("div", "position:fixed;inset:0;z-index:99989;pointer-events:none;box-shadow:inset 0 0 90px rgba(224,27,50,.28),inset 0 -40px 90px rgba(47,191,90,.16)");
  if(!document.getElementById("wb-xmas-ribbon")){ rib.id = "wb-xmas-ribbon"; glow.id = "wb-xmas-glow"; document.body.appendChild(rib); document.body.appendChild(glow); ui.push(rib, glow); }   /* the website theme (wb-xmas.js) draws these too; never draw them twice */
  var seen = false; try{ seen = sessionStorage.getItem("fwxmas_seen") === "1"; sessionStorage.setItem("fwxmas_seen", "1"); }catch(e){}
  if(!seen){ var b = el("div", "position:fixed;left:12px;right:12px;top:66px;z-index:99991;pointer-events:none;text-align:center;padding:14px 12px;border-radius:16px;background:linear-gradient(135deg,#8f0f22,#146b36);border:2px solid #ffd76a;color:#fff;font:900 17px/1.3 Impact,system-ui,sans-serif;letter-spacing:.05em;box-shadow:0 0 28px rgba(255,215,106,.55);animation:fwxb 7s forwards", "\uD83C\uDF84 MERRY CHRISTMAS FROM WRESTLING BUZZ! \uD83C\uDF85");
    b.appendChild(el("div", "font:600 13px system-ui;letter-spacing:0;margin-top:4px;color:#ffe9b8", "Snow is falling in Buzz City. Enjoy the lights, champions!")); document.body.appendChild(b); ui.push(b); setTimeout(function(){ if(b.parentNode) b.parentNode.removeChild(b); }, 7200); }
}

/* ---------- hooks ---------- */
function start(s){
  if(!live()) return;
  try{ T = window.THREE; S = s; try{ LOW = window.localStorage.getItem("wb_fw_gfx") === "low"; }catch(e){}
    grp = new T.Group(); buildLights(); buildSnow();
    [[30,20.5,1], [54,20.5,1], [-27,-47.5,1.15], [27,-47.5,1.15], [58,-9,1], [-58,9,1], [14,-138,1]].forEach(function(p){ grp.add(buildTree(p[0], p[1], p[2])); });
    s.scene.add(grp); buildUI(); }catch(e){ try{ console.warn("fw-xmas", e); }catch(x){} }
}
function frame(s, dt){
  if(!grp || !s.p) return; tw += dt; chk += dt;
  if(chk > 20){ chk = 0; if(!live()){ stop(); return; } }
  var away = abroad(); grp.visible = !away; if(ui[1] && ui[0].id === "wb-xmas-ribbon") ui[0].style.display = ui[1].style.display = away ? "none" : "";
  if(away) return;
  var a = snow.geometry.attributes.position, i, y, p = a.array; snow.position.set(s.p.x, 0, s.p.z);
  for(i = 0; i < snowN; i++){ y = p[i*3+1] - snowOff[i*2]*dt; if(y < 0) y += 32; p[i*3+1] = y; p[i*3] += Math.sin(tw*0.8 + snowOff[i*2+1])*dt*0.6; }
  a.needsUpdate = true;
  if(((tw*3)|0) !== ((tw - dt)*3|0)) twinkle();
}
function stop(){
  try{ ui.forEach(function(e){ if(e && e.parentNode) e.parentNode.removeChild(e); }); ui = []; if(style && style.parentNode) style.parentNode.removeChild(style); style = null;
    if(grp){ if(grp.parent) grp.parent.remove(grp); grp.traverse(function(o){ if(o.geometry) o.geometry.dispose(); if(o.material) o.material.dispose(); }); grp = null; } snow = null; bulbs = null; }catch(e){}
}
window.FWXmas = {start:start, frame:frame, stop:stop, live:live};
})();
