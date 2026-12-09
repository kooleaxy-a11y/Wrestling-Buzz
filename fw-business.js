/* WRESTLING BUZZ FREE WORLD: businesses (Phase 18). Buy a business with BUZZ CASH, collect its income, upgrade it to earn more.
   All money, timing and limits are calculated by the server (freeworld-business.sql). This file only shows them.
   Open it at the Buzz Business Center (west of the plaza) or from the menu. Needs freeworld.js (start / interact / stop). */
(function(){
"use strict";
var T = null, S = null, X = null, ST = null, fetchedAt = 0, poll = 0, told = false, live = [], timer = 0;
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
function pendingNow(o){ var dt = (Date.now() - fetchedAt)/3600000; return Math.min(o.max_pending, Math.floor(o.pending + o.rate*dt)); }
function totalPending(){ return ST ? ST.owned.reduce(function(t, o){ return t + pendingNow(o); }, 0) : 0; }
function load(){
  if(!X.signedIn()) return Promise.resolve(null);
  return X.rpc("fw_biz_state").then(function(r){ if(!S || !S.alive) return r; ST = r; fetchedAt = Date.now(); X.setCash(S, r.balance); return r; });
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
  timer = setInterval(function(){ if(!document.getElementById("fw-panel") || !S){ clearInterval(timer); return; } live.forEach(function(l){ var p = pendingNow(l.o); l.t.textContent = money(p); l.bar.style.width = (l.o.max_pending ? Math.min(100, p*100/l.o.max_pending) : 0)+"%"; if(l.btn) l.btn.disabled = busy || p < 1; if(l.all){ var tp = totalPending(); l.all.textContent = "Collect everything: "+money(tp); l.all.disabled = busy || tp < 1; } }); }, 1000);
  function act(rpc, args, label){
    busy = true; msg = "Processing..."; ok = false; draw();
    X.rpc(rpc, args).then(function(r){ ok = true; snd("buy"); msg = label(r); return load(); }).catch(function(e){ ok = false; snd("error"); msg = nice(e); return load().catch(function(){}); })
      .then(function(){ busy = false; arm = ""; if(document.getElementById("fw-panel")) draw(); });
  }
  function draw(){
    body.innerHTML = ""; live = []; var cfg = ST.config;
    var c1 = h("p", "", "Your BUZZ CASH: "+money(ST.balance)); c1.style.cssText = "color:#EDBA3E;font-weight:800"; body.appendChild(c1);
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
  s.scene.add(building());
  if(X.signedIn()) load().then(function(){ var tp = totalPending(); if(S && !told && tp >= 1){ told = true; X.where(S, "\uD83D\uDCBC "+money(tp)+" READY TO COLLECT"); } }).catch(function(){});
}
function frame(s, dt){ if(!S || s !== S) return; poll -= dt; if(poll <= 0){ poll = 120; if(X.signedIn() && !document.getElementById("fw-panel")) load().catch(function(){}); } }
function stop(){ clearInterval(timer); live = []; S = null; ST = null; }
function interact(sp, s){ if(sp.id === "bizcenter") open(); }
window.FWBusiness = {version:"phase-18", start:start, frame:frame, stop:stop, interact:interact, open:open};
})();
