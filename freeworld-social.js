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
  if(/Could not find|PGRST202|http_404/.test(m)) return "This feature is not switched on yet.";
  return "Something went wrong. Try again.";
}
function money(n){ return "B "+Number(n).toLocaleString(); }
function stop(){ clearInterval(timer); timer = 0; }
function close(){ stop(); if(panelEl) panelEl.dispatchEvent(new Event("fwclose")); if(panelEl && panelEl.parentNode) panelEl.parentNode.removeChild(panelEl); panelEl = null; }

/* Free World's own CSS stretches every .fwbtn inside a panel to 100% width, which squeezed the text box to nothing; these rules override that here only */
function css(){
  if(document.getElementById("fw-social-css")) return;
  var st = h("style"); st.id = "fw-social-css";
  st.textContent = "#fw-social .fwbtn{display:inline-flex;align-items:center;justify-content:center;width:auto;min-width:0;margin:0;padding:10px 16px;flex:none}"+
    "#fw-social .fwtabs .fwbtn,#fw-social .fwtwo .fwbtn{flex:1}#fw-social input{font-family:inherit;box-sizing:border-box}"+
    "#fw-social .fwsend{min-width:88px}";
  document.head.appendChild(st);
}
function open(){
  if(panelEl || !root) return; css();
  panelEl = h("div","fwpanel"); panelEl.id = "fw-social";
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
}
new MutationObserver(function(){
  var r = document.getElementById("fw-root");
  if(r){ if(r !== root || !document.getElementById("fw-chatbtn")) inject(); }
  else if(root){ root = null; lastId = 0; close(); hbStop(); }
}).observe(document.body, {childList:true, subtree:true});
})();
