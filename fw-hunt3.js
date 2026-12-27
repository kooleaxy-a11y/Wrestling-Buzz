/* WRESTLING BUZZ FREE WORLD: HUNT 3, THE WORLD TOUR.
   A trail of coded notes across the world: a lectern at Buzz Airport, then one in Lagos, one in Tokyo and one in London,
   and finally a gold case on the back wall of the Buzz Training Centre. Each note holds two letters in a different code and a riddle to the next country.
   The word is NOT in this file: it is checked on the server (fw_hunt3_claim in hunt3.sql), ONE winner only.
   Hooks: start(s, host), frame(s, dt), stop(), city(group, key, landmarkRadius) which fw-travel.js calls while it builds each country. */
(function(){
"use strict";
var T = null, H = null, S = null, home = null, ui = null, btn = null, near = null, acc = 0, done = false, taken = false, busy = false, PLAQ = {};
var LEC = {x:24, z:-138.4}, CASE = {x:-42, z:35.1};

var NOTES = {
  home: {title:"THE FIRST BOARDING PASS", body:[
    "A champion's belt is on tour. It waits at the end of a trail across the world, with 1,000,000 BUZZ CASH beside it. Three countries. Three notes. One word.",
    "Each note hides two letters in its own secret code. Write everything down, and keep the letters in the order you find them.",
    "STOP 1\nFly to the city where yellow minibuses with a black stripe squeeze through any traffic, and where most street sellers rest on Sundays. Near the great landmark you will find a lectern like this one."
  ]},
  lagos: {title:"STOP 1: THE FIRST NOTE", body:[
    "Well done, traveller. Numbers can hide letters: 1 is A, 2 is B, and so on up to 26.",
    "CODE\n15  18",
    "These are your first two letters.",
    "STOP 2\nNow fly to the city where trains run on time to the second, and about a million people cross one famous crossing every single day."
  ]},
  tokyo: {title:"STOP 2: THE SECOND NOTE", body:[
    "Sharp mind. Now flip the alphabet: A becomes Z, B becomes Y, C becomes X, and so on all the way until Z becomes A.",
    "CODE\nXS",
    "These are your next two letters.",
    "STOP 3\nNow fly to the city where the oldest metro on Earth runs, and where orange beacons mark every zebra crossing."
  ]},
  london: {title:"STOP 3: THE LAST NOTE", body:[
    "Almost there. This one is simple: read it backwards.",
    "CODE\nDI",
    "These are your last two letters.",
    "FINAL STOP\nFly home to Buzz City. Behind the house where champions sweat, a gold case holds the belt. Put your six letters together, in the order you found them, and say the word."
  ]}
};

function el(tag, css, txt){ var e = document.createElement(tag); if(css) e.style.cssText = css; if(txt != null) e.textContent = txt; return e; }
function tex(w, h, draw){ var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }

/* ---------- objects ---------- */
function lectern(label){
  var g = new T.Group(), stone = new T.MeshLambertMaterial({color:0x4a4d56}), gold = new T.MeshPhongMaterial({color:0xb8892e, shininess:110, specular:0xffe9a8});
  var base = new T.Mesh(new T.BoxGeometry(0.7, 1.0, 0.6), stone); base.position.set(0, 0.5, 0); g.add(base);
  var top = new T.Mesh(new T.BoxGeometry(0.9, 0.08, 0.7), gold); top.position.set(0, 1.0, 0.05); top.rotation.x = -0.45; g.add(top);
  var face = new T.Mesh(new T.PlaneGeometry(0.8, 0.6), new T.MeshBasicMaterial({map:tex(256, 192, function(x, w, h){
    x.fillStyle = "#c9a043"; x.fillRect(0, 0, w, h); x.strokeStyle = "#6b4a10"; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = "#4a3208"; x.textAlign = "center"; x.font = "bold 36px Georgia, serif"; x.fillText("THE WORLD", w/2, 78); x.fillText("TOUR", w/2, 122); x.font = "bold 26px Georgia, serif"; x.fillText(label, w/2, 164); })}));
  face.position.set(0, 1.0, 0.05 + 0.045); face.rotation.x = -0.45; g.add(face); return g;
}
function belt(){      /* the gold display case with the championship belt */
  var g = new T.Group(), gold = new T.MeshPhongMaterial({color:0xd4a62a, shininess:120, specular:0xffeeb0}), dark = new T.MeshLambertMaterial({color:0x16181d}), leather = new T.MeshLambertMaterial({color:0x1b1210});
  var glass = new T.MeshPhongMaterial({color:0x9fd0ff, transparent:true, opacity:0.22, shininess:150, specular:0xffffff});
  function bx(w, h, d, m, x, y, z){ var o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; }
  bx(3.2, 0.9, 1.4, dark, 0, 0.45, 0.7); bx(3.4, 0.12, 1.6, gold, 0, 0.94, 0.7); bx(3.0, 1.9, 1.2, glass, 0, 1.95, 0.7);
  [[-1.5, -0.1], [1.5, -0.1], [-1.5, 1.5], [1.5, 1.5]].forEach(function(p){ bx(0.1, 1.9, 0.1, gold, p[0], 1.95, p[1]); });
  bx(3.4, 0.12, 1.6, gold, 0, 2.95, 0.7); bx(2.2, 0.5, 0.12, leather, 0, 1.75, 0.72);
  var plate = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.14, 24), gold); plate.rotation.x = Math.PI/2; plate.position.set(0, 1.75, 0.8); g.add(plate);
  var gem = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.18, 6), new T.MeshPhongMaterial({color:0xe01b32, shininess:140})); gem.rotation.x = Math.PI/2; gem.position.set(0, 1.75, 0.88); g.add(gem);
  [-0.9, 0.9].forEach(function(sx){ var side = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.14, 16), gold); side.rotation.x = Math.PI/2; side.position.set(sx, 1.75, 0.8); g.add(side); });
  var pad = new T.Mesh(new T.PlaneGeometry(1.4, 0.34), new T.MeshBasicMaterial({map:tex(256, 64, function(x, w, h){ x.fillStyle = "#0b0b10"; x.fillRect(0, 0, w, h); x.strokeStyle = "#d4a62a"; x.lineWidth = 4; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = "#ffd76a"; x.textAlign = "center"; x.font = "bold 34px monospace"; x.fillText("_ _ _ _ _ _", w/2, 44); })}));
  pad.position.set(0, 0.6, 1.42); g.add(pad); g.rotation.y = Math.PI; g.position.set(0, 0, 0); return g;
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
  try{ t.value = localStorage.getItem("fwhunt3_notes") || ""; }catch(e){} t.oninput = function(){ try{ localStorage.setItem("fwhunt3_notes", t.value); }catch(e){} }; return t;
}
function readNote(name){
  var n = NOTES[name]; if(!n) return; var c = card(n.title);
  n.body.forEach(function(p){ var parts = p.split("\n"), box = el("div", "margin:0 0 12px");
    if(parts.length > 1){ var code = parts[0] === "CODE"; box.appendChild(el("div", "font:800 13px system-ui;letter-spacing:.1em;color:#d4a62a;margin-bottom:3px", parts[0])); box.appendChild(el("div", code ? "font:900 28px/1.5 monospace;letter-spacing:.3em;text-align:center;color:#ffd76a;background:#0b0808;border:1px solid #6b4a10;border-radius:10px;padding:10px" : "font:15px/1.45 Georgia,serif", parts[1])); }
    else box.appendChild(el("div", "font:15px/1.45 Georgia,serif", p)); c.appendChild(box); });
  c.appendChild(notesBox());
}
function confetti(){
  var box = el("div", "position:fixed;inset:0;pointer-events:none;z-index:100000;overflow:hidden"), i, e, em = ["\u2B50", "\uD83C\uDFC6", "\uD83D\uDCB0", "\u2728", "\uD83C\uDF89"];
  for(i = 0; i < 46; i++){ e = el("div", "position:absolute;top:-40px;left:" + (Math.random()*100) + "%;font-size:" + (18 + Math.random()*22) + "px;transition:transform " + (2.2 + Math.random()*2.2) + "s linear, opacity 4s;", em[i % em.length]); box.appendChild(e);
    (function(n){ setTimeout(function(){ n.style.transform = "translateY(" + (window.innerHeight + 80) + "px) rotate(" + (Math.random()*720 - 360) + "deg)"; n.style.opacity = "0.2"; }, 30 + Math.random()*900); })(e); }
  document.body.appendChild(box); setTimeout(function(){ if(box.parentNode) box.parentNode.removeChild(box); }, 5200);
}
function openCase(){
  var c = card("THE WORLD TOUR BELT"), msg = el("div", "min-height:44px;margin-top:12px;text-align:center;font:600 15px/1.35 system-ui;color:#f4ead0");
  c.appendChild(el("div", "text-align:center;font:15px/1.45 Georgia,serif;margin-bottom:12px", done ? "The case is already open. Well played, champion." : taken ? "The case is empty. Another champion finished the tour first and took the belt." : "The gold case wants a six letter word."));
  if(done || taken){ c.appendChild(msg); return; }
  var inp = el("input", "width:100%;box-sizing:border-box;text-align:center;letter-spacing:.5em;text-transform:uppercase;font:900 30px monospace;padding:12px 8px;background:#0b0808;color:#ffd76a;border:2px solid #d4a62a;border-radius:12px"); inp.maxLength = 6; inp.placeholder = "______"; inp.setAttribute("autocomplete", "off"); inp.setAttribute("autocapitalize", "characters"); inp.setAttribute("autocorrect", "off");
  var go = el("button", "width:100%;margin-top:12px;padding:14px;border:0;border-radius:12px;background:linear-gradient(180deg,#f3c63f,#c48a14);color:#1a1004;font:900 17px Impact,system-ui;letter-spacing:.08em", "OPEN THE CASE"); go.type = "button";
  c.appendChild(inp); c.appendChild(go); c.appendChild(msg); c.appendChild(notesBox());
  go.onclick = function(){
    var code = (inp.value || "").replace(/[^a-zA-Z]/g, "");
    if(code.length !== 6){ msg.style.color = "#ff9a8a"; msg.textContent = "Six letters, champion."; return; }
    if(!H || !H.signedIn || !H.signedIn()){ msg.style.color = "#ff9a8a"; msg.textContent = "Log in to Wrestling Buzz first, so the prize has a home."; return; }
    if(busy) return; busy = true; go.disabled = true; msg.style.color = "#f4ead0"; msg.textContent = "The lock clicks...";
    H.rpc("fw_hunt3_claim", {p_code:code}).then(function(r){
      busy = false; go.disabled = false; r = r || {};
      if(r.status === "ok"){ done = true; if(r.balance != null && H.setCash) H.setCash(S, r.balance); confetti();
        c.innerHTML = ""; c.appendChild(el("div", "text-align:center;font:900 26px/1.2 Impact,system-ui;color:#ffd76a;letter-spacing:.05em;margin:10px 0", "THE TOUR IS COMPLETE!")); c.appendChild(el("div", "text-align:center;font:900 40px Impact,system-ui;color:#fff", "+ B 1,000,000")); c.appendChild(el("div", "text-align:center;font:16px/1.45 Georgia,serif;margin-top:10px", "You followed the trail across the world and cracked every code. The belt and 1,000,000 BUZZ CASH are yours. Keep the secret!")); try{ if(H.where) H.where(S, "WORLD TOUR WON: +1,000,000 BUZZ CASH"); }catch(e){} }
      else if(r.status === "already"){ done = true; msg.style.color = "#ffd76a"; msg.textContent = "You already opened this case."; }
      else if(r.status === "taken"){ taken = true; msg.style.color = "#ffd76a"; msg.textContent = "Too late. Another champion took the belt first."; }
      else if(r.status === "locked"){ msg.style.color = "#ff9a8a"; msg.textContent = "The lock is jammed. Too many tries. Come back in an hour and think harder."; }
      else { msg.style.color = "#ff9a8a"; msg.textContent = "The case stays shut." + (r.attempts_left != null ? " Tries left this hour: " + r.attempts_left + "." : ""); inp.select(); }
    }).catch(function(e){ busy = false; go.disabled = false; msg.style.color = "#ff9a8a"; var m = (e && e.message) || ""; msg.textContent = m === "not_signed_in" ? "Log in to Wrestling Buzz first." : "The case is not ready yet. Try again in a moment." + (m ? "  [" + String(m).slice(0, 120) + "]" : ""); });
  };
  setTimeout(function(){ try{ inp.focus(); }catch(e){} }, 120);
}

/* ---------- the tap button ---------- */
function showBtn(kind){
  if(!btn){ btn = el("button", "position:fixed;left:50%;top:92px;transform:translateX(-50%);z-index:9999;padding:12px 22px;border-radius:999px;border:2px solid #ffd76a;background:rgba(18,12,12,.92);color:#ffd76a;font:900 15px Impact,system-ui;letter-spacing:.1em;box-shadow:0 0 22px rgba(212,166,42,.5);display:none"); btn.type = "button";
    btn.onclick = function(){ if(near === "case") openCase(); else if(near && near.indexOf("note:") === 0) readNote(near.slice(5)); }; (S && S.root ? S.root : document.body).appendChild(btn); btn.style.position = "fixed"; }
  if(!kind){ btn.style.display = "none"; return; }
  btn.textContent = kind === "case" ? "\uD83D\uDD12  OPEN THE CASE" : "\u2605  READ THE NOTE"; btn.style.display = "block";
}

/* ---------- hooks ---------- */
function abroadKey(){ try{ if(window.FWTravel && window.FWTravel.abroad && window.FWTravel.abroad()) return (window.FWTravel.key && window.FWTravel.key()) || "?"; }catch(e){} return null; }
function start(s, host){
  try{ T = window.THREE; S = s; H = host || window.FWHost; home = new T.Group();
    var l = lectern("BOARDING PASS"); l.position.set(LEC.x, 0, LEC.z); home.add(l);
    var b = belt(); b.rotation.y = 0; b.position.set(CASE.x, 0, CASE.z); home.add(b);      /* faces +z, away from the training centre's wall */
    s.scene.add(home); }catch(e){ try{ console.warn("fw-hunt3", e); }catch(x){} }
}
function city(g, key, lr){      /* called by fw-travel.js for every country it builds */
  try{ if(!T) T = window.THREE; if(!NOTES[key] || key === "home") return; var d = (lr || 8) + 2.6, x = -35 + d*0.707, z = -35 + d*0.707, n = {lagos:"STOP 1", tokyo:"STOP 2", london:"STOP 3"}[key];
    var l = lectern(n); l.position.set(x, 0, z); l.rotation.y = Math.PI/4; g.add(l); PLAQ[key] = {x:x, z:z}; }catch(e){ try{ console.warn("fw-hunt3 city", e); }catch(x){} }
}
function frame(s, dt){
  if(!home || !s.p) return; acc += dt; if(acc < 0.15) return; acc = 0;
  var ak = abroadKey(), k = null, P = s.p;
  home.visible = !ak;
  if(!(s.car && s.car.driving) && !ui){
    if(!ak){ if(Math.hypot(P.x - LEC.x, P.z - (LEC.z + 1.6)) < 2.6) k = "note:home"; else if(Math.hypot(P.x - CASE.x, P.z - (CASE.z + 2.2)) < 3.4) k = "case"; }
    else if(PLAQ[ak] && Math.hypot(P.x - PLAQ[ak].x, P.z - PLAQ[ak].z) < 3.0) k = "note:" + ak; }
  if(k !== near){ near = k; showBtn(k); }
}
function stop(){
  try{ close(); if(btn && btn.parentNode) btn.parentNode.removeChild(btn); btn = null; near = null; if(home){ if(home.parent) home.parent.remove(home); home.traverse(function(o){ if(o.geometry) o.geometry.dispose(); if(o.material){ if(o.material.map) o.material.map.dispose(); o.material.dispose(); } }); home = null; } }catch(e){}
}
window.FWHunt3 = {start:start, frame:frame, stop:stop, city:city};
})();
