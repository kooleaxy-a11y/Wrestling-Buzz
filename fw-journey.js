/* Free World journey add-on (Phase 13).
   - Stamina: running tires you out fast, walking slowly, and an exhausted player crawls. Cars never tire you. A car is the answer to the long roads.
   - Roadside shops that money can buy relief from: energy drinks and food, a motel, a taxi rank (and a car outlet in every town).
   - A huge world: scenery (forests, farms, desert, mountains) and towns are built as you approach and removed behind you, so phones stay fast.
   Prices live on the server (freeworld-social.sql, Part 5). Nothing here changes the home city. */
(function(){
"use strict";
var T = null, C = null, S = null, ST = {max:100, drainRun:10, drainWalk:2.0, regen:2.5, regenCar:2, back:30, crawl:0.3};
var CHUNK = 120, LOAD_R = 380, KEEP_R = 520, chunks = {}, towns = {}, shared = {}, scanT = 0, hudEl = null, hudT = 0, toastT = 0, exhaustedMsg = 0;
function h(t, c, x){ var e = document.createElement(t); if(c) e.className = c; if(x != null) e.textContent = x; return e; }
function money(n){ return "B "+Number(n).toLocaleString(); }
function rpc(name, args){
  return getUserToken().then(function(t){ if(!t) throw new Error("not_signed_in");
    return fetch(SUPABASE_URL+"/rest/v1/rpc/"+name, {method:"POST", headers:{apikey:SUPABASE_KEY, Authorization:"Bearer "+t, "Content-Type":"application/json"}, body:JSON.stringify(args||{})}); })
  .then(function(r){ return r.json().catch(function(){ return null; }).then(function(j){ if(!r.ok) throw new Error((j && (j.message||j.hint)) || ("http_"+r.status)); return j; }); });
}
function why(e){
  var m = String(e && e.message || e);
  if(/not_signed_in/.test(m)) return "Log in to your Wrestling Buzz account first.";
  if(/not_enough_cash/.test(m)) return "Not enough BUZZ CASH.";
  if(/no_wallet/.test(m)) return "Start Promoter Mode first. It creates your BUZZ CASH wallet.";
  if(/Could not find|PGRST202|http_404/.test(m)) return "This shop is not switched on yet.";
  if(/does not exist|42P01|42703/i.test(m)) return "The server is missing a table. Run freeworld-social.sql again. ("+m.slice(0,80)+")";
  return "Something went wrong. ("+m.slice(0,80)+")";
}
function abroad(){ return !!(window.FWTravel && window.FWTravel.abroad && window.FWTravel.abroad()); }
function inCity(x, z){ return x > -200 && x < 200 && z > -270 && z < 200; }

/* ============================ stamina ============================ */
function load(s){
  var st = {v:100, ex:false, none:0, half:0, t:Date.now()};
  try{ var j = JSON.parse(localStorage.getItem("wb_fw_stam") || "null"); if(j && typeof j.v === "number"){ st.v = Math.min(100, j.v + Math.max(0, (Date.now()-j.t)/1000)*ST.regen); st.none = j.none || 0; st.half = j.half || 0; } }catch(e){}
  s.stam = st; return st;
}
function save(st){ try{ localStorage.setItem("wb_fw_stam", JSON.stringify({v:st.v, t:Date.now(), none:st.none, half:st.half})); }catch(e){} }
function ensureHud(s){
  if(hudEl && hudEl.parentNode) return; var root = s.root || document.body;
  hudEl = h("div"); hudEl.id = "fw-stam"; hudEl.style.cssText = "position:absolute;left:9px;top:calc(env(safe-area-inset-top,0px) + 128px);width:190px;z-index:3;pointer-events:none;font-family:inherit;color:#fff";
  hudEl.innerHTML = '<div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;letter-spacing:.08em;opacity:.9"><span id="fw-stam-l">STAMINA</span><span id="fw-stam-s"></span></div>'+
    '<div style="height:9px;background:rgba(0,0,0,.55);border-radius:6px;overflow:hidden;margin-top:3px;border:1px solid rgba(255,255,255,.18)"><i id="fw-stam-b" style="display:block;height:100%;width:100%;background:#3fbf7f"></i></div>'+
    '<div id="fw-stam-d" style="font-size:11px;opacity:.8;margin-top:3px"></div>';
  root.appendChild(hudEl);
}
function toast(s, msg, col){
  var root = s.root || document.body, t = document.getElementById("fw-jtoast"); if(!t){ t = h("div"); t.id = "fw-jtoast"; t.style.cssText = "position:absolute;left:50%;top:32%;transform:translateX(-50%);z-index:4;max-width:84%;text-align:center;padding:12px 18px;border-radius:14px;background:rgba(10,10,14,.88);border:2px solid #E01B32;font-weight:800;pointer-events:none;transition:opacity .3s"; root.appendChild(t); }
  t.textContent = msg; t.style.borderColor = col || "#E01B32"; t.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(function(){ t.style.opacity = 0; }, 3200);
}
function paint(s){
  var st = s.stam; if(!hudEl) return; var p = Math.max(0, Math.min(100, st.v)), b = document.getElementById("fw-stam-b"), l = document.getElementById("fw-stam-s"), d = document.getElementById("fw-stam-d"), now = Date.now();
  if(!b || !l || !d) return; b.style.width = p+"%"; b.style.background = st.ex ? "#E01B32" : p < 30 ? "#EDBA3E" : "#3fbf7f";
  var buff = st.none > now ? "NO DRAIN "+Math.ceil((st.none-now)/60000)+"m" : st.half > now ? "HALF DRAIN "+Math.ceil((st.half-now)/60000)+"m" : "";
  l.textContent = st.ex ? "EXHAUSTED" : buff;
  var dist = Math.round(Math.sqrt(s.p.x*s.p.x + s.p.z*s.p.z)); d.textContent = abroad() ? "" : (inCity(s.p.x, s.p.z) ? "BUZZ CITY" : "BUZZ CITY: "+(dist >= 1000 ? (dist/1000).toFixed(1)+" km" : dist+" m"));
}
/* called by freeworld.js every frame; returns the walking input to use */
function input(s, dx, dz, run, dt, drv){
  var st = s.stam, now = Date.now(); T = window.THREE; C = window.FWCore; S = s; if(!st){ st = load(s); start(s); } ensureHud(s);
  if(abroad()){ if(hudEl) hudEl.style.display = "none"; return {dx:dx, dz:dz, run:run}; } if(hudEl) hudEl.style.display = "";
  var mag = Math.sqrt(dx*dx + dz*dz), moving = mag > 0.1 && !drv && !s.paused;
  if(st.ex || st.v <= 0) run = false;
  var bm = st.none > now ? 0 : st.half > now ? 0.5 : 1, zone = inCity(s.p.x, s.p.z) ? 0.35 : 1;
  if(drv) st.v = Math.min(ST.max, st.v + ST.regenCar*dt);
  else if(moving){ st.v -= (run ? ST.drainRun : ST.drainWalk) * dt * bm * zone; }
  else st.v = Math.min(ST.max, st.v + ST.regen*dt);
  if(st.v <= 0){ st.v = 0; if(!st.ex){ st.ex = true; toast(s, "YOU ARE EXHAUSTED! Rest, buy a drink, take a taxi, or get a car.", "#E01B32"); } }
  else if(st.ex && st.v >= ST.back) st.ex = false;
  hudT += dt; if(hudT > 0.12){ hudT = 0; paint(s); if(Math.random() < 0.05) save(st); }
  var mul = st.ex ? ST.crawl : (st.v < 20 ? 0.75 : 1);
  return {dx:dx, dz:dz, run:run, mul:mul};
}
function refill(s, amount, halfMin, noneMin){ var st = s.stam; st.v = Math.min(ST.max, st.v + amount); if(st.v >= ST.back) st.ex = false; if(halfMin) st.half = Math.max(st.half, Date.now() + halfMin*60000); if(noneMin) st.none = Math.max(st.none, Date.now() + noneMin*60000); save(st); paint(s); }

/* ============================ shops ============================ */
function css(){
  if(document.getElementById("fw-journey-css")) return; var st = h("style"); st.id = "fw-journey-css";
  st.textContent = ".fwpanel.fwj .fwbtn{display:inline-flex;align-items:center;justify-content:center;width:auto;min-width:0;margin:0;padding:10px 16px;flex:none}.fwpanel.fwj .fwtwo .fwbtn{flex:1}";
  document.head.appendChild(st);
}
function shell(root, title, sub){
  var old = document.getElementById("fw-jpanel"); if(old) old.remove(); css();
  var p = h("div","fwpanel fwj"); p.id = "fw-jpanel"; var b = h("div","fwbox"); b.style.cssText = "display:flex;flex-direction:column;gap:8px;max-height:92dvh;width:min(430px,100%)"; p.appendChild(b);
  var top = h("div"); top.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px"; var ti = h("div"); ti.appendChild(h("h3","",title)); if(sub){ var sb = h("small","",sub); sb.style.opacity = ".7"; ti.appendChild(sb); } top.appendChild(ti);
  var x = h("button","fwbtn","Close"); x.type = "button"; x.addEventListener("click", function(){ p.remove(); }); top.appendChild(x); b.appendChild(top); root.appendChild(p); return {panel:p, box:b};
}
function note(host, t, col){ var p = h("p","",t); p.style.cssText = "font-size:14px;margin:0;min-height:1.2em;color:"+(col || "#EDBA3E"); host.appendChild(p); return p; }
function setCash(n){ var c = document.getElementById("fw-cash"); if(c && n != null) c.textContent = "BUZZ CASH: "+money(n); }
var EFFECT = {drink:[50,0,0], meal:[100,3,0], pack:[100,0,10], rest:[100,5,0], suite:[100,0,15]};
function shopPanel(s, sp, ids, title){
  var sh = shell(s.root, title, sp.town ? (townName(sp.town)) : ""), msg = note(sh.box, "Loading...");
  var list = h("div"); list.style.cssText = "display:flex;flex-direction:column;gap:8px;overflow-y:auto;min-height:0"; sh.box.appendChild(list);
  rpc("fw_service_catalog").then(function(cat){
    msg.textContent = ""; setCash(cat.balance);
    cat.services.filter(function(x){ return ids.indexOf(x.id) >= 0; }).forEach(function(it){
      var c = h("div"); c.style.cssText = "border:1px solid #2a2a30;border-radius:12px;padding:10px;background:#0b0b0d"; c.appendChild(h("b","",it.name));
      var d = h("small","",it.desc); d.style.cssText = "display:block;opacity:.75;margin:2px 0 8px"; c.appendChild(d);
      var b = h("button","fwbtn red","Buy for "+money(it.price)); b.type = "button";
      b.addEventListener("click", function(){ b.disabled = true; msg.style.color = "#EDBA3E"; msg.textContent = "Paying...";
        rpc("fw_service_buy", {p_service:it.id, p_dest:null}).then(function(r){ setCash(r.balance); var e = EFFECT[it.id] || [0,0,0]; refill(s, e[0], e[1], e[2]); msg.style.color = "#3fbf7f"; msg.textContent = "Done. Feeling better!"; toast(s, it.name+" bought. Stamina restored.", "#3fbf7f"); })
        .catch(function(er){ msg.style.color = "#ff5468"; msg.textContent = why(er); }).then(function(){ b.disabled = false; }); });
      c.appendChild(b); list.appendChild(c); });
  }).catch(function(e){ msg.style.color = "#ff5468"; msg.textContent = why(e); });
}
function townName(id){ var t = (window.FWCore && window.FWCore.TOWNS || []).filter(function(x){ return x.id === id; })[0]; return t ? t.name : ""; }
function taxiPanel(s, sp){
  var here = sp.town, sh = shell(s.root, "TAXI RANK", townName(here)), msg = note(sh.box, "Loading fares...");
  var list = h("div"); list.style.cssText = "display:flex;flex-direction:column;gap:8px;overflow-y:auto;min-height:0"; sh.box.appendChild(list);
  rpc("fw_service_catalog").then(function(cat){
    msg.textContent = "Flat fare to any stop. Sit back and relax."; setCash(cat.balance);
    cat.taxi.filter(function(d){ return d.id !== here; }).forEach(function(d){
      var row = h("div"); row.style.cssText = "display:flex;align-items:center;gap:10px;border:1px solid #2a2a30;border-radius:12px;padding:10px;background:#0b0b0d"; var nm = h("b","",d.name); nm.style.cssText = "flex:1;min-width:0"; row.appendChild(nm);
      var b = h("button","fwbtn red",money(d.fare)); b.type = "button";
      b.addEventListener("click", function(){ b.disabled = true; msg.style.color = "#EDBA3E"; msg.textContent = "Paying...";
        rpc("fw_service_buy", {p_service:"taxi", p_dest:d.id}).then(function(r){ setCash(r.balance); sh.panel.remove(); taxiRide(s, d); })
        .catch(function(er){ msg.style.color = "#ff5468"; msg.textContent = why(er); b.disabled = false; }); });
      row.appendChild(b); list.appendChild(row); });
  }).catch(function(e){ msg.style.color = "#ff5468"; msg.textContent = why(e); });
}
function destPoint(id){
  if(id === "buzz_city"){ var sp = window.FWCore.WORLD.spawn; return {x:sp.x, z:sp.z}; }
  var t = (window.FWCore.TOWNS || []).filter(function(x){ return x.id === id; })[0]; return t ? {x:t.x + 26, z:t.z + 14} : null;
}
function taxiRide(s, d){
  var p = destPoint(d.id); if(!p) return; var root = s.root, ov = h("div"), cv = h("canvas"); ov.style.cssText = "position:absolute;inset:0;z-index:28;background:#05060a"; cv.style.cssText = "width:100%;height:100%;display:block"; ov.appendChild(cv); root.appendChild(ov);
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5), Wd = Math.max(240, innerWidth), Ht = Math.max(320, innerHeight); cv.width = Wd*dpr; cv.height = Ht*dpr; var x = cv.getContext("2d"), t0 = performance.now(), TOT = 5.5, moved = false, alive = true;
  function done(){ if(!alive) return; alive = false; if(ov.parentNode) ov.parentNode.removeChild(ov); }
  function frame(now){
    if(!alive) return; if(!S || !S.alive){ done(); return; } requestAnimationFrame(frame); var t = (now - t0)/1000; x.setTransform(dpr,0,0,dpr,0,0);
    var gr = x.createLinearGradient(0,0,0,Ht); gr.addColorStop(0,"#0b1026"); gr.addColorStop(1,"#3a2146"); x.fillStyle = gr; x.fillRect(0,0,Wd,Ht);
    x.fillStyle = "#171a26"; for(var i = 0; i < 14; i++){ var bx = ((i*140 - t*260) % (Wd+300) + Wd+300) % (Wd+300) - 150, bh = 120 + (i*53 % 200); x.fillRect(bx, Ht*0.62 - bh, 100, bh); x.fillStyle = "#ffd27a"; for(var wy = 0; wy < bh - 20; wy += 28) x.fillRect(bx+14, Ht*0.62 - bh + 10 + wy, 10, 12); x.fillStyle = "#171a26"; }
    x.fillStyle = "#23252b"; x.fillRect(0, Ht*0.62, Wd, Ht); x.fillStyle = "#EDBA3E"; for(i = 0; i < 9; i++){ var rx = ((i*180 - t*900) % (Wd+300) + Wd+300) % (Wd+300) - 150; x.fillRect(rx, Ht*0.62 + 70, 90, 8); }
    var cx = Wd/2 - 80, cy = Ht*0.62 + 20 + Math.sin(t*22)*1.5; x.fillStyle = "#f2c200"; x.beginPath(); x.moveTo(cx,cy); x.lineTo(cx+30,cy-42); x.lineTo(cx+110,cy-42); x.lineTo(cx+140,cy-6); x.lineTo(cx+160,cy-6); x.lineTo(cx+160,cy+26); x.lineTo(cx-6,cy+26); x.closePath(); x.fill();
    x.fillStyle = "#1d2a38"; x.fillRect(cx+38,cy-36,30,26); x.fillRect(cx+74,cy-36,30,26); x.fillStyle = "#111"; [28,128].forEach(function(wx){ x.beginPath(); x.arc(cx+wx, cy+26, 17, 0, 7); x.fill(); x.fillStyle = "#999"; x.beginPath(); x.arc(cx+wx, cy+26, 8, 0, 7); x.fill(); x.fillStyle = "#111"; });
    x.fillStyle = "rgba(255,243,176,.35)"; x.beginPath(); x.moveTo(cx+160,cy); x.lineTo(cx+360,cy-20); x.lineTo(cx+360,cy+50); x.closePath(); x.fill();
    x.textAlign = "center"; x.fillStyle = "#EDBA3E"; x.font = "800 30px Anton, Impact, sans-serif"; x.fillText("TAXI TO "+d.name.toUpperCase(), Wd/2, Ht*0.2); x.fillStyle = "#ffffffcc"; x.font = "700 15px Barlow, sans-serif"; x.fillText("Sit back and relax", Wd/2, Ht*0.2 + 28);
    x.fillStyle = "rgba(255,255,255,.15)"; x.fillRect(Wd*0.15, Ht*0.86, Wd*0.7, 8); x.fillStyle = "#E01B32"; x.fillRect(Wd*0.15, Ht*0.86, Wd*0.7*Math.min(1, t/TOT), 8);
    if(t > TOT - 0.7 && !moved){ moved = true; teleport(S, p); }
    if(t >= TOT){ done(); toast(S, "Welcome to "+d.name+"!", "#3fbf7f"); refill(S, 25, 0, 0); }
  }
  requestAnimationFrame(frame);
}
function teleport(s, p){
  s.p.x = p.x; s.p.z = p.z; s.p.vx = 0; s.p.vz = 0; s.camPos && s.camPos.set(p.x, 6, p.z + 10); s.spotId = null;
  try{ if(s.net && s.net.room) s.net.room.leave(); }catch(e){}       /* the game reconnects by itself and rejoins at the new spot */
}
function interact(sp, s){
  if(abroad()) return; if(s.car && s.car.driving){ toast(s, "Park your car first.", "#EDBA3E"); return; } if(!s.stam) load(s);
  if(sp.id === "stop_energy") shopPanel(s, sp, ["drink","meal","pack"], "ENERGY STOP");
  else if(sp.id === "stop_motel") shopPanel(s, sp, ["rest","suite"], "BUZZ MOTEL");
  else if(sp.id === "stop_taxi") taxiPanel(s, sp);
}

/* ============================ world scenery, streamed ============================ */
function M(c){ var k = "m"+c; return shared[k] || (shared[k] = new T.MeshLambertMaterial({color:c, flatShading:true})); }
function B(c){ var k = "b"+c; return shared[k] || (shared[k] = new T.MeshBasicMaterial({color:c})); }
function box(g, w, hh, d, m, x, y, z){ var o = new T.Mesh(new T.BoxGeometry(w,hh,d), m); o.position.set(x,y,z); g.add(o); return o; }
function rng(seed){ var a = seed >>> 0; return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function biome(cx, cz){        /* cx, cz = chunk centre in metres */
  if(cx < -300 && cz < 100) return "forest"; if(cx > 300 && Math.abs(cz) < 500) return "desert"; if(cz > 300) return "farm"; if(cx > 300 && cz < -300) return "mountain"; if(cx < -300 && cz > 300) return "forest"; return "meadow";
}
var GROUND = {forest:0x3f8f4f, desert:0xd9c28a, farm:0x8fbf5a, mountain:0x7f8a80, meadow:null};
function nearAnyRoad(x, z, d){ return C.nearRoad(x, z, d); }
function treeSet(g, R, n, kind, cxm, czm){
  var items = []; for(var i = 0, tries = 0; i < n && tries < n*4; tries++){ var x = cxm + (R()-0.5)*CHUNK, z = czm + (R()-0.5)*CHUNK; if(inCity(x, z) || nearAnyRoad(x, z, 16) || townNear(x, z, 85)) continue; items.push([x, z, 0.8 + R()*0.9, R()*6.28]); i++; }
  if(!items.length) return;
  var tg, fg, tm, fm;
  if(kind === "desert"){ tg = new T.CylinderGeometry(0.35,0.45,3.2,6); fg = new T.BoxGeometry(2.2,0.35,0.35); tm = M(0x3a8a4a); fm = M(0x3a8a4a); }
  else if(kind === "rock"){ tg = new T.DodecahedronGeometry(1.8,0); fg = null; tm = M(0x8a8f96); }
  else { tg = new T.CylinderGeometry(0.28,0.38,2.4,6); fg = new T.ConeGeometry(kind === "pine" ? 1.9 : 2.3, kind === "pine" ? 6.2 : 5, 7); tm = M(0x6b4a2a); fm = M(kind === "pine" ? 0x2f6f45 : 0x3b9b4f); }
  var im = new T.InstancedMesh(tg, tm, items.length), imf = fg ? new T.InstancedMesh(fg, fm, items.length) : null, d = new T.Object3D(), i2;
  for(i2 = 0; i2 < items.length; i2++){ var it = items[i2];
    d.position.set(it[0], kind === "rock" ? 0.8*it[2] : 1.2*it[2], it[1]); d.scale.set(it[2], it[2], it[2]); d.rotation.y = it[3]; d.updateMatrix(); im.setMatrixAt(i2, d.matrix);
    if(imf){ d.position.set(it[0], (kind === "desert" ? 1.9 : 4.2)*it[2], it[1]); d.updateMatrix(); imf.setMatrixAt(i2, d.matrix); } }
  im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; g.add(im); if(imf){ imf.instanceMatrix.needsUpdate = true; imf.frustumCulled = false; g.add(imf); }
}
function townNear(x, z, r){ var T2 = C.TOWNS || []; for(var i = 0; i < T2.length; i++){ var t = T2[i]; if(Math.abs(x-t.x) < r && Math.abs(z-t.z) < r) return true; } return false; }
function buildChunk(ix, iz){
  var cxm = (ix + 0.5)*CHUNK, czm = (iz + 0.5)*CHUNK; if(inCity(cxm, czm) || Math.abs(cxm) > 910 || Math.abs(czm) > 910) return null;
  var R = rng((ix*73856093) ^ (iz*19349663) ^ 77), g = new T.Group(), b = biome(cxm, czm), gc = GROUND[b];
  if(gc != null){ var pl = new T.Mesh(new T.PlaneGeometry(CHUNK+1, CHUNK+1), M(gc)); pl.rotation.x = -Math.PI/2; pl.position.set(cxm, 0.03, czm); g.add(pl); }
  if(b === "forest") treeSet(g, R, 90, "oak", cxm, czm); else if(b === "mountain"){ treeSet(g, R, 40, "pine", cxm, czm); treeSet(g, R, 18, "rock", cxm, czm); }
  else if(b === "desert"){ treeSet(g, R, 8, "desert", cxm, czm); treeSet(g, R, 7, "rock", cxm, czm); }
  else if(b === "farm"){
    for(var k = 0; k < 3; k++){ var fx = cxm + (R()-0.5)*70, fz = czm + (R()-0.5)*70; if(inCity(fx, fz) || nearAnyRoad(fx, fz, 28) || townNear(fx, fz, 90)) continue; var f = new T.Mesh(new T.PlaneGeometry(36, 26), M([0xc8b04a,0x6fa84a,0xa9c05a][k])); f.rotation.x = -Math.PI/2; f.position.set(fx, 0.05, fz); g.add(f); }
    if(R() < 0.3){ var bx = cxm + (R()-0.5)*60, bz = czm + (R()-0.5)*60; if(!inCity(bx, bz) && !nearAnyRoad(bx, bz, 30) && !townNear(bx, bz, 90)){ box(g, 12, 7, 9, M(0xa8322f), bx, 3.5, bz); box(g, 13, 1.2, 10, M(0x4a2a1a), bx, 7.4, bz); } }
    treeSet(g, R, 10, "oak", cxm, czm);
  } else treeSet(g, R, 22, "oak", cxm, czm);
  if(R() < 0.06 && b !== "desert"){ var wx = cxm + (R()-0.5)*50, wz = czm + (R()-0.5)*50; if(!inCity(wx, wz) && !nearAnyRoad(wx, wz, 30) && !townNear(wx, wz, 90)){ var wm = new T.CylinderGeometry(1.4,2.2,14,8); var wt = new T.Mesh(wm, M(0xe8e1d0)); wt.position.set(wx,7,wz); g.add(wt); [0,1,2,3].forEach(function(q){ var bl = box(g, 0.5, 11, 0.3, M(0xf2f2f2), wx, 14, wz+1.6); bl.rotation.z = q*Math.PI/2 + 0.4; bl.position.set(wx + Math.cos(q*Math.PI/2+0.4)*0, 14, wz+1.6); }); } }
  return g;
}
function sign(g, text, sub, w, hh, x, y, z, rotY){
  var c = document.createElement("canvas"); c.width = 512; c.height = 128; var cx = c.getContext("2d"); cx.fillStyle = "#101014"; cx.fillRect(0,0,512,128); cx.fillStyle = "#EDBA3E"; cx.fillRect(0,0,512,6); cx.fillRect(0,122,512,6);
  cx.textAlign = "center"; cx.fillStyle = "#fff"; cx.font = "800 "+(text.length > 12 ? 46 : 58)+"px Anton, Impact, sans-serif"; cx.fillText(text, 256, sub ? 68 : 82); if(sub){ cx.fillStyle = "#EDBA3E"; cx.font = "700 22px Barlow, sans-serif"; cx.fillText(sub, 256, 106); }
  var m = new T.Mesh(new T.PlaneGeometry(w, hh), new T.MeshBasicMaterial({map:new T.CanvasTexture(c), side:T.DoubleSide})); m.position.set(x,y,z); m.rotation.y = rotY || 0; g.add(m); return m;
}
function buildTown(t){
  var g = new T.Group(), W = C.WORLD, win = shared.win || (shared.win = new T.MeshBasicMaterial({color:0x9fd8ff})), R = rng(t.x*31 + t.z*17 + 5), RKt = null, FRt = window.FWReal;
  try{ if(FRt) RKt = FRt.kitFor(g); }catch(e){ RKt = null; }   /* realistic buildings (fw-realistic.js) */
  W.boxes.forEach(function(b){
    if(["shop","taxi","motel","outlet","house"].indexOf(b.id) < 0 || Math.abs(b.x-t.x) > 130 || Math.abs(b.z-t.z) > 130) return;
    var hh = b.id === "house" ? (b.h || 7) : b.id === "motel" ? 9 : b.id === "outlet" ? 8 : 6, col = b.color || 0xcccccc;
    var top = hh;
    if(RKt){ var sd = Math.round(b.x*3 + b.z);
      if(b.id === "house"){ var hi = Math.abs(sd) % 4, hr = RKt.house({x:b.x, z:b.z, w:b.w, d:b.d, face:b.f || 1, style:hi % 2 ? "brick" : "stucco", tint:FRt.mix(0xffffff, col, hi % 2 ? 0.3 : 0.6), roofTint:[0xb5483a,0x5a6a8a,0x7a3a3a,0x4a6a4a][hi], roofKind:hi === 1 || hi === 3 ? "slate" : "tile", seed:sd}); top = hr.h; }
      else { var rt = RKt.tower({x:b.x, z:b.z, w:b.w, d:b.d, h:hh, style:b.id === "motel" ? "brick" : "concrete", tint:FRt.mix(0xffffff, col, 0.4), face:b.f || 1, ground:b.id === "motel" ? "door" : "shop", seed:sd}); top = rt.top; }
    } else {
    box(g, b.w, hh, b.d, M(col), b.x, hh/2, b.z); box(g, b.w+0.8, 0.6, b.d+0.8, M(0x3a3f4a), b.x, hh+0.3, b.z);
    var n = Math.floor(hh/4); for(var k = 0; k < n; k++) box(g, b.w+0.1, 1.2, b.d+0.1, win, b.x, 2.6+k*4, b.z);
    box(g, 3.6, 4.2, 0.4, M(0x15151a), b.x, 2.1, b.z + b.f*(b.d/2+0.05));
    }
    if(b.sign) sign(g, b.sign, b.sub, Math.min(b.w, 16), 3.2, b.x, top+2.2, b.z + b.f*(b.d/2+0.3), b.f > 0 ? 0 : Math.PI);
  });
  sign(g, "WELCOME TO", t.name, 16, 4, t.x-60, 5, t.z+16, Math.PI/2);
  box(g, 0.4, 5, 0.4, M(0x4a4f5a), t.x-60, 2.5, t.z+8.5); box(g, 0.4, 5, 0.4, M(0x4a4f5a), t.x-60, 2.5, t.z+23.5);
  for(var l = -2; l <= 2; l++){ if(l === 0) continue; var lx = t.x + l*26, lz = t.z + 8.8, pole = new T.Mesh(new T.CylinderGeometry(0.12,0.18,5,6), M(0x3a3f4a)); pole.position.set(lx, 2.5, lz); g.add(pole); box(g, 0.7, 0.35, 0.7, B(0xfff3b0), lx, 5.2, lz); }
  if(RKt){ try{ FRt.flush(g); }catch(e){} }
  return g;
}
function scan(s){
  if(abroad() || !s.scene || !T || !C) return; var px = s.p.x, pz = s.p.z, home = s.scene, ix0 = Math.floor((px-LOAD_R)/CHUNK), ix1 = Math.floor((px+LOAD_R)/CHUNK), iz0 = Math.floor((pz-LOAD_R)/CHUNK), iz1 = Math.floor((pz+LOAD_R)/CHUNK), ix, iz;
  for(ix = ix0; ix <= ix1; ix++) for(iz = iz0; iz <= iz1; iz++){
    var key = ix+","+iz; if(key in chunks) continue; var dx = (ix+0.5)*CHUNK - px, dz = (iz+0.5)*CHUNK - pz; if(dx*dx + dz*dz > LOAD_R*LOAD_R) continue;
    var g = null; try{ g = buildChunk(ix, iz); }catch(e){ try{ console.warn("chunk", e); }catch(x){} } chunks[key] = g ? {g:g, scene:home} : false; if(g) home.add(g);
  }
  Object.keys(chunks).forEach(function(k){ var c = chunks[k]; if(c === false){ var p = k.split(","), ddx = (+p[0]+0.5)*CHUNK - px, ddz = (+p[1]+0.5)*CHUNK - pz; if(ddx*ddx + ddz*ddz > KEEP_R*KEEP_R) delete chunks[k]; return; }
    var q = k.split(","), ex = (+q[0]+0.5)*CHUNK - px, ez = (+q[1]+0.5)*CHUNK - pz; if(ex*ex + ez*ez > KEEP_R*KEEP_R){ c.scene.remove(c.g); disposeGroup(c.g); delete chunks[k]; } });
  (C.TOWNS || []).forEach(function(t){ var d2 = (t.x-px)*(t.x-px) + (t.z-pz)*(t.z-pz), has = towns[t.id];
    if(!has && d2 < 480*480){ var g = null; try{ g = buildTown(t); }catch(e){ try{ console.warn("town", e); }catch(x){} } if(g){ home.add(g); towns[t.id] = {g:g, scene:home}; } }
    else if(has && d2 > 640*640){ has.scene.remove(has.g); disposeGroup(has.g); delete towns[t.id]; } });
}
function disposeGroup(g){ g.traverse(function(o){ if(o.geometry) o.geometry.dispose(); if(o.material && o.material.userData && o.material.userData.keep) return; if(o.material && o.material.map){ o.material.map.dispose(); o.material.dispose(); } }); }
function night(s){ var w = shared.win; if(w && s.tod) w.color.setHex(s.tod.night > 0.5 ? 0xffd27a : 0x9fd8ff); var lm = shared["b"+0xfff3b0]; }
function start(s){
  S = s; T = window.THREE; C = window.FWCore; if(!T || !C) return; if(!s.stam) load(s);
  clearInterval(scanT); scanT = setInterval(function(){ if(!window.__fw || !window.__fw.alive){ clearInterval(scanT); Object.keys(chunks).forEach(function(k){ var c = chunks[k]; if(c){ try{ c.scene.remove(c.g); disposeGroup(c.g); }catch(e){} } }); Object.keys(towns).forEach(function(k){ try{ towns[k].scene.remove(towns[k].g); disposeGroup(towns[k].g); }catch(e){} }); chunks = {}; towns = {}; hudEl = null; return; } scan(window.__fw); night(window.__fw); }, 500);
}
window.FWJourney = {scan:scan, input:input, interact:interact, start:start, refill:function(a, hm, nm){ if(S) refill(S, a, hm, nm); }};
})();
