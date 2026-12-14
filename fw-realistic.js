/* WRESTLING BUZZ FREE WORLD, Phase 14: realistic buildings.
   One shared kit that every building in the game (Buzz City, the towns, and every country) is built from:
   - real wall textures drawn in code (brick, stone, stucco, sand render, concrete panels, tiles, office ribbon windows, glass curtain walls, corrugated metal, shop fronts)
     with window frames, sills, lintels, shutters, blinds, curtains, reflections and weathering
   - lit windows at night (each window is lit or dark on its own, nothing is a flat blue strip any more)
   - roofs: membrane with parapets, plant, water tanks and aerials; clay tile and slate pitched roofs with chimneys
   - cornices, plinths, entrances, canopies, shop awnings, setback towers, columns and pediments
   Everything is merged into a handful of meshes per scene, so it stays fast on phones.
   No file is loaded from outside: all pictures are drawn on a canvas. Nothing here changes how the game plays. */
(function(){
"use strict";
var T = null, LOW = false, TEXS = {}, MATS = {}, LIT = [], NIGHT = 0;
var FLR = 3.6, TW = 12.8, TH = 14.4, SHOPW = 6.4, SHOPH = 4.2;     /* one wall texture covers 4 bays x 4 floors: 12.8 m by 14.4 m */

/* ---------- small helpers ---------- */
function rng(seed){ var a = seed >>> 0; return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function clamp(v){ return v < 0 ? 0 : v > 255 ? 255 : v; }
function rgb(c){ return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
function hex(r, g, b){ return (clamp(Math.round(r)) << 16) | (clamp(Math.round(g)) << 8) | clamp(Math.round(b)); }
function mix(a, b, t){ var p = rgb(a), q = rgb(b); return hex(p[0] + (q[0]-p[0])*t, p[1] + (q[1]-p[1])*t, p[2] + (q[2]-p[2])*t); }
function mute(c, k){ var p = rgb(c), l = p[0]*0.3 + p[1]*0.59 + p[2]*0.11; k = k == null ? 0.5 : k; return hex(p[0] + (l-p[0])*k, p[1] + (l-p[1])*k, p[2] + (l-p[2])*k); }
function shade(c, f){ var p = rgb(c); return hex(p[0]*f, p[1]*f, p[2]*f); }
function c3(c){ var p = rgb(c); return [p[0]/255, p[1]/255, p[2]/255]; }
function cv(w, h){ var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function grain(x, w, h, amt, seed){ var R = rng(seed), im, d, i, n; try{ im = x.getImageData(0, 0, w, h); }catch(e){ return; } d = im.data; for(i = 0; i < d.length; i += 4){ n = (R() - 0.5)*amt; d[i] += n; d[i+1] += n; d[i+2] += n; } x.putImageData(im, 0, 0); }
function tex(c){ var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = LOW ? 1 : 4; return t; }
function seedOf(s){ var h = 7, i; for(i = 0; i < s.length; i++) h = (h*31 + s.charCodeAt(i)) | 0; return h; }

/* ---------- window drawing (one picture for daylight, one for the lights at night) ---------- */
var WARM = ["#ffdf9a", "#ffe8b8", "#ffd078", "#fff0d2", "#ffc878", "#e9f3ff"];
function win(x, ex, px, py, pw, ph, R, o){
  var lit = R() < (o.lit == null ? 0.42 : o.lit), r = R(), fx = px + 2, fy = py + 2, fw = pw - 4, fh = ph - 4, s = (R() - 0.5)*26, gr, fr = o.frame || "#f2eee6";
  x.fillStyle = "rgba(0,0,0,0.30)"; x.fillRect(px - 2, py - 2, pw + 4, ph + 4);                 /* shadow of the recess */
  x.fillStyle = fr; x.fillRect(px - 1, py - 1, pw + 2, ph + 2);
  gr = x.createLinearGradient(0, fy, 0, fy + fh); gr.addColorStop(0, "rgb(" + ((168 + s)|0) + "," + ((198 + s)|0) + "," + ((222 + s)|0) + ")"); gr.addColorStop(1, "rgb(" + ((58 + s)|0) + "," + ((84 + s)|0) + "," + ((104 + s)|0) + ")");
  x.fillStyle = gr; x.fillRect(fx, fy, fw, fh);
  x.fillStyle = "rgba(255,255,255,0.13)"; x.beginPath(); x.moveTo(fx, fy + fh*0.72); x.lineTo(fx + fw*0.5, fy); x.lineTo(fx + fw*0.82, fy); x.lineTo(fx, fy + fh); x.closePath(); x.fill();   /* sky reflection */
  if(r < 0.22){ x.fillStyle = "rgba(232,226,210,0.88)"; x.fillRect(fx, fy, fw, fh*(0.25 + R()*0.5)); }                         /* blind half down */
  else if(r < 0.34){ x.fillStyle = "rgba(150,64,64,0.55)"; x.fillRect(fx, fy, fw*0.28, fh); x.fillRect(fx + fw*0.72, fy, fw*0.28, fh); }  /* curtains */
  x.fillStyle = fr; x.fillRect(fx + fw/2 - 1, fy, 2, fh); x.fillRect(fx, fy + fh*0.38, fw, 2);                             /* mullion and transom */
  x.fillStyle = o.sill || "rgba(255,255,255,0.75)"; x.fillRect(px - 3, py + ph, pw + 6, 3); x.fillStyle = "rgba(0,0,0,0.28)"; x.fillRect(px - 3, py + ph + 3, pw + 6, 2);
  if(o.lintel){ x.fillStyle = o.sill || fr; x.fillRect(px - 4, py - 6, pw + 8, 5); x.fillStyle = "rgba(0,0,0,0.22)"; x.fillRect(px - 4, py - 1, pw + 8, 2); }
  if(R() < 0.5){ x.fillStyle = "rgba(50,38,28,0.08)"; x.fillRect(px + pw*0.08, py + ph + 5, pw*0.16, ph*0.4); }                /* rain streak */
  if(ex && lit){ ex.fillStyle = WARM[(R()*WARM.length)|0]; ex.fillRect(fx, fy, fw, fh); ex.fillStyle = "#000"; ex.fillRect(fx + fw/2 - 1, fy, 2, fh); ex.fillRect(fx, fy + fh*0.38, fw, 2);
    if(r < 0.22){ ex.fillStyle = "rgba(0,0,0,0.4)"; ex.fillRect(fx, fy, fw, fh*0.4); } }
}
var PUN = {
  concrete:{wall:"#c4c2bb", panel:true, frame:"#2b2f36", sill:"#9a9890", ww:0.62, wh:0.5, wy:0.24, lit:0.4},
  brick:   {wall:"#b8694f", brick:true, frame:"#f3ece0", sill:"rgba(240,232,216,0.95)", ww:0.46, wh:0.58, wy:0.2, lit:0.45, lintel:true},
  stucco:  {wall:"#f1e8d8", frame:"#fdfbf5", sill:"rgba(255,255,255,0.9)", ww:0.46, wh:0.56, wy:0.2, shutters:true, lit:0.4},
  stone:   {wall:"#d8d0bd", course:true, frame:"#8f8777", sill:"rgba(160,152,134,0.95)", ww:0.40, wh:0.62, wy:0.18, lintel:true, lit:0.45},
  sand:    {wall:"#ead9b0", frame:"#fff8e4", sill:"rgba(255,248,228,0.9)", ww:0.36, wh:0.46, wy:0.26, lintel:true, lit:0.4},
  tile:    {wall:"#dcdbd5", grid:true, frame:"#454a52", sill:"#a8a8a2", ww:0.60, wh:0.46, wy:0.28, lit:0.5}
};
function wallTex(style){
  if(TEXS[style]) return TEXS[style];
  var S = LOW ? 256 : 512, ES = 256, c = cv(S, S), x = c.getContext("2d"), ec = cv(ES, ES), ex = ec.getContext("2d"), R = rng(seedOf(style)), cw = S/4, ch = S/4, i, j, p = PUN[style], k, px, py, pw, ph;
  ex.fillStyle = "#000"; ex.fillRect(0, 0, ES, ES); ex.scale(ES/S, ES/S);
  if(p){
    x.fillStyle = p.wall; x.fillRect(0, 0, S, S);
    if(p.brick){ for(j = 0; j < S; j += 6){ for(i = -(j/6 % 2)*7; i < S; i += 14){ x.fillStyle = "rgba(" + (R() < 0.5 ? "70,25,10" : "255,225,200") + "," + (R()*0.16).toFixed(2) + ")"; x.fillRect(i + 1, j + 1, 12, 4); } x.fillStyle = "rgba(235,225,205,0.35)"; x.fillRect(0, j + 5, S, 1); } }
    if(p.panel){ x.fillStyle = "rgba(0,0,0,0.13)"; for(i = 0; i < S; i += S/8){ x.fillRect(i, 0, 2, S); x.fillRect(0, i, S, 2); } }
    if(p.course){ for(j = 0; j < S; j += S/16){ x.fillStyle = "rgba(0,0,0,0.12)"; x.fillRect(0, j, S, 2); for(i = (j/(S/16) % 2)*S/10; i < S; i += S/5){ x.fillRect(i, j, 2, S/16); } } }
    if(p.grid){ x.fillStyle = "rgba(0,0,0,0.09)"; for(i = 0; i < S; i += 8){ x.fillRect(i, 0, 1, S); x.fillRect(0, i, S, 1); } }
    for(j = 0; j < 4; j++){
      x.fillStyle = "rgba(0,0,0,0.10)"; x.fillRect(0, j*ch + ch - 3, S, 3); x.fillStyle = "rgba(255,255,255,0.10)"; x.fillRect(0, j*ch + ch - 6, S, 3);   /* floor slab edge */
      for(i = 0; i < 4; i++){ pw = cw*p.ww; ph = ch*p.wh; px = i*cw + (cw - pw)/2; py = j*ch + ch*p.wy;
        if(p.shutters){ k = ["#5f7a6a", "#6a7f96", "#8a6a5a", "#4f6a56"][(R()*4)|0]; x.fillStyle = k; x.fillRect(px - pw*0.34, py, pw*0.3, ph); x.fillRect(px + pw*1.04, py, pw*0.3, ph); x.fillStyle = "rgba(0,0,0,0.18)"; for(k = 0; k < ph; k += 5){ x.fillRect(px - pw*0.34, py + k, pw*0.3, 1); x.fillRect(px + pw*1.04, py + k, pw*0.3, 1); } }
        win(x, ex, px, py, pw, ph, R, p); } }
    grain(x, S, S, 16, seedOf(style) + 3);
  } else if(style === "glass"){
    var sky = x.createLinearGradient(0, 0, 0, S); sky.addColorStop(0, "#a9c7de"); sky.addColorStop(0.5, "#7799b2"); sky.addColorStop(1, "#3f5c74"); x.fillStyle = sky; x.fillRect(0, 0, S, S);
    for(j = 0; j < 4; j++) for(i = 0; i < 8; i++){ pw = cw/2; px = i*pw; py = j*ch; var vh = ch*0.78, lv = (R() - 0.5);
      x.fillStyle = lv > 0 ? "rgba(255,255,255," + (lv*0.30).toFixed(2) + ")" : "rgba(0,18,40," + (-lv*0.34).toFixed(2) + ")"; x.fillRect(px, py, pw, vh);
      x.fillStyle = "rgba(255,255,255,0.10)"; x.beginPath(); x.moveTo(px, py + vh); x.lineTo(px + pw*0.6, py); x.lineTo(px + pw, py); x.lineTo(px + pw*0.3, py + vh); x.closePath(); x.fill();
      x.fillStyle = "#26323d"; x.fillRect(px, py + vh, pw, ch - vh);                                                               /* spandrel panel */
      x.fillStyle = "rgba(160,190,210,0.18)"; x.fillRect(px, py + vh, pw, 3);
      x.fillStyle = "#1c242c"; x.fillRect(px, py, 3, ch); x.fillRect(px, py + vh - 1, pw, 3); x.fillRect(px, py + ch - 2, pw, 2);   /* mullions and transoms */
      if(R() < 0.34){ ex.fillStyle = WARM[(R()*WARM.length)|0]; ex.fillRect(px + 3, py + 2, pw - 3, vh - 3); } }
    grain(x, S, S, 8, 91);
  } else if(style === "office"){
    x.fillStyle = "#d6d3ca"; x.fillRect(0, 0, S, S); x.fillStyle = "rgba(0,0,0,0.10)"; for(i = 0; i < S; i += S/8) x.fillRect(i, 0, 2, S);
    for(j = 0; j < 4; j++){ var by = j*ch + ch*0.2, bh = ch*0.58;
      x.fillStyle = "#2a2f36"; x.fillRect(0, by - 3, S, bh + 6);
      for(i = 0; i < 16; i++){ pw = S/16; px = i*pw; var g2 = x.createLinearGradient(0, by, 0, by + bh), s2 = (R() - 0.5)*30;
        g2.addColorStop(0, "rgb(" + ((172 + s2)|0) + "," + ((200 + s2)|0) + "," + ((222 + s2)|0) + ")"); g2.addColorStop(1, "rgb(" + ((70 + s2)|0) + "," + ((96 + s2)|0) + "," + ((116 + s2)|0) + ")");
        x.fillStyle = g2; x.fillRect(px + 1.5, by, pw - 3, bh); if(R() < 0.2){ x.fillStyle = "rgba(235,230,215,0.75)"; x.fillRect(px + 1.5, by, pw - 3, bh*(0.3 + R()*0.4)); }
        if(R() < 0.4){ ex.fillStyle = WARM[(R()*WARM.length)|0]; ex.fillRect(px + 1.5, by, pw - 3, bh); } }
      x.fillStyle = "rgba(0,0,0,0.14)"; x.fillRect(0, j*ch + ch - 3, S, 3); x.fillStyle = "rgba(255,255,255,0.18)"; x.fillRect(0, by + bh + 3, S, 2); }
    grain(x, S, S, 14, 92);
  } else {   /* metal: corrugated sheet */
    x.fillStyle = "#adb3bb"; x.fillRect(0, 0, S, S); for(i = 0; i < S; i += 8){ x.fillStyle = "rgba(255,255,255,0.20)"; x.fillRect(i, 0, 3, S); x.fillStyle = "rgba(0,0,0,0.17)"; x.fillRect(i + 4, 0, 3, S); }
    for(j = 0; j < 40; j++){ x.fillStyle = "rgba(120,70,40," + (R()*0.07).toFixed(2) + ")"; x.fillRect(R()*S, R()*S*0.5, 3 + R()*6, S*(0.2 + R()*0.5)); }
    x.fillStyle = "rgba(0,0,0,0.20)"; for(j = S/4; j < S; j += S/4) x.fillRect(0, j, S, 2);
    grain(x, S, S, 12, 93);
  }
  return TEXS[style] = {map:tex(c), em:tex(ec)};
}
function shopTex(){
  if(TEXS.shop) return TEXS.shop;
  var S = 256, c = cv(S, S), x = c.getContext("2d"), ec = cv(S, S), ex = ec.getContext("2d"), R = rng(555), i, g;
  ex.fillStyle = "#000"; ex.fillRect(0, 0, S, S);
  x.fillStyle = "#2a2d33"; x.fillRect(0, 0, S, S);                                                                  /* frame and fascia */
  x.fillStyle = "#3a3d44"; x.fillRect(0, 0, S, S*0.16); x.fillStyle = "rgba(255,255,255,0.12)"; x.fillRect(0, S*0.16, S, 3);
  x.fillStyle = "#3d4047"; x.fillRect(0, S*0.88, S, S*0.12);                                                         /* stall riser */
  for(i = 0; i < 2; i++){ var px = 8 + i*(S/2 - 4), pw = S/2 - 16, py = S*0.22, ph = S*0.62;
    g = x.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, "#9fbdd2"); g.addColorStop(0.55, "#6a8aa2"); g.addColorStop(1, "#3c4a56"); x.fillStyle = g; x.fillRect(px, py, pw, ph);
    x.fillStyle = "rgba(255,230,180,0.30)"; x.fillRect(px, py + ph*0.55, pw, ph*0.45);                               /* lit interior seen through the glass */
    x.fillStyle = "rgba(20,16,12,0.5)"; for(var k = 0; k < 3; k++) x.fillRect(px + 6 + k*(pw/3), py + ph*0.5, pw/3 - 12, ph*0.4);   /* shelves and goods */
    x.fillStyle = "rgba(255,255,255,0.14)"; x.beginPath(); x.moveTo(px, py + ph*0.8); x.lineTo(px + pw*0.5, py); x.lineTo(px + pw*0.75, py); x.lineTo(px, py + ph); x.closePath(); x.fill();
    ex.fillStyle = "#ffe2a6"; ex.fillRect(px, py, pw, ph); ex.fillStyle = "#000"; ex.fillRect(px + pw/2 - 1, py, 2, ph); }
  ex.fillStyle = "#6a5a40"; ex.fillRect(0, S*0.04, S, S*0.08);
  grain(x, S, S, 10, 94);
  return TEXS.shop = {map:tex(c), em:tex(ec)};
}
function roofTex(kind){
  var k = "r_" + kind; if(TEXS[k]) return TEXS[k];
  var S = 256, c = cv(S, S), x = c.getContext("2d"), R = rng(seedOf(kind)), i, j, v;
  if(kind === "tile" || kind === "slate"){
    var th = kind === "tile" ? 16 : 12, tw = kind === "tile" ? 22 : 24, lo = kind === "tile" ? 205 : 150, sp = kind === "tile" ? 40 : 30;
    x.fillStyle = "#ccc"; x.fillRect(0, 0, S, S);
    for(j = 0; j < S; j += th){ for(i = -((j/th)%2)*tw/2; i < S; i += tw){ v = (lo + R()*sp)|0; x.fillStyle = "rgb(" + v + "," + v + "," + v + ")"; x.fillRect(i + 1, j, tw - 1, th);
      x.fillStyle = "rgba(0,0,0,0.30)"; x.fillRect(i + 1, j + th - 3, tw - 1, 3); x.fillStyle = "rgba(0,0,0,0.12)"; x.fillRect(i, j, 1, th); if(kind === "tile"){ x.fillStyle = "rgba(255,255,255,0.12)"; x.fillRect(i + 3, j + 2, tw - 7, 2); } } }
    for(j = 0; j < 14; j++){ x.fillStyle = "rgba(60,90,40," + (R()*0.12).toFixed(2) + ")"; x.beginPath(); x.arc(R()*S, R()*S, 4 + R()*10, 0, 7); x.fill(); }
  } else {   /* flat roof membrane */
    x.fillStyle = "#bdbfc3"; x.fillRect(0, 0, S, S);
    for(i = 0; i < 30; i++){ x.fillStyle = "rgba(" + (R() < 0.5 ? "0,0,0" : "255,255,255") + "," + (R()*0.10).toFixed(2) + ")"; x.fillRect(R()*S, R()*S, 20 + R()*70, 20 + R()*70); }
    x.fillStyle = "rgba(0,0,0,0.14)"; for(i = 0; i < S; i += 43) x.fillRect(i, 0, 2, S);
    for(i = 0; i < 6; i++){ x.fillStyle = "rgba(40,36,30,0.10)"; x.beginPath(); x.ellipse ? x.ellipse(R()*S, R()*S, 8 + R()*22, 5 + R()*12, 0, 0, 7) : x.arc(R()*S, R()*S, 12, 0, 7); x.fill(); }
  }
  grain(x, S, S, 22, seedOf(kind));
  return TEXS[k] = {map:tex(c)};
}

/* ---------- materials ---------- */
function matFor(key){
  if(MATS[key]) return MATS[key];
  var p = key.split(":"), m, t;
  if(p[0] === "w"){ t = p[1] === "shop" ? shopTex() : wallTex(p[1]); m = new T.MeshLambertMaterial({map:t.map, emissive:0xffffff, emissiveMap:t.em, emissiveIntensity:0, vertexColors:true, side:T.DoubleSide}); m.userData.lit = 1; }
  else if(p[0] === "r"){ m = new T.MeshLambertMaterial({map:roofTex(p[1]).map, vertexColors:true, side:T.DoubleSide}); }
  else if(key === "plain"){ m = new T.MeshLambertMaterial({vertexColors:true, side:T.DoubleSide}); }
  else if(key === "glass"){ m = new T.MeshLambertMaterial({vertexColors:true, emissive:0xffdf9a, emissiveIntensity:0, side:T.DoubleSide}); m.userData.lit = 0.55; }
  else { m = new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide}); }
  m.userData.keep = true; if(m.userData.lit){ LIT.push(m); m.emissiveIntensity = NIGHT*m.userData.lit; }
  return MATS[key] = m;
}

/* ---------- geometry batches ---------- */
function Batch(){ this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; this.n = 0; this.sw = null; }
Batch.prototype.v = function(p, n, uv, col){
  var x = p[0], y = p[1], z = p[2], nx = n[0], ny = n[1], nz = n[2], s = this.sw;
  if(s){ x = s.cx + (p[2] - s.cz); z = s.cz + (p[0] - s.cx); nx = n[2]; nz = n[0]; }       /* roof along the other axis: mirror x and z about the centre */
  this.P.push(x, y, z); this.N.push(nx, ny, nz); this.U.push(uv[0], uv[1]); this.C.push(col[0], col[1], col[2]); return this.n++;
};
function orient(b, i0, i1, i2){      /* true when the triangle's winding agrees with the normal given for its first corner */
  var P = b.P, ax = P[i1*3] - P[i0*3], ay = P[i1*3+1] - P[i0*3+1], az = P[i1*3+2] - P[i0*3+2], bx = P[i2*3] - P[i0*3], by = P[i2*3+1] - P[i0*3+1], bz = P[i2*3+2] - P[i0*3+2];
  return (ay*bz - az*by)*b.N[i0*3] + (az*bx - ax*bz)*b.N[i0*3+1] + (ax*by - ay*bx)*b.N[i0*3+2] >= 0;
}
Batch.prototype.tri = function(a, b, c, n, uv, col){
  var N = typeof n[0] === "number" ? [n, n, n] : n, i0 = this.v(a, N[0], uv[0], col), i1 = this.v(b, N[1], uv[1], col), i2 = this.v(c, N[2], uv[2], col);
  if(orient(this, i0, i1, i2)) this.I.push(i0, i1, i2); else this.I.push(i0, i2, i1);
};
Batch.prototype.quad = function(a, b, c, d, n, uv, col){
  var N = typeof n[0] === "number" ? [n, n, n, n] : n, i0 = this.v(a, N[0], uv[0], col), i1 = this.v(b, N[1], uv[1], col), i2 = this.v(c, N[2], uv[2], col), i3 = this.v(d, N[3], uv[3], col);
  if(orient(this, i0, i1, i2)){ this.I.push(i0, i1, i2, i0, i2, i3); } else { this.I.push(i0, i2, i1, i0, i3, i2); }
};
/* a box. o.tw / o.th: metres per texture tile; o.uo / o.vo: texture offset; o.top: add a roof face (default true); o.rs: metres per roof texture tile */
Batch.prototype.box = function(x, y0, z, w, h, d, col, o){
  o = o || {}; var tw = o.tw || TW, th = o.th || TH, ua = o.uo || 0, vo = o.vo || 0, hx = w/2, hz = d/2, y1 = y0 + h, rs = o.rs || 6, vt = vo + h/th, s, L;
  var S = [[[x-hx,y0,z+hz],[x+hx,y0,z+hz],[0,0,1],w], [[x+hx,y0,z+hz],[x+hx,y0,z-hz],[1,0,0],d], [[x+hx,y0,z-hz],[x-hx,y0,z-hz],[0,0,-1],w], [[x-hx,y0,z-hz],[x-hx,y0,z+hz],[-1,0,0],d]];
  for(s = 0; s < 4; s++){ var q = S[s], bl = q[0], br = q[1]; L = q[3]/tw;
    this.quad(bl, br, [br[0], y1, br[2]], [bl[0], y1, bl[2]], q[2], [[ua, vo], [ua + L, vo], [ua + L, vt], [ua, vt]], col); ua += L; }
  if(o.top !== false) this.quad([x-hx,y1,z+hz], [x+hx,y1,z+hz], [x+hx,y1,z-hz], [x-hx,y1,z-hz], [0,1,0], [[(x-hx)/rs,(z+hz)/rs], [(x+hx)/rs,(z+hz)/rs], [(x+hx)/rs,(z-hz)/rs], [(x-hx)/rs,(z-hz)/rs]], col);
};
Batch.prototype.top = function(x, y, z, w, d, col, rs){ rs = rs || 6; var hx = w/2, hz = d/2; this.quad([x-hx,y,z+hz], [x+hx,y,z+hz], [x+hx,y,z-hz], [x-hx,y,z-hz], [0,1,0], [[(x-hx)/rs,(z+hz)/rs], [(x+hx)/rs,(z+hz)/rs], [(x+hx)/rs,(z-hz)/rs], [(x-hx)/rs,(z-hz)/rs]], col); };
/* a round tower or column: rt top radius, rb bottom radius; o.tw o.th texture tile; o.cap adds a top */
Batch.prototype.cyl = function(x, y0, z, rt, rb, h, seg, col, o){
  o = o || {}; var tw = o.tw || TW, th = o.th || TH, vo = o.vo || 0, circ = 6.2832*(rt + rb)/2, i, a0, a1, ny = (rb - rt)/h, vt = vo + h/th, U = function(k){ return (o.uo || 0) + (seg - k)/seg*circ/tw; };
  function pt(r, a, y){ return [x + Math.cos(a)*r, y, z + Math.sin(a)*r]; }
  function nm(a){ var l = Math.sqrt(1 + ny*ny); return [Math.cos(a)/l, ny/l, Math.sin(a)/l]; }
  for(i = 0; i < seg; i++){ a0 = i/seg*6.2832; a1 = (i + 1)/seg*6.2832;
    this.quad(pt(rb, a1, y0), pt(rb, a0, y0), pt(rt, a0, y0 + h), pt(rt, a1, y0 + h), [nm(a1), nm(a0), nm(a0), nm(a1)], [[U(i+1), vo], [U(i), vo], [U(i), vt], [U(i+1), vt]], col); }
  if(o.cap !== false && rt > 0.05){ var rs = o.rs || 6; for(i = 0; i < seg; i++){ a0 = i/seg*6.2832; a1 = (i + 1)/seg*6.2832; var p0 = pt(rt, a0, y0 + h), p1 = pt(rt, a1, y0 + h);
    this.tri([x, y0 + h, z], p1, p0, [0,1,0], [[x/rs, z/rs], [p1[0]/rs, p1[2]/rs], [p0[0]/rs, p0[2]/rs]], col); } }
};
/* pitched roof, ridge along the longer side. Returns nothing; use gableEnds on the wall batch for the triangles at the ends */
Batch.prototype.gable = function(x, y, z, w, d, rise, ov, col, rs){
  rs = rs || 3; if(d > w){ var t = w; w = d; d = t; this.sw = {cx:x, cz:z}; } else this.sw = null;
  var W = w/2 + ov, D = d/2 + ov, len = Math.sqrt(D*D + rise*rise), sl = len/rs, wl = 2*W/rs;
  this.quad([x-W,y,z+D], [x+W,y,z+D], [x+W,y+rise,z], [x-W,y+rise,z], [0,D/len,rise/len], [[0,0], [wl,0], [wl,sl], [0,sl]], col);
  this.quad([x+W,y,z-D], [x-W,y,z-D], [x-W,y+rise,z], [x+W,y+rise,z], [0,D/len,-rise/len], [[0,0], [wl,0], [wl,sl], [0,sl]], col);
  this.sw = null;
};
Batch.prototype.gableEnds = function(x, y, z, w, d, rise, ov, col, o){
  o = o || {}; if(d > w){ var t = w; w = d; d = t; this.sw = {cx:x, cz:z}; } else this.sw = null;
  var ra = rise*(d/2)/(d/2 + ov), tw = o.tw || TW, th = o.th || TH, u0 = o.uo || 0, du = d/tw;
  this.tri([x+w/2,y,z+d/2], [x+w/2,y,z-d/2], [x+w/2,y+ra,z], [1,0,0], [[u0,0], [u0+du,0], [u0+du/2, ra/th]], col);
  this.tri([x-w/2,y,z-d/2], [x-w/2,y,z+d/2], [x-w/2,y+ra,z], [-1,0,0], [[u0,0], [u0+du,0], [u0+du/2, ra/th]], col);
  this.sw = null;
};

/* ---------- the kit: one per scene group, flushed into merged meshes ---------- */
function Kit(){ this.b = {}; }
Kit.prototype.B = function(k){ return this.b[k] || (this.b[k] = new Batch()); };
Kit.prototype.flush = function(g){
  var k, b, geo, m, set;
  for(k in this.b){ b = this.b[k]; if(!b.I.length) continue;
    geo = new T.BufferGeometry(); set = geo.setAttribute || geo.addAttribute;
    set.call(geo, "position", new T.Float32BufferAttribute(b.P, 3)); set.call(geo, "normal", new T.Float32BufferAttribute(b.N, 3)); set.call(geo, "uv", new T.Float32BufferAttribute(b.U, 2)); set.call(geo, "color", new T.Float32BufferAttribute(b.C, 3)); geo.setIndex(b.I);
    m = new T.Mesh(geo, matFor(k)); m.frustumCulled = false; g.add(m); }
  this.b = {};
};
var EQ = [0x8e949c, 0xa3a8ae, 0x777c84, 0xb6bbc0], AWN = [0x9b2f2f, 0x2f5a8a, 0x2f6a4a, 0xb88a2a, 0x6a2f6a, 0xd8d3c4];
function roofCol(R){ return c3(mix(0xd0d2d5, 0x6c6e74, R()*0.6)); }
/* a building. o: x z w d h (centre, size, height), style, tint, face (1 or -1, the street side), ground "shop" | "door" | "none", setback, y (base), trim, awning, clutter, seed */
Kit.prototype.tower = function(o){
  var x = o.x, z = o.z, w = o.w, d = o.d, f = o.face || 1, base = o.y || 0, style = o.style || "concrete", tint = o.tint == null ? 0xffffff : o.tint;
  var R = rng(o.seed != null ? o.seed : (((x*7919)|0) ^ ((z*104729)|0) ^ ((o.h*131)|0))), fl = Math.max(1, Math.round(o.h/FLR)), H = fl*FLR, wb = this.B("w:" + style), pl = this.B("plain"), rm = this.B("r:membrane"), gl = this.B("glass");
  var tc = c3(tint), trimN = o.trim != null ? o.trim : (style === "glass" ? 0x2b333b : 0xdedbd2), trim = c3(trimN), uo = R()*4, segs, i, sg, y0, w2, d2, h2, top = base, topW = w, topD = d, glassy = style === "glass" || style === "office";
  if(o.setback && fl >= 12){ var a = Math.max(3, Math.round(fl*0.55)), b2 = Math.max(2, Math.round(fl*0.25)); segs = [{y:0, n:a, s:1}, {y:a*FLR, n:b2, s:0.8}, {y:(a + b2)*FLR, n:Math.max(1, fl - a - b2), s:0.56}]; H = (a + b2 + segs[2].n)*FLR; }
  else segs = [{y:0, n:fl, s:1}];
  for(i = 0; i < segs.length; i++){ sg = segs[i]; w2 = w*sg.s; d2 = d*sg.s; h2 = sg.n*FLR; y0 = base + sg.y; top = y0 + h2; topW = w2; topD = d2;
    wb.box(x, y0, z, w2, h2, d2, tc, {top:false, uo:uo + i*1.3});
    pl.box(x, top - (glassy ? 0.3 : 0.45), z, w2 + 0.5, glassy ? 0.3 : 0.45, d2 + 0.5, trim, {top:false});                                    /* cornice */
    rm.top(x, top, z, w2 - 0.2, d2 - 0.2, roofCol(R), 6);
    var ph = 0.9, th2 = 0.3, hw = w2/2, hd = d2/2;                                                                                              /* parapet */
    pl.box(x, top, z + hd - th2/2, w2, ph, th2, trim, {top:false}); pl.box(x, top, z - hd + th2/2, w2, ph, th2, trim, {top:false});
    pl.box(x + hw - th2/2, top, z, th2, ph, d2 - th2*2, trim, {top:false}); pl.box(x - hw + th2/2, top, z, th2, ph, d2 - th2*2, trim, {top:false});
    if(!LOW && o.clutter !== false && w2 > 7 && d2 > 7){ var ne = (i < segs.length - 1) ? 0 : 1 + ((R()*3)|0), k2;
      for(k2 = 0; k2 < ne; k2++){ var sx = 1.4 + R()*2, sy = 0.9 + R()*0.9, sz = 1.4 + R()*1.8, ex2 = x + (R() - 0.5)*(w2 - 5), ez = z + (R() - 0.5)*(d2 - 5), ec = c3(EQ[(R()*4)|0]);
        pl.box(ex2, top, ez, sx, sy, sz, ec, {top:false}); pl.cyl(ex2, top + sy, ez, 0.6, 0.65, 0.18, 8, c3(0x3a3e45), {cap:true}); }
      if(i === segs.length - 1 && R() < 0.25 && fl >= 3 && fl <= 14 && !glassy){ var tx2 = x + (R() - 0.5)*(w2 - 6), tz2 = z + (R() - 0.5)*(d2 - 6), wood = c3(0x7a5a3a);   /* water tank on legs */
        [[-0.9,-0.9],[0.9,-0.9],[-0.9,0.9],[0.9,0.9]].forEach(function(l){ pl.box(tx2 + l[0], top, tz2 + l[1], 0.18, 1.6, 0.18, c3(0x3a3e45), {top:false}); }); pl.cyl(tx2, top + 1.6, tz2, 1.35, 1.35, 2.4, 10, wood, {cap:false}); pl.cyl(tx2, top + 4, tz2, 0.1, 1.5, 0.9, 10, c3(0x5a4630), {cap:false}); }
      if(i === segs.length - 1 && R() < 0.22) pl.box(x + (R() - 0.5)*(w2 - 4), top, z + (R() - 0.5)*(d2 - 4), 0.14, 4 + R()*4, 0.14, c3(0x4a4f58), {top:false});
      if(i === segs.length - 1 && fl > 14){ pl.box(x, top, z, w2*0.42, 3.4, d2*0.42, c3(0x9aa1aa), {top:false}); pl.box(x, top + 3.4, z, 0.3, 9, 0.3, c3(0x8a909a), {top:false}); } } }
  if(!glassy) pl.box(x, base, z, w + 0.3, 0.7, d + 0.3, c3(shade(mix(tint, 0x8a8a8a, 0.4), 0.7)), {top:false});                                     /* plinth */
  var fz = z + f*d/2, g = o.ground || "door";
  if(g === "shop" && w >= 8){ var sbw = w - 1.2, wsh = this.B("w:shop"), sxn = f > 0 ? 1 : -1, zz = fz + f*0.06;
    wsh.quad([x - sxn*sbw/2, base + 0.3, zz], [x + sxn*sbw/2, base + 0.3, zz], [x + sxn*sbw/2, base + 0.3 + SHOPH, zz], [x - sxn*sbw/2, base + 0.3 + SHOPH, zz], [0,0,f], [[0,0], [sbw/SHOPW,0], [sbw/SHOPW,1], [0,1]], [1,1,1]);
    var aw = sbw - 0.4, ac = c3(o.awning != null ? o.awning : AWN[(R()*AWN.length)|0]);                                                    /* awning */
    pl.quad([x - aw/2, base + SHOPH + 0.5, fz + f*0.1], [x + aw/2, base + SHOPH + 0.5, fz + f*0.1], [x + aw/2, base + SHOPH - 0.4, fz + f*1.7], [x - aw/2, base + SHOPH - 0.4, fz + f*1.7], [0,0.6,f*0.8], [[0,0],[1,0],[1,1],[0,1]], ac);
    pl.box(x, base + SHOPH - 0.55, fz + f*1.7, aw, 0.3, 0.06, ac, {top:false});
    var dx = x + w*0.28; pl.box(dx, base, fz + f*0.14, 2.3, 3.3, 0.2, c3(0x20242a), {top:false}); gl.quad([dx - 0.9, base + 0.15, fz + f*0.26], [dx + 0.9, base + 0.15, fz + f*0.26], [dx + 0.9, base + 3.0, fz + f*0.26], [dx - 0.9, base + 3.0, fz + f*0.26], [0,0,f], [[0,0],[1,0],[1,1],[0,1]], c3(0x7f9db2)); }
  else if(g !== "none"){ pl.box(x, base, fz + f*0.14, 2.8, 3.6, 0.3, c3(0x20242a), {top:false}); gl.quad([x - 1.1, base + 0.15, fz + f*0.31], [x + 1.1, base + 0.15, fz + f*0.31], [x + 1.1, base + 3.2, fz + f*0.31], [x - 1.1, base + 3.2, fz + f*0.31], [0,0,f], [[0,0],[1,0],[1,1],[0,1]], c3(0x7f9db2));
    pl.box(x, base + 3.9, fz + f*0.9, 5, 0.25, 1.9, trim, {top:true}); pl.box(x, base, fz + f*1.1, 4.4, 0.18, 1.5, c3(0x9a9a96), {top:true}); }
  return {h:H, top:top};
};
/* a house with a pitched roof. o: x z w d (centre, size), face, style, tint (wall), roofTint, roofKind "tile" | "slate", seed */
Kit.prototype.house = function(o){
  var x = o.x, z = o.z, w = o.w, d = o.d, f = o.face || 1, R = rng(o.seed != null ? o.seed : (((x*131)|0) ^ ((z*313)|0) ^ 77)), H = 2*FLR, wall = this.B("w:" + (o.style || "stucco")), pl = this.B("plain"), rf = this.B("r:" + (o.roofKind || "tile"));
  var tint = o.tint == null ? 0xffffff : o.tint, rise = Math.min(w, d)*0.34, ov = 0.9, tc = c3(tint), rc = c3(o.roofTint == null ? 0xb5483a : o.roofTint), uo = R()*4, fz = z + f*d/2, doorC = [0x5a3a1f, 0x2f4a3a, 0x7a2a2a, 0x2a3f5a][(R()*4)|0], ch;
  wall.box(x, 0, z, w, H, d, tc, {top:false, uo:uo}); wall.gableEnds(x, H, z, w, d, rise, ov, tc, {uo:uo});
  rf.gable(x, H, z, w, d, rise, ov, rc, 3);
  pl.box(x, 0, z, w + 0.3, 0.6, d + 0.3, c3(shade(mix(tint, 0x8a8a8a, 0.4), 0.7)), {top:false});
  var rx = w >= d ? x + w*0.24 : x, rz = w >= d ? z : z + d*0.24; pl.box(rx, H*0.9, rz, 1.1, rise + 1.7, 1.1, c3(0x8a4b3a), {top:false}); pl.box(rx, H*0.9 + rise + 1.7, rz, 1.5, 0.25, 1.5, c3(0xb8b4aa), {top:true});
  var dx = x + (w >= d ? w*0.18 : 0); pl.box(dx, 0, fz + f*0.1, 1.9, 2.9, 0.14, c3(0xf2eee4), {top:false}); pl.box(dx, 0, fz + f*0.17, 1.5, 2.6, 0.14, c3(doorC), {top:false});
  pl.box(dx, 0, fz + f*0.9, 2.8, 0.22, 1.5, c3(0x9a9a96), {top:true}); pl.box(dx, 3.15, fz + f*0.9, 3.2, 0.18, 1.8, c3(shade(o.roofTint == null ? 0xb5483a : o.roofTint, 0.9)), {top:true});
  [-1.35, 1.35].forEach(function(s){ pl.box(dx + s, 0.2, fz + f*1.6, 0.14, 2.95, 0.14, c3(0xf2eee4), {top:false}); });
  return {h:H + rise};
};
/* a round tower (control towers, minarets, landmarks): rb bottom radius, rt top radius */
Kit.prototype.round = function(o){
  var wb = this.B("w:" + (o.style || "concrete")), y0 = o.y || 0, col = c3(o.tint == null ? 0xffffff : o.tint), h = Math.max(FLR, Math.round(o.h/FLR)*FLR);
  wb.cyl(o.x, y0, o.z, o.rt, o.rb, h, o.seg || 16, col, {tw:o.tw || TW, th:o.th || TH, cap:o.cap !== false, uo:o.uo || 0}); return {h:h};
};
/* classical front: columns, entablature, pediment and steps on the +z or -z face. o: x z w (portico width) y (floor) h (column height) face, z0 (z of the wall face) */
Kit.prototype.portico = function(o){
  var pl = this.B("plain"), f = o.face || 1, n = o.n || 4, w = o.w, h = o.h, y = o.y || 0, cz = o.z0 + f*1.6, col = c3(o.tint == null ? 0xd8d2c4 : o.tint), dark = c3(shade(o.tint == null ? 0xd8d2c4 : o.tint, 0.8)), i, step = w/(n - 1);
  pl.box(o.x, y, o.z0 + f*2.4, w + 3, 0.5, 6, dark, {top:true}); pl.box(o.x, y + 0.5, o.z0 + f*2.0, w + 1.6, 0.4, 4.6, col, {top:true});
  for(i = 0; i < n; i++){ pl.cyl(o.x - w/2 + i*step, y + 0.9, cz, 0.5, 0.58, h, 12, col, {cap:true}); pl.box(o.x - w/2 + i*step, y + 0.9, cz, 1.4, 0.3, 1.4, dark, {top:true}); pl.box(o.x - w/2 + i*step, y + 0.9 + h, cz, 1.4, 0.3, 1.4, dark, {top:true}); }
  pl.box(o.x, y + 1.2 + h, cz, w + 2, 1.0, 3.2, col, {top:true});
  var pw = (w + 2)/2, py = y + 2.2 + h, rise = Math.max(1.4, w*0.12), zf = cz + f*1.6, zb = cz - f*1.6;
  pl.tri([o.x - pw, py, zf], [o.x + pw, py, zf], [o.x, py + rise, zf], [0,0,f], [[0,0],[1,0],[0.5,1]], col);
  pl.quad([o.x - pw, py, zf], [o.x + pw, py, zf], [o.x + pw, py + 0.15, zb], [o.x - pw, py + 0.15, zb], [0,-1,0], [[0,0],[1,0],[1,1],[0,1]], dark);
  pl.quad([o.x - pw, py, zf], [o.x, py + rise, zf], [o.x, py + rise + 0.15, zb], [o.x - pw, py + 0.15, zb], [-0.3,0.9,f*0.2], [[0,0],[1,0],[1,1],[0,1]], dark);
  pl.quad([o.x + pw, py, zf], [o.x, py + rise, zf], [o.x, py + rise + 0.15, zb], [o.x + pw, py + 0.15, zb], [0.3,0.9,f*0.2], [[0,0],[1,0],[1,1],[0,1]], dark);
};

/* ---------- the public side ---------- */
var CITY = {
  lagos:{ pick:function(h, R){ return h < 12 ? (R() < 0.5 ? "stucco" : "concrete") : h < 30 ? "concrete" : "glass"; }, mute:0.3, roof:"tile" },
  johannesburg:{ pick:function(h, R){ return h < 14 ? (R() < 0.5 ? "brick" : "stucco") : h < 40 ? "office" : "glass"; }, mute:0.5, roof:"tile" },
  london:{ pick:function(h, R){ return h < 26 ? (R() < 0.7 ? "brick" : "stone") : h < 50 ? "stone" : "glass"; }, mute:0.6, roof:"slate", pitched:0.55 },
  dubai:{ pick:function(h, R){ return h < 24 ? "sand" : h < 60 ? "office" : "glass"; }, mute:0.5, roof:"tile" },
  new_york:{ pick:function(h, R){ return h < 30 ? "brick" : h < 70 ? (R() < 0.6 ? "stone" : "office") : "glass"; }, mute:0.6, roof:"tile" },
  tokyo:{ pick:function(h, R){ return h < 20 ? "tile" : h < 50 ? "office" : "glass"; }, mute:0.55, roof:"slate" },
  home:{ pick:function(h, R){ return h < 14 ? "concrete" : "office"; }, mute:0.5, roof:"tile" }
};
function tintFor(style, pal, city){ var cc = CITY[city] || CITY.home, m = mute(pal, cc.mute);
  if(style === "glass") return 0xeef3f7; if(style === "brick" || style === "stone") return mix(0xffffff, m, 0.35);
  if(style === "stucco" || style === "sand") return mix(0xffffff, m, city === "lagos" ? 0.7 : 0.4); return mix(0xffffff, m, 0.4); }
window.FWReal = {
  version:14, FLOOR:FLR, mute:mute, mix:mix, shade:shade,
  init:function(THREE, o){ T = THREE || window.THREE; if(o && o.low != null) LOW = !!o.low; },
  kitFor:function(g){ if(!T) T = window.THREE; if(!g.userData) g.userData = {}; return g.userData.__fwkit || (g.userData.__fwkit = new Kit()); },
  flush:function(g){ var k = g && g.userData && g.userData.__fwkit; if(k) k.flush(g); },
  mat:function(key){ if(!T) T = window.THREE; return matFor(key); },
  night:function(n){ NIGHT = n < 0 ? 0 : n > 1 ? 1 : n; LIT.forEach(function(m){ m.emissiveIntensity = NIGHT*(m.userData.lit || 1); }); },
  styleFor:function(city, h, R){ return (CITY[city] || CITY.home).pick(h, R || Math.random); },
  tintFor:tintFor,
  roofFor:function(city){ return (CITY[city] || CITY.home).roof; },
  pitchedChance:function(city){ return (CITY[city] || CITY.home).pitched || 0; },
  _Batch:Batch, _Kit:Kit
};
})();
