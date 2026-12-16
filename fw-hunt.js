/* WRESTLING BUZZ FREE WORLD: THE LEGEND'S VAULT (launch hunt).
   - A hidden gold letter on the back wall of MY HQ holds six riddles. Each riddle points to a place in Buzz City and to one letter of a sign.
   - The six letters make one word. A gold vault door is hidden on the back wall of Buzz Arena: type the word there to win 1,000,000 BUZZ CASH.
   - The word is NOT in this file. It is checked on the server (fw_hunt_claim in hunt.sql), once per player, with a limit on guesses.
   Load: loaded by freeworld.js like the other add-ons. Hooks: start(s, host), frame(s, dt), stop(). */
(function(){
"use strict";
var T = null, H = null, S = null, grp = null, ui = null, near = null, acc = 0, done = false, taken = false, busy = false;
var LETTER = {x:42, z:34.1}, VAULT = {x:0, z:-81.1};

var TITLE = "THE LEGEND'S LETTER";
var BODY = [
  "Behind the ring a gold door waits. It opens for one six letter word, and behind it sleep 1,000,000 BUZZ CASH.",
  "I hid one letter in each of six places in Buzz City. Read the signs with your own eyes. Think like a champion.",
  "MARK 1\nA champion wins before the bell, by what he wears. Walk to the place that dresses legends. Read its name and keep the fourth letter of the second word.",
  "MARK 2\nRopes bounce, the crowd roars, the bell rings. Find where thousands of fans sit. Keep the third letter of the second word of its name.",
  "MARK 3\nNo ring here, only four wheels and a boss who sells to managers. Keep the fifth letter of the second word.",
  "MARK 4\nChampions leave the city here, and a tower watches the sky. Keep the fifth letter of the second word.",
  "MARK 5\nMuscle is built behind a dark wall. Under its name one small word is written. Keep that word's second letter.",
  "MARK 6\nMoney sleeps behind columns. Under its name three words make a promise. Keep the first letter of the first promise.",
  "LAST\nSay the six letters in the order of the marks. Then walk to the place where the ring turns its back on the street. The gold door will ask for your word."
];

function el(tag, css, txt){ var e = document.createElement(tag); if(css) e.style.cssText = css; if(txt != null) e.textContent = txt; return e; }
function vis(o){ while(o){ if(o.visible === false) return false; o = o.parent; } return true; }
function tex(w, h, draw){ var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }

/* ---------- the two objects in the world ---------- */
function buildLetter(){
  var g = new T.Group(), plate = new T.Mesh(new T.BoxGeometry(0.95, 1.25, 0.07), new T.MeshPhongMaterial({color:0xb8892e, shininess:110, specular:0xffe9a8}));
  var face = new T.Mesh(new T.PlaneGeometry(0.85, 1.15), new T.MeshBasicMaterial({map:tex(256, 340, function(x, w, h){
    x.fillStyle = "#c9a043"; x.fillRect(0, 0, w, h); x.strokeStyle = "#6b4a10"; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20);
    x.fillStyle = "#4a3208"; x.textAlign = "center"; x.font = "bold 34px Georgia, serif"; x.fillText("FOR THE ONE", w/2, 90); x.fillText("WHO LOOKS", w/2, 135); x.fillText("BEHIND", w/2, 180);
    x.font = "bold 70px Georgia, serif"; x.fillText("\u2605", w/2, 265); })}));
  face.position.z = 0.04; g.add(plate); g.add(face); g.position.set(LETTER.x, 1.55, LETTER.z); return g;
}
function buildVault(){
  var g = new T.Group(), gold = new T.MeshPhongMaterial({color:0xd4a62a, shininess:120, specular:0xffeeb0}), steel = new T.MeshPhongMaterial({color:0x3a3f4a, shininess:70, specular:0x888888}), dark = new T.MeshLambertMaterial({color:0x16181d});
  function bx(w, h, d, m, x, y, z){ var o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; }
  bx(5.6, 5.8, 0.5, dark, 0, 2.9, 0); bx(5.0, 5.2, 0.3, gold, 0, 2.9, 0.2); bx(4.5, 4.7, 0.35, steel, 0, 2.9, 0.32);
  var ring = new T.Mesh(new T.TorusGeometry(1.35, 0.14, 10, 28), gold); ring.position.set(0, 3.0, 0.55); g.add(ring);
  var hub = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.3, 16), gold); hub.rotation.x = Math.PI/2; hub.position.set(0, 3.0, 0.6); g.add(hub);
  for(var k = 0; k < 4; k++){ var sp = bx(2.7, 0.14, 0.14, gold, 0, 3.0, 0.58); sp.rotation.z = k*Math.PI/4; }
  [-1, 1].forEach(function(s){ [1.0, 2.9, 4.8].forEach(function(y){ var h = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.5, 10), gold); h.rotation.x = Math.PI/2; h.position.set(s*2.3, y, 0.45); g.add(h); }); });
  var pad = new T.Mesh(new T.PlaneGeometry(1.5, 0.7), new T.MeshBasicMaterial({map:tex(256, 120, function(x, w, h){ x.fillStyle = "#0b0b10"; x.fillRect(0, 0, w, h); x.strokeStyle = "#d4a62a"; x.lineWidth = 4; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = "#ffd76a"; x.textAlign = "center"; x.font = "bold 46px monospace"; x.fillText("_ _ _ _ _ _", w/2, 78); })}));
  pad.position.set(0, 1.0, 0.52); g.add(pad);
  g.position.set(VAULT.x, 0, VAULT.z); g.rotation.y = Math.PI; return g;      /* faces north, away from the street */
}

/* ---------- screens ---------- */
function close(){ if(ui && ui.parentNode) ui.parentNode.removeChild(ui); ui = null; }
function card(title){
  close(); ui = el("div", "position:fixed;inset:0;z-index:99999;background:rgba(5,5,10,.78);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif");
  var c = el("div", "width:100%;max-width:440px;max-height:88vh;overflow:auto;background:linear-gradient(160deg,#241612,#120c0c);border:2px solid #d4a62a;border-radius:18px;padding:20px 18px;color:#f4ead0;box-shadow:0 0 40px rgba(212,166,42,.35)");
  c.appendChild(el("div", "font:900 20px/1.2 Impact,system-ui,sans-serif;letter-spacing:.06em;color:#ffd76a;margin-bottom:12px;text-align:center", title));
  var x = el("button", "position:absolute;top:18px;right:20px;width:38px;height:38px;border-radius:50%;border:1px solid #d4a62a;background:#120c0c;color:#ffd76a;font-size:20px", "\u00d7"); x.type = "button"; x.onclick = close;
  ui.appendChild(c); ui.appendChild(x); (S && S.root ? S.root : document.body).appendChild(ui); ui.style.position = "fixed"; return c;
}
function notesBox(){
  var t = el("textarea", "width:100%;box-sizing:border-box;margin-top:12px;height:84px;background:#0b0808;color:#f4ead0;border:1px solid #6b4a10;border-radius:10px;padding:8px;font:14px system-ui", ""); t.placeholder = "Your notes (saved on this phone)";
  try{ t.value = localStorage.getItem("fwhunt_notes") || ""; }catch(e){} t.oninput = function(){ try{ localStorage.setItem("fwhunt_notes", t.value); }catch(e){} }; return t;
}
function readLetter(){
  var c = card(TITLE); BODY.forEach(function(p){ var parts = p.split("\n"), box = el("div", "margin:0 0 12px"); if(parts.length > 1){ box.appendChild(el("div", "font:800 13px system-ui;letter-spacing:.1em;color:#d4a62a;margin-bottom:3px", parts[0])); box.appendChild(el("div", "font:15px/1.45 Georgia,serif", parts[1])); } else box.appendChild(el("div", "font:15px/1.45 Georgia,serif;font-style:italic", p)); c.appendChild(box); });
  c.appendChild(notesBox());
}
function confetti(){
  var box = el("div", "position:fixed;inset:0;pointer-events:none;z-index:100000;overflow:hidden"), i, e, em = ["\u2B50", "\uD83C\uDFC6", "\uD83D\uDCB0", "\u2728", "\uD83C\uDF89"];
  for(i = 0; i < 46; i++){ e = el("div", "position:absolute;top:-40px;left:" + (Math.random()*100) + "%;font-size:" + (18 + Math.random()*22) + "px;transition:transform " + (2.2 + Math.random()*2.2) + "s linear, opacity 4s;", em[i % em.length]); box.appendChild(e);
    (function(n){ setTimeout(function(){ n.style.transform = "translateY(" + (window.innerHeight + 80) + "px) rotate(" + (Math.random()*720 - 360) + "deg)"; n.style.opacity = "0.2"; }, 30 + Math.random()*900); })(e); }
  document.body.appendChild(box); setTimeout(function(){ if(box.parentNode) box.parentNode.removeChild(box); }, 5200);
}
function openVault(){
  var c = card("THE LEGEND'S VAULT"), msg = el("div", "min-height:44px;margin-top:12px;text-align:center;font:600 15px/1.35 system-ui;color:#f4ead0");
  c.appendChild(el("div", "text-align:center;font:15px/1.45 Georgia,serif;margin-bottom:12px", done ? "This vault is already open. Well played, champion." : taken ? "The vault is empty. Another champion opened it first and took the 1,000,000 BUZZ CASH." : "The gold door wants a six letter word."));
  if(done || taken){ c.appendChild(msg); return; }
  var inp = el("input", "width:100%;box-sizing:border-box;text-align:center;letter-spacing:.5em;text-transform:uppercase;font:900 30px monospace;padding:12px 8px;background:#0b0808;color:#ffd76a;border:2px solid #d4a62a;border-radius:12px"); inp.maxLength = 6; inp.placeholder = "______"; inp.setAttribute("autocomplete", "off"); inp.setAttribute("autocapitalize", "characters"); inp.setAttribute("autocorrect", "off");
  var go = el("button", "width:100%;margin-top:12px;padding:14px;border:0;border-radius:12px;background:linear-gradient(180deg,#f3c63f,#c48a14);color:#1a1004;font:900 17px Impact,system-ui;letter-spacing:.08em", "TURN THE WHEEL"); go.type = "button";
  c.appendChild(inp); c.appendChild(go); c.appendChild(msg); c.appendChild(notesBox());
  go.onclick = function(){
    var code = (inp.value || "").replace(/[^a-zA-Z]/g, "");
    if(code.length !== 6){ msg.style.color = "#ff9a8a"; msg.textContent = "Six letters, champion."; return; }
    if(!H || !H.signedIn || !H.signedIn()){ msg.style.color = "#ff9a8a"; msg.textContent = "Log in to Wrestling Buzz first, so the prize has a home."; return; }
    if(busy) return; busy = true; go.disabled = true; msg.style.color = "#f4ead0"; msg.textContent = "The wheel turns...";
    H.rpc("fw_hunt_claim", {p_code:code}).then(function(r){
      busy = false; go.disabled = false; r = r || {};
      if(r.status === "ok"){ done = true; try{ localStorage.setItem("fwhunt_done", "1"); }catch(e){} if(r.balance != null && H.setCash) H.setCash(S, r.balance); confetti();
        c.innerHTML = ""; c.appendChild(el("div", "text-align:center;font:900 26px/1.2 Impact,system-ui;color:#ffd76a;letter-spacing:.05em;margin:10px 0", "THE VAULT OPENS!")); c.appendChild(el("div", "text-align:center;font:900 40px Impact,system-ui;color:#fff", "+ B 1,000,000")); c.appendChild(el("div", "text-align:center;font:16px/1.45 Georgia,serif;margin-top:10px", "You solved the Legend's riddles with your own brain. 1,000,000 BUZZ CASH is yours. Keep the secret!")); try{ if(H.where) H.where(S, "VAULT OPENED: +1,000,000 BUZZ CASH"); }catch(e){} }
      else if(r.status === "already"){ done = true; msg.style.color = "#ffd76a"; msg.textContent = "You already opened this vault."; }
      else if(r.status === "taken"){ taken = true; msg.style.color = "#ffd76a"; msg.textContent = "Too late. Another champion opened the vault first and took the 1,000,000 BUZZ CASH."; }
      else if(r.status === "locked"){ msg.style.color = "#ff9a8a"; msg.textContent = "The wheel is jammed. Too many tries. Come back in an hour and think harder."; }
      else { msg.style.color = "#ff9a8a"; msg.textContent = "The vault stays shut." + (r.attempts_left != null ? " Tries left this hour: " + r.attempts_left + "." : ""); inp.select(); }
    }).catch(function(e){ busy = false; go.disabled = false; msg.style.color = "#ff9a8a"; var m = (e && e.message) || ""; msg.textContent = m === "not_signed_in" ? "Log in to Wrestling Buzz first." : "The vault is not ready yet. Try again in a moment." + (m ? "  [" + String(m).slice(0, 120) + "]" : ""); try{ console.warn("fw-hunt", m); }catch(x){} });
  };
  setTimeout(function(){ try{ inp.focus(); }catch(e){} }, 120);
}

/* ---------- the tap button that appears when you are close ---------- */
var btn = null;
function showBtn(kind){
  if(!btn){ btn = el("button", "position:fixed;left:50%;top:92px;transform:translateX(-50%);z-index:9999;padding:12px 22px;border-radius:999px;border:2px solid #ffd76a;background:rgba(18,12,12,.92);color:#ffd76a;font:900 15px Impact,system-ui;letter-spacing:.1em;box-shadow:0 0 22px rgba(212,166,42,.5);display:none"); btn.type = "button";
    btn.onclick = function(){ if(near === "letter") readLetter(); else if(near === "vault") openVault(); }; (S && S.root ? S.root : document.body).appendChild(btn); btn.style.position = "fixed"; }
  if(!kind){ btn.style.display = "none"; return; }
  btn.textContent = kind === "letter" ? "\u2605  READ THE LETTER" : "\uD83D\uDD12  OPEN THE VAULT"; btn.style.display = "block";
}

/* ---------- hooks ---------- */
function start(s, host){
  try{ T = window.THREE; S = s; H = host || window.FWHost; try{ done = localStorage.getItem("fwhunt_done") === "1"; }catch(e){}
    grp = new T.Group(); grp.add(buildLetter()); grp.add(buildVault()); s.scene.add(grp); }catch(e){ try{ console.warn("fw-hunt", e); }catch(x){} }
}
function frame(s, dt){
  if(!grp || !s.p) return; acc += dt; if(acc < 0.15) return; acc = 0;
  var k = null, P = s.p, d1, d2;
  if(grp.parent && vis(grp) && !(s.car && s.car.driving) && !ui){
    d1 = Math.hypot(P.x - LETTER.x, P.z - LETTER.z); d2 = Math.hypot(P.x - VAULT.x, P.z - (VAULT.z - 2.2));
    if(d1 < 2.6) k = "letter"; else if(d2 < 3.6) k = "vault"; }
  if(k !== near){ near = k; showBtn(k); }
}
function stop(){
  try{ close(); if(btn && btn.parentNode) btn.parentNode.removeChild(btn); btn = null; near = null; if(grp){ if(grp.parent) grp.parent.remove(grp); grp.traverse(function(o){ if(o.geometry) o.geometry.dispose(); if(o.material){ if(o.material.map) o.material.map.dispose(); o.material.dispose(); } }); grp = null; } }catch(e){}
}
window.FWHunt = {start:start, frame:frame, stop:stop, _letter:LETTER, _vault:VAULT};
})();
