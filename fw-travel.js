/* Free World travel add-on (Phase 10): fly to Lagos, Johannesburg, London, Dubai, New York or Tokyo.
   - a flight cinematic (take-off, cruise, landing) for airliners and private jets
   - six compact cities with roads, buildings, landmarks, places to visit and people walking about
   It swaps the walkable world while you are away and puts everything back when you fly home or leave Free World.
   Nothing in the home city is modified or deleted. Needs fw-core.js, freeworld.js and three.js (all already loaded by the game). */
(function(){
"use strict";
var T = null, C = null, S = null, trip = null, away = null, tickId = 0;
function h(t, c, x){ var e = document.createElement(t); if(c) e.className = c; if(x != null) e.textContent = x; return e; }

/* ============================ the six cities ============================ */
var CITIES = {
  lagos:{tz:"Africa/Lagos", name:"Lagos", ground:0x6f9a58, road:0x2b2d33, plaza:0xe3d3a6, pal:[0xf2c14e,0x4fb286,0xe36f47,0x3a86c8,0xf5f1e6,0xd94f70], hMin:8, hMax:26, bus:0xf2c200,
    land:{id:"tower", name:"LEKKI SKY TOWER", verb:"VISIT THE LEKKI SKY TOWER"},
    facts:{
      land:["The Lekki Sky Tower is wrapped in green and white bands, like the Nigerian flag.","Lagos is Africa's biggest city by population, and it never really sleeps.","Fans here would pack an arena for a big wrestling show."],
      info:["Welcome to Lagos! Yellow danfo buses are the fastest way around town.","Lagos is famous for music, film and street food.","Tip: the market has the best jollof rice in the city."],
      market:["Fresh suya on the grill, plantain, pepper soup and cold zobo drinks.","Traders here sell ankara fabric in every colour you can imagine.","Haggling is part of the fun, so smile and bargain."]}},
  johannesburg:{tz:"Africa/Johannesburg", name:"Johannesburg", ground:0x8a9a5b, road:0x2d2f35, plaza:0xd8cdb5, pal:[0xc98f5b,0xd9d2c3,0x7a8d99,0xb4543a,0xe6dcc8,0x5f7a6a], hMin:10, hMax:40, bus:0xf5f5f5,
    land:{id:"tower", name:"HILLBROW TOWER", verb:"VISIT THE HILLBROW TOWER"},
    facts:{
      land:["The Hillbrow Tower is the tallest structure in Africa's most famous gold city.","Joburg was built on gold, and locals call it the City of Gold.","The tower's lights can be seen across the whole skyline at night."],
      info:["Welcome to Johannesburg! Minibus taxis are the heartbeat of the city.","Joburg has more trees than almost any other city made by people.","Tip: try a braai on Sunday, it's a way of life."],
      market:["Biltong, boerewors rolls, koeksisters and rooibos tea.","Craft stalls sell beadwork, carvings and bold prints.","Sundays are for the big weekend markets."]}},
  london:{tz:"Europe/London", name:"London", ground:0x5f8f55, road:0x30323a, plaza:0xcfc9bb, pal:[0x9a4d3b,0xb8a89a,0x6b7a8f,0xd8d0c0,0x7d5a4a,0x4a5568], hMin:10, hMax:22, bus:0xd7262e,
    land:{id:"clock", name:"THE GREAT CLOCK", verb:"VISIT THE GREAT CLOCK"},
    facts:{
      land:["The Great Clock tower chimes every hour and is one of the world's best-known landmarks.","Big wrestling nights have filled London arenas for decades.","The clock keeps famously good time."],
      info:["Welcome to London! Hop on a red double-decker bus to see the sights.","London's Underground is the oldest metro system on Earth.","Tip: always stand on the right on the escalators."],
      market:["Fish and chips, pies, scones with tea and fresh street snacks.","Old markets here sell antiques, records and vintage clothes.","Bring a coat. It might rain, it might not."]}},
  dubai:{tz:"Asia/Dubai", name:"Dubai", ground:0xe0c88c, road:0x34353b, plaza:0xf0e6cc, pal:[0xe8d9b5,0x9fd0e8,0xf5f5f5,0xcfa46b,0x7fb7d6,0xd9c08a], hMin:20, hMax:70, bus:0xf5f5f5,
    land:{id:"spire", name:"THE GOLDEN SPIRE", verb:"VISIT THE GOLDEN SPIRE"},
    facts:{
      land:["The Golden Spire rises in tapering steps, a nod to Dubai's record-breaking skyline.","Dubai grew from a small trading port into a giant of glass and steel.","From the top, you can see the desert meet the sea."],
      info:["Welcome to Dubai! The metro here runs without a driver.","Temperatures soar by day, so evenings are the best time to explore.","Tip: the malls have everything, even indoor ski slopes."],
      market:["Dates, saffron, spices and sweet kunafa in the old souk.","Gold shops glitter on every corner of the market.","Sip fresh mint tea while you wander."]}},
  new_york:{tz:"America/New_York", name:"New York", ground:0x6b6f76, road:0x25272c, plaza:0xc9ccd3, pal:[0x4a5a6a,0x8c98a5,0x5d4b44,0xb0b8c0,0x3b4654,0x7a6a5f], hMin:25, hMax:80, bus:0xf7c600,
    land:{id:"stepped", name:"THE EMPIRE TOWER", verb:"VISIT THE EMPIRE TOWER"},
    facts:{
      land:["Stepped towers like this one defined the New York skyline.","Madison Square Garden has hosted some of wrestling's biggest nights.","The city is built on a grid, which makes it easy to find your way."],
      info:["Welcome to New York! Yellow taxis are everywhere, so just wave one down.","The subway runs all day and all night.","Tip: pizza by the slice is the local fuel."],
      market:["Hot pretzels, bagels, hot dogs and New York style pizza.","Street carts sell coffee and snacks on every block.","Locals walk fast, so keep to the right."]}},
  tokyo:{tz:"Asia/Tokyo", name:"Tokyo", ground:0x6a8f6a, road:0x2a2c33, plaza:0xdad6cf, pal:[0xe8e8f0,0x4a4f66,0xc94c6a,0x3a86c8,0x8e9bb0,0xf0d6dc], hMin:12, hMax:45, bus:0xf5f5f5, neon:true,
    land:{id:"lattice", name:"THE RED LATTICE TOWER", verb:"VISIT THE RED LATTICE TOWER"},
    facts:{
      land:["The red and white lattice tower lights up the whole city at night.","Pro wrestling is a huge sport in Japan, with a loyal and loud fan base.","Neon signs glow on almost every street."],
      info:["Welcome to Tokyo! Trains here are on time to the second.","Convenience stores sell hot meals at any hour.","Tip: it's polite to stay quiet on the train."],
      market:["Sushi, ramen, takoyaki and warm taiyaki cakes.","Vending machines sell hot drinks on every corner.","Look for the tiny alleys with big flavours."]}}
};

/* ============================ small 3D helpers ============================ */
var mats = {}, geoms = [];
function M(c){ var k = "l"+c; if(!mats[k]) mats[k] = new T.MeshLambertMaterial({color:c, flatShading:true}); return mats[k]; }
function MB(c){ var k = "b"+c; if(!mats[k]) mats[k] = new T.MeshBasicMaterial({color:c}); return mats[k]; }
function box(g, w, hh, d, mat, x, y, z){ var m = new T.Mesh(new T.BoxGeometry(w,hh,d), mat); m.position.set(x,y,z); g.add(m); return m; }
function cyl(g, rt, rb, hh, seg, mat, x, y, z){ var m = new T.Mesh(new T.CylinderGeometry(rt,rb,hh,seg), mat); m.position.set(x,y,z); g.add(m); return m; }
function textTex(text, sub, bg){
  var c = document.createElement("canvas"); c.width = 512; c.height = 128; var x = c.getContext("2d"); x.fillStyle = bg || "#101014"; x.fillRect(0,0,512,128);
  x.fillStyle = "#EDBA3E"; x.fillRect(0,0,512,6); x.fillRect(0,122,512,6); x.textAlign = "center"; x.fillStyle = "#fff"; x.font = "800 "+(text.length > 14 ? 46 : 58)+"px Anton, Impact, sans-serif"; x.fillText(text, 256, sub ? 70 : 82);
  if(sub){ x.fillStyle = "#EDBA3E"; x.font = "700 24px Barlow, sans-serif"; x.fillText(sub, 256, 108); } return new T.CanvasTexture(c);
}
function sign(g, text, sub, w, hh, x, y, z, rotY, bg){ var m = new T.Mesh(new T.PlaneGeometry(w, hh), new T.MeshBasicMaterial({map:textTex(text, sub, bg)})); m.position.set(x,y,z); m.rotation.y = rotY || 0; g.add(m); return m; }
function RKof(g){ try{ return window.FWReal ? window.FWReal.kitFor(g) : null; }catch(e){ return null; } }   /* realistic buildings kit (fw-realistic.js), null if it did not load */
function rng(seed){ var a = seed >>> 0; return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ============================ landmarks ============================ */
function clockTex(){ var c = document.createElement("canvas"); c.width = c.height = 128; var x = c.getContext("2d"); x.fillStyle = "#f4efe0"; x.beginPath(); x.arc(64,64,60,0,7); x.fill(); x.strokeStyle = "#222"; x.lineWidth = 5; x.stroke();
  x.lineWidth = 6; x.beginPath(); x.moveTo(64,64); x.lineTo(64,24); x.stroke(); x.lineWidth = 4; x.beginPath(); x.moveTo(64,64); x.lineTo(92,74); x.stroke(); return new T.CanvasTexture(c); }
var LAND = {
  clock:function(g, x, z){ var RKl = RKof(g); if(RKl) RKl.tower({x:x, z:z, w:7, d:7, h:32.4, style:"stone", tint:0xd9c99a, face:1, ground:"none", clutter:false, seed:61}); else box(g,7,30,7,M(0xc9b88a),x,15,z); box(g,8.4,7,8.4,M(0xb8a674),x,33.5,z); var ct = clockTex();
    [[0,4.3,0],[0,-4.3,Math.PI],[4.3,0,Math.PI/2],[-4.3,0,-Math.PI/2]].forEach(function(f){ var p = new T.Mesh(new T.PlaneGeometry(5.6,5.6), new T.MeshBasicMaterial({map:ct})); p.position.set(x+f[0],33.5,z+f[1]); p.rotation.y = f[2]; g.add(p); });
    var roof = new T.Mesh(new T.ConeGeometry(5.6,10,4), M(0x3d5a4a)); roof.position.set(x,42,z); roof.rotation.y = Math.PI/4; g.add(roof); cyl(g,0.15,0.3,6,6,M(0xEDBA3E),x,50,z); return 4.6; },
  stepped:function(g, x, z){ box(g,15,40,15,M(0x8c98a5),x,20,z); box(g,11,26,11,M(0x7a8794),x,53,z); box(g,7,16,7,M(0x6b7885),x,74,z); cyl(g,0.2,0.9,22,8,M(0xd9dde3),x,93,z); cyl(g,0.5,0.5,0.6,8,MB(0xE01B32),x,104.5,z); return 8; },
  spire:function(g, x, z){ cyl(g,5.6,8,40,16,M(0xdfe9f2),x,20,z); cyl(g,3.6,5.6,30,16,M(0xcfdde9),x,55,z); cyl(g,2,3.6,26,16,M(0xbccfde),x,83,z); cyl(g,0.2,1.8,28,8,M(0xEDBA3E),x,110,z); cyl(g,8.4,8.4,1,18,M(0xEDBA3E),x,0.6,z); return 8; },
  lattice:function(g, x, z){ var seg = [[7.2,4.8,14,0xd9362e],[4.8,3,12,0xf4f4f4],[3,1.7,12,0xd9362e],[1.7,0.5,12,0xf4f4f4]], y = 0, i;
    for(i = 0; i < seg.length; i++){ var m = cyl(g,seg[i][1],seg[i][0],seg[i][2],4,M(seg[i][3]),x,y+seg[i][2]/2,z); m.rotation.y = Math.PI/4; y += seg[i][2]; }
    box(g,5,1.2,5,M(0xd9362e),x,14.5,z); cyl(g,0.12,0.3,16,6,M(0xd9362e),x,y+8,z); return 6.4; },
  tower:function(g, x, z, key){
    if(key === "lagos"){ box(g,9,50,9,M(0x3a86c8),x,25,z); [[-3,0x1fa855],[0,0xf4f4f4],[3,0x1fa855]].forEach(function(b){ box(g,2.8,50.2,0.3,M(b[1]),x+b[0],25,z+4.6); box(g,2.8,50.2,0.3,M(b[1]),x+b[0],25,z-4.6); }); cyl(g,0.2,0.5,14,6,M(0xd9dde3),x,57,z); return 6.4; }
    cyl(g,2.6,3.4,62,16,M(0xb5b1a6),x,31,z); cyl(g,7,7,4,18,M(0x8a8f98),x,64,z); cyl(g,6,7,3,18,M(0x1d2a38),x,67.5,z); cyl(g,0.15,0.5,16,6,M(0xE01B32),x,77,z); return 4.4; }
};

/* ============================ country flavour (researched) ============================ */
/* Each city gets its own look: real vehicles, street furniture, trees, shop signs, landmarks, a skyline of its own icons,
   water where the real city has it, how locals dress, and a greeting in the local language. */
function blob(g, r, mat, x, y, z, sy){ var m = new T.Mesh(new T.IcosahedronGeometry(r,0), mat); m.position.set(x,y,z); if(sy) m.scale.y = sy; g.add(m); return m; }
function bar(g, x1, y1, z1, x2, y2, z2, th, mat){ var dx = x2-x1, dy = y2-y1, dz = z2-z1, len = Math.sqrt(dx*dx+dy*dy+dz*dz) || 0.01, m = new T.Mesh(new T.BoxGeometry(th,th,len), mat); m.position.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2); g.add(m); m.lookAt(new T.Vector3(x2,y2,z2)); return m; }
function water(g, cx, cz, w, d, col){ var m = new T.Mesh(new T.PlaneGeometry(w,d), M(col)); m.rotation.x = -Math.PI/2; m.position.set(cx,0.06,cz); g.add(m); return m; }
function post(c, x, z, r){ c.W.posts.push({kind:"lamp", x:x, z:z, r:r || 0.5}); }
function palm(c, x, z, s){ var g = c.g, t = cyl(g,0.22*s,0.42*s,6.4*s,6,M(0x7a5a3a),x,3.2*s,z); t.rotation.z = 0.07;
  for(var k = 0; k < 7; k++){ var a = k/7*6.283, f = box(g,3.4*s,0.12,0.8*s,M(k%2 ? 0x2e8b3a : 0x3aa04a),x+Math.cos(a)*1.55*s,6.3*s,z+Math.sin(a)*1.55*s); f.rotation.z = -0.4; f.rotation.y = -a; }
  post(c, x, z, 0.5); }
function tree(c, x, z, s, col, trunk){ var g = c.g; cyl(g,0.25*s,0.35*s,3.2*s,6,M(trunk || 0x5a4030),x,1.6*s,z); blob(g,2.1*s,M(col),x,4.4*s,z,0.9); post(c, x, z, 0.5); }
function stall(c, x, z, col){ var g = c.g; box(g,2.6,0.9,1.3,M(0x8a6a44),x,0.55,z); box(g,2.2,0.3,0.9,M(0xe0c050),x,1.15,z); box(g,0.3,0.3,0.3,M(0xd94f70),x-0.7,1.4,z); box(g,0.3,0.3,0.3,M(0x4fb286),x+0.2,1.4,z); cyl(g,0.06,0.06,2.8,5,M(0x3a3f4a),x,1.4,z-0.5);
  var u = new T.Mesh(new T.ConeGeometry(2,0.7,10), M(col)); u.position.set(x,2.9,z-0.5); g.add(u); post(c, x, z, 1.1); }
function hydrant(c, x, z){ cyl(c.g,0.28,0.32,0.9,8,M(0xc92a2a),x,0.5,z); post(c, x, z, 0.35); }
function cartNY(c, x, z){ var g = c.g; box(g,1.8,1.0,1.0,M(0xdfe3e8),x,0.9,z); cyl(g,0.05,0.05,2.6,5,M(0x3a3f4a),x,1.3,z); var u = new T.Mesh(new T.ConeGeometry(1.5,0.5,10), M(0xe8c200)); u.position.set(x,2.6,z); c.g.add(u); post(c, x, z, 1.0); }
function phoneBox(c, x, z, rot){ var g = new T.Group(); box(g,1.1,2.6,1.1,M(0xd7262e),0,1.3,0); box(g,0.9,1.5,1.12,M(0x9fd8ff),0,1.5,0); box(g,1.3,0.25,1.3,M(0xd7262e),0,2.7,0); g.position.set(x,0,z); g.rotation.y = rot || 0; c.g.add(g); post(c, x, z, 0.8); }
function postBox(c, x, z){ cyl(c.g,0.5,0.5,1.5,10,M(0xd7262e),x,0.8,z); box(c.g,1.1,0.18,0.6,M(0x15151a),x,1.4,z); post(c, x, z, 0.6); }
function vending(c, x, z, rot){ var g = new T.Group(), cols = [0xe0262e,0x2f6fdb,0xf4f4f4,0x2fa84f,0xf2c200]; for(var i = 0; i < 2; i++){ box(g,1.2,2.1,0.9,M(cols[Math.floor(c.R()*cols.length)]),i*1.35,1.05,0); box(g,1.0,1.1,0.05,MB(0xfff6c8),i*1.35,1.3,0.48); } g.position.set(x,0,z); g.rotation.y = rot || 0; c.g.add(g); post(c, x, z, 1.1); }
function okada(c, x, z){ var g = new T.Group(); box(g,1.7,0.35,0.4,M(0xc9302c),0,0.75,0); box(g,0.6,0.15,0.45,M(0x15151a),-0.2,1.0,0); box(g,0.15,0.6,0.5,M(0x3a3f4a),0.75,1.1,0); [-0.65,0.7].forEach(function(wx){ var w = cyl(g,0.35,0.35,0.18,10,M(0x15151a),wx,0.38,0); w.rotation.x = Math.PI/2; }); g.position.set(x,0.1,z); g.rotation.y = c.R()*6.28; c.g.add(g); post(c, x, z, 0.8); }
function tlight(c, x, z){ var g = c.g; cyl(g,0.12,0.14,5,6,M(0x2b2f36),x,2.5,z); box(g,0.55,1.4,0.5,M(0x15151a),x,5.1,z); box(g,0.3,0.3,0.06,MB(0xe02020),x,5.5,z+0.28); box(g,0.3,0.3,0.06,MB(0x20c050),x,4.8,z+0.28); post(c, x, z, 0.3); }
function lights(c){ c.LINES.forEach(function(a){ c.LINES.forEach(function(b){ if(a === 0 && b === 0) return; tlight(c, a+7.6, b+7.6); tlight(c, a-7.6, b-7.6); }); }); }
function zebra(c, ax, L, t, beacon, scr){ var g = c.g, k; for(k = -4; k <= 4; k++){ var s = k*1.25; if(ax === "x") box(g,3.2,0.1,0.7,MB(0xf4f4f4),t,0.13,L+s); else box(g,0.7,0.1,3.2,MB(0xf4f4f4),L+s,0.13,t); }
  if(scr){ for(k = -3; k <= 3; k++){ var d = new T.Mesh(new T.BoxGeometry(0.7,0.1,13), MB(0xf4f4f4)); d.position.set(ax === "x" ? t : L, 0.13, ax === "x" ? L : t); d.rotation.y = 0.785 + (k < 0 ? 0 : 0); d.position.x += k*1.6; g.add(d); } }
  if(beacon){ [-1,1].forEach(function(sd){ var px = ax === "x" ? t : L + sd*6.3, pz = ax === "x" ? L + sd*6.3 : t; cyl(g,0.12,0.12,3.4,6,M(0xf4f4f4),px,1.7,pz); cyl(g,0.125,0.125,0.5,6,M(0x15151a),px,1.0,pz); cyl(g,0.125,0.125,0.5,6,M(0x15151a),px,2.0,pz); blob(g,0.38,MB(0xffa800),px,3.6,pz); post(c, px, pz, 0.3); }); } }
function along(c, step, fn){ var LS = c.LINES; LS.forEach(function(L){ for(var t = -98; t <= 100; t += step){ if(LS.some(function(o){ return Math.abs(t-o) < 11; })) continue; if(L === 0 && Math.abs(t) < 20) continue; if(c.low && Math.round((t+98)/step) % 2) continue; [-1,1].forEach(function(sd){ fn(t, L + sd*8.6, sd, "x"); fn(L + sd*8.6, t, sd, "z"); }); } }); }
function shopSign(c, b){ if(c.low || c.nSign >= 14 || !c.cfg.shops || c.R() > 0.3) return; var s = c.cfg.shops[Math.floor(c.R()*c.cfg.shops.length)], k = s[0]+s[2]; c.nSign++;
  if(!c.cache[k]) c.cache[k] = textTex(s[0], s[1], s[2]); var m = new T.Mesh(new T.PlaneGeometry(Math.min(8,b.w*0.8),2), new T.MeshBasicMaterial({map:c.cache[k]})); m.position.set(b.x, 3.6, b.z + b.d/2 + 0.2); c.g.add(m); }
function skyGeneric(c, n, col){ var k, R = c.R, g = c.g, cfg = c.cfg; for(k = 0; k < n; k++){ var a = k/n*Math.PI*2 + R()*0.2, rr = (290 + R()*35)/Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), hh = cfg.hMax*(0.8 + R()*0.9), sw = 12 + R()*14, sd = 12 + R()*14, sx = Math.cos(a)*rr, sz = Math.sin(a)*rr;
  if(c.RK) c.RK.tower({x:sx, z:sz, w:sw, d:sd, h:hh, style:k % 3 === 0 ? "office" : "glass", tint:window.FWReal.mix(0xffffff, col, 0.55), face:1, ground:"none", setback:hh > 40, clutter:false, seed:k*17 + 3}); else box(g,sw,hh,sd,M(col),sx,hh/2,sz); } }
function dome(g, r, mat, x, y, z){ var m = new T.Mesh(new T.SphereGeometry(r,12,8,0,Math.PI*2,0,Math.PI/2), mat); m.position.set(x,y,z); g.add(m); return m; }
function cone(g, r, hh, seg, mat, x, y, z, ry){ var m = new T.Mesh(new T.ConeGeometry(r,hh,seg), mat); m.position.set(x,y,z); if(ry) m.rotation.y = ry; g.add(m); return m; }

/* ---------- landmarks, rebuilt closer to the real thing ---------- */
LAND.bridge = function(g, x, z){                      /* Lekki-Ikoyi Link Bridge scale model; the real bridge crosses the lagoon to the north */
  var conc = M(0xd4d7db), cab = M(0xf4f4f4), i;
  box(g,9,0.7,3.4,M(0x8fb86a),x,0.45,z); box(g,8,0.5,2,M(0x4a4d55),x,1.0,z); box(g,0.7,9,0.7,conc,x,5.5,z); box(g,0.25,9,0.25,MB(0xe8318a),x+0.45,5.5,z); box(g,0.25,9,0.25,MB(0x37e6ff),x-0.45,5.5,z);
  for(i = 0; i < 4; i++) [-1,1].forEach(function(sd){ bar(g,x,9.4-i*1.3,z,x+sd*(1.2+i*0.95),1.3,z,0.07,cab); });
  return 4.6; };
LAND.tower = function(g, x, z){                       /* Hillbrow Tower: concrete shaft, pod, striped mast */
  var RKl = RKof(g); if(RKl) RKl.round({x:x, z:z, rt:3.2, rb:4.2, h:57.6, seg:16, style:"concrete", tint:0xd6d2c6, tw:9, th:14.4}); else cyl(g,3.2,4.2,56,16,M(0xbab7ae),x,28,z); cyl(g,8.4,6.4,3,18,M(0xe8e6e0),x,57,z); cyl(g,8.6,8.6,4.4,18,M(0x2d4a6a),x,60.7,z); cyl(g,7.4,8.6,2,18,M(0xe8e6e0),x,63.9,z); box(g,15.6,0.5,0.5,MB(0xffe9a0),x,60.7,z+8.65); box(g,0.5,0.5,15.6,MB(0xffe9a0),x+8.65,60.7,z);
  for(var i = 0; i < 4; i++) cyl(g,0.75-i*0.12,0.9-i*0.12,9,8,M(i%2 ? 0xf4f4f4 : 0xd9362e),x,69+i*9,z); return 4.6; };
LAND.spire = function(g, x, z){                       /* Burj Khalifa: three stepped lobes round a core, then the spire */
  var c = M(0xcfe0ee), c2 = M(0xb7cde0), hs = [[46,72,94],[54,80,100],[62,86,104]], i, j;
  var RKl = RKof(g); cyl(g,9,10,1,18,M(0xEDBA3E),x,0.6,z); if(RKl) RKl.B("w:glass").cyl(x,0,z,2.6,3.2,112,12,[0.82,0.89,0.94],{}); else cyl(g,2.6,3.2,112,12,c,x,56,z);
  for(i = 0; i < 3; i++){ var a = i*2.094, lx = x + Math.cos(a)*3.8, lz = z + Math.sin(a)*3.8; for(j = 0; j < 3; j++){ if(RKl) RKl.B("w:glass").cyl(lx,0,lz,3.6-j*0.7,3.6-j*0.7,hs[i][j],10,j % 2 ? [0.72,0.80,0.88] : [0.82,0.89,0.94],{}); else cyl(g,3.6-j*0.7,3.6-j*0.7,hs[i][j],10,j % 2 ? c2 : c,lx,hs[i][j]/2,lz); } }
  cyl(g,0.1,1.5,40,8,M(0xd8dde3),x,132,z); box(g,0.3,0.3,0.3,MB(0xE01B32),x,152.5,z); return 8; };
LAND.stepped = function(g, x, z){                     /* Empire State Building: limestone setbacks and a tall mast */
  var a = M(0xcbc6b6), d = M(0xb2ad9d);
  var RKl = RKof(g);
  if(RKl){ var sy = 0; [[18,14,7,0xf0ebdc],[13.4,10.4,9,0xe8e2d2],[10,8,7,0xe2dccc],[6.6,5.6,4,0xece6d6],[3.6,3.2,3,0xf2eddc]].forEach(function(q, qi){ RKl.tower({x:x, z:z, w:q[0], d:q[1], h:q[2]*3.6, y:sy, style:"stone", tint:q[3], face:1, ground:qi === 0 ? "door" : "none", clutter:false, seed:50 + qi}); sy += q[2]*3.6; }); }
  else { box(g,18,24,14,a,x,12,z); box(g,13.4,34,10.4,M(0xc2bdad),x,41,z); box(g,10,26,8,d,x,71,z); box(g,6.6,14,5.6,M(0xc8c3b3),x,91,z); box(g,3.6,8,3.2,M(0xd8d4c4),x,101,z); }
  cyl(g,0.3,1.2,16,8,M(0xd9dde3),x,113,z); cyl(g,0.45,0.45,0.6,8,MB(0xE01B32),x,121.3,z); box(g,3.7,0.5,3.3,MB(0xfff2b0),x,97,z); return 9.5; };
LAND.lattice = function(g, x, z){                     /* Tokyo Tower: four legs, two decks, striped mast */
  var o = M(0xf0521b), w = M(0xf4f4f4), s = 8, i;
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ bar(g,x+q[0]*s,0,z+q[1]*s,x+q[0]*1.2,34,z+q[1]*1.2,0.9,o); });
  for(i = 1; i <= 5; i++){ var h = i*6.2, k = s - (s-1.2)*h/34; box(g,k*2,0.5,0.5,i%2 ? w : o,x,h,z+k); box(g,k*2,0.5,0.5,i%2 ? w : o,x,h,z-k); box(g,0.5,0.5,k*2,i%2 ? w : o,x+k,h,z); box(g,0.5,0.5,k*2,i%2 ? w : o,x-k,h,z); }
  box(g,10,2.4,10,o,x,15,z); box(g,5.4,1.6,5.4,o,x,29,z); for(i = 0; i < 4; i++) cyl(g,0.7-i*0.12,0.9-i*0.12,6.4,8,i%2 ? o : w,x,37+i*6.4,z); return 6.4; };
(function(){ var oc = LAND.clock; LAND.clock = function(g, x, z){ var r = oc(g, x, z); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ box(g,0.9,33,0.9,M(0xb8a674),x+q[0]*3.2,16.5,z+q[1]*3.2); cone(g,0.9,3,4,M(0x3d5a4a),x+q[0]*3.2,34.5,z+q[1]*3.2,0.785); }); box(g,6,1.4,6,M(0xEDBA3E),x,29.6,z); return r; }; })();

/* ---------- how each country looks and speaks ---------- */
function setCity(k, o){ var c = CITIES[k], p; for(p in o) c[p] = o[p]; }
setCity("lagos", {hello:"BAWO NI! WELCOME TO LAGOS", ground:0x8c9a58, plaza:0xd9c79a, pal:[0xf2c14e,0x4fb286,0xe36f47,0x3a86c8,0xf5f1e6,0xd94f70,0x9c6fd0], roofTrim:0x6b3a24,
  land:{id:"bridge", name:"LEKKI-IKOYI LINK BRIDGE", verb:"VISIT THE LINK BRIDGE"},
  signs:{info:["TOURIST INFO","EKO - LAGOS ISLAND","#0b3d2e"], market:["BALOGUN MARKET","FABRICS AND FOOD","#7a3b0b"], airport:["MURTALA MUHAMMED","LAGOS AIRPORT","#101014"]},
  shops:[["SUYA SPOT","HOT PEPPER","#7a0b19"],["BUKA","LOCAL FOOD","#0b3d2e"],["PEPPER SOUP","OPEN LATE","#7a3b0b"],["PHARMACY","OPEN DAILY","#0b4d7a"]],
  npc:{skins:[0x8d5524,0x5c3a21,0x6b4226,0x3e2a1c,0xa06a3c], shirts:[0xf2c14e,0xe36f47,0x2fa84f,0x3a86c8,0xd94f70,0x9c6fd0,0xf5f1e6], robe:[0.22,[0x6fa8dc,0xf0e6c8,0x8e44ad,0x2fa84f],false], head:[0.3,[0xe8318a,0xf2c14e,0x37a7e6,0xe36f47]]},
  veh:["danfo","danfo","sedan","danfo","danfo","sedan","danfo","sedan"],
  facts:{land:["The Lekki-Ikoyi Link Bridge is a cable-stayed bridge. A single tall pylon holds up the deck over the lagoon.","Lagos is built on islands and lagoons. Bridges like the Third Mainland Bridge, one of the longest in Africa, keep it connected.","At night the cables of the Link Bridge glow in changing colours."],
    info:["Bawo ni! That is 'how are you?' in Yoruba. Welcome to Lagos.","Yellow danfo minibuses with a black stripe carry up to 18 people and squeeze through any traffic.","Okada motorbike taxis weave through jams. Always agree a price before you ride.","Street sellers work six days a week and most of them rest on Sundays."],
    market:["Hawkers spread blankets and tarps wherever there is space and sell almost anything.","Try suya from the grill, plantain, pepper soup and a cold zobo drink.","Nollywood, Nigeria's film industry, is one of the biggest in the world."]}});
setCity("johannesburg", {hello:"SAWUBONA! WELCOME TO JOHANNESBURG", ground:0x9a9a5c, plaza:0xd8cdb5,
  land:{id:"tower", name:"HILLBROW TOWER", verb:"VISIT THE HILLBROW TOWER"},
  signs:{info:["TOURIST INFO","EGOLI - CITY OF GOLD","#101014"], market:["SPAZA AND KOTA","FOOD AND CULTURE","#7a0b19"], airport:["O.R. TAMBO","JOHANNESBURG AIRPORT","#101014"]},
  shops:[["SPAZA SHOP","TUCK AND AIRTIME","#0b4d7a"],["KOTA","BUNNY CHOW","#7a3b0b"],["BRAAI","MEAT AND PAP","#7a0b19"],["BARBER","FADES","#2b2b33"]],
  npc:{skins:[0x8d5524,0x5c3a21,0xc68642,0x6b4226,0xe0ac82], shirts:[0x1fa855,0xEDBA3E,0xf4f4f4,0x2f6fdb,0xe36f47,0x222222]},
  veh:["minibus","minibus","sedan","minibus","sedan","minibus","minibus","sedan"],
  facts:{land:["The Hillbrow Tower once had a revolving restaurant at the top. It closed in 1981 and never reopened.","Find your bearings by the towers: Ponte City is a 54-storey cylinder, the tallest apartment block in Africa.","Joburg was built on gold, so people call it Egoli, the City of Gold."],
    info:["Sawubona! That is hello in Zulu. Welcome to Johannesburg.","Minibus taxis are how most people get around. Traffic lights here are called robots.","Soweto's painted cooling towers now host the first bungee jump between two cooling towers.","The Nelson Mandela Bridge links New Town to Braamfontein."],
    market:["Kota sandwiches, boerewors rolls, biltong, braai meat and rooibos tea.","Sidewalk barbers, tiny spaza shops and local African greens line the streets.","Sundays are for weekend markets and a braai with friends."]}});
setCity("london", {hello:"ALRIGHT? WELCOME TO LONDON", ground:0x5f8f55, plaza:0xcfc9bb, bus:0xd7262e, roofTrim:0x4a4038,
  land:{id:"clock", name:"BIG BEN", verb:"VISIT BIG BEN"},
  signs:{info:["TOURIST INFO","VISIT LONDON","#101014"], market:["OLD MARKET","PIES, TEA AND ANTIQUES","#2b4a3a"], airport:["HEATHROW","LONDON AIRPORT","#101014"]},
  shops:[["THE CROWN","PUB AND KITCHEN","#2b4a3a"],["FISH & CHIPS","TAKEAWAY","#0b4d7a"],["CAFE","TEA AND TOAST","#7a3b0b"],["CHEMIST","OPEN LATE","#0b6a3a"]],
  npc:{skins:[0xf1c9a5,0xe0ac82,0xc68642,0x8d5524,0x5c3a21], shirts:[0x22252c,0x3a4458,0x6b2a2a,0x2f4f3a,0x8c8f96,0xf2f2f2], umb:[0.2,[0x15151a,0x2f3a66,0x7a1f2a]]},
  veh:["bus2","bcab","sedan","bcab","bus2","bcab","sedan","bcab"],
  facts:{land:["Big Ben is really the great bell inside the Elizabeth Tower. People use the name for the whole tower.","Red telephone boxes have stood on London streets since the 1920s.","Black cab drivers pass 'The Knowledge', a test of London's streets and shortcuts."],
    info:["Alright? Welcome to London. Look both ways at a zebra crossing, the orange beacons mark them.","Red double-decker buses and black cabs fill the streets. The Tube is the oldest metro on Earth.","Tip: stand on the right on the escalators."],
    market:["Fish and chips, meat pies, scones with tea and a Sunday roast.","Old markets here sell antiques, records and vintage clothes.","Bring a coat. It might rain, it might not."]}});
setCity("dubai", {hello:"MARHABA! WELCOME TO DUBAI", ground:0xe3cc92, plaza:0xf0e6cc,
  land:{id:"spire", name:"BURJ KHALIFA", verb:"VISIT THE BURJ KHALIFA"},
  signs:{info:["TOURIST INFO","MARHABA - WELCOME","#101014"], market:["GOLD AND SPICE SOUK","DATES AND KUNAFA","#7a3b0b"], airport:["DUBAI INTL","DXB AIRPORT","#101014"]},
  shops:[["SHAWARMA","FRESH DAILY","#7a0b19"],["DATES","AND SWEETS","#7a3b0b"],["CAFETERIA","KARAK TEA","#0b4d7a"],["GOLD","SOUK","#101014"]],
  npc:{skins:[0xc68642,0xe0ac82,0x8d5524,0xf1c9a5,0x6b4226], shirts:[0xf4f4f0,0x2f6fdb,0x8c8f96,0xe36f47], robe:[0.6,[0xf4f4f0,0xf4f4f0,0xf4f4f0,0x15151a],true]},
  veh:["dtaxi","suv","dtaxi","suv","dtaxi","suv","dtaxi","suv"],
  facts:{land:["The Burj Khalifa is 828 metres tall, the tallest building in the world.","The Dubai Frame is 150 metres high, a gold and blue picture frame between old and new Dubai.","The glass screens of the Burj Al Arab, the sail-shaped hotel, are coated with Teflon to keep sand off."],
    info:["Marhaba! That is hello in Arabic. Welcome to Dubai.","The Dubai Metro runs on a viaduct high above the roads. Cream taxis with red roofs are easy to flag down.","Midday is hot, so evenings are the best time to explore."],
    market:["The old souks by Dubai Creek sell gold, textiles and spices.","Dates, saffron, kunafa and fresh mint tea.","The Dubai Mall has over 1,300 shops, an aquarium and an ice rink."]}});
setCity("new_york", {hello:"WELCOME TO NEW YORK, THE CITY THAT NEVER SLEEPS", ground:0x6b6f76, plaza:0xc9ccd3, roofTrim:0x2b2d33,
  land:{id:"stepped", name:"EMPIRE STATE BUILDING", verb:"VISIT THE EMPIRE STATE BUILDING"},
  signs:{info:["VISITOR CENTER","THE CITY THAT NEVER SLEEPS","#101014"], market:["PIZZA AND PRETZELS","STREET FOOD","#7a0b19"], airport:["JFK AIRPORT","FLY HOME ANYTIME","#101014"]},
  shops:[["DELI","OPEN 24 HOURS","#0b4d7a"],["PIZZA","BY THE SLICE","#7a0b19"],["BAGELS","FRESH BAKED","#7a3b0b"],["DINER","COFFEE ALL DAY","#2b2b33"]],
  npc:{skins:[0xf1c9a5,0xe0ac82,0xc68642,0x8d5524,0x5c3a21], shirts:[0x22252c,0xf7c600,0x2f6fdb,0xc92a2a,0x8c8f96,0xf2f2f2,0x2fa84f]},
  veh:["cab","cab","sedan","cab","cab","cab","sedan","cab"],
  facts:{land:["The Empire State Building opened in 1931. It has 102 floors and its tower reached 1,250 feet.","A 1916 zoning law made towers step back so sunlight could reach the street, which is why they look like wedding cakes.","Madison Square Garden has hosted some of wrestling's biggest nights."],
    info:["Welcome to New York! Yellow cabs are everywhere, just wave one down.","Fire escapes zigzag down the old apartment blocks and steam rises from orange and white stacks in the street.","The Brooklyn Bridge has a walkway above the traffic. Walk it at sunset.","Twice a year the sunset lines up with the east-west streets. It is called Manhattanhenge."],
    market:["Hot pretzels, bagels, hot dogs and New York style pizza by the slice.","Street carts sell coffee and snacks on every block.","Locals walk fast, so keep to the right."]}});
setCity("tokyo", {hello:"YOKOSO! WELCOME TO TOKYO", ground:0x7f8a72, plaza:0xdad6cf, neon:true,
  land:{id:"lattice", name:"TOKYO TOWER", verb:"VISIT TOKYO TOWER"},
  signs:{info:["TOURIST INFO","TOKYO","#101014"], market:["YOKOCHO ALLEY","RAMEN AND SUSHI","#7a0b19"], airport:["HANEDA AIRPORT","TOKYO","#101014"]},
  shops:[["RAMEN","OPEN LATE","#7a0b19"],["KONBINI","24 HOURS","#0b4d7a"],["SUSHI","FRESH","#101014"],["IZAKAYA","FOOD AND DRINKS","#7a3b0b"]],
  npc:{skins:[0xf1c9a5,0xe8b998,0xf5d3b3,0xe0ac82], shirts:[0x1b1d24,0x2b2f3a,0x2b3a55,0xf0f0f0,0xc94c6a,0x1d3b8a], umb:[0.18,[0xf4f4f4,0xf0a0b8,0x2b3a55,0x9fd8ff]]},
  veh:["kei","sedan","kei","sedan","kei","sedan","kei","sedan"],
  facts:{land:["Tokyo Tower is painted orange and white and lights up the skyline at night.","The Tokyo Skytree is 634 metres tall, the tallest structure in Japan.","Pro wrestling is a huge sport in Japan, with a loyal and loud fan base."],
    info:["Yokoso! Welcome to Tokyo.","Shibuya Crossing is the busiest pedestrian crossing in the world, with about a million people a day.","Brightly coloured vending machines stand on almost every block. Some sell hot drinks and meals.","Tip: it is polite to stay quiet on the train."],
    market:["Sushi, ramen, takoyaki and warm taiyaki cakes.","Look for the tiny alleys with big flavours and red paper lanterns over the doors.","Cherry blossoms bloom in spring, and people picnic under them to watch the flowers."]}});

/* ---------- vehicles ---------- */
function veh(c, kind, x, z){
  var g = c.g, w = 4.4, wc = [0xf2f2f2,0x222222,0x6b7a8f,0x8a1c1c][Math.floor(c.R()*4)];
  function bd(col, len, hh, y, xo, wd){ box(g, len, hh, wd || 2, M(col), x+(xo || 0), 0.1+y, z); }
  function gl(len, hh, y, xo){ box(g, len, hh, 2.06, M(0x1d2a38), x+(xo || 0), 0.1+y, z); }
  if(kind === "danfo"){ w = 5.8; bd(0xf2c200,w,2.3,1.5); bd(0x15151a,w+0.02,0.4,0.95,0,2.04); gl(w-0.9,0.7,2.25); bd(0x15151a,w+0.02,0.12,2.9,0,2.05); }
  else if(kind === "minibus"){ w = 5.6; bd(0xf2f2f2,w,2.3,1.5); bd(0x1f5fbf,w+0.02,0.35,0.95,0,2.04); bd(0xf2c200,w+0.02,0.14,1.3,0,2.04); gl(w-0.9,0.7,2.25); }
  else if(kind === "bus2"){ w = 8.6; bd(0xd7262e,w,2.0,1.3); bd(0xd7262e,w-0.3,1.9,3.2); gl(w-1,0.7,1.7); gl(w-1.2,0.7,3.3); bd(0xf2f2f2,w+0.02,0.12,2.35,0,2.05); }
  else if(kind === "bcab"){ w = 4.8; bd(0x15151a,w,0.9,0.8); bd(0x15151a,2.7,1.1,1.75,-0.2); gl(2.75,0.8,1.8,-0.2); bd(0xffa800,0.7,0.22,2.45,-0.2,0.8); }
  else if(kind === "cab"){ w = 5.0; bd(0xf7c600,w,0.9,0.85); bd(0xf7c600,2.5,0.85,1.7); gl(2.55,0.6,1.75); bd(0xf4f4f4,0.8,0.3,2.25,0,0.5); }
  else if(kind === "dtaxi"){ w = 4.8; bd(0xe9dcc0,w,0.9,0.85); bd(0xc4232c,2.5,0.85,1.7); gl(2.55,0.6,1.75); }
  else if(kind === "suv"){ w = 4.8; bd(0xf4f4f4,w,1.1,0.95); bd(0xf4f4f4,3.1,0.9,1.9); gl(3.15,0.65,1.95); }
  else if(kind === "kei"){ w = 3.5; bd(0xf4f4f4,1.5,1.7,1.15,0.9,1.7); box(g,1.9,0.9,1.8,M(0x6fa8dc),x-0.8,0.1+0.9,z); gl(0.55,0.7,1.45,1.0); }
  else { bd(wc,w,0.8,0.75); bd(0x1d2a38,2.2,0.75,1.5,-0.2,1.8); }
  [[-0.33,1],[-0.33,-1],[0.33,1],[0.33,-1]].forEach(function(p){ var wh = cyl(g,0.45,0.45,0.35,10,M(0x15151a),x+p[0]*w,0.55,z+p[1]); wh.rotation.x = Math.PI/2; });
  c.W.boxes.push({id:"car", x:x, z:z, w:w, d:2.2}); }

/* ---------- per-city building details ---------- */
var FLAV = {
  lagos:{
    bld:function(c, b){ if(b.id !== "house") return; var R = c.R, g = c.g; box(g,b.w+1.2,0.35,b.d+1.2,M([0x8a4b2f,0x6d7a82,0x9a5a3a][Math.floor(R()*3)]),b.x,b.hh+0.95,b.z); if(R() < 0.35) cyl(g,0.8,0.8,1.6,10,M(0x1d1d22),b.x+b.w*0.25,b.hh+1.9,b.z); shopSign(c, b); },
    props:function(c){ var R = c.R; lights(c);
      along(c, 14, function(x, z, sd, ax){ var r = R(); if(r < 0.3) palm(c, x, z, 0.9 + R()*0.3); else if(r < 0.58) stall(c, x, z, [0xe8318a,0xf2c14e,0x37a7e6,0xe36f47,0x2fa84f][Math.floor(R()*5)]); else if(r < 0.68) okada(c, x, z); });
      [[11,-11],[-11,11]].forEach(function(p){ var g = c.g; cyl(g,0.5,1.0,2.4,10,M(0xf4f4f0),p[0],1.2,p[1]); box(g,1.2,0.9,0.9,M(0xf4f4f0),p[0],2.9,p[1]); cyl(g,1.1,1.1,0.12,12,M(0x15151a),p[0],3.5,p[1]); cyl(g,0.5,0.55,0.5,10,M(0x15151a),p[0],3.8,p[1]); post(c, p[0], p[1], 1.0); }); },
    extras:function(c){ var g = c.g, R = c.R, k; water(g,0,-182,640,64,0x2e7aa0);
      for(k = 0; k < 14; k++){ var hx = -120 + R()*240, hz = -156 - R()*50; if(Math.abs(hx) < 18) hx += 36; [[-1.6,-1.2],[1.6,-1.2],[-1.6,1.2],[1.6,1.2]].forEach(function(p){ cyl(g,0.15,0.15,2.4,5,M(0x4a3a2a),hx+p[0],1.2,hz+p[1]); }); box(g,4.6,2.4,3.4,M([0x8a6a44,0xa07a50,0x7a8a8f][Math.floor(R()*3)]),hx,3.4,hz); box(g,5.6,0.3,4.4,M(0x8a4b2f),hx,4.75,hz); }
      for(k = 0; k < 9; k++) box(g,5.2,0.5,1.2,M(0x7a5a3a),(function(px){ return Math.abs(px) < 14 ? px + 28 : px; })(-130 + R()*260),0.3,-152 - R()*58); lagosBridge(c); },
    skyline:function(c){ skyGeneric(c, 20, 0x5d7186); }
  },
  johannesburg:{
    bld:function(c, b){ if(b.id !== "house") return; var R = c.R; if(R() < 0.4) box(c.g,b.w*0.7,b.hh*0.55,0.12,MB([0xe8318a,0x37a7e6,0xf2c14e,0x2fa84f,0xe36f47][Math.floor(R()*5)]),b.x,b.hh*0.4,b.z+b.d/2+0.08); shopSign(c, b); },
    props:function(c){ var R = c.R; lights(c);
      along(c, 14, function(x, z, sd, ax){ var r = R(); if(r < 0.3) tree(c, x, z, 1.1, 0x9a6fd0); else if(r < 0.5) stall(c, x, z, [0xe8318a,0xf2c14e,0x37a7e6,0x2fa84f][Math.floor(R()*4)]); }); },
    extras:function(c){ var g = c.g, k;
      [[-60,310,32],[110,315,26],[320,40,30]].forEach(function(d){ cyl(g,d[2]*0.62,d[2],14,16,M(0xdcc070),d[0],7,d[1]); cyl(g,d[2]*0.55,d[2]*0.6,1,16,M(0xc4a85c),d[0],14.4,d[1]); });
      cyl(g,8,8,66,20,M(0xc9c3b6),-94,33,-150); cyl(g,8.4,8.4,5,20,MB(0xe02020),-94,68,-150); box(g,12,3,0.6,MB(0xf4f4f4),-94,70.5,-150);      /* Ponte City */
      cyl(g,0.6,1.2,70,8,M(0xb5b1a6),150,35,-150); cyl(g,2.4,2.4,6,10,M(0xb5b1a6),150,60,-150);                                                    /* Sentech tower */
      [[-150,-48],[-150,-18]].forEach(function(p,i){ cyl(g,10,15,36,20,M(i ? 0xf2c14e : 0xe8631d),p[0],18,p[1]); box(g,16,6,0.4,MB(i ? 0xe02020 : 0x37a7e6),p[0],22,p[1]+12); });   /* Soweto cooling towers */
    },
    skyline:function(c){ skyGeneric(c, 18, 0x6b7487); }
  },
  london:{
    bld:function(c, b){ if(b.id !== "house") return; var R = c.R, g = c.g; [-1,1].forEach(function(s){ if(R() < 0.7){ box(g,0.9,2.2,0.9,M(0x9a4d3b),b.x+s*b.w*0.3,b.hh+1.6,b.z); cyl(g,0.3,0.3,0.6,6,M(0xc47a4a),b.x+s*b.w*0.3,b.hh+3,b.z); } });
      if(R() < 0.35) box(g,b.w*0.6,0.2,1.3,M([0xd7262e,0x2f6a4a,0x1d3b8a][Math.floor(R()*3)]),b.x,3.9,b.z+b.d/2+0.6); shopSign(c, b); },
    props:function(c){ var R = c.R; lights(c);
      along(c, 14, function(x, z, sd, ax){ var r = R(); if(r < 0.22) tree(c, x, z, 1.2, 0x4f8a45); else if(r < 0.36) phoneBox(c, x, z, ax === "x" ? 0 : Math.PI/2); else if(r < 0.44) postBox(c, x, z); });
      [["x",0,-45],["x",0,45],["z",0,-45],["z",0,45],["x",-70,35],["z",70,-35]].forEach(function(p){ zebra(c, p[0], p[1], p[2], true, false); }); },
    extras:function(c){ var g = c.g, R = c.R, st = M(0xb7ad9b), bl = M(0x2f5fa8), k;
      water(g,172,0,56,640,0x3f7f9a);
      [158,186].forEach(function(tx){ box(g,6,26,8,st,tx,13,-60); [[-2.4,-3.2],[2.4,-3.2],[-2.4,3.2],[2.4,3.2]].forEach(function(p){ box(g,1.2,5,1.2,st,tx+p[0],28.5,-60+p[1]); cone(g,1,3,4,M(0x2b4b6a),tx+p[0],32.5,-60+p[1],0.785); }); });
      box(g,90,1,6,M(0x4a4d55),172,6,-60); box(g,28,1.2,4,bl,172,20,-60);
      [[158,-4],[186,4]].forEach(function(p){ bar(g,p[0]+p[1]*0.6,24,-60,p[0]+p[1]*7,6.5,-60,0.35,bl); bar(g,p[0]-p[1]*0.6,24,-60,p[0]-p[1]*7,6.5,-60,0.35,bl); });
      bar(g,158,24,-62,128,6.5,-62,0.35,bl); bar(g,186,24,-62,216,6.5,-62,0.35,bl);
      var cx = 140, cy = 19, rr = 16; var ring = new T.Mesh(new T.TorusGeometry(rr,0.5,6,32), M(0xf2f2f4)); ring.position.set(cx,cy,48); ring.rotation.y = Math.PI/2; g.add(ring);
      for(k = 0; k < 14; k++){ var a = k/14*6.283, py = cy + Math.sin(a)*rr, pz = 48 + Math.cos(a)*rr; bar(g,cx,cy,48,cx,py,pz,0.15,M(0xdfe3e8)); box(g,1.5,1.5,1.5,MB(0x9fd8ff),cx+0.3,py,pz); }
      bar(g,cx-2.2,0,56,cx,cy,48,0.8,M(0xe6e8ec)); bar(g,cx+2.2,0,56,cx,cy,48,0.8,M(0xe6e8ec)); },
    skyline:function(c){ var g = c.g; skyGeneric(c, 14, 0x6b7a8f);
      var sh = cone(g,5.5,64,4,M(0xaecbe0),-150,32,-160,0.785);                                                                                    /* the Shard */
      [[3.2,8],[4.8,10],[5.8,10],[4.8,8],[3.2,6],[0.6,6]].reduce(function(y, s){ cyl(g,s[0]*0.85,s[0],s[1],12,M(0x7fa8b8),-94,y+s[1]/2,-150); return y + s[1]; }, 0);   /* the Gherkin */
      box(g,24,10,16,M(0xd8d2c4),-60,5,-175); cyl(g,6,6,6,14,M(0xd8d2c4),-60,13,-175); dome(g,6.5,M(0x9aa6a0),-60,16,-175); cyl(g,0.2,0.3,5,6,M(0xEDBA3E),-60,25,-175); }
  },
  dubai:{
    bld:function(c, b){ if(b.id !== "house") return; var R = c.R; if(b.hh < 32 && R() < 0.3){ box(c.g,1.7,3.2,1.7,M(0xcfa46b),b.x+b.w*0.25,b.hh+2.3,b.z); box(c.g,1.0,1.4,1.72,MB(0x2a1d12),b.x+b.w*0.25,b.hh+2.6,b.z); } shopSign(c, b); },
    props:function(c){ var R = c.R, g = c.g, k; lights(c);
      along(c, 14, function(x, z, sd, ax){ if(R() < 0.5) palm(c, x, z, 1.0 + R()*0.35); });
      dubaiMetro(c); },
    extras:function(c){ var g = c.g, R = c.R, k; water(g,0,230,640,180,0x2f9ac4);
      cyl(g,16,17,1.2,20,M(0xe3cc92),70,0.6,190); box(g,2.6,74,2.6,M(0xf6f6f2),70,37,190); var sail = cone(g,10,60,3,M(0xf6f6f2),74,31,190,0); sail.scale.z = 0.4; cyl(g,6,6,0.4,14,M(0xf6f6f2),82,28,190);
      box(g,6,44,6,M(0xd4a537),-170,22,-110); box(g,6,44,6,M(0xd4a537),-136,22,-110); box(g,40,6,6,M(0xe0b84a),-153,45,-110); box(g,26,3,5,MB(0x9fd8ff),-153,45,-110);
      box(g,20,8,15,M(0xf0e6cc),-150,4,100); dome(g,7,M(0xe8dcc0),-150,8,100); [-1,1].forEach(function(s){ cyl(g,1,1.3,26,8,M(0xf0e6cc),-150+s*13,13,100); cone(g,1.5,5,8,M(0xe8dcc0),-150+s*13,28.5,100); });
      for(k = 0; k < 6; k++){ var d = blob(g,32,M(0xd6bb7d),(k < 3 ? -1 : 1)*(215 + R()*40),0,-120 + R()*200,0.22); }
      for(k = 0; k < 4; k++){ var dx = -90 + k*50 + R()*20, dz = 150 + R()*18; box(g,9,1.4,2.6,M(0x6b4a2a),dx,0.9,dz); box(g,3,1.8,2.2,M(0x8a6a44),dx-1.5,2.3,dz); } },
    skyline:function(c){ skyGeneric(c, 20, 0x9fb7c9); }
  },
  new_york:{
    bld:function(c, b){ if(b.id !== "house") return; var R = c.R, g = c.g, k;
      if(!c.low && R() < 0.32){ var n = Math.min(5, Math.floor(b.hh/4.5)); for(k = 0; k < n; k++){ var y = 2.4 + k*4.5; box(g,b.w*0.6,0.16,1.3,M(0x15151a),b.x,y,b.z+b.d/2+0.65); if(k < n-1) bar(g,b.x-b.w*0.25,y,b.z+b.d/2+1.2,b.x+b.w*0.25,y+4.5,b.z+b.d/2+1.2,0.12,M(0x15151a)); } }
      if(b.hh > 20 && R() < 0.3){ [[-0.8,-0.8],[0.8,-0.8],[-0.8,0.8],[0.8,0.8]].forEach(function(p){ cyl(g,0.08,0.08,1.4,4,M(0x4a3a2a),b.x+p[0],b.hh+1.4,b.z+p[1]); }); cyl(g,1.6,1.6,2.6,10,M(0x7a5a3a),b.x,b.hh+3.4,b.z); cone(g,1.8,1.1,10,M(0x5a4030),b.x,b.hh+5.3,b.z); }
      shopSign(c, b); },
    props:function(c){ var R = c.R, g = c.g; lights(c);
      along(c, 14, function(x, z, sd, ax){ var r = R(); if(r < 0.16) tree(c, x, z, 0.9, 0x4f8a45); else if(r < 0.3) hydrant(c, x, z); else if(r < 0.42) cartNY(c, x, z); });
      [["x",0,-45],["x",0,45],["z",0,-45],["z",0,45],["x",70,35],["z",-70,-35]].forEach(function(p){ zebra(c, p[0], p[1], p[2], false, false); });
      c.steam = []; [[-20,-6],[24,6],[-45,76]].forEach(function(p){ cyl(g,0.9,1.1,3.4,10,M(0xe8631d),p[0],1.7,p[1]); cyl(g,0.92,1.12,0.5,10,M(0xf4f4f4),p[0],2.2,p[1]); cyl(g,0.92,1.12,0.5,10,M(0xf4f4f4),p[0],1.1,p[1]); var sm = new T.MeshBasicMaterial({color:0xffffff, transparent:true, opacity:0.5}), puffs = [0,1,2].map(function(i){ return blob(g,0.9 + i*0.3,sm,p[0],4+i*1.4,p[1],1); }); c.W.cylinders.push({id:"steam", x:p[0], z:p[1], r:1.2});
        c.anim.ticks.push(function(dt, t){ puffs.forEach(function(m, i){ var q = (t*0.5 + i/3) % 1; m.position.y = 3.6 + q*5; m.scale.setScalar ? m.scale.setScalar(0.6 + q*1.6) : null; m.visible = true; }); }); }); },
    extras:function(c){ var g = c.g, st = M(0x9a8f7e), cb = M(0x3a3a40), k;
      water(g,172,0,56,640,0x2f5f86);
      [152,190].forEach(function(tx){ [-3,3].forEach(function(o){ box(g,2.4,24,3.2,st,tx,12,-60+o); }); box(g,2.8,2,9.6,st,tx,22,-60); box(g,2.6,1.4,9,st,tx,25,-60); });
      box(g,96,0.9,6.4,M(0x4a4d55),171,5,-60);
      var cf = function(xx){ return 8.5 + 15.5*Math.pow((xx-171)/19, 2); }; for(k = 0; k < 8; k++){ var x1 = 152 + (38/8)*k, x2 = 152 + (38/8)*(k+1); [-3.4,3.4].forEach(function(zz){ bar(g,x1,cf(x1),-60+zz,x2,cf(x2),-60+zz,0.3,cb); }); }
      [[-3.4,3.4]].forEach(function(zs){ zs.forEach(function(zz){ bar(g,152,24,-60+zz,124,6,-60+zz,0.3,cb); bar(g,190,24,-60+zz,218,6,-60+zz,0.3,cb); }); });
      water(g,0,235,640,190,0x2f5f86); cyl(g,14,16,2,10,M(0x9a8f7e),-40,1,190); box(g,9,9,9,M(0xb9b4a6),-40,6.5,190); cyl(g,2.2,2.8,12,10,M(0x6fb3a0),-40,15,190); bar(g,-40,20,190,-38,28,190,0.7,M(0x6fb3a0)); blob(g,0.9,MB(0xEDBA3E),-38,29,190); for(k = 0; k < 5; k++) box(g,0.6,2,0.6,M(0x6fb3a0),-40+Math.cos(k*1.25-1.2)*1.9,22,190+Math.sin(k*1.25-1.2)*1.9); },
    skyline:function(c){ var g = c.g; skyGeneric(c, 16, 0x56607a);
      box(g,14,52,14,M(0xb0b8c0),-140,26,-160); box(g,10,12,10,M(0xc8ced6),-140,58,-160); cone(g,4.5,18,8,M(0xd9dde3),-140,73,-160); cyl(g,0.2,0.5,10,6,M(0xd9dde3),-140,87,-160);
      var wt = new T.Mesh(new T.CylinderGeometry(3.4,6.4,98,4), M(0x7f95a8)); wt.position.set(-94,49,-150); wt.rotation.y = 0.785; g.add(wt); cyl(g,0.2,0.4,26,6,M(0xd9dde3),-94,110,-150); }
  },
  tokyo:{
    bld:function(c, b){ if(b.id !== "house") return; var R = c.R, g = c.g; if(b.hh > 10 && R() < 0.5) box(g,0.7,Math.min(6,b.hh*0.4),0.7,MB([0xff3d8b,0xf4f4f4,0xffe14a,0xe02020][Math.floor(R()*4)]),b.x+b.w/2+0.4,b.hh*0.5,b.z+b.d*0.3); if(R() < 0.4) cyl(g,1.1,1.1,1.8,8,M(0x8c98a5),b.x-b.w*0.2,b.hh+1.6,b.z); shopSign(c, b); },
    props:function(c){ var R = c.R, g = c.g; lights(c);
      along(c, 14, function(x, z, sd, ax){ var r = R(); if(r < 0.3) vending(c, x, z, ax === "x" ? (sd > 0 ? Math.PI : 0) : (sd > 0 ? -Math.PI/2 : Math.PI/2)); else if(r < 0.46){ cyl(g,0.25,0.35,3,6,M(0x4a3a30),x,1.5,z); blob(g,2.0,M(0xf6b8cc),x,4.1,z,0.85); blob(g,1.4,M(0xf9cddb),x+0.9,4.7,z+0.4,0.85); post(c, x, z, 0.5); } });
      c.LINES.forEach(function(L){ [-1,1].forEach(function(sd){ var prev = null; for(var t = -98; t <= 100; t += 28){ if(c.LINES.some(function(o){ return Math.abs(t-o) < 9; })) continue;
        [["x",t,L+sd*9.4],["z",L+sd*9.4,t]].forEach(function(q, i){ var px = q[1], pz = q[2]; cyl(g,0.16,0.2,9,6,M(0x6a6256),px,4.5,pz); box(g,i ? 0.2 : 2.2,0.2,i ? 2.2 : 0.2,M(0x3a3a3a),px,8.6,pz); post(c, px, pz, 0.3); }); } }); });
      zebra(c, "x", 0, 70, false, true); zebra(c, "x", 0, -45, false, false); zebra(c, "z", 0, 45, false, false); zebra(c, "z", 70, -35, false, false);
      var tx = -35, tz = 16, red = M(0xd9362e); cyl(g,0.45,0.5,7,8,red,tx-3.6,3.5,tz); cyl(g,0.45,0.5,7,8,red,tx+3.6,3.5,tz); box(g,10.2,0.9,1.0,red,tx,7,tz); box(g,8.4,0.7,0.8,red,tx,5.6,tz); box(g,10.8,0.5,1.2,M(0x15151a),tx,7.7,tz); post(c, tx-3.6, tz, 0.6); post(c, tx+3.6, tz, 0.6);
      for(var k = 0; k < 6; k++){ blob(g,0.55,MB(0xe02020),-47 + k*4.4,6.2,27.2,1.3); box(g,0.05,0.5,0.05,M(0x15151a),-47 + k*4.4,7,27.2); } },
    extras:function(c){ var g = c.g;
      cyl(g,0.4,3.2,40,12,M(0xdfe6ee),145,20,-150); cyl(g,0.3,0.5,30,10,M(0xdfe6ee),145,55,-150); cyl(g,5.2,5.2,2.4,14,M(0xbcd3ea),145,48,-150); cyl(g,3.6,3.6,2,14,M(0xbcd3ea),145,60,-150); cyl(g,0.12,0.5,30,8,M(0xd9dde3),145,82,-150);
      cone(g,70,60,10,M(0x6b7f9a),-60,30,-290,0); cone(g,24,22,10,M(0xf4f6fa),-60,52,-290,0); },
    skyline:function(c){ skyGeneric(c, 22, 0x56607a); }
  }
};

/* ---------- moving traffic ---------- */
function makeLoop(H, ccw, r){
  var c = [[H,-H],[-H,-H],[-H,H],[H,H]]; if(!ccw) c = c.reverse();
  var pts = [], n = c.length, i, k;
  for(i = 0; i < n; i++){
    var p0 = c[(i+n-1)%n], p1 = c[i], p2 = c[(i+1)%n], a = [Math.sign(p1[0]-p0[0]), Math.sign(p1[1]-p0[1])], b = [Math.sign(p2[0]-p1[0]), Math.sign(p2[1]-p1[1])];
    var st0 = [p1[0]-a[0]*r, p1[1]-a[1]*r], en = [p1[0]+b[0]*r, p1[1]+b[1]*r];
    for(k = 0; k <= 6; k++){ var u = k/6, v = 1-u; pts.push([v*v*st0[0] + 2*u*v*p1[0] + u*u*en[0], v*v*st0[1] + 2*u*v*p1[1] + u*u*en[1]]); }
  }
  var cum = [0], len = 0; for(i = 1; i <= pts.length; i++){ var A = pts[i-1], B = pts[i % pts.length]; len += Math.hypot(B[0]-A[0], B[1]-A[1]); cum.push(len); }
  return {pts:pts, cum:cum, len:len};
}
function loopAt(lp, s){
  s = ((s % lp.len) + lp.len) % lp.len; var lo = 0, hi = lp.cum.length - 1, m;
  while(hi - lo > 1){ m = (lo+hi) >> 1; if(lp.cum[m] <= s) lo = m; else hi = m; }
  var A = lp.pts[lo], B = lp.pts[(lo+1) % lp.pts.length], seg = lp.cum[lo+1] - lp.cum[lo] || 1, u = (s - lp.cum[lo])/seg, dx = B[0]-A[0], dz = B[1]-A[1];
  var px = A[0]+dx*u, pz = A[1]+dz*u; return {x:px, z:pz, y:lp.yf ? lp.yf(px, pz) : 0, rot:Math.atan2(-dz, dx), hx:dx/(Math.hypot(dx,dz)||1), hz:dz/(Math.hypot(dx,dz)||1)};
}
function traffic(c, kinds, density){
  var key = c.key, rh = !(key === "london" || key === "johannesburg" || key === "tokyo"), R = c.R, g = c.g, cars = [], vi = 0;
  var loops = [[67, !rh, 3], [73, rh, 3], [115.5, !rh, 4], [120.5, rh, 4]].map(function(d){ return {lp:makeLoop(d[0], d[1], 5.5), n:Math.max(1, Math.round(d[2]*density))}; });
  (c.extraLoops || []).forEach(function(E){ loops.push({lp:E.lp, n:Math.max(1, Math.round(E.n*density))}); });
  var headMat = new T.MeshBasicMaterial({color:0xfff2c0}), tailMat = new T.MeshBasicMaterial({color:0xd01820});
  loops.forEach(function(L){
    for(var i = 0; i < L.n; i++){
      var kind = kinds[(vi++) % kinds.length], grp = new T.Group();
      veh({g:grp, R:R, W:{boxes:[]}}, kind, 0, 0);
      var bb = new T.Box3().setFromObject(grp), len = Math.max(3.2, bb.max.x - bb.min.x);
      [-0.7,0.7].forEach(function(zz){ box(grp,0.14,0.28,0.4,headMat,len/2,0.95,zz); box(grp,0.14,0.28,0.4,tailMat,-len/2,0.95,zz); });
      g.add(grp);
      var vmax = (kind === "bus2" ? 6 : kind === "kei" ? 6.5 : 7 + R()*2.5);
      cars.push({g:grp, lp:L.lp, s:(i + 0.15 + R()*0.5)*L.lp.len/L.n, v:vmax*0.6, vmax:vmax, len:len});
    }
  });
  function place(o){ var p = loopAt(o.lp, o.s); o.g.position.set(p.x, 0.1 + p.y, p.z); o.g.rotation.y = p.rot; o.g.rotation.z = o.lp.yf ? Math.atan2(loopAt(o.lp, o.s + 2).y - p.y, 2) : 0; return p; }
  cars.forEach(place);
  c.anim.ticks.push(function(dt){
    var px = 1e9, pz = 1e9; try{ if(S && S.p){ px = S.p.x; pz = S.p.z; } }catch(e){}
    cars.forEach(function(o){
      var here = loopAt(o.lp, o.s), gap = 1e9, L = o.lp.len;
      cars.forEach(function(q){ if(q === o || q.lp !== o.lp) return; var d = ((q.s - o.s) % L + L) % L - (o.len + q.len)/2 - 1.6; if(d < gap) gap = d; });
      var dx = px - here.x, dz = pz - here.z, along = dx*here.hx + dz*here.hz, side = Math.abs(-dx*here.hz + dz*here.hx);
      if(here.y < 1.5 && along > 0 && along < 18 && side < 2.6) gap = Math.min(gap, along - o.len/2 - 1.3);
      var vt = Math.min(o.vmax, Math.sqrt(Math.max(0, 2*7*(gap - 1))));
      var ahead = loopAt(o.lp, o.s + 7), turn = Math.abs(Math.atan2(Math.sin(ahead.rot - here.rot), Math.cos(ahead.rot - here.rot))); if(turn > 0.15) vt = Math.min(vt, 3.5);
      o.v += Math.max(-(gap < 4 ? 30 : 11)*dt, Math.min(4*dt, vt - o.v)); if(o.v < 0) o.v = 0;
      o.s += o.v*dt; place(o);
    });
  });
  return true;
}
/* ============================ wide maps: outer districts, Lagos bridge, Dubai metro ============================ */
var OUTER = {
  lagos:{xw:-245, xe:245, zn:-146, zs:245, circ:[], rect:[]},
  johannesburg:{xw:-245, xe:245, zn:-245, zs:245, circ:[[-94,-150,13],[150,-150,11]], rect:[[-176,-124,-66,-2]]},
  london:{xw:-245, xe:138, zn:-245, zs:245, circ:[[-150,-160,12],[-94,-150,10]], rect:[[118,146,28,70]]},
  dubai:{xw:-205, xe:205, zn:-245, zs:135, circ:[], rect:[[-184,-124,-124,-96],[-178,-122,70,130]]},
  new_york:{xw:-245, xe:138, zn:-245, zs:135, circ:[[-140,-160,12],[-94,-150,10]], rect:[]},
  tokyo:{xw:-245, xe:245, zn:-245, zs:245, circ:[[145,-150,10]], rect:[]}
};
var BFACE = [[[1,0,0],[[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5],[.5,-.5,.5]]],[[-1,0,0],[[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5],[-.5,-.5,-.5]]],[[0,1,0],[[-.5,.5,-.5],[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5]]],[[0,0,1],[[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5],[-.5,-.5,.5]]],[[0,0,-1],[[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5],[.5,-.5,-.5]]]];
function hex3(c){ return [((c>>16)&255)/255, ((c>>8)&255)/255, (c&255)/255]; }
function newBatch(){ return {P:[], N:[], C:[], I:[], n:0}; }
function bAdd(b, x, y, z, w, hh, d, col, ry){
  var c3 = col == null ? null : hex3(col), cs = ry ? Math.cos(ry) : 1, sn = ry ? Math.sin(ry) : 0;
  BFACE.forEach(function(f){ var nx = f[0][0]*cs + f[0][2]*sn, nz = -f[0][0]*sn + f[0][2]*cs;
    f[1].forEach(function(p){ var lx = p[0]*w, ly = p[1]*hh, lz = p[2]*d; b.P.push(x + lx*cs + lz*sn, y + ly, z - lx*sn + lz*cs); b.N.push(nx, f[0][1], nz); if(c3) b.C.push(c3[0], c3[1], c3[2]); });
    b.I.push(b.n, b.n+1, b.n+2, b.n, b.n+2, b.n+3); b.n += 4; });
}
function bFlush(b, mat, g){
  if(!b.n) return null; var geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(b.P, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(b.N, 3));
  if(b.C.length) geo.setAttribute("color", new T.Float32BufferAttribute(b.C, 3)); geo.setIndex(b.I);
  var m = new T.Mesh(geo, mat); m.frustumCulled = false; g.add(m); return m;
}
function loopFromPts(pts, yf){
  var cum = [0], len = 0, i; for(i = 1; i <= pts.length; i++){ var A = pts[i-1], B = pts[i % pts.length]; len += Math.hypot(B[0]-A[0], B[1]-A[1]); cum.push(len); }
  return {pts:pts, cum:cum, len:len, yf:yf || null};
}
function arcPts(out, cx, cz, ux, uz, vx, vz, off){          /* U-turn: arrives in the lane at +off*v, leaves in the lane at -off*v, bulging along u */
  var r = Math.abs(off), k; for(k = 1; k < 8; k++){ var t = Math.PI/2 - Math.PI*k/8; out.push([cx + ux*r*Math.cos(t) + vx*off*Math.sin(t), cz + uz*r*Math.cos(t) + vz*off*Math.sin(t)]); }
}
function stadium(ax, L, a, b, rh){
  var s = (ax === "x" ? 1 : -1)*(rh ? 3 : -3), pts = [], k, n = Math.max(2, Math.round((b-a)/12));
  function P(t, off){ return ax === "x" ? [t, L + off] : [L + off, t]; }
  for(k = 0; k <= n; k++) pts.push(P(a + (b-a)*k/n, s));
  var vx = ax === "x" ? 0 : 1, vz = ax === "x" ? 1 : 0, ux = ax === "x" ? 1 : 0, uz = ax === "x" ? 0 : 1;
  arcPts(pts, ax === "x" ? b : L, ax === "x" ? L : b, ux, uz, vx, vz, s);
  for(k = 0; k <= n; k++) pts.push(P(b - (b-a)*k/n, -s));
  arcPts(pts, ax === "x" ? a : L, ax === "x" ? L : a, -ux, -uz, vx, vz, -s);
  return loopFromPts(pts);
}
function inAvoid(O, x, z, rad){
  var i; for(i = 0; i < O.circ.length; i++){ var q = O.circ[i]; if(Math.hypot(x-q[0], z-q[1]) < q[2] + rad) return true; }
  for(i = 0; i < O.rect.length; i++){ var r = O.rect[i]; if(x > r[0]-rad && x < r[1]+rad && z > r[2]-rad && z < r[3]+rad) return true; }
  return false;
}
function outerCity(c){
  var key = c.key, cfg = c.cfg, g = c.g, W = c.W, R = c.R, O = OUTER[key], anim = c.anim, i, j, k;
  if(!O) return false;
  var rh = !(key === "london" || key === "johannesburg" || key === "tokyo");
  var BRw = O.xw + 5, BRe = O.xe - 5, BRn = O.zn + 5, BRs = O.zs - 5, base = [-182,-118,-70,0,70,118,182];
  function mkAxis(a, b){ var arr = [a, b]; base.forEach(function(v){ if(v > a + 12 && v < b - 12) arr.push(v); }); return arr.sort(function(p, q){ return p - q; }); }
  var XS = mkAxis(BRw, BRe), ZS = mkAxis(BRn, BRs);
  var solid = newBatch(), mark = newBatch(), win = newBatch(), lampB = newBatch(), segs = [];
  var roadC = cfg.road, slabC = 0xb9bcc2, parkC = 0x5f8f55;
  function widthOf(v, lo, hi){ return (v === lo || v === hi || Math.abs(v) === 118) ? 10 : 12; }
  function addSeg(ax, L, a, b, w){ if(b - a < 6) return; segs.push({ax:ax, L:L, a:a, b:b, w:w}); W.segs.push(ax === "z" ? {ax:L, az:a, bx:L, bz:b, w:w} : {ax:a, az:L, bx:b, bz:L, w:w});
    if(ax === "z") bAdd(solid, L, 0.05, (a+b)/2, w, 0.1, b-a, roadC); else bAdd(solid, (a+b)/2, 0.05, L, b-a, 0.1, w, roadC); }
  XS.forEach(function(X){ var w = widthOf(X, BRw, BRe); if(Math.abs(X) <= 118){ addSeg("z", X, BRn - 5, -125, w); addSeg("z", X, 125, BRs + 5, w); } else addSeg("z", X, BRn - 5, BRs + 5, w); });
  ZS.forEach(function(Z){ var w = widthOf(Z, BRn, BRs); if(Math.abs(Z) <= 118){ addSeg("x", Z, BRw - 5, -125, w); addSeg("x", Z, 125, BRe + 5, w); } else addSeg("x", Z, BRw - 5, BRe + 5, w); });
  function roadAt(ax, L, t){ return segs.some(function(s){ return s.ax === ax && s.L === L && t >= s.a - 0.5 && t <= s.b + 0.5; }); }
  /* road markings: dashed centre lines and zebra crossings */
  segs.forEach(function(s){ var crosses = s.ax === "z" ? ZS : XS, t;
    for(t = s.a + 6; t < s.b - 6; t += 8){ if(crosses.some(function(q){ return Math.abs(t - q) < 11; })) continue;
      if(s.ax === "z") bAdd(mark, s.L, 0.115, t, 0.2, 0.02, 3, 0xf0eee6); else bAdd(mark, t, 0.115, s.L, 3, 0.02, 0.2, 0xf0eee6); } });
  function zebra2(x0, z0, alongX, wRoad){ var n = Math.floor(wRoad/1.7) - 1, q; for(q = 0; q < n; q++){ var o = (q - (n-1)/2)*1.7; if(alongX) bAdd(mark, x0, 0.116, z0 + o, 3.2, 0.02, 0.8, 0xf4f4f4); else bAdd(mark, x0 + o, 0.116, z0, 0.8, 0.02, 3.2, 0xf4f4f4); } }
  XS.forEach(function(X){ ZS.forEach(function(Z){
    if(Math.abs(X) < 118 && Math.abs(Z) < 118) return; if(!roadAt("z", X, Z) || !roadAt("x", Z, X)) return;
    var wx = widthOf(X, BRw, BRe), wz = widthOf(Z, BRn, BRs);
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){ var px = X + d[0]*(wx/2 + 3.2), pz = Z + d[1]*(wz/2 + 3.2); if(d[0]){ if(roadAt("x", Z, px)) zebra2(px, Z, false, wz); } else if(roadAt("z", X, pz)) zebra2(X, pz, true, wx); }); }); });
  /* the central crossings get zebra stripes too */
  [-70, 0, 70].forEach(function(A){ [-70, 0, 70].forEach(function(B){ if(A === 0 && B === 0) return; [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){ var px = A + d[0]*9.4, pz = B + d[1]*9.4; if(Math.abs(px) < 20 && Math.abs(pz) < 20) return; if(d[0]) zebra2(px, B, false, 12); else zebra2(A, pz, true, 12); }); }); });
  /* blocks: buildings, parks, trees and street lamps */
  var palm = key === "lagos" || key === "dubai", crown = key === "tokyo" ? [0xf6b8cc,0xf9cddb,0xe89ab4] : [0x4f8a45,0x3f7a3a,0x5a9a4c,0x6aa65a], nB = 0, nTree = 0, nLamp = 0;
  function tree(x, z){ if(inAvoid(O, x, z, 2)) return; nTree++; W.posts.push({kind:"lamp", x:x, z:z, r:0.5});
    if(palm){ var s = 0.9 + R()*0.35; bAdd(solid, x, 2.7*s, z, 0.5, 5.4*s, 0.5, 0x7a5a3a); for(var f = 0; f < 5; f++){ var a = f/5*6.283 + R(); bAdd(solid, x + Math.cos(a)*1.4*s, 5.5*s, z + Math.sin(a)*1.4*s, 3.2*s, 0.14, 0.9*s, f%2 ? 0x2e8b3a : 0x3aa04a, -a); } }
    else { var t = 0.9 + R()*0.5; bAdd(solid, x, 1.4*t, z, 0.5, 2.8*t, 0.5, 0x5a4030); bAdd(solid, x, 3.9*t, z, 3.2*t, 2.8*t, 3.2*t, crown[(R()*crown.length)|0]); } }
  function lamp(x, z){ nLamp++; W.posts.push({kind:"lamp", x:x, z:z, r:0.35}); bAdd(solid, x, 2.6, z, 0.25, 5.2, 0.25, 0x3a3f4a); bAdd(lampB, x, 5.4, z, 0.8, 0.3, 0.8, null); }
  var BL = [], nPlace = 0;
  for(i = 0; i < XS.length - 1; i++) for(j = 0; j < ZS.length - 1; j++){
    var xa = XS[i], xb = XS[i+1], za = ZS[j], zb = ZS[j+1];
    if(xa >= -118 && xb <= 118 && za >= -118 && zb <= 118) continue;
    var bx0 = xa + 9, bx1 = xb - 9, bz0 = za + 9, bz1 = zb - 9; if(bx1 - bx0 < 14 || bz1 - bz0 < 14) continue;
    BL.push({bx0:bx0, bx1:bx1, bz0:bz0, bz1:bz1, bw:bx1 - bx0, bd:bz1 - bz0, place:null});
  }
  (PLACES[key] || []).forEach(function(pl){ var best = null, bs = 1e9; BL.forEach(function(b2){ if(b2.place || b2.bw < 32 || b2.bd < 32) return; var cx3 = (b2.bx0+b2.bx1)/2, cz3 = (b2.bz0+b2.bz1)/2; if(inAvoid(O, cx3, cz3, 16)) return; var d2 = Math.hypot(cx3 - pl.at[0], cz3 - pl.at[1]); if(d2 < bs){ bs = d2; best = b2; } }); if(best) best.place = pl; });
  BL.forEach(function(blk){
    var bx0 = blk.bx0, bx1 = blk.bx1, bz0 = blk.bz0, bz1 = blk.bz1, bw = blk.bw, bd = blk.bd;
    var cxm = (bx0+bx1)/2, czm = (bz0+bz1)/2, park = !blk.place && R() < 0.14;
    bAdd(solid, cxm, 0.07, czm, bw + 6, 0.14, bd + 6, park ? parkC : (blk.place ? (cfg.plaza || 0xd8d2c4) : slabC));
    nB++;
    var nx = Math.max(1, Math.floor(bw/17)), nz = Math.max(1, Math.floor(bd/17));
    if(!park && !blk.place) for(var u = 0; u < nx; u++) for(var v = 0; v < nz; v++){
      if(R() < 0.12) continue; var cw = bw/nx, cd = bd/nz, wB = Math.max(9, cw - 3 - R()*4), dB = Math.max(9, cd - 3 - R()*4), px = bx0 + cw*(u+0.5), pz = bz0 + cd*(v+0.5);
      if(inAvoid(O, px, pz, Math.max(wB, dB)/2)) continue;
      var dist = Math.max(Math.abs(px), Math.abs(pz)), fz = Math.max(0.45, Math.min(1, 1 - (dist-118)/220)), hh = cfg.hMin*0.8 + R()*(cfg.hMax-cfg.hMin)*0.6*fz, col = cfg.pal[(R()*cfg.pal.length)|0];
      var RKo = c.RK, FRo = window.FWReal, hh2 = hh;
      if(RKo){ var R2 = rng(Math.round(px*17 + pz*29) + 7), st = FRo.styleFor(key, hh, R2), pp = (key === "london" ? 0.55 : key === "lagos" ? 0.45 : key === "johannesburg" ? 0.3 : 0);
        if(hh < 14 && R2() < pp){ var hr = RKo.house({x:px, z:pz, w:wB, d:dB, face:R2() < 0.5 ? 1 : -1, style:key === "london" ? "brick" : "stucco", tint:key === "london" ? FRo.mix(0xffffff, FRo.mute(col, 0.6), 0.35) : FRo.tintFor("stucco", col, key), roofTint:key === "lagos" ? 0x8a4b2f : key === "london" ? 0x4a4f5c : 0xa9553c, roofKind:key === "london" ? "slate" : "tile", seed:Math.round(px*3 + pz*5)}); hh2 = hr.h; }
        else { var rr = RKo.tower({x:px, z:pz, w:wB, d:dB, h:hh, style:st, tint:FRo.tintFor(st, col, key), face:R2() < 0.5 ? 1 : -1, ground:hh < 16 && R2() < 0.6 ? "shop" : "door", setback:key === "new_york" && hh > 40, trim:key === "london" ? 0xe9e4d6 : undefined, seed:Math.round(px*3 + pz*5)}); hh2 = rr.h; }
      } else {
      if(key === "lagos" && hh < 14) { /* low houses get a rusty tin roof */ }
      bAdd(solid, px, hh/2 + 0.14, pz, wB, hh, dB, col); bAdd(solid, px, hh + 0.5, pz, wB + 0.8, 0.7, dB + 0.8, key === "lagos" && hh < 14 ? 0x8a4b2f : (cfg.roofTrim || 0x3a3f4a));
      var nw = Math.min(12, Math.floor(hh/4.5)); for(k = 0; k < nw; k++) bAdd(win, px, 2.9 + k*4.5, pz, wB + 0.12, 1.3, dB + 0.12, null);
      if(R() < 0.55) bAdd(solid, px + (R()-0.5)*wB*0.4, hh + 1.6, pz + (R()-0.5)*dB*0.4, 2 + R()*1.5, 1.8, 2 + R()*1.5, 0x8c98a5);
      if(R() < 0.2) bAdd(solid, px, hh + 2.2, pz, 0.3, 3.6, 0.3, 0x3a3f4a);
      if(R() < 0.4) { bAdd(solid, px, 3.6, pz + dB/2 + 0.7, Math.min(8, wB*0.7), 0.25, 1.4, [0xd7262e,0x2f6a4a,0x1d3b8a,0xe8c200,0xe36f47][(R()*5)|0]); bAdd(solid, px, 1.6, pz + dB/2 + 0.05, 2.2, 3, 0.2, 0x15151a); }
      }
      if(cfg.neon && hh2 > 12 && R() < 0.6) bAdd(mark, px + wB/2 + 0.2, hh2*0.5, pz + dB*0.2, 0.3, Math.min(8, hh2*0.4), 0.8, [0xff3d8b,0x37e6ff,0xffe14a,0x8dff5a][(R()*4)|0]);
      W.boxes.push({id:"house", x:px, z:pz, w:wB, d:dB});
    }
    if(blk.place){ var pl2 = blk.place; try{ PMOD[pl2.model](c, cxm, czm); nPlace++; c.places["trip_place_"+pl2.id] = pl2; W.spots.push({id:"trip_place_"+pl2.id, name:pl2.name.toUpperCase(), x:cxm, z:czm + 12, r:6, interact:true, label:pl2.verb}); }catch(e){ try{ console.warn("fw place", pl2.id, e); }catch(_){} } }
    if(park){ for(k = 0; k < 9; k++) tree(bx0 + 3 + R()*(bw-6), bz0 + 3 + R()*(bd-6)); bAdd(solid, cxm, 0.2, czm, Math.min(bw*0.5, 22), 0.1, Math.min(bd*0.5, 22), 0x8fb86a); }
    var stepT = palm ? 26 : 20, stepL = 34, t0;
    [[bx0-1.2, bz0, 0, 1, bd],[bx1+1.2, bz0, 0, 1, bd],[bx0, bz0-1.2, 1, 0, bw],[bx0, bz1+1.2, 1, 0, bw]].forEach(function(e){
      for(t0 = 9; t0 < e[4] - 9; t0 += stepT){ if(R() < 0.7) tree(e[0] + e[2]*t0, e[1] + e[3]*t0); }
      for(t0 = 16; t0 < e[4] - 12; t0 += stepL) lamp(e[0] + e[2]*t0 + (e[3] ? 0 : 0), e[1] + e[3]*t0); });
  });
  /* city edge: hedges, sea walls, a sandy berm in Dubai */
  var edgeC = 0x2f7a44, seaC = 0xaab2bc, B = {w:O.xw, e:O.xe, n:O.zn, s:O.zs}, h = 1.5;
  function edge(x, z, w, d, col){ bAdd(solid, x, h/2, z, w, h, d, col); }
  var wd = O.xe - O.xw, dd = O.zs - O.zn, cx2 = (O.xe + O.xw)/2, cz2 = (O.zs + O.zn)/2;
  edge(cx2, B.n - 0.6, wd + 2, 1.2, key === "lagos" ? seaC : edgeC); edge(cx2, B.s + 0.6, wd + 2, 1.2, (key === "dubai" || key === "new_york") ? seaC : edgeC);
  edge(B.w - 0.6, cz2, 1.2, dd + 2, key === "dubai" ? 0xd9c08a : edgeC); edge(B.e + 0.6, cz2, 1.2, dd + 2, key === "dubai" ? 0xd9c08a : ((key === "london" || key === "new_york") ? seaC : edgeC));
  /* meshes */
  var lm = new T.MeshLambertMaterial({color:0xffffff, vertexColors:true, flatShading:true, side:T.DoubleSide}), mb = new T.MeshBasicMaterial({color:0xffffff, vertexColors:true, side:T.DoubleSide});
  var winM = new T.MeshBasicMaterial({color:0x9fd8ff, side:T.DoubleSide}), lampM = new T.MeshBasicMaterial({color:0x6a6a62, side:T.DoubleSide});
  bFlush(solid, lm, g); bFlush(mark, mb, g); bFlush(win, winM, g); bFlush(lampB, lampM, g); anim.m2 = {win:winM, lamp:lampM};
  W.bounds = {minX:O.xw + 2, maxX:O.xe - 2, minZ:O.zn + 2, maxZ:O.zs - 2};
  /* extra people on the new streets, and traffic on the new roads */
  c.extraLoops = []; var big = segs.filter(function(s){ return (s.b - s.a) > 110 && ((s.ax === "z" && Math.abs(s.L) <= 118 ? (Math.abs(s.a) > 120 || Math.abs(s.b) > 120) : true)); });
  var pickN = c.low ? 4 : 9; for(k = 0; k < pickN && big.length; k++){ var sg = big.splice((R()*big.length)|0, 1)[0], a2 = sg.a + 18, b2 = sg.b - 18; if(Math.abs(sg.L) <= 118){ if(sg.a < 0 && sg.b < 0) b2 = Math.min(b2, -134); else if(sg.a > 0) a2 = Math.max(a2, 134); } if(b2 - a2 < 50) continue;
    c.extraLoops.push({lp:stadium(sg.ax, sg.L, a2, b2, rh), n:Math.max(1, Math.min(3, Math.floor((b2-a2)/90)))}); }
  var npcPool = segs.filter(function(s){ return s.b - s.a > 60; }); c.outerWalk = [];
  for(k = 0; k < (c.low ? 8 : 20) && npcPool.length; k++){ var sw = npcPool[(R()*npcPool.length)|0]; c.outerWalk.push({axis:sw.ax === "z" ? "z" : "x", off:sw.L + (R() < 0.5 ? -1 : 1)*(sw.w/2 + 2.6), lo:sw.a + 6, hi:sw.b - 6}); }
  c.outerStats = {blocks:nB, trees:nTree, lamps:nLamp, segs:segs.length, verts:solid.n + mark.n + win.n + lampB.n};
  return true;
}

/* ---------- Lagos: the Lekki-Ikoyi Link Bridge, a real cable-stayed bridge over the lagoon (cars only) ---------- */
function bridgeY(zabs){ return zabs <= 124 ? 0 : zabs <= 150 ? 8*(zabs-124)/26 : zabs <= 206 ? 8 : zabs <= 232 ? 8*(1-(zabs-206)/26) : 0; }
function lagosBridge(c){
  var g = c.g, W = c.W, R = c.R, DK = 8, wid = 15, asph = M(0x3b3e46), conc = M(0xd4d7db), cab = M(0xf4f4f4), k, i;
  var th = Math.atan(8/26);
  function ramp(zc, ang){ var r = box(g, wid, 1.2, Math.hypot(26,8), asph, 0, 3.5 + 0.1, zc); r.rotation.x = ang;
    [-1,1].forEach(function(sd){ var p = box(g, 0.5, 1.0, Math.hypot(26,8), conc, sd*(wid/2 - 0.25), 3.5 + 0.8, zc); p.rotation.x = ang; }); }
  ramp(-137, th); ramp(-219, -th);
  box(g, wid, 1.2, 56, asph, 0, DK + 0.1 - 0.6, -178);
  [-1,1].forEach(function(sd){ box(g, 0.5, 1.0, 56, conc, sd*(wid/2 - 0.25), DK + 0.1 + 0.5, -178); });
  box(g, 0.7, 0.9, 56, conc, 0, DK + 0.1 + 0.45, -178);
  for(k = -1; k <= 1; k += 2) { box(g, 0.2, 0.02, 54, MB(0xf4f4f4), k*6.3, DK + 0.72, -178); }
  [-160, -196].forEach(function(z0){ [-1,1].forEach(function(sd){ cyl(g, 1.3, 1.5, DK - 0.5, 10, conc, sd*5, (DK-0.5)/2, z0); box(g, 3.2, 0.9, 3, conc, sd*5, DK - 0.9, z0); }); });
  [-1,1].forEach(function(sd){ cyl(g, 1.1, 1.3, 2.9, 10, conc, sd*5.5, 1.45 + 0.4, -131.5); W.posts.push({kind:"lamp", x:sd*5.5, z:-131.5, r:1.3}); });
  W.boxes.push({id:"bridge", x:0, z:-128, w:wid + 1, d:8});
  /* the single tall pylon and its cable fans */
  var pz = -178; box(g, 4.2, 30, 4.2, conc, 0, 15, pz); box(g, 3.2, 22, 3.2, conc, 0, 40, pz); box(g, 2.2, 14, 2.2, conc, 0, 58, pz); box(g, 0.5, 8, 0.5, MB(0xe02020), 0, 69, pz);
  box(g, 0.4, 60, 0.4, MB(0xe8318a), 2.3, 31, pz); box(g, 0.4, 60, 0.4, MB(0x37e6ff), -2.3, 31, pz);
  for(i = 0; i < 8; i++) [-1,1].forEach(function(sz){ [-1,1].forEach(function(sx){ bar(g, sx*0.8, 62 - i*3.6, pz, sx*(wid/2 - 0.6), DK + 1.0, pz + sz*(7 + i*6.2), 0.16, cab); }); });
  /* lamps along the deck */
  for(i = 0; i < 9; i++) [-1,1].forEach(function(sd){ var z0 = -152 - i*6.4; cyl(g, 0.12, 0.16, 5.4, 6, M(0x3a3f4a), sd*6.9, DK + 3, z0); box(g, 0.8, 0.3, 0.8, c.anim.lampMat, sd*6.9, DK + 5.8, z0); });
  /* cars: one lane each way, U-turn at both ends, driving up and down the ramps */
  var pts = [], zz, o = 3.8; for(zz = 128; zz <= 238; zz += 5) pts.push([o, -zz]); arcPts(pts, 0, -238, 0, -1, 1, 0, o);
  for(zz = 238; zz >= 128; zz -= 5) pts.push([-o, -zz]); arcPts(pts, 0, -128, 0, 1, 1, 0, -o);
  c.extraLoops = c.extraLoops || []; c.extraLoops.push({lp:loopFromPts(pts, function(x, z){ return bridgeY(-z); }), n:c.low ? 3 : 6, bridge:true});
  for(i = 0; i < 24; i++){ var fx = -228 + i*19.5 + R()*5; if(Math.abs(fx) < 18) continue; var fh = 14 + R()*34, fw = 12 + R()*7, fc = c.cfg.pal[(R()*c.cfg.pal.length)|0], fzz = -232 - R()*6;
    if(c.RK){ var fst = window.FWReal.styleFor("lagos", fh, R); c.RK.tower({x:fx, z:fzz, w:fw, d:12, h:fh, style:fst, tint:window.FWReal.tintFor(fst, fc, "lagos"), face:1, ground:"none", seed:i*31 + 5}); } else { box(g, fw, fh, 12, M(fc), fx, fh/2, fzz); for(k = 0; k < Math.min(8, Math.floor(fh/4.5)); k++) box(g, fw + 0.12, 1.3, 12.12, c.anim.winMat, fx, 2.8 + k*4.5, fzz); } }
}
/* ---------- Dubai Metro: a driverless train that shuttles between two stations on a proper elevated track ---------- */
function dubaiMetro(c){
  var g = c.g, ZZ = 70, Y = 10, X0 = -200, X1 = 200, len = X1 - X0, conc = M(0xc8cdd4), k;
  box(g, len, 1.0, 4.6, conc, 0, Y, ZZ); box(g, len, 0.3, 4.8, MB(0xd7262e), 0, Y - 0.6, ZZ);
  [-1,1].forEach(function(sd){ box(g, len, 0.9, 0.3, M(0xe6e9ee), 0, Y + 0.95, ZZ + sd*2.2); box(g, len, 0.16, 0.2, M(0x2a2d33), 0, Y + 0.58, ZZ + sd*0.75); });
  [X0 + 0.6, X1 - 0.6].forEach(function(x){ box(g, 1.2, 2.4, 4.6, M(0xd7262e), x, Y + 1.7, ZZ); });
  var roads = [-182, -118, -70, 0, 70, 118, 182];
  function pillar(x){ box(g, 1.6, Y - 0.5, 1.6, conc, x, (Y - 0.5)/2, ZZ); box(g, 3.4, 0.8, 5, conc, x, Y - 0.9, ZZ); post(c, x, ZZ, 1.3); }
  for(k = -190; k <= 190; k += 30){ if(roads.some(function(r){ return Math.abs(k - r) < 10; })) continue; pillar(k); } pillar(X0 + 3); pillar(X1 - 3);
  [-150, 150].forEach(function(sx){
    box(g, 34, 1.0, 9, M(0xdfe3e8), sx, Y, ZZ); box(g, 34, 0.4, 10.4, M(0xd7262e), sx, Y + 5.6, ZZ);
    [-15, 15].forEach(function(ox){ [-4.2, 4.2].forEach(function(oz){ box(g, 0.4, 5.2, 0.4, M(0x3a3f4a), sx + ox, Y + 3, ZZ + oz); }); });
    box(g, 22, 1.4, 0.1, MB(0x101014), sx, Y + 4.2, ZZ + 4.4); pillar(sx - 9); pillar(sx + 9); });
  var tr = new T.Group(); [[-7.2, 0xd7262e],[0, 0xdfe3e8],[7.2, 0xd7262e]].forEach(function(o){ box(tr, 6.6, 2.4, 2.8, M(o[1]), o[0], Y + 1.7, 0); box(tr, 5.8, 0.7, 2.84, MB(0x1d2a38), o[0], Y + 2.2, 0); });
  [-10.6, 10.6].forEach(function(x){ box(tr, 0.2, 0.5, 1.8, MB(0xfff2c0), x, Y + 1.3, 0); }); tr.position.z = ZZ; g.add(tr);
  var DW = 6, TR = 26, CY = 2*(DW + TR);
  c.anim.ticks.push(function(dt, t){ var q = t % CY, x, dir;
    function ease(u){ return u*u*(3 - 2*u); }
    if(q < DW){ x = -150; dir = 1; } else if(q < DW + TR){ x = -150 + 300*ease((q - DW)/TR); dir = 1; } else if(q < 2*DW + TR){ x = 150; dir = -1; } else { x = 150 - 300*ease((q - 2*DW - TR)/TR); dir = -1; }
    tr.position.x = x; tr.rotation.y = dir > 0 ? 0 : Math.PI; });
}

/* ============================ places to visit in every country + a travel passport ============================ */
var PLACES = {
  lagos:[
    {id:"lekki", name:"Lekki Conservation Centre", kind:"park", model:"canopy", at:[150,150], verb:"WALK THE CANOPY", facts:["A protected nature reserve right next to the city, home to monkeys, crocodiles, tortoises and many birds.","Its canopy walkway is one of the longest in Africa, about 400 metres of rope bridge above the trees.","Stay on the boardwalk and never feed the monkeys."]},
    {id:"nike", name:"Nike Art Gallery", kind:"sight", model:"museum", at:[-150,150], verb:"VISIT THE GALLERY", facts:["Nike Art Gallery in Lekki was founded by the artist Nike Davies-Okundaye.","It is one of the largest galleries in West Africa, with thousands of artworks.","Look out for adire, a colourful Yoruba cloth-dyeing tradition."]},
    {id:"tarkwa", name:"Tarkwa Bay Beach", kind:"beach", model:"beach", at:[35,211], verb:"RELAX ON THE BEACH", facts:["Tarkwa Bay is a sheltered beach on an island in Lagos harbour. You get there by boat.","It is popular for swimming, picnics and learning to surf.","Sea walls keep the water calm."]},
    {id:"balogun", name:"Balogun Market", kind:"market", model:"market", at:[-94,94], verb:"BROWSE THE MARKET", facts:["Balogun is one of the busiest markets on Lagos Island.","It is famous for fabrics such as Ankara prints and Aso Oke.","Bargaining is part of the fun. Smile and start low!"]},
    {id:"freedom", name:"Freedom Park", kind:"sight", model:"stage", at:[94,94], verb:"SEE THE STAGE", facts:["Freedom Park on Lagos Island was built on the site of an old colonial prison.","Today it hosts live music, poetry nights, art and food.","It is a favourite weekend spot for locals."]},
    {id:"theatre", name:"National Theatre", kind:"sight", model:"dome", at:[-35,211], verb:"VISIT THE THEATRE", facts:["The National Theatre in Lagos opened in 1976.","Its shape looks like a giant military cap, one of the most recognisable buildings in Nigeria.","It has hosted film, music and stage shows for decades."]},
    {id:"suya", name:"Suya Spot", kind:"food", model:"foodtruck", at:[35,150], verb:"ORDER FOOD", facts:["Suya is thin strips of beef grilled over fire and rolled in a spicy peanut mix called yaji.","Evenings are the best time: smoky grills line the streets."], menu:[["Suya","Grilled beef skewers with onions and tomatoes. Spicy!"],["Jollof rice","Smoky tomato rice, the pride of West Africa."],["Puff puff","Soft, sweet fried dough balls."],["Chin chin","Crunchy little fried pastry bites."]]}
  ],
  johannesburg:[
    {id:"consthill", name:"Constitution Hill", kind:"sight", model:"hall", at:[-150,150], verb:"VISIT CONSTITUTION HILL", facts:["Constitution Hill is home to South Africa's Constitutional Court.","The site was once a fort and a prison. Today it tells the story of the country's road to democracy.","Some bricks from the old prison were reused to build the court."]},
    {id:"apartheid", name:"Apartheid Museum", kind:"sight", model:"museum", at:[150,150], verb:"VISIT THE MUSEUM", facts:["The Apartheid Museum tells the story of apartheid and how South Africa moved towards freedom.","It is a serious, moving place and many visitors spend hours there.","It opened in 2001."]},
    {id:"maboneng", name:"Maboneng Precinct", kind:"sight", model:"street", at:[-211,-35], verb:"WALK THE STREET", facts:["Maboneng means 'place of light' in Sesotho.","It is an arts district full of galleries, cafes and markets.","Look up: many walls are covered in huge murals."]},
    {id:"vilakazi", name:"Vilakazi Street", kind:"sight", model:"street", at:[211,-35], verb:"WALK THE STREET", facts:["Vilakazi Street in Soweto was home to two Nobel Peace Prize winners: Nelson Mandela and Desmond Tutu.","It is lined with cafes, music and craft stalls.","Soweto's name comes from South Western Townships."]},
    {id:"goldreef", name:"Gold Reef City", kind:"sight", model:"ferris", at:[94,211], verb:"VISIT THE THEME PARK", facts:["Gold Reef City is a theme park built around an old gold mine.","Johannesburg grew up after gold was found nearby in 1886.","You can even go underground to see how gold was mined."]},
    {id:"neighbour", name:"Neighbourgoods Market", kind:"food", model:"market", at:[-35,-211], verb:"ORDER FOOD", facts:["A Saturday market in Braamfontein full of street food and local goods.","Many stalls serve food from all over South Africa."], menu:[["Boerewors roll","Grilled South African sausage in a soft roll."],["Bunny chow","Curry served inside a hollowed-out loaf of bread."],["Koeksister","A sticky, syrupy twisted doughnut."],["Biltong","Dried, seasoned meat. Chewy and tasty."]]},
    {id:"zoolake", name:"Zoo Lake", kind:"park", model:"lake", at:[35,-150], verb:"RELAX AT THE LAKE", facts:["Zoo Lake is a park with a lake in northern Johannesburg.","Families come for picnics and to row boats on the water.","It is a calm green corner of a busy city."]}
  ],
  london:[
    {id:"palace", name:"Buckingham Palace", kind:"sight", model:"palace", at:[-150,150], verb:"VISIT THE PALACE", facts:["Buckingham Palace is the King's London home and office.","The Changing of the Guard is a famous ceremony outside, with red coats and tall fur hats.","It has 775 rooms."]},
    {id:"trafalgar", name:"Trafalgar Square", kind:"sight", model:"column", at:[94,150], verb:"SEE NELSON'S COLUMN", facts:["Nelson's Column in the middle stands about 52 metres tall.","Four giant bronze lions guard its base.","The square is a place for concerts, rallies and celebrations."]},
    {id:"bmuseum", name:"British Museum", kind:"sight", model:"museum", at:[-35,150], verb:"VISIT THE MUSEUM", facts:["The British Museum opened in 1759 and is free to enter.","It holds the Rosetta Stone, the key that helped decode Egyptian hieroglyphs.","More than eight million objects belong to its collection."]},
    {id:"hyde", name:"Hyde Park", kind:"park", model:"lake", at:[-211,-35], verb:"RELAX IN THE PARK", facts:["Hyde Park is one of the largest royal parks in London.","It has a lake called the Serpentine where you can swim or pedal a boat.","At Speakers' Corner anyone can stand up and share their views."]},
    {id:"borough", name:"Borough Market", kind:"food", model:"market", at:[35,211], verb:"ORDER FOOD", facts:["Borough Market near London Bridge has sold food for centuries.","Stalls offer cheeses, pies, pastries and street food from around the world."], menu:[["Fish and chips","Crispy battered fish with thick chips and mushy peas."],["Sticky toffee pudding","Warm sponge with toffee sauce."],["Scotch egg","A boiled egg wrapped in sausage meat and breadcrumbs."],["Cream tea","Scones with jam and cream, plus a pot of tea."]]},
    {id:"covent", name:"Covent Garden", kind:"sight", model:"square", at:[-35,-211], verb:"WATCH THE PERFORMERS", facts:["Covent Garden is known for its market hall and street performers.","Buskers there have to audition for a spot in the piazza.","Theatres and the Royal Opera House are close by."]},
    {id:"wembley", name:"Wembley Stadium", kind:"sight", model:"arch", at:[-150,-211], verb:"VISIT THE STADIUM", facts:["Wembley Stadium is famous for its giant arch, about 133 metres high.","It can hold 90,000 people.","Wrestling fans: SummerSlam 1992 was held here, in front of more than 80,000 fans."]}
  ],
  dubai:[
    {id:"fountain", name:"Dubai Fountain", kind:"sight", model:"fountain", at:[-35,-150], verb:"WATCH THE FOUNTAIN", facts:["The Dubai Fountain is one of the world's largest choreographed fountains, beside the Burj Khalifa.","Its jets shoot water very high in time to music.","Shows run in the evenings."]},
    {id:"skidubai", name:"Ski Dubai", kind:"sight", model:"ski", at:[150,-35], verb:"VISIT THE SNOW SLOPE", facts:["Ski Dubai is an indoor ski slope inside the Mall of the Emirates.","Real snow is kept frozen while it is boiling hot outside.","You can even spot penguins there."]},
    {id:"jumeirah", name:"Jumeirah Beach", kind:"beach", model:"beach", at:[94,-211], verb:"RELAX ON THE BEACH", facts:["Jumeirah Beach is a long, sandy stretch along the Gulf.","From some spots you can see the sail-shaped Burj Al Arab hotel.","Evening swims are popular when the sun is less hot."]},
    {id:"goldsouk", name:"Gold Souk", kind:"market", model:"market", at:[-150,-35], verb:"BROWSE THE SOUK", facts:["The Gold Souk in Deira is a market with hundreds of jewellery shops.","Windows glitter with gold necklaces and bracelets.","Haggling is a normal part of shopping in a souk."]},
    {id:"creek", name:"Dubai Creek", kind:"sight", model:"creek", at:[150,35], verb:"SEE THE CREEK", facts:["Dubai Creek is a natural saltwater inlet that divides the old city.","Traditional wooden boats called abras carry people across for a few dirhams.","Old Dubai grew up around this waterway as a trading port."]},
    {id:"safari", name:"Desert Camp", kind:"park", model:"camp", at:[-94,-211], verb:"VISIT THE CAMP", facts:["Desert safaris take visitors into the dunes for sunset and stargazing.","Camels have wide padded feet that help them walk on sand.","Evenings often include Arabic coffee and dates."]},
    {id:"shawarma", name:"Shawarma Stand", kind:"food", model:"foodtruck", at:[35,-211], verb:"ORDER FOOD", facts:["Shawarma is meat slow-roasted on a spit, sliced thin and wrapped in warm bread.","Street stands stay busy late into the night."], menu:[["Chicken shawarma","Roasted chicken in warm bread with garlic sauce."],["Falafel","Crispy chickpea balls with tahini."],["Luqaimat","Sweet dumplings drizzled with date syrup."],["Karak chai","Strong, creamy tea with cardamom."]]}
  ],
  new_york:[
    {id:"timessq", name:"Times Square", kind:"sight", model:"square", at:[-211,-35], verb:"SEE THE LIGHTS", facts:["Times Square is called the Crossroads of the World for its giant glowing screens.","The New Year's Eve ball drop has been a tradition since 1907.","Millions of people walk through every year."]},
    {id:"central", name:"Central Park", kind:"park", model:"lake", at:[-150,35], verb:"RELAX IN THE PARK", facts:["Central Park covers about 843 acres in the middle of Manhattan.","It has lakes, a zoo, a carousel and Bethesda Fountain.","It was designed by Frederick Law Olmsted and Calvert Vaux."]},
    {id:"msg", name:"Madison Square Garden", kind:"sight", model:"dome", at:[94,-211], verb:"VISIT THE ARENA", facts:["Madison Square Garden is nicknamed The World's Most Famous Arena.","It hosts basketball, hockey, concerts and a lot of pro wrestling.","Wrestling fans call it the Mecca of the sport."]},
    {id:"gct", name:"Grand Central Terminal", kind:"sight", model:"station", at:[-35,-150], verb:"VISIT THE STATION", facts:["Grand Central Terminal opened in 1913.","Look up at the main hall's ceiling, painted with the stars.","It has 44 platforms, more than any other railway station in the world."]},
    {id:"slice", name:"Slice Shop", kind:"food", model:"foodtruck", at:[35,-211], verb:"ORDER FOOD", facts:["New York pizza is sold by the wide, foldable slice.","Street carts sell hot dogs, pretzels and more on almost every corner."], menu:[["Cheese slice","A wide, foldable New York slice."],["Hot dog","A classic street-cart dog with mustard."],["Bagel with cream cheese","Chewy and fresh."],["Soft pretzel","Warm and salty from a street cart."]]},
    {id:"highline", name:"The High Line", kind:"park", model:"canopy", at:[-211,94], verb:"WALK THE HIGH LINE", facts:["The High Line is a park built on an old elevated freight railway.","It runs through Manhattan's west side with gardens, benches and art.","Walking it gives you a different view of the streets below."]},
    {id:"rockefeller", name:"Rockefeller Center", kind:"sight", model:"tower", at:[-150,-35], verb:"VISIT THE CENTER", facts:["Rockefeller Center is famous for its giant Christmas tree each winter.","The ice rink below the tree opens for the season.","The Top of the Rock gives a great view of the city."]}
  ],
  tokyo:[
    {id:"sensoji", name:"Senso-ji Temple", kind:"sight", model:"temple", at:[-150,150], verb:"VISIT THE TEMPLE", facts:["Senso-ji in Asakusa is Tokyo's oldest temple.","A giant red lantern hangs from Kaminarimon, the Thunder Gate.","Shake an omikuji box to read your fortune."]},
    {id:"shibuya", name:"Shibuya Crossing", kind:"sight", model:"crossing", at:[150,150], verb:"CROSS THE CROSSING", facts:["Shibuya Crossing is one of the busiest pedestrian crossings in the world.","All the lights turn red at once and people cross in every direction.","Nearby stands a statue of Hachiko, a dog who waited faithfully for his owner."]},
    {id:"meiji", name:"Meiji Shrine", kind:"sight", model:"shrine", at:[-211,-35], verb:"VISIT THE SHRINE", facts:["Meiji Shrine sits in a calm forest in the middle of Tokyo.","You walk under huge wooden torii gates to reach it.","Millions of people visit around New Year."]},
    {id:"tsukiji", name:"Tsukiji Outer Market", kind:"food", model:"market", at:[-35,211], verb:"ORDER FOOD", facts:["Tsukiji Outer Market is a maze of food stalls near the old fish market.","Everything is fresh and made in front of you."], menu:[["Sushi","Fresh fish on pressed rice."],["Tamagoyaki","Sweet rolled omelette on a stick."],["Taiyaki","A fish-shaped cake filled with red bean."],["Ramen","Hot noodle soup with rich broth."]]},
    {id:"akiba", name:"Akihabara", kind:"sight", model:"arcade", at:[211,-35], verb:"EXPLORE THE ARCADES", facts:["Akihabara is Tokyo's electric town for games, anime and electronics.","Arcades have floors full of claw machines and rhythm games.","Stores sell figures, trading cards and retro games."]},
    {id:"kokugikan", name:"Ryogoku Kokugikan", kind:"sight", model:"hall", at:[150,-211], verb:"VISIT THE SUMO HALL", facts:["Ryogoku Kokugikan is Tokyo's sumo arena.","Grand sumo tournaments are held here three times a year.","The hall also hosts pro wrestling shows."]},
    {id:"tokyodome", name:"Tokyo Dome", kind:"sight", model:"dome", at:[-94,-211], verb:"VISIT THE DOME", facts:["Tokyo Dome is nicknamed the Big Egg for its white roof.","Its roof is held up by air pressure.","New Japan Pro-Wrestling holds Wrestle Kingdom here every January."]}
  ]
};
function pSolid(c, x, z, w, d){ c.W.boxes.push({id:"place", x:x, z:z, w:w, d:d}); }
var PMOD = {
  dome:function(c, x, z){ var g = c.g; cyl(g,15,16,8,28,M(0xcfd3da),x,4,z); cyl(g,15.6,15.6,1.1,28,MB(0xE01B32),x,6.2,z); dome(g,15,M(0xeceff3),x,8,z); c.W.cylinders.push({id:"place", x:x, z:z, r:16.5}); },
  arch:function(c, x, z){ var g = c.g, k; cyl(g,15,16,6,24,M(0xdfe3e8),x,3,z); cyl(g,12,12,0.6,24,M(0x4f8a45),x,6.2,z); for(k = 0; k < 12; k++){ var u1 = -1 + k/6, u2 = -1 + (k+1)/6; bar(g,x+u1*17,30*(1-u1*u1)+4,z,x+u2*17,30*(1-u2*u2)+4,z,1.1,M(0xf4f4f4)); } c.W.cylinders.push({id:"place", x:x, z:z, r:16.5}); },
  museum:function(c, x, z){ var g = c.g, k; box(g,32,2,18,M(0xd8d2c4),x,1,z); if(c.RK) c.RK.tower({x:x, z:z-1, w:28, d:14, h:10.8, y:2, style:"stone", tint:0xf0ead8, face:1, ground:"none", clutter:false, seed:21}); else box(g,28,9,14,M(0xe6dfcf),x,6.5,z-1); for(k = 0; k < 8; k++) cyl(g,0.8,0.9,9,10,M(0xf1ece0),x-12.2+k*3.5,6.5,z+7.6); cone(g,17,5,4,M(0xcfc6b2),x,13.2,z-1,0.785).scale.z = 0.55; pSolid(c, x, z, 32, 18); },
  palace:function(c, x, z){ var g = c.g, k; if(c.RK) c.RK.tower({x:x, z:z-2, w:34, d:12, h:10.8, style:"stone", tint:0xeee4cc, face:1, ground:"door", seed:22}); else box(g,34,11,12,M(0xdcd2bc),x,5.5,z-2); [-1,1].forEach(function(sd){ if(c.RK) c.RK.tower({x:x+sd*14, z:z-2, w:7, d:9, h:14.4, style:"stone", tint:0xe2d8c0, face:1, ground:"none", clutter:false, seed:23 + sd}); else box(g,7,14,9,M(0xcfc5ad),x+sd*14,7,z-2); cone(g,5,4,4,M(0x4a5568),x+sd*14,16,z-2,0.785); }); box(g,5,3,0.3,MB(0xd7262e),x,13.2,z+4.1); for(k = -7; k <= 7; k++) box(g,0.2,2.6,0.2,M(0x15151a),x+k*2.2,1.3,z+8); pSolid(c, x, z-1, 34, 12); },
  temple:function(c, x, z){ var g = c.g, red = M(0xd9362e); box(g,18,6,12,red,x,3,z-3); cone(g,14,5,4,M(0x3a3f4a),x,8.5,z-3,0.785).scale.z = 0.8; [-6,6].forEach(function(o){ cyl(g,0.7,0.8,7,10,red,x+o,3.5,z+7); }); box(g,16,1.1,1.6,red,x,7.5,z+7); box(g,18,0.5,2.2,M(0x15151a),x,8.4,z+7); blob(g,1.5,MB(0xe02020),x,4.6,z+7,1.4); pSolid(c, x, z-3, 18, 12); },
  shrine:function(c, x, z){ var g = c.g, k, red = M(0xd9362e); [-3.5,3.5].forEach(function(o){ cyl(g,0.45,0.5,8,10,red,x+o,4,z+6); }); box(g,10,0.7,0.9,red,x,7.6,z+6); box(g,11.4,0.5,1.2,M(0x15151a),x,8.4,z+6); box(g,10,4,8,M(0xb98c5a),x,2.2,z-4); cone(g,8,3,4,M(0x4a6a4a),x,5.7,z-4,0.785); for(k = 0; k < 8; k++){ var a = k/8*6.283; tree(c, x+Math.cos(a)*14, z-2+Math.sin(a)*12, 1.3, 0x3f7a3a); } pSolid(c, x, z-4, 10, 8); },
  column:function(c, x, z){ var g = c.g; box(g,8,2,8,M(0xcfc6b2),x,1,z); box(g,2.4,30,2.4,M(0xb7ad9b),x,17,z); box(g,3.4,1.2,3.4,M(0xa89e8b),x,32.4,z); [[-4.4,-4.4],[4.4,-4.4],[-4.4,4.4],[4.4,4.4]].forEach(function(p){ box(g,2.4,1.4,3.4,M(0x6b5a3a),x+p[0],1.7,z+p[1]); }); cyl(g,10,10,0.7,20,M(0x4fc3f7),x,0.5,z+13); c.W.cylinders.push({id:"place", x:x, z:z, r:5}); },
  square:function(c, x, z){ var g = c.g, k, cols = [0xff3d8b,0x37e6ff,0xffe14a,0x8dff5a,0xe02020]; [[-12,-8],[12,-8],[-12,8],[12,8]].forEach(function(p, i){ if(c.RK) c.RK.tower({x:x+p[0], z:z+p[1], w:9, d:9, h:20+i*4, style:"office", tint:0x8a93a0, face:p[1] < 0 ? 1 : -1, ground:"none", clutter:false, seed:70 + i}); else box(g,9,20+i*4,9,M(0x3b4654),x+p[0],10+i*2,z+p[1]); for(k = 0; k < 4; k++) box(g,7.6,3,0.3,MB(cols[(i+k)%5]),x+p[0],5+k*4.2,z+p[1]+(p[1] < 0 ? 4.7 : -4.7)); c.W.boxes.push({id:"place", x:x+p[0], z:z+p[1], w:9, d:9}); }); box(g,10,0.5,6,M(0xd7262e),x,0.5,z+11); },
  fountain:function(c, x, z){ var g = c.g, jets = [], k; cyl(g,15,15.6,1.1,30,M(0xb9c3cf),x,0.6,z); cyl(g,14,14,0.2,30,MB(0x4fc3f7),x,1.2,z); for(k = 0; k < 9; k++){ var a = k/9*6.283, r = k ? 9 : 0; jets.push(cyl(g,0.3,0.45,1,6,MB(0xdff6ff),x+Math.cos(a)*r,2,z+Math.sin(a)*r)); } c.anim.ticks.push(function(dt, t){ jets.forEach(function(j, i){ var hh = 4 + 6*(0.5 + 0.5*Math.sin(t*1.7 + i*0.9)); j.scale.y = hh; j.position.y = 1.2 + hh/2; }); }); c.W.cylinders.push({id:"place", x:x, z:z, r:15.6}); },
  beach:function(c, x, z){ var g = c.g, k; box(g,36,0.3,32,M(0xf0dca0),x,0.2,z); box(g,36,0.2,12,MB(0x2f9ac4),x,0.32,z-10); for(k = 0; k < 5; k++){ var ux = x - 13 + k*6.5, uz = z + 4 + (k%2)*5; cyl(g,0.08,0.08,3,5,M(0xf4f4f4),ux,1.7,uz); var um = cone(g,2.2,0.9,10,M([0xe8318a,0xf2c14e,0x37a7e6,0xe36f47,0x2fa84f][k]),ux,3.3,uz); } palm(c, x-16, z+10, 1.0); palm(c, x+16, z+8, 1.1); },
  park:function(c, x, z){ var g = c.g, k; box(g,36,0.2,34,M(0x6fa85a),x,0.2,z); for(k = 0; k < 9; k++) tree(c, x-14+(k%3)*14, z-13+Math.floor(k/3)*13, 1.2, 0x4f8a45); },
  lake:function(c, x, z){ var g = c.g, k; box(g,36,0.2,34,M(0x6fa85a),x,0.2,z); cyl(g,11,11,0.15,24,MB(0x4f9fc4),x,0.34,z-2); for(k = 0; k < 8; k++){ var a = k/8*6.283; tree(c, x+Math.cos(a)*15, z-2+Math.sin(a)*14, 1.2, 0x4f8a45); } box(g,4,0.4,1.6,M(0x8a6a44),x+6,0.5,z+11); },
  canopy:function(c, x, z){ var g = c.g, k; box(g,36,0.2,34,M(0x5f9a4f),x,0.2,z); for(k = 0; k < 8; k++){ tree(c, x-15+(k%4)*10, z-12+Math.floor(k/4)*24, 1.5, 0x3f7a3a); } box(g,32,0.4,2.4,M(0x8a6a44),x,5,z); for(k = -3; k <= 3; k++){ cyl(g,0.2,0.2,5,6,M(0x5a4030),x+k*5,2.5,z-1.1); cyl(g,0.2,0.2,5,6,M(0x5a4030),x+k*5,2.5,z+1.1); } box(g,32,0.1,0.1,M(0xe0c050),x,6,z-1.2); box(g,32,0.1,0.1,M(0xe0c050),x,6,z+1.2); },
  market:function(c, x, z){ var k, cols = [0xe8318a,0xf2c14e,0x37a7e6,0xe36f47,0x2fa84f,0x9c6fd0]; for(k = 0; k < 8; k++) stall(c, x-14+(k%4)*9.3, z-6+Math.floor(k/4)*12, cols[k%6]); box(c.g,34,0.15,26,M(0xc9b48a),x,0.2,z); },
  foodtruck:function(c, x, z){ var g = c.g, k; box(g,7,3.2,3.2,M(0xf2c14e),x,2.1,z-2); box(g,2.4,2,3.1,M(0xf2c14e),x+4,1.6,z-2); box(g,5,0.9,0.1,MB(0xfff6c8),x-0.5,2.6,z-0.35); box(g,5.6,0.3,1.3,M(0xe02020),x-0.5,3.9,z+0.2); [-2.6,2.6].forEach(function(o){ cyl(g,0.7,0.7,0.5,10,M(0x15151a),x+o,0.7,z-0.3).rotation.x = Math.PI/2; }); for(k = 0; k < 3; k++){ cyl(g,1.1,1.1,0.12,10,M(0xf4f4f4),x-6+k*5,1.6,z+6); cyl(g,0.12,0.12,1.5,6,M(0x3a3f4a),x-6+k*5,0.8,z+6); } for(k = 0; k < 8; k++) blob(g,0.28,MB(k%2 ? 0xffd27a : 0xff8a5a),x-8+k*2.3,6,z+3,1); pSolid(c, x+0.5, z-2, 10, 3.4); },
  ferris:function(c, x, z){ var g = c.g, k, rr = 14, r = new T.Mesh(new T.TorusGeometry(rr,0.4,6,30), M(0xf2f2f4)); r.position.set(x,rr+3,z); g.add(r); for(k = 0; k < 14; k++){ var a = k/14*6.283, py = rr+3+Math.sin(a)*rr, pz = z+Math.cos(a)*rr; bar(g,x,rr+3,z,x,py,pz,0.12,M(0xdfe3e8)); box(g,1.6,1.4,1.6,M([0xe02020,0x2f6fdb,0xf2c14e,0x2fa84f][k%4]),x,py-0.8,pz); } box(g,2,rr+3,2,M(0xb7bcc4),x-1,(rr+3)/2,z-2); box(g,2,rr+3,2,M(0xb7bcc4),x-1,(rr+3)/2,z+2); pSolid(c, x, z, 8, 8); },
  ski:function(c, x, z){ var g = c.g, sl = box(g,34,3,14,M(0xf4f6fa),x,7,z-4); sl.rotation.z = -0.35; box(g,34,9,14,M(0xcfd6e0),x,4.5,z-4).position.y = 3; box(g,30,0.4,10,MB(0xbfe6ff),x,1.2,z+8); for(var k = 0; k < 4; k++) box(g,0.6,1.4,0.6,M(0x15151a),x-6+k*4,1.2,z+8.4); pSolid(c, x, z-4, 34, 14); },
  creek:function(c, x, z){ var g = c.g, k; box(g,38,0.1,12,MB(0x2f9ac4),x,0.3,z+6); for(k = 0; k < 4; k++){ box(g,4.6,0.9,1.6,M(0x8a6a44),x-12+k*8,0.6,z+4+(k%2)*3); box(g,1.2,1.6,1.2,M(0xe0c050),x-12+k*8-1,1.2,z+4+(k%2)*3); } for(k = 0; k < 4; k++){ box(g,7,7,6,M(0xe0c88c),x-13+k*9,3.5,z-9); box(g,1.8,4,1.8,M(0xcdb072),x-13+k*9+2,8.5,z-9); } pSolid(c, x, z-9, 36, 6); },
  camp:function(c, x, z){ var g = c.g, k; box(g,36,0.2,34,M(0xe6cf94),x,0.15,z); for(k = 0; k < 4; k++) cone(g,3,3.2,6,M([0xb5532a,0xe8d9b5,0x2f6a4a,0xc99a3a][k]),x-12+k*8,1.7,z-8,0.5); cyl(g,0.6,0.8,0.4,8,M(0x3a3a3a),x,0.4,z+4); blob(g,0.6,MB(0xff8a2a),x,1.1,z+4,1.6); box(g,2.6,1.4,0.8,M(0xb98c5a),x+10,1.5,z+8); box(g,0.5,2,0.5,M(0xb98c5a),x+11.3,2.8,z+8); for(k = 0; k < 2; k++) blob(g,5+k*2,M(0xd6bb7d),x-14+k*26,0.5,z+13,0.3); },
  arcade:function(c, x, z){ var g = c.g, k, cols = [0xff3d8b,0x37e6ff,0xffe14a,0x8dff5a]; for(k = 0; k < 4; k++){ if(c.RK) c.RK.tower({x:x-13+k*8.7, z:z-4, w:7, d:10, h:14+k*3, style:"office", tint:0x8a92a0, face:1, ground:"none", clutter:false, seed:40 + k}); else box(g,7,14+k*3,10,M(0x2b2f3a),x-13+k*8.7,(14+k*3)/2,z-4); box(g,6,3,0.3,MB(cols[k]),x-13+k*8.7,9,z+1.2); box(g,0.3,7,2,MB(cols[(k+2)%4]),x-9.8+k*8.7,6,z+1.4); c.W.boxes.push({id:"place", x:x-13+k*8.7, z:z-4, w:7, d:10}); } },
  crossing:function(c, x, z){ var g = c.g, k; for(k = -4; k <= 4; k++){ box(g,22,0.1,1,MB(0xf4f4f4),x,0.25,z+k*2); box(g,1,0.1,22,MB(0xf4f4f4),x+k*2.4,0.26,z); } box(g,3,2.6,2,M(0x8c98a5),x-15,1.3,z+12); box(g,1,1.4,0.7,M(0x7a6a5f),x-15,3.4,z+12); [[-15,-14],[15,-14],[-15,14],[15,14]].forEach(function(p, i){ box(g,6,16+i*3,6,M(0x2b2f3a),x+p[0]*1.1,(16+i*3)/2,z+p[1]*1.15); box(g,5,5,0.3,MB([0xff3d8b,0x37e6ff,0xffe14a,0x8dff5a][i]),x+p[0]*1.1,9,z+p[1]*1.15+(p[1] < 0 ? 3.2 : -3.2)); c.W.boxes.push({id:"place", x:x+p[0]*1.1, z:z+p[1]*1.15, w:6, d:6}); }); },
  station:function(c, x, z){ var g = c.g, k; if(c.RK) c.RK.tower({x:x, z:z-2, w:34, d:16, h:14.4, style:"stone", tint:0xe8e2d2, face:1, ground:"none", seed:25}); else box(g,34,16,16,M(0xd8d2c4),x,8,z-2); for(k = 0; k < 5; k++) box(g,3,9,0.5,MB(0x9fd8ff),x-12+k*6,7,z+6.3); box(g,34,1.4,18,M(0xb7ad9b),x,16.7,z-2); box(g,3.6,3.6,0.4,MB(0xfff6c8),x,19,z+6.5); pSolid(c, x, z-2, 34, 16); },
  tower:function(c, x, z){ var g = c.g; if(c.RK){ c.RK.tower({x:x, z:z, w:16, d:16, h:21.6, style:"stone", tint:0xe2dac8, face:1, ground:"door", clutter:false, seed:26}); c.RK.tower({x:x, z:z, w:12, d:12, h:14.4, y:21.6, style:"stone", tint:0xe6decc, face:1, ground:"none", clutter:false, seed:27}); c.RK.tower({x:x, z:z, w:8, d:8, h:14.4, y:36, style:"stone", tint:0xeae2d0, face:1, ground:"none", clutter:false, seed:28}); } else { box(g,16,22,16,M(0xb8b0a0),x,11,z); box(g,12,16,12,M(0xc4bcac),x,30,z); box(g,8,12,8,M(0xd0c8b8),x,44,z); } cone(g,3,5,4,M(0x7a8794),x,52,z,0.785); cyl(g,6,6,0.5,16,MB(0xdff6ff),x,0.4,z+14); cyl(g,0.15,0.15,10,5,M(0x3a3f4a),x+8,5,z+12); cone(g,3,7,8,M(0x2f7a44),x+8,6,z+12); pSolid(c, x, z, 16, 16); },
  hall:function(c, x, z){ var g = c.g; if(c.RK) c.RK.tower({x:x, z:z, w:28, d:22, h:7.2, style:"stucco", tint:0xefe9dc, face:1, ground:"door", clutter:false, seed:24}); else box(g,28,8,22,M(0xd8d2c4),x,4,z); cone(g,22,8,4,M(0x3f6a52),x,12,z,0.785).scale.z = 0.8; box(g,6,3,0.3,MB(0xf4f4f4),x,6,z+11.2); [-12,12].forEach(function(o){ cyl(g,0.1,0.1,8,5,M(0x3a3f4a),x+o,4,z+14); box(g,2.4,1.4,0.1,MB(0xd7262e),x+o+1.2,7.4,z+14); }); pSolid(c, x, z, 28, 22); },
  stage:function(c, x, z){ var g = c.g, k; box(g,22,1.4,10,M(0x8a6a44),x,0.9,z-8); box(g,22,9,0.6,M(0x2b2f3a),x,5,z-13); box(g,24,0.8,12,M(0xe8318a),x,9.6,z-8); for(k = 0; k < 5; k++){ box(g,16,0.6,1,M(0xd7d1c2),x,0.6,z+k*2.6); } for(k = -3; k <= 3; k++){ cyl(g,0.12,0.12,6,5,M(0x3a3f4a),x+k*5,3,z+8); } for(k = 0; k < 14; k++) blob(g,0.26,MB(k%2 ? 0xffd27a : 0xff8ac8),x-15+k*2.3,6.2,z+8,1); pSolid(c, x, z-8, 22, 10); },
  street:function(c, x, z){ var g = c.g, k, cols = [0xe36f47,0x3a86c8,0xf2c14e,0x4fb286,0xd94f70,0x9c6fd0]; for(k = 0; k < 6; k++){ if(c.RK) c.RK.tower({x:x-17+k*7.2, z:z-8, w:7, d:8, h:6+(k%3)*2, style:"stucco", tint:window.FWReal.mix(cols[k], 0xffffff, 0.5), face:1, ground:"door", clutter:false, seed:30 + k}); else box(g,7,6+(k%3)*2,8,M(cols[k]),x-17+k*7.2,(6+(k%3)*2)/2,z-8); box(g,5,0.6,0.1,MB(0xf4f4f4),x-17+k*7.2,3.6,z-3.9); c.W.boxes.push({id:"place", x:x-17+k*7.2, z:z-8, w:7, d:8}); } box(g,30,0.15,6,M(0x30323a),x,0.15,z+3); [-1,1].forEach(function(sd){ blob(g,1.6,M(0x4f8a45),x+sd*11,2.6,z+6,0.9); }); }
};
/* ---- passport: stamps live on this phone only ---- */
function passGet(){ try{ return JSON.parse(localStorage.getItem("wb_fw_passport") || "{}") || {}; }catch(e){ return {}; } }
function passStamp(city, id){ var p = passGet(); p[city] = p[city] || {}; var fresh = !p[city][id]; p[city][id] = 1; try{ localStorage.setItem("wb_fw_passport", JSON.stringify(p)); }catch(e){} return fresh; }
function passCount(city){ var p = passGet()[city] || {}, list = PLACES[city] || [], n = 0; list.forEach(function(q){ if(p[q.id]) n++; }); return n; }
function placePanel(root, key, p){
  var old = document.getElementById("fw-trip-panel"); if(old) old.remove();
  var pn = h("div","fwpanel fwsoc"); pn.id = "fw-trip-panel"; var b = h("div","fwbox"); pn.appendChild(b); b.appendChild(h("h3","",p.name));
  var idx = 0, fact = h("p","",p.facts[0]); fact.style.cssText = "font-size:16px;line-height:1.45;margin:10px 0"; b.appendChild(fact);
  var note = h("p","",""); note.style.cssText = "font-size:14px;margin:6px 0;color:#EDBA3E;min-height:20px"; b.appendChild(note);
  var row = h("div"); row.style.cssText = "display:flex;gap:8px;flex-wrap:wrap";
  function btn(label, cls, fn){ var e = h("button","fwbtn"+(cls ? " "+cls : ""),label); e.type = "button"; e.addEventListener("click", fn); row.appendChild(e); return e; }
  function stamp(msg){ var fresh = passStamp(key, p.id), n = passCount(key), tot = (PLACES[key] || []).length; note.textContent = (msg ? msg+"  " : "")+(fresh ? "New stamp! " : "")+"Passport: "+n+"/"+tot+" in "+away.city.cfg.name.toUpperCase()+(n === tot ? "  \u2605 EXPLORER!" : ""); }
  btn("Tell me more","",function(){ idx++; fact.textContent = p.facts[idx % p.facts.length]; });
  if(p.menu) p.menu.forEach(function(m){ btn("Try "+m[0],"red",function(){ stamp("You tried "+m[0]+": "+m[1]); }); });
  else if(p.kind === "beach" || p.kind === "park") btn("Relax here","red",function(){ stamp("Ahh. A perfect little break."); });
  else btn("Take a photo","red",function(){ var fl = h("div"); fl.style.cssText = "position:absolute;inset:0;background:#fff;opacity:.85;pointer-events:none;transition:opacity .5s;z-index:60"; root.appendChild(fl); setTimeout(function(){ fl.style.opacity = 0; }, 30); setTimeout(function(){ fl.remove(); }, 600); stamp("Click! Great shot."); });
  btn("Close","",function(){ pn.remove(); }); b.appendChild(row); root.appendChild(pn);
  var n0 = passCount(key), tot0 = (PLACES[key] || []).length; note.textContent = "Passport: "+n0+"/"+tot0+" in "+away.city.cfg.name.toUpperCase();
}
function passportPanel(root, key){
  var old = document.getElementById("fw-trip-panel"); if(old) old.remove(); var st = passGet()[key] || {};
  var pn = h("div","fwpanel fwsoc"); pn.id = "fw-trip-panel"; var b = h("div","fwbox"); pn.appendChild(b); b.appendChild(h("h3","","MY PASSPORT: "+away.city.cfg.name.toUpperCase()));
  (PLACES[key] || []).forEach(function(q){ var r = h("p","",(st[q.id] ? "\u2705 " : "\u2b1c ")+q.name); r.style.cssText = "margin:4px 0;font-size:16px"; b.appendChild(r); });
  var t = h("p","","Visit every place to become an Explorer. Find them on the map!"); t.style.cssText = "margin:10px 0;font-size:14px;opacity:.8"; b.appendChild(t);
  var c = h("button","fwbtn","Close"); c.type = "button"; c.addEventListener("click", function(){ pn.remove(); }); b.appendChild(c); root.appendChild(pn);
}
/* ---- car rental: rent a car at the airport side office, 10 minutes, one at a time ---- */
var rental = null, RENT_MS = 600000, RENT_IDS = ["car_pup","car_rookie","car_van","car_suv","car_main"];
function rentHud(txt){ var e = document.getElementById("fw-rent-hud"); if(!txt){ if(e) e.remove(); return; } if(!e){ e = h("div"); e.id = "fw-rent-hud"; e.style.cssText = "position:absolute;left:50%;top:64px;transform:translateX(-50%);background:rgba(14,18,28,.82);color:#EDBA3E;padding:6px 14px;border-radius:99px;font:700 14px system-ui,sans-serif;z-index:25;pointer-events:none"; (S && S.root || document.body).appendChild(e); } e.textContent = txt; }
function endRental(msg){ if(!rental) return; try{ if(window.FWHost && window.FWHost.dropCar) window.FWHost.dropCar(rental.s); }catch(e){} rental = null; rentHud(null); if(msg) where(msg); }
function rentTick(){ if(!rental) return; var left = rental.until - Date.now(); if(left <= 0){ endRental("RENTAL ENDED. THE CAR WAS RETURNED"); return; } var m = Math.floor(left/60000), s2 = Math.floor(left/1000) % 60; rentHud("RENTAL "+m+":"+(s2 < 10 ? "0" : "")+s2); }
function rentalPanel(root){
  var H = window.FWHost, old = document.getElementById("fw-trip-panel"); if(old) old.remove();
  var pn = h("div","fwpanel fwsoc"); pn.id = "fw-trip-panel"; var b = h("div","fwbox"); pn.appendChild(b); b.appendChild(h("h3","","CAR RENTAL"));
  var row = h("div"); row.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin-top:10px";
  function close(){ pn.remove(); }
  if(!H || !H.makeCar){ b.appendChild(h("p","","Rentals are not available right now.")); }
  else if(rental){ var p1 = h("p","","You already have a rental car. Bring it back here when you are done."); p1.style.cssText = "font-size:16px;line-height:1.45"; b.appendChild(p1); var rb = h("button","fwbtn red","Return the car"); rb.type = "button"; rb.addEventListener("click", function(){ endRental("CAR RETURNED. THANK YOU!"); close(); }); row.appendChild(rb); }
  else {
    var p2 = h("p","","Rent a car for 10 minutes and drive around "+away.city.cfg.name+". Please drive safely and watch for people!"); p2.style.cssText = "font-size:16px;line-height:1.45;margin-bottom:8px"; b.appendChild(p2);
    (H.cars ? H.cars() : []).filter(function(cd){ return RENT_IDS.indexOf(cd.id) >= 0; }).forEach(function(cd){ var cb = h("button","fwbtn",cd.name+"  ("+cd.type+")"); cb.type = "button"; cb.style.cssText = "width:100%;text-align:left;margin:3px 0";
      cb.addEventListener("click", function(){ var sp = away.city.rentSpawn || {x:60, z:24, rot:0}; try{ H.makeCar(S, cd.id, sp.x, sp.z, sp.rot); if(S.car){ S.car.rental = true; } rental = {until:Date.now() + RENT_MS, s:S}; rentTick(); where("YOUR RENTAL IS READY. GET IN!"); }catch(e){ where("COULD NOT RENT A CAR"); } close(); }); b.appendChild(cb); });
  }
  var c = h("button","fwbtn","Close"); c.type = "button"; c.addEventListener("click", close); row.appendChild(c); b.appendChild(row); root.appendChild(pn);
}
function rentOffice(c){
  var g = c.g, W = c.W, x = 52, z = 16; box(g,14,7,8,M(0xe9edf2),x,3.5,z); box(g,15,0.6,9,M(0x3a3f4a),x,7.3,z); box(g,10,3,0.2,MB(0x9fd8ff),x,3.4,z+4.1); box(g,3,4.4,0.3,M(0x15151a),x+4.2,2.2,z+4.15);
  sign(g,"CAR RENTAL","DRIVE AROUND TOWN",11,3,x,9.4,z+4.4,0,"#1d3b8a"); W.boxes.push({id:"building", x:x, z:z, w:14, d:8});
  veh({g:g, R:c.R, W:{boxes:[]}}, (c.cfg.facts ? "sedan" : "sedan"), x-8, z+8.5); veh({g:g, R:c.R, W:{boxes:[]}}, "suv", x-8, z+12.5);
  W.spots.push({id:"trip_rental", name:"CAR RENTAL", x:x, z:z+8.2, r:5, interact:true, label:"RENT A CAR"}); c.rentSpawn = {x:62, z:26, rot:0};
}

/* ============================ build one city ============================ */
function genCity(key, quality){
  var cfg = CITIES[key], R = rng(key.split("").reduce(function(a, ch){ return a*31 + ch.charCodeAt(0); }, 7)), g = new T.Group();
  var W = {bounds:{minX:-130, maxX:130, minZ:-130, maxZ:130}, spawn:{x:35, z:18}, boxes:[], cylinders:[], posts:[], spots:[], roads:[], segs:[], parking:[], plazaR:16};
  var winMat = new T.MeshBasicMaterial({color:0x9fd8ff}), lampMat = new T.MeshBasicMaterial({color:0x6a6a62}), anim = {npcs:[], ticks:[], winMat:winMat, lampMat:lampMat};
  var F = FLAV[key] || {}, SG = cfg.signs || {info:["TOURIST INFO","CITY GUIDE","#101014"], market:["LOCAL MARKET","FOOD AND CULTURE","#7a0b19"], airport:[cfg.name.toUpperCase()+" AIRPORT","FLY HOME ANYTIME","#101014"]};
  var FR = window.FWReal, RK = null; try{ if(FR){ FR.init(T, {low:quality === "low"}); RK = FR.kitFor(g); } }catch(e){ RK = null; }
  var ground = new T.Mesh(new T.PlaneGeometry(1300,1300), M(cfg.ground)); ground.rotation.x = -Math.PI/2; g.add(ground);
  /* roads */
  var LINES = [-70,0,70], END = 118, road = M(cfg.road), side = M(0xc9ccd3), C0 = {g:g, R:R, W:W, key:key, cfg:cfg, LINES:LINES, anim:anim, blds:[], cache:{}, nSign:0, places:{}, low:quality === "low", RK:RK};
  function seg(ax, az, bx, bz, w){ W.segs.push({ax:ax, az:az, bx:bx, bz:bz, w:w}); var dx = bx-ax, dz = bz-az, len = Math.sqrt(dx*dx+dz*dz), r = box(g,len,0.1,w,road,(ax+bx)/2,0.05,(az+bz)/2); r.rotation.y = -Math.atan2(dz,dx); }
  LINES.forEach(function(L){ seg(-END, L, END, L, 12); seg(L, -END, L, END, 12);
    box(g,236,0.12,0.25,MB(0xEDBA3E),0,0.08,L); box(g,0.25,0.12,236,MB(0xEDBA3E),L,0.08,0);
    [-1,1].forEach(function(sd){ box(g,236,0.14,2.4,side,0,0.07,L+sd*7.2); box(g,2.4,0.14,236,side,L+sd*7.2,0.07,0); }); });
  seg(-123,-END,123,-END,10); seg(-123,END,123,END,10); seg(-END,-123,-END,123,10); seg(END,-123,END,123,10);
  /* plaza with a fountain in the middle (the map draws one here too) */
  var pz = new T.Mesh(new T.CircleGeometry(16,36), M(cfg.plaza)); pz.rotation.x = -Math.PI/2; pz.position.y = 0.2; g.add(pz);
  cyl(g,8,8.4,1.1,24,M(0xb9c3cf),0,0.75,0); cyl(g,7.3,7.3,0.2,24,MB(0x4fc3f7),0,1.3,0); cyl(g,3.4,3.8,1,16,M(0xb9c3cf),0,1.6,0); cyl(g,0.7,0.9,3.2,8,M(0xb9c3cf),0,3.6,0); W.cylinders.push({id:"fountain", x:0, z:0, r:8});
  /* buildings */
  function addBuilding(x, z, w, d, hh, color, id, f, hasDoor){
    W.boxes.push({id:id, x:x, z:z, w:w, d:d}); var body = null;
    if(RK){ var R2 = rng(Math.round(x*13 + z*7) + 101), st = FR.styleFor(key, hh, R2), pitched = key === "london" && !hasDoor && hh < 14 && R2() < FR.pitchedChance(key), bb2;
      if(pitched){ var hr = RK.house({x:x, z:z, w:w, d:d, face:f, style:"brick", tint:FR.mix(0xffffff, FR.mute(color, 0.6), 0.35), roofTint:0x4a4f5c, roofKind:"slate", seed:Math.round(x*3 + z*5)}); hh = hr.h - 1.2; }
      else { var rr = RK.tower({x:x, z:z, w:w, d:d, h:hh, style:st, tint:FR.tintFor(st, color, key), face:f, ground:hasDoor ? "shop" : (hh < 16 && R2() < 0.55 ? "shop" : "door"), setback:key === "new_york" && hh > 40, trim:key === "london" ? 0xe9e4d6 : undefined, seed:Math.round(x*3 + z*5)}); hh = rr.h; }
      bb2 = {x:x,z:z,w:w,d:d,hh:hh,f:f,id:id}; C0.blds.push(bb2); if(F.bld) F.bld(C0, bb2); body = {};
    } else {
    body = box(g,w,hh,d,M(color),x,hh/2,z); box(g,w+0.8,0.7,d+0.8,M(cfg.roofTrim || 0x3a3f4a),x,hh+0.35,z); var bb = {x:x,z:z,w:w,d:d,hh:hh,f:f,id:id}; C0.blds.push(bb); if(F.bld) F.bld(C0, bb);
      var n = Math.min(14, Math.floor(hh/4.5)), k; for(k = 0; k < n; k++) box(g,w+0.12,1.3,d+0.12,winMat,x,2.8+k*4.5,z);
    }
    if(cfg.neon && hh > 14 && R() < 0.7){ var nc = [0xff3d8b,0x37e6ff,0xffe14a,0x8dff5a][Math.floor(R()*4)]; box(g,w*0.5,hh*0.35,0.3,MB(nc),x,hh*0.55,z+f*(d/2+0.25)); }
    if(hasDoor && !RK) box(g,4,4.6,0.5,M(0x15151a),x,2.3,z+f*(d/2+0.05));
    return body;
  }
  /* the four central blocks: landmark, airport, tourist info, market */
  var land = cfg.land, lr = LAND[land.id](g, -35, -35, key); W.cylinders.push({id:"landmark", x:-35, z:-35, r:lr});
  try{ if(window.FWHunt3) window.FWHunt3.city(g, key, lr); }catch(e){}   /* hunt 3: a note near the landmark in Lagos, Tokyo and London */
  var pad = new T.Mesh(new T.CircleGeometry(lr+4, 24), M(cfg.plaza)); pad.rotation.x = -Math.PI/2; pad.position.set(-35,0.2,-35); g.add(pad);
  var lb = label(land.name, g, -35, 8.5 + (land.id === "clock" ? 0 : 0), -35); lb.visible = false;
  addBuilding(35,-35,22,14,11,cfg.pal[0],"building",1,true); sign(g,SG.info[0],SG.info[1],14,3.5,35,12.8,-27.6,0,SG.info[2]);
  addBuilding(-35,35,26,14,12,cfg.pal[1],"building",-1,true); sign(g,SG.market[0],SG.market[1],16,3.5,-35,13.8,27.6,Math.PI,SG.market[2]);
  addBuilding(35,38,34,18,10,0xe6e9ef,"building",-1,true); sign(g,SG.airport[0],SG.airport[1],22,3.5,35,12,28.6,Math.PI,SG.airport[2]);
  cyl(g,1.4,1.8,18,12,M(0xd8d2c4),57,9,40); cyl(g,3.2,2.4,3,12,M(0x1d2a38),57,19.5,40); W.cylinders.push({id:"atc", x:57, z:40, r:2.2});
  W.spots.push({id:"trip_airport", name:cfg.name.toUpperCase()+" AIRPORT", x:35, z:26.4, r:6, interact:true, label:"ENTER AIRPORT"},
               {id:"trip_landmark", name:land.name, x:-35, z:-35+lr+2.6, r:6, interact:true, label:land.verb},
               {id:"trip_info", name:"TOURIST INFO", x:35, z:-25.6, r:5, interact:true, label:"ASK AT TOURIST INFO"},
               {id:"trip_market", name:"LOCAL MARKET", x:-35, z:26.2, r:5, interact:true, label:"VISIT THE MARKET"});
  /* the twelve outer blocks */
  var RX = [[-110,-79],[-61,-9],[9,61],[79,110]];
  RX.forEach(function(rx, ix){ RX.forEach(function(rz, iz){
    if((ix === 1 || ix === 2) && (iz === 1 || iz === 2)) return;                 /* central blocks are already filled */
    var w = rx[1]-rx[0], d = rz[1]-rz[0], nx = Math.max(1, Math.floor(w/17)), nz = Math.max(1, Math.floor(d/17)), i, j;
    for(i = 0; i < nx; i++) for(j = 0; j < nz; j++){
      if(R() < 0.12) continue;
      var cw = w/nx, cd = d/nz, bw = Math.max(9, cw - 3 - R()*4), bd = Math.max(9, cd - 3 - R()*4), hh = cfg.hMin + R()*(cfg.hMax-cfg.hMin);
      addBuilding(rx[0] + cw*(i+0.5), rz[0] + cd*(j+0.5), bw, bd, hh, cfg.pal[Math.floor(R()*cfg.pal.length)], "house", 1, false);
    } }); });
  /* skyline in the distance (not walkable) */
  if(F.skyline) F.skyline(C0); else { var k; for(k = 0; k < 26; k++){ var a = k/26*Math.PI*2 + R()*0.2, rr = (290 + R()*35)/Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), hh = cfg.hMax*(0.8 + R()*0.9); box(g,12+R()*14,hh,12+R()*14,M(0x56607a),Math.cos(a)*rr,hh/2,Math.sin(a)*rr); } }
  /* street lamps */
  function lamp(x, z){ if(Math.abs(x) > 126 || Math.abs(z) > 126) return; cyl(g,0.12,0.18,5.2,6,M(0x3a3f4a),x,2.6,z); box(g,0.7,0.35,0.7,lampMat,x,5.4,z); W.posts.push({kind:"lamp", x:x, z:z, r:0.35}); }
  LINES.forEach(function(L){ for(var t = -105; t <= 105; t += 30){ if(Math.abs(t) < 24) continue; if(LINES.some(function(o){ return Math.abs(t-o) < 10; })) continue; lamp(t, L+8.8); lamp(L+8.8, t); } });
  /* parked cars (solid, on the road edge) */
  function car(x, z, col, big){ var w = big ? 8.6 : 4.4; W.boxes.push({id:"car", x:x, z:z, w:w, d:2.2}); var c = new T.Group(); box(c,w,big?2.4:0.8,2,M(col),0,big?1.6:0.75,0); if(!big) box(c,2.2,0.75,1.8,M(0x1d2a38),-0.2,1.5,0); else box(c,w-0.4,0.8,2.05,M(0x1d2a38),0,2.0,0);
    [[0.3,0.45,1],[0.3,0.45,-1],[-0.3,0.45,1],[-0.3,0.45,-1]].forEach(function(p){ var wl = cyl(c,0.45,0.45,0.35,10,M(0x15151a),p[0]*(w/2.6),p[1],p[2]); wl.rotation.x = Math.PI/2; }); c.position.set(x,0.1,z); g.add(c); }
  var VS = F.veh || ["sedan","sedan","sedan","sedan"], LANES = [[-26,3.6],[26,3.6],[-26,-3.6],[30,-3.6],[-48,-3.6],[48,3.6],[-35,73.6],[38,66.4]];
  try{ rentOffice(C0); }catch(e){ try{ console.warn("fw rental", e); }catch(_){} }
  var wide = false; try{ wide = outerCity(C0); }catch(e){ wide = false; try{ console.warn("fw wide map", e); }catch(_){} }
  if(F.props) F.props(C0); if(F.extras) F.extras(C0);
  /* moving traffic: cars circle the ring roads and the new outer roads, keep to their lane, queue behind each other and stop for people in the road */
  var trafficOK = false;
  try{ trafficOK = traffic(C0, VS, quality === "low" ? 0.5 : 1); }catch(e){ trafficOK = false; try{ console.warn("fw traffic", e); }catch(_){} }
  if(!trafficOK) VS.forEach(function(kd, vi){ var p = LANES[vi]; if(p) veh(C0, kd, p[0], p[1]); });
  /* people walking about */
  var NS = cfg.npc || {}, npcN = quality === "low" ? 10 : 22, skins = [0xf1c9a5,0xe0ac82,0xc68642,0x8d5524,0x5c3a21], shirts = cfg.pal.concat([0xE01B32,0xf2f2f2,0x2f6fdb,0x222222]), i2;
  for(i2 = 0; i2 < npcN; i2++){
    var npc = person(R, NS.skins || skins, NS.shirts || shirts, NS); g.add(npc.g); var o = {m:npc, v:0.9 + R()*0.9, ph:R()*6};
    if(i2 < 5){ o.type = "circle"; o.rad = 12 + R()*2.5; o.ang = R()*6.28; o.dir = R() < 0.5 ? 1 : -1; }
    else { var L2 = LINES[Math.floor(R()*3)], sd = R() < 0.5 ? -1 : 1; o.type = "line"; o.axis = R() < 0.5 ? "x" : "z"; o.off = L2 + sd*8.6; o.t = -100 + R()*200; o.dir = R() < 0.5 ? 1 : -1; }
    anim.npcs.push(o);
  }
  (C0.outerWalk || []).forEach(function(w){ var npc = person(R, NS.skins || skins, NS.shirts || shirts, NS); g.add(npc.g); anim.npcs.push({m:npc, v:0.9 + R()*0.9, ph:R()*6, type:"line", axis:w.axis, off:w.off, lo:w.lo, hi:w.hi, t:w.lo + R()*(w.hi - w.lo), dir:R() < 0.5 ? 1 : -1}); });
  if(RK){ try{ FR.flush(g); }catch(e){ try{ console.warn("fw-realistic flush", e); }catch(_){} } }
  return {group:g, world:W, anim:anim, cfg:cfg, places:C0.places, rentSpawn:C0.rentSpawn};
}
function label(text, g, x, y, z){ var m = new T.Object3D(); m.position.set(x,y,z); g.add(m); return m; }
function person(R, skins, shirts, st){
  var g = new T.Group(), skin = skins[Math.floor(R()*skins.length)], shirt = shirts[Math.floor(R()*shirts.length)], pants = [0x22232b,0x2b3a55,0x4a3b2a,0x3a3a3a][Math.floor(R()*4)];
  box(g,0.72,0.95,0.4,M(shirt),0,1.4,0); box(g,0.52,0.52,0.5,M(skin),0,2.1,0); box(g,0.56,0.2,0.54,M([0x1a1410,0x3a2616,0x6b4a2a,0x111111][Math.floor(R()*4)]),0,2.42,0);
  if(st){ if(st.robe && R() < st.robe[0]){ var rc = st.robe[1][Math.floor(R()*st.robe[1].length)]; box(g,0.82,1.75,0.54,M(rc),0,1.2,0); if(st.robe[2]) box(g,0.62,0.3,0.6,M(rc),0,2.5,0); }
    if(st.head && R() < st.head[0]) box(g,0.7,0.4,0.66,M(st.head[1][Math.floor(R()*st.head[1].length)]),0,2.6,0);
    if(st.umb && R() < st.umb[0]){ var uc = st.umb[1][Math.floor(R()*st.umb[1].length)]; box(g,0.05,1.2,0.05,M(0x222222),0.5,2.6,0); var um = new T.Mesh(new T.ConeGeometry(1.0,0.4,10), M(uc)); um.position.set(0.5,3.3,0); g.add(um); } }
  function limb(x, y, w, hh, col){ var p = new T.Group(); p.position.set(x,y,0); var m = new T.Mesh(new T.BoxGeometry(w,hh,w), M(col)); m.position.y = -hh/2; p.add(m); g.add(p); return p; }
  return {g:g, legL:limb(-0.2,0.95,0.3,0.95,pants), legR:limb(0.2,0.95,0.3,0.95,pants), armL:limb(-0.5,1.8,0.2,0.8,shirt), armR:limb(0.5,1.8,0.2,0.8,shirt)};
}
function animate(an, dt, t, night){
  if(an.ticks) an.ticks.forEach(function(f){ f(dt, t); });
  an.winMat.color.setHex(night > 0.5 ? 0xffd27a : 0x9fd8ff); an.lampMat.color.setHex(night > 0.3 ? 0xfff3b0 : 0x6a6a62); if(an.m2){ an.m2.win.color.setHex(night > 0.5 ? 0xffd27a : 0x9fd8ff); an.m2.lamp.color.setHex(night > 0.3 ? 0xfff3b0 : 0x6a6a62); }
  an.npcs.forEach(function(o){
    var m = o.m, x, z, rot;
    if(o.type === "circle"){ o.ang += o.dir*(o.v/o.rad)*dt; x = Math.cos(o.ang)*o.rad; z = Math.sin(o.ang)*o.rad; rot = Math.atan2(-Math.sin(o.ang)*o.dir, Math.cos(o.ang)*o.dir); }
    else { var lo = o.lo != null ? o.lo : -105, hi = o.hi != null ? o.hi : 105; o.t += o.dir*o.v*dt; if(o.t > hi){ o.t = hi; o.dir = -1; } else if(o.t < lo){ o.t = lo; o.dir = 1; } x = o.axis === "x" ? o.t : o.off; z = o.axis === "x" ? o.off : o.t; rot = o.axis === "x" ? (o.dir > 0 ? Math.PI/2 : -Math.PI/2) : (o.dir > 0 ? 0 : Math.PI); }
    m.g.position.set(x, 0.15, z); m.g.rotation.y = rot; var sw = Math.sin(t*o.v*5 + o.ph)*0.7;
    m.legL.rotation.x = sw; m.legR.rotation.x = -sw; m.armL.rotation.x = -sw*0.8; m.armR.rotation.x = sw*0.8;
  });
}
function disposeGroup(grp){ grp.traverse(function(o){ if(o.geometry) o.geometry.dispose(); if(o.material){ var ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(function(m){ if(m.userData && m.userData.keep) return; if(m.map) m.map.dispose(); m.dispose(); }); } }); }

/* ============================ swapping the world ============================ */
var KEYS = ["boxes","cylinders","posts","spots","roads","segs","parking","bounds","spawn","plazaR"];
function snapshot(){ var o = {}; KEYS.forEach(function(k){ o[k] = C.WORLD[k]; }); return o; }
function applyWorld(w){ KEYS.forEach(function(k){ C.WORLD[k] = w[k]; }); C.WORLD.boxes.forEach(function(b){ if(b.x0 == null){ b.x0 = b.x-b.w/2; b.x1 = b.x+b.w/2; b.z0 = b.z-b.d/2; b.z1 = b.z+b.d/2; } }); }
function fade(on, cb){
  var f = document.getElementById("fwt-fade"); if(!f){ f = h("div"); f.id = "fwt-fade"; f.style.cssText = "position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .45s;z-index:30"; (S && S.root || document.body).appendChild(f); }
  requestAnimationFrame(function(){ f.style.opacity = on ? 1 : 0; }); setTimeout(function(){ if(cb) cb(); if(!on && f.parentNode) f.parentNode.removeChild(f); }, 470);
}
function where(text){ var w = document.getElementById("fw-where"); if(!w) return; w.textContent = text; w.style.opacity = 1; clearTimeout(w._fwt); w._fwt = setTimeout(function(){ w.style.opacity = 0; }, 2600); }
function lightObjs(s){ var t = s.tod; return t ? [t.hemi, t.light, t.sunM, t.moonM, t.sunG, t.moonG, t.stars] : []; }

function arrive(key){
  S = window.__fw; if(!S || !S.alive || away) return; T = window.THREE; C = window.FWCore;
  var q = "medium"; try{ q = localStorage.getItem("wb_fw_gfx") || "medium"; }catch(e){}
  var city = genCity(key, q), sc = new T.Scene();
  sc.background = new T.Color(S.scene.background.getHex()); sc.fog = new T.Fog(S.scene.fog.color.getHex(), S.scene.fog.near, S.scene.fog.far); sc.add(city.group);
  away = {key:key, city:city, scene:S.scene, world:snapshot(), p:{x:S.p.x, z:S.p.z, rot:S.p.rot}, net:S.net, car:S.car, scene2:sc, t:0};
  lightObjs(S).forEach(function(o){ sc.add(o); }); sc.add(S.me);
  applyWorld(city.world); S.scene = sc; S.net = null; S.car = null;
  S.p.x = city.world.spawn.x; S.p.z = city.world.spawn.z; S.p.rot = Math.PI; S.p.vx = 0; S.p.vz = 0; S.camPos.set(S.p.x, 6, S.p.z+10); S.spotId = null;
  where(city.cfg.hello || ("WELCOME TO "+city.cfg.name.toUpperCase()));
  var last = performance.now(); (function loop(now){ if(!away) return; tickId = requestAnimationFrame(loop);
    if(!S.alive){ reset(); return; } var dt = Math.min(0.05, (now-last)/1000); last = now; away.t += dt; animate(away.city.anim, dt, away.t, S.tod ? S.tod.night : 0); rentTick(); })(last);
}
function goHome(){
  if(!away) return; endRental(); var a = away; cancelAnimationFrame(tickId); away = null;
  if(S && S.alive){
    lightObjs(S).forEach(function(o){ a.scene.add(o); }); a.scene.add(S.me); applyWorld(a.world); S.scene = a.scene; S.net = a.net; if(!S.car) S.car = a.car;
    S.p.x = a.p.x; S.p.z = a.p.z; S.p.rot = a.p.rot; S.p.vx = 0; S.p.vz = 0; S.camPos.set(S.p.x, 6, S.p.z+10); S.spotId = null; if(S.net) S.net.lastSent = null;
    where("WELCOME BACK TO BUZZ CITY");
  } else if(C){ applyWorld(a.world); }
  disposeGroup(a.city.group);
}
function reset(){ if(away){ goHome(); } trip = null; }

/* ============================ the flight cinematic ============================ */
var LIV = {buzz_air:["#E01B32","#ffffff"], royal_wings:["#1d3b8a","#EDBA3E"], skyline:["#2f86d6","#c9ccd3"], light_jet:["#e8e8ee","#E01B32"], mid_jet:["#15151a","#EDBA3E"], heavy_jet:["#EDBA3E","#1d3b8a"], buzz_one:["#0b0b0f","#E01B32"]};
function rr(x, a, b, c, d, r){ x.beginPath(); x.moveTo(a+r,b); x.arcTo(a+c,b,a+c,b+d,r); x.arcTo(a+c,b+d,a,b+d,r); x.arcTo(a,b+d,a,b,r); x.arcTo(a,b,a+c,b,r); x.closePath(); }
function drawPlane(x, jet, L, c1, c2, gear){
  var hb = L*0.075; x.save();
  x.fillStyle = "#cfd6df"; x.beginPath(); x.moveTo(-L*0.05,0); x.lineTo(-L*0.3,hb*3.2); x.lineTo(-L*0.18,hb*3.2); x.lineTo(L*0.1,0); x.closePath(); x.fill();            /* far wing */
  x.fillStyle = c1; x.beginPath(); x.moveTo(-L*0.5,-hb*0.6); x.lineTo(-L*0.4,-hb*(jet ? 4.4 : 3.8)); x.lineTo(-L*0.32,-hb*(jet ? 4.4 : 3.8)); x.lineTo(-L*0.28,-hb*0.6); x.closePath(); x.fill();   /* tail fin */
  if(jet){ x.fillStyle = "#4a5160"; rr(x,-L*0.5,-hb*3.2,L*0.1,hb*0.9,hb*0.4); x.fill(); rr(x,-L*0.46,-hb*1.6,L*0.14,hb*1.1,hb*0.5); x.fill(); }
  x.fillStyle = "#f4f6f8"; x.beginPath(); x.moveTo(-L*0.5,-hb*0.5); x.lineTo(L*0.3,-hb); x.quadraticCurveTo(L*0.5,-hb*0.6,L*0.5,hb*0.2); x.quadraticCurveTo(L*0.48,hb,L*0.28,hb); x.lineTo(-L*0.5,hb*0.6); x.closePath(); x.fill();  /* body */
  x.fillStyle = c2; x.fillRect(-L*0.46,hb*0.1,L*0.9,hb*0.28); x.fillStyle = c1; x.fillRect(-L*0.46,hb*0.38,L*0.9,hb*0.14);
  x.fillStyle = "#1d2a38"; x.beginPath(); x.moveTo(L*0.36,-hb*0.8); x.lineTo(L*0.46,-hb*0.45); x.lineTo(L*0.34,-hb*0.35); x.closePath(); x.fill();
  var wn = jet ? 6 : 12, k; x.fillStyle = "#35506e"; for(k = 0; k < wn; k++){ x.beginPath(); x.arc(-L*0.28 + k*(L*0.56/wn), -hb*0.45, hb*0.14, 0, 7); x.fill(); }
  x.fillStyle = c1; x.beginPath(); x.moveTo(-L*0.08,hb*0.4); x.lineTo(-L*0.36,hb*3.6); x.lineTo(-L*0.22,hb*3.6); x.lineTo(L*0.12,hb*0.4); x.closePath(); x.fill();                      /* near wing */
  x.fillStyle = "#4a5160"; rr(x,-L*0.14,hb*1.5,L*0.14,hb*0.9,hb*0.4); x.fill();
  if(gear){ x.fillStyle = "#15151a"; [-L*0.28,L*0.2].forEach(function(gx){ x.fillRect(gx-1.5,hb*0.8,3,hb*1.5); x.beginPath(); x.arc(gx,hb*2.4,hb*0.45,0,7); x.fill(); }); }
  x.restore();
}
var CODES = {lagos:"LOS", johannesburg:"JNB", london:"LHR", dubai:"DXB", newyork:"JFK", tokyo:"HND", home:"BUZ"};
function codeOf(id, name){ var k = String(id || "").replace(/[^a-z]/gi, "").toLowerCase(); return CODES[k] || String(name || k).replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase(); }
var ICO = {
  moon:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#b69cff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/></svg>',
  sun:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#ffcf6a" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/></svg>',
  chev:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  plane:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#9fd0ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>',
  cloud:'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 0 1 0 9z"/></svg>',
  land:'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 22h20"/><path d="M3.8 14.3l1.4-1.2 4.7 1.2-2-5.4 2.2-.8 4.5 6.2 4.6 1.2c1 .3 1.5 1.3 1.2 2.2-.3 1-1.3 1.5-2.2 1.2L4.9 15.6a1 1 0 0 1-1.1-1.3z"/></svg>',
  eye:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.9 17.9A10.1 10.1 0 0 1 12 20C5 20 1 12 1 12a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A9.1 9.1 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2M1 1l22 22"/></svg>',
  cam:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
  users:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg>'
};
function cssOnce(){
  if(document.getElementById("fwf-css")) return; var s = h("style"); s.id = "fwf-css";
  s.textContent = ".fwf{position:absolute;inset:0;z-index:25;background:#050a24;font-family:Barlow,system-ui,-apple-system,sans-serif;color:#fff;-webkit-tap-highlight-color:transparent;user-select:none;overflow:hidden}" +
  ".fwf canvas{position:absolute;inset:0;width:100%;height:100%;display:block}" +
  ".fwf .p{position:absolute;background:rgba(12,16,40,.8);border:1px solid #2c3562;border-radius:24px;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}" +
  ".fwf button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0}" +
  ".fwf .clock{top:calc(14px + env(safe-area-inset-top,0px));left:14px;display:flex;align-items:center;gap:8px;padding:9px 16px;font-size:23px;font-weight:600}" +
  ".fwf .clock small{font-size:16px;font-weight:500;color:#cfd3ee;margin-left:-4px}" +
  ".fwf .fold{top:calc(14px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);width:84px;height:46px;display:flex;align-items:center;justify-content:center}" +
  ".fwf .card{top:calc(66px + env(safe-area-inset-top,0px));left:14px;width:min(310px,calc(100% - 150px));min-width:210px;border-radius:26px;padding:14px 18px 12px;box-sizing:border-box}" +
  ".fwf .veh{display:flex;align-items:center;gap:6px;font-size:15px;font-weight:600;color:#dfe6ff}" +
  ".fwf .route{display:flex;align-items:center;justify-content:space-between;font-size:25px;font-weight:700;margin-top:2px}" +
  ".fwf .route span{font-size:18px;color:#cfd3ee;font-weight:500}" +
  ".fwf .bar{height:7px;border-radius:4px;background:#3b3e55;margin:10px 0 9px;overflow:hidden}" +
  ".fwf .bar i{display:block;height:100%;width:0;background:#b69cff;border-radius:4px}" +
  ".fwf .eta{font-size:16px;color:#d6d9ee;padding-bottom:9px;border-bottom:1px solid #2c3562}" +
  ".fwf .st{font-size:16px;font-weight:500;margin-top:9px}" +
  ".fwf .acts{position:absolute;left:14px;top:calc(256px + env(safe-area-inset-top,0px));display:flex;flex-direction:column;align-items:flex-start;gap:12px}" +
  ".fwf .acts button{position:static;display:inline-flex;align-items:center;gap:10px;padding:13px 20px;font-size:19px;font-weight:600;background:rgba(12,16,40,.8);border:1px solid #2c3562;border-radius:26px}" +
  ".fwf .acts button.on{background:#4a3a8c;border-color:#b69cff}" +
  ".fwf .view{top:calc(66px + env(safe-area-inset-top,0px));right:14px;width:120px;height:92px;display:flex;align-items:center;justify-content:space-around;border-radius:32px;padding:0 6px;box-sizing:border-box}" +
  ".fwf .view button{width:50px;height:76px;border-radius:26px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:14px;font-weight:600;color:#cfd3ee}" +
  ".fwf .view button b{font-size:26px;line-height:1}" +
  ".fwf .view button.on{background:#262c52;color:#fff}" +
  ".fwf .round{width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center}" +
  ".fwf .cam{top:calc(170px + env(safe-area-inset-top,0px));right:14px}" +
  ".fwf .hide{right:0;top:72%;width:56px;height:56px;border-radius:28px 0 0 28px;display:flex;align-items:center;justify-content:center;z-index:3}" +
  ".fwf .dock{position:absolute;left:14px;right:14px;bottom:calc(22px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:12px}" +
  ".fwf .dock .row{display:flex;gap:12px;align-items:center;flex-wrap:wrap}" +
  ".fwf .chip{display:inline-flex;align-items:center;gap:10px;padding:8px 20px 8px 8px;font-size:19px;font-weight:600;background:rgba(12,16,40,.8);border:1px solid #2c3562;border-radius:30px}" +
  ".fwf .chip.pl{padding:12px 18px;background:rgba(12,16,40,.55);border:2px solid #3a4272}" +
  ".fwf .chip i{width:46px;height:46px;border-radius:50%;background:#c9b2ff;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:24px}" +
  ".fwf .mini{width:56px;height:56px;border-radius:50%;background:rgba(12,16,40,.8);border:1px solid #2c3562;font-size:28px;display:flex;align-items:center;justify-content:center}" +
  ".fwf .toast{position:absolute;left:50%;bottom:calc(210px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(12,16,40,.92);border:1px solid #b69cff;border-radius:18px;padding:10px 18px;font-size:16px;font-weight:600;opacity:0;transition:opacity .25s;pointer-events:none;white-space:nowrap;z-index:4}" +
  ".fwf .bingo{position:absolute;left:14px;right:14px;bottom:calc(214px + env(safe-area-inset-bottom,0px));max-width:360px;margin:0 auto;padding:14px;border-radius:24px;z-index:4;display:none}" +
  ".fwf .bingo h4{margin:0 0 10px;font-size:18px;font-weight:700;display:flex;justify-content:space-between;align-items:center}" +
  ".fwf .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}" +
  ".fwf .grid button{min-height:58px;border-radius:14px;background:#1b2147;border:1px solid #2c3562;font-size:14px;font-weight:600;line-height:1.15;padding:4px}" +
  ".fwf .grid button.on{background:#6a4fd0;border-color:#c9b2ff}" +
  ".fwf.nohud .p:not(.hide),.fwf.nohud .acts,.fwf.nohud .dock{display:none}" +
  ".fwf.fold .st,.fwf.fold .acts{display:none}";
  document.head.appendChild(s);
}
/* ===== realistic flight renderer (canvas 2D): sky, volumetric clouds, perspective terrain, shaded airliner ===== */
function makeFlightGfx(cfg){
  var jet = !!cfg.jet, hr = cfg.hour;
  function clamp(v,a,b){ return v<a?a:v>b?b:v; }
  function sm(a,b,v){ var t = clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); }
  function hx(c){ c = String(c).replace("#",""); return [parseInt(c.substr(0,2),16),parseInt(c.substr(2,2),16),parseInt(c.substr(4,2),16)]; }
  function mixC(a,b,t){ return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t]; }
  function css(c,a){ return "rgba("+(c[0]|0)+","+(c[1]|0)+","+(c[2]|0)+","+(a==null?1:a)+")"; }
  function shade(c,k){ return [clamp(c[0]*k,0,255),clamp(c[1]*k,0,255),clamp(c[2]*k,0,255)]; }
  var C1 = hx(cfg.c1), C2 = hx(cfg.c2);
  var alt = Math.sin(Math.PI*(hr-6)/12), tw = sm(-0.14,0.3,alt);          /* 0 = night, 1 = full day */
  var rs = 987651; function R(){ rs = (rs*1664525 + 1013904223)>>>0; return rs/4294967296; }
  function pal(k){ var P = {n:{z:[2,4,15],m:[8,16,46],h:[26,44,92]}, t:{z:[22,34,86],m:[124,86,130],h:[255,160,98]}, d:{z:[28,98,200],m:[96,164,232],h:[208,232,248]}}; return tw<0.5 ? mixC(P.n[k],P.t[k],tw*2) : mixC(P.t[k],P.d[k],(tw-0.5)*2); }
  var SKY = {z:pal("z"), m:pal("m"), h:pal("h")};
  var HAZE = mixC(SKY.h, [255,255,255], 0.04);
  /* ---------- baked sprites ---------- */
  function mk(w,h){ var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function glow(col){ var c = mk(64,64), g = c.getContext("2d"), r = g.createRadialGradient(32,32,0,32,32,32); r.addColorStop(0,css(col,1)); r.addColorStop(0.18,css(col,0.55)); r.addColorStop(0.5,css(col,0.14)); r.addColorStop(1,css(col,0)); g.fillStyle = r; g.fillRect(0,0,64,64); return c; }
  var GW = glow([255,255,255]), GWARM = glow([255,190,110]), GCOOL = glow([190,212,255]), GRED = glow([255,40,40]), GGREEN = glow([60,255,110]);
  var LIT = mixC(mixC([92,106,152],[255,206,166],sm(0,0.5,tw)),[255,255,255],sm(0.5,1,tw));
  var SHD = mixC(mixC([20,28,58],[112,92,142],sm(0,0.5,tw)),[148,168,204],sm(0.5,1,tw));
  function bakeCloud(seed){
    var W0 = 380, H0 = 160, c = mk(W0,H0), g = c.getContext("2d"), i, puffs = [];
    var s0 = rs; rs = seed;
    for(i = 0; i < 30; i++){ var px = 0.12 + 0.76*R(), env = Math.sin(Math.PI*px); puffs.push({x:px*W0, y:H0*(0.66 - 0.34*env*R()), r:H0*(0.1 + 0.2*env*(0.45+0.55*R()))}); }
    rs = s0;
    function pass(col, dy, sc, a){ puffs.forEach(function(p){ var r = p.r*sc, gr = g.createRadialGradient(p.x, p.y+dy*p.r, 0, p.x, p.y+dy*p.r, r); gr.addColorStop(0,css(col,a)); gr.addColorStop(0.55,css(col,a*0.6)); gr.addColorStop(1,css(col,0)); g.fillStyle = gr; g.fillRect(p.x-r, p.y+dy*p.r-r, r*2, r*2); }); }
    pass(SHD, 0.18, 1.12, 0.95); pass(mixC(SHD,LIT,0.55), 0, 1.0, 0.8); pass(LIT, -0.3, 0.78, 0.9);
    g.globalCompositeOperation = "destination-out"; var fl = g.createLinearGradient(0,H0*0.7,0,H0*0.9); fl.addColorStop(0,"rgba(0,0,0,0)"); fl.addColorStop(1,"rgba(0,0,0,1)"); g.fillStyle = fl; g.fillRect(0,H0*0.7,W0,H0*0.3);
    return c;
  }
  var CL = [1,2,3,4,5,6].map(function(k){ return bakeCloud(k*7919+13); });
  var clouds = [], i;
  for(i = 0; i < 16; i++) clouds.push({x:R(), y:R(), s:0.6 + R()*1.1, spr:CL[(R()*6)|0], l:i%3});
  var stars = []; for(i = 0; i < 260; i++) stars.push({x:R(), y:Math.pow(R(),1.4)*0.62, r:0.5 + R()*1.3, w:R()*6, b:0.35 + R()*0.65});
  /* city lights: clusters of street grids + highways, in world units (X sideways, D depth) */
  var CYC = 13, cities = [], roads = [], k, j;
  for(k = 0; k < 44; k++){
    var cx0 = (R()-0.5)*15, cd0 = Math.pow(R(),1.35)*CYC, big = R() < 0.3, rows = big ? 7 + ((R()*5)|0) : 3 + ((R()*4)|0), cols = big ? 9 + ((R()*6)|0) : 4 + ((R()*5)|0), sx = 0.05 + R()*0.05, sz = 0.045 + R()*0.05, ang = (R()-0.5)*0.9, pts = [];
    for(j = 0; j < rows*cols; j++){ var ix = (j%cols) - cols/2, iz = ((j/cols)|0) - rows/2, ds = Math.hypot(ix/cols, iz/rows); if(R() > 0.9 - ds*0.9) continue; var ux = ix*sx + (R()-0.5)*sx*0.4, uz = iz*sz + (R()-0.5)*sz*0.4; pts.push({dx:ux*Math.cos(ang) - uz*Math.sin(ang), dz:ux*Math.sin(ang) + uz*Math.cos(ang), b:0.5 + R()*0.5, w:R()}); }
    cities.push({x:cx0, d:cd0, pts:pts, rad:Math.max(cols*sx, rows*sz)*0.8, big:big});
  }
  for(k = 0; k < 10; k++){ var a = cities[(R()*cities.length)|0], b2 = cities[(R()*cities.length)|0]; if(a === b2 || Math.abs(a.d-b2.d) > 4.5) continue; var n = 28, line = []; for(j = 0; j <= n; j++) line.push({x:a.x + (b2.x-a.x)*j/n, d:a.d + (b2.d-a.d)*j/n, w:R()}); roads.push(line); }
  var tileCache = {};
  function hash(a,b){ var h = Math.sin(a*127.1 + b*311.7)*43758.5453; return h - Math.floor(h); }
  var FIELD = [[84,126,62],[112,146,72],[146,152,86],[172,160,102],[96,120,72],[72,106,84],[130,138,76],[158,134,92]];
  /* ground-level skyline */
  var sky1 = [], sky2 = []; for(i = 0; i < 42; i++) sky1.push({x:i/42 + R()*0.01, w:0.014 + R()*0.022, h:0.03 + R()*0.1, win:R()});
  for(i = 0; i < 20; i++) sky2.push({x:i/20 + R()*0.02, w:0.02 + R()*0.03, h:0.02 + R()*0.05, win:R()});
  /* ---------- sky ---------- */
  function skyFill(x,W,H,hy){
    var g = x.createLinearGradient(0,0,0,hy); g.addColorStop(0,css(SKY.z)); g.addColorStop(0.55,css(SKY.m)); g.addColorStop(1,css(SKY.h)); x.fillStyle = g; x.fillRect(0,0,W,hy+2);
  }
  function celestial(x,W,H,hy,t){
    var sunX = W*(0.16 + 0.68*clamp((hr-6)/12,0,1)), sunY = hy - Math.max(alt,0.03)*H*0.34;
    x.save();
    if(tw < 0.99){ var sa = (1-tw); x.globalAlpha = 1; stars.forEach(function(s){ var a = sa*s.b*(0.6 + 0.4*Math.sin(t*1.6 + s.w)); if(a < 0.04) return; x.fillStyle = "rgba(255,255,255,"+a.toFixed(3)+")"; x.beginPath(); x.arc(s.x*W, s.y*hy, s.r*0.8, 0, 6.3); x.fill(); if(s.r > 1.5){ x.globalAlpha = a*0.5; x.drawImage(GCOOL, s.x*W-6, s.y*hy-6, 12, 12); x.globalAlpha = 1; } });
      if(tw < 0.4){ x.globalCompositeOperation = "lighter"; var mg = x.createLinearGradient(W*0.1,0,W*0.9,hy*0.8); mg.addColorStop(0,"rgba(120,140,200,0)"); mg.addColorStop(0.5,"rgba(150,165,225,"+(0.1*(1-tw*2.5)).toFixed(3)+")"); mg.addColorStop(1,"rgba(120,140,200,0)"); x.fillStyle = mg; x.fillRect(0,0,W,hy); x.globalCompositeOperation = "source-over"; } }
    if(tw < 0.55){ var mx = W*0.76, my = H*0.15, mr = W*0.032, ma = 1 - tw*1.4; x.globalAlpha = clamp(ma,0,1); x.drawImage(GCOOL, mx-mr*6, my-mr*6, mr*12, mr*12); x.fillStyle = "#e9eefc"; x.beginPath(); x.arc(mx,my,mr,0,6.3); x.fill(); x.fillStyle = "rgba(140,150,180,.28)"; [[-0.3,-0.2,0.28],[0.25,0.1,0.22],[-0.05,0.35,0.18]].forEach(function(c){ x.beginPath(); x.arc(mx+c[0]*mr, my+c[1]*mr, c[2]*mr, 0, 6.3); x.fill(); }); x.globalAlpha = 1; }
    if(tw > 0.15){ var warm = 1 - sm(0.5,1,tw), ga = clamp(tw*1.3,0,1), r1 = H*(0.34 + 0.24*warm); var gr = x.createRadialGradient(sunX,sunY,0,sunX,sunY,r1); gr.addColorStop(0,css(mixC([255,248,228],[255,176,96],warm),0.9*ga)); gr.addColorStop(0.12,css(mixC([255,244,214],[255,160,84],warm),0.5*ga)); gr.addColorStop(0.45,css(mixC([255,240,210],[255,130,70],warm),0.14*ga)); gr.addColorStop(1,css([255,140,70],0)); x.fillStyle = gr; x.fillRect(0,0,W,hy+H*0.1); x.fillStyle = css(mixC([255,252,240],[255,214,150],warm)); x.globalAlpha = ga; x.beginPath(); x.arc(sunX,sunY,W*0.014,0,6.3); x.fill(); x.globalAlpha = 1; }
    x.restore(); return {sx:sunX, sy:sunY};
  }
  function cloudLayer(x,W,H,t,band,y0,y1,speed,alphaK,scK){
    var span = W*1.8;
    clouds.forEach(function(c){ if(c.l !== band) return; var cx = (((c.x*span - speed*t) % span) + span) % span - W*0.4, cy = y0 + (y1-y0)*c.y, w = c.spr.width*c.s*scK*(W/420), h = c.spr.height*c.s*scK*(W/420)*(band === 0 ? 0.55 : 1);
      var fade = band === 0 ? 0.55 : 1; x.globalAlpha = clamp(alphaK*fade*(0.75 + 0.25*c.s), 0, 1); x.drawImage(c.spr, cx - w/2, cy - h/2, w, h); }); x.globalAlpha = 1;
  }
  /* ---------- aerial (cruise) ground ---------- */
  function proj(W,H,hy,X,D){ var sc = 1/D; return [W/2 + X*sc*W*0.56, hy + sc*(H-hy)*1.18]; }
  function aerialGround(x,W,H,hy,t,sp){
    var g = x.createLinearGradient(0,hy,0,H), gn = mixC([4,8,16],[8,14,24],0.5); g.addColorStop(0,css(mixC(gn,SKY.h,0.18))); g.addColorStop(1,css(gn)); x.fillStyle = g; x.fillRect(0,hy,W,H-hy);
    var scroll = sp*t, ST = 0.6, su = scroll/ST, f = su - Math.floor(su), id0 = Math.floor(su), dayk = clamp(tw*1.25,0,1), jj, ii;
    if(dayk > 0.02){
      x.globalAlpha = dayk;
      var far = mixC([118,140,98],HAZE,0.5); x.fillStyle = css(far); x.fillRect(0,hy,W,(H-hy)*0.06);
      for(jj = 15; jj >= 0; jj--){ var D1 = 1 + (jj - f)*ST, D2 = D1 + ST, id = id0 - jj; if(D2 < 1.02) continue; if(D1 < 1) D1 = 1;
        var xm = Math.ceil((0.95*D2)/ST) + 1;
        for(ii = -xm; ii < xm; ii++){ var hb = hash(Math.floor(ii/3), Math.floor(id/3)), hc = hash(ii, id), col = FIELD[(hb*FIELD.length)|0]; if(hb > 0.94) col = [58,98,142]; if(hb < 0.05) col = [124,114,94];
          var kk = 0.9 + hc*0.18 + 0.05*Math.sin(ii*0.7+id*0.4), light = mixC([255,150,90],[255,255,255],sm(0.55,1,tw)), c2 = [col[0]*kk*light[0]/255, col[1]*kk*light[1]/255, col[2]*kk*light[2]/255];
          var X0 = ii*ST, X1 = X0 + ST, p1 = proj(W,H,hy,X0,D1), p2 = proj(W,H,hy,X1,D1), p3 = proj(W,H,hy,X1,D2), p4 = proj(W,H,hy,X0,D2);
          x.fillStyle = css(c2); x.beginPath(); x.moveTo(p1[0]-0.5,p1[1]+0.6); x.lineTo(p2[0]+0.5,p2[1]+0.6); x.lineTo(p3[0]+0.5,p3[1]-0.6); x.lineTo(p4[0]-0.5,p4[1]-0.6); x.closePath(); x.fill();
          if(hc < 0.1 && D1 < 8){ x.strokeStyle = "rgba(218,202,166,"+(0.55*(1-D1/8)).toFixed(2)+")"; x.lineWidth = Math.max(0.6, 2.2/D1); x.beginPath(); x.moveTo(p1[0],p1[1]); x.lineTo(p2[0],p2[1]); x.stroke(); } } }
      x.globalAlpha = 1;
    }
    var hz = x.createLinearGradient(0,hy,0,hy+(H-hy)*0.62); hz.addColorStop(0,css(HAZE,0.85)); hz.addColorStop(0.35,css(HAZE,0.42)); hz.addColorStop(1,css(HAZE,0)); x.fillStyle = hz; x.fillRect(0,hy,W,(H-hy)*0.62);
    var la = clamp(1.25 - tw*1.5, 0, 1);
    if(la > 0.02){
      x.globalCompositeOperation = "lighter";
      cities.forEach(function(c, ci){ var D = ((c.d - scroll) % CYC + CYC) % CYC + 1; if(D > 14.5) return; var pp = proj(W,H,hy,c.x,D), sc = 1/D; x.globalAlpha = la*0.5*(1 - sm(9,14.5,D)); var r = c.rad*sc*W*1.25; x.drawImage(GWARM, pp[0]-r, pp[1]-r*0.5, r*2, r); });
      cities.forEach(function(c, ci){ var base = ((c.d - scroll) % CYC + CYC) % CYC + 1; c.pts.forEach(function(p, pi){ if(lite && (pi&1)) return; var D = base + p.dz; if(D < 1 || D > 14.5) return; var pp = proj(W,H,hy,c.x + p.dx, D), sc = 1/D, a = la*p.b*(1 - sm(8.5,14.5,D))*(0.82 + 0.18*Math.sin(t*3 + p.w*20)); if(pp[0] < -20 || pp[0] > W+20) return; if(D > 6.5){ x.fillStyle = "rgba("+(p.w < 0.6 ? "255,205,128" : "255,236,190")+","+a.toFixed(2)+")"; x.fillRect(pp[0], pp[1], 1.4, 1.4); } else { var r = 1.2 + 3.6*sc; x.globalAlpha = a; x.drawImage(p.w < 0.75 ? GWARM : GW, pp[0]-r*2, pp[1]-r*2, r*4, r*4); } }); });
      roads.forEach(function(line){ line.forEach(function(p, pi){ if(lite && (pi&1)) return; var D = ((p.d - scroll) % CYC + CYC) % CYC + 1; if(D > 14.5) return; var pp = proj(W,H,hy,p.x,D), sc = 1/D; x.globalAlpha = la*0.7*(1 - sm(8.5,14.5,D)); if(D > 6.5){ x.fillStyle = "rgba(255,210,140,"+x.globalAlpha.toFixed(2)+")"; x.fillRect(pp[0],pp[1],1.2,1.2); } else { var r = 0.9 + 2.6*sc; x.drawImage(GWARM, pp[0]-r*1.6, pp[1]-r*1.6, r*3.2, r*3.2); } }); });
      x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    }
  }
  /* ---------- ground-level (take-off / landing) ---------- */
  function groundScene(x,W,H,st,sv,gy,L,t){
    var hy = gy - L*0.08, i2;
    var tg = x.createLinearGradient(0,hy-H*0.04,0,hy); tg.addColorStop(0,css(HAZE,0)); tg.addColorStop(1,css(HAZE,0.8)); x.fillStyle = tg; x.fillRect(0,hy-H*0.04,W,H*0.04);
    var far = mixC(HAZE, [18,26,44], 0.55 - 0.25*tw), near = mixC(HAZE,[10,16,30],0.8 - 0.3*tw), wl = 1 - tw;
    function bldgs(arr, col, par, hgt){ x.fillStyle = css(col); var span = W*1.4; arr.forEach(function(b){ var bx = ((b.x*span - sv*par) % span + span) % span - W*0.2, bw = b.w*W, bh = b.h*H*hgt; x.fillRect(bx, hy-bh, bw, bh+2);
      if(wl > 0.1 && bh > 8) { x.fillStyle = "rgba(255,214,140,"+(0.5*wl).toFixed(2)+")"; for(var yy = hy-bh+3; yy < hy-3; yy += 5) for(var xx = bx+2; xx < bx+bw-2; xx += 4) if(((xx*7 + yy*13 + b.win*997)|0)%5 === 0) x.fillRect(xx,yy,1.5,2); x.fillStyle = css(col); } }); }
    bldgs(sky1, far, 0.012, 1); bldgs(sky2, near, 0.04, 1);
    var tx = ((0.62*W*1.4 - sv*0.04) % (W*1.4) + W*1.4) % (W*1.4) - W*0.2;               /* control tower */
    x.fillStyle = css(near); x.fillRect(tx, hy-H*0.075, 6, H*0.075); x.fillRect(tx-9, hy-H*0.092, 24, H*0.02); if(wl > 0.1){ x.fillStyle = "rgba(255,230,160,"+(0.8*wl)+")"; x.fillRect(tx-7, hy-H*0.088, 20, 3); }
    if(Math.sin(t*5) > 0.3){ x.globalAlpha = 0.9; x.drawImage(GGREEN, tx-8, hy-H*0.092-14, 28, 28); x.globalAlpha = 1; }
    var gg = x.createLinearGradient(0,hy,0,gy+L*0.19); var grass = mixC([8,18,14],[74,112,60],tw*tw); gg.addColorStop(0,css(mixC(grass,HAZE,0.45))); gg.addColorStop(1,css(shade(grass,0.8))); x.fillStyle = gg; x.fillRect(0,hy,W,gy+L*0.19-hy);
    var ty = gy + L*0.19, tgr = x.createLinearGradient(0,ty,0,H); var tar = mixC([20,22,30],[62,66,74],tw); tgr.addColorStop(0,css(mixC(tar,HAZE,0.25))); tgr.addColorStop(0.35,css(tar)); tgr.addColorStop(1,css(shade(tar,0.65))); x.fillStyle = tgr; x.fillRect(0,ty,W,H-ty);
    x.fillStyle = "rgba(255,255,255,"+(0.07+0.05*tw)+")"; for(i2 = 0; i2 < 6; i2++){ var by = ty + (H-ty)*Math.pow((i2+1)/6.5,1.6); x.fillRect(0,by,W,1); }
    var dashY = ty + (H-ty)*0.2, dw = W*0.16, dgap = W*0.12; x.fillStyle = "rgba(240,240,236,"+(0.55+0.3*tw)+")"; for(i2 = -2; i2 < 12; i2++){ var dx = ((i2*(dw+dgap) - sv) % ((dw+dgap)*11) + (dw+dgap)*11) % ((dw+dgap)*11) - dw*2; x.fillRect(dx, dashY, dw, Math.max(4,H*0.008)); }
    x.fillStyle = "rgba(255,255,255,"+(0.2+0.2*tw)+")"; x.fillRect(0,ty+2,W,2);
    var edge = ty + 14, lights = function(yy, sz, par, col, spacing, a){ var step = spacing, off = ((sv*par) % step + step) % step; for(var lx = -off; lx < W+step; lx += step){ x.globalAlpha = a; x.drawImage(col, lx-sz, yy-sz, sz*2, sz*2); } x.globalAlpha = 1; };
    x.globalCompositeOperation = "lighter"; var la2 = clamp(1.2 - tw*1.3,0,1); if(la2 > 0.03){ lights(edge, 7, 1, GW, W*0.11, la2); lights(ty + (H-ty)*0.7, 14, 1.9, GW, W*0.2, la2); lights(ty+6, 5, 0.9, GCOOL, W*0.08, la2*0.7);
      x.globalAlpha = la2*0.16; for(i2 = 0; i2 < 9; i2++){ var sx2 = ((i2*W*0.2 - sv*1.9) % (W*1.8) + W*1.8) % (W*1.8) - W*0.2; x.drawImage(GW, sx2-8, ty+(H-ty)*0.7, 16, (H-ty)*0.3); } x.globalAlpha = 1; }
    x.globalCompositeOperation = "source-over";
  }
  /* ---------- the airliner ---------- */
  function drawPlane(x,L,pst){
    var hb = L*(jet ? 0.05 : 0.056), t = pst.t, k = 0, w;
    var nightK = 1 - tw, twK = 1 - Math.abs(tw-0.5)*2;
    x.save();
    /* contrail */
    if(pst.contrail && tw > 0.3){ var cl = x.createLinearGradient(-L*0.5,0,-L*1.6,0); cl.addColorStop(0,"rgba(255,255,255,.42)"); cl.addColorStop(1,"rgba(255,255,255,0)"); x.fillStyle = cl; [[-0.04*L, 2.0],[ -0.04*L, 1.7]].slice(0,1).forEach(function(c){ x.beginPath(); x.moveTo(-L*0.1, hb*1.95); x.lineTo(-L*1.6, hb*1.5); x.lineTo(-L*1.6, hb*2.6); x.closePath(); x.fill(); }); }
    var flap = pst.flap || 0;
    var finH = jet ? 4.5 : 4.7;
    /* tail fin */
    var fg = x.createLinearGradient(-L*0.46,0,-L*0.26,0); fg.addColorStop(0,css(shade(C1,0.78))); fg.addColorStop(1,css(C1));
    x.fillStyle = fg; x.beginPath(); x.moveTo(-L*0.2,-hb*0.8); x.lineTo(-L*0.37,-hb*finH); x.lineTo(-L*0.455,-hb*finH); x.lineTo(-L*0.5,-hb*0.3); x.closePath(); x.fill();
    x.strokeStyle = "rgba(255,255,255,.22)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-L*0.2,-hb*0.8); x.lineTo(-L*0.37,-hb*finH); x.stroke();
    x.strokeStyle = "rgba(0,0,0,.25)"; x.lineWidth = 1; x.beginPath(); x.moveTo(-L*0.44,-hb*finH*0.96); x.lineTo(-L*0.485,-hb*0.45); x.stroke();
    var lx = -L*0.385, ly = -hb*finH*0.5; x.fillStyle = "rgba(255,255,255,.92)"; x.beginPath(); x.arc(lx,ly,hb*0.62,0,6.3); x.fill(); x.fillStyle = css(shade(C1,0.9)); x.font = "800 "+(hb*0.92).toFixed(1)+"px Barlow, Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("B", lx, ly+hb*0.04);
    /* far tailplane + engines behind */
    x.fillStyle = css(mixC([150,158,170],[60,66,84],nightK)); x.beginPath(); x.moveTo(-L*0.4,-hb*0.35); x.lineTo(-L*0.47,-hb*0.35); x.lineTo(-L*0.56,-hb*1.55); x.lineTo(-L*0.5,-hb*1.55); x.closePath(); x.fill();
    if(jet){ x.fillStyle = css(mixC([120,128,140],[40,46,60],nightK)); x.beginPath(); x.moveTo(-L*0.34,-hb*0.4); x.lineTo(-L*0.46,-hb*0.4); x.lineTo(-L*0.47,-hb*1.0); x.lineTo(-L*0.33,-hb*1.0); x.closePath(); x.fill(); }
    /* near wing */
    var wy0 = hb*0.72, wy1 = hb*(jet ? 3.0 : 3.5), flex = Math.sin(t*1.9)*hb*0.12, wg = x.createLinearGradient(0,wy0,0,wy1);
    wg.addColorStop(0,css(mixC([70,76,96],[236,240,246],tw))); wg.addColorStop(1,css(mixC([36,42,60],[168,178,192],tw)));
    x.fillStyle = wg; x.beginPath(); x.moveTo(L*0.07,wy0); x.lineTo(-L*0.3,wy1+flex); x.lineTo(-L*0.375,wy1+flex); x.lineTo(-L*0.115,wy0+hb*0.1); x.closePath(); x.fill();
    x.strokeStyle = "rgba(255,255,255,"+(0.35*tw+0.12)+")"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(L*0.07,wy0); x.lineTo(-L*0.3,wy1+flex); x.stroke();
    x.strokeStyle = "rgba(0,0,0,.22)"; x.lineWidth = 0.8; for(k = 1; k < 5; k++){ var u = k/5; x.beginPath(); x.moveTo(L*0.07 - (L*0.37)*u*0.97, wy0 + (wy1-wy0)*u + flex*u); x.lineTo(-L*0.115 - (L*0.26)*u, wy0 + hb*0.1 + (wy1-wy0-hb*0.1)*u + flex*u); x.stroke(); }
    if(flap > 0.02){ x.fillStyle = css(mixC([50,56,74],[190,198,210],tw)); x.beginPath(); x.moveTo(-L*0.115,wy0+hb*0.1); x.lineTo(-L*0.115 - L*0.15, wy0 + (wy1-wy0)*0.55 + flex*0.5); x.lineTo(-L*0.115 - L*0.15 - L*0.025*flap, wy0 + (wy1-wy0)*0.55 + flex*0.5 + hb*0.55*flap); x.lineTo(-L*0.115 - L*0.025*flap, wy0+hb*0.1+hb*0.55*flap); x.closePath(); x.fill(); }
    x.fillStyle = css(C1); x.beginPath(); x.moveTo(-L*0.3,wy1+flex); x.lineTo(-L*0.375,wy1+flex); x.lineTo(-L*0.41,wy1+flex-hb*1.25); x.lineTo(-L*0.365,wy1+flex-hb*1.25); x.closePath(); x.fill();
    /* near engine */
    var ex, ey, er = hb*0.56, elen = L*0.115;
    if(!jet){ ex = L*0.015; ey = hb*2.05 + flex*0.4; x.fillStyle = css(mixC([50,56,72],[120,128,142],tw)); x.beginPath(); x.moveTo(ex-elen*0.2,ey-er*0.9); x.lineTo(ex+elen*0.2,ey-er*0.9); x.lineTo(ex+elen*0.3,wy0+(wy1-wy0)*0.38); x.lineTo(ex-elen*0.4,wy0+(wy1-wy0)*0.36); x.closePath(); x.fill(); }
    else { ex = -L*0.3; ey = -hb*0.1; x.fillStyle = css(mixC([50,56,72],[120,128,142],tw)); x.beginPath(); x.moveTo(ex-elen*0.3,ey-er*0.3); x.lineTo(ex+elen*0.3,ey-er*0.3); x.lineTo(ex+elen*0.35,-hb*0.1); x.lineTo(ex-elen*0.2,-hb*0.1); x.closePath(); x.fill(); }
    var eg = x.createLinearGradient(0,ey-er,0,ey+er); eg.addColorStop(0,css(mixC([120,134,170],[250,252,255],tw))); eg.addColorStop(0.45,css(mixC([70,80,112],[206,212,222],tw))); eg.addColorStop(1,css(mixC([30,36,56],[108,118,134],tw)));
    x.fillStyle = eg; x.beginPath(); x.moveTo(ex-elen*0.5,ey-er*0.8); x.quadraticCurveTo(ex-elen*0.5,ey-er*0.95,ex-elen*0.3,ey-er*0.98); x.lineTo(ex+elen*0.35,ey-er); x.quadraticCurveTo(ex+elen*0.52,ey-er*0.9,ex+elen*0.52,ey); x.quadraticCurveTo(ex+elen*0.52,ey+er*0.9,ex+elen*0.35,ey+er); x.lineTo(ex-elen*0.3,ey+er*0.95); x.quadraticCurveTo(ex-elen*0.5,ey+er*0.9,ex-elen*0.5,ey+er*0.6); x.closePath(); x.fill();
    var fgr = x.createRadialGradient(ex+elen*0.5,ey,0,ex+elen*0.5,ey,er); fgr.addColorStop(0,"#b9c2cd"); fgr.addColorStop(0.25,"#4a525e"); fgr.addColorStop(1,"#12151b"); x.fillStyle = fgr; x.beginPath(); x.ellipse(ex+elen*0.5,ey,er*0.34,er*0.98,0,0,6.3); x.fill();
    x.strokeStyle = "rgba(190,200,215,.25)"; x.lineWidth = 0.7; for(k = 0; k < 7; k++){ var aa = -1.2 + k*0.4; x.beginPath(); x.moveTo(ex+elen*0.5, ey); x.lineTo(ex+elen*0.5 + Math.cos(aa)*er*0.2, ey + Math.sin(aa)*er*0.95); x.stroke(); }
    x.fillStyle = css(C1); x.beginPath(); x.ellipse(ex+elen*0.4,ey,er*0.12,er*0.97,0,0,6.3); x.fill();
    /* landing gear (under fuselage) */
    if(pst.gear){ var gc = "#14171d"; x.fillStyle = gc; x.strokeStyle = gc; x.lineWidth = Math.max(2,hb*0.12);
      x.beginPath(); x.moveTo(L*0.3, hb*0.9); x.lineTo(L*0.3, hb*3.0); x.stroke(); wheel(L*0.3, hb*3.0, hb*0.42);
      x.beginPath(); x.moveTo(-L*0.02, hb*1.1); x.lineTo(-L*0.02, hb*2.9); x.stroke(); wheel(-L*0.02-hb*0.3, hb*3.0, hb*0.46); wheel(-L*0.02+hb*0.3, hb*3.0, hb*0.46); }
    function wheel(wx,wyy,r){ var g2 = x.createRadialGradient(wx-r*0.2,wyy-r*0.2,0,wx,wyy,r); g2.addColorStop(0,"#4a505c"); g2.addColorStop(1,"#0c0e12"); x.fillStyle = g2; x.beginPath(); x.arc(wx,wyy,r,0,6.3); x.fill(); x.fillStyle = "#8a92a0"; x.beginPath(); x.arc(wx,wyy,r*0.36,0,6.3); x.fill(); }
    /* fuselage */
    x.beginPath(); x.moveTo(-L*0.5,-hb*0.25); x.bezierCurveTo(-L*0.42,-hb*0.92,-L*0.34,-hb,-L*0.24,-hb); x.lineTo(L*0.22,-hb); x.bezierCurveTo(L*0.38,-hb,L*0.48,-hb*0.55,L*0.5,hb*0.1); x.bezierCurveTo(L*0.5,hb*0.55,L*0.43,hb,L*0.3,hb); x.lineTo(-L*0.14,hb); x.bezierCurveTo(-L*0.3,hb,-L*0.42,hb*0.35,-L*0.5,-hb*0.05); x.closePath();
    x.save(); x.clip(); x.fillStyle = "#f4f6f9"; x.fillRect(-L*0.52,-hb*1.1,L*1.05,hb*2.3);
    x.fillStyle = css(C1); x.beginPath(); x.moveTo(-L*0.5,-hb*1.1); x.lineTo(-L*0.36,-hb*1.1); x.lineTo(-L*0.3,hb*1.1); x.lineTo(-L*0.5,hb*1.1); x.closePath(); x.fill();
    x.fillStyle = css(C1); x.beginPath(); x.moveTo(L*0.52,hb*0.16); x.lineTo(-L*0.08,hb*0.16); x.bezierCurveTo(-L*0.22,hb*0.16,-L*0.3,-hb*0.2,-L*0.4,-hb*0.62); x.lineTo(-L*0.4,-hb*0.38); x.bezierCurveTo(-L*0.3,-hb*0.02,-L*0.22,hb*0.38,-L*0.08,hb*0.38); x.lineTo(L*0.52,hb*0.38); x.closePath(); x.fill();
    x.fillStyle = css(C2); x.beginPath(); x.moveTo(L*0.52,hb*0.44); x.lineTo(-L*0.08,hb*0.44); x.bezierCurveTo(-L*0.2,hb*0.44,-L*0.28,hb*0.1,-L*0.4,-hb*0.24); x.lineTo(-L*0.4,-hb*0.18); x.bezierCurveTo(-L*0.28,hb*0.2,-L*0.2,hb*0.5,-L*0.08,hb*0.5); x.lineTo(L*0.52,hb*0.5); x.closePath(); x.fill();
    x.fillStyle = "rgba(70,80,92,.22)"; x.fillRect(L*0.46,-hb*1.1,L*0.1,hb*2.3);
    x.strokeStyle = "rgba(0,0,0,.07)"; x.lineWidth = 0.8; for(k = -6; k < 6; k++){ x.beginPath(); x.moveTo(k*L*0.07,-hb); x.lineTo(k*L*0.07,hb); x.stroke(); }
    var nw = jet ? 8 : 24, litW = 1 - tw, i3; for(i3 = 0; i3 < nw; i3++){ var wx = -L*0.3 + i3*(L*0.5/nw), wyy = -hb*0.42;
      x.fillStyle = litW > 0.35 ? "rgba(255,214,150,"+(0.55+0.4*litW)+")" : "#1a2536"; x.beginPath(); x.ellipse(wx,wyy,hb*0.12,hb*0.17,0,0,6.3); x.fill();
      if(litW <= 0.35){ x.fillStyle = "rgba(150,190,240,.35)"; x.beginPath(); x.ellipse(wx+hb*0.03,wyy-hb*0.04,hb*0.05,hb*0.07,0,0,6.3); x.fill(); } }
    var cg = x.createLinearGradient(L*0.4,-hb*0.62,L*0.45,-hb*0.3); cg.addColorStop(0,"#0b121c"); cg.addColorStop(1,"#243448"); x.fillStyle = cg; x.beginPath(); x.moveTo(L*0.405,-hb*0.62); x.lineTo(L*0.475,-hb*0.34); x.lineTo(L*0.44,-hb*0.26); x.lineTo(L*0.395,-hb*0.46); x.closePath(); x.fill();
    x.strokeStyle = "rgba(0,0,0,.28)"; x.lineWidth = 0.9; [[L*0.33,0.9],[-L*0.26,0.9]].forEach(function(d){ var dw = hb*0.3, dh = hb*1.05; x.strokeRect(d[0]-dw/2,-hb*0.8,dw,dh); });
    var sh = x.createLinearGradient(0,-hb,0,hb);
    sh.addColorStop(0,"rgba(255,255,255,"+(0.5*tw + 0.08)+")"); sh.addColorStop(0.28,"rgba(255,255,255,0)"); sh.addColorStop(0.62,"rgba(10,18,40,"+(0.12 + 0.28*nightK)+")"); sh.addColorStop(1,"rgba(6,10,26,"+(0.38 + 0.3*nightK)+")");
    x.fillStyle = sh; x.fillRect(-L*0.52,-hb*1.1,L*1.05,hb*2.3);
    if(nightK > 0.2){ x.fillStyle = "rgba(14,24,64,"+(0.5*nightK)+")"; x.fillRect(-L*0.52,-hb*1.1,L*1.05,hb*2.3); var cg2 = x.createLinearGradient(0,hb*0.2,0,hb); cg2.addColorStop(0,"rgba(255,170,90,0)"); cg2.addColorStop(1,"rgba(255,170,90,"+(0.3*nightK*(pst.cityGlow||0))+")"); x.fillStyle = cg2; x.fillRect(-L*0.52,hb*0.2,L*1.05,hb*0.9); }
    if(twK > 0.05){ var rg = x.createLinearGradient(-L*0.5,0,L*0.5,0); rg.addColorStop(0,"rgba(255,150,80,"+(0.3*twK)+")"); rg.addColorStop(1,"rgba(255,150,80,0)"); x.fillStyle = rg; x.fillRect(-L*0.52,-hb*1.1,L*1.05,hb*1.1); }
    x.restore();
    x.strokeStyle = "rgba(255,255,255,"+(0.5*tw+0.1)+")"; x.lineWidth = 1.1; x.beginPath(); x.moveTo(-L*0.2,-hb*0.97); x.lineTo(L*0.3,-hb*0.97); x.stroke();
    /* tailplane (near), rudder base, apu */
    var sg = x.createLinearGradient(0,-hb*0.3,0,hb*1.1); sg.addColorStop(0,css(mixC([84,92,116],[240,244,248],tw))); sg.addColorStop(1,css(mixC([44,50,70],[170,180,194],tw)));
    x.fillStyle = sg; x.beginPath(); x.moveTo(-L*0.4,-hb*0.1); x.lineTo(-L*0.48,-hb*0.1); x.lineTo(-L*0.6,hb*1.15+flex*0.3); x.lineTo(-L*0.52,hb*1.15+flex*0.3); x.closePath(); x.fill();
    x.fillStyle = "rgba(30,34,44,.9)"; x.beginPath(); x.ellipse(-L*0.5,-hb*0.1,hb*0.12,hb*0.2,0,0,6.3); x.fill();
    if(jet){ x.fillStyle = css(shade(C1,0.9)); x.beginPath(); x.moveTo(-L*0.33,-hb*finH); x.lineTo(-L*0.5,-hb*finH); x.lineTo(-L*0.53,-hb*(finH-0.3)); x.lineTo(-L*0.36,-hb*(finH-0.3)); x.closePath(); x.fill(); }
    /* lights */
    x.globalCompositeOperation = "lighter";
    var gl = (1 - tw*0.6), bc = (t*1.15)%1 < 0.1 ? 1 : 0, stb = ((t*1.4)%1 < 0.07 || ((t*1.4)%1 > 0.14 && (t*1.4)%1 < 0.21)) ? 1 : 0;
    function lamp(spr,px,py,r,a){ x.globalAlpha = a; x.drawImage(spr,px-r,py-r,r*2,r*2); x.globalAlpha = 1; }
    lamp(GGREEN, -L*0.335, wy1+flex-hb*0.2, hb*0.9, 0.9*gl); lamp(GRED, L*0.04, -hb*1.0, hb*1.5, bc*0.95); lamp(GW, -L*0.36, wy1+flex-hb*0.4, hb*2.2, stb*0.95); lamp(GW, -L*0.5, -hb*0.3, hb*1.8, stb*0.8);
    if(pst.beam > 0.02){ var bm = x.createLinearGradient(L*0.25,hb*1.0,L*1.6,hb*3.8); bm.addColorStop(0,"rgba(255,246,214,"+(0.5*pst.beam*(0.6+0.4*nightK))+")"); bm.addColorStop(1,"rgba(255,246,214,0)"); x.fillStyle = bm; x.beginPath(); x.moveTo(L*0.27,hb*0.95); x.lineTo(L*1.7,hb*2.4); x.lineTo(L*1.5,hb*6.2); x.closePath(); x.fill(); lamp(GW, L*0.28, hb*1.0, hb*1.6, 0.9*pst.beam); }
    x.globalCompositeOperation = "source-over";
    x.restore();
  }
  /* ---------- scenes ---------- */
  function aerial(x,W,H,t,alpha){
    var hy = H*0.44; x.save(); x.globalAlpha = alpha;
    skyFill(x,W,H,hy); var sun = celestial(x,W,H,hy,t);
    cloudLayer(x,W,H,t,0,hy-H*0.05,hy+H*0.035,14,0.5*(0.35 + 0.65*tw),0.9);
    aerialGround(x,W,H,hy,t,0.3);
    cloudLayer(x,W,H,t,1,hy+H*0.06,H*0.78,42,0.5,0.95);
    x.restore();
  }
  function frontClouds(x,W,H,t){ cloudLayer(x,W,H,t,2,H*0.7,H*1.02,150,0.22,1.5); }
  function post(x,W,H,sun,shake){
    var vg = x.createRadialGradient(W/2,H*0.5,Math.min(W,H)*0.3,W/2,H*0.5,Math.max(W,H)*0.75); vg.addColorStop(0,"rgba(0,0,0,0)"); vg.addColorStop(1,"rgba(0,0,10,"+(0.5 - 0.15*tw)+")"); x.fillStyle = vg; x.fillRect(0,0,W,H);
  }
  /* ---------- cabin window ---------- */
  function cabin(x,W,H,t){
    var ww = W*0.64, wh = H*0.38, wx = W/2 - ww/2, wy = H*0.36 - wh/2, cr = ww*0.3;
    function path(){ x.beginPath(); x.moveTo(wx+cr,wy); x.arcTo(wx+ww,wy,wx+ww,wy+wh,cr); x.arcTo(wx+ww,wy+wh,wx,wy+wh,cr); x.arcTo(wx,wy+wh,wx,wy,cr); x.arcTo(wx,wy,wx+ww,wy,cr); x.closePath(); }
    x.save(); path(); x.clip();
    var wgx = x.createLinearGradient(wx,wy+wh*0.75,wx+ww,wy+wh*0.4), by = Math.sin(t*1.6)*3; wgx.addColorStop(0,css(mixC([40,46,64],[200,208,220],tw))); wgx.addColorStop(1,css(mixC([70,78,100],[232,238,246],tw)));
    x.fillStyle = wgx; x.beginPath(); x.moveTo(wx-10,wy+wh*0.97+by); x.lineTo(wx+ww*0.2,wy+wh*0.74+by); x.lineTo(wx+ww+10,wy+wh*0.52+by); x.lineTo(wx+ww+10,wy+wh+10); x.lineTo(wx-10,wy+wh+10); x.closePath(); x.fill();
    x.strokeStyle = "rgba(0,0,0,.25)"; x.lineWidth = 1; for(var i4 = 1; i4 < 6; i4++){ x.beginPath(); x.moveTo(wx+ww*i4*0.18, wy+wh*(0.9 - i4*0.07)+by); x.lineTo(wx+ww*i4*0.18+4, wy+wh+10); x.stroke(); }
    x.globalCompositeOperation = "lighter"; var blink = (t*1.2)%1 < 0.12; x.globalAlpha = blink ? 1 : 0.35; x.drawImage(GRED, wx+ww*0.1-18, wy+wh*0.84+by-18, 36, 36); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    var rf = x.createLinearGradient(wx,wy,wx+ww*0.7,wy+wh); rf.addColorStop(0,"rgba(255,255,255,.12)"); rf.addColorStop(0.35,"rgba(255,255,255,0)"); x.fillStyle = rf; x.fillRect(wx,wy,ww,wh);
    x.restore();
    x.save(); x.beginPath(); x.rect(0,0,W,H); x.moveTo(wx+cr,wy); x.arcTo(wx+ww,wy,wx+ww,wy+wh,cr); x.arcTo(wx+ww,wy+wh,wx,wy+wh,cr); x.arcTo(wx,wy+wh,wx,wy,cr); x.arcTo(wx,wy,wx+ww,wy,cr); x.closePath();
    var wall = x.createLinearGradient(0,0,0,H); wall.addColorStop(0,"#1b1d27"); wall.addColorStop(0.6,"#232532"); wall.addColorStop(1,"#2c2a2e"); x.fillStyle = wall; x.fill("evenodd");
    path(); x.lineWidth = 9; var fr = x.createLinearGradient(wx,wy,wx,wy+wh); fr.addColorStop(0,"#4a4f60"); fr.addColorStop(1,"#171922"); x.strokeStyle = fr; x.stroke(); x.lineWidth = 2; x.strokeStyle = "rgba(255,255,255,.12)"; x.stroke();
    x.restore();
    var sg2 = x.createLinearGradient(0,H*0.62,0,H); sg2.addColorStop(0,"rgba(255,190,120,0)"); sg2.addColorStop(1,"rgba(255,190,120,"+(0.08 + 0.1*(1-tw))+")"); x.fillStyle = sg2; x.fillRect(0,H*0.62,W,H*0.38);
  }
  /* ---------- main entry ---------- */
  var lastT = -1, ema = 0.016, lite = false;
  function draw(x,W,H,st,K){
    if(lastT >= 0){ var dtm = Math.min(0.2, Math.max(0, st.clk - lastT)); ema = ema*0.96 + dtm*0.04; lite = ema > 0.036 && st.clk > 2; } lastT = st.clk;
    var t = st.clk, L = Math.min(W*0.95,400), gy = H*0.68, px = W/2, py = H*0.6, pitch = 0, gear = false, flap = 0, beam = 0, contrail = false, w, u, sv = 0, shake = 0, cg = 0, sun = null;
    var TAKE = K.TAKE, LAND = K.LAND, aerialAlpha = 0, groundAlpha = 0;
    if(st.ph === "take"){ u = st.t/TAKE; px = W*(0.2 + 0.3*u*u); pitch = st.t < 2.7 ? 0 : Math.min(0.26,(st.t-2.7)*0.17); py = gy - (st.t < 2.7 ? 0 : Math.pow((st.t-2.7)/1.5,1.6)*H*0.1); gear = st.t < 3.4; flap = 1; beam = 1 - sm(3.4,3.9,st.t); sv = W*1.6*st.t*st.t; shake = st.t < 2.7 ? Math.min(1,st.t/1.5)*0.9 : 0.2; groundAlpha = 1; }
    else if(st.ph === "cruise"){ py = H*0.6 + Math.sin(t*1.6)*6; pitch = Math.sin(t*0.9)*0.02; contrail = true; cg = 1; aerialAlpha = 1; groundAlpha = 1 - sm(0,1.0,st.t + (st.cr > 0 ? 9 : 0)); if(st.cr < 0.001 && st.t < 1) { groundAlpha = 1 - sm(0,1.0,st.t); } else groundAlpha = 0; shake = 0.12; }
    else { w = st.t/LAND; px = W*(0.5 - (w > 0.78 ? Math.min(1,(w-0.78)/0.22)*0.05 : 0)); py = H*0.6 + (gy - H*0.6)*Math.pow(Math.min(1,w/0.78),1.4); pitch = w < 0.7 ? -0.1*(1-w/0.7) + 0.04 : 0.02; gear = w > 0.25; flap = sm(0.1,0.4,w); beam = gear ? 1 : 0; var wr = Math.max(0,w-0.78), sp = w < 0.78 ? 1 : Math.max(0.12, 1 - wr/0.22*0.88); sv = W*9*(Math.min(w,0.78) + (wr > 0 ? wr - 0.88*wr*wr/(2*0.22) : 0)); groundAlpha = sm(0.0,0.9,st.t); aerialAlpha = 1 - groundAlpha; shake = w > 0.78 ? 0.8*sp : 0.25; cg = aerialAlpha; }
    x.save();
    if(shake > 0){ x.translate(Math.sin(t*37)*shake*1.4, Math.cos(t*29)*shake*1.1); }
    if(st.ph === "cruise" && st.t < 1.0 && !st.cr){ }
    if(aerialAlpha > 0.01 || st.ph === "cruise"){ aerial(x,W,H,t,1); }
    if(st.ph === "take" || st.ph === "land" || (st.ph === "cruise" && groundAlpha > 0.01)){ x.save(); x.globalAlpha = (st.ph === "cruise") ? groundAlpha : groundAlpha; skyFill(x,W,H,gy); celestial(x,W,H,gy,t); groundScene(x,W,H,st,sv,gy,L,t); x.restore(); }
    if(st.ph === "take" || st.ph === "land"){ /* soft plane shadow on the tarmac */
      var ty = gy + L*0.19, alt2 = Math.max(0,(ty - (py + L*0.19))/ (H*0.4)), sa = clamp(0.4*(1-alt2),0,0.4)*(0.25+0.75*tw); if(sa > 0.01){ var sw = L*0.42*(1+alt2*0.6); var sgd = x.createRadialGradient(px,ty+6,0,px,ty+6,sw); sgd.addColorStop(0,"rgba(0,0,0,"+sa+")"); sgd.addColorStop(1,"rgba(0,0,0,0)"); x.save(); x.translate(0,0); x.scale(1,0.11); x.translate(0,(ty+6)/0.11 - (ty+6)); x.fillStyle = sgd; x.fillRect(px-sw,ty+6-sw,sw*2,sw*2); x.restore(); } }
    if(!st.cabin){ x.save(); x.translate(px,py); x.rotate(-pitch); drawPlane(x,L,{t:t,gear:gear,flap:flap,beam:beam,contrail:contrail,cityGlow:cg}); x.restore(); if(st.ph === "cruise" && !lite) frontClouds(x,W,H,t); }
    x.restore();
    if(st.cabin) cabin(x,W,H,t);
    post(x,W,H,sun,shake);
  }
  return {draw:draw};
}

function cinematic(o, done){
  cssOnce();
  var root = (S && S.root) || document.body, over = h("div", "fwf"), cv = h("canvas"); over.appendChild(cv); root.appendChild(over);
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5), Wd = 0, Ht = 0, x = cv.getContext("2d"), alive = true;
  function size(){ Wd = Math.max(240, innerWidth); Ht = Math.max(320, innerHeight); cv.width = Wd*dpr; cv.height = Ht*dpr; } size(); window.addEventListener("resize", size);
  var jet = !!o.jet, lv = LIV[o.livery] || LIV.buzz_air, hr = new Date().getHours() + new Date().getMinutes()/60, night = hr < 6 || hr >= 18;
  var TOTAL_MIN = jet ? 45 : 60, TAKE = 4.2, CRUISE = 12, LAND = 4.8;
  var st = {ph:"take", t:0, cr:0, hold:false, cabin:false, clk:0, last:0};
  var G = null; try{ G = makeFlightGfx({jet:jet, c1:lv[0], c2:lv[1], hour:hr}); }catch(e){ G = null; try{ console.warn("fw flight gfx", e); }catch(_){} }
  /* ---------- scenery ---------- */
  var R = rng(23), i, stars = [], clouds = [], blobs = [];
  for(i = 0; i < 70; i++) stars.push({x:R(), y:R()*0.5, r:0.6 + R()*1.2, w:R()*6});
  for(i = 0; i < 14; i++) clouds.push({x:R(), y:0.1 + R()*0.7, s:0.5 + R()*1.1, l:R() < 0.5 ? 0 : 1});
  for(i = 0; i < 80; i++){ var n = 8 + (R()*34 | 0), dd = [], k; for(k = 0; k < n; k++) dd.push([(R()-0.5)*46, (R()-0.5)*30]); blobs.push({x:R(), y:R(), d:dd, hue:R()}); }
  function gradient(a, b){ var gr = x.createLinearGradient(0,0,0,Ht); gr.addColorStop(0,a); gr.addColorStop(1,b); x.fillStyle = gr; x.fillRect(0,0,Wd,Ht); }
  function drawStars(t){ if(!night) return; stars.forEach(function(s){ x.fillStyle = "rgba(255,255,255," + (0.45 + 0.4*Math.sin(t*1.7 + s.w)) + ")"; x.fillRect(s.x*Wd, s.y*Ht, s.r, s.r); }); }
  function cloud(cx, cy, s){ x.fillStyle = night ? "rgba(160,175,220,.22)" : "rgba(255,255,255,.88)"; [[0,0,34],[30,-8,28],[-30,-4,26],[56,4,22],[-56,6,20]].forEach(function(c){ x.beginPath(); x.arc(cx+c[0]*s, cy+c[1]*s, c[2]*s, 0, 7); x.fill(); }); }
  function land(hy, t){
    var gr = x.createLinearGradient(0,hy,0,Ht); if(night){ gr.addColorStop(0,"#0b1630"); gr.addColorStop(1,"#0a140f"); } else { gr.addColorStop(0,"#7fae6a"); gr.addColorStop(1,"#4d7a3d"); } x.fillStyle = gr; x.fillRect(0,hy,Wd,Ht-hy);
    var span = Wd*1.6; blobs.forEach(function(b){ var d = b.y, sy = hy + d*d*(Ht-hy), sc = 0.3 + d*1.1, sx = ((b.x*span - t*50*(0.3+d)) % span + span) % span - Wd*0.3;
      if(night){ x.fillStyle = b.hue < 0.5 ? "rgba(255,206,110,.85)" : "rgba(255,236,170,.8)"; b.d.forEach(function(p){ x.fillRect(sx + p[0]*sc*1.6, sy + p[1]*sc*0.7, 1.6*sc + 0.6, 1.6*sc + 0.6); }); }
      else { x.fillStyle = b.hue < 0.5 ? "rgba(120,150,70,.35)" : "rgba(170,150,90,.3)"; x.fillRect(sx - 30*sc, sy - 8*sc, 60*sc, 16*sc); } });
  }
  function runway(gy, L, sv){
    x.fillStyle = night ? "#15171f" : "#3b3f47"; x.fillRect(0,gy+L*0.17,Wd,Ht); x.fillStyle = night ? "#f4f0d8" : "#e8e9ee";
    for(var j = 0; j < 12; j++){ var rx = ((j*Wd/6 - sv) % (Wd*2)); if(rx < -80) rx += Wd*2; x.fillRect(rx, gy+L*0.17+Ht*0.06, 70, 7); }
    if(night){ x.fillStyle = "#ffd36b"; for(var q = 0; q < 24; q++){ var lx = ((q*Wd/12 - sv*0.6) % (Wd*2)); if(lx < -10) lx += Wd*2; x.fillRect(lx, gy+L*0.17+2, 5, 5); } }
  }
  /* ---------- HUD ---------- */
  var clock = h("div","p clock"), fold = h("button","p fold"), card = h("div","p card"), acts = h("div","acts"), view = h("div","p view"), cam = h("button","p round cam"), hide = h("button","p hide"), dock = h("div","dock"), toast = h("div","toast"), bingo = h("div","p bingo");
  clock.innerHTML = (night ? ICO.moon : ICO.sun) + '<span class="tm"></span><small class="ap"></small>';
  fold.type = "button"; fold.innerHTML = ICO.chev; cam.type = "button"; cam.innerHTML = ICO.cam; hide.type = "button"; hide.innerHTML = ICO.eye;
  card.innerHTML = '<div class="veh">' + ICO.plane + '<span></span></div><div class="route"><b></b><span>\u2192</span><b></b></div><div class="bar"><i></i></div><div class="eta"></div><div class="st"></div>';
  card.querySelector(".veh span").textContent = o.label || (jet ? "Private jet" : "Flight");
  var rb = card.querySelectorAll(".route b"); rb[0].textContent = o.fromCode; rb[1].textContent = o.toCode;
  var bk = h("button",null); bk.type = "button"; bk.innerHTML = ICO.cloud + "<span>Keep cruising</span>"; var ln = h("button",null); ln.type = "button"; ln.innerHTML = ICO.land + "<span>Land now</span>"; acts.appendChild(bk); acts.appendChild(ln);
  var bOut = h("button","on"), bCab = h("button",null); bOut.type = bCab.type = "button"; bOut.innerHTML = "<b>\uD83D\uDC40</b>Out"; bCab.innerHTML = "<b>\uD83C\uDF89</b>Cabin"; view.appendChild(bOut); view.appendChild(bCab);
  var r1 = h("div","row"), r2 = h("div","row"), cb = h("button","chip"), cs = h("button","chip pl"); cb.type = cs.type = "button"; cb.innerHTML = '<i>\uD83C\uDFAF</i>Sky Bingo'; cs.innerHTML = ICO.users + "<span>Bring someone \u00B7 free seats</span>"; r1.appendChild(cb); r1.appendChild(cs);
  ["\uD83E\uDDFA|Snacks are on the house","\uD83C\uDF7D\uFE0F|Dinner is served","\uD83C\uDCCF|Cards shuffled. Deal me in"].forEach(function(m){ var b = h("button","mini",m.split("|")[0]); b.type = "button"; b.addEventListener("click", function(){ say(m.split("|")[1]); }); r2.appendChild(b); });
  dock.appendChild(r1); dock.appendChild(r2);
  [clock, fold, card, acts, view, cam, hide, dock, bingo, toast].forEach(function(e){ over.appendChild(e); });
  var tmEl = clock.querySelector(".tm"), apEl = clock.querySelector(".ap"), fillEl = card.querySelector(".bar i"), etaEl = card.querySelector(".eta"), stEl = card.querySelector(".st"), lastMin = -1, tt = 0;
  function say(t){ toast.textContent = t; toast.style.opacity = 1; clearTimeout(tt); tt = setTimeout(function(){ toast.style.opacity = 0; }, 2000); }
  /* sky bingo: tap the sights you spot, three in a row wins */
  var SIGHTS = ["City glow","Shooting star","Another plane","Full moon","Cruising altitude","Highway lights","Lightning","Airport beacon","River bend"], marked = {4:1}, won = false;
  bingo.innerHTML = "<h4><span>Sky Bingo</span><button type='button' style='font-size:22px;padding:0 6px'>\u00D7</button></h4><div class='grid'></div>";
  var gridEl = bingo.querySelector(".grid");
  function paintBingo(){ gridEl.innerHTML = ""; SIGHTS.forEach(function(s, ix){ var b = h("button", marked[ix] ? "on" : "", s); b.type = "button"; b.addEventListener("click", function(){ if(ix === 4) return; marked[ix] = marked[ix] ? 0 : 1; paintBingo(); chk(); }); gridEl.appendChild(b); }); }
  function chk(){ var L3 = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]], ok = L3.some(function(l){ return l.every(function(z){ return marked[z]; }); }); if(ok && !won){ won = true; say("BINGO! Free dessert in the cabin"); } if(!ok) won = false; }
  paintBingo();
  function onBingo(){ bingo.style.display = bingo.style.display === "block" ? "none" : "block"; } cb.addEventListener("click", onBingo); bingo.querySelector("h4 button").addEventListener("click", onBingo);
  cs.addEventListener("click", function(){ say("Seat invites are not live yet"); });
  fold.addEventListener("click", function(){ over.classList.toggle("fold"); });
  hide.addEventListener("click", function(){ over.classList.toggle("nohud"); });
  bk.addEventListener("click", function(){ st.hold = !st.hold; bk.classList.toggle("on", st.hold); say(st.hold ? "Cruising. Take your time" : "Back on schedule"); });
  ln.addEventListener("click", function(){ if(st.ph === "cruise"){ st.ph = "land"; st.t = 0; } });
  bOut.addEventListener("click", function(){ st.cabin = false; bOut.className = "on"; bCab.className = ""; });
  bCab.addEventListener("click", function(){ st.cabin = true; bCab.className = "on"; bOut.className = ""; });
  cam.addEventListener("click", function(){ try{ cv.toBlob(function(b){ if(!b) return; var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "buzz-flight.png"; a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000); }); say("Photo saved"); }catch(e){ say("Could not save photo"); } });
  function finish(){ if(!alive) return; alive = false; window.removeEventListener("resize", size); clearTimeout(tt); fade(true, function(){ if(over.parentNode) over.parentNode.removeChild(over); done(); fade(false); }); }
  /* ---------- frame ---------- */
  function frame(now){
    if(!alive) return; if(!S || !S.alive){ alive = false; window.removeEventListener("resize", size); if(over.parentNode) over.parentNode.removeChild(over); return; }
    requestAnimationFrame(frame); var dt = st.last ? Math.min(0.1, (now - st.last)/1000) : 0; st.last = now; st.clk += dt; st.t += dt;
    if(st.ph === "take" && st.t >= TAKE){ st.ph = "cruise"; st.t = 0; }
    else if(st.ph === "cruise"){ if(!st.hold) st.cr += dt; if(st.cr >= CRUISE){ st.ph = "land"; st.t = 0; } }
    else if(st.ph === "land" && st.t >= LAND){ finish(); return; }
    x.setTransform(dpr,0,0,dpr,0,0);
    var gOK = false;
    if(G){ try{ G.draw(x, Wd, Ht, st, {TAKE:TAKE, LAND:LAND}); gOK = true; }catch(e){ G = null; cv.width = cv.width; x.setTransform(dpr,0,0,dpr,0,0); try{ console.warn("fw flight gfx", e); }catch(_){} } }
    if(!gOK){
    var L = Math.min(Wd*0.95, 400), gy = Ht*0.68, px = Wd/2, py = Ht*0.6, pitch = 0, gear = false, hy = Ht*0.44, t = st.clk, w;
    if(st.ph === "take"){ var u = st.t/TAKE; px = Wd*(0.2 + 0.3*u*u); pitch = st.t < 2.7 ? 0 : Math.min(0.26, (st.t-2.7)*0.17); py = gy - (st.t < 2.7 ? 0 : Math.pow((st.t-2.7)/1.5, 1.6)*Ht*0.1); gear = st.t < 3.4;
      if(night) gradient("#070c28","#2a2f63"); else gradient("#ff9a5a","#ffd9a0"); drawStars(t); land(gy-26, 0); runway(gy, L, u*u*Wd*3*st.t); }
    else if(st.ph === "cruise"){ py = Ht*0.6 + Math.sin(t*1.6)*6; pitch = Math.sin(t*0.9)*0.02; if(night) gradient("#050a24","#0f2150"); else gradient("#2f7fe0","#a9d8ff"); drawStars(t);
      clouds.forEach(function(c){ var sp = (c.l ? 160 : 90)*t; cloud(((c.x*Wd*1.6 - sp) % (Wd*1.6) + Wd*1.6) % (Wd*1.6) - Wd*0.3, Ht*(0.08 + c.y*0.36), c.s*(c.l ? 1.1 : 0.7)); }); land(hy, t); }
    else { w = st.t/LAND; px = Wd*(0.5 - (w > 0.78 ? Math.min(1,(w-0.78)/0.22)*0.05 : 0)); py = Ht*0.6 + (gy - Ht*0.6)*Math.pow(Math.min(1,w/0.78),1.4); pitch = w < 0.7 ? -0.1*(1-w/0.7) + 0.04 : 0.02; gear = w > 0.25;
      if(night) gradient("#0a1030","#28306a"); else gradient("#5aa6ee","#cfe9ff"); drawStars(t); land(gy-26, t*0.5); runway(gy, L, (w < 0.78 ? 1 : Math.max(0,1-(w-0.78)/0.22))*Wd*2.4*(w*4.8)); }
    if(!st.cabin){ x.save(); x.translate(px, py); x.rotate(-pitch); if(window.FWVehicles && window.FWVehicles.spec(o.livery)) window.FWVehicles.draw2D(x, o.livery, L, gear); else drawPlane(x, jet, L, lv[0], lv[1], gear); x.restore(); }
    else { var ww = Wd*0.64, wh = Ht*0.36, wx = Wd/2 - ww/2, wy = Ht*0.34 - wh/2; x.save(); x.fillStyle = "#12141c"; var cr = ww*0.3; x.beginPath(); x.rect(0,0,Wd,Ht); x.moveTo(wx+cr,wy); x.arcTo(wx+ww,wy,wx+ww,wy+wh,cr); x.arcTo(wx+ww,wy+wh,wx,wy+wh,cr); x.arcTo(wx,wy+wh,wx,wy,cr); x.arcTo(wx,wy,wx+ww,wy,cr); x.closePath(); x.fill("evenodd"); x.strokeStyle = "#2a2e3c"; x.lineWidth = 8; rr(x,wx,wy,ww,wh,ww*0.3); x.stroke(); x.restore(); }
    }
    /* hud numbers */
    var prog = st.ph === "take" ? 0.06*st.t/TAKE : st.ph === "cruise" ? 0.06 + 0.9*st.cr/CRUISE : 0.96 + 0.04*(st.t/LAND), mins = Math.max(1, Math.ceil(TOTAL_MIN*(1 - prog)));
    fillEl.style.width = (prog*100).toFixed(1) + "%"; etaEl.textContent = st.ph === "land" ? "Landing now" : mins + " min to landing";
    var msg = st.ph === "take" ? "\uD83D\uDEEB Wheels up. Hold tight" : st.ph === "cruise" ? "\u2601\uFE0F Above the clouds. Belts off" : "\uD83D\uDEEC Belts on. Coming in to land"; if(stEl.textContent !== msg) stEl.textContent = msg;
    acts.style.display = st.ph === "cruise" ? "" : "none";
    var d = new Date(), m = d.getHours()*60 + d.getMinutes(); if(m !== lastMin){ lastMin = m; var hh = d.getHours(); tmEl.textContent = ((hh % 12) || 12) + ":" + (d.getMinutes() < 10 ? "0" : "") + d.getMinutes(); apEl.textContent = hh < 12 ? "AM" : "PM"; }
  }
  requestAnimationFrame(frame);
}

/* ============================ places to visit ============================ */
function infoPanel(root, title, lines, idx, extra){
  var old = document.getElementById("fw-trip-panel"); if(old) old.remove();
  var p = h("div","fwpanel fwsoc"); p.id = "fw-trip-panel"; var b = h("div","fwbox"); p.appendChild(b); b.appendChild(h("h3","",title));
  var fact = h("p","",lines[idx.i % lines.length]); fact.style.cssText = "font-size:16px;line-height:1.45;margin:10px 0"; b.appendChild(fact);
  var row = h("div"); row.style.cssText = "display:flex;gap:8px;flex-wrap:wrap";
  var more = h("button","fwbtn","Tell me more"); more.type = "button"; more.addEventListener("click", function(){ idx.i++; fact.textContent = lines[idx.i % lines.length]; }); row.appendChild(more);
  if(extra){ var e = h("button","fwbtn red",extra.label); e.type = "button"; e.addEventListener("click", function(){ p.remove(); extra.fn(); }); row.appendChild(e); }
  var c = h("button","fwbtn","Close"); c.type = "button"; c.addEventListener("click", function(){ p.remove(); }); row.appendChild(c); b.appendChild(row); root.appendChild(p);
}
function interact(sp, s){
  if(!away || !trip) return; var cfg = away.city.cfg, F = cfg.facts, root = s.root;
  if(sp.id === "trip_landmark") infoPanel(root, cfg.land.name, F.land, {i:0});
  else if(sp.id === "trip_info") infoPanel(root, "TOURIST INFO", F.info, {i:0}, {label:"My passport", fn:function(){ passportPanel(root, away.key); }});
  else if(sp.id === "trip_rental") rentalPanel(root);
  else if(sp.id.indexOf("trip_place_") === 0 && away.city.places[sp.id]) placePanel(root, away.key, away.city.places[sp.id]);
  else if(sp.id === "trip_market") infoPanel(root, "LOCAL MARKET", F.market, {i:0});
  else if(sp.id === "trip_airport"){
    var lines = ["Your ticket: "+trip.line1+(trip.ref ? "  |  Ref "+trip.ref : ""), "Your return flight is already included. Ready to go home to Buzz City?"];
    infoPanel(root, cfg.name.toUpperCase()+" AIRPORT", lines, {i:0}, {label:"Fly home", fn:flyHome});
  }
}

/* ============================ public actions ============================ */
function start(o){
  S = window.__fw; if(!S || !S.alive) return; T = window.THREE; C = window.FWCore;
  var key = o.dest.id; if(!CITIES[key]){ where("THAT CITY IS NOT OPEN YET"); return; }
  var jet = o.airline.id === "jet", livery = jet ? o.cls.id : o.airline.id;
  trip = {key:key, jet:jet, livery:livery, label:jet ? o.cls.name : o.airline.name, ref:o.ref, line1:jet ? o.cls.name+"  |  Private jet" : o.airline.name+"  |  "+o.cls.name, dest:o.dest.name};
  cinematic({jet:jet, livery:livery, line1:trip.line1, label:jet ? o.cls.name : o.airline.name, fromCode:"BUZ", toCode:codeOf(o.dest.id, o.dest.name), from:"BUZZ CITY", to:o.dest.name.toUpperCase()}, function(){ arrive(key); });
}
function flyHome(){
  if(!away || !trip) return; var t = trip;
  cinematic({jet:t.jet, livery:t.livery, line1:t.line1, label:t.label, fromCode:codeOf(t.key, t.dest), toCode:"BUZ", from:t.dest.toUpperCase(), to:"BUZZ CITY"}, function(){ goHome(); trip = null; });
}
if(window.__FWT_DEBUG) window.__FWT_T = {genCity:genCity, CITIES:CITIES, setT:function(t){ T = t; }, applyWorld:applyWorld, setC:function(c){ C = c; }};
window.FWTravel = {zone:function(){ return away ? away.city.cfg.tz : null; }, start:start, flyHome:flyHome, interact:interact, reset:reset, abroad:function(){ return !!away; }, key:function(){ return away ? away.key : null; }};
})();
