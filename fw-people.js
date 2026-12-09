/* Free World characters (Phase 15): rounded bodies with knees and elbows, a proper walk and run, fighting moves and outfit pieces.
   Used by freeworld.js for you, other players, citizens and the arena wrestlers. If this file is missing the game uses the old block figures. */
(function(){
"use strict";
var T = null, G = {}, MT = {};
function geo(key, make){ return G[key] || (G[key] = make()); }
var WEAVE = null;
function weave(){   /* a fine cloth pattern shared by every shirt and pair of trousers: the flat colours stop looking like plastic */
  if(WEAVE) return WEAVE; var cv = document.createElement("canvas"); cv.width = cv.height = 64; var x = cv.getContext("2d"); x.fillStyle = "#f4f4f4"; x.fillRect(0, 0, 64, 64);
  for(var i = 0; i < 64; i += 4){ x.fillStyle = "rgba(0,0,0,0.07)"; x.fillRect(i, 0, 1, 64); x.fillStyle = "rgba(0,0,0,0.05)"; x.fillRect(0, i, 64, 1); }
  for(var n = 0; n < 160; n++){ x.fillStyle = "rgba(0,0,0," + (Math.random()*0.06) + ")"; x.fillRect(Math.random()*64, Math.random()*64, 1, 1); }
  WEAVE = new T.CanvasTexture(cv); WEAVE.wrapS = WEAVE.wrapT = T.RepeatWrapping; WEAVE.repeat.set(3, 3); return WEAVE;
}
function mat(Tm, c){ T = Tm; if(MT[c]) return MT[c]; var m = new T.MeshLambertMaterial({color:c, map:weave()}); m.userData.keep = true; return MT[c] = m; }
/* skin, hair and shoes catch the light a little */
function shiny(Tm, c, sh, sp){ T = Tm; var k = "s"+c+"_"+sh; if(MT[k]) return MT[k]; var m = new T.MeshPhongMaterial({color:c, shininess:sh, specular:sp}); m.userData.keep = true; return MT[k] = m; }
function mesh(parent, g, m, x, y, z){ var o = new T.Mesh(g, m); o.position.set(x||0, y||0, z||0); parent.add(o); return o; }
function lathe(key, pts, seg){ return geo(key+seg, function(){ return new T.LatheGeometry(pts.map(function(p){ return new T.Vector2(p[0], p[1]); }), seg); }); }
/* a rounded block, w x h x d, centred on x,y,z */
function soft(Tm, parent, w, h, d, m, x, y, z, seg){
  T = Tm; var o = mesh(parent, lathe("cap", [[0.001,-0.5],[0.3,-0.485],[0.45,-0.43],[0.5,-0.32],[0.5,0.32],[0.45,0.43],[0.3,0.485],[0.001,0.5]], seg||10), m, x, y, z);
  o.scale.set(w, h, d); return o;
}
function ball(parent, r, m, x, y, z, seg){ var s = seg || 10; var o = mesh(parent, geo("ball"+s, function(){ return new T.SphereGeometry(1, s, Math.max(6, s-2)); }), m, x, y, z); o.scale.set(r, r, r); return o; }
function shell(parent, key, seg, args, r, m, x, y, z){ var o = mesh(parent, geo(key+seg, function(){ return new T.SphereGeometry(1, seg, seg, args[0], args[1], args[2], args[3]); }), m, x, y, z); o.scale.set(r, r*1.08, r); return o; }
function box(parent, w, h, d, m, x, y, z){ var o = mesh(parent, geo("box", function(){ return new T.BoxGeometry(1,1,1); }), m, x, y, z); o.scale.set(w, h, d); return o; }

var maskCache = {};
function maskMat(c, trim){
  var k = c+"_"+trim; if(maskCache[k]) return maskCache[k];
  var cv = document.createElement("canvas"); cv.width = cv.height = 128; var x = cv.getContext("2d"), hx = function(v){ return "#"+("000000"+v.toString(16)).slice(-6); };
  x.fillStyle = hx(c); x.fillRect(0,0,128,128); x.fillStyle = hx(trim);
  [36,92].forEach(function(ex){ x.beginPath(); x.ellipse(ex,58,24,17,ex<64?0.3:-0.3,0,7); x.fill(); });
  x.beginPath(); x.moveTo(64,6); x.lineTo(76,44); x.lineTo(52,44); x.closePath(); x.fill();
  [36,92].forEach(function(ex){ x.fillStyle = "#fff"; x.beginPath(); x.ellipse(ex,59,13,9,0,0,7); x.fill(); x.fillStyle = "#111"; x.beginPath(); x.arc(ex,60,5,0,7); x.fill(); });
  x.fillStyle = hx(trim); x.beginPath(); x.ellipse(64,104,24,13,0,0,7); x.fill(); x.fillStyle = "#8a3a3a"; x.fillRect(52,101,24,6);
  var tx = new T.CanvasTexture(cv), m = new T.MeshLambertMaterial({map:tx}); m.userData.keep = true; return maskCache[k] = m;
}

/* head centred on x,y,z inside parent. o: skin, hair, hairStyle (short, afro, long, pony, bald), cap, mask, shades, headband */
function head(Tm, parent, o, faceMat, y, seg){
  T = Tm; seg = seg || 14; var g = new T.Group(); g.position.set(0, y, 0); parent.add(g);
  var R = 0.31, skin = shiny(T, o.mask != null ? o.mask : o.skin, 22, 0x2a2420), hair = shiny(T, o.hair, 45, 0x444444), st = o.hairStyle || "short";
  shell(g, "head", seg, [0, Math.PI*2, 0, Math.PI], R, skin, 0, 0, 0);
  if(faceMat){ var fm = o.mask != null ? maskMat(o.mask, o.maskTrim != null ? o.maskTrim : 0xEDBA3E) : faceMat(o.skin, o.hair); if(fm.userData) fm.userData.keep = true;
    shell(g, "face", seg, [Math.PI/2 - 0.95, 1.9, 0.78, 1.6], R*1.008, fm, 0, 0, 0); }
  if(o.mask == null){
    [-1,1].forEach(function(s){ ball(g, 0.065, skin, s*0.31, -0.01, 0, 8); });
    if(st !== "bald"){
      shell(g, "hairtop", seg, [0, Math.PI*2, 0, 0.82], R*1.07, hair, 0, 0.004, -0.004);
      shell(g, "hairback", seg, [Math.PI*0.95, Math.PI*1.1, 0.4, 1.55], R*1.055, hair, 0, 0, -0.004);
      if(st === "afro") ball(g, 0.36, hair, 0, 0.2, -0.09, seg);
      if(st === "long") soft(T, g, 0.6, 0.62, 0.24, hair, 0, -0.17, -0.22, seg);
      if(st === "pony"){ ball(g, 0.13, hair, 0, 0.12, -0.34, 8); soft(T, g, 0.14, 0.44, 0.14, hair, 0, -0.1, -0.4, 8); }
    }
    if(o.cap != null){ var cm = mat(T, o.cap); shell(g, "captop", seg, [0, Math.PI*2, 0, 1.05], R*1.13, cm, 0, 0.02, 0); box(g, 0.4, 0.04, 0.24, cm, 0, 0.19, 0.38); }
  }
  if(o.shades){ var dk = mat(T, 0x0b0b10); [-1,1].forEach(function(s){ box(g, 0.2, 0.11, 0.05, dk, s*0.125, 0.03, 0.305); box(g, 0.03, 0.03, 0.3, dk, s*0.3, 0.05, 0.16); }); box(g, 0.08, 0.03, 0.04, dk, 0, 0.06, 0.31); }
  if(o.headband != null){ var hb = mesh(g, geo("band", function(){ return new T.CylinderGeometry(1,1,1,16,1,true); }), mat(T, o.headband), 0, 0.15, 0); hb.scale.set(R*1.04, 0.075, R*1.04); }
  return g;
}

var MOVES = {punch:0.42, kick:0.62, flex:1.6, cheer:1.4};
function ease(u){ return u*u*(3 - 2*u); }
/* a quick strike shape: pull back, snap out, return */
function strike(u){ return u < 0.3 ? 0 : u < 0.55 ? ease((u-0.3)/0.25) : 1 - ease((u-0.55)/0.45); }

/* o: name, skin, shirt, pants, shoes, hair, hairStyle, jacket, cap, mask, maskTrim, shades, headband, belt, cape, robe, stripe, skirt
   env: faceMat(skin,hair), label(text,scale); o.lite = simpler model for citizens */
function build(Tm, o, env){
  T = Tm; o = Object.assign({}, o||{}); var seg = o.lite ? 8 : 14;
  o.skin = o.skin || 0xe0ac82; o.shirt = o.shirt != null ? o.shirt : 0xE01B32; o.pants = o.pants != null ? o.pants : 0x22232b; o.shoes = o.shoes != null ? o.shoes : 0xf2f2f2; o.hair = o.hair != null ? o.hair : 0x1a1410;
  var g = new T.Group(), body = new T.Group(); g.add(body);
  var skin = shiny(T, o.skin, 22, 0x2a2420), top = mat(T, o.jacket != null ? o.jacket : o.shirt), shirt = mat(T, o.shirt), pants = mat(T, o.pants), shoes = shiny(T, o.shoes, 70, 0x666666), full = !o.lite;

  var torso = new T.Group(); torso.position.y = 1.0; body.add(torso);
  var tm = mesh(torso, lathe("torso", [[0.001,0],[0.27,0.01],[0.3,0.12],[0.285,0.3],[0.36,0.6],[0.385,0.74],[0.33,0.87],[0.16,0.94],[0.001,0.96]], o.lite ? 8 : 16), top, 0, -0.02, 0); tm.scale.set(1, 1, 0.64);
  if(o.jacket != null && !o.lite){ soft(T, torso, 0.2, 0.7, 0.08, shirt, 0, 0.45, 0.215, 8); }       /* shirt showing under an open jacket */
  soft(T, body, 0.58, 0.34, 0.4, pants, 0, 1.0, 0, seg);
  if(full){
    var dk = mat(T, 0x15151a), tm2 = o.jacket != null ? top : shirt;
    mesh(torso, geo("collar", function(){ return new T.CylinderGeometry(0.17, 0.2, 0.09, 14); }), tm2, 0, 0.93, 0).scale.z = 0.8;          /* collar */
    if(o.jacket != null){ box(torso, 0.018, 0.7, 0.03, mat(T, 0x2a2a30), 0, 0.46, 0.255); [-1,1].forEach(function(s2){ var lp = box(torso, 0.07, 0.42, 0.03, top, s2*0.1, 0.7, 0.248); lp.rotation.z = -s2*0.28; box(torso, 0.1, 0.12, 0.03, mat(T, 0x2a2a30), s2*0.23, 0.22, 0.235); }); }   /* zip, lapels, pockets */
    if(o.belt == null && o.skirt == null){ var bt = mesh(body, geo("beltband", function(){ return new T.CylinderGeometry(1, 1, 1, 18, 1, true); }), dk, 0, 1.12, 0); bt.scale.set(0.305, 0.05, 0.21); box(body, 0.07, 0.05, 0.02, mat(T, 0xc9a24a), 0, 1.12, 0.215); }   /* belt */
  }
  mesh(torso, geo("neck", function(){ return new T.CylinderGeometry(0.1,0.115,0.22,10); }), skin, 0, 1.0, 0);
  var hg = head(T, torso, o, env && env.faceMat, 1.25, seg);

  var shLum = (0.3*((o.shoes>>16)&255) + 0.59*((o.shoes>>8)&255) + 0.11*(o.shoes&255))/255, soleMat = mat(T, shLum > 0.7 ? 0xbcbcc6 : 0xf2f2f6);
  /* a proper trainer: rounded upper, domed toe, heel, tongue and a thicker sole that curls up at the toe */
  function sneaker(kn, m, sole, detail, sg){
    var u = ball(kn, 1, m, 0, -0.405, 0.06, sg); u.scale.set(0.125, 0.095, 0.25);
    var tc = ball(kn, 1, m, 0, -0.43, 0.2, sg); tc.scale.set(0.118, 0.072, 0.15);
    var so = ball(kn, 1, sole, 0, -0.5, 0.08, sg); so.scale.set(0.132, 0.036, 0.29);
    if(detail){ var hl = ball(kn, 1, m, 0, -0.4, -0.065, sg); hl.scale.set(0.108, 0.1, 0.1); var tg = ball(kn, 1, mat(T, 0xffffff), 0, -0.352, 0.125, sg); tg.scale.set(0.062, 0.03, 0.1);
      var tb = ball(kn, 1, sole, 0, -0.485, 0.225, sg); tb.scale.set(0.118, 0.04, 0.12); var sd = ball(kn, 1, mat(T, 0xE01B32), 0, -0.42, 0.04, sg); sd.scale.set(0.128, 0.022, 0.12); }
  }
  function arm(s){
    var sh = new T.Group(); sh.position.set(s*0.44, 0.79, 0); torso.add(sh);
    ball(sh, 0.135, top, 0, -0.01, 0, seg); soft(T, sh, 0.22, 0.46, 0.23, top, 0, -0.2, 0, seg);
    var el = new T.Group(); el.position.y = -0.41; sh.add(el);
    var sleeve = o.jacket != null || o.stripe != null ? top : skin;
    soft(T, el, 0.18, 0.44, 0.19, sleeve, 0, -0.18, 0, seg); var hand = ball(el, 0.105, o.gloves != null ? mat(T, o.gloves) : skin, 0, -0.43, 0, seg); hand.scale.set(0.105, 0.12, 0.09); if(full){ ball(el, 0.045, o.gloves != null ? mat(T, o.gloves) : skin, s*-0.085, -0.4, 0.045, 6); if(s < 0) box(el, 0.2, 0.05, 0.2, mat(T, 0x15151a), 0, -0.34, 0); }
    if(o.stripe != null){ box(sh, 0.035, 0.42, 0.06, mat(T, o.stripe), s*0.11, -0.2, 0); box(el, 0.035, 0.36, 0.06, mat(T, o.stripe), s*0.09, -0.18, 0); }
    return {sh:sh, el:el};
  }
  function leg(s){
    var hp = new T.Group(); hp.position.set(s*0.17, 0.98, 0); body.add(hp);
    soft(T, hp, 0.29, 0.54, 0.31, pants, 0, -0.23, 0, seg);
    var kn = new T.Group(); kn.position.y = -0.46; hp.add(kn);
    soft(T, kn, 0.23, 0.52, 0.25, o.skirt != null ? skin : pants, 0, -0.21, 0, seg); sneaker(kn, shoes, soleMat, full, seg);
    if(o.stripe != null){ box(hp, 0.035, 0.46, 0.06, mat(T, o.stripe), s*0.145, -0.22, 0); box(kn, 0.035, 0.4, 0.06, mat(T, o.stripe), s*0.115, -0.2, 0); }
    return {hp:hp, kn:kn};
  }
  var aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1), cape = null;
  if(o.skirt != null) mesh(body, geo("skirt", function(){ return new T.CylinderGeometry(0.28,0.44,0.5,12); }), mat(T, o.skirt), 0, 0.82, 0);
  if(o.robe != null){ var rb = mesh(body, geo("robe", function(){ return new T.CylinderGeometry(0.33,0.5,0.8,14,1,true, 0.45, Math.PI*2-0.9); }), new T.MeshLambertMaterial({color:o.robe, side:T.DoubleSide}), 0, 0.68, 0); rb.scale.z = 0.75; }
  if(o.belt != null){ var gold = mat(T, o.belt); var bd = mesh(body, geo("beltband", function(){ return new T.CylinderGeometry(1,1,1,18,1,true); }), mat(T, 0x111116), 0, 1.08, 0); bd.scale.set(0.325, 0.12, 0.225);
    var pl = ball(body, 0.15, gold, 0, 1.08, 0.215, 12); pl.scale.set(0.19, 0.14, 0.05); ball(body, 0.05, mat(T, 0xE01B32), 0, 1.08, 0.26, 8); }
  if(o.cape != null){ cape = new T.Group(); cape.position.set(0, 0.86, -0.27); torso.add(cape);
    var cg = geo("cape", function(){ var p = new T.PlaneGeometry(0.86, 1.5, 1, 1); p.translate(0, -0.75, 0); return p; }); mesh(cape, cg, new T.MeshLambertMaterial({color:o.cape, side:T.DoubleSide})); }
  if(env && env.label && o.name !== null){ var lbl = env.label(o.name || "Manager", 3.0); lbl.position.set(0, 3.4, 0); g.add(lbl); }

  var t = Math.random()*6, idle = Math.random()*10, wave = 0, move = null, moveT = 0, side = 1, amp = 0, runK = 0, seated = false;
  g.userData.sit = function(v){ seated = !!v; };
  g.userData.update = function(dt, speed, running){
    var moving = speed > 0.4; idle += dt;
    amp += ((moving ? (running ? 1 : 0.6) : 0) - amp) * Math.min(1, dt*9); runK += ((moving && running ? 1 : 0) - runK) * Math.min(1, dt*7);
    t += dt*(moving ? (running ? 12 : 4 + Math.min(4.5, speed*1.25)) : 0);
    var s = Math.sin(t), c = Math.cos(t), br = Math.sin(idle*1.8);
    lL.hp.rotation.set(s*amp, 0, 0); lR.hp.rotation.set(-s*amp, 0, 0);
    lL.kn.rotation.x = Math.max(0, -c)*amp*(1.1 + runK*0.7) + amp*0.08; lR.kn.rotation.x = Math.max(0, c)*amp*(1.1 + runK*0.7) + amp*0.08;
    aL.sh.rotation.set(-s*amp*0.85, 0, -0.08 - br*0.012); aR.sh.rotation.set(s*amp*0.85, 0, 0.08 + br*0.012);
    var bend = -(0.18 + runK*1.15); aL.el.rotation.set(bend - Math.max(0, s)*amp*0.35, 0, 0); aR.el.rotation.set(bend - Math.max(0, -s)*amp*0.35, 0, 0);
    torso.rotation.set(runK*0.24 + amp*0.04, s*amp*0.09, 0); torso.scale.z = 1 + (moving ? 0 : br*0.012);
    hg.rotation.set(-runK*0.15, moving ? 0 : Math.sin(idle*0.45)*0.28*Math.max(0, Math.sin(idle*0.13)), 0);
    body.position.y = moving ? Math.abs(c)*amp*(0.05 + runK*0.07) - 0.02 : br*0.006; body.rotation.set(0, 0, 0);
    if(wave > 0){ wave -= dt; aR.sh.rotation.set(0, 0, 2.5); aR.el.rotation.set(0, 0, 0.35 + Math.sin(idle*11)*0.55); }
    if(move){
      moveT += dt; var u = Math.min(1, moveT/MOVES[move]), k = strike(u), hold = u < 0.2 ? ease(u/0.2) : u > 0.8 ? ease((1-u)/0.2) : 1;
      if(move === "punch"){
        var A = side > 0 ? aR : aL, B = side > 0 ? aL : aR;
        A.sh.rotation.set(-0.35 - k*1.2, 0, side*0.1); A.el.rotation.set(-2.0*(1-k)*hold, 0, 0);
        B.sh.rotation.set(-0.6*hold, 0, -side*0.2); B.el.rotation.set(-1.9*hold, 0, 0);
        torso.rotation.y = -side*(k*0.45 - (1-k)*0.2*hold); torso.rotation.x = 0.1*hold;
      } else if(move === "kick"){
        lR.hp.rotation.x = -0.7*hold - k*0.95; lR.kn.rotation.x = 1.5*hold*(1-k);
        lL.hp.rotation.x = 0.1*hold; lL.kn.rotation.x = 0.15*hold; torso.rotation.x = -0.35*hold;
        aL.sh.rotation.set(-0.5*hold, 0, -0.7*hold); aR.sh.rotation.set(0.5*hold, 0, 0.7*hold);
      } else if(move === "flex"){
        var p = 1 + Math.sin(moveT*9)*0.04;
        aL.sh.rotation.set(0, 0, -1.55*hold); aR.sh.rotation.set(0, 0, 1.55*hold); aL.el.rotation.set(0, 0, -1.9*hold*p); aR.el.rotation.set(0, 0, 1.9*hold*p);
        torso.rotation.x = -0.1*hold; lL.hp.rotation.z = -0.14*hold; lR.hp.rotation.z = 0.14*hold;
      } else {
        aL.sh.rotation.set(0, 0, -2.7*hold); aR.sh.rotation.set(0, 0, 2.7*hold); aL.el.rotation.set(0, 0, 0.25*hold); aR.el.rotation.set(0, 0, -0.25*hold);
        body.position.y = Math.abs(Math.sin(u*Math.PI*3))*0.28*hold;
      }
      if(u >= 1) move = null;
    }
    if(seated){ lL.hp.rotation.set(-1.5, 0, 0); lR.hp.rotation.set(-1.5, 0, 0); lL.kn.rotation.x = lR.kn.rotation.x = 1.4; body.position.y = -0.19; torso.rotation.x = -0.06;
      if(wave <= 0){ aL.sh.rotation.set(-0.5, 0, -0.08); aR.sh.rotation.set(-0.5, 0, 0.08); aL.el.rotation.set(-0.7, 0, 0); aR.el.rotation.set(-0.7, 0, 0); } }
    if(cape) cape.rotation.x = 0.1 + amp*0.75 + Math.sin(idle*(moving ? 9 : 1.6))*(moving ? 0.1 : 0.025);
  };
  g.userData.wave = function(){ wave = 2; g.userData.waved = Date.now(); };
  /* returns the moment (seconds from now) the blow lands, or null if still busy */
  g.userData.move = function(name){ if(!MOVES[name] || (move && moveT < MOVES[move]*0.7)) return null; if(name === "punch") side = -side; move = name; moveT = 0; wave = 0; return MOVES[name]*0.5; };
  return g;
}
window.FWPeople = {build:build, head:head, soft:soft, mat:mat, MOVES:MOVES};
})();
