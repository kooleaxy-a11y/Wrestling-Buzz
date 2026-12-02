/* Free World social add-on: city chat + send BUZZ CASH. Needs the 3 server functions in freeworld-social.sql.
   Nothing here touches Free World's own code; it only adds a chat button to the in-game toolbar. */
(function(){
"use strict";
var POLL = 4000, root = null, panelEl = null, timer = 0, lastId = 0, busy = false;
function h(t, c, x){ var e = document.createElement(t); if(c) e.className = c; if(x != null) e.textContent = x; return e; }
function rpc(name, args){
  return getUserToken().then(function(t){ if(!t) throw new Error("not_signed_in");
    return fetch(SUPABASE_URL+"/rest/v1/rpc/"+name, {method:"POST", headers:{apikey:SUPABASE_KEY, Authorization:"Bearer "+t, "Content-Type":"application/json"}, body:JSON.stringify(args||{})}); })
  .then(function(r){ return r.json().catch(function(){ return null; }).then(function(j){ if(!r.ok) throw new Error((j && (j.message||j.hint)) || ("http_"+r.status)); return j; }); });
}
function why(e){
  var m = String(e && e.message || e);
  if(/not_signed_in/.test(m)) return "Log in to your Wrestling Buzz account first.";
  if(/not_enough_cash/.test(m)) return "Not enough BUZZ CASH.";
  if(/self_transfer/.test(m)) return "You cannot send cash to yourself.";
  if(/invalid_amount/.test(m)) return "Enter a valid amount.";
  if(/too_fast|rate/.test(m)) return "Slow down a little.";
  if(/recipient_no_wallet/.test(m)) return "That player has not started Promoter Mode yet, so they cannot receive cash.";
  if(/no_wallet/.test(m)) return "Start Promoter Mode first. It creates your BUZZ CASH wallet.";
  if(/not_owned/.test(m)) return "You do not own that jet.";
  if(/jet_owned/.test(m)) return "You already own that jet.";
  if(/Could not find|PGRST202|http_404/.test(m)) return "This feature is not switched on yet.";
  if(/does not exist|42P01|42703/i.test(m)) return "The server is missing a table or column. Check the wallet table names in freeworld-social.sql, then run it again. ("+m.slice(0,90)+")";
  if(/permission denied|42501|401|403/i.test(m)) return "The server refused this request. Run the grant lines at the end of freeworld-social.sql. ("+m.slice(0,90)+")";
  return "Something went wrong. ("+m.slice(0,90)+")";
}
function money(n){ return "B "+Number(n).toLocaleString(); }
function stop(){ clearInterval(timer); timer = 0; }
function close(){ stop(); if(panelEl) panelEl.dispatchEvent(new Event("fwclose")); if(panelEl && panelEl.parentNode) panelEl.parentNode.removeChild(panelEl); panelEl = null; }

/* Free World's own CSS stretches every .fwbtn inside a panel to 100% width, which squeezed the text box to nothing; these rules override that here only */
function css(){
  if(document.getElementById("fw-social-css")) return;
  var st = h("style"); st.id = "fw-social-css";
  st.textContent = ".fwpanel.fwsoc .fwbtn{display:inline-flex;align-items:center;justify-content:center;width:auto;min-width:0;margin:0;padding:10px 16px;flex:none}"+
    ".fwpanel.fwsoc .fwtabs .fwbtn,.fwpanel.fwsoc .fwtwo .fwbtn{flex:1}.fwpanel.fwsoc input{font-family:inherit;box-sizing:border-box}"+
    ".fwpanel.fwsoc .fwsend{min-width:88px}.fwpanel.fwsoc .fwbtn.on{background:#EDBA3E;border-color:#EDBA3E;color:#241005}";
  document.head.appendChild(st);
}
function open(){
  if(panelEl || !root) return; css();
  panelEl = h("div","fwpanel fwsoc"); panelEl.id = "fw-social";
  var box = h("div","fwbox"); box.style.cssText = "display:flex;flex-direction:column;gap:8px;height:min(560px,88dvh)";
  panelEl.appendChild(box);
  var top = h("div"); top.style.cssText = "display:flex;justify-content:space-between;align-items:center";
  top.appendChild(h("h3","","City chat")); var x = h("button","fwbtn","Close"); x.type = "button"; x.addEventListener("click", close); top.appendChild(x); box.appendChild(top);
  var tabs = h("div","fwtabs"); tabs.style.cssText = "display:flex;gap:6px";
  var tChat = h("button","fwbtn red","Chat"), tPl = h("button","fwbtn","Players"); tChat.type = tPl.type = "button"; tabs.appendChild(tChat); tabs.appendChild(tPl); box.appendChild(tabs);
  var list = h("div"); list.style.cssText = "flex:1;min-height:0;overflow-y:auto;background:#0b0b0d;border:1px solid #2a2a30;border-radius:10px;padding:8px"; list.setAttribute("aria-live","polite"); box.appendChild(list);
  var pv = h("div"); pv.style.cssText = "flex:1;min-height:0;display:none;flex-direction:column;gap:8px"; box.appendChild(pv);
  var q = h("input"); q.type = "text"; q.maxLength = 20; q.placeholder = "Search a ring name..."; q.setAttribute("aria-label","Search players");
  q.style.cssText = "background:#0b0b0d;border:2px solid #2a2a30;border-radius:10px;padding:10px;color:#fff;font-size:16px";
  ["keydown","keyup","keypress"].forEach(function(k){ q.addEventListener(k, function(e){ e.stopPropagation(); }); });
  var pl = h("div"); pl.style.cssText = "flex:1;min-height:0;overflow-y:auto;background:#0b0b0d;border:1px solid #2a2a30;border-radius:10px;padding:4px 8px";
  pv.appendChild(q); pv.appendChild(pl);
  var note = h("p","","Tap a player's name to send them BUZZ CASH."); note.style.cssText = "font-size:12px;opacity:.7;margin:0"; box.appendChild(note);
  var msg = h("p"); msg.style.cssText = "font-size:13px;min-height:1.2em;margin:0;color:#EDBA3E"; box.appendChild(msg);
  var form = h("div"); form.style.cssText = "display:flex;gap:8px";
  var inp = h("input"); inp.type = "text"; inp.maxLength = 200; inp.placeholder = "Say something..."; inp.setAttribute("aria-label","Message");
  inp.style.cssText = "flex:1 1 auto;min-width:0;width:100%;background:#0b0b0d;border:2px solid #2a2a30;border-radius:10px;padding:10px;color:#fff;font-size:16px";
  ["keydown","keyup","keypress"].forEach(function(k){ inp.addEventListener(k, function(e){ e.stopPropagation(); }); });
  var send = h("button","fwbtn red fwsend","Send"); send.type = "button"; form.appendChild(inp); form.appendChild(send); box.appendChild(form);
  root.appendChild(panelEl);

  var seen = {}, tab = "chat", plTimer = 0, qT = 0, plBusy = false;
  function plEmpty(t){ pl.innerHTML = ""; var p = h("p","",t); p.style.cssText = "text-align:center;opacity:.7;margin-top:24px"; pl.appendChild(p); }
  function loadPlayers(){
    if(plBusy) return; plBusy = true;
    rpc("fw_players", {p_q: q.value.trim()}).then(function(rows){
      plBusy = false; if(!panelEl || tab !== "players") return; rows = rows || [];
      if(!rows.length){ plEmpty(q.value.trim() ? "No player with that name." : "No players yet."); return; }
      pl.innerHTML = "";
      rows.forEach(function(u){
        var row = h("div"); row.style.cssText = "display:flex;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid #1d1d22";
        var dot = h("span"); dot.style.cssText = "flex:none;width:10px;height:10px;border-radius:50%;background:"+(u.online ? "#3fbf7f" : "#6b6b73"); dot.title = u.online ? "Online" : "Offline"; row.appendChild(dot);
        var nm = h("span","",(u.name || "Player")); nm.style.cssText = "flex:1;min-width:0;overflow-wrap:anywhere;font-weight:700"; row.appendChild(nm);
        var st = h("small","",u.online ? "Online" : "Offline"); st.style.cssText = "opacity:.65"; row.appendChild(st);
        var go = h("button","fwbtn","Send cash"); go.type = "button"; go.style.minHeight = "40px"; go.addEventListener("click", function(){ sendCash(u.user_id, u.name || "Player"); }); row.appendChild(go);
        pl.appendChild(row);
      });
    }).catch(function(e){ plBusy = false; if(!panelEl) return; clearInterval(plTimer); plEmpty(why(e)); });
  }
  function setTab(t){
    tab = t; var c = t === "chat";
    tChat.className = "fwbtn"+(c ? " red" : ""); tPl.className = "fwbtn"+(c ? "" : " red");
    list.style.display = c ? "" : "none"; form.style.display = (c && !form.dataset.off) ? "flex" : "none"; pv.style.display = c ? "none" : "flex";
    note.textContent = c ? "Tap a player's name to send them BUZZ CASH." : "Green dot = active in the last 2 minutes.";
    clearInterval(plTimer); if(!c){ plEmpty("Loading players..."); loadPlayers(); plTimer = setInterval(function(){ if(!document.hidden) loadPlayers(); }, 10000); }
  }
  tChat.addEventListener("click", function(){ setTab("chat"); }); tPl.addEventListener("click", function(){ setTab("players"); });
  q.addEventListener("input", function(){ clearTimeout(qT); qT = setTimeout(loadPlayers, 350); });
  panelEl.addEventListener("fwclose", function(){ clearInterval(plTimer); clearTimeout(qT); });
  function empty(t){ list.innerHTML = ""; var p = h("p","",t); p.dataset.ph = 1; p.style.cssText = "text-align:center;opacity:.7;margin-top:30px"; list.appendChild(p); }
  function add(r){
    if(seen[r.id]) return; seen[r.id] = 1; lastId = Math.max(lastId, r.id);
    if(list.firstChild && list.firstChild.dataset.ph) list.innerHTML = "";
    var row = h("div"); row.dataset.id = r.id; row.style.cssText = "padding:6px 4px;border-bottom:1px solid #1d1d22;overflow-wrap:anywhere";
    var nm = h("button","",r.name || "Player"); nm.type = "button"; nm.style.cssText = "background:none;border:0;padding:0;margin-right:6px;color:#EDBA3E;font-weight:800;cursor:pointer;font-size:14px";
    nm.addEventListener("click", function(){ sendCash(r.user_id, r.name || "Player"); });
    row.appendChild(nm); row.appendChild(h("span","",r.body)); list.appendChild(row);
  }
  function pull(first){
    if(busy) return; busy = true;
    rpc("fw_chat_list", {p_after: lastId}).then(function(rows){
      busy = false; if(!panelEl) return; var atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
      (rows||[]).forEach(add); if(!Object.keys(seen).length) empty("No messages yet. Say hello to Buzz City.");
      if(first || atEnd) list.scrollTop = list.scrollHeight; msg.textContent = "";
    }).catch(function(e){ busy = false; if(!panelEl) return; stop(); empty(why(e)); form.style.display = "none"; if(tab === "chat") form.dataset.off = 1; });
  }
  empty("Loading chat...");
  function post(){
    var t = inp.value.trim(); if(!t) return; send.disabled = true;
    var cn0 = root && root.querySelector(".fwcard b"); rpc("fw_chat_send", {p_body: t, p_name: (cn0 && cn0.textContent) || "Player"}).then(function(){ inp.value = ""; msg.textContent = ""; pull(true); })
    .catch(function(e){ msg.textContent = why(e); }).then(function(){ setTimeout(function(){ send.disabled = false; }, 800); });
  }
  send.addEventListener("click", post); inp.addEventListener("keydown", function(e){ if(e.key === "Enter") post(); });
  pull(true); timer = setInterval(function(){ if(!document.hidden) pull(false); }, POLL);

  function sendCash(uid, name){
    var ov = h("div","fwpanel"); ov.style.zIndex = 6; var b = h("div","fwbox");
    b.appendChild(h("h3","","Send BUZZ CASH to "+name));
    var amt = h("input"); amt.type = "text"; amt.inputMode = "numeric"; amt.placeholder = "Amount"; amt.setAttribute("aria-label","Amount");
    amt.style.cssText = "width:100%;background:#0b0b0d;border:2px solid #2a2a30;border-radius:10px;padding:10px;color:#fff;font-size:18px;margin:8px 0";
    ["keydown","keyup","keypress"].forEach(function(k){ amt.addEventListener(k, function(e){ e.stopPropagation(); }); });
    b.appendChild(amt);
    var pr = h("div"); pr.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px";
    [100,500,1000,5000].forEach(function(v){ var c = h("button","fwbtn",money(v)); c.type = "button"; c.addEventListener("click", function(){ amt.value = v; }); pr.appendChild(c); }); b.appendChild(pr);
    var m2 = h("p"); m2.style.cssText = "min-height:1.2em;font-size:14px;margin:0 0 8px;color:#EDBA3E"; b.appendChild(m2);
    var go = h("button","fwbtn red","Send cash"); go.type = "button"; var cn = h("button","fwbtn","Cancel"); cn.type = "button";
    cn.addEventListener("click", function(){ ov.remove(); });
    go.addEventListener("click", function(){
      var n = parseInt(String(amt.value).replace(/[^0-9]/g,""),10);
      if(!n || n < 1){ m2.textContent = "Enter a valid amount."; return; }
      go.disabled = true; m2.textContent = "Sending...";
      rpc("fw_send_cash", {p_to: uid, p_amount: n}).then(function(r){
        var bal = r && (r.balance != null ? r.balance : r.cash_balance), c = document.getElementById("fw-cash");
        if(c && bal != null) c.textContent = "BUZZ CASH: "+money(bal);
        m2.style.color = "#3fbf7f"; m2.textContent = "Sent "+money(n)+" to "+name+"."; setTimeout(function(){ ov.remove(); }, 1200);
      }).catch(function(e){ m2.style.color = "#ff5468"; m2.textContent = why(e); go.disabled = false; });
    });
    var rw = h("div","fwtwo"); rw.style.cssText = "display:flex;gap:8px"; rw.appendChild(go); rw.appendChild(cn); b.appendChild(rw);
    ov.appendChild(b); panelEl.appendChild(ov);
  }
}


/* ================= Phase 9: Buzz Bank, ATMs and the airport ================= */
function fmtWhen(iso){ try{ return new Date(iso).toLocaleString(undefined,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}); }catch(e){ return ""; } }
function setHudCash(n){ var c = document.getElementById("fw-cash"); if(c && n != null) c.textContent = "BUZZ CASH: "+money(n); }
function field(){ var i = h("input"); i.type = "text"; i.style.cssText = "width:100%;background:#0b0b0d;border:2px solid #2a2a30;border-radius:10px;padding:10px;color:#fff;font-size:16px";
  ["keydown","keyup","keypress"].forEach(function(k){ i.addEventListener(k, function(e){ e.stopPropagation(); }); }); return i; }
function chips(host, items, onPick){            /* a row of pick-one buttons */
  var row = h("div"); row.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;margin:6px 0"; var btns = [];
  items.forEach(function(it, i){ var b = h("button","fwbtn",it.label); b.type = "button"; b.style.minHeight = "40px"; b.addEventListener("click", function(){ btns.forEach(function(x){ x.classList.remove("on"); }); b.classList.add("on"); onPick(it, i); }); btns.push(b); row.appendChild(b); });
  host.appendChild(row); return {pick:function(i){ btns[i] && btns[i].click(); }};
}
function shell(rootEl, title){
  var old = document.getElementById("fw-svc"); if(old) old.remove();
  var pnl = h("div","fwpanel fwsoc"); pnl.id = "fw-svc"; var bx = h("div","fwbox"); bx.style.cssText = "display:flex;flex-direction:column;gap:8px;max-height:92dvh;width:min(420px,100%)";
  var top = h("div"); top.style.cssText = "display:flex;justify-content:space-between;align-items:center"; top.appendChild(h("h3","",title));
  var x = h("button","fwbtn","Close"); x.type = "button"; x.addEventListener("click", function(){ pnl.remove(); }); top.appendChild(x); bx.appendChild(top); pnl.appendChild(bx); rootEl.appendChild(pnl);
  return {box:bx, panel:pnl};
}
function note(host, t, color){ var p = h("p","",t); p.style.cssText = "font-size:14px;margin:0;min-height:1.2em;color:"+(color||"#EDBA3E"); host.appendChild(p); return p; }
function cashDialog(host, uid, name, done){
  var ov = h("div","fwpanel fwsoc"); ov.style.zIndex = 6; var b = h("div","fwbox"); b.appendChild(h("h3","","Send BUZZ CASH to "+name));
  var amt = field(); amt.inputMode = "numeric"; amt.placeholder = "Amount"; amt.style.margin = "8px 0"; b.appendChild(amt);
  var pr = h("div"); pr.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px";
  [100,500,1000,5000].forEach(function(v){ var c = h("button","fwbtn",money(v)); c.type = "button"; c.addEventListener("click", function(){ amt.value = v; }); pr.appendChild(c); }); b.appendChild(pr);
  var m = note(b, ""); m.style.marginBottom = "8px"; var go = h("button","fwbtn red","Send cash"); go.type = "button"; var cn = h("button","fwbtn","Cancel"); cn.type = "button";
  cn.addEventListener("click", function(){ ov.remove(); });
  go.addEventListener("click", function(){ var n = parseInt(String(amt.value).replace(/[^0-9]/g,""),10); if(!n || n < 1){ m.textContent = "Enter a valid amount."; return; }
    go.disabled = true; m.style.color = "#EDBA3E"; m.textContent = "Sending...";
    rpc("fw_send_cash", {p_to: uid, p_amount: n}).then(function(r){ var bal = r && (r.balance != null ? r.balance : r.cash_balance); setHudCash(bal);
      m.style.color = "#3fbf7f"; m.textContent = "Sent "+money(n)+" to "+name+"."; if(done) done(bal); setTimeout(function(){ ov.remove(); }, 1200); })
    .catch(function(e){ m.style.color = "#ff5468"; m.textContent = why(e); go.disabled = false; }); });
  var rw = h("div","fwtwo"); rw.style.cssText = "display:flex;gap:8px"; rw.appendChild(go); rw.appendChild(cn); b.appendChild(rw); ov.appendChild(b); host.appendChild(ov);
}
function openBank(rootEl, atm){
  var sh = shell(rootEl, atm ? "ATM" : "BUZZ BANK"), bx = sh.box;
  var card = h("div"); card.style.cssText = "background:linear-gradient(135deg,#2A0A10,#0b0305);border:1px solid #E01B32;border-radius:12px;padding:12px;text-align:center";
  card.appendChild(h("small","","AVAILABLE BALANCE")); var bal = h("div","","..."); bal.style.cssText = "font-size:34px;font-weight:800;color:#EDBA3E"; card.appendChild(bal); bx.appendChild(card);
  function loadBal(){ rpc("fw_me").then(function(me){ bal.textContent = me && me.cash != null ? money(me.cash) : "-"; setHudCash(me && me.cash); }).catch(function(e){ bal.textContent = "-"; msg.textContent = why(e); }); }
  var msg = note(bx, "");
  var body = h("div"); body.style.cssText = "display:flex;flex-direction:column;gap:8px;min-height:0;overflow-y:auto"; 
  var tabs = h("div","fwtabs"); tabs.style.cssText = "display:flex;gap:6px"; var t1 = h("button","fwbtn red","Send money"), t2 = h("button","fwbtn","Activity"), t3 = h("button","fwbtn","Richest"); t1.type = t2.type = t3.type = "button"; tabs.appendChild(t1); if(!atm) tabs.appendChild(t2); tabs.appendChild(t3); bx.appendChild(tabs); bx.appendChild(body);
  function sendTab(){
    t1.className = "fwbtn red"; t2.className = "fwbtn"; t3.className = "fwbtn"; body.innerHTML = ""; var q = field(); q.placeholder = "Search a ring name..."; q.maxLength = 20; body.appendChild(q);
    var list = h("div"); list.style.cssText = "overflow-y:auto;max-height:240px;background:#0b0b0d;border:1px solid #2a2a30;border-radius:10px;padding:2px 8px"; body.appendChild(list); var tm = 0;
    function load(){ rpc("fw_players", {p_q: q.value.trim()}).then(function(rows){ list.innerHTML = ""; rows = rows || []; if(!rows.length){ list.appendChild(note(list, q.value.trim() ? "No player with that name." : "No players yet.", "#d8cfbd")); return; }
      rows.forEach(function(u){ var row = h("div"); row.style.cssText = "display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #1d1d22";
        var d = h("span"); d.style.cssText = "flex:none;width:10px;height:10px;border-radius:50%;background:"+(u.online ? "#3fbf7f" : "#6b6b73"); row.appendChild(d);
        var n = h("span","",u.name || "Player"); n.style.cssText = "flex:1;min-width:0;overflow-wrap:anywhere;font-weight:700"; row.appendChild(n);
        var g = h("button","fwbtn","Send"); g.type = "button"; g.style.minHeight = "38px"; g.addEventListener("click", function(){ cashDialog(sh.panel, u.user_id, u.name || "Player", function(){ loadBal(); }); }); row.appendChild(g); list.appendChild(row); }); })
      .catch(function(e){ list.innerHTML = ""; note(list, why(e), "#d8cfbd"); }); }
    q.addEventListener("input", function(){ clearTimeout(tm); tm = setTimeout(load, 350); }); load();
  }
  function actTab(){
    t1.className = "fwbtn"; t2.className = "fwbtn red"; t3.className = "fwbtn"; body.innerHTML = ""; var list = h("div"); list.style.cssText = "overflow-y:auto;max-height:280px;background:#0b0b0d;border:1px solid #2a2a30;border-radius:10px;padding:2px 8px"; body.appendChild(list); note(list, "Loading...", "#d8cfbd");
    rpc("fw_bank_history").then(function(rows){ list.innerHTML = ""; rows = rows || []; if(!rows.length){ note(list, "No transactions yet.", "#d8cfbd"); return; }
      rows.forEach(function(t){ var row = h("div"); row.style.cssText = "display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #1d1d22;font-size:14px";
        var l = h("div"); l.appendChild(h("b","",t.label || "Transaction")); var w = h("small","",fmtWhen(t.created_at)); w.style.cssText = "display:block;opacity:.6"; l.appendChild(w); row.appendChild(l);
        var a = h("span",""," "+(t.amount > 0 ? "+" : "-")+money(Math.abs(t.amount))); a.style.cssText = "white-space:nowrap;font-weight:800;color:"+(t.amount > 0 ? "#3fbf7f" : "#ff5468"); row.appendChild(a); list.appendChild(row); }); })
    .catch(function(e){ list.innerHTML = ""; note(list, why(e), "#d8cfbd"); });
  }
  function richTab(){ t1.className = "fwbtn"; t2.className = "fwbtn"; t3.className = "fwbtn red"; body.innerHTML = ""; richList(body); }
  t1.addEventListener("click", sendTab); t2.addEventListener("click", actTab); t3.addEventListener("click", richTab); loadBal(); sendTab();
}
function openAirport(rootEl){
  var sh = shell(rootEl, "BUZZ AIRPORT"), bx = sh.box; var msg = note(bx, "Loading flights..."); var cat = null;
  var tabs = h("div","fwtabs"); tabs.style.cssText = "display:flex;gap:6px"; var t1 = h("button","fwbtn red","Book a flight"), t2 = h("button","fwbtn","Private jets"); t1.type = t2.type = "button"; tabs.appendChild(t1); tabs.appendChild(t2); bx.appendChild(tabs); tabs.style.display = "none";
  var body = h("div"); body.style.cssText = "display:flex;flex-direction:column;gap:4px;min-height:0;overflow-y:auto"; bx.appendChild(body);
  function load(){ return rpc("fw_airport_catalog").then(function(c){ cat = c; setHudCash(c.balance); msg.textContent = ""; tabs.style.display = "flex"; }); }
  function bookTab(){
    t1.className = "fwbtn red"; t2.className = "fwbtn"; body.innerHTML = ""; var sel = {d:null, a:null, c:null}; var owned = cat.owned || [];
    body.appendChild(h("b","","Destination")); chips(body, cat.destinations.map(function(d){ return {label:d.name, v:d}; }), function(it){ sel.d = it.v; upd(); });
    body.appendChild(h("b","","Airline")); var air = cat.airlines.map(function(a){ return {label:a.name, v:a}; }); if(owned.length) air.push({label:"My private jet", v:{id:"jet", name:"My private jet", mult:0}});
    var cw = h("div"); chips(body, air, function(it){ sel.a = it.v; sel.c = null; cwrap(); upd(); }); body.appendChild(h("b","","Cabin")); body.appendChild(cw);
    function cwrap(){ cw.innerHTML = ""; if(!sel.a){ note(cw, "Pick an airline first.", "#d8cfbd"); return; }
      var opts = sel.a.id === "jet" ? owned.map(function(j){ return {label:j.name, v:{id:j.id, name:j.name, mult:0, perk:"Your own jet. You only pay fuel."}}; }) : cat.classes.map(function(c){ return {label:c.name, v:c}; });
      chips(cw, opts, function(it){ sel.c = it.v; upd(); }); }
    cwrap(); var perk = note(body, "", "#d8cfbd"), fare = h("div","",""); fare.style.cssText = "font-size:22px;font-weight:800;color:#EDBA3E;margin:4px 0"; body.appendChild(fare); var m = note(body, "");
    var go = h("button","fwbtn red","Book flight"); go.type = "button"; go.disabled = true; body.appendChild(go);
    function price(){ if(!sel.d || !sel.a || !sel.c) return null; return sel.a.id === "jet" ? Math.round(sel.d.base*(cat.fuel_pct||0.04)) : Math.round(sel.d.base*sel.a.mult*sel.c.mult); }
    function upd(){ var p = price(); go.disabled = p == null; fare.textContent = p == null ? "" : "Fare: "+money(p); perk.textContent = sel.c && sel.c.perk ? sel.c.perk : ""; }
    go.addEventListener("click", function(){ go.disabled = true; m.style.color = "#EDBA3E"; m.textContent = "Booking...";
      rpc("fw_airport_book", {p_dest: sel.d.id, p_airline: sel.a.id, p_class: sel.c.id}).then(function(r){ setHudCash(r.balance); cat.balance = r.balance; if(window.FWTravel){ sh.panel.remove(); window.FWTravel.start({dest:sel.d, airline:sel.a, cls:sel.c, ref:r.ref, fare:r.fare}); } else fly(sel.d, sel.a, sel.c, r); })
      .catch(function(e){ m.style.color = "#ff5468"; m.textContent = why(e); go.disabled = false; }); });
  }
  function jetTab(){
    t1.className = "fwbtn"; t2.className = "fwbtn red"; body.innerHTML = ""; var ownedIds = {}; (cat.owned||[]).forEach(function(j){ ownedIds[j.id] = 1; });
    note(body, "Own a jet and you only pay fuel on every trip.", "#d8cfbd"); var m = note(body, "");
    cat.jets.forEach(function(j){ var c = h("div"); c.style.cssText = "border:1px solid #2a2a30;border-radius:12px;padding:10px;background:#0b0b0d;margin:4px 0"; if(window.FWVehicles){ try{ var pv0 = window.FWVehicles.preview(j.id, 300, 100); pv0.style.marginBottom = "8px"; c.appendChild(pv0); }catch(e){} }
      c.appendChild(h("b","",j.name)); var vs = window.FWVehicles && window.FWVehicles.spec(j.id); if(vs && vs.feat){ var ft = h("small","",vs.feat+"  |  "+vs.spd); ft.style.cssText = "display:block;opacity:.85;margin-top:2px"; c.appendChild(ft); }
      var d = h("small","",j.seats+" seats  |  "+j.range); d.style.cssText = "display:block;opacity:.7"; c.appendChild(d);
      var b = h("button","fwbtn red", ownedIds[j.id] ? "Owned" : "Buy for "+money(j.price)); b.type = "button"; b.disabled = !!ownedIds[j.id]; b.style.marginTop = "8px";
      b.addEventListener("click", function(){ b.disabled = true; m.style.color = "#EDBA3E"; m.textContent = "Processing...";
        rpc("fw_jet_buy", {p_jet: j.id}).then(function(r){ setHudCash(r.balance); m.style.color = "#3fbf7f"; m.textContent = "You now own the "+j.name+"."; return load().then(jetTab); })
        .catch(function(e){ m.style.color = "#ff5468"; m.textContent = why(e); b.disabled = false; }); }); c.appendChild(b); body.appendChild(c); });
  }
  function fly(d, a, c, r){
    var ov = h("div","fwpanel fwsoc"); ov.style.cssText = "z-index:7;background:#05060a"; var b = h("div"); b.style.cssText = "text-align:center;width:min(380px,100%);color:#fff";
    var st = h("h2","","BOARDING"); st.style.cssText = "font-size:34px;margin:0 0 8px;color:#EDBA3E"; var sub = h("p","",a.name+"  |  "+c.name+"  |  to "+d.name); var bar = h("div"); bar.style.cssText = "height:10px;border-radius:9px;background:#1d1d22;overflow:hidden;margin:18px 0";
    var fill = h("i"); fill.style.cssText = "display:block;height:100%;width:0;background:linear-gradient(90deg,#E01B32,#EDBA3E);transition:width 5s linear"; bar.appendChild(fill);
    var pk = h("p","",c.perk || ""); pk.style.opacity = ".8"; var done = h("button","fwbtn red","Back to Buzz City"); done.type = "button"; done.style.display = "none"; done.addEventListener("click", function(){ ov.remove(); sh.panel.remove(); });
    [st, sub, bar, pk, done].forEach(function(e){ b.appendChild(e); }); ov.appendChild(b); sh.panel.appendChild(ov);
    setTimeout(function(){ st.textContent = "IN FLIGHT"; fill.style.width = "100%"; }, 1200);
    setTimeout(function(){ st.textContent = "WELCOME TO "+d.name.toUpperCase(); sub.textContent = "Paid "+money(r.fare)+(r.ref ? "  |  Ref "+r.ref : ""); pk.textContent = "Safe landing, manager. Your trip is saved on your account."; done.style.display = "block"; }, 6500);
  }
  t1.addEventListener("click", bookTab); t2.addEventListener("click", jetTab);
  load().then(bookTab).catch(function(e){ msg.style.color = "#ff5468"; msg.textContent = why(e); });
}
window.FWServices = { open: function(kind, rootEl){ css(); rootEl = rootEl || root || document.body;
  if(kind === "bank") openBank(rootEl, false); else if(kind === "atm") openBank(rootEl, true); else if(kind === "airport") openAirport(rootEl); else if(kind === "richest") openRichest(rootEl); } };

/* ================= Richest Managers leaderboard ================= */
function richList(host){
  var box = h("div"); box.style.cssText = "display:flex;flex-direction:column;gap:8px;min-height:0;overflow-y:auto;max-height:62dvh"; host.appendChild(box);
  var foot = note(host, "Net worth = BUZZ CASH + private jets. Updates every 30 seconds.", "#a9a193"); foot.style.fontSize = "12px"; var tm = 0;
  var MEDAL = {1:["#EDBA3E","#3a2a05"], 2:["#c9ccd3","#23252b"], 3:["#cd7f32","#2c1808"]};
  function chip(t, bg, fg){ var c = h("span","",t); c.style.cssText = "background:"+bg+";color:"+fg+";border-radius:8px;padding:2px 8px;font-size:12px;font-weight:800;margin-left:6px"; return c; }
  function row(r){
    var top = r.rank <= 3, m = MEDAL[r.rank], d = h("div"); d.style.cssText = "display:flex;align-items:center;gap:10px;border-radius:14px;padding:"+(top ? "12px" : "9px 12px")+";background:"+(top ? "linear-gradient(135deg,"+m[1]+",#0b0b0d)" : "#0b0b0d")+";border:2px solid "+(r.is_me ? "#E01B32" : top ? m[0] : "#2a2a30");
    var b = h("div","",String(r.rank)); b.style.cssText = "flex:none;width:"+(top ? "44px" : "34px")+";height:"+(top ? "44px" : "34px")+";border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:"+(top ? "22px" : "16px")+";background:"+(top ? m[0] : "#2a2a30")+";color:"+(top ? "#1a1204" : "#fff"); d.appendChild(b);
    var mid = h("div"); mid.style.cssText = "flex:1;min-width:0"; var nm = h("div"); nm.style.cssText = "font-weight:800;font-size:"+(top ? "17px" : "15px")+";overflow-wrap:anywhere";
    nm.appendChild(document.createTextNode(r.name || "Manager")); if(r.is_me) nm.appendChild(chip("YOU","#E01B32","#fff")); if(r.rank === 1) nm.appendChild(chip("RICHEST","#EDBA3E","#1a1204")); mid.appendChild(nm);
    var sub = h("small","",(r.company ? r.company : "")+(r.jets ? (r.company ? "  |  " : "")+r.jets+(r.jets === 1 ? " private jet" : " private jets") : "")); sub.style.cssText = "display:block;opacity:.65;overflow-wrap:anywhere"; mid.appendChild(sub); d.appendChild(mid);
    var nw = h("div","",money(r.net_worth)); nw.style.cssText = "flex:none;font-weight:900;color:#EDBA3E;font-size:"+(top ? "17px" : "14px")+";text-align:right"; d.appendChild(nw); return d;
  }
  function paint(rows){
    box.innerHTML = ""; rows = rows || [];
    if(!rows.length){ var e = note(box, "No managers yet. Start Promoter Mode to enter the race.", "#d8cfbd"); e.style.textAlign = "center"; e.style.padding = "24px 0"; return; }
    var last = 0; rows.forEach(function(r){ if(last && r.rank > last + 1){ var dots = h("div","","..."); dots.style.cssText = "text-align:center;opacity:.5;letter-spacing:4px"; box.appendChild(dots); } box.appendChild(row(r)); last = r.rank; });
  }
  function load(){ rpc("fw_richest", {p_limit:20}).then(paint).catch(function(e){ clearInterval(tm); box.innerHTML = ""; note(box, why(e), "#d8cfbd"); }); }
  note(box, "Loading...", "#d8cfbd"); load();
  tm = setInterval(function(){ if(!box.isConnected){ clearInterval(tm); return; } if(!document.hidden) load(); }, 30000);
}
function openRichest(rootEl){ var sh = shell(rootEl, "RICHEST MANAGERS"); richList(sh.box); }

/* presence heartbeat: lets other players see you as online and find you by name */
var hb = 0;
function ping(){
  if(!root || document.hidden) return;
  try{ if(typeof readSession !== "function" || !readSession()) return; }catch(e){ return; }
  var n = root.querySelector(".fwcard b");
  rpc("fw_ping", {p_name: (n && n.textContent) || "Player"}).catch(function(){});
}
function hbStart(){ if(hb) return; ping(); hb = setInterval(ping, 60000); }
function hbStop(){ clearInterval(hb); hb = 0; }
function inject(){
  root = document.getElementById("fw-root"); if(!root) return; hbStart();
  var tr = root.querySelector(".fwtr"); if(!tr || document.getElementById("fw-chatbtn")) return;
  var b = h("button","fwbtn","\uD83D\uDCAC"); b.id = "fw-chatbtn"; b.type = "button"; b.setAttribute("aria-label","City chat and send cash");
  b.addEventListener("click", function(){ panelEl ? close() : open(); });
  tr.insertBefore(b, tr.firstChild);
  var rb = h("button","fwbtn","\uD83C\uDFC6"); rb.id = "fw-richbtn"; rb.type = "button"; rb.setAttribute("aria-label","Richest managers"); rb.addEventListener("click", function(){ css(); openRichest(root); }); tr.insertBefore(rb, b.nextSibling);
}
new MutationObserver(function(){
  var r = document.getElementById("fw-root");
  if(r){ if(r !== root || !document.getElementById("fw-chatbtn")) inject(); }
  else if(root){ root = null; lastId = 0; close(); hbStop(); }
}).observe(document.body, {childList:true, subtree:true});
})();
