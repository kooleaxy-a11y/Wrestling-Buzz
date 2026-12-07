/* Free World living city (Phase 15): citizens, traffic, birds, a park pond, punching bags, weather (cloud, rain, rainbow),
   a gradient sky with drifting clouds, grass texture and road markings. Visual and local only: nothing here talks to a server.
   freeworld.js calls start() once, frame() every frame and stop() on exit. */
(function(){
"use strict";
var T = null, C = null, L = null;       /* L = everything belonging to the current visit */
var WKEY = "wb_fw_weather";
function rnd(seed){ var a = seed >>> 0; return function(){ a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function pick(R, a){ return a[Math.floor(R()*a.length)]; }
function lam(c, extra){ return new T.MeshLambertMaterial(Object.assign({color:c}, extra||{})); }
function bas(c, extra){ return new T.MeshBasicMaterial(Object.assign({color:c}, extra||{})); }
function mesh(g, geo, m, x, y, z){ var o = new T.Mesh(geo, m); o.position.set(x||0, y||0, z||0); g.add(o); return o; }
function bulk(g, geo, m, list){      /* list: [x,y,z, sx,sy,sz, rotY] */
  var im = new T.InstancedMesh(geo, m, list.length), mx = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3();
  list.forEach(function(it, i){ e.set(0, it[6]||0, 0); q.setFromEuler(e); p.set(it[0], it[1], it[2]); s.set(it[3]||1, it[4]||1, it[5]||1); mx.compose(p, q, s); im.setMatrixAt(i, mx); });
  im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; g.add(im); return im;
}
function canvasTex(w, h, draw){ var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")); return new T.CanvasTexture(c); }

/* glue the pieces of a model that share a material into one shape, so a car or citizen costs far fewer draw calls on a phone.
   Animated joints are separate groups, so they keep moving. Textured and see-through pieces are left alone. */
function bake(root, keep){
  root.children.slice().forEach(function(c){ if(!c.isMesh) bake(c, keep); });
  var by = [], v = new T.Vector3();
  root.children.forEach(function(c){ var m = c.material; if(!c.isMesh || c === keep || !c.visible || !m || Array.isArray(m) || m.map || m.transparent || c.children.length) return;
    var b = null; by.forEach(function(x){ if(x.m === m) b = x; }); if(!b) by.push(b = {m:m, list:[]}); b.list.push(c); });
  by.forEach(function(b){
    if(b.list.length < 2) return; var pos = [], nor = [];
    b.list.forEach(function(c){ var g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry, p = g.attributes.position.array, n = g.attributes.normal.array, i;
      c.updateMatrix(); var nm = new T.Matrix3().getNormalMatrix(c.matrix);
      for(i = 0; i < p.length; i += 3){ v.set(p[i], p[i+1], p[i+2]).applyMatrix4(c.matrix); pos.push(v.x, v.y, v.z); v.set(n[i], n[i+1], n[i+2]).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); } });
    var geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    b.list.forEach(function(c){ root.remove(c); }); root.add(new T.Mesh(geo, b.m));
  });
}

/* ---------- weather: the same for every player, changing every 6 minutes ---------- */
function weatherAt(ms){ var r = rnd(Math.floor(ms/360000)*2654435761)(); return r < 0.18 ? "rain" : r < 0.42 ? "cloudy" : "clear"; }
function weatherMode(){ try{ var v = localStorage.getItem(WKEY); if(v === "clear" || v === "rain" || v === "cloudy") return v; }catch(e){} return "auto"; }
function setWeather(v){ try{ localStorage.setItem(WKEY, v); }catch(e){} }

/* ---------- ground and roads ---------- */
function dressGround(g, city){
  var tx = canvasTex(128, 128, function(x){ var R = rnd(5), i; x.fillStyle = "#4cae6c"; x.fillRect(0,0,128,128);
    for(i = 0; i < 900; i++){ x.fillStyle = pick(R, ["#47a566","#53b673","#42995f","#58bb74","#4fac66"]); x.fillRect(Math.floor(R()*128), Math.floor(R()*128), 2, 2 + Math.floor(R()*3)); } });
  tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(325, 325); tx.anisotropy = 4;
  var ground = city && city.children[0]; if(ground && ground.isMesh) ground.material = new T.MeshLambertMaterial({map:tx});
  var edge = [], zebra = [], i;
  [-1,1].forEach(function(s){
    [[28.5,92],[-92,-28.5]].forEach(function(r){ var mid = (r[0]+r[1])/2, len = r[1]-r[0]; edge.push([mid,0.112,s*5.5,len,1,0.18], [s*5.5,0.112,mid,0.18,1,len]); });
    for(i = -4.8; i <= 4.8; i += 1.2){ [27, 90].forEach(function(d){ zebra.push([s*d,0.115,i,2.6,1,0.62], [i,0.115,s*d,0.62,1,2.6]); }); }
    edge.push([0,0.112,s*94.5,188,1,0.18], [0,0.112,s*105.5,212,1,0.18], [s*94.5,0.112,0,0.18,1,188], [s*105.5,0.112,0,0.18,1,212]);
  });
  var unit = new T.BoxGeometry(1,0.02,1);
  bulk(g, unit, bas(0xd8dbe0), edge); bulk(g, unit, bas(0xf2f2f2), zebra);
  /* flower beds ringing the plaza */
  var R = rnd(9), beds = [[],[],[]];
  for(i = 0; i < 260; i++){ var a = R()*Math.PI*2, r = 17.9 + R()*1.2, x = Math.cos(a)*r, z = Math.sin(a)*r; if(Math.abs(x) < 9.5 || Math.abs(z) < 9.5) continue; beds[i%3].push([x, 0.28, z, 0.8+R()*0.6, 0.8+R()*0.6, 0.8+R()*0.6]); }
  var fg = new T.SphereGeometry(0.22, 6, 5); [0xff5d8f, 0xffd23f, 0xf4f4f4].forEach(function(c, k){ if(beds[k].length) bulk(g, fg, lam(c), beds[k]); });
}

/* ---------- water ---------- */
function waterMat(){
  return new T.ShaderMaterial({
    uniforms:{uTime:{value:0}, uSky:{value:new T.Color(0x9ad7ff)}, uDeep:{value:new T.Color(0x12628c)}, uFog:{value:new T.Color(0x9ad7ff)}, uNear:{value:70}, uFar:{value:210}, uLight:{value:1}},
    vertexShader:"varying vec3 vW; varying float vD; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; vec4 mv = viewMatrix*w; vD = -mv.z; gl_Position = projectionMatrix*mv; }",
    fragmentShader:"uniform float uTime,uNear,uFar,uLight; uniform vec3 uSky,uDeep,uFog; varying vec3 vW; varying float vD;"+
      "void main(){ float a = sin(vW.x*1.7+uTime*1.6)+sin(vW.z*2.1-uTime*1.3)+sin((vW.x+vW.z)*1.1+uTime*0.9); float s = smoothstep(1.5,2.7,a);"+
      "vec3 c = mix(uDeep*uLight, uSky, 0.38+0.1*a); c += vec3(s*0.35*uLight); gl_FragColor = vec4(mix(c,uFog,smoothstep(uNear,uFar,vD)),1.0); }"});
}
function buildWater(g, s){
  var w = L.water = waterMat(), PX = -45, PZ = 52, PR = 11;
  var disc = new T.CircleGeometry(PR, 36); disc.rotateX(-Math.PI/2); mesh(g, disc, w, PX, 0.22, PZ);
  var rim = new T.TorusGeometry(PR+0.25, 0.4, 6, 40); rim.rotateX(Math.PI/2); mesh(g, rim, lam(0xb9b2a3), PX, 0.2, PZ);
  [7.25, 2.95].forEach(function(r, i){ var d = new T.CircleGeometry(r, 28); d.rotateX(-Math.PI/2); mesh(g, d, w, 0, i ? 2.27 : 1.42, 0); });
  var nm = L.env.label("BUZZ PARK", 5); nm.position.set(PX, 5, PZ - PR - 1); g.add(nm);
  var pad = new T.CircleGeometry(0.7, 8, 0.4, 5.6); pad.rotateX(-Math.PI/2); [[3,5],[-6,2],[4,-6],[-2,-7],[7,1]].forEach(function(p){ mesh(g, pad, lam(0x2f9d57), PX+p[0], 0.25, PZ+p[1]); });
  L.ducks = [0,1,2,3].map(function(i){ var d = new T.Group(), white = lam(i === 3 ? 0xf2c14e : 0xf4f4f4);
    var b = mesh(d, new T.SphereGeometry(0.45, 10, 8), white, 0, 0.28, 0); b.scale.set(0.8, 0.65, 1.15); mesh(d, new T.SphereGeometry(0.23, 8, 7), white, 0, 0.68, 0.38);
    mesh(d, new T.BoxGeometry(0.15,0.08,0.22), lam(0xff8a1a), 0, 0.65, 0.65); g.add(d); return {g:d, a:i*1.7, r:3 + i*1.8, v:(i%2 ? -1 : 1)*(0.16 + i*0.03), x:PX, z:PZ}; });
  if(!C.WORLD.cylinders.some(function(c){ return c.id === "pond"; })) C.WORLD.cylinders.push({id:"pond", x:PX, z:PZ, r:PR+0.5});
  /* fountain spray */
  var n = L.q === "low" ? 60 : 160, pos = new Float32Array(n*3), seed = [], R = rnd(3), i;
  for(i = 0; i < n; i++) seed.push({a:R()*6.28, p:R(), sp:1.6 + R()*1.5});
  var sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(pos, 3));
  var pts = new T.Points(sg, new T.PointsMaterial({color:0xcdefff, size:0.22, transparent:true, opacity:0.85, depthWrite:false})); pts.frustumCulled = false; g.add(pts);
  L.spray = {geo:sg, pos:pos, seed:seed};
}

/* ---------- sky ---------- */
function buildSky(g, s){
  var dome = new T.ShaderMaterial({side:T.BackSide, depthWrite:false, depthTest:false, fog:false,
    uniforms:{uTop:{value:new T.Color(0x3f86d8)}, uLow:{value:new T.Color(0x9ad7ff)}},
    vertexShader:"varying float vY; void main(){ vY = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader:"uniform vec3 uTop,uLow; varying float vY; void main(){ gl_FragColor = vec4(mix(uLow,uTop,smoothstep(0.02,0.55,vY)),1.0); }"});
  var d = mesh(g, new T.SphereGeometry(280, 20, 12), dome); d.renderOrder = -10; d.frustumCulled = false; L.dome = d;
  var puff = canvasTex(256, 128, function(x){ var R = rnd(21), i; for(i = 0; i < 26; i++){ var cx = 50 + R()*156, cy = 55 + R()*30, r = 20 + R()*30, gr = x.createRadialGradient(cx,cy,0,cx,cy,r); gr.addColorStop(0,"rgba(255,255,255,0.85)"); gr.addColorStop(1,"rgba(255,255,255,0)"); x.fillStyle = gr; x.beginPath(); x.arc(cx,cy,r,0,7); x.fill(); } });
  var R = rnd(33), n = L.q === "low" ? 8 : 18, i; L.clouds = [];
  for(i = 0; i < n; i++){ var sp = new T.Sprite(new T.SpriteMaterial({map:puff, transparent:true, depthWrite:false, fog:false, opacity:0.8})); var sz = 55 + R()*50; sp.scale.set(sz, sz*0.45, 1); sp.frustumCulled = false; g.add(sp);
    L.clouds.push({s:sp, a:R()*6.28, r:150 + R()*70, y:50 + R()*75, v:0.004 + R()*0.005, extra:i >= n*0.5}); }
  var bow = new T.Group(); [0xff3b3b,0xff9f1a,0xffe93b,0x4cd964,0x34aadc,0x5856d6,0xaf52de].forEach(function(c, k){
    var m = mesh(bow, new T.TorusGeometry(120 - k*2.4, 1.2, 4, 48, Math.PI), bas(c, {transparent:true, opacity:0, fog:false, depthWrite:false})); m.frustumCulled = false; });
  bow.visible = false; g.add(bow); L.bow = bow;
  /* rain streaks around the camera */
  var rn = L.q === "low" ? 280 : L.q === "medium" ? 600 : 1100, pos = new Float32Array(rn*6), drops = [];
  for(i = 0; i < rn; i++) drops.push({x:(R()-0.5)*44, y:R()*22, z:(R()-0.5)*44});
  var rg = new T.BufferGeometry(); rg.setAttribute("position", new T.BufferAttribute(pos, 3));
  var rain = new T.LineSegments(rg, new T.LineBasicMaterial({color:0xcfe3ff, transparent:true, opacity:0, depthWrite:false})); rain.frustumCulled = false; rain.visible = false; g.add(rain);
  L.rain = {m:rain, geo:rg, pos:pos, drops:drops};
}

/* ---------- walking and driving networks ---------- */
/* is the straight line between two points free of buildings, posts, benches and so on? */
function clearLine(a, b, r){
  var dx = b.x-a.x, dz = b.z-a.z, n = Math.max(1, Math.ceil(Math.sqrt(dx*dx+dz*dz)/0.8)), i;
  for(i = 0; i <= n; i++){ var x = a.x + dx*i/n, z = a.z + dz*i/n, q = {x:x, z:z}; C.resolve(q, r); if(Math.abs(q.x-x) > 0.05 || Math.abs(q.z-z) > 0.05) return false; }
  return true;
}
function node(list, x, z){ var i; for(i = 0; i < list.length; i++) if(Math.abs(list[i].x-x) < 0.5 && Math.abs(list[i].z-z) < 0.5) return list[i]; var n = {x:x, z:z, to:[]}; list.push(n); return n; }
function link(a, b){ if(a !== b && a.to.indexOf(b) < 0){ a.to.push(b); b.to.push(a); } }

/* ---------- citizens: they wander the pavements, cross at the zebras and cut round the plaza ---------- */
function walkNet(){
  var N = [], O = 8.35;
  function join(a, b){ if(clearLine(a, b)) link(a, b); }
  /* the plaza loop: use whichever radius has the fewest things in the way */
  var best = null, bestOk = -1;
  [14.6, 13.4, 12.4, 11, 17].forEach(function(r){ var pts = [], ok = 0, i; for(i = 0; i < 12; i++){ var a = i/12*Math.PI*2; pts.push({x:Math.cos(a)*r, z:Math.sin(a)*r}); }
    for(i = 0; i < 12; i++) if(clearLine(pts[i], pts[(i+1)%12])) ok++; if(ok > bestOk){ bestOk = ok; best = pts; } });
  var loop = best.map(function(p){ return node(N, p.x, p.z); });
  loop.forEach(function(p, i){ join(p, loop[(i+1)%12]); });
  function toPlaza(n){ loop.slice().sort(function(a, b){ return Math.hypot(a.x-n.x, a.z-n.z) - Math.hypot(b.x-n.x, b.z-n.z); }).some(function(p){ if(!clearLine(n, p)) return false; link(n, p); return true; }); }
  /* [direction x, direction z, far end]. The north side stops in front of the arena. */
  [[1,0,90],[-1,0,90],[0,1,90],[0,-1,44]].forEach(function(d){
    var ends = [-O, O].map(function(o){
      var px = d[0] ? 0 : o, pz = d[0] ? o : 0, near = node(N, d[0]*27 + px, d[1]*27 + pz), prev = near;
      var stops = d[2] > 50 ? [42, 66, 86, d[2]] : [35, d[2]];
      var far = near; stops.forEach(function(s){ var n = node(N, d[0]*s + px, d[1]*s + pz); join(prev, n); prev = n; far = n; });
      toPlaza(near); return {near:near, far:far};
    });
    join(ends[0].near, ends[1].near); join(ends[0].far, ends[1].far);    /* cross the road */
  });
  return N.filter(function(n){ return n.to.length; });
}
/* places to stop: bench seats and shop doors, each joined to the nearest pavement point with a clear way there */
function spots(net, doors, mine){
  var out = [];
  function add(kind, near, end, face){
    net.slice().sort(function(a, b){ return Math.hypot(a.x-near.x, a.z-near.z) - Math.hypot(b.x-near.x, b.z-near.z); }).slice(0, 6).some(function(n){
      if(!clearLine(n, near)) return false;
      var sp = {kind:kind, node:n, near:near, end:end, face:face, by:null}; (n.spots || (n.spots = [])).push(sp); out.push(sp); return true; });
  }
  (C.WORLD.boxes || []).forEach(function(b){
    if(b.id !== "bench" || !mine(b)) return;
    var long = b.d > b.w, fx = long ? (b.x < 0 ? 1 : -1) : 0, fz = long ? 0 : (b.z < 0 ? 1 : -1);     /* sit facing away from the backrest */
    [-0.7, 0.7].forEach(function(o){ var x = b.x + (long ? 0 : o), z = b.z + (long ? o : 0);
      add("seat", {x:x + fx*1.3, z:z + fz*1.3}, {x:x, z:z}, Math.atan2(fx, fz)); });
  });
  /* [door x, door z, which way the door faces] */
  doors.forEach(function(d){
    add("door", {x:d[0], z:d[1] + d[2]*1.6}, {x:d[0], z:d[1] + d[2]*0.2}, Math.atan2(0, -d[2]));
  });
  return out;
}
/* pick where to go next: anywhere but straight back, unless it is a dead end */
function onward(R, at, from){ var c = at.to.filter(function(n){ return n !== from; }); return c.length ? pick(R, c) : from; }
function citizens(g, s){
  var n = L.q === "low" ? 9 : L.q === "medium" ? 18 : 28, R = rnd(77), i;
  var skins = [0xf1c27d,0xe0ac82,0xc68642,0x8d5524,0x6b4423], shirts = [0x2f6fdb,0x27ae60,0xEDBA3E,0x8e44ad,0xf2f2f2,0xff7a1a,0x16a5a5,0xd35fa0,0xE01B32], pants = [0x22232b,0x2b3a55,0x4a3b2a,0x6b6e78], hairs = [0x1a1410,0x4a2c12,0x0e0e0e,0x8a6a2a,0x9a9a9a];
  var net = walkNet(), um = [0xE01B32,0x2f6fdb,0xEDBA3E,0x27ae60,0x15151a];
  if(!net.length) return;
  var places = spots(net, CITY_DOORS, inCity), seats = places.filter(function(p){ return p.kind === "seat"; });
  L.city = {walk:net, seats:seats};
  for(i = 0; i < n; i++){
    var shirt = pick(R, shirts), o = {lite:true, name:null, skin:pick(R, skins), shirt:shirt, pants:pick(R, pants), shoes:pick(R, [0xf2f2f2,0x15151a,0x5a3a1f]), hair:pick(R, hairs), hairStyle:pick(R, ["short","short","afro","long","pony","bald"])};
    if(R() < 0.2) o.cap = pick(R, shirts); if(R() < 0.18){ o.skirt = pick(R, shirts); o.hairStyle = pick(R, ["long","pony","afro"]); } if(R() < 0.14) o.jacket = pick(R, [0x15151a,0x3b5f8f,0x6b4423]);
    var m = window.FWPeople.build(T, o, {faceMat:L.env.faceMat}); try{ bake(m); }catch(e){} g.add(m);
    var u = new T.Group(), cone = mesh(u, new T.ConeGeometry(0.95, 0.38, 10, 1, true), lam(pick(R, um), {side:T.DoubleSide}), 0, 3.18, 0.1); mesh(u, new T.CylinderGeometry(0.025,0.025,1.35,5), lam(0x333333), 0.2, 2.45, 0.1); u.visible = false; m.add(u);
    var from = net[(i*7 + Math.floor(R()*3)) % net.length], to = pick(R, from.to), k = R();
    var c = {m:m, u:u, v:0.95 + R()*0.8, wait:0, greetT:0, from:from, to:to, x:from.x + (to.x-from.x)*k, z:from.z + (to.z-from.z)*k, rot:0, scale:0.92 + R()*0.12, R:rnd(1000 + i*131)};
    m.scale.set(c.scale, c.scale, c.scale);
    var seat = i % 4 === 1 && seats[(i*3) % (seats.length || 1)];          /* some are already sitting when you arrive */
    if(seat && !seat.by){ seat.by = c; c.spot = seat; c.state = "stay"; c.timer = 5 + R()*25; c.from = c.to = seat.node; c.x = seat.end.x; c.z = seat.end.z; c.rot = seat.face; }
    L.people.push(c);
  }
}
/* walk towards a point; true once there */
function walkTo(c, x, z, len){
  var ex = x - c.x, ez = z - c.z, left = Math.sqrt(ex*ex + ez*ez);
  if(left <= len + 0.05){ c.x = x; c.z = z; return true; }
  c.x += ex/left*len; c.z += ez/left*len; c.rot = Math.atan2(ex, ez); return false;
}
function stepPeople(s, dt, now, rain){
  var P = s.p, waved = s.me.userData.waved || 0, drv = !!(s.car && s.car.driving);
  L.people.forEach(function(c){
    var speed = c.v*(rain > 0.5 ? 1.35 : 1), sp = c.spot, state = c.state;
    var dx = P.x - c.x, dz = P.z - c.z, d2 = dx*dx + dz*dz, inside = state === "stay" && sp.kind === "door", sitting = state === "stay" && sp.kind === "seat";
    if(waved && waved !== c.seenWave && d2 < 81 && !drv && !inside){ c.seenWave = waved; c.greetT = 2.4; c.m.userData.wave(); L.env.event("greet"); }
    if(c.greetT > 0) c.greetT -= dt;
    if(state === "stay"){
      speed = 0; c.timer -= dt; if(sitting && rain > 0.5) c.timer = Math.min(c.timer, 1);
      if(sitting) c.rot = sp.face;
      if(c.timer <= 0) c.state = "leave";
    } else {
      var blocked = d2 < 2.2 && (dx*Math.sin(c.rot) + dz*Math.cos(c.rot)) > 0;
      if(c.greetT > 0 || blocked) speed = 0; else if(c.wait > 0){ c.wait -= dt; speed = 0; }
      /* don't walk through whoever is just ahead going the same way */
      if(speed) L.people.forEach(function(o){ if(o === c || o.state === "stay") return; var ox = o.x - c.x, oz = o.z - c.z;
        if(ox*ox + oz*oz < 1.2 && ox*Math.sin(c.rot) + oz*Math.cos(c.rot) > 0.2 && Math.cos(o.rot - c.rot) > 0.5) speed = Math.min(speed, o.v*0.6); });
      var len = speed*dt;
      if(!speed){ /* standing */ }
      else if(state === "to"){ if(walkTo(c, sp.near.x, sp.near.z, len)) c.state = "in"; }
      else if(state === "in"){ if(walkTo(c, sp.end.x, sp.end.z, len)){ c.state = "stay"; c.timer = sp.kind === "seat" ? 10 + c.R()*20 : 5 + c.R()*12; } }
      else if(state === "leave"){ if(walkTo(c, sp.near.x, sp.near.z, len)) c.state = "back"; }
      else if(state === "back"){ if(walkTo(c, sp.node.x, sp.node.z, len)){ if(sp.by === c) sp.by = null; c.spot = null; c.state = null; c.from = sp.node; c.to = onward(c.R, sp.node, null) || sp.node.to[0]; } }
      else {
        /* keep to the left of the path, so people coming the other way pass by */
        var u = unit(c.from, c.to), tx = c.to.x + u.z*0.4, tz = c.to.z - u.x*0.4;
        if(walkTo(c, tx, tz, len)){
          var here = c.to, free = (here.spots || []).filter(function(p){ return (p.kind === "door" || (!p.by && rain < 0.5)); });
          if(free.length && c.R() < 0.4){ c.spot = pick(c.R, free); if(c.spot.kind === "seat") c.spot.by = c; c.state = "to"; }
          else { var next = onward(c.R, here, c.from); c.from = here; c.to = next; if(c.R() < 0.08) c.wait = 1.5 + c.R()*3; }
        }
      }
    }
    sp = c.spot; inside = c.state === "stay" && sp.kind === "door"; sitting = c.state === "stay" && sp.kind === "seat";
    var x = c.x, z = c.z, vx = x - P.x, vz = z - P.z, vis = !inside && vx*vx + vz*vz < L.showR2; c.m.visible = vis; if(!vis) return;
    c.m.position.set(x, groundY(x, z, 0.16), z);
    c.m.rotation.y += C.angDiff(c.m.rotation.y, sitting ? sp.face : c.greetT > 0 ? Math.atan2(dx, dz) : c.rot) * Math.min(1, dt*8);
    if(c.m.userData.sit) c.m.userData.sit(sitting);
    c.m.userData.update(dt, speed, false);
    c.u.visible = rain > 0.35 && !sitting;
  });
}

/* ---------- traffic: cars pick a new way at every junction (they keep left, like the parked cars) ---------- */
function roadNet(){
  var N = [];
  function road(pts){ var i; for(i = 1; i < pts.length; i++) link(node(N, pts[i-1][0], pts[i-1][1]), node(N, pts[i][0], pts[i][1])); }
  function both(vals, at){ road(vals.map(function(v){ return [v, at]; })); road(vals.map(function(v){ return [at, v]; })); }
  /* main roads: east, west and south reach the plaza; the arena stands on the north one, so it starts at the ring road */
  road([[28,0],[100,0],[132,0],[165,0]]); road([[-28,0],[-100,0],[-132,0],[-165,0]]); road([[0,28],[0,100],[0,132],[0,165]]); road([[0,-100],[0,-132],[0,-165]]);
  [-100,100].forEach(function(c){ both([-100,0,100], c); });                              /* ring road */
  [-132,132].forEach(function(c){ both([-165,-132,0,132,165], c); });                    /* country lanes */
  [-165,165].forEach(function(c){ both([-141,-132,0,132,141], c); });                    /* outer highway */
  [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(function(q){ road([[141*q[0],165*q[1]],[165*q[0],141*q[1]]]); road([[165*q[0],141*q[1]],[165*q[0],132*q[1]]]); });   /* cut corners */
  return N;
}
/* a gentle curve from a to b bending towards c */
function curve(out, a, c, b){ var i; for(i = 1; i <= 8; i++){ var t = i/8, u = 1-t; out.push([u*u*a[0] + 2*u*t*c[0] + t*t*b[0], u*u*a[1] + 2*u*t*c[1] + t*t*b[1]]); } }
function unit(a, b){ var dx = b.x-a.x, dz = b.z-a.z, l = Math.sqrt(dx*dx+dz*dz) || 1; return {x:dx/l, z:dz/l, l:l}; }
/* a point in the left-hand lane, d metres along direction u from node n */
function lane(n, u, d){ return [n.x + u.x*d + u.z*2, n.z + u.z*d - u.x*2]; }
/* busy streets near the centre, quieter country roads further out */
function choose(R, list){ var w = list.map(function(n){ return Math.max(Math.abs(n.x), Math.abs(n.z)) > 110 ? 0.35 : 1; }), sum = 0, i; w.forEach(function(v){ sum += v; }); var r = R()*sum; for(i = 0; i < list.length; i++){ r -= w[i]; if(r <= 0) return list[i]; } return list[list.length-1]; }
function arm(n){ return Math.abs(Math.abs(n.x) + Math.abs(n.z) - 28) < 0.5; }
function groundY(x, z, off){ var r = C.WORLD.plazaR || 25; return x*x + z*z < r*r ? 0.22 : off; }
/* add the next stretch of road to a car: round the junction it is heading for, then on to the one after */
function extend(c){
  var at = c.to, from = c.from, u = unit(from, at), next, v, add = [], last = c.pts[c.pts.length-1];
  if(arm(at) && Math.abs(at.x + u.x*28) < 0.5 && Math.abs(at.z + u.z*28) < 0.5){      /* arrived at the plaza: go round it and leave by another road */
    next = pick(c.R, L.arms.filter(function(n){ return n !== at; }));
    var r = L.plazaR, a0 = Math.atan2(at.z, at.x) + 0.38, a1 = Math.atan2(next.z, next.x) - 0.38; while(a1 < a0) a1 += Math.PI*2;
    var p0 = [Math.cos(a0)*r, Math.sin(a0)*r], p1 = [Math.cos(a1)*r, Math.sin(a1)*r], i, steps = Math.ceil((a1-a0)/0.2);
    curve(add, last, lane(at, u, 3), p0);
    for(i = 1; i <= steps; i++){ var a = a0 + (a1-a0)*i/steps; add.push([Math.cos(a)*r, Math.sin(a)*r]); }
    var out = next.to[0]; v = unit(next, out); curve(add, p1, lane(next, v, -3), lane(next, v, 1));
    c.from = next; c.to = out;
    add.push(lane(out, v, -Math.min(6, v.l*0.45)));
  } else {
    var opts = at.to.filter(function(n){ return n !== from; }); next = opts.length ? choose(c.R, opts) : from; v = unit(at, next);
    var rad = Math.min(6, u.l*0.45, v.l*0.45), p = lane(at, v, rad), den = u.x*v.z - u.z*v.x, mid;
    if(Math.abs(den) < 0.01) mid = [(last[0]+p[0])/2, (last[1]+p[1])/2];
    else { var q = lane(at, v, 0), s = lane(at, u, 0), t = ((q[0]-s[0])*v.z - (q[1]-s[1])*v.x)/den; mid = [s[0] + u.x*t, s[1] + u.z*t]; }
    curve(add, last, mid, p);
    c.from = at; c.to = next;
    if(arm(next) && unit(at, next).x*next.x + unit(at, next).z*next.z < 0) add.push(lane(next, v, 0));
    else add.push(lane(next, v, -Math.min(6, v.l*0.45)));
  }
  add.forEach(function(p){ var b = c.pts[c.pts.length-1], d = Math.hypot(p[0]-b[0], p[1]-b[1]); if(d > 0.01){ c.pts.push(p); c.cum.push(c.cum[c.cum.length-1] + d); } });
}
function along(c, d){ var i = 0; while(i < c.pts.length - 2 && c.cum[i+1] < d) i++; var a = c.pts[i], b = c.pts[i+1], l = c.cum[i+1] - c.cum[i], u = (d - c.cum[i])/l; return {x:a[0] + (b[0]-a[0])*u, z:a[1] + (b[1]-a[1])*u, rot:Math.atan2(b[0]-a[0], b[1]-a[1])}; }
function traffic(g, s){
  var net = L.roads = roadNet(); L.junctions = net.filter(function(n){ return n.to.length > 2; }); L.arms = net.filter(arm); L.plazaR = (C.WORLD.plazaR || 25) - 2.5;
  var n = L.q === "low" ? 4 : L.q === "medium" ? 8 : 12, R = rnd(55), i;
  var ids = ["car_rookie","car_pup","car_van","car_suv","car_main","car_heavy"], cols = [0x2f6fdb,0xE01B32,0xf2f2f2,0x16a5a5,0x8e44ad,0xff7a1a,0x555a66,0x27ae60,0xf2c200];
  /* one starting stretch for each car, spread out, mostly in town */
  var starts = [[28,0,100,0],[-100,0,-28,0],[0,28,0,100],[100,-100,0,-100],[-100,100,0,100],[100,0,28,0],[-100,-100,-100,0],[100,100,100,0],[0,-100,0,-132],[0,132,132,132],[165,0,165,-132],[-165,0,-165,132]];
  for(i = 0; i < n; i++){
    var def = L.env.carDef(ids[i % ids.length]); if(!def) continue; def = Object.assign({}, def, {color:pick(R, cols)});
    var m = L.env.carModel(def); try{ bake(m, m.userData.beam); }catch(e){ try{ console.warn("fw-life bake", e); }catch(x){} } g.add(m);
    var st = starts[i % starts.length], from = node(net, st[0], st[1]), to = node(net, st[2], st[3]), v = unit(from, to), p = lane(from, v, v.l*0.3);
    var c = {m:m, from:from, to:to, pts:[p], cum:[0], d:0, max:7 + R()*4, v:0, len:def.len, x:p[0], z:p[1], rot:Math.atan2(v.x, v.z), R:rnd(500 + i*977)};
    var e = lane(to, v, -6); c.pts.push(e); c.cum.push(Math.hypot(e[0]-p[0], e[1]-p[1]));
    c.home = st; L.cars.push(c);
  }
  if(L.city){ L.city.roads = net; L.city.junctions = L.junctions; }
}
function stepTraffic(s, dt){
  var P = s.p, drv = !!(s.car && s.car.driving);
  L.cars.forEach(function(c){
    if(L.area !== "city") leaveTown(c, P);
    while(c.cum[c.cum.length-1] - c.d < 30) extend(c);
    while(c.pts.length > 3 && c.cum[1] < c.d - 1){ c.pts.shift(); c.cum.shift(); }
    var q = along(c, c.d), fx = Math.sin(q.rot), fz = Math.cos(q.rot), want = c.max + (Math.max(Math.abs(q.x), Math.abs(q.z)) > 110 ? 3 : 0);
    function check(ox, oz, reach, half){ var dx = ox - q.x, dz = oz - q.z, f = dx*fx + dz*fz, side = Math.abs(dx*fz - dz*fx); if(f > 0 && f < reach && side < half) want = Math.min(want, Math.max(0, (f - 4.5)*1.4)); }
    check(P.x, P.z, 13, drv ? 2.4 : 1.9);
    L.people.forEach(function(w){ check(w.x, w.z, 9, 1.7); });                          /* stop for people crossing */
    L.cars.forEach(function(o){ if(o !== c) check(o.x, o.z, 11, 1.8); });
    var corner = along(c, c.d + 7); if(Math.abs(C.angDiff(q.rot, corner.rot)) > 0.5) want = Math.min(want, 5);
    /* one car at a time through a junction */
    L.junctions.forEach(function(j){
      var dx = j.x - q.x, dz = j.z - q.z, d = Math.sqrt(dx*dx + dz*dz), ahead = dx*fx + dz*fz > 0;
      if(j.owner === c){ if(d > 13 || (!ahead && d > 7)) j.owner = null; return; }
      if(!ahead || d > 12) return;
      if(!j.owner) j.owner = c; else if(d > 6) want = Math.min(want, Math.max(0, (d - 7.5)*1.4));
    });
    c.stuck = want < 0.5 ? (c.stuck||0) + dt : 0; if(c.stuck > 6) c.push = 2.5;        /* never deadlock */
    if(c.push > 0){ c.push -= dt; want = Math.max(want, 2.5); }
    c.v += (want - c.v)*Math.min(1, dt*(want < c.v ? 5 : 1.4)); c.d += c.v*dt;
    q = along(c, c.d); c.x = q.x; c.z = q.z;
    c.rot += C.angDiff(c.rot, q.rot)*Math.min(1, dt*7);
    var vx = q.x - P.x, vz = q.z - P.z, d2 = vx*vx + vz*vz; c.m.visible = d2 < 150*150;
    c.m.position.set(q.x, groundY(q.x, q.z, 0.12), q.z); c.m.rotation.y = c.rot - Math.PI/2;
    if(c.m.userData.beam) c.m.userData.beam.visible = (s.tod && s.tod.night > 0.5) && d2 < 60*60;
    /* bumping into traffic pushes you aside */
    var sn = Math.sin(c.rot), cs = Math.cos(c.rot), h = Math.max(0, c.len/2 - 1);
    [-h, 0, h].forEach(function(off){
      var cx = q.x + sn*off, cz = q.z + cs*off, tgt = drv ? s.car.st : P, ex = tgt.x - cx, ez = tgt.z - cz, d = Math.sqrt(ex*ex+ez*ez), min = drv ? 2.1 : 1.5;
      if(d < min && d > 0.01){ tgt.x += ex/d*(min-d); tgt.z += ez/d*(min-d); if(drv){ tgt.vx *= 0.9; tgt.vz *= 0.9; } C.resolve(tgt, drv ? 1 : undefined); }
    });
  });
}

/* ---------- the outer towns: the same people and cars follow you to whichever town you are near ---------- */
var CITY_DOORS = [[-42,-15,1],[42,-15,1],[-42,17,-1],[72,-13,1],[0,-50.5,1]];   /* Motors, Fashion, Training, Bank, Arena */
function inCity(b){ return Math.abs(b.x) < 190 && Math.abs(b.z) < 190; }
function townArea(t){
  var N = [], O = 8.35, x = t.x, z = t.z;
  function join(a, b){ if(clearLine(a, b)) link(a, b); }
  [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){
    var ends = [-1,1].map(function(side){
      var px = d[0] ? 0 : side*O, pz = d[0] ? side*O : 0, first = node(N, x + (d[0] ? d[0]*O : px), z + (d[1] ? d[1]*O : pz)), prev = first;
      [22, 32, 44, 56].forEach(function(r){ var n = node(N, x + d[0]*r + px, z + d[1]*r + pz); join(prev, n); prev = n; });
      return {first:first, far:prev};
    });
    join(ends[0].first, ends[1].first); join(ends[0].far, ends[1].far);      /* cross the road */
  });
  var walk = N.filter(function(n){ return n.to.length; });
  var doors = [[x+32, z-26, 1]]; if(t.kind === "town") doors.push([x-36, z-26, 1], [x-34, z+27, -1]);      /* energy stop, motel, car outlet */
  var places = spots(walk, doors, function(b){ return Math.abs(b.x-x) < 60 && Math.abs(b.z-z) < 60; });
  var R = [], mid = node(R, x, z), ends = [[1,0],[-1,0],[0,1],[0,-1]].map(function(d){ var e = node(R, x + d[0]*160, z + d[1]*160); link(mid, e); return e; });
  return {walk:walk, seats:places.filter(function(p){ return p.kind === "seat"; }), roads:R, junctions:[mid], mid:mid, ends:ends};
}
/* put a car on the road from one point towards another, a fraction of the way along */
function placeCar(c, from, to, k){
  var v = unit(from, to), p = lane(from, v, v.l*k), e = lane(to, v, -6);
  c.from = from; c.to = to; c.pts = [p, e]; c.cum = [0, Math.hypot(e[0]-p[0], e[1]-p[1])]; c.d = 0; c.v = 0; c.stuck = 0; c.push = 0;
  c.x = p[0]; c.z = p[1]; c.rot = Math.atan2(v.x, v.z);
}
function moveTo(id){
  var town = null; (C.WORLD.towns || []).forEach(function(t){ if(t.id === id) town = t; });
  var area = town ? (L.areas[id] || (L.areas[id] = townArea(town))) : L.city;
  if(!area) return;
  L.area = id;
  area.seats.forEach(function(p){ p.by = null; });
  if(L.junctions) L.junctions.forEach(function(j){ j.owner = null; });
  L.roads = area.roads; L.junctions = area.junctions; L.junctions.forEach(function(j){ j.owner = null; });
  L.people.forEach(function(c, i){
    var from = area.walk[(i*7) % area.walk.length], to = pick(c.R, from.to), k = c.R(), seat = i % 4 === 1 && area.seats[(i >> 2) % (area.seats.length || 1)];
    c.from = from; c.to = to; c.x = from.x + (to.x-from.x)*k; c.z = from.z + (to.z-from.z)*k; c.state = null; c.spot = null; c.wait = 0;
    if(seat && !seat.by){ seat.by = c; c.spot = seat; c.state = "stay"; c.timer = 5 + c.R()*25; c.from = c.to = seat.node; c.x = seat.end.x; c.z = seat.end.z; c.rot = seat.face; }
  });
  L.cars.forEach(function(c, i){
    if(town) placeCar(c, area.ends[i % 4], area.mid, 0.2 + 0.18*Math.floor(i/4));
    else placeCar(c, node(L.roads, c.home[0], c.home[1]), node(L.roads, c.home[2], c.home[3]), 0.3);
  });
}
function follow(P){
  var far = Math.max(Math.abs(P.x), Math.abs(P.z));
  if(far < 190){ if(L.area !== "city") moveTo("city"); return; }
  if(far < 200) return;
  var best = null, bd = 170;
  (C.WORLD.towns || []).forEach(function(t){ var d = Math.hypot(P.x - t.x, P.z - t.z); if(d < bd){ bd = d; best = t; } });
  if(best && best.id !== L.area) moveTo(best.id);
}
/* a car reaching the edge of town drives off, and comes in again on another road, when you are too far to see it */
function leaveTown(c, P){
  var area = L.areas[L.area]; if(!area) return;
  if(c.to !== area.mid && Math.hypot(c.x - c.to.x, c.z - c.to.z) < 40 && Math.hypot(c.x - P.x, c.z - P.z) > 90){
    var free = area.ends.filter(function(e){ return e !== c.to && Math.hypot(e.x - P.x, e.z - P.z) > 90; });
    if(free.length) placeCar(c, pick(c.R, free), area.mid, 0.02);
  }
}

/* ---------- birds ---------- */
function bird(g, color, size){
  var b = new T.Group(), m = lam(color, {side:T.DoubleSide}), wings = [-1,1].map(function(sd){
    var geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute([0,0,0.28*size, sd*1.0*size,0,-0.05*size, 0,0,-0.2*size], 3)); geo.computeVertexNormals();
    var w = mesh(b, geo, m); w.frustumCulled = false; return w; });
  var body = mesh(b, new T.SphereGeometry(0.18*size, 7, 5), m); body.scale.set(0.8, 0.8, 2); g.add(b);
  return {g:b, flap:function(a){ wings[0].rotation.z = -a; wings[1].rotation.z = a; }};
}
function birds(g){
  var R = rnd(91), i, flocks = L.q === "low" ? 1 : 3;
  for(var f = 0; f < flocks; f++){ var cx = [0,-70,90][f], cz = [-20,60,40][f], rad = 30 + f*9, h = 22 + f*6;
    for(i = 0; i < 6; i++){ var b = bird(g, 0xf4f4f4, 0.75); L.flock.push({b:b, cx:cx, cz:cz, rad:rad + R()*6, h:h + R()*3, a:i*0.14 + R()*0.1, v:0.22 + f*0.03, ph:R()*6}); } }
  for(i = 0; i < (L.q === "low" ? 6 : 12); i++){
    var a = R()*6.28, r = 9.5 + R()*5.5, p = bird(g, pick(R, [0x8d93a0,0x6d7380,0xb9bec8]), 0.42);
    L.pigeons.push({b:p, hx:Math.cos(a)*r, hz:Math.sin(a)*r, x:Math.cos(a)*r, z:Math.sin(a)*r, y:0.28, rot:R()*6.28, fly:0, ph:R()*6, vx:0, vz:0});
  }
}
function stepBirds(s, dt, t){
  var P = s.p, night = s.tod && s.tod.night > 0.7;
  L.flock.forEach(function(o){ o.a += o.v*dt; var x = o.cx + Math.cos(o.a)*o.rad, z = o.cz + Math.sin(o.a)*o.rad; o.b.g.visible = !night;
    o.b.g.position.set(x, o.h + Math.sin(t*0.8 + o.ph)*1.5, z); o.b.g.rotation.y = -o.a; o.b.flap(Math.sin(t*7 + o.ph)*0.55); });
  L.pigeons.forEach(function(p){
    if(!p.fly){ var dx = p.x - P.x, dz = p.z - P.z, d = Math.sqrt(dx*dx+dz*dz);
      if(d < 3.2){ p.fly = 0.001; var k = 5/Math.max(0.3, d); p.vx = dx*k; p.vz = dz*k; L.env.event("pigeon"); }
      else { p.b.g.position.set(p.x, p.y + Math.max(0, Math.sin(t*5 + p.ph))*0.05, p.z); p.b.g.rotation.y = p.rot + Math.sin(t*0.6 + p.ph); p.b.flap(-1.25); return; } }
    p.fly += dt;
    if(p.fly < 3){ p.x += p.vx*dt; p.z += p.vz*dt; p.y += 3.4*dt; }
    else if(p.fly > 8){ var u = Math.min(1, dt*1.2); p.x += (p.hx - p.x)*u; p.z += (p.hz - p.z)*u; p.y += (0.28 - p.y)*u; if(p.y < 0.4){ p.fly = 0; p.x = p.hx; p.z = p.hz; p.y = 0.28; } }
    p.b.g.visible = !(p.fly >= 3 && p.fly <= 8);
    p.b.g.position.set(p.x, p.y, p.z); p.b.g.rotation.y = Math.atan2(p.vx, p.vz); p.b.flap(Math.sin(t*22 + p.ph)*0.9);
  });
}

/* ---------- punching bags outside the Training Centre ---------- */
function bags(g){
  [[-51,14],[-33,14]].forEach(function(p){
    var post = lam(0x3a3f4a); mesh(g, new T.CylinderGeometry(0.12,0.16,3.4,8), post, p[0]-0.9, 1.7, p[1]); mesh(g, new T.BoxGeometry(1.1,0.14,0.14), post, p[0]-0.4, 3.35, p[1]);
    var piv = new T.Group(); piv.position.set(p[0], 3.3, p[1]); g.add(piv);
    mesh(piv, new T.CylinderGeometry(0.03,0.03,0.7,5), lam(0xcfd3da), 0, -0.35, 0); mesh(piv, new T.CylinderGeometry(0.42,0.42,1.5,14), lam(0xE01B32), 0, -1.45, 0); mesh(piv, new T.CylinderGeometry(0.43,0.43,0.25,14), lam(0xf2f2f2), 0, -1.45, 0);
    L.bags.push({x:p[0], z:p[1], piv:piv, ax:0, az:0, vx:0, vz:0});
    var cyl = C.WORLD.cylinders; if(!cyl.some(function(c){ return c.id === "bag"+p[0]; })) cyl.push({id:"bag"+p[0], x:p[0], z:p[1], r:0.45});
  });
  var l = L.env.label("PUNCH ME", 3); l.position.set(-51, 4.3, 14); g.add(l);
}
/* did a punch or kick from where you stand reach a bag? */
function strikeAt(s, kind){
  if(!L || s.scene !== L.scene) return false; var P = s.p, hit = false;
  L.bags.forEach(function(b){ var dx = b.x - P.x, dz = b.z - P.z, d = Math.sqrt(dx*dx+dz*dz);
    if(d > 2.4 || Math.abs(C.angDiff(P.rot, Math.atan2(dx, dz))) > 1.1) return;
    var k = (kind === "kick" ? 4.2 : 2.6)/Math.max(0.2, d); b.vx += dz*k; b.vz -= dx*k; hit = true; });
  return hit;
}

/* ---------- lifecycle ---------- */
function start(s, env){
  T = window.THREE; C = window.FWCore; stop(); if(!T || !C || !window.FWPeople) return;
  var g = new T.Group(); s.scene.add(g);
  L = {area:"city", areas:{}, g:g, scene:s.scene, env:env, q:env.quality, people:[], cars:[], flock:[], pigeons:[], bags:[], t:0, wet:0, cloud:0, bowT:0, was:""};
  L.showR2 = L.q === "low" ? 45*45 : L.q === "medium" ? 62*62 : 85*85;
  [function(){ dressGround(g, env.city); }, function(){ buildSky(g, s); }, function(){ buildWater(g, s); }, function(){ citizens(g, s); }, function(){ traffic(g, s); }, function(){ birds(g); }, function(){ bags(g); }]
    .forEach(function(f){ try{ f(); }catch(e){ try{ console.warn("fw-life", e); }catch(x){} } });
  var now = weatherMode() === "auto" ? weatherAt(Date.now()) : weatherMode(); L.wet = now === "rain" ? 1 : 0; L.cloud = now === "clear" ? 0 : 1;
}
function frame(s, dt){
  if(!L || s.scene !== L.scene) return;                      /* away in another country */
  var t = (L.t += dt), m = weatherMode(), w = m === "auto" ? weatherAt(Date.now()) : m;
  L.wet += ((w === "rain" ? 1 : 0) - L.wet)*Math.min(1, dt*0.35); L.cloud += ((w === "clear" ? 0 : 1) - L.cloud)*Math.min(1, dt*0.35);
  var rain = L.wet, cloud = L.cloud, night = s.tod ? s.tod.night : 0, day = 1 - night, sc = s.scene, cam = s.cam.position, P = s.p;
  if(L.was === "rain" && w !== "rain") L.bowT = 90;
  if(w === "rain" && L.was !== "rain" && L.was) L.env.say("IT'S STARTING TO RAIN");
  L.was = w;
  /* the weather dims what the clock has just set */
  var grey = L.greyC || (L.greyC = new T.Color()); grey.setHex(0x7f8ea3).multiplyScalar(0.2 + 0.8*day);
  var mixg = cloud*0.35 + rain*0.4; sc.background.lerp(grey, mixg); sc.fog.color.copy(sc.background);
  sc.fog.near *= 1 - rain*0.35; sc.fog.far *= 1 - rain*0.2;
  if(s.tod){ s.tod.light.intensity *= 1 - cloud*0.3 - rain*0.3; s.tod.hemi.intensity *= 1 - rain*0.12; var vis = cloud < 0.6; s.tod.sunG.visible = s.tod.sunG.visible && vis; s.tod.sunM.visible = s.tod.sunM.visible && vis; if(cloud > 0.5) s.tod.stars.visible = false; }
  if(L.dome){ var u = L.dome.material.uniforms; u.uLow.value.copy(sc.background); var deep = L.deepC || (L.deepC = new T.Color()); deep.setHex(night > 0.5 ? 0x02040f : 0x2c6fcb); u.uTop.value.copy(sc.background).lerp(deep, 0.7*(1 - mixg)); L.dome.position.copy(cam); }
  (L.clouds||[]).forEach(function(c){ c.a += c.v*dt; c.s.position.set(cam.x + Math.cos(c.a)*c.r, c.y, cam.z + Math.sin(c.a)*c.r); var sh = (0.22 + 0.78*day)*(1 - rain*0.42); c.s.material.color.setRGB(sh, sh, sh + night*0.08); c.s.material.opacity = c.extra ? cloud*0.9 : 0.75; c.s.visible = c.s.material.opacity > 0.02; });
  if(L.bow){ L.bowT = Math.max(0, L.bowT - dt); var op = Math.min(1, L.bowT/10)*(1 - rain)*Math.max(0, day - 0.3)*0.5; L.bow.visible = op > 0.01; L.bow.position.set(cam.x, -12, cam.z - 230); L.bow.children.forEach(function(a){ a.material.opacity = op; }); }
  var r = L.rain;
  if(r){ r.m.visible = rain > 0.03; if(r.m.visible){ r.m.material.opacity = 0.55*rain; var n = r.drops.length, i, d, p = r.pos;
      for(i = 0; i < n; i++){ d = r.drops[i]; d.y -= 26*dt; if(d.y < 0) d.y += 22; var x = P.x + d.x, z = P.z + d.z; p[i*6] = x; p[i*6+1] = d.y; p[i*6+2] = z; p[i*6+3] = x + 0.06; p[i*6+4] = d.y + 0.75; p[i*6+5] = z; }
      r.geo.attributes.position.needsUpdate = true; } }
  if(L.water){ var wu = L.water.uniforms; wu.uTime.value = t; wu.uSky.value.copy(sc.background); wu.uFog.value.copy(sc.fog.color); wu.uNear.value = sc.fog.near; wu.uFar.value = sc.fog.far; wu.uLight.value = 0.3 + 0.7*day; }
  if(L.spray){ var sp = L.spray, k; for(k = 0; k < sp.seed.length; k++){ var q = sp.seed[k], v = (q.p + t*0.75) % 1, rr = v*q.sp*1.6; sp.pos[k*3] = Math.cos(q.a)*rr; sp.pos[k*3+1] = 5.4 + v*q.sp*2.2 - v*v*(q.sp*2.2 + 3.1); sp.pos[k*3+2] = Math.sin(q.a)*rr; } sp.geo.attributes.position.needsUpdate = true; }
  (L.ducks||[]).forEach(function(d){ d.a += d.v*dt; d.g.position.set(d.x + Math.cos(d.a)*d.r, 0.2 + Math.sin(t*2 + d.r)*0.03, d.z + Math.sin(d.a)*d.r); d.g.rotation.y = d.v > 0 ? -d.a : Math.PI - d.a; });
  follow(P); stepPeople(s, dt, t, rain); stepTraffic(s, dt); stepBirds(s, dt, t);
  L.bags.forEach(function(b){ b.vx += -b.ax*18*dt; b.vz += -b.az*18*dt; var damp = Math.exp(-dt*1.4); b.vx *= damp; b.vz *= damp; b.ax = Math.max(-0.9, Math.min(0.9, b.ax + b.vx*dt)); b.az = Math.max(-0.9, Math.min(0.9, b.az + b.vz*dt)); b.piv.rotation.set(b.ax, 0, b.az); });
}
function stop(){ if(!L) return; try{ L.scene.remove(L.g); L.g.traverse(function(o){ if(o.geometry) o.geometry.dispose(); }); }catch(e){} L = null; }
window.FWLife = {start:start, frame:frame, stop:stop, strike:strikeAt, setWeather:setWeather, weather:weatherMode, _state:function(){ return L; }};
})();
