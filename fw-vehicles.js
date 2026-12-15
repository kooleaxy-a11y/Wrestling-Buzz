/* Free World vehicles (Phase 11): cars and aircraft that look like the real thing.
   - car(): real-world body shapes (hatchback, sedan, coupe, SUV, pickup, van, sports car, limousine) with glass, pillars, wheels with rims,
            lights, grilles, mirrors, door lines and type-specific details. Same size and handling as before, only the look changes.
   - plane3d(): proper aircraft (round fuselage, swept wings, tail, engines, windows) for the runway.
   - draw2D() / preview(): the same aircraft drawn from the side, used in the flight cinematic and the jet shop.
   If anything here fails, the game quietly falls back to the old simple models. */
(function(){
"use strict";
var T = null, mats = {};
var CAR_SCALE = 1.35;   /* how much bigger every car is drawn (and driven) than its real-world size. 1 = true size. Change this one number to taste. */
function P(c){ var k = "p"+c; return mats[k] || (mats[k] = new T.MeshPhongMaterial({color:c, shininess:85, specular:0x555555})); }
function D(c){ var k = "d"+c; return mats[k] || (mats[k] = new T.MeshLambertMaterial({color:c})); }
function B(c){ var k = "b"+c; return mats[k] || (mats[k] = new T.MeshBasicMaterial({color:c})); }
function PD(c){ var k = "pd"+c; return mats[k] || (mats[k] = new T.MeshPhongMaterial({color:c, shininess:60, specular:0x444444, side:T.DoubleSide})); }
function GL(){ return mats.gl || (mats.gl = new T.MeshPhongMaterial({color:0x0e1a28, shininess:150, specular:0xaabbcc})); }
function CR(){ return mats.cr || (mats.cr = new T.MeshPhongMaterial({color:0xd7dbe0, shininess:130, specular:0xffffff})); }
function bx(g, w, h, d, m, x, y, z){ var o = new T.Mesh(new T.BoxGeometry(w,h,d), m); o.position.set(x,y,z); g.add(o); return o; }
function cy(g, rt, rb, h, seg, m, x, y, z){ var o = new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg), m); o.position.set(x,y,z); g.add(o); return o; }
function extr(poly, depth, bev, m){
  var s = new T.Shape(); poly.forEach(function(p, i){ if(i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); });
  var d = Math.max(0.05, depth - 2*bev), geo = new T.ExtrudeGeometry(s, {depth:d, amount:d, bevelEnabled:bev > 0, bevelThickness:bev, bevelSize:bev*0.8, bevelSegments:2, steps:1});
  geo.translate(0, 0, -d/2); return new T.Mesh(geo, m);
}

/* ============================ CARS ============================ */
/* rf, rr: how far the windscreen and rear window lean back (in cabin heights); nose: how far the bonnet drops at the front; deck: how far the boot is below the shoulder line */
var CT = {
  "Hatchback":{rf:0.6, rr:0.14, nose:0.16, deck:0.03, roofDark:1, lip:1},
  "Sedan":{rf:0.95, rr:0.85, nose:0.17, deck:0.14, roofDark:1, led:1},
  "Van":{rf:0.42, rr:0.04, nose:0.42, deck:0, solid:1},
  "Coupe":{rf:1.1, rr:1.25, nose:0.22, deck:0.12, stripe:1, scoop:1, flare:1, led:1, ex:2, lip:1},
  "Pickup":{rf:0.72, rr:0.05, nose:0.1, deck:0, bed:1, roofDark:1, bar:1, lightbar:1, flare:1, scoop:1, ex:1},
  "SUV":{rf:0.78, rr:0.14, nose:0.13, deck:0, rails:1, roofDark:1, lightbar:1, flare:1, steps:1, led:1, ex:1},
  "Sports car":{rf:1.35, rr:1.4, nose:0.3, deck:0.1, sport:1, roofDark:1, stripe:1, scoop:1, flare:1, led:1, ex:4, lip:1},
  "Limousine":{rf:0.9, rr:0.7, nose:0.15, deck:0.1, limo:1, led:1, ornament:1},
  /* 2026 line-up: supercars and the new electric cars (no grille, a full-width light bar, flush aero wheels, glass roofs) */
  "Supercar":{rf:1.4, rr:1.45, nose:0.32, deck:0.1, sport:1, roofDark:1, stripe:1, scoop:1, flare:1, led:1, ex:4, lip:1},
  "Hypercar":{rf:1.6, rr:1.7, nose:0.36, deck:0.08, sport:1, roofDark:1, scoop:1, flare:1, led:1, ex:4, lip:1, wing:2, glassRoof:1},
  "Sports coupe":{rf:1.2, rr:1.3, nose:0.2, deck:0.1, roofDark:1, stripe:1, flare:1, led:1, ex:2, lip:1, wing:1},
  "Electric SUV":{rf:0.72, rr:0.12, nose:0.12, deck:0, rails:1, glassRoof:1, flare:1, led:1, ev:1, aero:1},
  "Electric Pickup":{rf:0.7, rr:0.05, nose:0.1, deck:0, bed:1, roofDark:1, flare:1, led:1, ev:1, aero:1, lightbar:1},
  "Electric Sedan":{rf:1.0, rr:0.9, nose:0.12, deck:0.12, glassRoof:1, led:1, ev:1, aero:1, lip:1}
};
function wheel(g, x, y, z, r, sgn, big, low, aero){
  var wd = 0.28, t = cy(g, r, r, wd, 20, D(0x0e0e11), x, y, z); t.rotation.x = Math.PI/2;
  var rim = cy(g, r*0.8, r*0.8, wd+0.02, 20, CR(), x, y, z); rim.rotation.x = Math.PI/2;
  var fz = z + sgn*(wd/2 + 0.025), dk = cy(g, r*0.7, r*0.7, 0.02, 20, D(big ? 0x16181d : 0x23262c), x, y, fz); dk.rotation.x = Math.PI/2;
  if(aero){ var cv = cy(g, r*0.76, r*0.76, 0.03, 20, D(0x2a2d33), x, y, fz + sgn*0.012); cv.rotation.x = Math.PI/2; if(low) return; for(var kb = 0; kb < 8; kb++){ var bl = bx(g, r*0.62, 0.05, 0.02, CR(), x, y, fz + sgn*0.03); bl.rotation.z = kb*Math.PI/4 + 0.25; } cy(g, 0.05, 0.05, 0.03, 8, CR(), x, y, fz + sgn*0.04).rotation.x = Math.PI/2; return; }
  if(low) return;
  for(var k5 = 0; k5 < 5; k5++){ var sp = bx(g, r*1.38, 0.07, 0.025, CR(), x, y, fz + sgn*0.016); sp.rotation.z = k5*Math.PI/5; }
  var hub = cy(g, 0.07, 0.07, 0.04, 10, CR(), x, y, fz + sgn*0.03); hub.rotation.x = Math.PI/2;
}
var GLOWTEX = null;
function glowTex(){ if(GLOWTEX) return GLOWTEX; var c = document.createElement("canvas"); c.width = c.height = 64; var x = c.getContext("2d"), gr = x.createRadialGradient(32,32,2,32,32,32); gr.addColorStop(0,"rgba(255,255,255,0.0)"); gr.addColorStop(0.55,"rgba(255,255,255,0.0)"); gr.addColorStop(0.8,"rgba(255,255,255,0.9)"); gr.addColorStop(1,"rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0,0,64,64); return GLOWTEX = new T.CanvasTexture(c); }
function lum(c){ return (0.3*((c>>16)&255) + 0.59*((c>>8)&255) + 0.11*(c&255))/255; }

function car(Tm, c, H){
  T = Tm; var low = !!(H && H.low), g = new T.Group(), L = c.len, W = c.wid, w = c.wheel, k = CT[c.type] || CT.Sedan, L2 = L/2;
  var yB = w*0.72, yT = w + c.bodyH - 0.1, cabH = c.cabinH*((k.solid || k.bed || k.rails) ? 1 : 0.88), yR = yT + cabH, yDeck = yT - k.deck, yNose = yT - k.nose, paint = P(c.color), dark = D(0x15151a);
  var xr = c.cabinX - c.cabinLen/2, xf = c.cabinX + c.cabinLen/2, rf = k.rf*cabH, rr = k.rr*cabH, trimP = k.roofDark ? P(0x0e0e12) : paint;
  if(c.cabinLen - rf - rr < c.cabinLen*0.28){ var sc = (c.cabinLen*0.72)/(rf+rr); rf *= sc; rr *= sc; }
  /* body and cabin */
  g.add(extr([[-L2,yB+0.1],[-L2,yDeck],[xr-0.15,yT],[xf+0.05,yT],[L2-0.35,yT-k.nose*0.7],[L2,yNose],[L2,yB+0.12],[L2-0.25,yB]], W, 0.1, paint));
  var cab = extr([[xr,yT-0.03],[xf,yT-0.03],[xf-rf,yR],[xr+rr,yR]], W*0.86, 0.05, k.solid ? paint : GL()); g.add(cab);
  var topLen = (xf-rf) - (xr+rr), topX = ((xf-rf) + (xr+rr))/2; bx(g, topLen+0.1, 0.07, W*0.84, k.glassRoof ? GL() : trimP, topX, yR-0.01, 0);
  function pillar(x1, y1, x2, y2){ var len = Math.sqrt((x2-x1)*(x2-x1)+(y2-y1)*(y2-y1)); [-1,1].forEach(function(s){ var p = bx(g, len, 0.07, 0.06, trimP, (x1+x2)/2, (y1+y2)/2, s*W*0.43); p.rotation.z = Math.atan2(y2-y1, x2-x1); }); }
  pillar(xf, yT, xf-rf, yR); pillar(xr, yT, xr+rr, yR);
  if(!k.solid) [-1,1].forEach(function(s){ bx(g, 0.1, cabH*0.98, 0.05, trimP, c.cabinX + (k.sport ? 0.05 : 0), yT + cabH/2, s*W*0.43); });
  if(k.limo) [-1,1].forEach(function(s){ bx(g, 0.1, cabH*0.98, 0.05, paint, c.cabinX + 1.5, yT + cabH/2, s*W*0.43); bx(g, 0.1, cabH*0.98, 0.05, paint, c.cabinX - 1.5, yT + cabH/2, s*W*0.43); });
  if(k.solid){   /* van: metal sides with a windscreen and cab windows */
    var ln = Math.sqrt(rf*rf + cabH*cabH), ws = bx(g, ln*0.96, 0.05, W*0.8, GL(), (xf + xf-rf)/2 + (cabH/ln)*0.03, (yT + yR)/2 + (rf/ln)*0.03, 0); ws.rotation.z = Math.atan2(cabH, -rf);
    bx(g, 1.15, cabH*0.4, W*0.88+0.05, GL(), xf-1.0, yT + cabH*0.6, 0); bx(g, 0.5, cabH*0.36, W*0.88+0.05, GL(), xr+0.7, yT + cabH*0.6, 0);
    [-1,1].forEach(function(s){ bx(g, 0.03, cabH*0.9, 0.02, dark, xf-1.9, yT + cabH*0.5, s*(W*0.43+0.02)); });
  }
  /* wheels, arches and underbody */
  var xs = L > 6 ? [L2-1.25, -L2+1.25] : [L2-1.0, -L2+1.0], big = !!(k.sport || k.rails || k.bed);
  xs.forEach(function(x){ [-1,1].forEach(function(s){ var a = cy(g, w*1.13, w*1.13, 0.03, 20, D(0x08080b), x, w+0.03, s*(W/2+0.012)); a.rotation.x = Math.PI/2; wheel(g, x, w, s*(W/2-0.08), w, s, big, low, k.aero); }); });
  bx(g, L*0.92, 0.12, W*0.84, D(0x0c0c10), 0, yB+0.06, 0);
  /* lights, grille, plates */
  var hy = yNose - 0.13 - (k.sport ? 0.02 : 0);
  [-1,1].forEach(function(s){ bx(g, 0.1, 0.15, 0.42, B(0xfff3b0), L2-0.02, hy, s*(W/2-0.36)); bx(g, 0.06, 0.05, 0.4, B(0xffffff), L2-0.01, hy-0.13, s*(W/2-0.36));
    bx(g, 0.1, 0.15, k.sport || k.limo ? 0.5 : 0.4, B(0xff2a2a), -L2+0.01, yDeck - 0.15, s*(W/2-0.34)); bx(g, 0.2, 0.1, 0.12, paint, xf-0.35, yT+0.12, s*(W/2+0.03)); });
  if(k.sport) bx(g, 0.08, 0.07, W-0.9, B(0xff2a2a), -L2+0.015, yDeck-0.1, 0);
  if(k.ev){ bx(g, 0.1, 0.07, W*0.62, dark, L2-0.01, yB+0.3, 0); bx(g, 0.08, 0.04, W-0.3, B(0xe8f6ff), L2-0.012, yNose-0.1, 0); }   /* electric: smooth nose and one long light bar */
  else { bx(g, 0.1, yNose - yB - 0.5, W*0.46, dark, L2-0.01, (yNose + yB + 0.25)/2, 0); bx(g, 0.1, 0.05, W*0.44, CR(), L2-0.005, yNose - 0.18, 0); }
  bx(g, 0.14, 0.2, W-0.2, dark, L2-0.08, yB+0.2, 0); bx(g, 0.14, 0.2, W-0.2, dark, -L2+0.08, yB+0.2, 0);
  bx(g, 0.03, 0.15, 0.48, B(0xf2f2f2), L2+0.005, yB+0.42, 0); bx(g, 0.03, 0.15, 0.48, B(0xf2f2f2), -L2-0.005, yB+0.5, 0);
  /* door lines and handles */
  var dl = yT - yB - 0.3, dm = (yT + yB + 0.3)/2, seams = k.limo ? [c.cabinX-1.5, c.cabinX, c.cabinX+1.5] : k.bed ? [c.cabinX-0.5, c.cabinX+0.55] : k.solid ? [xf-1.9] : [c.cabinX - c.cabinLen*0.32, c.cabinX + c.cabinLen*0.02];
  if(!low) seams.forEach(function(x){ [-1,1].forEach(function(s){ bx(g, 0.025, dl, 0.02, dark, x, dm, s*(W/2+0.01)); bx(g, 0.18, 0.04, 0.03, CR(), x+0.2, yT-0.1, s*(W/2+0.02)); }); });
  /* type specific details */
  if(k.sport){ bx(g, 0.6, 0.06, W*0.94, dark, -L2+0.45, yDeck+0.56, 0); [-1,1].forEach(function(s){ bx(g, 0.1, 0.5, 0.06, dark, -L2+0.45, yDeck+0.3, s*(W/2-0.4)); bx(g, 0.5, 0.2, 0.04, dark, -0.5, yB+0.38, s*(W/2+0.012)); }); bx(g, 0.35, 0.05, W*0.9, dark, L2-0.15, yB+0.1, 0); bx(g, 0.5, 0.1, W*0.8, dark, -L2+0.2, yB+0.12, 0); }
  if(k.wing){ var wy = yDeck + (k.wing > 1 ? 0.78 : 0.52); bx(g, 0.55, 0.05, W*0.96, dark, -L2+0.3, wy, 0); [-1,1].forEach(function(s){ bx(g, 0.1, wy-yDeck+0.05, 0.05, dark, -L2+0.3, (wy+yDeck)/2, s*(W/2-0.45)); bx(g, 0.62, 0.2, 0.03, paint, -L2+0.3, wy+0.04, s*W*0.48); }); if(k.wing > 1){ bx(g, 0.5, 0.04, W*0.9, dark, L2-0.05, yB+0.06, 0); bx(g, 0.4, 0.04, W*0.7, dark, -L2+0.4, yB+0.14, 0); } }
  if(k.rails) [-1,1].forEach(function(s){ bx(g, topLen*0.9, 0.05, 0.05, CR(), topX, yR+0.08, s*W*0.32); bx(g, 0.05, 0.06, 0.05, CR(), topX-topLen*0.4, yR+0.05, s*W*0.32); bx(g, 0.05, 0.06, 0.05, CR(), topX+topLen*0.4, yR+0.05, s*W*0.32); });
  if(k.limo) [-1,1].forEach(function(s){ bx(g, L*0.7, 0.04, 0.02, B(0xEDBA3E), -0.4, yT-0.28, s*(W/2+0.015)); });
  if(k.bed){ var bl = xr - 0.1 + L2; bx(g, bl-0.2, 0.06, W-0.3, D(0x1c1c22), -L2 + bl/2 + 0.1, yT+0.02, 0); bx(g, 0.06, 0.34, W-0.1, paint, -L2+0.05, yT+0.17, 0); [-1,1].forEach(function(s){ bx(g, bl, 0.3, 0.06, paint, -L2+bl/2, yT+0.15, s*(W/2-0.05)); }); }
  /* character line, side skirts, flares, LED lights, exhausts, stripes, scoops, bars and underglow */
  [-1,1].forEach(function(sd){ bx(g, L*0.72, 0.03, 0.02, D(0x0b0b0e), -0.1, yT-0.2, sd*(W/2+0.013)); bx(g, L*0.4, 0.09, 0.07, dark, 0, yB+0.08, sd*(W/2-0.01)); });
  if(!low){
    var hx0 = xf+0.05, hx1 = L2-0.35, hy0 = yT, hy1 = yT-k.nose*0.7, hl = Math.sqrt((hx1-hx0)*(hx1-hx0)+(hy1-hy0)*(hy1-hy0)), ha = Math.atan2(hy1-hy0, hx1-hx0), sc2 = lum(c.color) > 0.55 ? 0x15151a : 0xf2f2f2;
    function hoodY(x){ return hy0 + (hy1-hy0)*(x-hx0)/(hx1-hx0); }
    if(k.flare) xs.forEach(function(x){ [-1,1].forEach(function(sd){ bx(g, w*2.2, 0.09, 0.1, paint, x, w*2.08, sd*(W/2+0.014)); }); });
    if(k.led){ bx(g, 0.07, 0.04, W-0.55, B(0xcfe8ff), L2-0.012, hy+0.12, 0); bx(g, 0.07, 0.05, W-0.5, B(0xff2a2a), -L2+0.012, yDeck-0.02, 0); }
    if(k.lip){ bx(g, 0.3, 0.05, W-0.15, D(0x0b0b0e), L2-0.05, yB+0.02, 0); }
    if(k.stripe){ [-1,1].forEach(function(sd){ var h1 = bx(g, hl, 0.016, 0.15, D(sc2), (hx0+hx1)/2, (hy0+hy1)/2+0.015, sd*0.2); h1.rotation.z = ha; bx(g, topLen+0.1, 0.016, 0.15, D(sc2), topX, yR+0.032, sd*0.2);
      var tl = (xr-0.15) + L2, t1 = bx(g, tl, 0.016, 0.15, D(sc2), (xr-0.15-L2)/2, (yT+yDeck)/2+0.015, sd*0.2); t1.rotation.z = Math.atan2(yT-yDeck, tl); }); }
    if(k.scoop){ var sx = hx0 + (hx1-hx0)*0.45; bx(g, 0.62, 0.07, 0.42, dark, sx, hoodY(sx)+0.04, 0); bx(g, 0.05, 0.05, 0.36, B(0x050507), sx+0.3, hoodY(sx)+0.05, 0); }
    if(k.ex){ var n = k.ex, zs = n === 4 ? [-0.62,-0.34,0.34,0.62] : n === 2 ? [-0.4,0.4] : [W/2-0.35]; zs.forEach(function(zz){ var ex = cy(g, 0.075, 0.075, 0.34, 10, CR(), -L2-0.06, yB+0.17, zz); ex.rotation.z = Math.PI/2; cy(g, 0.05, 0.05, 0.36, 8, D(0x050507), -L2-0.07, yB+0.17, zz).rotation.z = Math.PI/2; }); }
    if(k.bar){ [-1,1].forEach(function(sd){ bx(g, 0.08, 0.55, 0.08, CR(), L2+0.1, yB+0.4, sd*(W/2-0.3)); }); bx(g, 0.08, 0.08, W-0.5, CR(), L2+0.1, yB+0.66, 0); bx(g, 0.08, 0.08, W-0.5, CR(), L2+0.1, yB+0.2, 0); }
    if(k.lightbar){ var lbx = topX + topLen*0.28; bx(g, 0.12, 0.08, W*0.66, dark, lbx, yR+0.12, 0); for(var li = 0; li < 5; li++) bx(g, 0.02, 0.05, 0.08, B(0xffffff), lbx+0.07, yR+0.12, (li-2)*W*0.13); }
    if(k.steps) [-1,1].forEach(function(sd){ bx(g, L*0.34, 0.06, 0.2, CR(), c.cabinX, yB+0.09, sd*(W/2+0.1)); });
    if(k.ornament){ bx(g, 0.12, 0.1, 0.05, CR(), L2-0.5, hoodY(L2-0.5)+0.07, 0); bx(g, 0.1, yNose - yB - 0.35, W*0.5, CR(), L2+0.005, (yNose + yB + 0.2)/2, 0); }
    var ug = new T.Mesh(new T.PlaneGeometry(L+1.0, W+1.0), new T.MeshBasicMaterial({map:glowTex(), color:c.color, transparent:true, opacity:0.7, blending:T.AdditiveBlending, depthWrite:false})); ug.rotation.x = -Math.PI/2; ug.position.y = 0.04; g.add(ug);
  }
  /* headlight beam used when driving at night (same as before) */
  if(H && H.beam){ var bm = new T.Mesh(new T.ConeGeometry(1.5, 8, 12, 1, true), H.beam()); bm.rotation.z = Math.PI/2; bm.position.set(L2 + 3.8, w + c.bodyH/2 - 0.1 + 0.1, 0); bm.visible = false; g.add(bm); g.userData.beam = bm; }
  if(!(H && H.noScale)) g.scale.setScalar(CAR_SCALE);
  return g;
}

/* ============================ AIRCRAFT ============================ */
/* shared look for every aircraft. L is length in metres, fr is fuselage radius as a fraction of L, span is wingspan as a fraction of L */
var SPEC = {
  light_jet:{name:"Buzz Light Jet", kind:"jet", L:14, fr:0.06, span:0.84, eng:"rear", tail:"T", sweep:0.16, c:["#e8e8ee","#E01B32"], feat:"Leather seats, quick regional hops", spd:"800 km/h"},
  mid_jet:{name:"Champion Midsize", kind:"jet", L:18, fr:0.062, span:0.82, eng:"rear", tail:"T", sweep:0.2, c:["#15151a","#EDBA3E"], feat:"Stand-up cabin, galley and a private lounge", spd:"870 km/h"},
  heavy_jet:{name:"Title Belt Heavy", kind:"jet", L:22, fr:0.064, span:0.8, eng:"rear", tail:"T", sweep:0.26, c:["#EDBA3E","#1d3b8a"], feat:"Master bedroom, shower and a full bar", spd:"920 km/h"},
  buzz_one:{name:"Buzz One Ultra", kind:"liner", L:26, fr:0.07, span:0.88, eng:"wing", tail:"conv", sweep:0.3, c:["#0b0b0f","#E01B32"], feat:"Airliner-size flying penthouse with a cinema", spd:"940 km/h"},
  buzz_air:{name:"Buzz Air", kind:"liner", L:34, fr:0.07, span:0.9, eng:"wing", tail:"conv", sweep:0.32, c:["#E01B32","#ffffff"]},
  royal_wings:{name:"Royal Wings", kind:"liner", L:38, fr:0.078, span:0.92, eng:"wing", tail:"conv", sweep:0.32, c:["#1d3b8a","#EDBA3E"], wide:1},
  skyline:{name:"Skyline Premier", kind:"liner", L:36, fr:0.074, span:0.9, eng:"wing", tail:"conv", sweep:0.33, c:["#2f86d6","#c9ccd3"], wide:1}
};
function hex(s){ return parseInt(s.slice(1), 16); }
function wingMesh(pts, thick, m){ var s = new T.Shape(); pts.forEach(function(p, i){ if(i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); });
  var geo = new T.ExtrudeGeometry(s, {depth:thick, amount:thick, bevelEnabled:false}); geo.rotateX(-Math.PI/2); return new T.Mesh(geo, m); }
function plane3d(Tm, id){
  T = Tm; var sp = SPEC[id] || SPEC.buzz_air, L = sp.L, r = sp.fr*L, g = new T.Group(), c1 = hex(sp.c[0]), c2 = hex(sp.c[1]), body = P(sp.kind === "jet" ? c1 : 0xf4f6f8), trim = P(sp.kind === "jet" ? c2 : c1), grey = PD(0x9aa3ad);
  var gearH = r*0.9 + 0.7, y0 = gearH + r;
  /* round fuselage */
  var prof = [[0.02,-0.5],[0.12,-0.46],[0.5,-0.36],[0.86,-0.25],[1,-0.1],[1,0.28],[0.9,0.38],[0.62,0.45],[0.3,0.49],[0.02,0.5]].map(function(p){ return new T.Vector2(p[0]*r, p[1]*L); });
  var fus = new T.Mesh(new T.LatheGeometry(prof, 16), body); fus.rotation.z = -Math.PI/2; fus.position.y = y0; g.add(fus);
  if(sp.kind === "liner"){ [-1,1].forEach(function(s){ var st = bx(g, L*0.7, r*0.16, 0.05, trim, -L*0.02, y0 - r*0.15, s*r*0.99); }); } else { [-1,1].forEach(function(s){ bx(g, L*0.6, r*0.12, 0.05, trim, -L*0.02, y0 - r*0.12, s*r*0.99); }); }
  /* windows and cockpit */
  var n = sp.kind === "jet" ? 7 : 22, i; for(i = 0; i < n; i++){ var wx = -L*0.26 + i*(L*0.5/(n-1)); [-1,1].forEach(function(s){ bx(g, r*0.18, r*0.2, 0.04, B(0x1d2a38), wx, y0 + r*0.18, s*r*0.97); }); }
  [-1,1].forEach(function(s){ bx(g, r*0.5, r*0.26, 0.04, B(0x1d2a38), L*0.41, y0 + r*0.3, s*r*0.78); });
  /* swept wings (low-mounted), with winglets */
  var span = sp.span*L/2, root = L*0.2, sw = sp.sweep*span, wp = [[L*0.06,0],[L*0.06 - sw - L*0.01, span],[L*0.06 - sw - L*0.06, span],[L*0.06 - root, 0]];
  [1,-1].forEach(function(s){ var w = wingMesh(wp, r*0.12, grey); w.position.set(0, y0 - r*0.5, 0); w.scale.z = s; if(s < 0) w.material = grey; g.add(w);
    var wl = bx(g, L*0.05, r*0.9, 0.04, trim, L*0.06 - sw - L*0.035, y0 - r*0.5 + r*0.45, s*span); wl.rotation.z = -0.25; });
  /* tail fin and tailplane */
  var tailX = -L*0.4, finH = r*(sp.tail === "T" ? 3.1 : 2.6), fs = new T.Shape(); fs.moveTo(tailX + L*0.1, 0); fs.lineTo(tailX - L*0.06 - finH*0.35, finH); fs.lineTo(tailX - L*0.1 - finH*0.35, finH); fs.lineTo(tailX - L*0.1, 0); fs.closePath();
  var fin = new T.Mesh(new T.ExtrudeGeometry(fs, {depth:0.12, amount:0.12, bevelEnabled:false}), trim); fin.position.set(0, y0 + r*0.5, -0.06); g.add(fin);
  var hpw = r*2.4, hp = [[tailX + L*0.05,0],[tailX - L*0.03 - hpw*0.3, hpw],[tailX - L*0.07 - hpw*0.3, hpw],[tailX - L*0.07,0]];
  var hy = sp.tail === "T" ? y0 + r*0.5 + finH : y0 + r*0.1;
  [1,-1].forEach(function(s){ var h = wingMesh(hp, r*0.08, grey); h.position.set(0, hy, 0); h.scale.z = s; g.add(h); });
  /* engines */
  var er = r*(sp.wide ? 0.62 : 0.5);
  if(sp.eng === "wing"){ [1,-1].forEach(function(s){ var ex = L*0.06 - sw*0.35 + L*0.03, ez = span*0.34; var e = cy(g, er, er*0.92, L*0.1, 14, P(0xdfe3e8), ex, y0 - r*0.5 - er*0.9, s*ez); e.rotation.z = Math.PI/2; var ic = cy(g, er*0.8, er*0.8, 0.1, 14, B(0x1d2a38), ex + L*0.05, y0 - r*0.5 - er*0.9, s*ez); ic.rotation.z = Math.PI/2; var rg = cy(g, er*1.02, er*1.02, L*0.015, 14, trim, ex + L*0.044, y0 - r*0.5 - er*0.9, s*ez); rg.rotation.z = Math.PI/2; }); }
  else { [1,-1].forEach(function(s){ var e = cy(g, er*0.95, er*0.8, L*0.13, 12, P(0xdfe3e8), -L*0.33, y0 + r*0.35, s*(r + er*0.95)); e.rotation.z = Math.PI/2; var ic = cy(g, er*0.72, er*0.72, 0.1, 12, B(0x1d2a38), -L*0.33 + L*0.065, y0 + r*0.35, s*(r + er*0.95)); ic.rotation.z = Math.PI/2;
      bx(g, L*0.07, er*0.5, 0.1, grey, -L*0.31, y0 + r*0.2, s*(r + er*0.35)); }); }
  /* landing gear */
  [[L*0.3,0],[-L*0.06,1],[-L*0.06,-1]].forEach(function(p, k){ var z = k === 0 ? 0 : p[1]*r*1.1, x = p[0]; cy(g, 0.06, 0.06, gearH, 6, D(0x3a3f4a), x, gearH/2 + 0.2, z); var wh = cy(g, 0.42, 0.42, 0.32, 12, D(0x111114), x, 0.42, z); wh.rotation.x = Math.PI/2; });
  return g;
}

/* ---------- the same aircraft drawn from the side (canvas) ---------- */
function rrect(x, a, b, c, d, r){ x.beginPath(); x.moveTo(a+r,b); x.arcTo(a+c,b,a+c,b+d,r); x.arcTo(a+c,b+d,a,b+d,r); x.arcTo(a,b+d,a,b,r); x.arcTo(a,b,a+c,b,r); x.closePath(); }
function draw2D(x, id, L, gear){
  var sp = SPEC[id] || SPEC.buzz_air, c1 = sp.c[0], c2 = sp.c[1], jet = sp.kind === "jet", fh = L*sp.fr*1.7, wide = !!sp.wide, i; x.save();
  var fy = fh*0.5;
  /* far wing and far engine (behind the body) */
  x.fillStyle = "#aab2bd"; x.beginPath(); x.moveTo(-L*0.02,fy*0.2); x.lineTo(-L*0.3,fy*1.5); x.lineTo(-L*0.22,fy*1.5); x.lineTo(L*0.1,fy*0.2); x.closePath(); x.fill();
  /* tail fin and tailplane */
  x.fillStyle = c1; x.beginPath(); x.moveTo(-L*0.36,-fy*0.5); x.lineTo(-L*0.47,-fh*(jet ? 2.7 : 2.3)); x.lineTo(-L*0.4,-fh*(jet ? 2.7 : 2.3)); x.lineTo(-L*0.24,-fy*0.5); x.closePath(); x.fill();
  x.fillStyle = c2; x.beginPath(); x.arc(-L*0.385,-fh*1.35,fh*0.28,0,7); x.fill(); x.fillStyle = c1; x.font = "800 "+Math.round(fh*0.4)+"px Anton, Impact, sans-serif"; x.textAlign = "center"; x.fillText("B", -L*0.385, -fh*1.22);
  x.fillStyle = "#b8c0ca"; x.beginPath(); x.moveTo(-L*0.46,jet ? -fh*2.55 : -fy*0.2); x.lineTo(-L*0.54,jet ? -fh*2.5 : -fy*0.05); x.lineTo(-L*0.4,jet ? -fh*2.5 : -fy*0.05); x.closePath(); x.fill();
  if(jet){ x.fillStyle = "#d4d9e0"; rrect(x,-L*0.46,-fh*0.1,L*0.2,fh*0.62,fh*0.28); x.fill(); x.fillStyle = "#2a2f3a"; x.beginPath(); x.arc(-L*0.26,fh*0.2,fh*0.2,0,7); x.fill(); }
  /* fuselage with shading */
  var gr = x.createLinearGradient(0,-fy,0,fy); gr.addColorStop(0, jet ? c1 : "#ffffff"); gr.addColorStop(0.55, jet ? c1 : "#e6eaf0"); gr.addColorStop(1, jet ? "#7a808c" : "#b4bcc8");
  x.fillStyle = gr; x.beginPath(); x.moveTo(-L*0.5,-fy*0.1); x.quadraticCurveTo(-L*0.46,-fy*0.9,-L*0.3,-fy); x.lineTo(L*0.28,-fy); x.bezierCurveTo(L*0.42,-fy,L*0.5,-fy*0.35,L*0.5,fy*0.1);
  x.bezierCurveTo(L*0.5,fy*0.6,L*0.4,fy,L*0.26,fy); x.lineTo(-L*0.28,fy*0.9); x.quadraticCurveTo(-L*0.45,fy*0.6,-L*0.5,-fy*0.1); x.closePath(); x.fill();
  /* livery: cheat line, belly and doors */
  x.fillStyle = c2; x.beginPath(); x.moveTo(L*0.46,fy*0.12); x.lineTo(-L*0.4,fy*0.32); x.lineTo(-L*0.42,fy*0.5); x.lineTo(L*0.45,fy*0.38); x.closePath(); x.fill();
  x.fillStyle = jet ? c2 : c1; x.beginPath(); x.moveTo(L*0.45,fy*0.4); x.lineTo(-L*0.4,fy*0.52); x.lineTo(-L*0.36,fy*0.9); x.lineTo(L*0.26,fy); x.bezierCurveTo(L*0.38,fy,L*0.46,fy*0.7,L*0.45,fy*0.4); x.closePath(); x.fill();
  x.strokeStyle = "rgba(0,0,0,.28)"; x.lineWidth = 1.2; [-0.18,0.2].forEach(function(u){ rrect(x, L*u, -fy*0.72, fh*0.26, fy*1.05, 3); x.stroke(); });
  /* cockpit and windows */
  x.fillStyle = "#16202c"; x.beginPath(); x.moveTo(L*0.37,-fy*0.82); x.lineTo(L*0.46,-fy*0.5); x.lineTo(L*0.44,-fy*0.22); x.lineTo(L*0.35,-fy*0.28); x.closePath(); x.fill();
  var wn = jet ? 7 : (wide ? 26 : 20), wr = fh*(jet ? 0.075 : 0.05); x.fillStyle = "#26384e"; for(i = 0; i < wn; i++){ var wx = -L*0.3 + i*(L*0.62/(wn-1)); if(jet){ rrect(x,wx-wr*1.3,-fy*0.5,wr*2.6,wr*3,wr); x.fill(); } else { x.beginPath(); x.arc(wx,-fy*0.42,wr,0,7); x.fill(); } }
  /* near wing, engine and gear */
  x.fillStyle = "#cfd5dd"; x.beginPath(); x.moveTo(L*0.1,fy*0.28); x.lineTo(-L*0.3,fy*(jet ? 2.2 : 2.7)); x.lineTo(-L*0.2,fy*(jet ? 2.2 : 2.7)); x.lineTo(L*0.16,fy*0.28); x.closePath(); x.fill();
  x.fillStyle = c1; x.beginPath(); x.moveTo(-L*0.3,fy*(jet ? 2.2 : 2.7)); x.lineTo(-L*0.33,fy*(jet ? 1.5 : 1.8)); x.lineTo(-L*0.28,fy*(jet ? 2.2 : 2.7)); x.closePath(); x.fill();
  if(!jet){ var ex = L*0.04, ey = fy*1.75, er = fh*(wide ? 0.34 : 0.28); x.fillStyle = "#dde1e7"; rrect(x, ex-L*0.07, ey-er, L*0.14, er*2, er*0.9); x.fill(); x.fillStyle = "#2a2f3a"; x.beginPath(); x.ellipse(ex+L*0.07, ey, er*0.35, er*0.9, 0, 0, 7); x.fill(); x.fillStyle = c2; x.fillRect(ex+L*0.045, ey-er, L*0.01, er*2); }
  if(gear){ x.fillStyle = "#15151a"; [[L*0.3,1],[-L*0.04,1.25]].forEach(function(p){ x.fillRect(p[0]-2,fy*0.9,4,fh*p[1]*0.7); x.beginPath(); x.arc(p[0],fy*0.9+fh*p[1]*0.7+fh*0.18,fh*0.2,0,7); x.fill(); }); }
  x.restore();
}
function preview(id, w, h){
  var cv = document.createElement("canvas"), d = Math.min(window.devicePixelRatio || 1, 2); cv.width = w*d; cv.height = h*d; cv.style.cssText = "width:"+w+"px;height:"+h+"px;display:block;border-radius:10px;max-width:100%";
  var x = cv.getContext("2d"); x.scale(d, d); var gr = x.createLinearGradient(0,0,0,h); gr.addColorStop(0,"#1a2740"); gr.addColorStop(1,"#0c1220"); x.fillStyle = gr; x.fillRect(0,0,w,h);
  x.fillStyle = "#2a2f3a"; x.fillRect(0,h*0.84,w,h); x.save(); x.translate(w/2, h*0.5); draw2D(x, id, Math.min(w*0.82, h*3.2), true); x.restore(); return cv;
}
window.FWVehicles = {scale:CAR_SCALE, car:car, plane3d:plane3d, draw2D:draw2D, preview:preview, spec:function(id){ return SPEC[id] || null; }};
})();
