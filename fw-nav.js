/* Free World guide arrow (Phase 14).
   A "Where to?" button sits at the top left of Free World. Tap it, pick a place, and an arrow shows the way:
   - a compass arrow on the screen (it turns as you turn the camera or steer the car),
   - a gold arrow floating just ahead of you in the world,
   - a tall red beam on the destination, and a marker on the map.
   Works on foot and while driving. Press N on a keyboard to open the list. Tap the small map to drop your own marker.
   Needs freeworld.js, fw-core.js and three.min.js (already loaded by Free World). Nothing here changes the server. */
(function(){
"use strict";
var T = null, C = null, S = null, dest = null, ui = null, arrow3 = null, beacon = null, raf = 0, ov = null, ovT = 0, toastT = 0, onKey = null, lastTxt = "";

function h(t, c, x){ var e = document.createElement(t); if(c) e.className = c; if(x != null) e.textContent = x; return e; }
function abroad(){ return !!(window.FWTravel && window.FWTravel.abroad && window.FWTravel.abroad()); }
function dist(ax, az, bx, bz){ var dx = ax-bx, dz = az-bz; return Math.sqrt(dx*dx + dz*dz); }
function fmt(d){ return d < 1000 ? Math.max(5, Math.round(d/5)*5)+" m" : (d/1000).toFixed(1)+" km"; }
function nice(n){ return String(n).toLowerCase().replace(/(^|[\s(])([a-z])/g, function(m, a, b){ return a+b.toUpperCase(); }).replace(/\b(Se|Sw|Atm)\b/g, function(m){ return m.toUpperCase(); }); }
function driving(){ return !!(S && S.car && S.car.driving); }

/* ---------- places ---------- */
function spotDest(sp, name){ return {name: name || nice(sp.name), x: sp.x, z: sp.z, r: sp.id === "centre" ? 14 : Math.max(7, (sp.r || 5) + 2)}; }
function cityPlaces(){
  var out = []; C.WORLD.spots.forEach(function(sp){ if(sp.town || sp.id === "atm" || sp.lot) return; out.push(spotDest(sp)); });
  try{ if(window.FWHousing && window.FWHousing.places) window.FWHousing.places().forEach(function(d){ out.push(d); }); }catch(e){}
  return out;
}
function nearestOf(id, label){
  var best = null, bd = 1e9, P = S.p; C.WORLD.spots.forEach(function(sp){ if(sp.id !== id) return; var d = dist(sp.x, sp.z, P.x, P.z); if(d < bd){ bd = d; best = sp; } });
  if(!best) return null; var o = spotDest(best, label ? label : nice(best.name)); if(label && best.town){ var t = townById(best.town); if(t) o.name = label+" ("+nice(t.name)+")"; } return o;
}
function townById(id){ var r = null; (C.TOWNS || []).forEach(function(t){ if(t.id === id) r = t; }); return r; }
function townPlaces(t){
  var out = [{name: nice(t.name)+" town centre", x: t.x, z: t.z, r: 30}];
  C.WORLD.spots.forEach(function(sp){ if(sp.town === t.id) out.push(spotDest(sp)); }); return out;
}

/* ---------- panel ---------- */
function closeP(){ var p = document.getElementById("fw-panel"); if(p && p.parentNode) p.parentNode.removeChild(p); if(S) S.paused = false; }
function item(b, name, d, fn){
  var bt = h("button", "fwbtn fwitem"); bt.type = "button"; bt.appendChild(h("span", "", name)); bt.appendChild(h("span", "", d != null ? fmt(d) : ""));
  bt.addEventListener("click", fn); b.appendChild(bt); return bt;
}
function openPanel(view, town){
  if(!S || !S.alive || S.watch) return; closeP();
  var p = h("div", "fwpanel"); p.id = "fw-panel"; var b = h("div", "fwbox"); p.appendChild(b); var P = S.p;
  function pick(d){ return function(){ setDest(d); }; }
  function back(txt, fn){ var x = h("button", "fwbtn", txt); x.type = "button"; x.addEventListener("click", fn); b.appendChild(x); return x; }
  if(abroad()){
    b.appendChild(h("h3", "", "WHERE TO?")); b.appendChild(h("p", "", "The guide arrow works in Buzz City and its roads. It is switched off while you are travelling abroad."));
    back("Close", closeP).className += " red";
  } else if(view === "towns"){
    b.appendChild(h("h3", "", "TOWNS AND STOPS"));
    var ts = (C.TOWNS || []).slice().sort(function(a, c){ return dist(a.x, a.z, P.x, P.z) - dist(c.x, c.z, P.x, P.z); });
    ts.forEach(function(t){ item(b, nice(t.name), dist(t.x, t.z, P.x, P.z), function(){ openPanel("town", t); }); });
    back("\u25C0 Back", function(){ openPanel("main"); });
  } else if(view === "town" && town){
    b.appendChild(h("h3", "", nice(town.name).toUpperCase()));
    townPlaces(town).forEach(function(d){ item(b, d.name, dist(d.x, d.z, P.x, P.z), pick(d)); });
    back("\u25C0 Back", function(){ openPanel("towns"); });
  } else {
    b.appendChild(h("h3", "", "WHERE TO?"));
    b.appendChild(h("p", "", "Pick a place and an arrow will lead you there, on foot or in a car."));
    if(dest){ var st = back("Stop guiding to "+dest.name, function(){ clearDest(); closeP(); }); st.className += " red"; }
    cityPlaces().forEach(function(d){ item(b, d.name, dist(d.x, d.z, P.x, P.z), pick(d)); });
    b.appendChild(h("p", "", "Closest to you"));
    [["atm", "Nearest ATM"], ["stop_energy", "Nearest food and drinks"], ["stop_motel", "Nearest motel"], ["stop_taxi", "Nearest taxi rank"]].forEach(function(o){
      var d = nearestOf(o[0], o[1]); if(d) item(b, o[1], dist(d.x, d.z, P.x, P.z), pick(d));
    });
    b.appendChild(h("p", "", "Further away"));
    item(b, "Towns and stops \u25B6", null, function(){ openPanel("towns"); });
    var cl = back("Close", closeP);
  }
  S.root.appendChild(p); S.paused = true;
}

/* ---------- destination ---------- */
function setDest(d){
  dest = {name: d.name, x: d.x, z: d.z, r: d.r || 8}; closeP(); makeBeacon(); toast("Guiding you to "+dest.name+". Follow the arrow!");
}
function clearDest(){ dest = null; killBeacon(); lastTxt = ""; }
function toast(msg){
  if(!S) return; var t = document.getElementById("fw-ntoast");
  if(!t){ t = h("div"); t.id = "fw-ntoast"; t.style.cssText = "position:absolute;left:50%;top:30%;transform:translateX(-50%);z-index:4;max-width:84%;text-align:center;padding:12px 18px;border-radius:14px;background:rgba(10,10,14,.88);border:2px solid #EDBA3E;font-weight:800;pointer-events:none;transition:opacity .3s;color:#fff"; S.root.appendChild(t); }
  t.textContent = msg; t.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(function(){ t.style.opacity = 0; }, 3200);
}

/* ---------- 3D bits (every call is guarded: if anything fails the screen arrow still works) ---------- */
function mat(col, op){ return new T.MeshBasicMaterial({color: col, transparent: true, opacity: op == null ? 1 : op, depthTest: false, depthWrite: false, fog: false, side: T.DoubleSide}); }
function makeArrow(){
  try{
    var g = new T.Group(), m = mat(0xEDBA3E, 0.95), m2 = mat(0x7a0b19, 0.9);
    var shaft = new T.Mesh(new T.BoxGeometry(0.34, 0.12, 1.3), m); shaft.position.z = -0.35;
    var geo = new T.ConeGeometry(0.62, 1.0, 4); geo.rotateX(Math.PI/2); var head = new T.Mesh(geo, m); head.position.z = 0.8; head.rotation.z = Math.PI/4;
    var edge = new T.Mesh(new T.BoxGeometry(0.5, 0.06, 1.6), m2); edge.position.z = -0.3; edge.position.y = -0.08;
    [edge, shaft, head].forEach(function(o, i){ o.renderOrder = 990 + i; g.add(o); });
    g.visible = false; S.scene.add(g); arrow3 = g;
  }catch(e){ arrow3 = null; }
}
function killBeacon(){
  if(!beacon) return; try{ if(S && S.scene) S.scene.remove(beacon.g); beacon.g.traverse(function(o){ if(o.geometry) o.geometry.dispose(); if(o.material) o.material.dispose(); }); }catch(e){} beacon = null;
}
function makeBeacon(){
  killBeacon(); if(!dest || !S || !S.scene) return;
  try{
    var g = new T.Group(), a = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 170, 20, 1, true), mat(0xE01B32, 0.28)), b = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 170, 12, 1, true), mat(0xEDBA3E, 0.55));
    a.position.y = 85; b.position.y = 85;
    var rg = new T.RingGeometry(Math.min(dest.r, 9) - 1.2, Math.min(dest.r, 9), 40); rg.rotateX(-Math.PI/2); var ring = new T.Mesh(rg, mat(0xEDBA3E, 0.8)); ring.position.y = 0.25;
    [a, b, ring].forEach(function(o){ o.renderOrder = 980; g.add(o); }); g.position.set(dest.x, 0, dest.z); S.scene.add(g); beacon = {g: g, a: a, b: b};
  }catch(e){ beacon = null; }
}

/* ---------- screen guide ---------- */
function buildUi(){
  var box = h("div"); box.id = "fw-nav"; box.setAttribute("role", "button"); box.setAttribute("aria-label", "Where to? Guide arrow");
  box.style.cssText = "position:absolute;left:9px;top:calc(env(safe-area-inset-top,0px) + 166px);z-index:3;display:flex;align-items:center;gap:8px;max-width:min(230px,62vw);padding:6px 10px;border-radius:14px;background:rgba(10,10,14,.78);border:2px solid #E01B32;color:#fff;font-weight:800;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation";
  var ar = h("div"); ar.style.cssText = "flex:none;width:46px;height:46px;display:none";
  ar.innerHTML = '<svg viewBox="0 0 48 48" width="46" height="46" style="display:block;transition:transform .08s linear"><circle cx="24" cy="24" r="22" fill="rgba(0,0,0,.45)" stroke="#EDBA3E" stroke-width="2"/><polygon points="24,5 37,35 24,28 11,35" fill="#EDBA3E" stroke="#241600" stroke-width="2" stroke-linejoin="round"/></svg>';
  var tx = h("div"); tx.style.cssText = "min-width:0;line-height:1.15"; var l1 = h("div", "", "\uD83D\uDCCD Where to?"); l1.style.cssText = "font-size:14px;color:#EDBA3E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
  var l2 = h("div"); l2.style.cssText = "font-size:17px;display:none"; var l3 = h("div"); l3.style.cssText = "font-size:11px;font-weight:700;color:#d8cfbd;display:none;white-space:nowrap";
  tx.appendChild(l1); tx.appendChild(l2); tx.appendChild(l3);
  var x = h("button", "", "\u2715"); x.type = "button"; x.setAttribute("aria-label", "Stop guiding"); x.style.cssText = "display:none;flex:none;width:32px;height:32px;border-radius:50%;border:1px solid #4a4a55;background:rgba(0,0,0,.4);color:#fff;font-size:15px;cursor:pointer";
  x.addEventListener("click", function(e){ e.stopPropagation(); clearDest(); });
  box.appendChild(ar); box.appendChild(tx); box.appendChild(x);
  box.addEventListener("click", function(){ openPanel("main"); });
  S.root.appendChild(box); ui = {box: box, ar: ar, svg: ar.firstChild, l1: l1, l2: l2, l3: l3, x: x};
}

function tick(){
  raf = requestAnimationFrame(tick);
  if(!S || !S.alive || window.__fw !== S){ teardown(); return; }
  var P = S.p, show = !S.watch && !abroad(), now = Date.now();
  ui.box.style.display = show ? "flex" : "none";
  if(arrow3) arrow3.visible = false;
  if(beacon) beacon.g.visible = false;
  if(!dest){
    if(lastTxt !== "idle"){ lastTxt = "idle"; ui.ar.style.display = "none"; ui.l2.style.display = "none"; ui.l3.style.display = "none"; ui.x.style.display = "none"; ui.l1.textContent = "\uD83D\uDCCD Where to?"; ui.box.style.borderColor = "#4a4a55"; }
    return;
  }
  var dx = dest.x - P.x, dz = dest.z - P.z, d = Math.sqrt(dx*dx + dz*dz);
  if(d < dest.r){ var nm = dest.name; clearDest(); toast("You have arrived: "+nm); return; }
  var ux = dx/d, uz = dz/d, sy = Math.sin(S.yaw), cy = Math.cos(S.yaw);
  var ahead = ux*(-sy) + uz*(-cy), side = ux*cy + uz*(-sy), deg = Math.atan2(side, ahead)*180/Math.PI, ad = Math.abs(deg);
  var hint = ad < 18 ? "Straight ahead" : ad > 140 ? "Behind you, turn around" : (deg > 0 ? "Turn right" : "Turn left");
  var key = dest.name+"|"+fmt(d)+"|"+hint;
  if(key !== lastTxt){ lastTxt = key; ui.ar.style.display = "block"; ui.l1.textContent = dest.name; ui.l2.style.display = "block"; ui.l2.textContent = fmt(d); ui.l3.style.display = "block"; ui.l3.textContent = hint; ui.x.style.display = "block"; ui.box.style.borderColor = ad < 18 ? "#3fbf7f" : "#E01B32"; }
  ui.svg.style.transform = "rotate("+deg.toFixed(1)+"deg)";
  if(!show) return;
  if(arrow3){
    var drv = driving(), k = drv ? 1.35 : 1, lead = drv ? 3.6 : 2.4;
    arrow3.visible = true; arrow3.scale.set(k, k, k); arrow3.position.set(P.x + ux*lead, (drv ? 3.1 : 2.7) + Math.sin(now/260)*0.14, P.z + uz*lead); arrow3.rotation.y = Math.atan2(ux, uz);
  }
  if(beacon){ beacon.g.visible = true; var pu = 0.5 + 0.5*Math.sin(now/420); beacon.a.material.opacity = 0.2 + 0.14*pu; beacon.b.material.opacity = 0.4 + 0.3*pu; }
}

/* ---------- map marker (drawn on top of the game's own map; tapping the map drops your own marker) ---------- */
function mapGeom(c){
  var W = C.WORLD, span = Math.max(W.bounds.maxX - W.bounds.minX, W.bounds.maxZ - W.bounds.minZ), sc = c.width/span;
  return {sc: sc, ox: c.width/2 - (W.bounds.minX + W.bounds.maxX)/2*sc, oy: c.height/2 - (W.bounds.minZ + W.bounds.maxZ)/2*sc};
}
function buildOverlay(){
  var m = document.getElementById("fw-map"); if(!m) return;
  ov = h("canvas"); ov.id = "fw-nav-map"; ov.width = m.width || 336; ov.height = m.height || 336;
  ov.style.cssText = "position:absolute;right:10px;top:calc(66px + env(safe-area-inset-top,0px));width:168px;height:168px;border-radius:12px;z-index:2;display:none;touch-action:manipulation";
  ov.addEventListener("click", function(e){
    if(abroad() || !S) return; var r = ov.getBoundingClientRect(), g = mapGeom(ov), cx = (e.clientX - r.left)/r.width*ov.width, cz = (e.clientY - r.top)/r.height*ov.height, W = C.WORLD;
    var wx = (cx - g.ox)/g.sc, wz = (cz - g.oy)/g.sc; if(wx < W.bounds.minX || wx > W.bounds.maxX || wz < W.bounds.minZ || wz > W.bounds.maxZ) return;
    setDest({name: "Map marker", x: wx, z: wz, r: 14});
  });
  S.root.appendChild(ov);
}
function drawOverlay(){
  if(!S || !S.alive || !ov) return; var m = document.getElementById("fw-map"), on = m && m.style.display !== "none" && !abroad();
  ov.style.display = on ? "block" : "none"; if(!on) return;
  var x = ov.getContext("2d"), g = mapGeom(ov), P = S.p; x.clearRect(0, 0, ov.width, ov.height); if(!dest) return;
  var px = g.ox + P.x*g.sc, pz = g.oy + P.z*g.sc, tx = g.ox + dest.x*g.sc, tz = g.oy + dest.z*g.sc, pu = 0.5 + 0.5*Math.sin(Date.now()/350);
  x.save(); x.strokeStyle = "#EDBA3E"; x.lineWidth = 2; x.setLineDash([6, 5]); x.beginPath(); x.moveTo(px, pz); x.lineTo(tx, tz); x.stroke(); x.restore();
  x.fillStyle = "#E01B32"; x.strokeStyle = "#fff"; x.lineWidth = 2; x.beginPath(); x.arc(tx, tz, 7 + 3*pu, 0, 7); x.fill(); x.stroke(); x.fillStyle = "#fff"; x.beginPath(); x.arc(tx, tz, 2.5, 0, 7); x.fill();
}

/* ---------- lifecycle ---------- */
function init(s){
  T = window.THREE; C = window.FWCore; if(!T || !C || !s.root || !s.scene) return false;
  S = s; dest = null; lastTxt = ""; try{ buildUi(); makeArrow(); buildOverlay(); }catch(e){ return false; }
  onKey = function(e){ if(e.key && e.key.toLowerCase() === "n" && !e.repeat && S && !S.watch && !document.getElementById("fw-panel") && !(e.target && /input|textarea|select/i.test(e.target.tagName))) openPanel("main"); };
  window.addEventListener("keydown", onKey);
  raf = requestAnimationFrame(tick); clearInterval(ovT); ovT = setInterval(drawOverlay, 110); return true;
}
function teardown(){
  cancelAnimationFrame(raf); raf = 0; clearInterval(ovT); ovT = 0; if(onKey){ window.removeEventListener("keydown", onKey); onKey = null; }
  try{ if(arrow3 && S && S.scene){ S.scene.remove(arrow3); arrow3.traverse(function(o){ if(o.geometry) o.geometry.dispose(); if(o.material) o.material.dispose(); }); } }catch(e){} arrow3 = null;
  killBeacon(); dest = null; ui = null; ov = null; S = null; lastTxt = "";
}
/* Free World is loaded on demand, so wait for a live session and attach to it (and again each time the player re-enters) */
setInterval(function(){ var s = window.__fw; if(s && s.alive && s !== S){ if(S) teardown(); init(s); } else if(S && (!S.alive || window.__fw !== S)) teardown(); }, 400);
window.FWNav = {open: function(){ openPanel("main"); }, to: function(x, z, name){ if(S) setDest({name: name || "Destination", x: x, z: z, r: 8}); }, clear: clearDest};
})();
