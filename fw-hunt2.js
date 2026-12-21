/* WRESTLING BUZZ FREE WORLD: THE GOLDEN BELT (hunt number 2).
   A coded note on a lectern at the foot of Buzz Tower. Decode it, find the gold case behind Buzz Bank, and say the code word.
   The word is NOT in this file: it is checked on the server (fw_hunt2_claim in hunt2.sql), ONE winner only.
   --- ORIGINAL HEADER (hunt 1, same structure): THE LEGEND'S VAULT (launch hunt).
   - A hidden gold letter on the back wall of MY HQ holds six riddles. Each riddle points to a place in Buzz City and to one letter of a sign.
   - The six letters make one word. A gold vault door is hidden on the back wall of Buzz Arena: type the word there to win 1,000,000 BUZZ CASH.
   - The word is NOT in this file. It is checked on the server (fw_hunt_claim in hunt.sql), once per player, with a limit on guesses.
   Load: loaded by freeworld.js like the other add-ons. Hooks: start(s, host), frame(s, dt), stop(). */
(function(){
"use strict";
var T = null, H = null, S = null, grp = null, ui = null, near = null, acc = 0, done = false, taken = false, busy = false;
var LETTER = {x:68, z:-56.4}, VAULT = {x:72, z:-27.1};

var TITLE = "A NOTE IN CODE";
var CIPHER = "CKRR JUTK, JKZKIZOBK. ZNK MURJ IGYK YRKKVY HKNOTJ ZNK NUAYK UL SUTKE. ZU COT OZ, NURJ NOS JUCT LUX ZNXKK. YKBKT RKZZKXY. ZNGZ OY EUAX IUJK CUXJ.";
var BODY = [
  "A champion's belt is hidden in Buzz City, and with it 1,000,000 BUZZ CASH. Only the sharpest mind will wear it.",
  "I speak in code. My key hides in plain sight: count the letters in the second word on the sign above the place where cars are sold. Move every letter BACK by that many places in the alphabet.",
  "CIPHER\n" + CIPHER,
  "When it reads like English, do what it says."
];

function el(tag, css, txt){ var e = document.createElement(tag); if(css) e.style.cssText = css; if(txt != null) e.textContent = txt; return e; }
function vis(o){ while(o){ if(o.visible === false) return false; o = o.parent; } return true; }
function tex(w, h, draw){ var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }

/* ---------- the two objects in the world ---------- */
function buildLetter(){      /* a stone lectern with a gold plate, at the foot of Buzz Tower */
  var g = new T.Group(), stone = new T.MeshLambertMaterial({color:0x4a4d56}), gold = new T.MeshPhongMaterial({color:0xb8892e, shininess:110, specular:0xffe9a8});
  var base = new T.Mesh(new T.BoxGeometry(0.7, 1.0, 0.6), stone); base.position.set(0, 0.5, 0); g.add(base);
  var top = new T.Mesh(new T.BoxGeometry(0.9, 0.08, 0.7), gold); top.position.set(0, 1.0, 0.05); top.rotation.x = -0.45; g.add(top);
  var face = new T.Mesh(new T.PlaneGeometry(0.8, 0.6), new T.MeshBasicMaterial({map:tex(256, 192, function(x, w, h){
    x.fillStyle = "#c9a043"; x.fillRect(0, 0, w, h); x.strokeStyle = "#6b4a10"; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = "#4a3208"; x.textAlign = "center"; x.font = "bold 40px Georgia, serif"; x.fillText("FOR THOSE", w/2, 80); x.fillText("WHO LOOK UP", w/2, 130); })}));
  face.position.set(0, 1.0, 0.05 + 0.045); face.rotation.x = -0.45; g.add(face);
  g.position.set(LETTER.x, 0, LETTER.z); return g;
}
function buildVault(){      /* a gold display case with the championship belt, on the back wall of Buzz Bank */
  var g = new T.Group(), gold = new T.MeshPhongMaterial({color:0xd4a62a, shininess:120, specular:0xffeeb0}), dark = new T.MeshLambertMaterial({color:0x16181d}), leather = new T.MeshLambertMaterial({color:0x1b1210});
  var glass = new T.MeshPhongMaterial({color:0x9fd0ff, transparent:true, opacity:0.22, shininess:150, specular:0xffffff});
  function bx(w, h, d, m, x, y, z){ var o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; }
  bx(3.2, 0.9, 1.4, dark, 0, 0.45, 0.7); bx(3.4, 0.12, 1.6, gold, 0, 0.94, 0.7);
  bx(3.0, 1.9, 1.2, glass, 0, 1.95, 0.7);
  [[-1.5, -0.1], [1.5, -0.1], [-1.5, 1.5], [1.5, 1.5]].forEach(function(p){ bx(0.1, 1.9, 0.1, gold, p[0], 1.95, p[1]); });
  bx(3.4, 0.12, 1.6, gold, 0, 2.95, 0.7);
  bx(2.2, 0.5, 0.12, leather, 0, 1.75, 0.72);
  var plate = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.14, 24), gold); plate.rotation.x = Math.PI/2; plate.position.set(0, 1.75, 0.8); g.add(plate);
  var gem = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.18, 6), new T.MeshPhongMaterial({color:0xe01b32, shininess:140})); gem.rotation.x = Math.PI/2; gem.position.set(0, 1.75, 0.88); g.add(gem);
  [-0.9, 0.9].forEach(function(sx){ var side = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.14, 16), gold); side.rotation.x = Math.PI/2; side.position.set(sx, 1.75, 0.8); g.add(side); });
  var pad = new T.Mesh(new T.PlaneGeometry(1.4, 0.34), new T.MeshBasicMaterial({map:tex(256, 64, function(x, w, h){ x.fillStyle = "#0b0b10"; x.fillRect(0, 0, w, h); x.strokeStyle = "#d4a62a"; x.lineWidth = 4; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = "#ffd76a"; x.textAlign = "center"; x.font = "bold 34px monospace"; x.fillText("_ _ _ _ _ _ _", w/2, 44); })}));
  pad.position.set(0, 0.6, 1.42); g.add(pad);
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
  try{ t.value = localStorage.getItem("fwhunt2_notes") || ""; }catch(e){} t.oninput = function(){ try{ localStorage.setItem("fwhunt2_notes", t.value); }catch(e){} }; return t;
}
function readLetter(){
  var c = card(TITLE); BODY.forEach(function(p){ var parts = p.split("\n"), box = el("div", "margin:0 0 12px"); if(parts.length > 1){ box.appendChild(el("div", "font:800 13px system-ui;letter-spacing:.1em;color:#d4a62a;margin-bottom:3px", parts[0])); box.appendChild(el("div", parts[0] === "CIPHER" ? "font:700 17px/1.7 monospace;letter-spacing:.06em;color:#ffd76a;word-break:break-word;background:#0b0808;border:1px solid #6b4a10;border-radius:10px;padding:10px" : "font:15px/1.45 Georgia,serif", parts[1])); } else box.appendChild(el("div", "font:15px/1.45 Georgia,serif;font-style:italic", p)); c.appendChild(box); });
  c.appendChild(notesBox());
}
function confetti(){
  var box = el("div", "position:fixed;inset:0;pointer-events:none;z-index:100000;overflow:hidden"), i, e, em = ["\u2B50", "\uD83C\uDFC6", "\uD83D\uDCB0", "\u2728", "\uD83C\uDF89"];
  for(i = 0; i < 46; i++){ e = el("div", "position:absolute;top:-40px;left:" + (Math.random()*100) + "%;font-size:" + (18 + Math.random()*22) + "px;transition:transform " + (2.2 + Math.random()*2.2) + "s linear, opacity 4s;", em[i % em.length]); box.appendChild(e);
    (function(n){ setTimeout(function(){ n.style.transform = "translateY(" + (window.innerHeight + 80) + "px) rotate(" + (Math.random()*720 - 360) + "deg)"; n.style.opacity = "0.2"; }, 30 + Math.random()*900); })(e); }
  document.body.appendChild(box); setTimeout(function(){ if(box.parentNode) box.parentNode.removeChild(box); }, 5200);
}
function openVault(){
  var c = card("THE GOLDEN BELT"), msg = el("div", "min-height:44px;margin-top:12px;text-align:center;font:600 15px/1.35 system-ui;color:#f4ead0");
  c.appendChild(el("div", "text-align:center;font:15px/1.45 Georgia,serif;margin-bottom:12px", done ? "The case is already open. Well played, champion." : taken ? "The case is empty. Another champion took the belt first, and the 1,000,000 BUZZ CASH with it." : "The gold case wants a seven letter word."));
  if(done || taken){ c.appendChild(msg); return; }
  var inp = el("input", "width:100%;box-sizing:border-box;text-align:center;letter-spacing:.5em;text-transform:uppercase;font:900 30px monospace;padding:12px 8px;background:#0b0808;color:#ffd76a;border:2px solid #d4a62a;border-radius:12px"); inp.maxLength = 7; inp.placeholder = "_______"; inp.setAttribute("autocomplete", "off"); inp.setAttribute("autocapitalize", "characters"); inp.setAttribute("autocorrect", "off");
  var go = el("button", "width:100%;margin-top:12px;padding:14px;border:0;border-radius:12px;background:linear-gradient(180deg,#f3c63f,#c48a14);color:#1a1004;font:900 17px Impact,system-ui;letter-spacing:.08em", "OPEN THE CASE"); go.type = "button";
  c.appendChild(inp); c.appendChild(go); c.appendChild(msg); c.appendChild(notesBox());
  go.onclick = function(){
    var code = (inp.value || "").replace(/[^a-zA-Z]/g, "");
    if(code.length !== 7){ msg.style.color = "#ff9a8a"; msg.textContent = "Seven letters, champion."; return; }
    if(!H || !H.signedIn || !H.signedIn()){ msg.style.color = "#ff9a8a"; msg.textContent = "Log in to Wrestling Buzz first, so the prize has a home."; return; }
    if(busy) return; busy = true; go.disabled = true; msg.style.color = "#f4ead0"; msg.textContent = "The lock clicks...";
    H.rpc("fw_hunt2_claim", {p_code:code}).then(function(r){
      busy = false; go.disabled = false; r = r || {};
      if(r.status === "ok"){ done = true; try{ localStorage.setItem("fwhunt2_done", "1"); }catch(e){} if(r.balance != null && H.setCash) H.setCash(S, r.balance); confetti();
        c.innerHTML = ""; c.appendChild(el("div", "text-align:center;font:900 26px/1.2 Impact,system-ui;color:#ffd76a;letter-spacing:.05em;margin:10px 0", "THE CASE OPENS!")); c.appendChild(el("div", "text-align:center;font:900 40px Impact,system-ui;color:#fff", "+ B 1,000,000")); c.appendChild(el("div", "text-align:center;font:16px/1.45 Georgia,serif;margin-top:10px", "You cracked the code with your own brain. The belt and 1,000,000 BUZZ CASH are yours. Keep the secret!")); try{ if(H.where) H.where(S, "GOLDEN BELT WON: +1,000,000 BUZZ CASH"); }catch(e){} }
      else if(r.status === "already"){ done = true; msg.style.color = "#ffd76a"; msg.textContent = "You already opened this case."; }
      else if(r.status === "taken"){ taken = true; msg.style.color = "#ffd76a"; msg.textContent = "Too late. Another champion took the belt first."; }
      else if(r.status === "locked"){ msg.style.color = "#ff9a8a"; msg.textContent = "The lock is jammed. Too many tries. Come back in an hour and think harder."; }
      else { msg.style.color = "#ff9a8a"; msg.textContent = "The case stays shut." + (r.attempts_left != null ? " Tries left this hour: " + r.attempts_left + "." : ""); inp.select(); }
    }).catch(function(e){ busy = false; go.disabled = false; msg.style.color = "#ff9a8a"; var m = (e && e.message) || ""; msg.textContent = m === "not_signed_in" ? "Log in to Wrestling Buzz first." : "The case is not ready yet. Try again in a moment." + (m ? "  [" + String(m).slice(0, 120) + "]" : ""); try{ console.warn("fw-hunt", m); }catch(x){} });
  };
  setTimeout(function(){ try{ inp.focus(); }catch(e){} }, 120);
}

/* ---------- the tap button that appears when you are close ---------- */
var btn = null;
function showBtn(kind){
  if(!btn){ btn = el("button", "position:fixed;left:50%;top:92px;transform:translateX(-50%);z-index:9999;padding:12px 22px;border-radius:999px;border:2px solid #ffd76a;background:rgba(18,12,12,.92);color:#ffd76a;font:900 15px Impact,system-ui;letter-spacing:.1em;box-shadow:0 0 22px rgba(212,166,42,.5);display:none"); btn.type = "button";
    btn.onclick = function(){ if(near === "letter") readLetter(); else if(near === "vault") openVault(); }; (S && S.root ? S.root : document.body).appendChild(btn); btn.style.position = "fixed"; }
  if(!kind){ btn.style.display = "none"; return; }
  btn.textContent = kind === "letter" ? "\u2605  READ THE NOTE" : "\uD83D\uDD12  OPEN THE CASE"; btn.style.display = "block";
}

/* ---------- hooks ---------- */
function start(s, host){
  try{ T = window.THREE; S = s; H = host || window.FWHost; try{ done = localStorage.getItem("fwhunt2_done") === "1"; }catch(e){}
    grp = new T.Group(); grp.add(buildLetter()); grp.add(buildVault()); s.scene.add(grp); }catch(e){ try{ console.warn("fw-hunt", e); }catch(x){} }
}
function frame(s, dt){
  if(!grp || !s.p) return; acc += dt; if(acc < 0.15) return; acc = 0;
  var k = null, P = s.p, d1, d2;
  if(grp.parent && vis(grp) && !(s.car && s.car.driving) && !ui){
    d1 = Math.hypot(P.x - LETTER.x, P.z - LETTER.z); d2 = Math.hypot(P.x - VAULT.x, P.z - (VAULT.z - 2.2));
    if(d1 < 2.4) k = "letter"; else if(d2 < 3.4) k = "vault"; }
  if(k !== near){ near = k; showBtn(k); }
}
function stop(){
  try{ close(); if(btn && btn.parentNode) btn.parentNode.removeChild(btn); btn = null; near = null; if(grp){ if(grp.parent) grp.parent.remove(grp); grp.traverse(function(o){ if(o.geometry) o.geometry.dispose(); if(o.material){ if(o.material.map) o.material.map.dispose(); o.material.dispose(); } }); grp = null; } }catch(e){}
}
window.FWHunt2 = {start:start, frame:frame, stop:stop, _letter:LETTER, _vault:VAULT};
})();
