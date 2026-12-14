/* WRESTLING BUZZ FREE WORLD: housing (Phase 16).
   Real Estate Office, four residential districts, enterable shared interiors, the Housing panel.
   Money, ownership and who may enter live on the server (freeworld-housing.sql + room.js). This file only shows them.
   Needs freeworld.js (it calls start / interact / onZone / onZoneNo here), fw-core.js (plot positions) and three.min.js. */
(function(){
"use strict";
var T = null, C = null, S = null, H = null, X = null;   /* THREE, FWCore, the running game, its housing data, the host helpers freeworld.js hands us */
var CAT = null, STATE = {}, MINE = [], inside = null, pending = null, built = {}, streamT = 0, catT = 0, LOAD_R = 240, KEEP_R = 330;
var mats = {}, geos = {};
function M(c){ return mats[c] || (mats[c] = new T.MeshLambertMaterial({color:c, flatShading:true})); }
function B(c){ var k = "b"+c; return mats[k] || (mats[k] = new T.MeshBasicMaterial({color:c})); }
function GL(c, o){ var k = "g"+c+"_"+o; return mats[k] || (mats[k] = new T.MeshBasicMaterial({color:c, transparent:true, opacity:o})); }
function G(k, f){ return geos[k] || (geos[k] = (function(){ var o = f(); o.userData.cached = true; return o; })()); }
function h(tag, cls, text){ var e = document.createElement(tag); if(cls) e.className = cls; if(text !== undefined) e.textContent = text; return e; }
function money(n){ return "B "+Number(n).toLocaleString(); }
function box(g, w, hh, d, mat, x, y, z){ var m = new T.Mesh(G("b"+w+"_"+hh+"_"+d, function(){ return new T.BoxGeometry(w, hh, d); }), mat); m.position.set(x, y, z); g.add(m); return m; }
function cyl(g, rt, rb, hh, seg, mat, x, y, z){ var m = new T.Mesh(G("c"+rt+"_"+rb+"_"+hh+"_"+seg, function(){ return new T.CylinderGeometry(rt, rb, hh, seg); }), mat); m.position.set(x, y, z); g.add(m); return m; }
function plane(g, w, d, mat, x, y, z){ var m = new T.Mesh(G("p"+w+"_"+d, function(){ return new T.PlaneGeometry(w, d); }), mat); m.rotation.x = -Math.PI/2; m.position.set(x, y, z); g.add(m); return m; }
function ball(g, r, mat, x, y, z, sy){ var m = new T.Mesh(G("s"+r, function(){ return new T.SphereGeometry(r, 8, 6); }), mat); m.position.set(x, y, z); if(sy) m.scale.y = sy; g.add(m); return m; }
function rot(o, y){ o.rotation.y = y; return o; }
function canvasTex(w, hh, draw){ var cv = document.createElement("canvas"); cv.width = w; cv.height = hh; draw(cv.getContext("2d"), w, hh); var t = new T.CanvasTexture(cv); t.anisotropy = 2; return t; }
function dispose(o){ o.traverse(function(c){ if(c.material && c.material.map && !c.material.userData.keep){ c.material.map.dispose(); c.material.dispose(); } }); }

/* ---------- plot data (names, owners) ---------- */
function snd(n){ try{ if(window.FWSound) window.FWSound.play(n); }catch(e){} }
function lotName(L){ return H.TYPES[L.type].name+" "+L.n; }
function priceOf(type){ if(CAT) for(var i = 0; i < CAT.types.length; i++) if(CAT.types[i].id === type) return CAT.types[i].price; return null; }
function stateOf(id){ return STATE[id] || null; }
function setLabels(){
  H.lots.forEach(function(L){ var sp = null, st = STATE[L.id];
    for(var i = 0; i < C.WORLD.spots.length; i++) if(C.WORLD.spots[i].lot === L.id){ sp = C.WORLD.spots[i]; break; } if(!sp) return;
    sp.label = !CAT ? "ENTER HOUSE" : !st ? "FOR SALE: SEE REAL ESTATE" : st.mine ? "ENTER MY "+H.TYPES[L.type].name.toUpperCase() : "VISIT "+String(st.owner).toUpperCase()+"'S HOUSE"; });
}
function applyCatalog(c){
  CAT = c; STATE = {}; (c.lots || []).forEach(function(l){ STATE[l.lot] = l; });
  X.setCash(S, c.balance); setLabels(); H.lots.forEach(paintSign);
}
function loadCatalog(){ if(!X.signedIn()) return Promise.resolve(); return X.rpc("fw_property_catalog").then(function(c){ if(S && S.alive) applyCatalog(c); }).catch(function(){}); }
function loadMine(){ if(!X.signedIn()) return Promise.resolve([]); return X.rpc("fw_property_mine").then(function(r){ MINE = r || []; return MINE; }).catch(function(){ return MINE; }); }
function nice(e){
  var m = String(e && e.message || e);
  if(/not_enough_cash/.test(m)) return "Not enough BUZZ CASH.";
  if(/property_taken/.test(m)) return "Someone just bought that plot. Pick another.";
  if(/property_owned/.test(m)) return "You already own that type of property.";
  if(/invalid_property/.test(m)) return "That property isn't for sale.";
  if(/no_wallet|no_promotion|promoter/.test(m)) return "Start Promoter Mode first to get your BUZZ CASH wallet.";
  if(/not_signed_in|JWT/.test(m)) return "Log in to buy property.";
  if(/not_your_property/.test(m)) return "That isn't your property.";
  if(/fetch|network|Failed/i.test(m)) return "No connection. Try again.";
  return "Couldn't complete that. Try again.";
}

/* ======================= EXTERIORS (built close to you, removed when far) ======================= */
var WIN = null; function winMat(){ return WIN || (WIN = new T.MeshBasicMaterial({color:0x9fd8ff})); }
function palm(g, x, z, s){
  s = s || 1; cyl(g, 0.16*s, 0.26*s, 5*s, 5, M(0x8a6a3c), x, 2.5*s, z);
  for(var k = 0; k < 6; k++){ var a = k*Math.PI/3, l = box(g, 0.35*s, 0.08*s, 2.6*s, M(k%2 ? 0x2e8b45 : 0x3da654), x + Math.sin(a)*1.1*s, 5.0*s, z + Math.cos(a)*1.1*s); l.rotation.order = "YXZ"; l.rotation.y = a; l.rotation.x = 0.45; }
}
function tree(g, x, z, s){ s = s || 1; cyl(g, 0.2*s, 0.3*s, 2.4*s, 5, M(0x6b4a2b), x, 1.2*s, z); ball(g, 1.5*s, M(0x2f7d3a), x, 3.4*s, z, 1.1); }
function lounger(g, x, z, r, col){ var o = new T.Group(); box(o, 0.8, 0.25, 2, M(col || 0xf4f4f4), 0, 0.4, 0); box(o, 0.8, 0.7, 0.12, M(col || 0xf4f4f4), 0, 0.7, -0.95).rotation.x = -0.5; o.position.set(x, 0, z); o.rotation.y = r || 0; g.add(o); }
function facade(){
  if(mats.facade) return mats.facade;
  if(window.FWReal){ try{ var bm = window.FWReal.mat("w:glass"), tm = bm.map.clone(); tm.needsUpdate = true; tm.wrapS = tm.wrapT = T.RepeatWrapping; tm.repeat.set(1, 3); var rm = new T.MeshLambertMaterial({map:tm}); rm.userData.keep = true; return mats.facade = rm; }catch(e){} }
  var t = canvasTex(64, 64, function(x, w, hh){ x.fillStyle = "#16202c"; x.fillRect(0, 0, w, hh); for(var i = 0; i < 4; i++) for(var j = 0; j < 4; j++){ x.fillStyle = (i*7 + j*13) % 5 === 0 ? "#ffe9a8" : "#7fc4ee"; x.fillRect(i*16 + 2, j*16 + 3, 12, 10); } });
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 12); t.magFilter = T.NearestFilter; var m = new T.MeshLambertMaterial({map:t}); m.userData.keep = true; return mats.facade = m;
}
function skyTex(){
  if(mats.sky) return mats.sky;
  var t = canvasTex(64, 128, function(x, w, hh){ x.fillStyle = "#1b2433"; x.fillRect(0, 0, w, hh); for(var i = 0; i < 6; i++) for(var j = 0; j < 14; j++){ x.fillStyle = (i*5 + j*3) % 4 === 0 ? "#ffd98a" : "#31425c"; x.fillRect(i*10 + 3, j*9 + 3, 6, 5); } });
  t.wrapS = t.wrapT = T.RepeatWrapping; var m = new T.MeshBasicMaterial({map:t}); m.userData.keep = true; return mats.sky = m;
}
function signBoard(L){
  var cv = document.createElement("canvas"); cv.width = 256; cv.height = 96; var t = new T.CanvasTexture(cv);
  var m = new T.Mesh(new T.PlaneGeometry(2.6, 0.98), new T.MeshBasicMaterial({map:t, side:T.DoubleSide})); m.userData.sign = {cv:cv, tex:t, lot:L.id}; return m;
}
function paintSign(L){
  var b = built[L.id]; if(!b || !b.sign) return; var u = b.sign.userData.sign, x = u.cv.getContext("2d"), st = STATE[L.id], T0 = H.TYPES[L.type];
  x.fillStyle = "#101014"; x.fillRect(0, 0, 256, 96); x.fillStyle = st ? (st.mine ? "#3fbf7f" : "#E01B32") : "#EDBA3E"; x.fillRect(0, 0, 256, 8);
  x.textAlign = "center"; x.fillStyle = "#fff"; x.font = "800 26px Anton, Impact, sans-serif"; x.fillText(T0.name.toUpperCase()+" "+L.n, 128, 38);
  x.fillStyle = st ? "#d8cfbd" : "#EDBA3E"; x.font = "700 20px Barlow, sans-serif";
  var line = !CAT ? "" : !st ? "FOR SALE: "+money(priceOf(L.type) || 0) : st.mine ? "YOUR HOME" : String(st.owner).slice(0, 18).toUpperCase();
  x.fillText(line, 128, 72); u.tex.needsUpdate = true;
}

/* joins all the plain meshes of a finished building into one mesh per material: the same picture with a few dozen draw calls instead of hundreds, which is what keeps big estates smooth on a phone */
function mergeStatic(root){
  try{
    root.updateMatrixWorld(true); var list = [], buckets = [], idx = {}; root.traverse(function(o){ if(o.isMesh && o.geometry && o.material && !o.userData.nomerge) list.push(o); });
    list.forEach(function(m){
      var geo = m.geometry.clone(); (geo.applyMatrix4 || geo.applyMatrix).call(geo, m.matrixWorld);
      var key = m.material.uuid, b = idx[key]; if(!b){ b = idx[key] = {mat:m.material, pos:[], nor:[], uv:[], ix:[], n:0}; buckets.push(b); }
      var cnt = geo.attributes.position.count, pa = geo.attributes.position.array, na = geo.attributes.normal ? geo.attributes.normal.array : null, ua = geo.attributes.uv ? geo.attributes.uv.array : null, ia = geo.index ? geo.index.array : null, q;
      for(q = 0; q < cnt*3; q++){ b.pos.push(pa[q]); b.nor.push(na ? na[q] : 0); } for(q = 0; q < cnt*2; q++) b.uv.push(ua ? ua[q] : 0);
      if(ia){ for(q = 0; q < ia.length; q++) b.ix.push(ia[q] + b.n); } else { for(q = 0; q < cnt; q++) b.ix.push(b.n + q); }
      b.n += cnt; geo.dispose();
    });
    list.forEach(function(m){ if(m.parent) m.parent.remove(m); });
    buckets.forEach(function(b){
      var geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(b.pos, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(b.nor, 3)); geo.setAttribute("uv", new T.Float32BufferAttribute(b.uv, 2)); geo.setIndex(b.ix);
      var me = new T.Mesh(geo, b.mat); me.userData.merged = true; root.add(me);
    });
  }catch(e){ console.warn("fw-housing merge", e); }
  return root;
}
function hip(g, w, d, hh, mat, x, y, z, top){   /* a hipped roof: a four-sided frustum, scaled to the building */
  var m = new T.Mesh(new T.CylinderGeometry(top == null ? 0.28 : top, 1, hh, 4), mat); m.rotation.y = Math.PI/4; m.scale.set(w/1.4142, 1, d/1.4142); m.position.set(x, y, z); g.add(m); return m;
}
function mansionExt(){
  var g = new T.Group(), k, i, stone = M(0xe9e1cf), trim = M(0xfaf7ef), roof = M(0x39404d), roofD = M(0x2a2f38), brick = M(0x8a4b3a), dark = M(0x1d1d22), gold = M(0xc9a24a), grass = M(0x3f8a3f), shut = M(0x244a33), wood = M(0x4a2f18), gravel = M(0xcdbf9b), hedge = M(0x2c6b34), sg = M(0xbdb5a0);
  /* grounds */
  plane(g, 64, 74, grass, 0, 0.03, -1); var ring = new T.Mesh(new T.RingGeometry(3.8, 10.5, 40), gravel); ring.rotation.x = -Math.PI/2; ring.position.set(0, 0.06, 23); g.add(ring);
  plane(g, 9, 14, gravel, 0, 0.06, 29); plane(g, 8, 16, gravel, 0, 0.06, 16.5); plane(g, 14, 14, gravel, 13.5, 0.06, 20); plane(g, 44, 8, M(0xd8d0bd), 0, 0.05, -18);
  /* the house: a grand centre block and two wings, on a stone plinth */
  box(g, 42, 1, 28, sg, 0, 0.5, 0); box(g, 18, 13, 26, stone, 0, 7.5, 0); box(g, 11, 9, 22, stone, -14.5, 5.5, 0); box(g, 11, 8.5, 22, stone, 14.5, 5.25, 0);
  box(g, 18.4, 0.5, 26.4, trim, 0, 14.2, 0); box(g, 11.4, 0.45, 22.4, trim, -14.5, 10.2, 0); box(g, 11.4, 0.45, 22.4, trim, 14.5, 9.7, 0);
  box(g, 18.2, 0.3, 26.2, trim, 0, 7.6, 0); box(g, 11.2, 0.25, 22.2, trim, -14.5, 5.6, 0); box(g, 11.2, 0.25, 22.2, trim, 14.5, 5.4, 0);
  hip(g, 21, 29, 5.5, roof, 0, 17.2, 0, 0.3); hip(g, 13, 25, 3.6, roof, -14.5, 12.2, 0, 0.3); hip(g, 13, 25, 3.4, roofD, 14.5, 11.5, 0, 0.3);
  box(g, 1.7, 4.5, 1.7, brick, -5, 17.5, -4); box(g, 2.1, 0.4, 2.1, trim, -5, 19.9, -4); box(g, 1.7, 4.5, 1.7, brick, 6, 17.5, -4); box(g, 2.1, 0.4, 2.1, trim, 6, 19.9, -4); box(g, 1.6, 3.5, 1.6, brick, -17, 12.7, 2); box(g, 2, 0.4, 2, trim, -17, 14.6, 2);
  for(k = -1; k <= 1; k += 2){ var dm = box(g, 2.6, 2.4, 2, stone, k*6, 15.4, 8); box(g, 3.2, 0.3, 2.6, roof, k*6, 16.75, 8); box(g, 1.2, 1.4, 0.12, winMat(), k*6, 15.4, 9.07); }   /* dormers */
  function win(x, y, z, w, hh, fz, shutters){   /* a proper window: surround, glass, bars, sill; fz is the direction the wall faces (1 = front, -1 = back) */
    box(g, w + 0.5, hh + 0.5, 0.1, trim, x, y, z + fz*0.05); box(g, w, hh, 0.14, winMat(), x, y, z + fz*0.08); box(g, 0.08, hh, 0.16, trim, x, y, z + fz*0.1); box(g, w, 0.08, 0.16, trim, x, y + hh*0.18, z + fz*0.1);
    box(g, w + 0.8, 0.22, 0.5, trim, x, y - hh/2 - 0.2, z + fz*0.2); box(g, w + 0.6, 0.3, 0.4, trim, x, y + hh/2 + 0.3, z + fz*0.18);
    if(shutters){ box(g, 0.55, hh, 0.1, shut, x - w/2 - 0.55, y, z + fz*0.08); box(g, 0.55, hh, 0.1, shut, x + w/2 + 0.55, y, z + fz*0.08); }
  }
  function swin(x, y, z, w, hh, fx){ box(g, 0.1, hh + 0.5, w + 0.5, trim, x + fx*0.05, y, z); box(g, 0.14, hh, w, winMat(), x + fx*0.08, y, z); box(g, 0.16, hh, 0.08, trim, x + fx*0.1, y, z); }
  [-6.5, -3.3, 3.3, 6.5].forEach(function(x){ win(x, 3.6, 13, 1.7, 3.2, 1, false); win(x, 9.4, 13, 1.7, 3.0, 1, false); });
  [-17.6, -14.5, -11.4].forEach(function(x){ win(x, 3.4, 11, 1.5, 2.8, 1, true); win(x, 7.4, 11, 1.5, 2.4, 1, true); });
  [12.2, 16.8].forEach(function(x){ box(g, 4.2, 3.4, 0.16, M(0xcfd2d8), x, 2.0, 11.08); for(i = 0; i < 4; i++) box(g, 4.0, 0.06, 0.2, M(0xaeb2bb), x, 0.8 + i*0.8, 11.1); }); [11.5, 14.5, 17.5].forEach(function(x){ win(x, 7.0, 11, 1.4, 2.0, 1, false); });
  [-6, -2, 2, 6].forEach(function(x){ win(x, 3.6, -13, 1.7, 3.2, -1, false); win(x, 9.4, -13, 1.7, 3.0, -1, false); }); [-16, -13, 13, 16].forEach(function(x){ win(x, 3.6, -11, 1.6, 2.8, -1, false); win(x, 7.4, -11, 1.6, 2.4, -1, false); });
  [-8, -3, 3, 8].forEach(function(z){ swin(-20, 3.4, z, 1.5, 2.8, -1); swin(-20, 7.2, z, 1.5, 2.4, -1); swin(20, 3.4, z, 1.5, 2.8, 1); swin(20, 6.8, z, 1.5, 2.4, 1); });
  /* portico: columns, balcony with railing, double doors, steps */
  box(g, 15, 0.5, 5, trim, 0, 10.5, 15.2); box(g, 15.4, 1, 5.4, trim, 0, 11.3, 15.2); [-6.2, -2.2, 2.2, 6.2].forEach(function(x){ cyl(g, 0.55, 0.62, 10, 14, trim, x, 5.3, 16.6); box(g, 1.6, 0.4, 1.6, trim, x, 10.3, 16.6); box(g, 1.4, 0.5, 1.4, trim, x, 0.3, 16.6); });
  for(i = -14; i <= 14; i++) cyl(g, 0.06, 0.06, 1.1, 5, trim, i*0.5, 12.3, 17.7); box(g, 15.2, 0.14, 0.3, trim, 0, 12.9, 17.7); box(g, 0.3, 0.14, 5, trim, -7.5, 12.9, 15.2); box(g, 0.3, 0.14, 5, trim, 7.5, 12.9, 15.2);
  box(g, 3.2, 4.4, 0.25, wood, 0, 2.4, 13.12); box(g, 3.6, 0.5, 0.3, trim, 0, 4.85, 13.15); box(g, 1.4, 4, 0.12, M(0x2b1a0c), -0.75, 2.2, 13.28); box(g, 1.4, 4, 0.12, M(0x2b1a0c), 0.75, 2.2, 13.28); box(g, 0.3, 0.3, 0.1, gold, -0.3, 2.2, 13.36); box(g, 0.3, 0.3, 0.1, gold, 0.3, 2.2, 13.36);
  box(g, 2.6, 3.4, 0.2, winMat(), 0, 9.6, 13.1); box(g, 0.08, 3.4, 0.24, trim, 0, 9.6, 13.12); box(g, 10, 0.4, 3, trim, 0, 0.2, 14.8);
  box(g, 11, 0.7, 1.6, sg, 0, 0.35, 18.2); box(g, 10, 0.5, 1.6, sg, 0, 0.25, 19.6); box(g, 9, 0.3, 1.4, sg, 0, 0.15, 21);
  [-1, 1].forEach(function(sd){ ball(g, 0.3, B(0xffd98a), sd*3.8, 4.2, 13.4); box(g, 0.2, 0.6, 0.2, dark, sd*3.8, 4.5, 13.3); });
  /* fountain in the middle of the drive */
  cyl(g, 3.4, 3.6, 0.9, 20, sg, 0, 0.45, 23); var wt = new T.Mesh(new T.CircleGeometry(3.1, 20), M(0x4fb6e0)); wt.rotation.x = -Math.PI/2; wt.position.set(0, 0.92, 23); g.add(wt);
  cyl(g, 0.5, 0.7, 2.2, 10, sg, 0, 1.6, 23); cyl(g, 1.5, 1.2, 0.35, 14, sg, 0, 2.8, 23); cyl(g, 1.3, 1.3, 0.1, 14, M(0x4fb6e0), 0, 3.0, 23); cyl(g, 0.12, 0.3, 1.6, 6, GL(0xbfe8f5, 0.6), 0, 3.8, 23); ball(g, 0.35, GL(0xbfe8f5, 0.7), 0, 4.7, 23);
  /* gate, wall, hedges */
  [-1, 1].forEach(function(sd){
    box(g, 1.3, 4.2, 1.3, sg, sd*5.2, 2.1, 35); box(g, 1.7, 0.35, 1.7, trim, sd*5.2, 4.35, 35); ball(g, 0.45, B(0xffe9b0), sd*5.2, 4.9, 35);
    box(g, 27.5, 1.6, 0.7, sg, sd*18.8, 0.8, 35); box(g, 27.7, 0.2, 0.9, trim, sd*18.8, 1.7, 35); for(i = 0; i < 5; i++){ box(g, 0.9, 2.1, 0.9, sg, sd*(8 + i*6), 1.05, 35); box(g, 1.1, 0.2, 1.1, trim, sd*(8 + i*6), 2.2, 35); }
    box(g, 27.5, 1.5, 1.3, hedge, sd*18.8, 0.75, 33.6);
    var lf = new T.Group(); box(lf, 3.4, 0.1, 0.1, dark, 1.7, 3.0, 0); box(lf, 3.4, 0.1, 0.1, dark, 1.7, 0.4, 0); for(k = 0; k < 9; k++) box(lf, 0.07, 2.9, 0.07, dark, 0.2 + k*0.38, 1.7, 0); box(lf, 0.12, 2.9, 0.12, dark, 3.4, 1.7, 0);
    lf.position.set(sd*4.3, 0, 35.2); lf.rotation.y = sd*-1.1; g.add(lf);
    box(g, 1.2, 2.4, 70, hedge, sd*31.2, 1.2, -1.2); 
  });
  box(g, 63, 2.4, 1.2, hedge, 0, 1.2, -36.4);
  for(i = 0; i < 6; i++){ var lp = -29 + i*0 ; }
  [-1, 1].forEach(function(sd){ for(i = 0; i < 4; i++){ cyl(g, 0.08, 0.1, 3.2, 6, dark, sd*7.5, 1.6, 28 - i*4.2 - (i > 1 ? 4 : 0)); ball(g, 0.3, B(0xffe9b0), sd*7.5, 3.3, 28 - i*4.2 - (i > 1 ? 4 : 0)); } });
  /* trees, flowers, topiary */
  [[-24, 28], [24, 28], [-26, 14], [26, 8], [-27, -6], [27, -8], [-22, 30], [22, 31]].forEach(function(t){ tree(g, t[0], t[1], 1.7); });
  [[-12, 31], [12, 31], [-9, 17], [9, 17]].forEach(function(t){ var c = new T.Mesh(G("cy", function(){ return new T.ConeGeometry(1.2, 5, 7); }), M(0x1f5a2c)); c.position.set(t[0], 2.5, t[1]); g.add(c); });
  for(k = 0; k < 14; k++) ball(g, 0.34, M([0xff5c8a, 0xffd23f, 0xe01b32, 0xffffff, 0xa65cff][k%5]), -14 + k*2.1, 0.4, 14.5, 1); box(g, 28.6, 0.5, 1.4, M(0x6b4a2b), 0, 0.25, 14.5);
  /* the back: terrace, swimming pool, pool house, tennis court */
  box(g, 22.6, 0.25, 10.6, M(0xe6e0d0), -9, 0.12, -27); plane(g, 22, 9, M(0x38b6e8), -9, 0.3, -27); box(g, 22.6, 0.3, 0.5, trim, -9, 0.3, -32.3); box(g, 22.6, 0.3, 0.5, trim, -9, 0.3, -21.7); box(g, 0.5, 0.3, 10.6, trim, -20.3, 0.3, -27); box(g, 0.5, 0.3, 10.6, trim, 2.3, 0.3, -27);
  for(k = 0; k < 4; k++) lounger(g, -17 + k*3.2, -19.2, 0, k%2 ? 0xf2f2f2 : 0xE01B32);
  for(k = 0; k < 2; k++){ cyl(g, 0.05, 0.05, 2.6, 5, M(0xdddddd), -14 + k*10, 1.3, -35); var um2 = new T.Mesh(G("umb2", function(){ return new T.ConeGeometry(2, 0.8, 8); }), M(k ? 0xE01B32 : 0xf2f2f2)); um2.position.set(-14 + k*10, 2.9, -35); g.add(um2); }
  box(g, 9, 4.2, 6, trim, -26, 2.1, -28); hip(g, 11, 8, 2.2, roofD, -26, 5.3, -28, 0.2); box(g, 6, 2.6, 0.12, winMat(), -26, 2.2, -24.95);
  box(g, 24, 0.1, 12, M(0x2e7d6b), 16, 0.08, -27); [[0, 12], [0, -12]].forEach(function(l){ box(g, 24, 0.04, 0.12, M(0xffffff), 16, 0.15, -27 + l[1]/2); }); box(g, 0.12, 0.04, 12, M(0xffffff), 4, 0.15, -27); box(g, 0.12, 0.04, 12, M(0xffffff), 28, 0.15, -27); box(g, 0.1, 0.04, 12, M(0xffffff), 16, 0.15, -27); box(g, 0.05, 1, 12.4, GL(0xffffff, 0.7), 16, 0.5, -27);
  for(k = 0; k < 6; k++){ tree(g, -26 + k*10.4, -34, 1.6); }
  palm(g, 3.4, -20, 1.4); palm(g, -21.4, -20, 1.4);
  return g;
}
function ext(type){
  var g = new T.Group(), T0 = H.TYPES[type], w = T0.w, d = T0.d, k;
  if(type === "mansion"){ return mansionExt(); }
  else if(type === "beach"){
    plane(g, 34, 30, M(0xe8d9a8), 0, 0.03, -2);
    for(k = 0; k < 4; k++) cyl(g, 0.22, 0.22, 1.2, 6, M(0x7a5a38), (k%2 ? 1 : -1)*7.5, 0.6, (k < 2 ? 1 : -1)*5.5);
    box(g, w, 0.35, d, M(0x7a5a38), 0, 1.2, 0); box(g, 16, 3, 12, M(0xf5efe0), 0, 2.9, 0); box(g, 12, 3, 10, M(0x7fd0e8), -2, 5.9, 0);
    var roof = box(g, 15, 0.35, 12, M(0x24566e), -2, 7.7, 0); roof.rotation.z = 0.1; box(g, 18, 0.18, 0.3, M(0xffffff), 0, 1.45, d/2); 
    box(g, 9, 2.2, 0.12, winMat(), 2.5, 3.1, 6.06); box(g, 7, 1.8, 0.12, winMat(), -2, 6.0, 5.06); box(g, 2, 2.6, 0.14, M(0xffffff), -3.5, 2.8, 6.08);
    box(g, 12, 0.3, 4, M(0x9b7a50), -2, 4.2, -8); box(g, 12, 1, 0.1, GL(0xbfe8f5, 0.45), -2, 4.8, -10);
    box(g, 4, 0.12, 5, M(0x9b7a50), -9.5, 1.5, 9); cyl(g, 0.05, 0.05, 2.6, 5, M(0xdddddd), 9, 1.3, 10); var um = new T.Mesh(G("umb", function(){ return new T.ConeGeometry(1.6, 0.7, 8); }), M(0xE01B32)); um.position.set(9, 2.7, 10); g.add(um);
    lounger(g, 7, 12, 0.3, 0xf2f2f2); lounger(g, 11, 12, -0.2, 0x2f6fdb); for(k = 0; k < 3; k++) box(g, 0.1, 2, 0.5, M([0xf2c200, 0x27ae60, 0xE01B32][k]), -13 + k*0.7, 1, 5);
    palm(g, 13, 8, 1.1); palm(g, -14, -9, 1.2); palm(g, 14, -10, 1);
  } else if(type === "penthouse"){
    plane(g, 24, 14, M(0x9a9aa4), 0, 0.04, d/2 + 4);
    var t1 = box(g, w, 40, d, facade(), 0, 20, 0); box(g, w, 6, d, M(0x1b1b22), 0, 3, 0); box(g, 13, 4, 0.2, GL(0x9fd8ff, 0.8), 0, 2.2, d/2+0.1); box(g, 2.4, 3.4, 0.25, M(0xEDBA3E), 0, 1.7, d/2+0.15);
    box(g, 6, 0.4, 3, M(0xE01B32), 0, 4.4, d/2+1.4); box(g, w+1, 1.2, d+1, M(0x1d1d22), 0, 40.6, 0); box(g, 11, 3.2, 11, GL(0x7fc4ee, 0.85), 0, 42.8, 0); box(g, 13, 0.4, 13, M(0x2a2a34), 0, 41.4, 0);
    plane(g, 5, 3, M(0x38b6e8), 5.5, 41.25, 5.5); box(g, w+0.4, 0.5, 0.2, B(0xE01B32), 0, 39.8, d/2+0.15); cyl(g, 0.12, 0.12, 6, 5, M(0xcfcfcf), 0, 47.5, 0);
    for(k = -1; k <= 1; k += 2){ tree(g, k*10, d/2+6, 0.8); box(g, 1.2, 0.7, 2, M(0x3a3a42), k*6, 0.35, d/2+6); }
  } else {
    plane(g, 34, 30, M(0x4fa046), 0, 0.03, -3);
    box(g, 16, 4, 11, M(0xb98550), 0, 2, -1.5); box(g, 17, 0.3, 12, M(0x7a5232), 0, 0.15, -1.5);
    var rf = new T.Mesh(G("thatch", function(){ return new T.ConeGeometry(11.5, 4.6, 4); }), M(0xc9a35a)); rf.position.set(0, 6.3, -1.5); rf.rotation.y = Math.PI/4; rf.scale.set(1, 1, 0.8); g.add(rf);
    box(g, 16, 0.35, 4.5, M(0x8a5a30), 0, 0.5, d/2 - 0.7); for(k = -1; k <= 1; k += 2){ cyl(g, 0.18, 0.18, 3.6, 6, M(0x6b4a2b), k*7.4, 2.3, d/2 + 1.2); cyl(g, 0.18, 0.18, 3.6, 6, M(0x6b4a2b), k*2.5, 2.3, d/2 + 1.2); }
    box(g, 16.4, 0.3, 5, M(0x6b4a2b), 0, 4.2, d/2 - 0.5); box(g, 6, 2.2, 0.12, winMat(), -4.5, 2.6, 4.06); box(g, 2.2, 3.2, 0.16, M(0x4a2f18), 2.5, 1.9, 4.08);
    plane(g, 9, 5.5, M(0x38b6e8), 6, 0.1, -12.5); for(k = 0; k < 6; k++) ball(g, 0.5, M(0x9a9aa4), 1.5 + k*1.9, 0.3, -9.6, 0.6);
    palm(g, -10, 7, 1.2); palm(g, 11, 8, 1.1); palm(g, -11, -9, 1.3); palm(g, 12, -4, 1.2); palm(g, -3, -13, 1.1);
    for(k = 0; k < 5; k++) ball(g, 0.3, M([0xff5c8a, 0xffd23f, 0xff7a1a, 0xe01b32, 0xa65cff][k]), -8 + k*1.1, 0.35, 9.5);
    cyl(g, 0.05, 0.05, 2.2, 5, M(0x6b4a2b), 9, 1.1, 9.5); ball(g, 0.18, B(0xff9a1a), 9, 2.3, 9.5);
  }
  return g;
}
function buildLot(L){
  if(built[L.id] || !S || !S.scene) return;
  var g = new T.Group(), ex = mergeStatic(ext(L.type)); g.add(ex);
  var sg = signBoard(L), big = L.type === "mansion"; sg.position.set(big ? -15 : L.type === "penthouse" ? 5 : -(H.TYPES[L.type].w/2 + 1.2), big ? 2.6 : 2.2, big ? 35.6 : L.type === "penthouse" ? L.d/2 + 3 : L.d/2 + 4.5); ex.add(sg);
  var post = new T.Mesh(new T.BoxGeometry(0.15, big ? 1.2 : 2.2, 0.15), M(0x222222)); post.position.set(sg.position.x, big ? 2.0 : 1.1, sg.position.z - 0.05); ex.add(post);
  g.position.set(L.x, 0, L.z); if(L.f < 0) g.rotation.y = Math.PI; S.scene.add(g);
  built[L.id] = {group:g, scene:S.scene, sign:sg}; paintSign(L);
}
function dropLot(id){ var b = built[id]; if(!b) return; b.scene.remove(b.group); b.group.traverse(function(o){ if(o.userData && o.userData.merged && o.geometry) o.geometry.dispose(); if(o.material && o.material.map && o.material.userData && !o.material.userData.keep){ o.material.map.dispose(); o.material.dispose(); } }); delete built[id]; }
function sea(){
  /* the beach district: sea on both sides of the road, built once with the beach plots */
  var g = new T.Group(); plane(g, 200, 80, M(0x2a8fd0), -400, 0.06, -380); plane(g, 200, 80, M(0x2a8fd0), -400, 0.06, -220); plane(g, 220, 32, M(0xe8d9a8), -400, 0.05, -330); plane(g, 220, 32, M(0xe8d9a8), -400, 0.05, -270);
  g.position.y = 0; return g;
}
var seaG = null, seaScene = null;
function stream(){
  if(!S || inside || !S.scene) return; var P = S.p, ab = window.FWTravel && window.FWTravel.abroad && window.FWTravel.abroad(); if(ab) return;
  H.lots.forEach(function(L){ var dx = L.x - P.x, dz = L.z - P.z, d2 = dx*dx + dz*dz; if(d2 < LOAD_R*LOAD_R) buildLot(L); else if(d2 > KEEP_R*KEEP_R) dropLot(L.id); });
  var bx = P.x + 390, bz = P.z + 300, near = bx*bx + bz*bz < 300*300;
  if(near && !seaG){ seaG = sea(); seaScene = S.scene; S.scene.add(seaG); } else if(!near && seaG && bx*bx + bz*bz > 380*380){ seaScene.remove(seaG); seaG.traverse(function(o){ if(o.geometry) o.geometry.dispose(); }); seaG = null; }
}
/* the Real Estate Office is part of the city core, so it is always built */
function buildOffice(){
  var o = H.office, g = new T.Group();
  box(g, 14, 6, 10, M(0x15151a), o.x, 3, o.z); box(g, 14.8, 0.6, 10.8, M(0xE01B32), o.x, 6.3, o.z); box(g, 10, 3, 0.12, GL(0x9fd8ff, 0.8), o.x, 2.6, o.z + 5.06);
  box(g, 2.2, 3.4, 0.16, M(0xf2f2f2), o.x + 5, 1.7, o.z + 5.08);
  var cv = document.createElement("canvas"); cv.width = 512; cv.height = 128; var x = cv.getContext("2d"); x.fillStyle = "#101014"; x.fillRect(0, 0, 512, 128); x.fillStyle = "#E01B32"; x.fillRect(0, 0, 512, 8); x.fillRect(0, 120, 512, 8);
  x.textAlign = "center"; x.fillStyle = "#fff"; x.font = "800 52px Anton, Impact, sans-serif"; x.fillText("BUZZ REAL ESTATE", 256, 68); x.fillStyle = "#EDBA3E"; x.font = "700 22px Barlow, sans-serif"; x.fillText("MANSIONS  |  BEACH  |  PENTHOUSES  |  TROPICAL", 256, 104);
  var t = new T.CanvasTexture(cv), sm = new T.Mesh(new T.PlaneGeometry(10, 2.5), new T.MeshBasicMaterial({map:t})); sm.position.set(o.x, 4.8, o.z + 5.1); g.add(sm);
  for(var k = 0; k < 3; k++){ var hs = new T.Group(); box(hs, 1.4, 1.1, 0.1, M(0xf2f2f2), 0, 0.9, 0); box(hs, 0.1, 0.9, 0.1, M(0x555555), 0, 0.4, 0); hs.position.set(o.x - 4 + k*2.4, 0, o.z + 7); g.add(hs); }
  var n = new T.Group(); box(n, 0.22, 0.8, 0.22, M(0x15151a), -0.14, 0.4, 0); box(n, 0.22, 0.8, 0.22, M(0x15151a), 0.14, 0.4, 0); box(n, 0.64, 0.78, 0.36, M(0xE01B32), 0, 1.2, 0); box(n, 0.14, 0.5, 0.05, M(0xffffff), 0, 1.25, 0.19); box(n, 0.1, 0.4, 0.05, M(0x15151a), 0, 1.22, 0.21);
  box(n, 0.17, 0.7, 0.17, M(0xE01B32), -0.42, 1.17, 0); box(n, 0.17, 0.7, 0.17, M(0xE01B32), 0.42, 1.17, 0); ball(n, 0.21, M(0xd9a37a), 0, 1.84, 0); box(n, 0.42, 0.16, 0.42, M(0x15151a), 0, 2.0, -0.02);
  var lc = document.createElement("canvas"); lc.width = 256; lc.height = 64; var lx = lc.getContext("2d"); lx.fillStyle = "rgba(10,10,14,.85)"; lx.fillRect(0, 0, 256, 64); lx.fillStyle = "#E01B32"; lx.fillRect(0, 0, 256, 5); lx.textAlign = "center"; lx.fillStyle = "#fff"; lx.font = "800 22px Anton, Impact, sans-serif"; lx.fillText("REAL ESTATE AGENT", 128, 34); lx.fillStyle = "#EDBA3E"; lx.font = "700 15px Barlow, sans-serif"; lx.fillText("Tap to browse homes", 128, 55);
  var sp = new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(lc), depthTest:false})); sp.scale.set(2.4, 0.6, 1); sp.position.set(0, 2.75, 0); sp.renderOrder = 5; n.add(sp);
  n.position.set(o.x + 3.2, 0, o.z + 7.4); g.add(n); officeNpc = n;
  return g;
}

/* spots in each house where bought decor appears: [slot id, x, y, z, turns, (rug width, depth)] */
var DSLOTS = {
  mansion:[["painting-1", -29.85, 2.4, 14.5, 1], ["painting-2", -17, 2.6, 19.85, 2], ["painting-3", 17, 2.6, 19.85, 2], ["lamp-1", -5.5, 0, 16, 0], ["lamp-2", 5.5, 0, 16, 0], ["decor-1", -6.8, 0, 12, 0], ["decor-2", 6.8, 0, 12, 0], ["decor-3", -27, 0, 11, 0], ["rug-1", 0, 0, 14, 0, 8, 4], ["appliance-1", 29.3, 0.96, 3.5, 3]],
  beach:[["painting-1", 14.85, 2.0, -2, 3], ["painting-2", 8, 2.0, 10.85, 2], ["painting-3", -6, 2.0, 10.85, 2], ["lamp-1", -4.2, 0, -9.5, 0], ["lamp-2", 4.2, 0, -9.5, 0], ["decor-1", -14.2, 0, 8.6, 0], ["decor-2", -3, 0, 10.3, 0], ["decor-3", 6, 0, 10.2, 0], ["rug-1", 3, 0, 3, 0, 6, 4], ["appliance-1", 14.4, 0.96, 1.4, 3]],
  penthouse:[["painting-1", 16.85, 2.1, 9, 3], ["painting-2", -16.85, 2.0, -1.2, 1], ["painting-3", 8, 2.0, 11.85, 2], ["lamp-1", -3.8, 0, -1.5, 0], ["lamp-2", 3.8, 0, -1.5, 0], ["decor-1", -14, 0, 11.2, 0], ["decor-2", 14, 0, 11.2, 0], ["decor-3", 0, 0, -1.2, 0], ["rug-1", -6, 0, 2, 0, 6, 4], ["appliance-1", -16.6, 0.96, 1.6, 1]],
  tropical:[["painting-1", 14.85, 2.0, -1.8, 3], ["painting-2", -7, 2.0, 11.85, 2], ["painting-3", 8, 2.0, 11.85, 2], ["lamp-1", -3.2, 0, -2.6, 0], ["lamp-2", 3.2, 0, -2.6, 0], ["decor-1", -12.8, 0, 11, 0], ["decor-2", 11, 0, 11.2, 0], ["decor-3", 0, 0, -1.6, 0], ["rug-1", 3.5, 0, 2, 0, 6, 4], ["appliance-1", 14.4, 0.96, 1.5, 3]]
};
var DCOL = {sofa_black:0x15151a, sofa_red:0xa0121f, sofa_white:0xf2f2f2, bed_red:0xa0121f, bed_black:0x15151a, bed_gold:0xc79a2c}, DECOR = {};
function artTex(id){
  return canvasTex(128, 96, function(x, w, hh){
    if(id === "art_champ"){ x.fillStyle = "#14141a"; x.fillRect(0, 0, w, hh); x.strokeStyle = "#EDBA3E"; x.lineWidth = 6; x.beginPath(); x.ellipse(64, 44, 34, 22, 0, 0, 7); x.stroke(); x.fillStyle = "#E01B32"; x.beginPath(); x.arc(64, 44, 9, 0, 7); x.fill(); x.fillStyle = "#fff"; x.font = "800 15px Impact, sans-serif"; x.textAlign = "center"; x.fillText("CHAMPION", 64, 88); }
    else if(id === "art_neon"){ var g2 = x.createLinearGradient(0, 0, 0, hh); g2.addColorStop(0, "#2b0a5a"); g2.addColorStop(1, "#ff2a8a"); x.fillStyle = g2; x.fillRect(0, 0, w, hh); x.fillStyle = "#0b0b18"; [[8, 40, 14, 56], [26, 24, 16, 72], [46, 34, 14, 62], [64, 14, 18, 82], [86, 30, 14, 66], [104, 44, 16, 52]].forEach(function(b){ x.fillRect(b[0], b[1], b[2], b[3]); }); }
    else if(id === "art_buzz"){ x.fillStyle = "#101014"; x.fillRect(0, 0, w, hh); x.fillStyle = "#E01B32"; x.fillRect(0, 0, w, 10); x.fillRect(0, hh - 10, w, 10); x.fillStyle = "#fff"; x.font = "800 34px Impact, sans-serif"; x.textAlign = "center"; x.fillText("BUZZ", 64, 58); x.fillStyle = "#EDBA3E"; x.font = "700 11px sans-serif"; x.fillText("WRESTLING", 64, 76); }
    else { x.fillStyle = "#f2efe8"; x.fillRect(0, 0, w, hh); x.fillStyle = "#E01B32"; x.beginPath(); x.arc(44, 46, 30, 0, 7); x.fill(); x.fillStyle = "#14141a"; x.fillRect(66, 12, 30, 70); x.fillStyle = "#EDBA3E"; x.fillRect(20, 70, 90, 8); }
  });
}

/* ======================= INTERIORS (one is built when you walk in, and thrown away when you leave) ======================= */
function interior(type, dec){
  var dc = dec || {}, sofaC = DCOL[dc["sofa-1"]] || 0, bedC = DCOL[dc["bed-1"]] || 0, tvK = dc["tv-1"] ? 1.35 : 1;
  var WH = type === "mansion" ? 4.4 : 3.2, I = H.TYPES[type].int, W = I.w, D = I.d, g = new T.Group(), boxes = [], hw = W/2, hd = D/2, X0 = 0, minZ = -hd + 0.35;
  function solid(x, z, w, d){ var b = {id:"furn", x:x, z:z, w:w, d:d, x0:x-w/2, x1:x+w/2, z0:z-d/2, z1:z+d/2}; boxes.push(b); }
  function solidR(x, z, w, d, r){ if(r % 2) solid(x, z, d, w); else solid(x, z, w, d); }
  function grp(x, z, r){ var o = new T.Group(); o.position.set(x, 0, z); o.rotation.y = (r || 0)*Math.PI/2; g.add(o); return o; }
  function wallX(z, xa, xb, gaps, col){ var cur = xa; (gaps || []).slice().sort(function(a, b){ return a[0] - b[0]; }).forEach(function(gp){ seg(cur, gp[0] - gp[1]/2); box(g, gp[1], WH - 2.4, 0.3, M(col), gp[0], (2.4 + WH)/2, z); cur = gp[0] + gp[1]/2; }); seg(cur, xb);
    function seg(a, b){ if(b - a < 0.05) return; box(g, b - a, WH, 0.3, M(col), (a+b)/2, WH/2, z); solid((a+b)/2, z, b - a, 0.5); } }
  function wallZ(x, za, zb, gaps, col){ var cur = za; (gaps || []).slice().sort(function(a, b){ return a[0] - b[0]; }).forEach(function(gp){ seg(cur, gp[0] - gp[1]/2); box(g, 0.3, WH - 2.4, gp[1], M(col), x, (2.4 + WH)/2, gp[0]); cur = gp[0] + gp[1]/2; }); seg(cur, zb);
    function seg(a, b){ if(b - a < 0.05) return; box(g, 0.3, WH, b - a, M(col), x, WH/2, (a+b)/2); solid(x, (a+b)/2, 0.5, b - a); } }
  function pane(len, x, z, ry, mat, y, hgt){ var m = new T.Mesh(new T.PlaneGeometry(len, hgt || WH), mat); m.position.set(x, y == null ? WH/2 : y, z); m.rotation.y = ry; g.add(m); return m; }
  function glassAt(x, y, z, ry, w, hh){ var m = new T.Mesh(new T.PlaneGeometry(w, hh), B(0x9fd8ff)); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); }
  /* furniture. Everything faces +z when r is 0; r turns it a quarter each (1 faces +x, 2 faces -z, 3 faces -x). */
  function bed(x, z, r, col){ var o = grp(x, z, r); box(o, 2.2, 0.5, 3, M(0x6b4a2b), 0, 0.25, 0); box(o, 2.0, 0.32, 2.7, M(col), 0, 0.65, 0.05); box(o, 0.8, 0.18, 0.5, M(0xffffff), -0.5, 0.9, -1.0); box(o, 0.8, 0.18, 0.5, M(0xffffff), 0.5, 0.9, -1.0); box(o, 2.3, 1.3, 0.2, M(0x4a3320), 0, 0.9, -1.5); solidR(x, z, 2.2, 3, r); }
  function stand(x, z, r){ var o = grp(x, z, r); box(o, 0.5, 0.5, 0.5, M(0x5a3d22), 0, 0.25, 0); ball(o, 0.12, B(0xffd98a), 0, 0.7, 0); solid(x, z, 0.5, 0.5); }
  function sofa(x, z, r, len, col){ var o = grp(x, z, r); box(o, len, 0.5, 1, M(col), 0, 0.25, 0); box(o, len - 0.6, 0.25, 0.8, M(col + 0x0a0a0a), 0, 0.62, 0.08); box(o, len, 0.75, 0.25, M(col), 0, 0.85, -0.42); box(o, 0.25, 0.7, 1, M(col), -len/2 + 0.12, 0.6, 0); box(o, 0.25, 0.7, 1, M(col), len/2 - 0.12, 0.6, 0); solidR(x, z, len, 1, r); }
  function table(x, z, w, d, hh, col, r){ var o = grp(x, z, r || 0); box(o, w, 0.09, d, M(col), 0, hh, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function(q){ box(o, 0.09, hh, 0.09, M(0x2a2a2e), q[0]*(w/2 - 0.12), hh/2, q[1]*(d/2 - 0.12)); }); solidR(x, z, w, d, r || 0); }
  function chair(x, z, r){ var o = grp(x, z, r); box(o, 0.5, 0.08, 0.5, M(0x5a3d22), 0, 0.5, 0); box(o, 0.5, 0.55, 0.07, M(0x5a3d22), 0, 0.82, -0.22); box(o, 0.06, 0.5, 0.06, M(0x2a2a2e), -0.2, 0.25, 0.2); box(o, 0.06, 0.5, 0.06, M(0x2a2a2e), 0.2, 0.25, 0.2); box(o, 0.06, 0.5, 0.06, M(0x2a2a2e), -0.2, 0.25, -0.2); box(o, 0.06, 0.5, 0.06, M(0x2a2a2e), 0.2, 0.25, -0.2); }
  function stool(x, z){ cyl(g, 0.22, 0.22, 0.08, 8, M(0xE01B32), x, 0.72, z); cyl(g, 0.05, 0.05, 0.7, 5, M(0x333333), x, 0.36, z); }
  function tv(x, z, r, w){ var o = grp(x, z, r); box(o, w, 0.5, 0.5, M(0x3a2a1c), 0, 0.25, 0); box(o, w*0.9, w*0.5, 0.08, M(0x07070a), 0, 0.5 + w*0.27, 0); box(o, w*0.84, w*0.44, 0.04, B(0x15324a), 0, 0.5 + w*0.27, 0.05); solidR(x, z, w, 0.5, r); }
  function counter(x, z, r, len, dep, col){ var o = grp(x, z, r); box(o, len, 0.9, dep, M(col || 0x5a4a3c), 0, 0.45, 0); box(o, len + 0.05, 0.06, dep + 0.06, M(0xf2f2f2), 0, 0.93, 0); box(o, 0.5, 0.02, 0.4, M(0x15151a), len*0.25, 0.97, 0); box(o, 0.5, 0.02, 0.4, M(0x15151a), len*0.25 + 0.7, 0.97, 0); solidR(x, z, len, dep, r); }
  function fridge(x, z, r){ var o = grp(x, z, r); box(o, 0.95, 2.1, 0.8, M(0xc8ccd2), 0, 1.05, 0); box(o, 0.05, 0.7, 0.05, M(0x555555), 0.35, 1.3, 0.42); solidR(x, z, 0.95, 0.8, r); }
  function plant(x, z, s){ s = s || 1; cyl(g, 0.3*s, 0.22*s, 0.5*s, 7, M(0x8a4b2a), x, 0.25*s, z); ball(g, 0.5*s, M(0x2f8a45), x, 0.95*s, z, 1.2); ball(g, 0.35*s, M(0x3da654), x + 0.2*s, 1.3*s, z + 0.1*s); solid(x, z, 0.6*s, 0.6*s); }
  function lamp(x, z){ cyl(g, 0.03, 0.03, 1.5, 5, M(0x333333), x, 0.75, z); cyl(g, 0.22, 0.32, 0.4, 8, B(0xffe9b0), x, 1.6, z); }
  function rug(x, z, w, d, col){ plane(g, w, d, M(col), x, 0.025, z); plane(g, w - 0.6, d - 0.6, M(col + 0x181818), x, 0.03, z); }
  function paint(x, y, z, r, w, hh, c1, c2){ var o = grp(x, z, r); o.position.y = y; box(o, w + 0.2, hh + 0.2, 0.06, M(0x15151a), 0, 0, 0); box(o, w, hh, 0.04, B(c1), 0, 0, 0.02); box(o, w*0.5, hh*0.5, 0.05, B(c2), -w*0.1, hh*0.1, 0.03); }
  function ward(x, z, r, w){ var o = grp(x, z, r); box(o, w, 2.3, 0.7, M(0x8a6a48), 0, 1.15, 0); box(o, 0.04, 2.0, 0.04, M(0x2a2a2e), 0, 1.15, 0.37); solidR(x, z, w, 0.7, r); }
  function pendant(x, y, z, col){ cyl(g, 0.02, 0.02, WH - y, 4, M(0x222222), x, (WH + y)/2, z); ball(g, 0.3, B(col || 0xfff0c8), x, y, z); }
  function piano(x, z, r){ var o = grp(x, z, r); box(o, 2.2, 1.0, 1.6, M(0x0a0a0d), 0, 0.5, 0); box(o, 2.0, 0.08, 0.5, M(0xf2f2f2), 0, 1.02, 0.5); box(o, 2.2, 0.06, 1.6, M(0x0a0a0d), 0, 1.5, -0.1).rotation.x = 0.35; solidR(x, z, 2.2, 1.6, r); }
  function shell(o){
    /* floor, ceiling, and walls drawn from the inside only (the camera can look in from above or outside without a wall getting in the way) */
    var fl = canvasTex(64, 64, function(x, w, hh){ x.fillStyle = o.floor[0]; x.fillRect(0, 0, w, hh); x.fillStyle = o.floor[1]; for(var i = 0; i < 4; i++) x.fillRect(0, i*16, w, 2); x.fillRect(32, 0, 2, 64); });
    fl.wrapS = fl.wrapT = T.RepeatWrapping; fl.repeat.set(hw, hd/2);
    var fm = new T.MeshLambertMaterial({map:fl}), f = new T.Mesh(new T.PlaneGeometry(W, D), fm); f.rotation.x = -Math.PI/2; f.position.y = 0.01; g.add(f);
    var ce = new T.Mesh(new T.PlaneGeometry(W, D), M(o.ceil)); ce.rotation.x = Math.PI/2; ce.position.y = WH; g.add(ce);
    var wm = o.glassWalls ? GL(0xbfe8f5, 0.22) : M(o.wall);
    var gapN = o.gapN, gapS = o.gapS || 2.8;
    function side(len, cx, cz, ry, mat, gap){ if(!gap){ pane(len, cx, cz, ry, mat); return; } var a = (len - gap)/2; var dx = Math.cos(ry), dz = -Math.sin(ry); pane(a, cx - dx*(gap/2 + a/2), cz - dz*(gap/2 + a/2), ry, mat); pane(a, cx + dx*(gap/2 + a/2), cz + dz*(gap/2 + a/2), ry, mat); }
    side(W, 0, hd, Math.PI, M(o.wall), gapS); side(W, 0, -hd, 0, wm, gapN || 0); side(D, hw, 0, -Math.PI/2, wm, 0); side(D, -hw, 0, Math.PI/2, M(o.wall), 0);
    box(g, 0.2, 3, 0.3, M(0xEDBA3E), -gapS/2, 1.5, hd); box(g, 0.2, 3, 0.3, M(0xEDBA3E), gapS/2, 1.5, hd); box(g, gapS + 0.4, 0.3, 0.3, M(0xEDBA3E), 0, 3.05, hd);
    box(g, 2.7, 0.04, 0.9, M(0x15151a), 0, 0.04, hd - 0.7);
    for(var k = -1; k <= 1; k++) box(g, 0.25, 0.05, D - 2, B(0xfff4d6), k*W/4, WH - 0.05, 0);
    if(WH > 3.2) pane(gapS, 0, hd, Math.PI, M(o.wall), (3.05 + WH)/2, WH - 3.05);
  }
  var spec, wallC = 0xefe9dc, sw = null;
  if(type === "mansion"){
    shell({floor:["#a98558", "#8f6e45"], ceil:0xf8f4ec, wall:0xf3eee2, gapS:4.4});
    var wcM = 0xf0e9da, wood = M(0x6b4a2b);
    var mt = canvasTex(64, 64, function(x){ x.fillStyle = "#efe9dd"; x.fillRect(0, 0, 64, 64); x.fillStyle = "#2b2b33"; x.fillRect(0, 0, 32, 32); x.fillRect(32, 32, 32, 32); }); mt.wrapS = mt.wrapT = T.RepeatWrapping; mt.repeat.set(8, 12); mt.magFilter = T.NearestFilter;
    var mp = new T.Mesh(new T.PlaneGeometry(16, 24), new T.MeshLambertMaterial({map:mt})); mp.rotation.x = -Math.PI/2; mp.position.set(0, 0.02, 8); g.add(mp);   /* marble foyer */
    function shelf(x, z, r, len){ var o = grp(x, z, r); box(o, len, 3.6, 0.5, wood, 0, 1.8, 0); for(var q = 0; q < Math.floor(len/0.45); q++) for(var rw = 0; rw < 4; rw++) box(o, 0.32, 0.6, 0.06, M([0xE01B32, 0x2f6fdb, 0xEDBA3E, 0x27ae60, 0xf2f2f2, 0x8e44ad][(q + rw*2) % 6]), -len/2 + 0.35 + q*0.45, 0.6 + rw*0.8, 0.27); solidR(x, z, len, 0.5, r); }
    /* walls: the back row holds six rooms (bedroom, bedroom, library, cinema, bedroom, bedroom); the front is the living room, the foyer and the kitchen */
    wallX(-4, -hw, hw, [[-25, 2.6], [-15, 2.6], [-5, 2.6], [5, 2.6], [15, 2.6], [25, 2.6]], wcM); [-20, -10, 0, 10, 20].forEach(function(x){ wallZ(x, -20, -4, [], wcM); });
    wallZ(-8, -4, 20, [[6, 8]], wcM); wallZ(8, -4, 20, [[6, 8]], wcM);
    [[-25, 0x2f6fdb], [-15, 0xE01B32], [15, 0x27ae60], [25, 0x8e44ad]].forEach(function(r, i){ var cx = r[0];
      bed(cx, -17.2, 0, i === 0 && bedC ? bedC : r[1]); stand(cx - 2.1, -19.2, 0); stand(cx + 2.1, -19.2, 0); ward(cx - 3.6, -4.75, 2, 1.8); rug(cx, -11, 5.4, 4.4, 0x9a8a78); lamp(cx + 3.6, -18.8); paint(cx, 2.1, -19.85, 0, 1.8, 1.1, 0x244a6b, 0xEDBA3E); glassAt(cx + 3, 1.9, -hd + 0.04, 0, 2.2, 1.6); chair(cx + 3.4, -8, 3); table(cx + 3.7, -8, 0.8, 0.8, 0.6, 0x5a3d22, 0); });
    /* library */
    shelf(-5, -19.7, 0, 8.6); shelf(-9.65, -12, 1, 9); shelf(-0.35, -12, 3, 9); table(-5, -11.5, 3.2, 1.5, 0.76, 0x5a3d22, 0); chair(-5.9, -10.4, 2); chair(-4.1, -10.4, 2); sofa(-5, -7.2, 2, 2.4, 0x6b1b2a); ball(g, 0.45, M(0x2a6a9a), -8, 1.2, -8.2); cyl(g, 0.05, 0.05, 1, 5, M(0x333333), -8, 0.5, -8.2); rug(-5, -10, 6, 5, 0x4a2b1a); lamp(-1.5, -6.2); lamp(-8.5, -6.2);
    /* cinema */
    box(g, 8, 3.8, 0.2, M(0x07070a), 5, 2.4, -19.75); box(g, 7.6, 3.4, 0.05, B(0x1d3a5a), 5, 2.4, -19.6); rug(5, -11.5, 9, 14, 0x2a0a12);
    [-11.8, -8.6].forEach(function(z, ri){ [2.5, 5, 7.5].forEach(function(x){ sofa(x, z, 2, 1.8, 0x7a0b19); }); if(ri){} }); box(g, 8.4, 0.3, 2.4, M(0x1a0a0e), 5, 0.15, -11.8); box(g, 0.9, 1.7, 0.9, M(0xE01B32), 9.0, 0.85, -5.0); box(g, 0.9, 0.6, 0.9, M(0xf2f2f2), 9.0, 1.9, -5.0); solid(9, -5, 0.9, 0.9);
    /* living room */
    tv(-29.3, 8, 1, 6.4*tvK); sofa(-18.5, 8, 3, 6.4, sofaC || 0x3a3f4a); sofa(-24.5, 2.2, 0, 5.2, sofaC || 0x3a3f4a); sofa(-24.5, 13.8, 2, 5.2, sofaC || 0x3a3f4a); table(-24, 8, 2.8, 2.2, 0.45, 0x2a2a2e, 0); rug(-23.2, 8, 13, 11, 0x7a0b19);
    piano(-14, 17.4, 0); sofa(-26, 18.4, 2, 3, 0x6b1b2a); lamp(-12, 2); lamp(-28, 18.6); plant(-29, 0.2, 1.4); plant(-29, 19.2, 1.3); plant(-9, 19.2, 1.2); plant(-9, -2.6, 1.2);
    box(g, 6, 3.2, 0.7, M(0xf2ebde), -26, 1.6, 19.65); box(g, 4.4, 1.9, 0.5, M(0x0c0c10), -26, 1.0, 19.5); box(g, 4, 1.3, 0.3, B(0xff7a1a), -26, 0.75, 19.3); solid(-26, 19.55, 6, 0.8);   /* fireplace */
    /* foyer */
    for(var st = 0; st < 8; st++) box(g, 5.6, 0.35*(st + 1), 0.52, M(0xe8e1d2), 0, 0.175*(st + 1), 0.2 - st*0.5); solid(0, -1.7, 5.8, 4.4); box(g, 5.6, 0.3, 1.3, M(0xd8d0bd), 0, 2.85, -3.3);
    [-1, 1].forEach(function(sd){ for(var rb = 0; rb < 8; rb++) cyl(g, 0.05, 0.05, 1 + rb*0.0, 5, M(0x15151a), sd*2.9, 0.5 + 0.35*(rb + 1), 0.2 - rb*0.5); box(g, 0.1, 0.1, 4.3, M(0x15151a), sd*2.9, 1.9, -1.6).rotation.x = 0.0; });
    cyl(g, 1.1, 1.2, 0.8, 14, M(0x2a2a30), 0, 0.4, 9); cyl(g, 1.0, 1.0, 0.05, 14, M(0xf2f2f2), 0, 0.82, 9); ball(g, 0.35, M(0xE01B32), 0, 1.3, 9); solid(0, 9, 2.4, 2.4);
    cyl(g, 0.03, 0.03, WH - 3.4, 4, M(0x222222), 0, (WH + 3.4)/2, 9); ball(g, 0.55, B(0xfff0c8), 0, 3.4, 9); for(var cl = 0; cl < 8; cl++){ var ca = cl*Math.PI/4; ball(g, 0.2, B(0xfff0c8), Math.sin(ca)*1.4, 3.1, 9 + Math.cos(ca)*1.4); }
    plant(-6.8, 18.6, 1.3); plant(6.8, 18.6, 1.3); paint(-7.85, 2.4, 14, 1, 2.2, 1.4, 0x6b1b2a, 0xEDBA3E); paint(7.85, 2.4, 14, 3, 2.2, 1.4, 0x1b4a6b, 0xffffff);
    /* kitchen and dining */
    counter(29.3, 5, 3, 10, 0.7); fridge(29.3, 11.3, 3); fridge(29.3, 12.5, 3); counter(11, -3.55, 0, 3.4, 0.7); counter(20.2, -3.55, 0, 5, 0.7); counter(28.2, -3.55, 0, 2.6, 0.7); counter(19, 6.5, 0, 7, 1.4, 0x2a2a2e); [16.5, 18.2, 19.8, 21.5].forEach(function(x){ stool(x, 7.9); });
    table(19, 14.8, 8, 2.4, 0.78, 0x5a3d22, 0); [15.6, 17.8, 20.2, 22.4].forEach(function(x){ chair(x, 13.1, 0); chair(x, 16.5, 2); }); chair(14.6, 14.8, 1); chair(23.4, 14.8, 3); [16, 19, 22].forEach(function(x){ pendant(x, 2.6, 14.8, 0xffe0a0); });
    plant(29, 17.8, 1.3); plant(9, 19.2, 1.2); paint(29.85, 2.4, 15, 3, 2.4, 1.4, 0x1b4a6b, 0xffffff);
    [[-hw + 0.03, 4, 1.57], [-hw + 0.03, 14, 1.57], [hw - 0.03, 16.5, -1.57], [hw - 0.03, -1.2, -1.57]].forEach(function(w){ glassAt(w[0], 2.0, w[1], w[2], 3.2, 2.2); });
    [-22, -14, 14, 22].forEach(function(x){ glassAt(x, 2.0, hd - 0.03, Math.PI, 3.2, 2.2); });
    spec = {minX:-hw + 0.4, maxX:hw - 0.4, minZ:minZ, maxZ:hd - 0.3};
  } else if(type === "beach"){
    shell({floor:["#d9c7a0", "#c4b088"], ceil:0xffffff, wall:0xe9f3f6, gapN:6});
    var wc = 0xdfeef2; wallX(-5, -hw, -5, [], wc); wallZ(-5, -11, -5, [[-8, 2.4]], wc); wallX(-5, 5, hw, [], wc); wallZ(5, -11, -5, [[-8, 2.4]], wc);
    bed(-13.6, -8, 1, bedC || 0x4aa8c9); bed(13.6, -8, 3, 0xf2f2f2); stand(-13.8, -10.2, 1); stand(-13.8, -5.8, 1); stand(13.8, -10.2, 3); stand(13.8, -5.8, 3); ward(-9, -10.4, 0, 2.4); ward(9, -10.4, 0, 2.4);
    rug(-9, -7.4, 3.4, 2.4, 0x7fb6c6); rug(9, -7.4, 3.4, 2.4, 0xc9a56a);
    tv(-14.5, 3.5, 1, 3.6*tvK); sofa(-9.5, 3.5, 3, 4.6, sofaC || 0x5a9fb8); sofa(-12.2, 7.2, 2, 3, 0xf2f2f2); sofa(-12.2, -0.2, 0, 3, 0xf2f2f2); table(-12.2, 3.5, 1.2, 1.8, 0.42, 0xb08a5a, 0); rug(-11.6, 3.5, 6.5, 5.4, 0xcfe7ee);
    counter(14.4, 4.4, 3, 7, 0.7, 0xf2f2f2); fridge(14.4, 9.6, 3); counter(9.5, 5, 1, 5, 0.9, 0x4aa8c9); [3.2, 5, 6.8].forEach(function(z){ stool(10.7, z); });
    table(-5, 7.5, 3, 1.4, 0.75, 0xb08a5a, 0); chair(-6, 6.5, 0); chair(-4, 6.5, 0); chair(-6, 8.5, 2); chair(-4, 8.5, 2); pendant(-5, 2.5, 7.5, 0xbfe8f5); plant(-14.4, 10.2); plant(14.4, -4); plant(0, 10.2);
    paint(-14.85, 2.0, -1, 1, 1.4, 1.4, 0x2a8fd0, 0xf2c200); paint(3, 2.0, 10.85, 2, 2.2, 1.2, 0xe8d9a8, 0x2a8fd0);
    glassAt(hw - 0.03, 1.7, 7, -1.57, 2.8, 1.6); glassAt(-hw + 0.03, 1.7, 8.6, 1.57, 2.8, 1.6);
    plane(g, W, 3.4, M(0xb08a5a), 0, 0.02, -hd - 1.7); box(g, W, 1.1, 0.08, GL(0xbfe8f5, 0.4), 0, 0.6, -hd - 3.4); lounger(g, -6, -hd - 1.7, 1.57, 0xf2f2f2); lounger(g, 6, -hd - 1.7, 1.57, 0x2f6fdb); table(0, -hd - 1.7, 1.2, 1.2, 0.5, 0x8a6a48, 0);
    plane(g, 120, 80, M(0x2a8fd0), 0, -0.12, -hd - 44); plane(g, 120, 12, M(0xe8d9a8), 0, -0.1, -hd - 10);
    spec = {minX:-hw + 0.4, maxX:hw - 0.4, minZ:-hd - 3.2, maxZ:hd - 0.3};
  } else if(type === "penthouse"){
    shell({floor:["#d8d8de", "#bcbcc6"], ceil:0x1d1d24, wall:0xe9e9ee, glassWalls:true, gapN:10});
    var wp = 0xe4e4ea; wallZ(-6, -12, -3, [], wp); wallX(-3, -hw, -6, [[-12, 2.6]], wp); wallZ(6, -12, -3, [], wp); wallX(-3, 6, hw, [[12, 2.6]], wp);
    bed(-15.6, -8, 1, bedC || 0x15151a); bed(15.6, -8, 3, 0xE01B32); stand(-15.8, -10.3, 1); stand(-15.8, -5.7, 1); stand(15.8, -10.3, 3); stand(15.8, -5.7, 3); ward(-9, -11.5, 0, 3); ward(9, -11.5, 0, 3); rug(-11, -8, 3.6, 4.4, 0x2a2a34); rug(11, -8, 3.6, 4.4, 0x2a2a34);
    counter(0, -5.6, 0, 6, 0.9, 0x15151a); [-2, 0, 2].forEach(function(x){ stool(x, -4.3); });
    tv(16.4, 4, 3, 4.6*tvK); sofa(7.8, 4, 1, 5.5, sofaC || 0xf2f2f2); table(11.5, 4, 1.4, 2.6, 0.42, 0x15151a, 0); sofa(11.5, 7.6, 2, 3.4, 0x2a2a34); sofa(11.5, 0.4, 0, 3.4, 0x2a2a34); rug(10.5, 4, 7.5, 6.5, 0x2a2a34);
    counter(-16.6, 5, 1, 9, 0.7, 0x15151a); fridge(-16.6, 10.8, 1); counter(-12, 4.5, 1, 5, 1.1, 0x2a2a34); [2.6, 4.5, 6.4].forEach(function(z){ stool(-10.8, z); });
    table(-8, 9.2, 5, 1.8, 0.78, 0x15151a, 0); [-9.4, -8, -6.6].forEach(function(x){ chair(x, 7.9, 0); chair(x, 10.5, 2); }); pendant(-8, 2.3, 9.2, 0xfff0c8); pendant(-9.6, 2.3, 9.2, 0xfff0c8); pendant(-6.4, 2.3, 9.2, 0xfff0c8);
    box(g, 0.5, 1.2, 0.5, M(0xEDBA3E), -hw + 0.8, 0.6, hd - 0.8); box(g, 0.5, 1.2, 0.5, M(0xEDBA3E), hw - 0.8, 0.6, hd - 0.8); plant(-hw + 0.9, -2); plant(hw - 0.9, 11);
    paint(0, 2.0, hd - 0.15, 2, 3, 1.6, 0x15151a, 0xEDBA3E); paint(hw - 0.15, 2.0, -0.6, 3, 1.4, 1.0, 0xE01B32, 0xffffff);
    /* terrace, pool and the skyline */
    plane(g, W, 6.4, M(0x8a8a94), 0, 0.02, -hd - 3.2); var pw = plane(g, 10, 3.6, M(0x38b6e8), 6, 0.11, -hd - 3.4); box(g, 10.4, 0.2, 4, M(0xe8e8e8), 6, 0.06, -hd - 3.4); solid(6, -hd - 3.4, 10.4, 4);
    box(g, W, 1.1, 0.08, GL(0xbfe8f5, 0.4), 0, 0.6, -hd - 6.4); lounger(g, -8, -hd - 3, 1.57, 0x15151a); lounger(g, -4, -hd - 3, 1.57, 0x15151a); plant(-14, -hd - 5.2); plant(15, -hd - 5.2); plant(-2, -hd - 5.2);
    var sd = [[-30, -48, 14, 55], [-8, -62, 18, 80], [14, -52, 12, 46], [36, -66, 16, 70], [-48, -30, 12, 62], [-58, -6, 14, 44], [-44, 18, 12, 70], [-70, -28, 16, 90], [58, -26, 12, 52], [66, 0, 12, 40], [-20, -90, 22, 110], [24, -96, 20, 96]];
    sd.forEach(function(b){ var bm = box(g, b[2], b[3], b[2], skyTex(), b[0], b[3]/2 - 4, b[1]); }); plane(g, 400, 400, M(0x20242c), 0, -6, -100);
    spec = {minX:-hw + 0.4, maxX:hw - 0.4, minZ:-hd - 6, maxZ:hd - 0.3};
  } else {
    shell({floor:["#a97c50", "#8e6640"], ceil:0xc9a35a, wall:0xd9b98a, gapN:12});
    var wt = 0xc59a62; wallZ(-6, -12, -4, [], wt); wallX(-4, -hw, -6, [[-10.5, 2.6]], wt); wallZ(6, -12, -4, [], wt); wallX(-4, 6, hw, [[10.5, 2.6]], wt);
    bed(-13.7, -8, 1, bedC || 0xf2f2f2); bed(13.7, -8, 3, 0x27ae60); stand(-13.9, -10.3, 1); stand(-13.9, -5.7, 1); stand(13.9, -10.3, 3); stand(13.9, -5.7, 3); ward(-9, -11.4, 0, 2.4); ward(9, -11.4, 0, 2.4); rug(-9.5, -7.5, 3, 2.4, 0x2f8a45); rug(9.5, -7.5, 3, 2.4, 0xc9a56a);
    for(var k = -3; k <= 3; k++) box(g, 0.3, 0.3, D, M(0x6b4a2b), k*4.2, 3.0, 0).rotation.y = 0;
    tv(-14.5, 3, 1, 3.2*tvK); sofa(-10, 3, 3, 4, sofaC || 0xc9a56a); sofa(-11.8, -0.4, 0, 2.6, 0x27ae60); sofa(-11.8, 6.4, 2, 2.6, 0x27ae60); table(-11.8, 3, 1.2, 1.6, 0.42, 0x6b4a2b, 0); rug(-11.2, 3, 6.4, 5.6, 0xe8d3a0);
    counter(14.4, 4.6, 3, 7.6, 0.7, 0x6b4a2b); fridge(14.4, 10.2, 3); counter(9.6, 5.5, 1, 5, 0.9, 0x8a5a30); [3.4, 5.2, 7].forEach(function(z){ stool(10.8, z); });
    table(-5.5, 8.8, 4.2, 1.6, 0.76, 0x8a5a30, 0); [-1.4, 0, 1.4].forEach(function(x){ chair(-5.5 + x, 7.6, 0); chair(-5.5 + x, 10, 2); }); pendant(-5.5, 2.4, 8.8, 0xffd9a0); pendant(-6.9, 2.4, 8.8, 0xffd9a0); pendant(-4.1, 2.4, 8.8, 0xffd9a0);
    var hm = box(g, 0.9, 0.2, 3.2, M(0xE01B32), 0, 0.9, -7.2); hm.rotation.z = 0.0; cyl(g, 0.08, 0.08, 1.6, 5, M(0x6b4a2b), 0, 0.8, -8.9); cyl(g, 0.08, 0.08, 1.6, 5, M(0x6b4a2b), 0, 0.8, -5.5); solid(0, -7.2, 1, 3.4);
    plant(-14.2, 10.8, 1.3); plant(14.2, 11, 1.3); plant(-14.2, -3.4, 1.2); plant(14.2, -3.4, 1.2); plant(-5, 11, 1); plant(5, 11, 1); plant(-5.2, -1.6, 1.1); plant(5.2, -1.6, 1.1);
    paint(-14.85, 2.0, 8.5, 1, 1.8, 1.2, 0x2f8a45, 0xffd23f); paint(2, 2.0, hd - 0.15, 2, 2.4, 1.2, 0x2a8fd0, 0xffd23f);
    /* back garden: deck, pool, palms */
    plane(g, W, 7.6, M(0x8a5a30), 0, 0.02, -hd - 3.8); plane(g, 8, 4.5, M(0x38b6e8), 0, 0.11, -hd - 4.6); box(g, 8.5, 0.2, 5, M(0xcfcfd6), 0, 0.06, -hd - 4.6); solid(0, -hd - 4.6, 8.6, 5.1);
    lounger(g, -7, -hd - 4, 1.57, 0xf2f2f2); lounger(g, 7, -hd - 4, 1.57, 0xf2c200); palm(g, -12, -hd - 6.5, 1.3); palm(g, 12, -hd - 6.5, 1.3); palm(g, -13.5, -hd - 2, 1.1); palm(g, 13.5, -hd - 2, 1.1);
    box(g, W, 1.1, 0.08, GL(0xe8d3a0, 0.5), 0, 0.6, -hd - 7.6); plane(g, 200, 60, M(0x3f8a3f), 0, -0.05, -hd - 40);
    spec = {minX:-hw + 0.4, maxX:hw - 0.4, minZ:-hd - 7.2, maxZ:hd - 0.3};
  }
  (DSLOTS[type] || []).forEach(function(sl){ var it = dc[sl[0]]; if(it) placeItem(sl, it); });
  function placeItem(sl, id){
    var k = sl[0].split("-")[0], x = sl[1], y = sl[2], z = sl[3], r = sl[4];
    if(k === "painting"){ var o = grp(x, z, r); o.position.y = y; box(o, 1.8, 1.4, 0.06, M(0x15151a), 0, 0, 0); var pm = new T.Mesh(new T.PlaneGeometry(1.6, 1.2), new T.MeshBasicMaterial({map:artTex(id)})); pm.position.z = 0.04; o.add(pm); }
    else if(k === "lamp"){ if(id === "lamp_floor") lamp(x, z); else if(id === "lamp_neon"){ box(g, 0.4, 0.05, 0.4, M(0x15151a), x, 0.03, z); box(g, 0.08, 1.9, 0.08, B(0xff2a4a), x, 1.0, z); } else { cyl(g, 0.3, 0.3, 0.06, 8, M(0x15151a), x, 0.03, z); cyl(g, 0.05, 0.05, 1.5, 6, M(0xc79a2c), x, 0.8, z); ball(g, 0.2, B(0xffd36a), x, 1.7, z); } }
    else if(k === "decor"){
      if(id === "dec_palm") plant(x, z, 1.5);
      else if(id === "dec_belt"){ box(g, 0.8, 0.9, 0.8, M(0x15151a), x, 0.45, z); box(g, 0.8, 0.5, 0.8, GL(0xbfe8f5, 0.35), x, 1.15, z); box(g, 0.6, 0.3, 0.05, M(0xc79a2c), x, 1.15, z); ball(g, 0.12, M(0xE01B32), x, 1.15, z + 0.04, 1); solid(x, z, 0.8, 0.8); }
      else if(id === "dec_trophy"){ box(g, 0.6, 0.8, 0.6, M(0x15151a), x, 0.4, z); cyl(g, 0.22, 0.12, 0.45, 8, M(0xe6b93a), x, 1.05, z); cyl(g, 0.05, 0.05, 0.2, 6, M(0xe6b93a), x, 0.82, z); ball(g, 0.12, M(0xe6b93a), x, 1.38, z); solid(x, z, 0.6, 0.6); }
      else { box(g, 0.5, 1.4, 0.45, M(0x0a0a0d), x, 0.7, z); cyl(g, 0.16, 0.16, 0.05, 10, M(0x555560), x, 1.0, z + 0.24).rotation.x = Math.PI/2; cyl(g, 0.11, 0.11, 0.05, 10, M(0x555560), x, 0.5, z + 0.24).rotation.x = Math.PI/2; solid(x, z, 0.5, 0.45); }
    }
    else if(k === "rug") rug(x, z, sl[5], sl[6], {rug_red:0x7a0b19, rug_gold:0xb8892a, rug_blue:0x2a6a9a}[id] || 0x7a0b19);
    else if(k === "appliance"){ var q = grp(x, z, r); q.position.y = y; if(id === "app_espresso"){ box(q, 0.35, 0.4, 0.3, M(0x15151a), 0, 0.2, 0); box(q, 0.35, 0.06, 0.3, M(0xE01B32), 0, 0.43, 0); box(q, 0.08, 0.08, 0.08, M(0xffffff), 0, 0.04, 0.2); } else if(id === "app_mixer"){ box(q, 0.3, 0.1, 0.3, M(0xE01B32), 0, 0.05, 0); cyl(q, 0.15, 0.12, 0.2, 8, M(0xcfd2d8), 0, 0.22, 0); box(q, 0.08, 0.35, 0.08, M(0xE01B32), -0.1, 0.3, -0.1); } else { cyl(q, 0.12, 0.12, 0.3, 10, M(0x15151a), 0, 0.15, 0); cyl(q, 0.125, 0.125, 0.03, 10, B(0xE01B32), 0, 0.27, 0); } }
  }
  g.add(new T.AmbientLight(0xffffff, 0.78)); var dl = new T.DirectionalLight(0xfff1d8, 0.55); dl.position.set(4, 10, 6); g.add(dl);
  var exitSpot = {id:"home_exit", name:"HOME", x:0, z:hd - 0.9, r:2.7, interact:true, label:"EXIT HOUSE"};
  var world = {boxes:boxes, cylinders:[], posts:[], spots:[exitSpot], roads:[], segs:[], parking:[], bounds:{minX:spec.minX, maxX:spec.maxX, minZ:spec.minZ, maxZ:spec.maxZ}, spawn:H.spawnOf(type), plazaR:0};
  return {group:g, world:world};
}

/* ======================= WALKING IN AND OUT ======================= */
var KEYS = ["boxes", "cylinders", "posts", "spots", "roads", "segs", "parking", "bounds", "spawn", "plazaR"];
function snap(){ var o = {}; KEYS.forEach(function(k){ o[k] = C.WORLD[k]; }); return o; }
function apply(w){ KEYS.forEach(function(k){ C.WORLD[k] = w[k]; }); C.WORLD.boxes.forEach(function(b){ if(b.x0 == null){ b.x0 = b.x - b.w/2; b.x1 = b.x + b.w/2; b.z0 = b.z - b.d/2; b.z1 = b.z + b.d/2; } }); }
function lights(s){ var t = s.tod; return t ? [t.hemi, t.light, t.sunM, t.moonM, t.sunG, t.moonG, t.stars] : []; }
function disposeGroup(o){ o.traverse(function(c){ if(c.geometry && !(c.geometry.userData && c.geometry.userData.cached)) c.geometry.dispose(); if(c.material && c.material.map && !(c.material.userData && c.material.userData.keep)){ c.material.map.dispose(); c.material.dispose(); } }); }
function flash(){
  var f = document.getElementById("fwh-fade"); if(f && f.parentNode) f.parentNode.removeChild(f);
  f = h("div"); f.id = "fwh-fade"; f.style.cssText = "position:absolute;inset:0;background:#000;opacity:1;pointer-events:none;z-index:30;transition:opacity .5s"; S.root.appendChild(f);
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ f.style.opacity = 0; }); }); setTimeout(function(){ if(f.parentNode) f.parentNode.removeChild(f); }, 650);
}
function doEnter(lotId, m){
  var L = H.byId[lotId]; if(!L || inside || !S || !S.alive) return; X.closePanel(S);
  var it = interior(L.type, DECOR[lotId]); X.clearRemotes(S);
  var sc = new T.Scene(); sc.background = new T.Color(S.scene.background.getHex()); sc.fog = new T.Fog(S.scene.background.getHex(), 40, 130); sc.add(it.group);
  lights(S).forEach(function(o){ if(o) sc.add(o); }); sc.add(S.me);
  inside = {lot:lotId, scene:sc, group:it.group, home:{scene:S.scene, world:snap(), dist:S.dist, pitch:S.pitch}};
  apply(it.world); S.scene = sc; var sp = it.world.spawn;
  S.p.x = sp.x; S.p.z = sp.z; S.p.rot = Math.PI; S.p.vx = 0; S.p.vz = 0; S.p.speed = 0; S.yaw = 0; S.camPos.set(sp.x, 5, sp.z + 8); S.dist = Math.min(S.dist, 9); S.pitch = Math.max(S.pitch, 0.5); S.spotId = null;
  if(S.net) S.net.lastSent = null; if(m && m.players) m.players.forEach(function(r){ if(r[0] !== m.id) X.addRemote(S, r); });
  var st = STATE[lotId]; X.where(S, (st && st.mine ? "YOUR " : st ? String(st.owner).toUpperCase()+"'S " : "")+H.TYPES[L.type].name.toUpperCase()); flash(); snd("door"); fetchDecor(lotId);
}
function fetchDecor(lot){
  if(!X.signedIn()) return;
  X.rpc("fw_decor_get", {p_lot:lot}).then(function(d){ var before = JSON.stringify(DECOR[lot] || {}); DECOR[lot] = d || {}; if(inside && inside.lot === lot && JSON.stringify(DECOR[lot]) !== before) rebuild(); }).catch(function(){});
}
function rebuild(){
  if(!inside || !S) return; var a = inside, L = H.byId[a.lot], it = interior(L.type, DECOR[a.lot]);
  a.scene.remove(a.group); disposeGroup(a.group); a.scene.add(it.group); a.group = it.group; apply(it.world); S.spotId = null;
}
function onDecor(s){ if(S && inside) fetchDecor(inside.lot); }
function doExit(m){
  if(!inside || !S || !S.alive) return; var a = inside, L = H.byId[a.lot]; X.clearRemotes(S);
  lights(S).forEach(function(o){ if(o) a.home.scene.add(o); }); a.home.scene.add(S.me); apply(a.home.world); S.scene = a.home.scene;
  var x = m && m.x != null ? m.x : L.out.x, z = m && m.z != null ? m.z : L.out.z;
  S.p.x = x; S.p.z = z; S.p.rot = L.f > 0 ? 0 : Math.PI; S.p.vx = 0; S.p.vz = 0; S.p.speed = 0; S.yaw = S.p.rot + Math.PI; S.camPos.set(x, 6, z - L.f*10); S.dist = a.home.dist; S.pitch = a.home.pitch; S.spotId = null;
  disposeGroup(a.group); inside = null; if(S.net) S.net.lastSent = null; if(m && m.players) m.players.forEach(function(r){ if(r[0] !== m.id) X.addRemote(S, r); });
  X.where(S, "BACK OUTSIDE"); flash(); snd("door"); stream();
}
function clearPending(){ if(pending){ clearTimeout(pending.t); pending = null; } }
function requestEnter(L){
  if(!L || pending || inside) return; var st = STATE[L.id];
  if(CAT && !st){ X.where(S, "FOR SALE: SEE THE REAL ESTATE OFFICE"); return; }
  if(!X.signedIn()){ X.where(S, "LOG IN TO VISIT HOMES"); return; }
  if(X.netLive(S)){ pending = {t:setTimeout(function(){ pending = null; X.where(S, "NO ANSWER FROM THE SERVER, TRY AGAIN"); }, 7000)}; X.zoneSend(S, {op:"enter", lot:L.id}); return; }
  pending = {t:0}; X.rpc("fw_property_can_enter", {p_lot:L.id}).then(function(r){ clearPending(); if(r && r.ok) doEnter(L.id, null); else X.where(S, r && r.reason === "not_owned" ? "NOBODY OWNS THIS HOUSE YET" : "THIS HOUSE IS PRIVATE"); }).catch(function(){ clearPending(); X.where(S, "COULDN'T ENTER, TRY AGAIN"); });
}
function requestExit(){
  if(!inside || pending) return;
  if(X.netLive(S)){ pending = {t:setTimeout(function(){ pending = null; doExit(null); }, 4000)}; X.zoneSend(S, {op:"leave"}); return; }
  doExit(null);
}
function onZone(s, m){
  clearPending(); if(!S || !m) return;
  if(m.zone && String(m.zone).indexOf("h:") === 0) doEnter(String(m.zone).slice(2), m); else if(inside) doExit(m);
}
function onZoneNo(why){
  clearPending(); if(!S) return; snd("error");
  X.where(S, why === "kicked" ? "THE OWNER CLOSED THIS HOUSE" : why === "private" ? "THIS HOUSE IS PRIVATE" : why === "not_owned" ? "NOBODY OWNS THIS HOUSE YET" : why === "driving" ? "PARK YOUR CAR FIRST" : why === "far" ? "WALK UP TO THE FRONT DOOR" : why === "invalid" ? "NO SUCH HOUSE" : "COULDN'T ENTER, TRY AGAIN");
}

/* ======================= REAL ESTATE OFFICE ======================= */
var FEAT = {
  mansion:["Multiple bedrooms", "Large living room", "Modern kitchen", "Swimming pool", "Garage", "Beautiful garden", "Luxury interior"],
  beach:["Right on the beach", "Ocean-facing balcony", "Bedrooms", "Living room", "Modern kitchen", "Outdoor relaxation area"],
  penthouse:["High-rise tower", "City skyline views", "Modern living room", "Bedrooms", "Kitchen", "Terrace pool and rooftop deck"],
  tropical:["Palm trees all around", "Swimming pool", "Garden", "Modern bedrooms", "Living room", "Outdoor relaxation space"]
};
var PSCALE = {mansion:[0.042, 11, 6, 2.2], beach:[0.095, 10, 5, 1.2], penthouse:[0.065, 11, 5.5, 2.6], tropical:[0.095, 10, 5, 1.2]};
function tell(b, t, color){ var p = h("p", "", t); if(color) p.style.color = color; b.appendChild(p); return p; }
function navTo(L){ if(window.FWNav && window.FWNav.to){ window.FWNav.to(L.door.x, L.door.z, H.TYPES[L.type].name+" "+L.n); X.closePanel(S); X.where(S, "FOLLOW THE ARROW"); } else X.where(S, "DISTRICT: "+H.TYPES[L.type].district); }
function officePanel(){
  loadCatalog().then(function(){ if(!S || !S.alive) return;
    var sel = {type:"mansion", lot:null, confirm:false, busy:false, msg:"", ok:false}, mv = null, body = null;
    function preview(){ if(!mv) return; var o = ext(sel.type), ps = PSCALE[sel.type]; o.scale.setScalar(ps[0]); mv.set(o, ps[1], ps[2], ps[3]); }
    X.panel(S, function(b){
      b.appendChild(h("h3", "", "BUZZ REAL ESTATE")); mv = X.miniView(S, b, 170); body = h("div"); b.appendChild(body); preview(); draw();
    });
    function owns(type){ for(var i = 0; i < H.lots.length; i++){ var L = H.lots[i], st = STATE[L.id]; if(L.type === type && st && st.mine) return L; } return null; }
    function draw(){
      body.innerHTML = ""; if(!CAT){ tell(body, X.signedIn() ? "Couldn't load the property list. Try again." : "Log in to browse and buy property."); close(); return; }
      var cash = tell(body, "Your BUZZ CASH: "+money(CAT.balance || 0), "#EDBA3E"); cash.style.fontWeight = "800";
      var tabs = h("div", "fwtabs"); CAT.types.forEach(function(t){ var bt = h("button", "fwbtn"+(sel.type === t.id ? " red" : ""), t.name.replace(" House", "").replace("Mega ", "")); bt.type = "button"; bt.addEventListener("click", function(){ sel.type = t.id; sel.lot = null; sel.confirm = false; sel.msg = ""; preview(); draw(); }); tabs.appendChild(bt); }); body.appendChild(tabs);
      var T0 = H.TYPES[sel.type], price = priceOf(sel.type), mine = owns(sel.type);
      var nm = h("h3", "", T0.name.toUpperCase()); body.appendChild(nm); tell(body, T0.district+" district");
      var pr = h("div", "fwprice", money(price || 0)); body.appendChild(pr); tell(body, FEAT[sel.type].join("  \u2022  "));
      var free = H.lots.filter(function(L){ return L.type === sel.type && !STATE[L.id]; }).length;
      tell(body, mine ? "You already own "+lotName(mine)+" (one of each type per player)." : free+" of 6 plots available. Choose one:", mine ? "#7be39b" : null);
      var row = h("div", "fwtabs"); H.lots.filter(function(L){ return L.type === sel.type; }).forEach(function(L){ var st = STATE[L.id], bt = h("button", "fwbtn"+(sel.lot === L.id ? " on" : ""), "Plot "+L.n+(st ? (st.mine ? " (yours)" : " (sold)") : "")); bt.type = "button"; bt.disabled = !!st || !!mine || sel.busy; bt.addEventListener("click", function(){ sel.lot = L.id; sel.confirm = false; sel.msg = ""; draw(); }); row.appendChild(bt); }); body.appendChild(row);
      var short = price != null && (CAT.balance || 0) < price; if(short && !mine) tell(body, "You need "+money(price - (CAT.balance || 0))+" more BUZZ CASH.", "#ff7a88");
      var buy = h("button", "fwbtn red", !sel.lot ? "PICK A PLOT" : sel.confirm ? "TAP AGAIN TO CONFIRM" : "BUY PLOT "+H.byId[sel.lot].n+" FOR "+money(price || 0)); buy.type = "button"; buy.disabled = !sel.lot || !!mine || sel.busy || short;
      buy.addEventListener("click", function(){
        if(!sel.confirm){ sel.confirm = true; draw(); return; }
        sel.busy = true; sel.msg = "Processing..."; sel.ok = false; draw(); var lot = sel.lot;
        X.rpc("fw_property_buy", {p_lot:lot}).then(function(r){ X.setCash(S, r.balance); sel.msg = "Purchased! "+lotName(H.byId[lot])+" is yours."; sel.ok = true; snd("buy"); sel.lot = null; MINE = []; })
          .catch(function(e){ sel.msg = nice(e); sel.ok = false; snd("error"); }).then(function(){ sel.busy = false; sel.confirm = false; return loadCatalog(); }).then(function(){ if(document.getElementById("fw-panel")) draw(); });
      }); body.appendChild(buy);
      if(sel.msg) tell(body, sel.msg, sel.ok ? "#7be39b" : "#EDBA3E");
      if(mine){ var go = h("button", "fwbtn", "Take me to "+lotName(mine)); go.type = "button"; go.addEventListener("click", function(){ navTo(mine); }); body.appendChild(go); }
      close();
    }
    function close(){ var c = h("button", "fwbtn", "Close"); c.type = "button"; c.addEventListener("click", function(){ X.closePanel(S); }); body.appendChild(c); }
  });
}

/* ======================= HOUSING PANEL (the house button) ======================= */
var ACC = {private:"Private (only me)", friends:"Friends (approved visitors)", public:"Public (anyone)"};
function housingPanel(tab){
  Promise.all([loadCatalog(), loadMine()]).then(function(){ if(!S || !S.alive) return;
    var body = null, t = tab || "mine", note = "";
    X.panel(S, function(b){ b.appendChild(h("h3", "", "HOUSING")); body = h("div"); b.appendChild(body); draw(); });
    function draw(){
      body.innerHTML = ""; var tabs = h("div", "fwtabs");
      [["mine", "My homes"], ["browse", "Visit"], ["decor", "Decorate"], ["buy", "Buy"]].forEach(function(o){ var bt = h("button", "fwbtn"+(t === o[0] ? " red" : ""), o[1]); bt.type = "button"; bt.addEventListener("click", function(){ if(o[0] === "buy"){ X.closePanel(S); navOffice(); return; } t = o[0]; note = ""; draw(); }); tabs.appendChild(bt); }); body.appendChild(tabs);
      if(!CAT){ tell(body, X.signedIn() ? "Couldn't load housing. Try again." : "Log in to see housing."); closeB(); return; }
      if(t === "mine") mineView(); else if(t === "decor") decorView(); else browseView(); if(note) tell(body, note, "#EDBA3E"); closeB();
    }
    function closeB(){ var c = h("button", "fwbtn", "Close"); c.type = "button"; c.addEventListener("click", function(){ X.closePanel(S); }); body.appendChild(c); }
    function navOffice(){ if(window.FWNav && window.FWNav.to){ window.FWNav.to(H.office.x, -11.4, "Real Estate Office"); X.where(S, "FOLLOW THE ARROW TO THE REAL ESTATE OFFICE"); } else X.where(S, "REAL ESTATE OFFICE: WEST OF THE PLAZA"); }
    function mineView(){
      if(!MINE.length){ tell(body, "You don't own a home yet. Visit the Real Estate Office and buy your first one."); var g = h("button", "fwbtn red", "Take me to the Real Estate Office"); g.type = "button"; g.addEventListener("click", function(){ X.closePanel(S); navOffice(); }); body.appendChild(g); return; }
      MINE.forEach(function(p){ var L = H.byId[p.lot]; if(!L) return; var card = h("div"); card.style.cssText = "border:1px solid #2a2a33;border-radius:12px;padding:10px;margin:8px 0";
        var nm = h("b", "", lotName(L)); card.appendChild(nm); tell(card, "Location: "+H.TYPES[L.type].district+"  \u2022  Value: "+money(priceOf(L.type) || p.price_paid));
        var sl = h("select"); Object.keys(ACC).forEach(function(k){ sl.appendChild(new Option(ACC[k], k)); }); sl.value = p.access;
        sl.addEventListener("change", function(){ sl.disabled = true; X.rpc("fw_property_set_access", {p_lot:p.lot, p_access:sl.value}).then(function(){ p.access = sl.value; if(STATE[p.lot]) STATE[p.lot].access = p.access; note = "Access updated."; if(X.netLive(S)) X.zoneSend(S, {op:"recheck", lot:p.lot}); }).catch(function(e){ note = nice(e); sl.value = p.access; }).then(draw); }); card.appendChild(sl);
        if(p.access === "friends"){ var vb = h("button", "fwbtn", "Approved visitors ("+(p.allowed || []).length+")"); vb.type = "button"; vb.addEventListener("click", function(){ visitors(p); }); card.appendChild(vb); }
        var go = h("button", "fwbtn", "Take me there"); go.type = "button"; go.addEventListener("click", function(){ navTo(L); }); card.appendChild(go);
        var dx = S.p.x - L.door.x, dz = S.p.z - L.door.z; if(!inside && dx*dx + dz*dz < 100){ var en = h("button", "fwbtn red", "ENTER NOW"); en.type = "button"; en.addEventListener("click", function(){ X.closePanel(S); requestEnter(L); }); card.appendChild(en); }
        body.appendChild(card); });
      tell(body, "Walk to your front door and tap ENTER HOUSE. Visitors you allow can come inside and you will see each other.");
    }
    function browseView(){
      var rows = H.lots.filter(function(L){ var st = STATE[L.id]; return st && !st.mine && st.access !== "private"; });
      if(!rows.length){ tell(body, "No homes are open to visitors yet. When other players set their homes to Public or Friends they will show up here."); return; }
      rows.forEach(function(L){ var st = STATE[L.id], card = h("div"); card.style.cssText = "border:1px solid #2a2a33;border-radius:12px;padding:10px;margin:8px 0";
        card.appendChild(h("b", "", String(st.owner)+"'s "+H.TYPES[L.type].name)); tell(card, H.TYPES[L.type].district+"  \u2022  "+(st.access === "public" ? "Open to everyone" : "Friends only (you need an invite)"));
        var go = h("button", "fwbtn", "Take me there"); go.type = "button"; go.addEventListener("click", function(){ navTo(L); }); card.appendChild(go); body.appendChild(card); });
    }
    function decorView(){
      var a = inside && STATE[inside.lot] && STATE[inside.lot].mine ? inside : null;
      if(!a){ tell(body, "Go inside your own home, then open this tab to buy furniture and decor. What you buy appears in your house straight away, and visitors see it."); return; }
      if(!DCFG){ tell(body, "Loading the shop..."); X.rpc("fw_decor_catalog").then(function(c){ DCFG = c.config; DBAL = c.balance; draw(); }).catch(function(){ note = "Couldn't load the shop. Try again."; draw(); }); return; }
      var lot = a.lot, dec = DECOR[lot] || {}, KINDS = [["painting", "Paintings"], ["lamp", "Lighting"], ["decor", "Decor"], ["rug", "Rugs"], ["sofa", "Sofa"], ["tv", "TV"], ["bed", "Bed"], ["appliance", "Kitchen"]];
      var c1 = tell(body, "Your BUZZ CASH: "+money(DBAL || 0), "#EDBA3E"); c1.style.fontWeight = "800";
      var kt = h("div", "fwtabs"); KINDS.forEach(function(k){ var bt = h("button", "fwbtn"+(dk === k[0] ? " red" : ""), k[1]); bt.type = "button"; bt.addEventListener("click", function(){ dk = k[0]; arm = ""; draw(); }); kt.appendChild(bt); }); body.appendChild(kt);
      var n = DCFG.slots[dk] || 0, items = DCFG.items.filter(function(i){ return i.kind === dk; }), kname = KINDS.filter(function(k){ return k[0] === dk; })[0][1];
      for(var i = 1; i <= n; i++){ (function(slot){
        var cur = dec[slot], card = h("div"); card.style.cssText = "border:1px solid #2a2a33;border-radius:12px;padding:10px;margin:8px 0";
        var curName = "Original"; items.forEach(function(it){ if(it.id === cur) curName = it.name; });
        card.appendChild(h("b", "", (n > 1 ? kname+" spot "+slot.split("-")[1] : kname)+": "+curName));
        items.forEach(function(it){ var key = slot+"|"+it.id, here = cur === it.id, lbl = here ? it.name+" (placed)" : arm === key ? "TAP AGAIN: "+money(it.price) : it.name+" \u2014 "+money(it.price);
          var bt = h("button", "fwbtn"+(arm === key ? " red" : ""), lbl); bt.type = "button"; bt.disabled = here || ((DBAL || 0) < it.price && arm !== key);
          bt.addEventListener("click", function(){
            if(arm !== key){ arm = key; draw(); return; } arm = ""; note = "Processing...";
            X.rpc("fw_decor_set", {p_lot:lot, p_slot:slot, p_item:it.id}).then(function(r){ DECOR[lot] = r.decor || {}; DBAL = r.balance; X.setCash(S, r.balance); rebuild(); if(X.netLive(S)) X.zoneSend(S, {op:"decor"}); note = it.name+" placed."; snd("buy"); })
              .catch(function(e){ note = niceDecor(e); snd("error"); }).then(function(){ draw(); }); }); card.appendChild(bt); });
        if(cur){ var rm = h("button", "fwbtn", "Remove (no refund)"); rm.type = "button"; rm.addEventListener("click", function(){ X.rpc("fw_decor_set", {p_lot:lot, p_slot:slot, p_item:null}).then(function(r){ DECOR[lot] = r.decor || {}; rebuild(); if(X.netLive(S)) X.zoneSend(S, {op:"decor"}); note = "Removed."; }).catch(function(e){ note = niceDecor(e); }).then(function(){ draw(); }); }); card.appendChild(rm); }
        body.appendChild(card); })(dk+"-"+i); }
    }
    function visitors(p){
      body.innerHTML = ""; body.appendChild(h("b", "", "APPROVED VISITORS: "+lotName(H.byId[p.lot]))); tell(body, "Search a player and allow them into your home. They can then enter when you set it to Friends.");
      var q = h("input"); q.type = "search"; q.maxLength = 20; q.placeholder = "Player name"; q.style.cssText = "width:100%;padding:10px;border-radius:8px;background:#08080a;color:#fff;border:1px solid #4a4a55;font:inherit;margin:6px 0"; body.appendChild(q);
      var list = h("div"); body.appendChild(list); var tm = 0;
      function load(){ list.innerHTML = ""; X.rpc("fw_players", {p_q:q.value.trim()}).then(function(rows){ list.innerHTML = ""; (rows || []).forEach(function(u){ if(u.user_id === undefined) return;
        var on = (p.allowed || []).indexOf(u.user_id) >= 0, r = h("div"); r.style.cssText = "display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #1d1d22"; var nm = h("span", "", u.name || "Player"); nm.style.cssText = "flex:1;min-width:0;overflow-wrap:anywhere;font-weight:700"; r.appendChild(nm);
        var bt = h("button", "fwbtn"+(on ? " on" : ""), on ? "Allowed \u2713" : "Allow"); bt.type = "button"; bt.style.cssText = "width:auto;margin:0;min-height:40px"; bt.addEventListener("click", function(){ bt.disabled = true;
          X.rpc("fw_property_allow", {p_lot:p.lot, p_user:u.user_id, p_on:!on}).then(function(){ p.allowed = (p.allowed || []).filter(function(i){ return i !== u.user_id; }); if(!on) p.allowed.push(u.user_id); if(X.netLive(S)) X.zoneSend(S, {op:"recheck", lot:p.lot}); load(); }).catch(function(e){ bt.disabled = false; bt.textContent = nice(e); }); });
        r.appendChild(bt); list.appendChild(r); }); }).catch(function(){}); }
      q.addEventListener("input", function(){ clearTimeout(tm); tm = setTimeout(load, 350); }); load();
      var back = h("button", "fwbtn red", "Back"); back.type = "button"; back.addEventListener("click", function(){ draw(); }); body.appendChild(back);
    }
  });
}

/* ======================= HOOKS CALLED BY freeworld.js ======================= */
var travelAbroad = null, DCFG = null, DBAL = 0, dk = "painting", arm = "", officeNpc = null;
function niceDecor(e){ var m = String(e && e.message || e); return /already_placed/.test(m) ? "That's already placed." : /not_enough_cash/.test(m) ? "Not enough BUZZ CASH." : /not_your_property/.test(m) ? "Only the owner can decorate." : /fetch|network|Failed/i.test(m) ? "No connection. Try again." : "Couldn't complete that. Try again."; }
function places(){
  if(!H) return []; var out = [];
  H.districts.forEach(function(d){ out.push({name:H.TYPES[d.type].district+" ("+H.TYPES[d.type].name+"s)", x:d.x, z:d.z, r:30}); });
  H.lots.forEach(function(L){ var st = STATE[L.id]; if(st && st.mine) out.push({name:"My "+lotName(L), x:L.door.x, z:L.door.z, r:8}); }); return out;
}
function interact(sp, s){
  if(!S || !sp) return; if(sp.id === "estate") return officePanel(); if(sp.id === "home_exit") return requestExit();
  if(sp.id.indexOf("house_") === 0) return requestEnter(H.byId[sp.lot]);
}
function start(s, host){
  T = window.THREE; C = window.FWCore; H = C && C.HOUSING; X = host; if(!T || !H || !X) return; S = s; built = {}; STATE = {}; CAT = null; MINE = []; inside = null; pending = null; streamT = 0; catT = 60;
  var ft = window.FWTravel; if(ft && ft.abroad && !travelAbroad){ travelAbroad = ft.abroad; ft.abroad = function(){ return !!inside || travelAbroad(); }; }   /* nav arrows, stamina and scenery switch off indoors, as they do abroad */
  if(!document.getElementById("fwh-css")){ var st = document.createElement("style"); st.id = "fwh-css";   /* six top buttons no longer fit beside the profile card on a phone: wrap them into two rows */
    st.textContent = ".fwtr{z-index:6}@media (max-width:560px){.fwtr{max-width:150px;flex-wrap:wrap;justify-content:flex-end;row-gap:6px}#fw-map,#fw-nav-map{top:calc(112px + env(safe-area-inset-top,0px)) !important}}"; document.head.appendChild(st); }
  s.scene.add(buildOffice());
  var tr = s.root.querySelector(".fwtr"); if(tr && !s.root.querySelector("#fw-housebtn")){ var bt = h("button", "fwbtn", "\uD83C\uDFE0"); bt.id = "fw-housebtn"; bt.type = "button"; bt.setAttribute("aria-label", "Housing"); bt.addEventListener("click", function(){ if(!s.watch) housingPanel("mine"); }); tr.insertBefore(bt, tr.lastChild); }
  stream(); loadCatalog();
}
function frame(s, dt){
  if(!S || s !== S) return; streamT -= dt; catT -= dt;
  if(streamT <= 0){ streamT = 1; stream(); }
  if(officeNpc){ var nx = s.p.x - officeNpc.position.x, nz = s.p.z - officeNpc.position.z; if(!inside && nx*nx + nz*nz < 400) officeNpc.rotation.y = Math.atan2(nx, nz); }
  if(catT <= 0){ catT = 120; if(!inside && !document.getElementById("fw-panel")) loadCatalog(); }
}
function stop(){
  if(window.FWTravel && travelAbroad){ window.FWTravel.abroad = travelAbroad; travelAbroad = null; }
  clearPending(); officeNpc = null; DCFG = null; DECOR = {}; Object.keys(built).forEach(dropLot); if(inside){ disposeGroup(inside.group); } inside = null; S = null;
}
window.FWHousing = {version:"phase-16", start:start, frame:frame, stop:stop, interact:interact, onZone:onZone, onDecor:onDecor, places:places, onZoneNo:onZoneNo, isInside:function(){ return !!inside; }, insideType:function(){ return inside ? H.byId[inside.lot].type : null; }, exteriorPos:function(){ return inside ? H.byId[inside.lot].out : null; }, _interior:function(t, d){ return interior(t, d); }, _ext:function(t){ return ext(t); }, _merge:function(g){ return mergeStatic(g); }};
})();
