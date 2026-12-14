/* WRESTLING BUZZ FREE WORLD: businesses (Phase 18). Buy a business with BUZZ CASH, collect its income, upgrade it to earn more.
   All money, timing and limits are calculated by the server (freeworld-business.sql). This file only shows them.
   Open it at the Buzz Business Center (west of the plaza) or from the menu. Needs freeworld.js (start / interact / stop). */
(function(){
"use strict";
var T = null, S = null, X = null, C = null, ST = null, fetchedAt = 0, skew = 0, poll = 0, told = false, live = [], ticks = [], timer = 0, DIST = [], shops = {}, shopT = 0, distT = 0, announced = "";
function h(tag, cls, text){ var e = document.createElement(tag); if(cls) e.className = cls; if(text !== undefined) e.textContent = text; return e; }
function money(n){ return "B "+Number(n || 0).toLocaleString(); }
function snd(n){ try{ if(window.FWSound) window.FWSound.play(n); }catch(e){} }
function nice(e){
  var m = String(e && e.message || e);
  if(/not_enough_cash/.test(m)) return "Not enough BUZZ CASH.";
  if(/biz_owned/.test(m)) return "You already own that business.";
  if(/not_owned/.test(m)) return "You don't own that business.";
  if(/max_level/.test(m)) return "Already at the top level.";
  if(/no_wallet|no_promotion/.test(m)) return "Start Promoter Mode first to get your BUZZ CASH wallet.";
  if(/not_signed_in|JWT/.test(m)) return "Log in to run a business.";
  if(/fetch|network|Failed/i.test(m)) return "No connection. Try again.";
  return "Couldn't complete that. Try again.";
}
function srvNow(){ return Date.now() + skew; }
function evMult(biz){   /* 1 + every active bonus: how many times faster this business earns right now */
  if(!ST) return 1; var t = srvNow(), m = 1;
  if(ST.daily && Date.parse(ST.daily.starts_at) <= t && t < Date.parse(ST.daily.ends_at)) m += ST.daily.mult - 1;
  (ST.events || []).forEach(function(e){ if((!e.biz || e.biz === biz) && Date.parse(e.ends_at) > t) m += e.mult - 1; }); return m;
}
function pendingNow(o){ var dt = (Date.now() - fetchedAt)/3600000; return Math.min(o.max_pending, Math.floor(o.pending + o.rate*dt*evMult(o.biz))); }
function left(ms){ ms = Math.max(0, ms); var m = Math.floor(ms/60000), hh = Math.floor(m/60); return hh > 0 ? hh+"h "+(m%60)+"m" : m+"m "+Math.floor((ms%60000)/1000)+"s"; }
function announce(){   /* tell the player when a bonus is on */
  if(!ST || !S) return; var key = "";
  if(ST.daily && ST.daily.active) key = "d"+ST.daily.ends_at; (ST.events || []).forEach(function(e){ key += "|"+e.name+e.ends_at; });
  if(key && key !== announced){ announced = key; X.where(S, ST.daily && ST.daily.active ? "\uD83D\uDD25 "+ST.daily.name.toUpperCase()+": BUSINESSES EARN x"+ST.daily.mult+"!" : "\uD83D\uDD25 "+ST.events[0].name.toUpperCase()+": BONUS INCOME x"+ST.events[0].mult+"!"); try{ if(window.FWSound) window.FWSound.play("ding"); }catch(e){} }
}
function totalPending(){ return ST ? ST.owned.reduce(function(t, o){ return t + pendingNow(o); }, 0) : 0; }
function load(){
  if(!X.signedIn()) return Promise.resolve(null);
  return X.rpc("fw_biz_state").then(function(r){ if(!S || !S.alive) return r; ST = r; fetchedAt = Date.now(); skew = Date.parse(r.now) - fetchedAt; X.setCash(S, r.balance); announce(); return r; });
}
function typeOf(id){ if(ST) for(var i = 0; i < ST.config.types.length; i++) if(ST.config.types[i].id === id) return ST.config.types[i]; return null; }
function ownedOf(id){ if(ST) for(var i = 0; i < ST.owned.length; i++) if(ST.owned[i].biz === id) return ST.owned[i]; return null; }

/* ---------- the building ---------- */
function mk(c){ return new T.MeshLambertMaterial({color:c}); }
function bx(g, w, hh, d, m, x, y, z){ var o = new T.Mesh(new T.BoxGeometry(w, hh, d), m); o.position.set(x, y, z); g.add(o); return o; }
function building(){
  var g = new T.Group(), X0 = -72, Z0 = 18;
  bx(g, 14, 8, 10, mk(0x101a14), X0, 4, Z0); bx(g, 14.8, 0.6, 10.8, mk(0x2ecc71), X0, 8.3, Z0); bx(g, 10, 3.2, 0.12, new T.MeshBasicMaterial({color:0x9fd8ff, transparent:true, opacity:0.85}), X0, 2.8, Z0 - 5.06);
  bx(g, 2.2, 3.4, 0.16, mk(0xf2f2f2), X0 + 5, 1.7, Z0 - 5.08);
  var cv = document.createElement("canvas"); cv.width = 512; cv.height = 160; var x = cv.getContext("2d");
  x.fillStyle = "#0e1612"; x.fillRect(0, 0, 512, 160); x.fillStyle = "#2ecc71"; x.fillRect(0, 0, 512, 8); x.fillRect(0, 152, 512, 8);
  [[30, 60], [58, 44], [86, 52], [114, 28], [142, 34]].forEach(function(b, i){ x.fillStyle = i === 4 ? "#EDBA3E" : "#2ecc71"; x.fillRect(b[0], b[1] + 50, 20, 100 - b[1] - 6); });
  x.strokeStyle = "#EDBA3E"; x.lineWidth = 5; x.beginPath(); x.moveTo(24, 118); x.lineTo(70, 92); x.lineTo(100, 100); x.lineTo(160, 52); x.stroke();
  x.textAlign = "center"; x.fillStyle = "#fff"; x.font = "800 44px Anton, Impact, sans-serif"; x.fillText("BUZZ BUSINESS", 340, 70); x.fillText("CENTER", 340, 116); x.fillStyle = "#EDBA3E"; x.font = "700 20px Barlow, sans-serif"; x.fillText("INVEST. EARN. COLLECT.", 340, 146);
  var sm = new T.Mesh(new T.PlaneGeometry(10, 3.1), new T.MeshBasicMaterial({map:new T.CanvasTexture(cv)})); sm.position.set(X0, 5.9, Z0 - 5.12); sm.rotation.y = Math.PI; g.add(sm);
  return g;
}

/* ---------- the shops: every owned business stands in the Business District, for everyone to see ---------- */
var NAMES = {foodtruck:"FOOD TRUCK", merch:"MERCH STAND", gym:"POWERHOUSE GYM", arcade:"BUZZ ARCADE", club:"RINGSIDE CLUB", stake:"ARENA STAKE"};
var LC = {};
function L(c){ return LC[c] || (LC[c] = new T.MeshLambertMaterial({color:c})); }
function BM(c){ var k = "b"+c; return LC[k] || (LC[k] = new T.MeshBasicMaterial({color:c})); }
function GM(c, o){ var k = "g"+c+o; return LC[k] || (LC[k] = new T.MeshBasicMaterial({color:c, transparent:true, opacity:o})); }
function cy(g, rt, rb, hh, sg, m, x, y, z){ var o = new T.Mesh(new T.CylinderGeometry(rt, rb, hh, sg), m); o.position.set(x, y, z); g.add(o); return o; }
function sph(g, r, m, x, y, z, sy){ var o = new T.Mesh(new T.SphereGeometry(r, 10, 7), m); o.position.set(x, y, z); if(sy) o.scale.y = sy; g.add(o); return o; }
function shopSign(g, biz, level, owner, y){
  var cv = document.createElement("canvas"); cv.width = 320; cv.height = 112; var x = cv.getContext("2d"); x.fillStyle = "#101014"; x.fillRect(0, 0, 320, 112); x.fillStyle = level >= 5 ? "#EDBA3E" : "#2ecc71"; x.fillRect(0, 0, 320, 8); x.fillRect(0, 104, 320, 8);
  x.textAlign = "center"; x.fillStyle = "#fff"; x.font = "800 34px Anton, Impact, sans-serif"; x.fillText(NAMES[biz] || biz.toUpperCase(), 160, 46); x.fillStyle = "#EDBA3E"; x.font = "800 22px sans-serif"; x.fillText("\u2605".repeat(level), 160, 74);
  x.fillStyle = "#d8cfbd"; x.font = "700 17px Barlow, sans-serif"; x.fillText(String(owner).slice(0, 20).toUpperCase(), 160, 96);
  var m = new T.Mesh(new T.PlaneGeometry(4.2, 1.47), new T.MeshBasicMaterial({map:new T.CanvasTexture(cv), side:T.DoubleSide})); m.position.set(0, y, 3.55); g.add(m);
}
function wallBox(g, w, h, d, tint, mat, y){ var K = null; try{ K = window.FWReal ? window.FWReal.kitFor(g) : null; }catch(e){} if(K){ K.B("w:concrete").box(0, 0, 0, w, h, d, tint, {top:false, tw:w, th:h}); K.B("r:membrane").top(0, h, 0, w, d, [0.3,0.3,0.33], 6); return null; } return bx(g, w, h, d, mat, 0, y, 0); }
function shopModel(biz, level, owner){
  var g = new T.Group(), k;
  bx(g, 11, 0.1, 10, L(0x6d6d76), 0, 0.02, 0.5);
  if(biz === "foodtruck"){
    bx(g, 5, 2.4, 3, L(0xE01B32), 0.6, 1.6, -0.3); bx(g, 1.9, 1.7, 2.8, L(0xb01426), -2.6, 1.1, -0.3); bx(g, 0.1, 0.8, 2.4, BM(0x9fd8ff), -3.56, 1.5, -0.3);
    bx(g, 2.6, 1.1, 0.1, L(0x15151a), 0.6, 2.0, 1.22); bx(g, 3, 0.1, 0.5, L(0xf2f2f2), 0.6, 1.4, 1.4);
    for(k = 0; k < 6; k++){ var st = bx(g, 0.5, 0.06, 1.1, L(k%2 ? 0xffffff : 0xE01B32), -0.9 + k*0.5, 2.85, 1.6); st.rotation.x = 0.35; }
    [[-2.6, 1.4], [-2.6, -2.0], [1.6, 1.4], [1.6, -2.0]].forEach(function(w){ var wh = cy(g, 0.5, 0.5, 0.35, 12, L(0x15151a), w[0], 0.5, w[1]); wh.rotation.x = Math.PI/2; });
    bx(g, 1.2, 0.06, 1.2, L(0xf2f2f2), -2.4, 0.9, 2.5); cy(g, 0.05, 0.05, 0.9, 5, L(0x888888), -2.4, 0.45, 2.5); var um = new T.Mesh(new T.ConeGeometry(1.1, 0.5, 8), L(0x2ecc71)); um.position.set(-2.4, 2.3, 2.5); g.add(um); cy(g, 0.03, 0.03, 1.5, 5, L(0x888888), -2.4, 1.6, 2.5);
  } else if(biz === "merch"){
    bx(g, 7, 3.4, 0.3, L(0x1d2b64), 0, 1.7, -3); bx(g, 6, 1, 1.2, L(0x8a6a48), 0, 0.5, -0.6); bx(g, 6.1, 0.08, 1.3, L(0xf2f2f2), 0, 1.04, -0.6);
    for(k = 0; k < 7; k++){ var sa = bx(g, 1, 0.06, 3.4, L(k%2 ? 0xffffff : 0xE01B32), -3 + k*1, 3.0, 0.6); sa.rotation.x = 0.28; }
    for(k = 0; k < 10; k++) bx(g, 0.55, 0.7, 0.06, L([0xE01B32, 0xffffff, 0x15151a, 0xEDBA3E, 0x2f6fdb][k%5]), -2.7 + (k%5)*1.35, 1.3 + Math.floor(k/5)*0.9, -2.8);
    bx(g, 0.9, 0.06, 0.5, L(0xEDBA3E), 2.3, 1.15, -0.6); cy(g, 0.3, 0.3, 0.1, 10, L(0xEDBA3E), 2.5, 1.12, -0.5);
  } else if(biz === "gym"){
    wallBox(g, 7.6, 4.6, 6, [0.42,0.47,0.58], L(0x1f2937), 2.3); bx(g, 7.8, 0.5, 6.2, L(0xE01B32), 0, 4.65, 0); bx(g, 5.4, 2.4, 0.12, GM(0x9fd8ff, 0.85), -0.6, 1.8, 3.02); bx(g, 1.4, 2.6, 0.15, L(0xf2f2f2), 2.6, 1.3, 3.03);
    for(k = 0; k < 3; k++) bx(g, 0.9, 1.1, 0.4, L(0x15151a), -2.4 + k*1.6, 0.9, 2.3);
    cy(g, 0.07, 0.07, 3, 8, L(0xcfd2d8), 0, 5.6, 0).rotation.z = Math.PI/2; sph(g, 0.55, L(0x15151a), -1.6, 5.6, 0); sph(g, 0.55, L(0x15151a), 1.6, 5.6, 0); sph(g, 0.4, L(0xE01B32), -2.1, 5.6, 0); sph(g, 0.4, L(0xE01B32), 2.1, 5.6, 0);
  } else if(biz === "arcade"){
    wallBox(g, 7.6, 4, 6.4, [0.4,0.28,0.62], L(0x241044), 2); bx(g, 7.8, 0.12, 6.6, BM(0xff2bd6), 0, 4.05, 0); bx(g, 7.8, 0.12, 6.6, BM(0x2bd6ff), 0, 0.15, 0); bx(g, 0.12, 3.8, 0.12, BM(0xff2bd6), -3.85, 2, 3.2); bx(g, 0.12, 3.8, 0.12, BM(0x2bd6ff), 3.85, 2, 3.2);
    bx(g, 5, 2.2, 0.12, GM(0xb78cff, 0.8), -0.5, 1.6, 3.22); bx(g, 1.3, 2.6, 0.15, L(0xf2f2f2), 2.8, 1.3, 3.23);
    cy(g, 0.12, 0.12, 1.6, 8, L(0xcfd2d8), 0, 4.9, 0); sph(g, 0.5, L(0xE01B32), 0, 5.8, 0);
  } else if(biz === "club"){
    wallBox(g, 7.6, 4.6, 6.4, [0.24,0.24,0.3], L(0x0b0b10), 2.3); bx(g, 7.8, 0.14, 6.6, BM(0xff1e3c), 0, 4.65, 0); bx(g, 0.14, 3.2, 0.14, BM(0xff1e3c), -1.5, 1.7, 3.25); bx(g, 0.14, 3.2, 0.14, BM(0xff1e3c), 1.5, 1.7, 3.25); bx(g, 3.2, 0.14, 0.14, BM(0xff1e3c), 0, 3.3, 3.25);
    bx(g, 2.6, 3, 0.12, L(0x15151a), 0, 1.5, 3.22); plane2(g, 3, 4.5, 0x7a0b19, 0, 0.05, 5.6);
    [-1.9, 1.9].forEach(function(px){ cy(g, 0.07, 0.07, 1, 6, L(0xEDBA3E), px, 0.5, 4.2); sph(g, 0.13, L(0xEDBA3E), px, 1.05, 4.2); }); bx(g, 3.6, 0.06, 0.06, L(0xE01B32), 0, 0.85, 4.2);
    [-2.2, 2.2].forEach(function(px, i){ var cn = new T.Mesh(new T.ConeGeometry(0.9, 6, 10, 1, true), GM(0xffffff, 0.14)); cn.position.set(px, 7.5, 0); cn.rotation.z = i ? -0.4 : 0.4; g.add(cn); });
  } else {
    cy(g, 3.4, 3.6, 2.4, 20, L(0x7d7f88), 0, 1.2, 0); cy(g, 2.4, 3.4, 1.0, 20, L(0xE01B32), 0, 2.9, 0); sph(g, 2.4, L(0xEDBA3E), 0, 3.4, 0, 0.55); bx(g, 2.4, 2.4, 0.2, L(0x15151a), 0, 1.2, 3.5); bx(g, 3.2, 0.3, 0.3, L(0xEDBA3E), 0, 2.6, 3.55);
    [[-3, 2.5], [3, 2.5], [-3, -2.5], [3, -2.5]].forEach(function(f){ cy(g, 0.04, 0.04, 3, 5, L(0xcfd2d8), f[0], 1.5, f[1]); bx(g, 0.7, 0.4, 0.04, L(0xE01B32), f[0] + 0.35, 2.8, f[1]); });
  }
  /* levels: gold trim, flags, LED strip, then a golden star */
  var top = biz === "stake" ? 4.2 : biz === "foodtruck" ? 3.4 : biz === "merch" ? 3.6 : 5.0;
  if(level >= 2) bx(g, 4.4, 0.1, 0.1, L(0xEDBA3E), 0, top - 0.35, 3.6);
  if(level >= 3) [-1, 1].forEach(function(sd){ cy(g, 0.04, 0.04, 3, 5, L(0xcfd2d8), sd*4.6, 1.5, 3.4); bx(g, 0.7, 0.45, 0.04, L(0xE01B32), sd*4.6 + sd*0.35, 2.7, 3.4); });
  if(level >= 4) bx(g, 4.2, 0.07, 0.07, BM(0x2bd6ff), 0, top - 0.25 - 1.6, 3.62);
  if(level >= 5){ var star = bx(g, 0.7, 0.7, 0.12, BM(0xffd23f), 0, top + 2.2, 3.5); star.rotation.z = Math.PI/4; bx(g, 0.7, 0.7, 0.12, BM(0xffd23f), 0, top + 2.2, 3.5); }
  shopSign(g, biz, level, owner, top + 0.9);
  try{ if(window.FWReal) window.FWReal.flush(g); }catch(e){}
  return g;
}
function plane2(g, w, d, c, x, y, z){ var o = new T.Mesh(new T.PlaneGeometry(w, d), L(c)); o.rotation.x = -Math.PI/2; o.position.set(x, y, z); g.add(o); return o; }
function buildShop(e){
  var P = C.SHOPS.plots[e.plot]; if(!P || shops[e.plot] && shops[e.plot].key === e.biz+"|"+e.level+"|"+e.owner+"|"+e.mine) return; dropShop(e.plot);
  var g = shopModel(e.biz, e.level, e.owner); g.position.set(P.x, 0, P.z); if(P.f < 0) g.rotation.y = Math.PI; S.scene.add(g);
  var box = {id:"shop", x:P.x, z:P.z, w:8, d:7, x0:P.x - 4, x1:P.x + 4, z0:P.z - 3.5, z1:P.z + 3.5}, arr = C.WORLD.boxes; arr.push(box);
  var spot = {id:"shop_"+e.plot, name:(NAMES[e.biz] || e.biz).toUpperCase(), x:P.door.x, z:P.door.z, r:3.2, interact:true, label:e.mine ? "COLLECT FROM MY SHOP" : "VIEW "+String(e.owner).toUpperCase()+"'S SHOP", biz:e.biz, plotNo:e.plot, mine:!!e.mine, owner:e.owner, level:e.level}, sarr = C.WORLD.spots; sarr.push(spot);
  shops[e.plot] = {g:g, scene:S.scene, box:box, arr:arr, spot:spot, sarr:sarr, key:e.biz+"|"+e.level+"|"+e.owner+"|"+e.mine};
}
function dropShop(n){
  var b = shops[n]; if(!b) return; b.scene.remove(b.g); var i = b.arr.indexOf(b.box); if(i >= 0) b.arr.splice(i, 1); i = b.sarr.indexOf(b.spot); if(i >= 0) b.sarr.splice(i, 1);
  b.g.traverse(function(o){ if(o.material && o.material.map){ o.material.map.dispose(); o.material.dispose(); } }); delete shops[n];
}
function streamShops(){
  if(!S || !C || !C.SHOPS) return; var H = window.FWHousing, ab = window.FWTravel && window.FWTravel.abroad && window.FWTravel.abroad();
  if(ab || H && H.isInside && H.isInside()) return;
  var seen = {}, P = S.p; DIST.forEach(function(e){ var pl = C.SHOPS.plots[e.plot]; if(!pl) return; seen[e.plot] = 1; var dx = pl.x - P.x, dz = pl.z - P.z, d2 = dx*dx + dz*dz; if(d2 < 230*230) buildShop(e); else if(d2 > 320*320) dropShop(e.plot); });
  Object.keys(shops).forEach(function(n){ if(!seen[n]) dropShop(n); });
}
function loadDistrict(){ if(!X.signedIn()) return Promise.resolve(); return X.rpc("fw_biz_district").then(function(r){ DIST = r || []; streamShops(); }).catch(function(){}); }
function interactShop(sp){
  if(!sp.mine){ X.where(S, String(sp.owner).toUpperCase()+"'S "+sp.name+"  \u2605"+sp.level); return; }
  X.rpc("fw_biz_collect", {p_biz:sp.biz}).then(function(r){ X.setCash(S, r.balance); X.where(S, r.collected > 0 ? "COLLECTED "+money(r.collected) : "NOTHING TO COLLECT YET"); snd(r.collected > 0 ? "buy" : "click"); return load(); }).catch(function(e){ snd("error"); X.where(S, nice(e).toUpperCase()); });
}

/* ---------- the panel ---------- */
function open(){
  if(!S) return;
  if(!X.signedIn()){ X.where(S, "LOG IN TO RUN A BUSINESS"); return; }
  load().then(function(){ if(S && S.alive && ST) show(""); }).catch(function(e){ X.where(S, nice(e).toUpperCase()); });
}
function show(msg0){
  var body = null, msg = msg0 || "", ok = false, arm = "", busy = false;
  clearInterval(timer);
  X.panel(S, function(b){ b.appendChild(h("h3", "", "BUZZ BUSINESS CENTER")); body = h("div"); b.appendChild(body); draw(); });
  timer = setInterval(function(){ if(!document.getElementById("fw-panel") || !S){ clearInterval(timer); return; } ticks.forEach(function(f){ f(); }); live.forEach(function(l){ var p = pendingNow(l.o); l.t.textContent = money(p); l.bar.style.width = (l.o.max_pending ? Math.min(100, p*100/l.o.max_pending) : 0)+"%"; if(l.btn) l.btn.disabled = busy || p < 1; if(l.all){ var tp = totalPending(); l.all.textContent = "Collect everything: "+money(tp); l.all.disabled = busy || tp < 1; } }); }, 1000);
  function act(rpc, args, label){
    busy = true; msg = "Processing..."; ok = false; draw();
    X.rpc(rpc, args).then(function(r){ ok = true; snd("buy"); msg = label(r); loadDistrict(); return load(); }).catch(function(e){ ok = false; snd("error"); msg = nice(e); return load().catch(function(){}); })
      .then(function(){ busy = false; arm = ""; if(document.getElementById("fw-panel")) draw(); });
  }
  function draw(){
    body.innerHTML = ""; live = []; ticks = []; var cfg = ST.config;
    var c1 = h("p", "", "Your BUZZ CASH: "+money(ST.balance)); c1.style.cssText = "color:#EDBA3E;font-weight:800"; body.appendChild(c1);
    if(ST.daily){   /* the daily bonus, and any event you have started */
      var dl = h("p"); dl.style.cssText = "border:1px solid "+(ST.daily.active ? "#EDBA3E" : "#2a2a33")+";border-radius:10px;padding:8px;font-weight:700"; var dsp = document.createElement("span"); dl.appendChild(dsp); body.appendChild(dl);
      ticks.push(function(){ var t = srvNow(), a = Date.parse(ST.daily.starts_at), b = Date.parse(ST.daily.ends_at); dsp.textContent = t >= a && t < b ? "\uD83D\uDD25 "+ST.daily.name.toUpperCase()+" x"+ST.daily.mult+": all businesses earn faster. Ends in "+left(b - t) : "\u23F0 "+ST.daily.name+" (x"+ST.daily.mult+" income) starts in "+left(a - t); }); ticks[ticks.length-1]();
      (ST.events || []).forEach(function(e){ var ep = h("p"); ep.style.cssText = "border:1px solid #EDBA3E;border-radius:10px;padding:8px;font-weight:700"; var es = document.createElement("span"); ep.appendChild(es); body.appendChild(ep);
        ticks.push(function(){ var r = Date.parse(e.ends_at) - srvNow(); es.textContent = "\uD83C\uDF89 "+e.name.toUpperCase()+" x"+e.mult+(e.biz ? " ("+(NAMES[e.biz] || e.biz)+")" : "")+": "+(r > 0 ? "ends in "+left(r) : "over"); }); ticks[ticks.length-1](); }); }
    if(ST.owned.length){ var all = h("button", "fwbtn red", "Collect everything: "+money(totalPending())); all.type = "button"; all.disabled = busy || totalPending() < 1;
      all.addEventListener("click", function(){ act("fw_biz_collect", {}, function(r){ return r.collected > 0 ? "Collected "+money(r.collected)+"." : "Nothing to collect yet."; }); }); body.appendChild(all); live.push({o:{max_pending:0, rate:0, pending:0}, t:h("span"), bar:h("span"), all:all}); live[live.length-1].o = {max_pending:0, rate:0, pending:0}; }
    if(msg){ var mp = h("p", "", msg); mp.style.color = ok ? "#7be39b" : "#EDBA3E"; body.appendChild(mp); }
    cfg.types.forEach(function(t){
      var o = ownedOf(t.id), card = h("div"); card.style.cssText = "border:1px solid #2a2a33;border-radius:12px;padding:10px;margin:8px 0";
      if(!o){
        card.appendChild(h("b", "", t.name)); var d = h("p", "", t.desc); card.appendChild(d);
        var pay = Math.ceil(t.price/t.income); card.appendChild(h("p", "", "Price "+money(t.price)+"  \u2022  earns "+money(t.income)+" an hour  \u2022  pays for itself in about "+pay+" hours"));
        var key = "buy|"+t.id, bt = h("button", "fwbtn"+(arm === key ? " red" : ""), arm === key ? "TAP AGAIN TO BUY FOR "+money(t.price) : "Buy for "+money(t.price)); bt.type = "button"; bt.disabled = busy || ST.balance < t.price && arm !== key;
        bt.addEventListener("click", function(){ if(arm !== key){ arm = key; draw(); return; } act("fw_biz_buy", {p_biz:t.id}, function(){ return "You now own "+t.name+"!"; }); }); card.appendChild(bt);
        if(ST.balance < t.price) card.appendChild(h("p", "", "You need "+money(t.price - ST.balance)+" more."));
      } else {
        card.appendChild(h("b", "", t.name+"  \u2022  Level "+o.level+" of 5")); card.appendChild(h("p", "", "Earns "+money(o.rate)+" an hour. Storage holds "+money(o.max_pending)+" ("+o.cap+" hours)."));
        var row = h("p"); row.appendChild(document.createTextNode("Ready to collect: ")); var tv = h("b", "", money(pendingNow(o))); row.appendChild(tv); card.appendChild(row);
        var barw = h("div"); barw.style.cssText = "height:8px;border-radius:6px;background:#23232b;overflow:hidden;margin:4px 0 8px"; var bar = h("div"); bar.style.cssText = "height:100%;background:#2ecc71;width:"+(o.max_pending ? Math.min(100, pendingNow(o)*100/o.max_pending) : 0)+"%"; barw.appendChild(bar); card.appendChild(barw);
        var col = h("button", "fwbtn red", "Collect"); col.type = "button"; col.disabled = busy || pendingNow(o) < 1; col.addEventListener("click", function(){ act("fw_biz_collect", {p_biz:t.id}, function(r){ return "Collected "+money(r.collected)+" from "+t.name+"."; }); }); card.appendChild(col);
        live.push({o:o, t:tv, bar:bar, btn:col});
        if(o.level < 5){
          var cost = Math.floor(t.price*cfg.upgrade[o.level-1]), nxt = Math.floor(t.income*cfg.mult[o.level]), key2 = "up|"+t.id;
          var up = h("button", "fwbtn"+(arm === key2 ? " red" : ""), arm === key2 ? "TAP AGAIN TO UPGRADE FOR "+money(cost) : "Upgrade to Level "+(o.level+1)+": "+money(cost)+" (earns "+money(nxt)+" an hour)"); up.type = "button"; up.disabled = busy || (ST.balance + pendingNow(o) < cost && arm !== key2);
          up.addEventListener("click", function(){ if(arm !== key2){ arm = key2; draw(); return; } act("fw_biz_upgrade", {p_biz:t.id}, function(r){ return t.name+" is now Level "+r.level+"."+(r.collected ? " Collected "+money(r.collected)+" too." : ""); }); }); card.appendChild(up);
        } else card.appendChild(h("p", "", "Top level reached."));
        card.appendChild(h("p", "", "Earned so far: "+money(o.earned)));
      }
      body.appendChild(card);
    });
    body.appendChild(h("p", "", "Income builds up while you are away, up to the storage limit, so come back and collect. Upgrading collects what is waiting first."));
    var cl = h("button", "fwbtn", "Close"); cl.type = "button"; cl.addEventListener("click", function(){ X.closePanel(S); }); body.appendChild(cl);
  }
}

function start(s, host){
  T = window.THREE; X = host; S = s; ST = null; told = false; poll = 20; if(!T || !X) return;
  C = window.FWCore; s.scene.add(building()); DIST = []; shops = {}; announced = ""; shopT = 0; distT = 5;
  if(X.signedIn()) load().then(function(){ var tp = totalPending(); if(S && !told && tp >= 1){ told = true; setTimeout(function(){ if(S) X.where(S, "\uD83D\uDCBC "+money(tp)+" READY TO COLLECT"); }, 4000); } }).catch(function(){});
}
function frame(s, dt){ if(!S || s !== S) return; shopT -= dt; if(shopT <= 0){ shopT = 1; streamShops(); } distT -= dt; if(distT <= 0){ distT = 90; loadDistrict(); } poll -= dt; if(poll <= 0){ poll = 60; if(X.signedIn() && !document.getElementById("fw-panel")) load().catch(function(){}); } }
function stop(){ clearInterval(timer); live = []; ticks = []; Object.keys(shops).forEach(dropShop); DIST = []; S = null; ST = null; }
function interact(sp, s){ if(sp.id === "bizcenter") open(); else if(sp.id.indexOf("shop_") === 0) interactShop(sp); }
window.FWBusiness = {version:"phase-18", start:start, frame:frame, stop:stop, interact:interact, open:open};
})();
