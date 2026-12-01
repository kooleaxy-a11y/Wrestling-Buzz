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

/* ============================ build one city ============================ */
function genCity(key, quality){
  var cfg = CITIES[key], R = rng(key.split("").reduce(function(a, ch){ return a*31 + ch.charCodeAt(0); }, 7)), g = new T.Group();
  var W = {bounds:{minX:-130, maxX:130, minZ:-130, maxZ:130}, spawn:{x:35, z:18}, boxes:[], cylinders:[], posts:[], spots:[], roads:[], segs:[], parking:[], plazaR:16};
  var winMat = new T.MeshBasicMaterial({color:0x9fd8ff}), lampMat = new T.MeshBasicMaterial({color:0x6a6a62}), anim = {npcs:[], winMat:winMat, lampMat:lampMat};
  var ground = new T.Mesh(new T.PlaneGeometry(640,640), M(cfg.ground)); ground.rotation.x = -Math.PI/2; g.add(ground);
  /* roads */
  var LINES = [-70,0,70], END = 118, road = M(cfg.road), side = M(0xc9ccd3);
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
    W.boxes.push({id:id, x:x, z:z, w:w, d:d}); var body = box(g,w,hh,d,M(color),x,hh/2,z); box(g,w+0.8,0.7,d+0.8,M(0x3a3f4a),x,hh+0.35,z);
    var n = Math.min(14, Math.floor(hh/4.5)), k; for(k = 0; k < n; k++) box(g,w+0.12,1.3,d+0.12,winMat,x,2.8+k*4.5,z);
    if(cfg.neon && hh > 14 && R() < 0.7){ var nc = [0xff3d8b,0x37e6ff,0xffe14a,0x8dff5a][Math.floor(R()*4)]; box(g,w*0.5,hh*0.35,0.3,MB(nc),x,hh*0.55,z+f*(d/2+0.25)); }
    if(hasDoor) box(g,4,4.6,0.5,M(0x15151a),x,2.3,z+f*(d/2+0.05));
    return body;
  }
  /* the four central blocks: landmark, airport, tourist info, market */
  var land = cfg.land, lr = LAND[land.id](g, -35, -35, key); W.cylinders.push({id:"landmark", x:-35, z:-35, r:lr});
  var pad = new T.Mesh(new T.CircleGeometry(lr+4, 24), M(cfg.plaza)); pad.rotation.x = -Math.PI/2; pad.position.set(-35,0.2,-35); g.add(pad);
  var lb = label(land.name, g, -35, 8.5 + (land.id === "clock" ? 0 : 0), -35); lb.visible = false;
  addBuilding(35,-35,22,14,11,cfg.pal[0],"building",1,true); sign(g,"TOURIST INFO","CITY GUIDE",14,3.5,35,12.8,-27.6,0,"#101014");
  addBuilding(-35,35,26,14,12,cfg.pal[1],"building",-1,true); sign(g,"LOCAL MARKET","FOOD AND CULTURE",16,3.5,-35,13.8,27.6,Math.PI,"#7a0b19");
  addBuilding(35,38,34,18,10,0xe6e9ef,"building",-1,true); sign(g,cfg.name.toUpperCase()+" AIRPORT","FLY HOME ANYTIME",22,3.5,35,12,28.6,Math.PI,"#101014");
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
  var k; for(k = 0; k < 26; k++){ var a = k/26*Math.PI*2 + R()*0.2, rr = 160 + R()*30, hh = cfg.hMax*(0.8 + R()*0.9); box(g,12+R()*14,hh,12+R()*14,M(0x56607a),Math.cos(a)*rr,hh/2,Math.sin(a)*rr); }
  /* street lamps */
  function lamp(x, z){ if(Math.abs(x) > 126 || Math.abs(z) > 126) return; cyl(g,0.12,0.18,5.2,6,M(0x3a3f4a),x,2.6,z); box(g,0.7,0.35,0.7,lampMat,x,5.4,z); W.posts.push({kind:"lamp", x:x, z:z, r:0.35}); }
  LINES.forEach(function(L){ for(var t = -105; t <= 105; t += 30){ if(Math.abs(t) < 24) continue; if(LINES.some(function(o){ return Math.abs(t-o) < 10; })) continue; lamp(t, L+8.8); lamp(L+8.8, t); } });
  /* parked cars (solid, on the road edge) */
  function car(x, z, col, big){ var w = big ? 8.6 : 4.4; W.boxes.push({id:"car", x:x, z:z, w:w, d:2.2}); var c = new T.Group(); box(c,w,big?2.4:0.8,2,M(col),0,big?1.6:0.75,0); if(!big) box(c,2.2,0.75,1.8,M(0x1d2a38),-0.2,1.5,0); else box(c,w-0.4,0.8,2.05,M(0x1d2a38),0,2.0,0);
    [[0.3,0.45,1],[0.3,0.45,-1],[-0.3,0.45,1],[-0.3,0.45,-1]].forEach(function(p){ var wl = cyl(c,0.45,0.45,0.35,10,M(0x15151a),p[0]*(w/2.6),p[1],p[2]); wl.rotation.x = Math.PI/2; }); c.position.set(x,0.1,z); g.add(c); }
  var bigBus = key === "london";
  car(-26,3.6,cfg.bus,bigBus); car(26,3.6,0xf2f2f2,false); car(-26,-3.6,0x222222,false); car(30,-3.6,cfg.bus,false);
  /* people walking about */
  var npcN = quality === "low" ? 10 : 22, skins = [0xf1c9a5,0xe0ac82,0xc68642,0x8d5524,0x5c3a21], shirts = cfg.pal.concat([0xE01B32,0xf2f2f2,0x2f6fdb,0x222222]), i2;
  for(i2 = 0; i2 < npcN; i2++){
    var npc = person(R, skins, shirts); g.add(npc.g); var o = {m:npc, v:0.9 + R()*0.9, ph:R()*6};
    if(i2 < 5){ o.type = "circle"; o.rad = 12 + R()*2.5; o.ang = R()*6.28; o.dir = R() < 0.5 ? 1 : -1; }
    else { var L2 = LINES[Math.floor(R()*3)], sd = R() < 0.5 ? -1 : 1; o.type = "line"; o.axis = R() < 0.5 ? "x" : "z"; o.off = L2 + sd*8.6; o.t = -100 + R()*200; o.dir = R() < 0.5 ? 1 : -1; }
    anim.npcs.push(o);
  }
  return {group:g, world:W, anim:anim, cfg:cfg};
}
function label(text, g, x, y, z){ var m = new T.Object3D(); m.position.set(x,y,z); g.add(m); return m; }
function person(R, skins, shirts){
  var g = new T.Group(), skin = skins[Math.floor(R()*skins.length)], shirt = shirts[Math.floor(R()*shirts.length)], pants = [0x22232b,0x2b3a55,0x4a3b2a,0x3a3a3a][Math.floor(R()*4)];
  box(g,0.72,0.95,0.4,M(shirt),0,1.4,0); box(g,0.52,0.52,0.5,M(skin),0,2.1,0); box(g,0.56,0.2,0.54,M([0x1a1410,0x3a2616,0x6b4a2a,0x111111][Math.floor(R()*4)]),0,2.42,0);
  function limb(x, y, w, hh, col){ var p = new T.Group(); p.position.set(x,y,0); var m = new T.Mesh(new T.BoxGeometry(w,hh,w), M(col)); m.position.y = -hh/2; p.add(m); g.add(p); return p; }
  return {g:g, legL:limb(-0.2,0.95,0.3,0.95,pants), legR:limb(0.2,0.95,0.3,0.95,pants), armL:limb(-0.5,1.8,0.2,0.8,shirt), armR:limb(0.5,1.8,0.2,0.8,shirt)};
}
function animate(an, dt, t, night){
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
  where("WELCOME TO "+city.cfg.name.toUpperCase());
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
function cinematic(o, done){
  var root = (S && S.root) || document.body, cv = h("canvas"), over = h("div"); over.style.cssText = "position:absolute;inset:0;z-index:25;background:#000"; cv.style.cssText = "width:100%;height:100%;display:block"; over.appendChild(cv); root.appendChild(over);
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5), Wd = 0, Ht = 0, x = cv.getContext("2d"), alive = true, t0 = performance.now(), TOTAL = 16.2;
  function size(){ Wd = Math.max(240, innerWidth); Ht = Math.max(320, innerHeight); cv.width = Wd*dpr; cv.height = Ht*dpr; } size(); window.addEventListener("resize", size);
  var skip = h("button","fwbtn","Skip"); skip.type = "button"; skip.style.cssText = "position:absolute;top:calc(14px + env(safe-area-inset-top,0px));right:14px;z-index:2;min-width:70px;padding:8px 14px;border:1px solid #4a4a55;background:rgba(10,10,14,.7);color:#fff;border-radius:12px;font-weight:700;cursor:pointer";
  over.appendChild(skip); skip.addEventListener("click", finish);
  function finish(){ if(!alive) return; alive = false; window.removeEventListener("resize", size); fade(true, function(){ if(over.parentNode) over.parentNode.removeChild(over); done(); fade(false); }); }
  var lv = LIV[o.livery] || LIV.buzz_air, jet = !!o.jet, clouds = [], i; var R = rng(11); for(i = 0; i < 14; i++) clouds.push({x:R(), y:0.1 + R()*0.7, s:0.5 + R()*1.1, l:R() < 0.5 ? 0 : 1});
  function sky(a, b){ var gr = x.createLinearGradient(0,0,0,Ht); gr.addColorStop(0,a); gr.addColorStop(1,b); x.fillStyle = gr; x.fillRect(0,0,Wd,Ht); }
  function cloud(cx, cy, s){ x.fillStyle = "rgba(255,255,255,.88)"; [[0,0,34],[30,-8,28],[-30,-4,26],[56,4,22],[-56,6,20]].forEach(function(c){ x.beginPath(); x.arc(cx+c[0]*s, cy+c[1]*s, c[2]*s, 0, 7); x.fill(); }); }
  function frame(now){
    if(!alive) return; if(!S || !S.alive){ alive = false; if(over.parentNode) over.parentNode.removeChild(over); return; }
    requestAnimationFrame(frame); var t = Math.min(TOTAL, (now - t0)/1000); x.setTransform(dpr,0,0,dpr,0,0);
    var L = Math.min(Wd*0.62, 300), gy = Ht*0.66, px, py, pitch, phase, cruise = t >= 4.2 && t < 11.4, gear = false, speed = 0;
    if(t < 4.2){ phase = "TAKEOFF"; var u = t/4.2; px = Wd*(0.2 + 0.32*u*u); speed = u*u; pitch = t < 2.7 ? 0 : Math.min(0.26, (t-2.7)*0.17); py = gy - (t < 2.7 ? 0 : Math.pow((t-2.7)/1.5, 1.6)*Ht*0.13); gear = t < 3.4;
      sky("#ff9a5a","#ffd9a0"); x.fillStyle = "#6b7f5a"; x.fillRect(0,gy-26,Wd,60); x.fillStyle = "#3b3f47"; x.fillRect(0,gy+L*0.17,Wd,Ht); x.fillStyle = "#e8e9ee"; for(i = 0; i < 12; i++){ var rx = ((i*Wd/6 - speed*Wd*3*t) % (Wd*2)); if(rx < -80) rx += Wd*2; x.fillRect(rx, gy+L*0.17+Ht*0.06, 70, 7); }
      x.fillStyle = "#2a2f3a"; x.fillRect(Wd*0.55 - u*Wd*0.6, gy-80, 150, 80); x.fillRect(Wd*0.7 - u*Wd*0.6, gy-150, 18, 150); }
    else if(cruise){ phase = "CRUISING"; px = Wd*0.5; py = Ht*0.4 + Math.sin(t*1.6)*6; pitch = Math.sin(t*0.9)*0.02; sky("#2f7fe0","#a9d8ff");
      clouds.forEach(function(c){ var sp = (c.l ? 160 : 90)*(t-4.2); cloud(((c.x*Wd*1.6 - sp) % (Wd*1.6) + Wd*1.6) % (Wd*1.6) - Wd*0.3, Ht*c.y, c.s*(c.l ? 1.3 : 0.8)); }); }
    else { phase = "LANDING"; var w = (t-11.4)/4.8; px = Wd*(0.5 + (w > 0.78 ? Math.min(1,(w-0.78)/0.22)*-0.05 : 0.0)); var gnd = Math.min(1, w/0.78); py = Ht*0.4 + (gy - Ht*0.4)*Math.pow(Math.min(1,w/0.78),1.4); pitch = w < 0.7 ? -0.1*(1-w/0.7) + 0.04 : 0.02; gear = w > 0.25;
      sky("#5aa6ee","#cfe9ff"); var run = Math.max(0, 1 - w); x.fillStyle = "#6b7f5a"; x.fillRect(0,gy-26,Wd,60); x.fillStyle = "#3b3f47"; x.fillRect(0,gy+L*0.17,Wd,Ht); x.fillStyle = "#e8e9ee";
      var sv = (w < 0.78 ? 1 : Math.max(0,1-(w-0.78)/0.22))*Wd*2.4*(w*4.8); for(i = 0; i < 12; i++){ var r2 = ((i*Wd/6 - sv) % (Wd*2)); if(r2 < -80) r2 += Wd*2; x.fillRect(r2, gy+L*0.17+Ht*0.06, 70, 7); }
      if(w < 0.6) cloud(Wd*(1.1 - w*1.6), Ht*0.2, 1.2); }
    x.save(); x.translate(px, py); x.rotate(-pitch); if(window.FWVehicles && window.FWVehicles.spec(o.livery)) window.FWVehicles.draw2D(x, o.livery, L, gear); else drawPlane(x, jet, L, lv[0], lv[1], gear); x.restore();
    x.textAlign = "center"; x.fillStyle = "#fff"; x.font = "800 28px Anton, Impact, sans-serif"; x.fillText(phase, Wd/2, Ht*0.14);
    x.font = "700 15px Barlow, sans-serif"; x.fillStyle = "#EDBA3E"; x.fillText(o.line1, Wd/2, Ht*0.14 + 26); x.fillStyle = "#ffffffcc"; x.fillText(o.from+"  >  "+o.to, Wd/2, Ht*0.14 + 48);
    var p = Math.max(0, Math.min(1, (t - 2.8)/(13.2 - 2.8))), bx = Wd*0.12, bw = Wd*0.76, by = Ht*0.88; x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 3; x.setLineDash([2,8]); x.beginPath(); x.moveTo(bx,by); x.quadraticCurveTo(Wd/2,by-60,bx+bw,by); x.stroke(); x.setLineDash([]);
    x.fillStyle = "#fff"; x.beginPath(); x.arc(bx,by,6,0,7); x.fill(); x.beginPath(); x.arc(bx+bw,by,6,0,7); x.fill(); var qx = bx + bw*p, qy = by - 60*2*p*(1-p); x.fillStyle = "#E01B32"; x.beginPath(); x.arc(qx,qy,8,0,7); x.fill();
    x.font = "700 13px Barlow, sans-serif"; x.fillStyle = "#fff"; x.textAlign = "left"; x.fillText(o.from, bx-10, by+22); x.textAlign = "right"; x.fillText(o.to, bx+bw+10, by+22);
    if(cruise){ x.textAlign = "center"; x.fillStyle = "#ffffffcc"; x.fillText((jet ? "45,000 ft   |   920 km/h" : "36,000 ft   |   880 km/h"), Wd/2, Ht*0.14 + 70); }
    if(t >= TOTAL) finish();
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
  trip = {key:key, jet:jet, livery:livery, ref:o.ref, line1:jet ? o.cls.name+"  |  Private jet" : o.airline.name+"  |  "+o.cls.name, dest:o.dest.name};
  cinematic({jet:jet, livery:livery, line1:trip.line1, from:"BUZZ CITY", to:o.dest.name.toUpperCase()}, function(){ arrive(key); });
}
function flyHome(){
  if(!away || !trip) return; var t = trip;
  cinematic({jet:t.jet, livery:t.livery, line1:t.line1, from:t.dest.toUpperCase(), to:"BUZZ CITY"}, function(){ goHome(); trip = null; });
}
if(window.__FWT_DEBUG) window.__FWT_T = {genCity:genCity, CITIES:CITIES, setT:function(t){ T = t; }, applyWorld:applyWorld, setC:function(c){ C = c; }};
window.FWTravel = {zone:function(){ return away ? away.city.cfg.tz : null; }, start:start, flyHome:flyHome, interact:interact, reset:reset, abroad:function(){ return !!away; }};
})();
