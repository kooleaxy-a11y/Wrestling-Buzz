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
function rng(seed){ var a = seed >>> 0; return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ============================ landmarks ============================ */
function clockTex(){ var c = document.createElement("canvas"); c.width = c.height = 128; var x = c.getContext("2d"); x.fillStyle = "#f4efe0"; x.beginPath(); x.arc(64,64,60,0,7); x.fill(); x.strokeStyle = "#222"; x.lineWidth = 5; x.stroke();
  x.lineWidth = 6; x.beginPath(); x.moveTo(64,64); x.lineTo(64,24); x.stroke(); x.lineWidth = 4; x.beginPath(); x.moveTo(64,64); x.lineTo(92,74); x.stroke(); return new T.CanvasTexture(c); }
var LAND = {
  clock:function(g, x, z){ box(g,7,30,7,M(0xc9b88a),x,15,z); box(g,8.4,7,8.4,M(0xb8a674),x,33.5,z); var ct = clockTex();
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
function skyGeneric(c, n, col){ var k, R = c.R, g = c.g, cfg = c.cfg; for(k = 0; k < n; k++){ var a = k/n*Math.PI*2 + R()*0.2, rr = 160 + R()*30, hh = cfg.hMax*(0.8 + R()*0.9); box(g,12+R()*14,hh,12+R()*14,M(col),Math.cos(a)*rr,hh/2,Math.sin(a)*rr); } }
function dome(g, r, mat, x, y, z){ var m = new T.Mesh(new T.SphereGeometry(r,12,8,0,Math.PI*2,0,Math.PI/2), mat); m.position.set(x,y,z); g.add(m); return m; }
function cone(g, r, hh, seg, mat, x, y, z, ry){ var m = new T.Mesh(new T.ConeGeometry(r,hh,seg), mat); m.position.set(x,y,z); if(ry) m.rotation.y = ry; g.add(m); return m; }

/* ---------- landmarks, rebuilt closer to the real thing ---------- */
LAND.bridge = function(g, x, z){                      /* Lekki-Ikoyi Link Bridge: one tall pylon, cables fanning to the deck */
  var conc = M(0xd4d7db), cab = M(0xf4f4f4), i, s;
  box(g,3.4,30,3.4,conc,x,15,z); box(g,2.6,12,2.6,conc,x,36,z); box(g,1.8,8,1.8,conc,x,46,z); box(g,44,0.9,6,M(0x4a4d55),x,7,z); box(g,44,0.3,6.2,MB(0xEDBA3E),x,7.55,z);
  for(i = 0; i < 6; i++) [-1,1].forEach(function(sd){ [-1.3,1.3].forEach(function(zz){ bar(g,x,44-i*3.4,z+zz,x+sd*(5+i*3.4),7.5,z+zz,0.14,cab); }); });
  box(g,0.35,34,0.35,MB(0xe8318a),x+1.75,17,z); box(g,0.35,34,0.35,MB(0x37e6ff),x-1.75,17,z); return 3.4; };
LAND.tower = function(g, x, z){                       /* Hillbrow Tower: concrete shaft, pod, striped mast */
  cyl(g,3.2,4.2,56,16,M(0xbab7ae),x,28,z); cyl(g,8.4,6.4,3,18,M(0xe8e6e0),x,57,z); cyl(g,8.6,8.6,4.4,18,M(0x2d4a6a),x,60.7,z); cyl(g,7.4,8.6,2,18,M(0xe8e6e0),x,63.9,z); box(g,15.6,0.5,0.5,MB(0xffe9a0),x,60.7,z+8.65); box(g,0.5,0.5,15.6,MB(0xffe9a0),x+8.65,60.7,z);
  for(var i = 0; i < 4; i++) cyl(g,0.75-i*0.12,0.9-i*0.12,9,8,M(i%2 ? 0xf4f4f4 : 0xd9362e),x,69+i*9,z); return 4.6; };
LAND.spire = function(g, x, z){                       /* Burj Khalifa: three stepped lobes round a core, then the spire */
  var c = M(0xcfe0ee), c2 = M(0xb7cde0), hs = [[46,72,94],[54,80,100],[62,86,104]], i, j;
  cyl(g,9,10,1,18,M(0xEDBA3E),x,0.6,z); cyl(g,2.6,3.2,112,12,c,x,56,z);
  for(i = 0; i < 3; i++){ var a = i*2.094, lx = x + Math.cos(a)*3.8, lz = z + Math.sin(a)*3.8; for(j = 0; j < 3; j++) cyl(g,3.6-j*0.7,3.6-j*0.7,hs[i][j],10,j % 2 ? c2 : c,lx,hs[i][j]/2,lz); }
  cyl(g,0.1,1.5,40,8,M(0xd8dde3),x,132,z); box(g,0.3,0.3,0.3,MB(0xE01B32),x,152.5,z); return 8; };
LAND.stepped = function(g, x, z){                     /* Empire State Building: limestone setbacks and a tall mast */
  var a = M(0xcbc6b6), d = M(0xb2ad9d);
  box(g,18,24,14,a,x,12,z); box(g,13.4,34,10.4,M(0xc2bdad),x,41,z); box(g,10,26,8,d,x,71,z); box(g,6.6,14,5.6,M(0xc8c3b3),x,91,z); box(g,3.6,8,3.2,M(0xd8d4c4),x,101,z);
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
    extras:function(c){ var g = c.g, R = c.R, k; water(g,0,-230,640,180,0x2e7aa0);
      for(k = 0; k < 14; k++){ var hx = -120 + R()*240, hz = -150 - R()*60; [[-1.6,-1.2],[1.6,-1.2],[-1.6,1.2],[1.6,1.2]].forEach(function(p){ cyl(g,0.15,0.15,2.4,5,M(0x4a3a2a),hx+p[0],1.2,hz+p[1]); }); box(g,4.6,2.4,3.4,M([0x8a6a44,0xa07a50,0x7a8a8f][Math.floor(R()*3)]),hx,3.4,hz); box(g,5.6,0.3,4.4,M(0x8a4b2f),hx,4.75,hz); }
      for(k = 0; k < 9; k++) box(g,5.2,0.5,1.2,M(0x7a5a3a),-130 + R()*260,0.3,-142 - R()*70); },
    skyline:function(c){ skyGeneric(c, 20, 0x5d7186); }
  },
  johannesburg:{
    bld:function(c, b){ if(b.id !== "house") return; var R = c.R; if(R() < 0.4) box(c.g,b.w*0.7,b.hh*0.55,0.12,MB([0xe8318a,0x37a7e6,0xf2c14e,0x2fa84f,0xe36f47][Math.floor(R()*5)]),b.x,b.hh*0.4,b.z+b.d/2+0.08); shopSign(c, b); },
    props:function(c){ var R = c.R; lights(c);
      along(c, 14, function(x, z, sd, ax){ var r = R(); if(r < 0.3) tree(c, x, z, 1.1, 0x9a6fd0); else if(r < 0.5) stall(c, x, z, [0xe8318a,0xf2c14e,0x37a7e6,0x2fa84f][Math.floor(R()*4)]); }); },
    extras:function(c){ var g = c.g, k;
      [[-60,170,32],[110,175,26],[190,40,30]].forEach(function(d){ cyl(g,d[2]*0.62,d[2],14,16,M(0xdcc070),d[0],7,d[1]); cyl(g,d[2]*0.55,d[2]*0.6,1,16,M(0xc4a85c),d[0],14.4,d[1]); });
      cyl(g,8,8,66,20,M(0xc9c3b6),-110,33,-168); cyl(g,8.4,8.4,5,20,MB(0xe02020),-110,68,-168); box(g,12,3,0.6,MB(0xf4f4f4),-110,70.5,-168);      /* Ponte City */
      cyl(g,0.6,1.2,70,8,M(0xb5b1a6),150,35,-150); cyl(g,2.4,2.4,6,10,M(0xb5b1a6),150,60,-150);                                                    /* Sentech tower */
      [[-170,-40],[-170,-10]].forEach(function(p,i){ cyl(g,10,15,36,20,M(i ? 0xf2c14e : 0xe8631d),p[0],18,p[1]); box(g,16,6,0.4,MB(i ? 0xe02020 : 0x37a7e6),p[0],22,p[1]+12); });   /* Soweto cooling towers */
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
      [[3.2,8],[4.8,10],[5.8,10],[4.8,8],[3.2,6],[0.6,6]].reduce(function(y, s){ cyl(g,s[0]*0.85,s[0],s[1],12,M(0x7fa8b8),-110,y+s[1]/2,-170); return y + s[1]; }, 0);   /* the Gherkin */
      box(g,24,10,16,M(0xd8d2c4),-60,5,-175); cyl(g,6,6,6,14,M(0xd8d2c4),-60,13,-175); dome(g,6.5,M(0x9aa6a0),-60,16,-175); cyl(g,0.2,0.3,5,6,M(0xEDBA3E),-60,25,-175); }
  },
  dubai:{
    bld:function(c, b){ if(b.id !== "house") return; var R = c.R; if(b.hh < 32 && R() < 0.3){ box(c.g,1.7,3.2,1.7,M(0xcfa46b),b.x+b.w*0.25,b.hh+2.3,b.z); box(c.g,1.0,1.4,1.72,MB(0x2a1d12),b.x+b.w*0.25,b.hh+2.6,b.z); } shopSign(c, b); },
    props:function(c){ var R = c.R, g = c.g, k; lights(c);
      along(c, 14, function(x, z, sd, ax){ if(R() < 0.5) palm(c, x, z, 1.0 + R()*0.35); });
      box(g,236,1.0,4.6,M(0xc8cdd4),0,10,70); box(g,236,0.3,4.8,MB(0xd7262e),0,9.4,70);
      for(k = -98; k <= 112; k += 30){ if(c.LINES.some(function(o){ return Math.abs(k-o) < 10; })) continue; box(g,1.6,10,1.6,M(0xc8cdd4),k,5,70); post(c, k, 70, 1.2); }
      var tr = new T.Group(); [0,7,14].forEach(function(o){ box(tr,6.4,2.2,2.8,M(o === 0 ? 0xd7262e : 0xdfe3e8),o,11.7,0); box(tr,5.6,0.7,2.84,MB(0x1d2a38),o,12.2,0); }); g.add(tr); c.anim.ticks.push(function(dt, t){ tr.position.x = ((t*16) % 290) - 145; }); },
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
      var wt = new T.Mesh(new T.CylinderGeometry(3.4,6.4,98,4), M(0x7f95a8)); wt.position.set(130,49,-155); wt.rotation.y = 0.785; g.add(wt); cyl(g,0.2,0.4,26,6,M(0xd9dde3),130,110,-155); }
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

/* ============================ build one city ============================ */
function genCity(key, quality){
  var cfg = CITIES[key], R = rng(key.split("").reduce(function(a, ch){ return a*31 + ch.charCodeAt(0); }, 7)), g = new T.Group();
  var W = {bounds:{minX:-130, maxX:130, minZ:-130, maxZ:130}, spawn:{x:35, z:18}, boxes:[], cylinders:[], posts:[], spots:[], roads:[], segs:[], parking:[], plazaR:16};
  var winMat = new T.MeshBasicMaterial({color:0x9fd8ff}), lampMat = new T.MeshBasicMaterial({color:0x6a6a62}), anim = {npcs:[], ticks:[], winMat:winMat, lampMat:lampMat};
  var F = FLAV[key] || {}, SG = cfg.signs || {info:["TOURIST INFO","CITY GUIDE","#101014"], market:["LOCAL MARKET","FOOD AND CULTURE","#7a0b19"], airport:[cfg.name.toUpperCase()+" AIRPORT","FLY HOME ANYTIME","#101014"]};
  var ground = new T.Mesh(new T.PlaneGeometry(640,640), M(cfg.ground)); ground.rotation.x = -Math.PI/2; g.add(ground);
  /* roads */
  var LINES = [-70,0,70], END = 118, road = M(cfg.road), side = M(0xc9ccd3), C0 = {g:g, R:R, W:W, key:key, cfg:cfg, LINES:LINES, anim:anim, blds:[], cache:{}, nSign:0, low:quality === "low"};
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
    W.boxes.push({id:id, x:x, z:z, w:w, d:d}); var body = box(g,w,hh,d,M(color),x,hh/2,z); box(g,w+0.8,0.7,d+0.8,M(cfg.roofTrim || 0x3a3f4a),x,hh+0.35,z); var bb = {x:x,z:z,w:w,d:d,hh:hh,f:f,id:id}; C0.blds.push(bb); if(F.bld) F.bld(C0, bb);
    var n = Math.min(14, Math.floor(hh/4.5)), k; for(k = 0; k < n; k++) box(g,w+0.12,1.3,d+0.12,winMat,x,2.8+k*4.5,z);
    if(cfg.neon && hh > 14 && R() < 0.7){ var nc = [0xff3d8b,0x37e6ff,0xffe14a,0x8dff5a][Math.floor(R()*4)]; box(g,w*0.5,hh*0.35,0.3,MB(nc),x,hh*0.55,z+f*(d/2+0.25)); }
    if(hasDoor) box(g,4,4.6,0.5,M(0x15151a),x,2.3,z+f*(d/2+0.05));
    return body;
  }
  /* the four central blocks: landmark, airport, tourist info, market */
  var land = cfg.land, lr = LAND[land.id](g, -35, -35, key); W.cylinders.push({id:"landmark", x:-35, z:-35, r:lr});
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
  if(F.skyline) F.skyline(C0); else { var k; for(k = 0; k < 26; k++){ var a = k/26*Math.PI*2 + R()*0.2, rr = 160 + R()*30, hh = cfg.hMax*(0.8 + R()*0.9); box(g,12+R()*14,hh,12+R()*14,M(0x56607a),Math.cos(a)*rr,hh/2,Math.sin(a)*rr); } }
  /* street lamps */
  function lamp(x, z){ if(Math.abs(x) > 126 || Math.abs(z) > 126) return; cyl(g,0.12,0.18,5.2,6,M(0x3a3f4a),x,2.6,z); box(g,0.7,0.35,0.7,lampMat,x,5.4,z); W.posts.push({kind:"lamp", x:x, z:z, r:0.35}); }
  LINES.forEach(function(L){ for(var t = -105; t <= 105; t += 30){ if(Math.abs(t) < 24) continue; if(LINES.some(function(o){ return Math.abs(t-o) < 10; })) continue; lamp(t, L+8.8); lamp(L+8.8, t); } });
  /* parked cars (solid, on the road edge) */
  function car(x, z, col, big){ var w = big ? 8.6 : 4.4; W.boxes.push({id:"car", x:x, z:z, w:w, d:2.2}); var c = new T.Group(); box(c,w,big?2.4:0.8,2,M(col),0,big?1.6:0.75,0); if(!big) box(c,2.2,0.75,1.8,M(0x1d2a38),-0.2,1.5,0); else box(c,w-0.4,0.8,2.05,M(0x1d2a38),0,2.0,0);
    [[0.3,0.45,1],[0.3,0.45,-1],[-0.3,0.45,1],[-0.3,0.45,-1]].forEach(function(p){ var wl = cyl(c,0.45,0.45,0.35,10,M(0x15151a),p[0]*(w/2.6),p[1],p[2]); wl.rotation.x = Math.PI/2; }); c.position.set(x,0.1,z); g.add(c); }
  var VS = F.veh || ["sedan","sedan","sedan","sedan"], LANES = [[-26,3.6],[26,3.6],[-26,-3.6],[30,-3.6],[-48,-3.6],[48,3.6],[-35,73.6],[38,66.4]];
  VS.forEach(function(kd, vi){ var p = LANES[vi]; if(p) veh(C0, kd, p[0], p[1]); });
  if(F.props) F.props(C0); if(F.extras) F.extras(C0);
  /* people walking about */
  var NS = cfg.npc || {}, npcN = quality === "low" ? 10 : 22, skins = [0xf1c9a5,0xe0ac82,0xc68642,0x8d5524,0x5c3a21], shirts = cfg.pal.concat([0xE01B32,0xf2f2f2,0x2f6fdb,0x222222]), i2;
  for(i2 = 0; i2 < npcN; i2++){
    var npc = person(R, NS.skins || skins, NS.shirts || shirts, NS); g.add(npc.g); var o = {m:npc, v:0.9 + R()*0.9, ph:R()*6};
    if(i2 < 5){ o.type = "circle"; o.rad = 12 + R()*2.5; o.ang = R()*6.28; o.dir = R() < 0.5 ? 1 : -1; }
    else { var L2 = LINES[Math.floor(R()*3)], sd = R() < 0.5 ? -1 : 1; o.type = "line"; o.axis = R() < 0.5 ? "x" : "z"; o.off = L2 + sd*8.6; o.t = -100 + R()*200; o.dir = R() < 0.5 ? 1 : -1; }
    anim.npcs.push(o);
  }
  return {group:g, world:W, anim:anim, cfg:cfg};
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
  an.winMat.color.setHex(night > 0.5 ? 0xffd27a : 0x9fd8ff); an.lampMat.color.setHex(night > 0.3 ? 0xfff3b0 : 0x6a6a62);
  an.npcs.forEach(function(o){
    var m = o.m, x, z, rot;
    if(o.type === "circle"){ o.ang += o.dir*(o.v/o.rad)*dt; x = Math.cos(o.ang)*o.rad; z = Math.sin(o.ang)*o.rad; rot = Math.atan2(-Math.sin(o.ang)*o.dir, Math.cos(o.ang)*o.dir); }
    else { o.t += o.dir*o.v*dt; if(o.t > 105){ o.t = 105; o.dir = -1; } else if(o.t < -105){ o.t = -105; o.dir = 1; } x = o.axis === "x" ? o.t : o.off; z = o.axis === "x" ? o.off : o.t; rot = o.axis === "x" ? (o.dir > 0 ? Math.PI/2 : -Math.PI/2) : (o.dir > 0 ? 0 : Math.PI); }
    m.g.position.set(x, 0.15, z); m.g.rotation.y = rot; var sw = Math.sin(t*o.v*5 + o.ph)*0.7;
    m.legL.rotation.x = sw; m.legR.rotation.x = -sw; m.armL.rotation.x = -sw*0.8; m.armR.rotation.x = sw*0.8;
  });
}
function disposeGroup(grp){ grp.traverse(function(o){ if(o.geometry) o.geometry.dispose(); if(o.material){ var ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(function(m){ if(m.map) m.map.dispose(); m.dispose(); }); } }); }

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
    if(!S.alive){ reset(); return; } var dt = Math.min(0.05, (now-last)/1000); last = now; away.t += dt; animate(away.city.anim, dt, away.t, S.tod ? S.tod.night : 0); })(last);
}
function goHome(){
  if(!away) return; var a = away; cancelAnimationFrame(tickId); away = null;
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
function cinematic(o, done){
  cssOnce();
  var root = (S && S.root) || document.body, over = h("div", "fwf"), cv = h("canvas"); over.appendChild(cv); root.appendChild(over);
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5), Wd = 0, Ht = 0, x = cv.getContext("2d"), alive = true;
  function size(){ Wd = Math.max(240, innerWidth); Ht = Math.max(320, innerHeight); cv.width = Wd*dpr; cv.height = Ht*dpr; } size(); window.addEventListener("resize", size);
  var jet = !!o.jet, lv = LIV[o.livery] || LIV.buzz_air, hr = new Date().getHours() + new Date().getMinutes()/60, night = hr < 6 || hr >= 18;
  var TOTAL_MIN = jet ? 45 : 60, TAKE = 4.2, CRUISE = 12, LAND = 4.8;
  var st = {ph:"take", t:0, cr:0, hold:false, cabin:false, clk:0, last:0};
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
    var L = Math.min(Wd*0.95, 400), gy = Ht*0.68, px = Wd/2, py = Ht*0.6, pitch = 0, gear = false, hy = Ht*0.44, t = st.clk, w;
    if(st.ph === "take"){ var u = st.t/TAKE; px = Wd*(0.2 + 0.3*u*u); pitch = st.t < 2.7 ? 0 : Math.min(0.26, (st.t-2.7)*0.17); py = gy - (st.t < 2.7 ? 0 : Math.pow((st.t-2.7)/1.5, 1.6)*Ht*0.1); gear = st.t < 3.4;
      if(night) gradient("#070c28","#2a2f63"); else gradient("#ff9a5a","#ffd9a0"); drawStars(t); land(gy-26, 0); runway(gy, L, u*u*Wd*3*st.t); }
    else if(st.ph === "cruise"){ py = Ht*0.6 + Math.sin(t*1.6)*6; pitch = Math.sin(t*0.9)*0.02; if(night) gradient("#050a24","#0f2150"); else gradient("#2f7fe0","#a9d8ff"); drawStars(t);
      clouds.forEach(function(c){ var sp = (c.l ? 160 : 90)*t; cloud(((c.x*Wd*1.6 - sp) % (Wd*1.6) + Wd*1.6) % (Wd*1.6) - Wd*0.3, Ht*(0.08 + c.y*0.36), c.s*(c.l ? 1.1 : 0.7)); }); land(hy, t); }
    else { w = st.t/LAND; px = Wd*(0.5 - (w > 0.78 ? Math.min(1,(w-0.78)/0.22)*0.05 : 0)); py = Ht*0.6 + (gy - Ht*0.6)*Math.pow(Math.min(1,w/0.78),1.4); pitch = w < 0.7 ? -0.1*(1-w/0.7) + 0.04 : 0.02; gear = w > 0.25;
      if(night) gradient("#0a1030","#28306a"); else gradient("#5aa6ee","#cfe9ff"); drawStars(t); land(gy-26, t*0.5); runway(gy, L, (w < 0.78 ? 1 : Math.max(0,1-(w-0.78)/0.22))*Wd*2.4*(w*4.8)); }
    if(!st.cabin){ x.save(); x.translate(px, py); x.rotate(-pitch); if(window.FWVehicles && window.FWVehicles.spec(o.livery)) window.FWVehicles.draw2D(x, o.livery, L, gear); else drawPlane(x, jet, L, lv[0], lv[1], gear); x.restore(); }
    else { var ww = Wd*0.64, wh = Ht*0.36, wx = Wd/2 - ww/2, wy = Ht*0.34 - wh/2; x.save(); x.fillStyle = "#12141c"; var cr = ww*0.3; x.beginPath(); x.rect(0,0,Wd,Ht); x.moveTo(wx+cr,wy); x.arcTo(wx+ww,wy,wx+ww,wy+wh,cr); x.arcTo(wx+ww,wy+wh,wx,wy+wh,cr); x.arcTo(wx,wy+wh,wx,wy,cr); x.arcTo(wx,wy,wx+ww,wy,cr); x.closePath(); x.fill("evenodd"); x.strokeStyle = "#2a2e3c"; x.lineWidth = 8; rr(x,wx,wy,ww,wh,ww*0.3); x.stroke(); x.restore(); }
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
  else if(sp.id === "trip_info") infoPanel(root, "TOURIST INFO", F.info, {i:0});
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
window.FWTravel = {zone:function(){ return away ? away.city.cfg.tz : null; }, start:start, flyHome:flyHome, interact:interact, reset:reset, abroad:function(){ return !!away; }};
})();
