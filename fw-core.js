/* WRESTLING BUZZ FREE WORLD: game rules shared by the browser and (later) the multiplayer server.
   Pure logic only (no drawing), so the server can run the exact same movement and collision rules. */
(function(root, factory){ if(typeof module==="object" && module.exports) module.exports = factory(); else root.FWCore = factory(); })(this, function(){
"use strict";
var PLAYER_R = 0.5, WALK = 3.6, RUN = 7.2, TURN = 10, ACCEL = 10;
/* x runs east, z runs south. Boxes are centred: {x,z,w (east-west size),d (north-south size)}. */
var WORLD = {
  bounds: {minX:-900, maxX:900, minZ:-900, maxZ:900},   /* Phase 13: a huge world, so getting around on foot is a real journey */
  spawn: {x:0, z:12},
  boxes: [
    {id:"motors",   x:-42, z:-24, w:26, d:18},
    {id:"fashion",  x: 42, z:-24, w:26, d:18},
    {id:"training", x:-42, z: 26, w:26, d:18},
    {id:"hq",       x: 42, z: 26, w:26, d:18},
    {id:"arena",    x:  0, z:-66, w:44, d:30},
    /* Phase 9: Buzz Bank, the airport terminal and three ATM kiosks */
    {id:"bank", x:72, z:-20, w:22, d:14}, {id:"airport", x:40, z:-148.5, w:40, d:14},
    {id:"atm", x:-9, z:-13, w:1.4, d:1.1}, {id:"atm", x:16.5, z:-146, w:1.4, d:1.1}, {id:"atm", x:84, z:-8.6, w:1.4, d:1.1},
    /* Phase 12: the airfield (hangars, parked aircraft, ground vehicles) */
    {id:"hangar", x:-135, z:-190, w:36, d:28}, {id:"hangar", x:150, z:-190, w:36, d:28},
    {id:"plane", x:-75, z:-189, w:11, d:3.4}, {id:"plane", x:-42, z:-189, w:14, d:3.4}, {id:"plane", x:-5, z:-189, w:17, d:3.6}, {id:"plane", x:45, z:-189, w:20, d:4},
    {id:"truck", x:-22, z:-199.5, w:7, d:2.6}, {id:"truck", x:12, z:-179, w:3.4, d:1.8},
    /* plaza benches */
    {id:"bench", x:-16, z:-6, w:1.2, d:3.6}, {id:"bench", x:16, z:-6, w:1.2, d:3.6}, {id:"bench", x:-16, z:6, w:1.2, d:3.6}, {id:"bench", x:16, z:6, w:1.2, d:3.6},
    {id:"bench", x:-6, z:-17, w:3.6, d:1.2}, {id:"bench", x:6, z:-17, w:3.6, d:1.2}, {id:"bench", x:-6, z:17, w:3.6, d:1.2}, {id:"bench", x:6, z:17, w:3.6, d:1.2},
    /* a few houses between the town and the ring road */
    {id:"house", x:-72, z:-40, w:12, d:10}, {id:"house", x:-72, z:38, w:12, d:10}, {id:"house", x:72, z:-36, w:12, d:10}, {id:"house", x:72, z:42, w:12, d:10},
    {id:"house", x:-72, z:64, w:12, d:10}, {id:"house", x:72, z:66, w:12, d:10}, {id:"house", x:-32, z:70, w:12, d:10}, {id:"house", x:34, z:72, w:12, d:10},
    {id:"house", x:-118, z:-45, w:12, d:10}, {id:"house", x:-118, z:-85, w:12, d:10}, {id:"house", x:-118, z:45, w:12, d:10}, {id:"house", x:-118, z:85, w:12, d:10},
    {id:"house", x:118, z:-45, w:12, d:10}, {id:"house", x:118, z:-85, w:12, d:10}, {id:"house", x:118, z:45, w:12, d:10}, {id:"house", x:118, z:85, w:12, d:10},
    {id:"house", x:-45, z:-118, w:12, d:10}, {id:"house", x:-85, z:-118, w:12, d:10}, {id:"house", x:45, z:-118, w:12, d:10}, {id:"house", x:85, z:-118, w:12, d:10},
    {id:"house", x:-45, z:118, w:12, d:10}, {id:"house", x:-85, z:118, w:12, d:10}, {id:"house", x:45, z:118, w:12, d:10}, {id:"house", x:85, z:118, w:12, d:10},
    /* parked cars */
    {id:"car", x:25, z:-13, w:6, d:2.8}, {id:"car", x:33, z:-13, w:6, d:2.8}, {id:"car", x:41, z:-13, w:6, d:2.8},
    {id:"car", x:-25, z:13, w:6, d:2.8}, {id:"car", x:-33, z:13, w:6, d:2.8}, {id:"car", x:-41, z:13, w:6, d:2.8}
  ],
  cylinders: [
    {id:"fountain", x:0, z:0, r:8},
    {id:"tower", x:68, z:-62, r:3.2},
    {id:"atc", x:76, z:-148, r:2.6},
    {id:"tank", x:118, z:-247, r:4.5}, {id:"tank", x:130, z:-247, r:4.5}, {id:"tank", x:142, z:-247, r:4.5}
  ],
  /* where a player can interact. door = where the entrance is, r = how close you need to be */
  spots: [
    {id:"centre",   name:"BUZZ CITY CENTRE", x:0,   z:-14, r:7,   interact:false},
    {id:"motors",   name:"BUZZ MOTORS",      x:-42, z:-11, r:4.8, interact:true, label:"ENTER BUZZ MOTORS"},
    {id:"fashion",  name:"BUZZ FASHION",     x:42,  z:-11, r:4.8, interact:true, label:"ENTER BUZZ FASHION"},
    {id:"hq",       name:"MY HEADQUARTERS",  x:42,  z:13,  r:4.8, interact:true, label:"VISIT MY HEADQUARTERS"},
    {id:"arena",    name:"BUZZ ARENA",       x:0,   z:-46, r:6.5, interact:true, label:"ENTER BUZZ ARENA"},
    {id:"training", name:"BUZZ TRAINING CENTRE", x:-42, z:13, r:4.8, interact:true, label:"ENTER BUZZ TRAINING CENTRE"},
    {id:"bank",     name:"BUZZ BANK",        x:72,  z:-10.5, r:4.8, interact:true, label:"ENTER BUZZ BANK"},
    {id:"airport",  name:"BUZZ AIRPORT",     x:40,  z:-139.4, r:6.5, interact:true, label:"ENTER BUZZ AIRPORT"},
    {id:"atm",      name:"ATM",              x:-9,  z:-11.2, r:2.6, interact:true, label:"USE ATM"},
    {id:"atm",      name:"ATM",              x:16.5, z:-143.6, r:2.6, interact:true, label:"USE ATM"},
    {id:"atm",      name:"ATM",              x:84,  z:-6.9,  r:2.6, interact:true, label:"USE ATM"}
  ]
};
(function(){ for(var i=0;i<WORLD.boxes.length;i++){ var b = WORLD.boxes[i]; b.x0 = b.x-b.w/2; b.x1 = b.x+b.w/2; b.z0 = b.z-b.d/2; b.z1 = b.z+b.d/2; } })();
/* trees and street lights are solid posts too (positions shared with the renderer) */
WORLD.posts = [];
(function(){ var xs = [-78,-66,-54,-30,30,54,66,78];
  xs.forEach(function(x){ WORLD.posts.push({kind:"tree", x:x, z:-9.5, r:0.7}, {kind:"tree", x:x, z:9.5, r:0.7}); });
  [-34,34,56,70].forEach(function(z){ WORLD.posts.push({kind:"tree", x:-9.5, z:z, r:0.7}, {kind:"tree", x:9.5, z:z, r:0.7}); });
  [-26,26,-36,36,-60,60,-76,76].forEach(function(v){ WORLD.posts.push({kind:"lamp", x:v, z:7.5, r:0.35}, {kind:"lamp", x:v, z:-7.5, r:0.35}); });
  [-13.5,13.5].forEach(function(v){ WORLD.posts.push({kind:"lamp", x:13.5, z:v, r:0.35}, {kind:"lamp", x:-13.5, z:v, r:0.35}); });
  [-11,11].forEach(function(v){ WORLD.posts.push({kind:"tree", x:15, z:v, r:0.7}, {kind:"tree", x:-15, z:v, r:0.7}); });   /* shade in the plaza */
  /* the ring road: lamps along its inside edge, trees along its outside edge */
  [-80,-62,-44,-26,26,44,62,80].forEach(function(v){ WORLD.posts.push({kind:"lamp", x:v, z:-92.5, r:0.35}, {kind:"lamp", x:v, z:92.5, r:0.35}, {kind:"lamp", x:-92.5, z:v, r:0.35}, {kind:"lamp", x:92.5, z:v, r:0.35}); });
  for(var t=-112; t<=112; t+=14){ WORLD.posts.push({kind:"tree", x:t, z:-110, r:0.7}, {kind:"tree", x:t, z:110, r:0.7}); if(t>-112 && t<112) WORLD.posts.push({kind:"tree", x:-110, z:t, r:0.7}, {kind:"tree", x:110, z:t, r:0.7}); }
})();
/* drivable surfaces (anywhere else is grass, which slows cars down) */
WORLD.roads = [
  {x0:-171,x1:171,z0:-6,z1:6}, {x0:-6,x1:6,z0:-171,z1:171},                                            /* the two main roads, out to the outer highway */
  {x0:-106,x1:106,z0:-106,z1:-94}, {x0:-106,x1:106,z0:94,z1:106}, {x0:-106,x1:-94,z0:-106,z1:106}, {x0:94,x1:106,z0:-106,z1:106},   /* the ring road */
  {x0:23,x1:41,z0:-16.25,z1:-9.75}, {x0:-41,x1:-23,z0:9.75,z1:16.25},                                 /* the two parking lots */
  {x0:-141,x1:141,z0:-171,z1:-159}, {x0:-141,x1:141,z0:159,z1:171}, {x0:-171,x1:-159,z0:-141,z1:141}, {x0:159,x1:171,z0:-141,z1:141},   /* the outer highway (its corners are cut off, see below) */
  {x0:-171,x1:171,z0:126,z1:138}, {x0:-171,x1:171,z0:-138,z1:-126}, {x0:126,x1:138,z0:-171,z1:171}, {x0:-138,x1:-126,z0:-171,z1:171}       /* country lanes */
];
/* four diagonal avenues from the corners of the ring road out to the cut corners of the outer highway */
WORLD.segs = [{ax:100,az:100,bx:150,bz:150,w:12}, {ax:-100,az:100,bx:-150,bz:150,w:12}, {ax:100,az:-100,bx:150,bz:-150,w:12}, {ax:-100,az:-100,bx:-150,bz:-150,w:12},
  /* the corners of the outer highway are cut off, so every bend is a gentle 45 degrees and each avenue meets the highway at a right angle */
  {ax:165,az:135,bx:135,bz:165,w:12}, {ax:-165,az:135,bx:-135,bz:165,w:12}, {ax:165,az:-135,bx:135,bz:-165,w:12}, {ax:-165,az:-135,bx:-135,bz:-165,w:12}];
/* Phase 9: scenic slalom roads. In each of the east, west and south strips between a country lane and the outer highway the road
   weaves from side to side, so driving there is a proper drive. (The north strip is the airport.) Plus the airport forecourt. */
(function(){
  var n = 9, i, a, b;
  function weave(fn){ for(i = 0; i < n; i++){ a = fn(i); b = fn(i+1); WORLD.segs.push({ax:a[0], az:a[1], bx:b[0], bz:b[1], w:8}); } }
  function t(k){ return -132 + 264*k/n; }
  function w(k){ return (k % 2 ? 4.5 : -4.5); }
  weave(function(k){ return [148.5 + w(k), t(k)]; });      /* east */
  weave(function(k){ return [-148.5 - w(k), t(k)]; });     /* west */
  weave(function(k){ return [t(k), 148.5 + w(k)]; });      /* south */
  WORLD.segs.push({ax:18, az:-139.8, bx:62, bz:-139.8, w:3.6});   /* airport forecourt */
})();
/* Phase 13: long highways, eight towns and five roadside stops. Everything here is deterministic so a multiplayer server using this file agrees with the game. */
WORLD.towns = [];
(function(){
  function seg(ax, az, bx, bz, w){ WORLD.segs.push({ax:ax, az:az, bx:bx, bz:bz, w:w || 12}); }
  seg(170,0,850,0); seg(-850,0,-170,0); seg(-850,-600,850,-600); seg(-850,300,850,300); seg(-850,600,850,600);
  seg(300,-850,300,850); seg(-300,-850,-300,850); seg(600,-850,600,850); seg(-600,-850,-600,850); seg(0,170,0,850); seg(0,-850,0,-262);
  seg(-850,-850,850,-850,10); seg(-850,850,850,850,10); seg(-850,-850,-850,850,10); seg(850,-850,850,850,10);
  var TOWNS = [["eastgate","EASTGATE",600,0,"town"],["westbrook","WESTBROOK",-600,0,"town"],["southport","SOUTHPORT",0,600,"town"],["northfield","NORTHFIELD",0,-600,"town"],
               ["highland","HIGHLAND PARK",600,-600,"town"],["riverside","RIVERSIDE",-600,-600,"town"],["sunset","SUNSET BAY",600,600,"town"],["oakwood","OAKWOOD",-600,600,"town"],
               ["stop_e","EAST STOP",300,0,"stop"],["stop_w","WEST STOP",-300,0,"stop"],["stop_s","SOUTH STOP",0,300,"stop"],["stop_se","SE STOP",300,300,"stop"],["stop_sw","SW STOP",-300,300,"stop"]];
  var seed = 1234567;
  function rnd(){ seed = (seed*1664525 + 1013904223) >>> 0; return seed/4294967296; }
  function box(id, x, z, w, d, f, extra){ var b = {id:id, x:x, z:z, w:w, d:d, f:f}; for(var k in extra) b[k] = extra[k]; b.x0 = x-w/2; b.x1 = x+w/2; b.z0 = z-d/2; b.z1 = z+d/2; WORLD.boxes.push(b); return b; }
  function spot(id, name, x, z, label, town){ WORLD.spots.push({id:id, name:name, x:x, z:z, r:5, interact:true, label:label, town:town}); }
  TOWNS.forEach(function(t){
    var id = t[0], nm = t[1], cx = t[2], cz = t[3], kind = t[4]; WORLD.towns.push({id:id, name:nm, x:cx, z:cz, kind:kind});
    box("shop", cx+32, cz-32, 20, 12, 1, {sign:"ENERGY STOP", sub:"DRINKS  |  FOOD  |  BOOSTS", color:0xe0a21c}); spot("stop_energy", nm+" ENERGY STOP", cx+32, cz-22, "BUY DRINKS AND FOOD", id);
    box("taxi", cx+30, cz+30, 12, 8, -1, {sign:"TAXI", sub:"RIDES BETWEEN TOWNS", color:0xf2c200}); spot("stop_taxi", nm+" TAXI RANK", cx+30, cz+22, "CALL A TAXI", id);
    if(kind === "town"){
      box("motel", cx-36, cz-32, 34, 12, 1, {sign:"BUZZ MOTEL", sub:"REST  |  RECOVER", color:0x2f6f9f}); spot("stop_motel", nm+" MOTEL", cx-36, cz-22, "REST AT THE MOTEL", id);
      box("outlet", cx-34, cz+34, 28, 14, -1, {sign:"BUZZ MOTORS", sub:"OUTLET  |  BUY A CAR", color:0x8f1f2f}); spot("stop_outlet", nm+" MOTORS OUTLET", cx-34, cz+23, "BROWSE CARS", id);
      var placed = 0, tries = 0;
      while(placed < 7 && tries++ < 80){
        var hx = cx + (rnd()-0.5)*190, hz = cz + (rnd()-0.5)*190, hw = 9 + rnd()*7, hd = 8 + rnd()*6, bad = Math.abs(hx-cx) < 70 && Math.abs(hz-cz) < 60;
        if(!bad && nearRoad(hx, hz, Math.max(hw, hd)/2 + 9)) bad = true;
        for(var q = 0; q < WORLD.boxes.length && !bad; q++){ var o = WORLD.boxes[q]; if(hx+hw/2+4 > o.x0 && hx-hw/2-4 < o.x1 && hz+hd/2+4 > o.z0 && hz-hd/2-4 < o.z1) bad = true; }
        if(!bad){ box("house", hx, hz, hw, hd, rnd() < 0.5 ? 1 : -1, {color:[0xd8c7a8,0xb7c4cf,0xc9a88a,0xa6b79a,0xe3d3c4][Math.floor(rnd()*5)], h:6+rnd()*5}); placed++; }
      }
    }
  });
})();
/* two benches in every town and roadside stop (added after the houses, so those stay where they were) */
WORLD.towns.forEach(function(t){
  [-1,1].forEach(function(sx){
    var sd = t.z > 0 ? 1 : t.z < 0 ? -1 : sx, b = {id:"bench", x:t.x + sx*14, z:t.z + sd*11, w:3.6, d:1.2};
    b.x0 = b.x-b.w/2; b.x1 = b.x+b.w/2; b.z0 = b.z-b.d/2; b.z1 = b.z+b.d/2; WORLD.boxes.push(b);
  });
});
/* Phase 18: the Buzz Business Center (businesses are bought and collected here) */
(function(){ var bc = {id:"bizcenter", x:-72, z:18, w:14, d:10}; bc.x0 = -79; bc.x1 = -65; bc.z0 = 13; bc.z1 = 23; WORLD.boxes.push(bc);
  WORLD.spots.push({id:"bizcenter", name:"BUZZ BUSINESS CENTER", x:-72, z:11.4, r:4.6, interact:true, label:"ENTER BUSINESS CENTER"}); })();
/* Phase 19: the Business District. Eight streets (four east, four west of the city) with 16 plots each = 128 shop plots.
   A plot number is stored in the database for every business, so everyone sees the same shop in the same place. */
WORLD.shops = (function(){
  var plots = [], n = 0;
  [1, -1].forEach(function(side){ [-70, -130, -190, -250].forEach(function(z0){
    WORLD.segs.push({ax:side*190, az:z0, bx:side*300, bz:z0, w:8});
    [-1, 1].forEach(function(row){ for(var i = 0; i < 8; i++){
      var x = side*(207 + i*11), z = z0 + row*12.5, f = row < 0 ? 1 : -1;
      plots.push({n:n++, x:x, z:z, f:f, w:8, d:7, door:{x:x, z:z + f*5.1}}); } }); }); });
  return {plots:plots, streets:[{x:245, z:-160}, {x:-245, z:-160}]};
})();
/* Phase 16: housing. The Real Estate Office, four residential districts (6 plots each) and the interior sizes.
   Plot ids (mansion-1 ... tropical-6) are the same ones the database knows. Everything is fixed numbers, so the server and the game agree. */
WORLD.housing = (function(){
  var TYPES = {
    mansion:  {name:"Mega Mansion",   district:"LUXURY HILLS",       w:40, d:26, h:16, int:{w:60, d:40}},   /* a gated estate: 64 m wide, from the road to the back wall about 72 m deep */
    beach:    {name:"Beach House",    district:"BUZZ BEACH",         w:18, d:14, h:7,  int:{w:30, d:22}},
    penthouse:{name:"Penthouse",      district:"SKYLINE BUSINESS",   w:16, d:16, h:46, int:{w:34, d:24}},
    tropical: {name:"Tropical House", district:"PALM BAY",           w:16, d:14, h:7,  int:{w:30, d:24}}
  };
  var lots = [], byId = {}, i;
  function add(type, n, x, z, f){ var T = TYPES[type], L = {id:type+"-"+n, type:type, n:n, x:x, z:z, w:T.w, d:T.d, f:f};
    L.door = {x:x, z:z + f*(T.d/2 + 1.6)}; L.out = {x:x, z:z + f*(T.d/2 + 2.8)}; L.outer = f*35; lots.push(L); byId[L.id] = L;
    var b = {id:"villa", x:x, z:z, w:T.w, d:T.d}; b.x0 = x-T.w/2; b.x1 = x+T.w/2; b.z0 = z-T.d/2; b.z1 = z+T.d/2; WORLD.boxes.push(b);
    if(type === "mansion"){
      var wb = function(lx0, lx1, lz0, lz1){ var za = z + f*lz0, zb = z + f*lz1, bb = {id:"wall", x:x + (lx0+lx1)/2, z:(za+zb)/2, w:lx1-lx0, d:Math.abs(zb-za)}; bb.x0 = x+lx0; bb.x1 = x+lx1; bb.z0 = Math.min(za, zb); bb.z1 = Math.max(za, zb); WORLD.boxes.push(bb); };
      wb(-32, -4.5, 34.7, 35.3); wb(4.5, 32, 34.7, 35.3); wb(-31.6, -31, -36.6, 35.3); wb(31, 31.6, -36.6, 35.3); wb(-31.6, 31.6, -36.6, -36);
    }
    WORLD.spots.push({id:"house_"+L.id, name:T.name.toUpperCase(), x:L.door.x, z:L.door.z, r:3.4, interact:true, label:"ENTER HOUSE", lot:L.id}); }
  for(i = 0; i < 6; i++){ add("mansion",  i+1, 340 + Math.floor(i/2)*64, i%2 ? -256 : -344, i%2 ? -1 : 1); }
  for(i = 0; i < 6; i++){ add("beach",    i+1, -340 - Math.floor(i/2)*36, i%2 ? -284 : -316, i%2 ? -1 : 1); }
  for(i = 0; i < 6; i++){ add("penthouse",i+1, 70 + i*34, 325, -1); }
  for(i = 0; i < 6; i++){ add("tropical", i+1, -70 - i*34, 322, -1); }
  WORLD.segs.push({ax:300, az:-300, bx:510, bz:-300, w:10}, {ax:-300, az:-300, bx:-450, bz:-300, w:10});   /* private roads into the two cul-de-sac districts */
  [{x0:-500, x1:-306, z0:-420, z1:-340}, {x0:-500, x1:-306, z0:-260, z1:-180}].forEach(function(r){   /* the sea beside Buzz Beach: you cannot walk into it */
    WORLD.boxes.push({id:"sea", x:(r.x0+r.x1)/2, z:(r.z0+r.z1)/2, w:r.x1-r.x0, d:r.z1-r.z0, x0:r.x0, x1:r.x1, z0:r.z0, z1:r.z1}); });
  var office = {id:"estate", x:-72, z:-18, w:14, d:10}; office.x0 = -79; office.x1 = -65; office.z0 = -23; office.z1 = -13; WORLD.boxes.push(office);
  WORLD.spots.push({id:"estate", name:"BUZZ REAL ESTATE", x:-72, z:-11.4, r:4.6, interact:true, label:"ENTER REAL ESTATE OFFICE"});
  function spawnOf(type){ var I = TYPES[type].int; return {x:0, z:I.d/2 - 2.6}; }
  return {TYPES:TYPES, lots:lots, byId:byId, office:office, spawnOf:spawnOf,
    districts:[{type:"mansion", x:404, z:-300}, {type:"beach", x:-390, z:-300}, {type:"penthouse", x:155, z:325}, {type:"tropical", x:-155, z:322}]};
})();
WORLD.plazaR = 25;   /* the paving out to 20 m, then the road that circles it */
/* approved places where your car can be parked and spawned (rot = direction the car faces) */
WORLD.parking = [
  {name:"Buzz Motors", x:-46, z:-4.2, rot:Math.PI/2}, {name:"Buzz Motors", x:-38, z:-4.2, rot:Math.PI/2},
  {name:"Buzz Fashion", x:46, z:-4.2, rot:Math.PI/2}, {name:"Buzz Fashion", x:38, z:-4.2, rot:Math.PI/2},
  {name:"Buzz Training Centre", x:-46, z:4.2, rot:-Math.PI/2}, {name:"Buzz Training Centre", x:-38, z:4.2, rot:-Math.PI/2},
  {name:"Headquarters", x:46, z:4.2, rot:-Math.PI/2}, {name:"Headquarters", x:38, z:4.2, rot:-Math.PI/2},
  {name:"Buzz Arena", x:4.2, z:-40, rot:Math.PI}, {name:"Buzz Arena", x:-4.2, z:-40, rot:0},
  {name:"Buzz Bank", x:67, z:-4.2, rot:Math.PI/2}, {name:"Buzz Bank", x:77, z:-4.2, rot:Math.PI/2},
  {name:"Buzz Airport", x:26, z:-139.8, rot:Math.PI/2}, {name:"Buzz Airport", x:54, z:-139.8, rot:Math.PI/2}
];
/* how far past the edge of a road a point may be and still count (m = 0: exactly on it) */
function nearRoad(x, z, m){
  var i, r, sg, dx, dz, L2, t, cx, cz;
  for(i=0;i<WORLD.roads.length;i++){ r = WORLD.roads[i]; if(x>=r.x0-m && x<=r.x1+m && z>=r.z0-m && z<=r.z1+m) return true; }
  for(i=0;i<WORLD.segs.length;i++){ sg = WORLD.segs[i]; dx = sg.bx-sg.ax; dz = sg.bz-sg.az; L2 = dx*dx+dz*dz; t = Math.max(0, Math.min(1, ((x-sg.ax)*dx + (z-sg.az)*dz)/L2)); cx = sg.ax+dx*t-x; cz = sg.az+dz*t-z; if(cx*cx+cz*cz <= (sg.w/2+m)*(sg.w/2+m)) return true; }
  return false;
}
function onRoad(x, z){
  if(x*x+z*z < WORLD.plazaR*WORLD.plazaR) return true;
  return nearRoad(x, z, 0);
}
/* the countryside: lamps along the new roads and trees scattered in the open fields (the same everywhere, because the random numbers are seeded) */
(function(){
  var P = WORLD.posts, i, k, t, sd = 20261201;
  function rnd(){ sd = (sd*1664525 + 1013904223) >>> 0; return sd/4294967296; }
  WORLD.posts = P = P.filter(function(p){ return !(p.kind === "tree" && nearRoad(p.x, p.z, 2.5)); });   /* the old tree line must not stand on a new road */
  function lamp(x, z){ if(!nearRoad(x, z, 0) && Math.abs(x) < 186 && Math.abs(z) < 186) P.push({kind:"lamp", x:x, z:z, r:0.35}); }
  for(t = -140; t <= 140; t += 28){ lamp(t, -157.5); lamp(t, 157.5); lamp(-157.5, t); lamp(157.5, t); }          /* inside edge of the outer highway */
  for(t = -150; t <= 150; t += 30){ lamp(t, 124.5); lamp(t, -124.5); lamp(124.5, t); lamp(-124.5, t); }          /* along the country lanes */
  for(t = 118; t <= 135; t += 17){ [[1,1],[-1,1],[1,-1],[-1,-1]].forEach(function(q){ lamp(q[0]*(t + 5.1), q[1]*(t - 5.1)); }); }   /* along the diagonal avenues */
  var placed = [];
  for(k = 0; k < 2200 && placed.length < 150; k++){
    var x = (rnd()*2 - 1)*181, z = (rnd()*2 - 1)*181; if(Math.max(Math.abs(x), Math.abs(z)) < 114) continue; if(z < -166) continue; if(nearRoad(x, z, 6)) continue;   /* no trees on the airfield */
    var bad = false; for(i = 0; i < WORLD.boxes.length && !bad; i++){ var b = WORLD.boxes[i]; if(x > b.x0-4 && x < b.x1+4 && z > b.z0-4 && z < b.z1+4) bad = true; }
    for(i = 0; i < placed.length && !bad; i++){ var q = placed[i], ddx = q.x-x, ddz = q.z-z; if(ddx*ddx + ddz*ddz < 49) bad = true; }
    for(i = 0; i < P.length && !bad; i++){ var pp = P[i], px = pp.x-x, pz = pp.z-z; if(px*px + pz*pz < 16) bad = true; }
    if(!bad){ placed.push({x:x, z:z}); P.push({kind:"tree", x:x, z:z, r:0.7}); }
  }
  /* a border of trees just inside the hedge */
  /* (the old border of trees is gone: the world now continues past the city) */
  [[-100,-174],[5,-174],[110,-174],[-100,-202],[5,-202],[110,-202]].forEach(function(m){ P.push({kind:"mast", x:m[0], z:m[1], r:0.5}); });   /* apron floodlight masts (drawn by the renderer) */
})();
/* ---------- cars (driving rules shared with the server) ---------- */
var CAR_STATS = {   /* speed and handling are 1 to 5 stars, len and wid in metres */
  car_pup:{speed:2,handling:4,len:3.4,wid:1.8}, car_rookie:{speed:3,handling:3,len:4.3,wid:1.9}, car_van:{speed:2,handling:2,len:4.6,wid:2.0}, car_main:{speed:4,handling:4,len:4.3,wid:1.9},
  car_heavy:{speed:3,handling:2,len:5.0,wid:2.0}, car_suv:{speed:3,handling:3,len:4.7,wid:2.0}, car_gt:{speed:5,handling:5,len:4.5,wid:1.95}, car_limo:{speed:2,handling:1,len:7.2,wid:1.95},
  /* 2026 line-up */
  car_gtv8:{speed:5,handling:5,len:4.7,wid:2.0}, car_hyper:{speed:5,handling:5,len:4.6,wid:2.05}, car_turbo:{speed:5,handling:4,len:4.5,wid:1.95}, car_evscout:{speed:3,handling:4,len:4.4,wid:1.95},
  car_ev9:{speed:3,handling:2,len:5.1,wid:2.05}, car_evnova:{speed:4,handling:4,len:4.7,wid:1.98}, car_evpick:{speed:3,handling:3,len:4.4,wid:1.9}, car_evsedan:{speed:4,handling:4,len:4.7,wid:1.92}
};
function CS(){ try{ return (typeof window !== "undefined" && window.FWVehicles && window.FWVehicles.scale) || 1; }catch(e){ return 1; } }
function carSpec(id){ var c = CAR_STATS[id]; if(!c) return null; return {id:id, max:12+c.speed*3.4, accel:6+c.speed*1.4, brake:20, rev:7, turn:1.1+c.handling*0.22, len:c.len*CS(), wid:c.wid*CS(), r:c.wid*CS()/2+0.05}; }
function createCar(x, z, rot){ return {x:x, z:z, rot:rot||0, vx:0, vz:0, speed:0, steer:0, hit:false}; }
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function angDiff(a,b){ var d = b-a; while(d>Math.PI) d-=2*Math.PI; while(d<-Math.PI) d+=2*Math.PI; return d; }
function pushCircleOutOfBox(p, b, r){
  var cx = clamp(p.x,b.x0,b.x1), cz = clamp(p.z,b.z0,b.z1), dx = p.x-cx, dz = p.z-cz, d2 = dx*dx+dz*dz;
  if(d2 >= r*r) return;
  if(d2 > 1e-9){ var d = Math.sqrt(d2), k = (r-d)/d; p.x += dx*k; p.z += dz*k; return; }
  var l = p.x-b.x0, rr = b.x1-p.x, t = p.z-b.z0, bt = b.z1-p.z, m = Math.min(l,rr,t,bt);
  if(m===l) p.x = b.x0-r; else if(m===rr) p.x = b.x1+r; else if(m===t) p.z = b.z0-r; else p.z = b.z1+r;
}
function pushCircleOutOfCircle(p, c, r){
  var dx = p.x-c.x, dz = p.z-c.z, d = Math.sqrt(dx*dx+dz*dz), min = r+c.r; if(d >= min) return;
  if(d < 1e-6){ p.x = c.x+min; return; } var k = min/d; p.x = c.x+dx*k; p.z = c.z+dz*k;
}
/* keeps a position inside the map and out of solid things */
function resolve(p, r){
  r = r || PLAYER_R;
  for(var pass=0; pass<2; pass++){
    for(var i=0;i<WORLD.boxes.length;i++) pushCircleOutOfBox(p, WORLD.boxes[i], r);
    for(var j=0;j<WORLD.cylinders.length;j++) pushCircleOutOfCircle(p, WORLD.cylinders[j], r);
    for(var k=0;k<WORLD.posts.length;k++) pushCircleOutOfCircle(p, WORLD.posts[k], r);
  }
  var bd = WORLD.bounds; p.x = clamp(p.x, bd.minX+r, bd.maxX-r); p.z = clamp(p.z, bd.minZ+r, bd.maxZ-r);
  return p;
}
function createState(x, z){ return {x:x==null?WORLD.spawn.x:x, z:z==null?WORLD.spawn.z:z, rot:Math.PI, vx:0, vz:0, speed:0, running:false}; }
/* one movement step. input = {dx,dz,run}: the direction the player wants to go in the world (length 0 to 1) */
function step(s, input, dt){
  dt = clamp(dt, 0, 0.05);
  var dx = input.dx||0, dz = input.dz||0, mag = Math.sqrt(dx*dx+dz*dz), max = (input.run ? RUN : WALK) * (input.mul == null ? 1 : input.mul), tvx = 0, tvz = 0;
  if(mag > 0.05){ var m = Math.min(mag,1); tvx = dx/mag*max*m; tvz = dz/mag*max*m; }
  var k = Math.min(1, dt*ACCEL); s.vx += (tvx-s.vx)*k; s.vz += (tvz-s.vz)*k;
  var ox = s.x, oz = s.z; s.x += s.vx*dt; s.z += s.vz*dt; resolve(s);
  s.speed = dt>0 ? Math.sqrt((s.x-ox)*(s.x-ox)+(s.z-oz)*(s.z-oz))/dt : 0;
  s.running = !!input.run && s.speed > WALK*1.1;
  if(mag > 0.05){ var tr = Math.atan2(dx, dz), d = angDiff(s.rot, tr), mx = TURN*dt; s.rot += clamp(d, -mx, mx); }
  return s;
}
function nearestSpot(x, z){ var best = null, bd = 1e9; WORLD.spots.forEach(function(sp){ var d = Math.sqrt((sp.x-x)*(sp.x-x)+(sp.z-z)*(sp.z-z)); if(d < sp.r && d < bd){ bd = d; best = sp; } }); return best; }
/* one driving step. input = {thr:-1..1 (gas positive), steer:-1..1 (right positive), hb:handbrake} */
function stepCar(c, inp, dt, sp){
  dt = clamp(dt, 0, 0.05);
  var thr = clamp(inp.thr||0, -1, 1), st = clamp(inp.steer||0, -1, 1), hb = !!inp.hb, fx = Math.sin(c.rot), fz = Math.cos(c.rot);
  var along = c.vx*fx + c.vz*fz, lx = c.vx - along*fx, lz = c.vz - along*fz, surf = onRoad(c.x, c.z) ? 1 : 0.55, max = sp.max*surf;
  c.steer += (st - c.steer) * Math.min(1, dt*9);
  if(thr > 0.01){ if(along < -0.5) along += sp.brake*dt; else if(along < max) along += sp.accel*thr*dt*(1 - Math.max(0, along)/(max*1.05)); }
  else if(thr < -0.01){ if(along > 0.5) along -= sp.brake*(-thr)*dt; else along = Math.max(-sp.rev*surf, along - sp.accel*0.8*(-thr)*dt); }
  else { var dr = (2.2 + along*along*0.006)*dt; along = Math.abs(along) <= dr ? 0 : along - (along>0?1:-1)*dr; }
  if(along > max) along -= (along-max) * Math.min(1, dt*3);
  if(hb){ var hd = 16*dt; along = Math.abs(along) <= hd ? 0 : along - (along>0?1:-1)*hd; }
  var av = Math.abs(along), fall = 1/(1 + 0.6*(av/sp.max)*(av/sp.max));
  c.rot -= c.steer * sp.turn * Math.min(1, av/4) * fall * (along >= 0 ? 1 : -1) * (hb ? 1.5 : 1) * dt;
  var nfx = Math.sin(c.rot), nfz = Math.cos(c.rot), k = Math.exp(-(hb ? 1.6 : 9)*dt); lx *= k; lz *= k;
  c.vx = nfx*along + lx; c.vz = nfz*along + lz; c.x += c.vx*dt; c.z += c.vz*dt;
  /* collisions: two circles, one at each end of the car */
  var off = Math.max(0, sp.len/2 - sp.r), push = 0;
  for(var pass=0; pass<2; pass++) for(var e=-1; e<=1; e+=2){
    var q = {x:c.x + nfx*off*e, z:c.z + nfz*off*e}, ox = q.x, oz = q.z; resolve(q, sp.r);
    var ddx = q.x-ox, ddz = q.z-oz; if(ddx !== 0 || ddz !== 0){ c.x += ddx; c.z += ddz; push += Math.sqrt(ddx*ddx+ddz*ddz); }
  }
  c.hit = push > 0.02; if(c.hit){ var kk = Math.pow(0.04, dt); c.vx *= kk; c.vz *= kk; }
  c.speed = c.vx*nfx + c.vz*nfz; return c;
}
return {SHOPS:WORLD.shops, HOUSING:WORLD.housing, TOWNS:WORLD.towns, WORLD:WORLD, onRoad:onRoad, nearRoad:nearRoad, carSpec:carSpec, CAR_STATS:CAR_STATS, createCar:createCar, stepCar:stepCar, PLAYER_R:PLAYER_R, WALK:WALK, RUN:RUN, step:step, resolve:resolve, createState:createState, nearestSpot:nearestSpot, angDiff:angDiff};
});
