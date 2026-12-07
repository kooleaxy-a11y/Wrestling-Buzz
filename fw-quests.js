/* Free World daily missions and collectibles (Phase 15).
   Three missions a day, a daily streak bonus, star coins that reappear each day, hidden golden belts, and outfits bought with Buzz Stars.
   Buzz Stars are separate from BUZZ CASH: they are saved on this device only and only unlock looks, so no server changes are needed. */
(function(){
"use strict";
var T = null, C = null, Q = null, KEY = "wb_fw_quests";
var MISSIONS = {
  walk:  {text:"Walk 300 metres",                 goal:300, stars:2, unit:"m"},
  run:   {text:"Run 200 metres",                  goal:200, stars:2, unit:"m"},
  greet: {text:"Wave and get 3 citizens to wave back", goal:3, stars:2},
  bag:   {text:"Land 15 hits on the punching bags (Training Centre)", goal:15, stars:2},
  coins: {text:"Pick up 5 star coins",            goal:5,   stars:3},
  pigeon:{text:"Scatter 8 pigeons in the plaza",  goal:8,   stars:1},
  arena: {text:"Visit Buzz Arena",                goal:1,   stars:1},
  bank:  {text:"Visit Buzz Bank",                 goal:1,   stars:1},
  airport:{text:"Travel north to Buzz Airport",   goal:1,   stars:3},
  watch: {text:"Watch a match to the finish",     goal:1,   stars:3},
  drive: {text:"Drive 800 metres",                goal:800, stars:3, unit:"m", car:true}
};
var OUTFITS = [
  {id:"track",  name:"Gold Stripe Tracksuit", cost:8,  look:{shirt:0x15151a, jacket:0x15151a, pants:0x15151a, stripe:0xEDBA3E, headband:0xE01B32}},
  {id:"legend", name:"Street Legend",         cost:15, look:{jacket:0x2a1a12, shirt:0xf2f2f2, pants:0x1b2438, shoes:0x8a5a2b, shades:true}},
  {id:"robe",   name:"Ring Entrance Robe",    cost:25, look:{shirt:0x7a0b19, jacket:0x7a0b19, robe:0x7a0b19, stripe:0xEDBA3E, pants:0x15151a, shoes:0xEDBA3E}},
  {id:"lucha",  name:"Masked Luchador",       cost:35, look:{mask:0x1f5fd0, maskTrim:0xEDBA3E, shirt:0x1f5fd0, pants:0xe8e8ee, shoes:0x1f5fd0, cape:0xE01B32, gloves:0xe8e8ee}},
  {id:"champ",  name:"World Champion",        cost:60, look:{shirt:0x101014, pants:0x101014, shoes:0xf2f2f2, belt:0xEDBA3E, cape:0x5b1fa8, shades:true}}
];
/* [x, z, hint] : found once, kept for good */
var BELTS = [
  [0,-86,"Behind the arena"], [68,-55,"At the foot of Buzz Tower"], [-45,66,"By the park pond"], [42,41,"Behind your headquarters"], [-42,42,"Behind the Training Centre"],
  [-112,-112,"A corner outside the ring road"], [112,112,"The opposite corner"], [-135,-170,"Beside Hangar 1"], [0,-176,"On the jet apron"], [170,-232,"The end of the runway"],
  [600,24,"Eastgate"], [-600,24,"Westbrook"], [0,622,"Southport"], [22,-600,"Northfield"], [600,-576,"Highland Park"], [-600,-576,"Riverside"], [600,624,"Sunset Bay"], [-600,624,"Oakwood"]
];
var BELT_STARS = 3, COINS_PER_DAY = 12;
function h(t, c, x){ var e = document.createElement(t); if(c) e.className = c; if(x != null) e.textContent = x; return e; }
function rnd(seed){ var a = seed >>> 0; return function(){ a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function dayNumber(d){ d = d || new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset()*60000)/86400000); }
function load(){ var d = null; try{ d = JSON.parse(localStorage.getItem(KEY) || "null"); }catch(e){}
  d = d && typeof d === "object" ? d : {}; d.stars = d.stars|0; d.belts = d.belts || []; d.owned = d.owned || []; d.coins = d.coins || []; d.prog = d.prog || {}; d.claimed = d.claimed || {}; d.ids = d.ids || []; d.streak = d.streak|0; return d; }
function save(){ if(!Q) return; try{ localStorage.setItem(KEY, JSON.stringify(Q.d)); }catch(e){} Q.dirty = false; }
/* a new day: new missions, new coins, streak bonus. returns the bonus given (0 if it is the same day) */
function roll(d, today, hasCar){
  if(d.day === today) return 0;
  d.streak = d.day === today - 1 ? d.streak + 1 : 1; d.day = today; d.prog = {}; d.claimed = {}; d.coins = []; d.allBonus = false;
  var R = rnd(today*7919), pool = Object.keys(MISSIONS).filter(function(k){ return hasCar || !MISSIONS[k].car; });
  d.ids = []; while(d.ids.length < 3) d.ids.push(pool.splice(Math.floor(R()*pool.length), 1)[0]);
  var bonus = Math.min(d.streak, 7); d.stars += bonus; return bonus;
}
function outfit(){ var d = Q ? Q.d : load(), o = null; OUTFITS.forEach(function(f){ if(f.id === d.wear && d.owned.indexOf(f.id) >= 0) o = f; }); return o ? Object.assign({}, o.look) : {}; }
function toast(msg){
  if(!Q) return; var t = Q.toast; if(!t || !t.parentNode){ t = Q.toast = h("div"); t.setAttribute("role","status"); t.style.cssText = "position:absolute;left:50%;top:38%;transform:translateX(-50%);z-index:4;width:max-content;max-width:84%;text-align:center;padding:12px 18px;border-radius:14px;background:rgba(10,10,14,.9);border:2px solid #EDBA3E;font-weight:800;pointer-events:none;transition:opacity .3s;color:#fff"; Q.s.root.appendChild(t); }
  t.textContent = msg; t.style.opacity = 1; clearTimeout(Q.tt); Q.tt = setTimeout(function(){ t.style.opacity = 0; }, 3000);
}
function add(id, n){
  if(!Q || Q.d.ids.indexOf(id) < 0) return; var m = MISSIONS[id], was = Q.d.prog[id] || 0; if(was >= m.goal) return;
  var now = Math.min(m.goal, was + n); Q.d.prog[id] = now; Q.dirty = true;
  if(now >= m.goal){ toast("Mission complete! Tap Missions to claim "+m.stars+" stars."); save(); paintBtn(); }
}
function claimable(){ return Q.d.ids.filter(function(id){ return (Q.d.prog[id]||0) >= MISSIONS[id].goal && !Q.d.claimed[id]; }); }
function claim(id){
  if(!Q || claimable().indexOf(id) < 0) return; Q.d.claimed[id] = true; Q.d.stars += MISSIONS[id].stars;
  if(!Q.d.allBonus && Q.d.ids.every(function(k){ return Q.d.claimed[k]; })){ Q.d.allBonus = true; Q.d.stars += 3; toast("All missions done! +3 bonus stars."); }
  save(); paintBtn();
}
function paintBtn(){
  if(!Q || !Q.btn) return; var done = Q.d.ids.filter(function(k){ return (Q.d.prog[k]||0) >= MISSIONS[k].goal; }).length, c = claimable().length;
  var txt = "🎯 Missions "+done+"/3  ★ "+Q.d.stars; if(Q.btn.textContent !== txt) Q.btn.textContent = txt;
  Q.btn.style.borderColor = c ? "#3fbf7f" : "#4a4a55"; Q.btn.style.background = c ? "rgba(25,90,55,.9)" : "rgba(10,10,14,.78)";
}
function openPanel(){
  if(!Q) return; var s = Q.s, env = Q.env;
  env.panel(s, function(b){
    var d = Q.d;
    b.appendChild(h("h3","","TODAY'S MISSIONS")); b.appendChild(h("p","","★ "+d.stars+" Buzz Stars   |   Day "+d.streak+" streak (come back tomorrow for +"+Math.min(d.streak+1, 7)+")"));
    d.ids.forEach(function(id){
      var m = MISSIONS[id], v = Math.floor(d.prog[id]||0), c = h("div"); c.style.cssText = "border:1px solid #2a2a30;border-radius:12px;padding:10px;margin:6px 0;background:#0b0b0d";
      c.appendChild(h("b","",m.text)); var sm = h("small","",v+" / "+m.goal+(m.unit ? " "+m.unit : "")+"   |   ★ "+m.stars); sm.style.cssText = "display:block;opacity:.75;margin:3px 0"; c.appendChild(sm);
      var bar = h("div"); bar.style.cssText = "height:7px;background:#222;border-radius:5px;overflow:hidden"; var i = h("i"); i.style.cssText = "display:block;height:100%;width:"+(v/m.goal*100)+"%;background:#EDBA3E"; bar.appendChild(i); c.appendChild(bar);
      if(d.claimed[id]) c.appendChild(h("p","","Claimed ✓")); else if(v >= m.goal){ var bt = h("button","fwbtn red","Claim "+m.stars+" stars"); bt.type = "button"; bt.addEventListener("click", function(){ claim(id); openPanel(); }); c.appendChild(bt); }
      b.appendChild(c);
    });
    b.appendChild(h("h3","","COLLECTION"));
    b.appendChild(h("p","","Golden belts found: "+d.belts.length+" / "+BELTS.length+" (★ "+BELT_STARS+" each)   |   Star coins today: "+d.coins.length+" / "+COINS_PER_DAY));
    var next = -1, bd = 1e9; BELTS.forEach(function(p, i){ if(d.belts.indexOf(i) >= 0) return; var dx = p[0]-s.p.x, dz = p[1]-s.p.z, q = dx*dx+dz*dz; if(q < bd){ bd = q; next = i; } });
    if(next >= 0){ b.appendChild(h("p","","Nearest belt hint: "+BELTS[next][2])); if(window.FWNav){ var go = h("button","fwbtn","Guide me to it"); go.type = "button"; go.addEventListener("click", function(){ env.closePanel(s); window.FWNav.to(BELTS[next][0], BELTS[next][1], "Golden belt"); }); b.appendChild(go); } }
    b.appendChild(h("h3","","STAR OUTFITS"));
    OUTFITS.forEach(function(f){
      var own = d.owned.indexOf(f.id) >= 0, on = d.wear === f.id, bt = h("button","fwbtn fwitem"+(on ? " on" : "")); bt.type = "button";
      bt.appendChild(h("span","",f.name)); bt.appendChild(h("span","", on ? "Wearing ✓" : own ? "Wear" : "★ "+f.cost));
      bt.disabled = !own && d.stars < f.cost;
      bt.addEventListener("click", function(){ buyOrWear(f.id); openPanel(); });
      b.appendChild(bt);
    });
    b.appendChild(h("p","","Stars and star outfits are saved on this device. Other players see your Buzz Fashion clothes."));
    var x = h("button","fwbtn red","Close"); x.type = "button"; x.addEventListener("click", function(){ env.closePanel(s); }); b.appendChild(x);
  });
}
function buyOrWear(id){
  var d = Q.d, f = null; OUTFITS.forEach(function(o){ if(o.id === id) f = o; }); if(!f) return false;
  if(d.owned.indexOf(id) < 0){ if(d.stars < f.cost) return false; d.stars -= f.cost; d.owned.push(id); d.wear = id; }
  else d.wear = d.wear === id ? null : id;
  save(); paintBtn(); Q.env.applyOutfit(); return true;
}
/* ---------- things lying in the world ---------- */
function spotFree(x, z){ var q = {x:x, z:z}; C.resolve(q, 1); return q; }
function makeItems(){
  var g = Q.g = new T.Group(); Q.scene.add(g); Q.items = [];
  var gold = new T.MeshLambertMaterial({color:0xf5c542, emissive:0x6b4a00}), red = new T.MeshBasicMaterial({color:0xE01B32}), dark = new T.MeshLambertMaterial({color:0x17171d});
  var coinG = new T.CylinderGeometry(0.55,0.55,0.14,16); coinG.rotateX(Math.PI/2); var gemG = new T.OctahedronGeometry(0.27);
  var R = rnd(Q.d.day*104729), placed = [], tries = 0;
  while(placed.length < COINS_PER_DAY && tries++ < 900){
    var x = (R()*2-1)*95, z = (R()*2-1)*95, q = spotFree(x, z);
    if(Math.abs(q.x-x) > 0.01 || Math.abs(q.z-z) > 0.01) continue;
    if(placed.some(function(p){ return (p.x-x)*(p.x-x)+(p.z-z)*(p.z-z) < 400; })) continue;
    placed.push({x:x, z:z});
  }
  placed.forEach(function(p, i){ if(Q.d.coins.indexOf(i) >= 0) return; var m = new T.Group(); m.add(new T.Mesh(coinG, gold)); m.add(new T.Mesh(gemG, red)); m.position.set(p.x, 1.3, p.z); g.add(m); Q.items.push({kind:"coin", i:i, m:m, x:p.x, z:p.z}); });
  var plateG = new T.CylinderGeometry(0.55,0.55,0.18,10); plateG.rotateX(Math.PI/2);
  BELTS.forEach(function(p, i){ if(Q.d.belts.indexOf(i) >= 0) return; var q = spotFree(p[0], p[1]), m = new T.Group();
    var strap = new T.Mesh(new T.BoxGeometry(2.1,0.5,0.1), dark); m.add(strap); var pl = new T.Mesh(plateG, gold); pl.scale.set(1.15,0.9,1); m.add(pl);
    var j = new T.Mesh(gemG, red); j.position.z = 0.14; m.add(j); [-0.82,0.82].forEach(function(dx){ var s = new T.Mesh(new T.BoxGeometry(0.34,0.36,0.16), gold); s.position.x = dx; m.add(s); });
    m.position.set(q.x, 1.5, q.z); g.add(m); Q.items.push({kind:"belt", i:i, m:m, x:q.x, z:q.z}); });
}
function dropItems(){ if(!Q || !Q.g) return; try{ Q.scene.remove(Q.g); Q.g.traverse(function(o){ if(o.geometry) o.geometry.dispose(); }); }catch(e){} Q.g = null; Q.items = []; }
function collect(it){
  Q.g.remove(it.m); Q.items.splice(Q.items.indexOf(it), 1);
  if(it.kind === "coin"){ Q.d.coins.push(it.i); Q.d.stars += 1; add("coins", 1); toast("+1 star coin ("+Q.d.coins.length+"/"+COINS_PER_DAY+" today)"); }
  else { Q.d.belts.push(it.i); Q.d.stars += BELT_STARS; toast("GOLDEN BELT FOUND! +"+BELT_STARS+" stars ("+Q.d.belts.length+"/"+BELTS.length+")"); }
  save(); paintBtn();
}
function hasCar(s){ return !!(s.db && s.db.car); }
/* ---------- lifecycle ---------- */
function start(s, env){
  stop(); T = window.THREE; C = window.FWCore; if(!T || !C) return;
  Q = {s:s, env:env, scene:s.scene, d:load(), t:0, px:s.p.x, pz:s.p.z, sec:0, items:[]};
  var bonus = roll(Q.d, dayNumber(), hasCar(s)); save();
  var btn = Q.btn = h("button","fwbtn"); btn.id = "fw-quests"; btn.type = "button";
  btn.style.cssText = "position:absolute;left:9px;top:calc(env(safe-area-inset-top,0px) + 236px);z-index:3;padding:8px 11px;font-size:13px";
  btn.addEventListener("click", openPanel); s.root.appendChild(btn);
  try{ makeItems(); }catch(e){ try{ console.warn("fw-quests", e); }catch(x){} }
  paintBtn(); if(bonus) Q.bt = setTimeout(function(){ toast("Daily bonus: +"+bonus+" stars (day "+Q.d.streak+" streak)"); }, 3000);
}
function frame(s, dt){
  if(!Q) return; Q.t += dt; var away = s.scene !== Q.scene, P = s.p, drv = !!(s.car && s.car.driving);
  var dx = P.x - Q.px, dz = P.z - Q.pz, moved = Math.sqrt(dx*dx+dz*dz); Q.px = P.x; Q.pz = P.z;
  if(moved > 0.001 && moved < 4){ if(drv) add("drive", moved); else { add("walk", moved); if(P.running) add("run", moved); } }
  Q.sec += dt;
  if(Q.sec > 0.5){ Q.sec = 0;
    if(roll(Q.d, dayNumber(), hasCar(s))){ dropItems(); makeItems(); toast("A new day: fresh missions and star coins!"); save(); }
    if(!away){ var sp = C.nearestSpot(P.x, P.z); if(sp){ if(sp.id === "arena" || sp.id === "bank" || sp.id === "airport") add(sp.id, 1); } }
    if(Q.dirty) save(); paintBtn();
  }
  if(away) return;
  for(var i = Q.items.length - 1; i >= 0; i--){ var it = Q.items[i], ex = it.x - P.x, ez = it.z - P.z, d2 = ex*ex+ez*ez;
    it.m.visible = d2 < 120*120; if(!it.m.visible) continue;
    it.m.rotation.y = Q.t*2 + it.i; it.m.position.y = (it.kind === "belt" ? 1.5 : 1.3) + Math.sin(Q.t*2.4 + it.i)*0.18;
    if(d2 < (drv ? 9 : 3)) collect(it);
  }
}
/* a match watched to the end (called while the arena view is open) */
function watched(wt){ if(Q && wt && wt.done && !wt.counted && !wt.skipped){ wt.counted = true; add("watch", 1); } }
function event(name){ if(name === "greet") add("greet", 1); else if(name === "pigeon") add("pigeon", 1); else if(name === "bag") add("bag", 1); }
function stop(){ if(!Q) return; save(); clearTimeout(Q.tt); clearTimeout(Q.bt); dropItems(); if(Q.btn && Q.btn.parentNode) Q.btn.parentNode.removeChild(Q.btn); Q = null; }
window.FWQuests = {start:start, frame:frame, stop:stop, event:event, watched:watched, outfit:outfit, open:openPanel, claim:claim, buyOrWear:buyOrWear, roll:roll, MISSIONS:MISSIONS, OUTFITS:OUTFITS, BELTS:BELTS, _state:function(){ return Q; }};
})();
