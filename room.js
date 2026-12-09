/* The Free World room: who is online, where they are, their outfit and their parked cars.
   It speaks exactly the messages that freeworld.js sends and listens for.
   Kept in its own file (no network code of its own) so it is easy to test. */
"use strict";
const { Room } = require("colyseus");
const C = require("./fw-core.js");

const SUPABASE_URL = (process.env.SUPABASE_URL || "https://sheoflmhrduorwwkpfup.supabase.co").replace(/\/+$/, "");
const SUPABASE_KEY = process.env.SUPABASE_KEY || "sb_publishable_is9jpm6XhpDuOlwwPFqU7A_CvSuhdLj";   /* the public "anon" key, the same one the website uses */
const MAX_PLAYERS = Number(process.env.MAX_PLAYERS) || 40;      /* per room; a new room opens when one is full */
const TICK_MS = 66;                                             /* how often positions are sent out (about 15 times a second) */
const IDLE_MS = 150000;                                         /* no messages for this long = disconnected as idle (code 4001) */
const LIMIT = 3000;                                             /* anything further from the middle than this is garbage */
const online = new Map();                                       /* user id -> {client}: one sign-in per account (code 4003) */

function r2(n){ return Math.round(n*100)/100; }
function dist(ax, az, bx, bz){ var dx = ax-bx, dz = az-bz; return Math.sqrt(dx*dx + dz*dz); }
function cleanName(n){
  n = String(n == null ? "" : n).replace(/[\u0000-\u001f\u007f<>&"'`\\]/g, "").replace(/\s+/g, " ").trim().slice(0, 20);
  return n || "Manager";
}
function hashId(s){ var h = 0; s = String(s); for(var i = 0; i < s.length; i++) h = (h*31 + s.charCodeAt(i)) >>> 0; return h; }

/* ---- Supabase calls, made with the player's own login token (the server never holds a secret key) ---- */
function sb(path, token, init){
  var ctl = new AbortController(), t = setTimeout(function(){ ctl.abort(); }, 7000);
  init = init || {}; init.signal = ctl.signal;
  init.headers = Object.assign({apikey: SUPABASE_KEY, Authorization: "Bearer "+token}, init.headers || {});
  return fetch(SUPABASE_URL+path, init).finally(function(){ clearTimeout(t); });
}
function verifyToken(token){
  return sb("/auth/v1/user", token).then(function(r){ return r.ok ? r.json() : null; }).then(function(u){ return u && u.id ? u : null; }).catch(function(){ return null; });
}
function fwMe(token){
  return sb("/rest/v1/rpc/fw_me", token, {method: "POST", headers: {"Content-Type": "application/json"}, body: "{}"})
    .then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; });
}

function canEnter(token, lot){
  return sb("/rest/v1/rpc/fw_property_can_enter", token, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({p_lot: lot})})
    .then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; });
}
const H = C.HOUSING;   /* the plots and interior sizes, shared with the game */

class FreeWorldRoom extends Room {
  onCreate(){
    this.maxClients = MAX_PLAYERS; this.players = new Map(); this.nextId = 1;
    this.setPatchRate(null);   /* we send our own small messages, no shared state */
    var self = this;
    this.onMessage("hello", function(c){ self.hello(c); });
    this.onMessage("move", function(c, m){ self.move(c, m); });
    this.onMessage("wave", function(c){ self.wave(c); });
    this.onMessage("zone", function(c, m){ return self.safe(self.zone(c, m)); });
    this.onMessage("look", function(c){ return self.safe(self.look(c)); });
    this.onMessage("car", function(c, m){ return self.safe(self.car(c, m)); });
    this.clock.setInterval(function(){ self.tick(); }, TICK_MS);
    this.clock.setInterval(function(){ self.sweep(); }, 10000);
  }

  /* only logged-in Wrestling Buzz players may join. "login_required" is the text the game looks for. */
  async onAuth(client, options){
    var token = options && typeof options.token === "string" ? options.token : "";
    if(!token) throw new Error("login_required");
    var user = await verifyToken(token);
    if(!user) throw new Error("login_required");
    return {uid: user.id, token: token};
  }

  async onJoin(client, options, auth){
    options = options || {};
    var prev = online.get(auth.uid);
    if(prev && prev.client !== client){ try{ prev.client.leave(4003); }catch(e){} }
    online.set(auth.uid, {client: client});
    var me = await fwMe(auth.token);
    var x = +options.x, z = +options.z;
    var p = {
      id: this.nextId++, client: client, uid: auth.uid, token: auth.token, name: cleanName(options.name), idx: hashId(auth.uid) % 8,
      x: isFinite(x) && Math.abs(x) < LIMIT ? r2(x) : 0, z: isFinite(z) && Math.abs(z) < LIMIT ? r2(z) : 12, rot: 0, run: 0,
      look: (me && me.look) || {}, activeCar: (me && me.active_car) || null, car: null,
      zone: "city", ready: false, dirty: false, last: Date.now(), lookAt: 0, msgs: 0, msgT: 0
    };
    this.players.set(client.sessionId, p);
  }

  onLeave(client){
    var p = this.players.get(client.sessionId); if(!p) return;
    this.players.delete(client.sessionId);
    var o = online.get(p.uid); if(o && o.client === client) online.delete(p.uid);
    if(p.ready) this.sendZone(p.zone, "leave", p.id, null);
  }

  row(p){
    return [p.id, p.name, p.idx, r2(p.x), r2(p.z), r2(p.rot), 1, p.look && Object.keys(p.look).length ? p.look : 0,
            p.car ? {id: p.car.id, x: r2(p.car.x), z: r2(p.car.z), rot: r2(p.car.rot), d: p.car.drv ? 1 : 0} : null];
  }
  /* send to everyone standing in one place (the city, or one particular house) */
  sendZone(zone, type, msg, except){
    this.players.forEach(function(q){ if(q.ready && q.zone === zone && q.client !== except){ try{ q.client.send(type, msg); }catch(e){} } });
  }
  get(client){ return this.players.get(client.sessionId) || null; }
  safe(promise){ return Promise.resolve(promise).catch(function(e){ console.error("room error", e && e.message || e); }); }
  /* a player may send about 40 messages a second; more than that is dropped */
  allow(p){ var now = Date.now(); if(now - p.msgT > 1000){ p.msgT = now; p.msgs = 0; } p.last = now; return ++p.msgs <= 40; }

  hello(client){
    var p = this.get(client); if(!p || p.ready) return; p.ready = true; p.last = Date.now();
    var list = []; this.players.forEach(function(q){ if(q.ready && q.zone === p.zone) list.push(this.row(q)); }, this);
    client.send("welcome", {id: p.id, players: list});
    this.sendZone(p.zone, "join", this.row(p), client);
  }

  move(client, m){
    var p = this.get(client); if(!p || !p.ready || !m || !this.allow(p)) return;
    var x = +m.x, z = +m.z, rot = +m.rot;
    if(!isFinite(x) || !isFinite(z) || !isFinite(rot)) return;
    if(Math.abs(x) > LIMIT || Math.abs(z) > LIMIT){ client.send("fix", {x: p.x, z: p.z}); return; }
    if(p.zone !== "city"){   /* inside a house you must stay inside its walls */
      var lot = H.byId[p.zone.slice(2)], I = lot && H.TYPES[lot.type].int;
      if(!I || Math.abs(x) > I.w/2 + 1 || z < -I.d/2 - 8 || z > I.d/2 + 1){ client.send("fix", {x: p.x, z: p.z}); return; }
    }
    p.x = r2(x); p.z = r2(z); p.rot = r2(rot); p.run = m.run ? 1 : 0; p.dirty = true;
    if(p.car && p.car.drv){ p.car.x = p.x; p.car.z = p.z; p.car.rot = p.rot; }
  }

  wave(client){ var p = this.get(client); if(!p || !p.ready || !this.allow(p)) return; this.sendZone(p.zone, "wave", p.id, client); }

  /* {op:"enter", lot} and {op:"leave"}. The database decides who may enter (owner, approved friends, or anyone if public). */
  async zone(client, m){
    var p = this.get(client); if(!p || !p.ready || !m || typeof m.op !== "string" || !this.allow(p)) return;
    if(m.op === "enter"){
      var lot = H.byId[String(m.lot)];
      if(!lot){ client.send("zoneno", "invalid"); return; }
      if(p.zone !== "city"){ client.send("zoneno", "inside"); return; }
      if(p.car && p.car.drv){ client.send("zoneno", "driving"); return; }
      if(dist(p.x, p.z, lot.door.x, lot.door.z) > 12){ client.send("zoneno", "far"); return; }
      var res = await canEnter(p.token, lot.id);
      if(!this.players.has(client.sessionId) || p.zone !== "city") return;
      if(!res){ client.send("zoneno", "fail"); return; }
      if(!res.ok){ client.send("zoneno", res.reason || "private"); return; }
      var sp = H.spawnOf(lot.type); this.moveZone(p, "h:"+lot.id, sp.x, sp.z);
    } else if(m.op === "recheck"){
      var lot3 = H.byId[String(m.lot)]; if(lot3) await this.recheck(lot3.id);
    } else if(m.op === "decor"){
      if(p.zone !== "city") this.sendZone(p.zone, "decor", p.zone.slice(2), client);
    } else if(m.op === "leave"){
      if(p.zone === "city") return;
      var l2 = H.byId[p.zone.slice(2)]; this.moveZone(p, "city", l2 ? l2.out.x : 0, l2 ? l2.out.z : 12);
    }
  }
  /* the owner changed who may come in: anyone inside who is no longer allowed is walked back out to the front door */
  async recheck(lot){
    var zone = "h:"+lot, now = Date.now(); this.lastCheck = this.lastCheck || new Map();
    if(now - (this.lastCheck.get(lot) || 0) < 1500) return; this.lastCheck.set(lot, now);
    var inn = []; this.players.forEach(function(q){ if(q.ready && q.zone === zone) inn.push(q); });
    for(var i = 0; i < inn.length; i++){
      var q = inn[i], res = await canEnter(q.token, lot);
      if(!this.players.has(q.client.sessionId) || q.zone !== zone) continue;
      if(res && !res.ok){ var L = H.byId[lot]; this.moveZone(q, "city", L.out.x, L.out.z); try{ q.client.send("zoneno", "kicked"); }catch(e){} }
    }
  }
  moveZone(p, zone, x, z){
    this.sendZone(p.zone, "leave", p.id, p.client);
    p.zone = zone; p.x = r2(x); p.z = r2(z); p.dirty = false; p.rot = zone === "city" ? p.rot : Math.PI; p.run = 0;
    var list = []; this.players.forEach(function(q){ if(q.ready && q !== p && q.zone === zone) list.push(this.row(q)); }, this);
    p.client.send("zone", {zone: zone, id: p.id, x: p.x, z: p.z, players: list});
    this.sendZone(zone, "join", this.row(p), p.client);
  }

  async look(client){
    var p = this.get(client); if(!p || !p.ready || !this.allow(p)) return;
    var now = Date.now(); if(now - p.lookAt < 2000) return; p.lookAt = now;
    var me = await fwMe(p.token); if(!me || !this.players.has(client.sessionId)) return;
    p.look = me.look || {}; p.activeCar = me.active_car || null;
    this.sendZone(p.zone, "look", [p.id, p.look], client);
  }

  /* parked cars: {op:"spawn", bay}, {op:"in"}, {op:"out"}, {op:"remove"} */
  async car(client, m){
    var p = this.get(client); if(!p || !p.ready || !m || typeof m.op !== "string" || !this.allow(p) || p.zone !== "city") return;
    if(m.op === "spawn"){
      var b = C.WORLD.parking[m.bay | 0];
      if(!b){ client.send("carno", "fail"); return; }
      var me = await fwMe(p.token);
      if(!this.players.has(client.sessionId)) return;
      if(me){ p.look = me.look || p.look; p.activeCar = me.active_car || null; }
      else if(!p.activeCar){ client.send("carno", "fail"); return; }
      if(!p.activeCar){ client.send("carno", "nocar"); return; }
      if(!C.carSpec(p.activeCar)){ client.send("carno", "fail"); return; }
      if(!this.bayFree(b, p)){ client.send("carno", "busy"); return; }
      p.car = {id: p.activeCar, x: b.x, z: b.z, rot: b.rot, drv: false}; this.sendCar(p);
    } else if(m.op === "in"){
      if(!p.car || p.car.drv || dist(p.x, p.z, p.car.x, p.car.z) > 12) return;
      p.car.drv = true; p.car.x = p.x; p.car.z = p.z; p.car.rot = p.rot; p.dirty = true; this.sendCar(p);
    } else if(m.op === "out"){
      if(!p.car || !p.car.drv) return;
      p.car.drv = false; p.car.x = p.x; p.car.z = p.z; p.car.rot = p.rot; p.dirty = true; this.sendCar(p);
    } else if(m.op === "remove"){
      if(!p.car || p.car.drv) return;
      p.car = null; this.sendCar(p);
    }
  }
  sendCar(p){ var c = p.car; this.sendZone("city", "car", [p.id, c ? c.id : null, c ? r2(c.x) : 0, c ? r2(c.z) : 0, c ? r2(c.rot) : 0, c && c.drv ? 1 : 0], null); }
  bayFree(b, me){
    var ok = true;
    this.players.forEach(function(q){
      if(q === me || !q.ready) return;
      if(dist(q.x, q.z, b.x, b.z) < 2.6) ok = false;
      if(q.car && dist(q.car.x, q.car.z, b.x, b.z) < 3.6) ok = false;
    });
    return ok;
  }

  /* send everyone the positions that changed since the last tick */
  tick(){
    var rows = []; this.players.forEach(function(p){ if(p.ready && p.dirty){ rows.push([p.id, p.x, p.z, p.rot, p.run, p.car && p.car.drv ? 1 : 0, p.zone]); p.dirty = false; } });
    if(!rows.length) return;
    this.players.forEach(function(p){
      if(!p.ready) return; var out = rows.filter(function(r){ return r[0] !== p.id && r[6] === p.zone; });
      if(out.length){ try{ p.client.send("snap", out.map(function(r){ return r.slice(0, 6); })); }catch(e){} }
    });
  }
  /* players who have gone quiet (tab hidden, phone locked) are let go; the game reconnects them when they return */
  sweep(){
    var self = this, seen = {}; this.players.forEach(function(q){ if(q.ready && q.zone !== "city") seen[q.zone.slice(2)] = 1; });
    this.sweepT = (this.sweepT || 0) + 1; if(this.sweepT % 6 === 0) Object.keys(seen).forEach(function(l){ self.safe(self.recheck(l)); });   /* every minute, while anyone is inside */
    var now = Date.now(), old = [];
    this.players.forEach(function(p){ if(now - p.last > IDLE_MS) old.push(p); });
    old.forEach(function(p){ try{ p.client.leave(4001); }catch(e){} });
  }
}

module.exports = {FreeWorldRoom: FreeWorldRoom, online: online};
