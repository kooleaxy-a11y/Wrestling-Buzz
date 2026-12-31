/* WRESTLING BUZZ: HAPPY NEW YEAR THEME for the website (home screen and every page).
   Fireworks, a gold shimmer ribbon, a gold glow on the screen edges and a live countdown to midnight that turns into "HAPPY NEW YEAR 2027!".
   Drop-in: add <script src="wb-newyear.js" defer></script> before </body>. It does not touch your page code.
   It switches itself OFF at the start of 2 January 2027 (the visitor's own clock), so nothing needs changing back.
   To turn it off by hand: set ENABLED = false below, or remove the script line. */
(function(){
"use strict";
var ENABLED = true, MID = new Date(2027, 0, 1, 0, 0, 0).getTime(), END = new Date(2027, 0, 2, 0, 0, 0).getTime();
if(!ENABLED || Date.now() >= END || window.__wbNY) return; window.__wbNY = true;
var made = [], raf = 0, cv = null, cx = null, W = 0, H = 0, last = 0, parts = [], nextBurst = 0, tick = 0, chip = null, calm = false;
var COLS = ["255,215,106", "255,255,255", "255,90,90", "90,220,255", "255,120,230", "140,255,160"];
function el(tag, css, txt){ var e = document.createElement(tag); if(css) e.style.cssText = css; if(txt != null) e.textContent = txt; return e; }
function add(e){ document.body.appendChild(e); made.push(e); return e; }
function size(){ W = window.innerWidth; H = window.innerHeight; cv.width = W; cv.height = H; }
function burst(x, y, big){
  var n = big ? 90 : 56, col = COLS[(Math.random()*COLS.length)|0], col2 = COLS[(Math.random()*COLS.length)|0], i, a, v;
  for(i = 0; i < n; i++){ a = Math.random()*6.2832; v = (big ? 80 : 55) + Math.random()*(big ? 190 : 130); parts.push({x:x, y:y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, life:1, d:0.5 + Math.random()*0.5, c:(i % 3 === 0 ? col2 : col)}); }
}
function loop(t){
  raf = requestAnimationFrame(loop); if(document.hidden){ last = t; return; }
  var dt = Math.min(0.05, (t - last)/1000 || 0.016), i, p; last = t;
  cx.globalCompositeOperation = "destination-out"; cx.fillStyle = "rgba(0,0,0,0.22)"; cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = "lighter";
  nextBurst -= dt; if(nextBurst <= 0 && !(window.FWNewYear && window.FWNewYear.active && window.FWNewYear.active())){ burst(W*(0.15 + Math.random()*0.7), H*(0.12 + Math.random()*0.35), false); nextBurst = 1.4 + Math.random()*1.6; }
  for(i = parts.length - 1; i >= 0; i--){ p = parts[i]; p.vy += 120*dt; p.vx *= 0.985; p.x += p.vx*dt; p.y += p.vy*dt; p.life -= dt*p.d;
    if(p.life <= 0){ parts.splice(i, 1); continue; } cx.fillStyle = "rgba(" + p.c + "," + Math.max(0, p.life).toFixed(2) + ")"; cx.fillRect(p.x, p.y, 2.4, 2.4); }
  if(Date.now() >= END) off();
}
function countdown(){
  if(!chip) return; var now = Date.now(), ms = MID - now, d, h, m, s;
  if(ms <= 0){ if(!chip.__done){ chip.__done = true; chip.textContent = "\uD83C\uDF89 HAPPY NEW YEAR 2027! \uD83C\uDF89"; chip.style.background = "linear-gradient(135deg,#7a5a10,#ffd76a)"; chip.style.color = "#1a1004";
      if(!calm && cv){ for(var k = 0; k < 5; k++) setTimeout(function(){ burst(W*(0.15 + Math.random()*0.7), H*(0.1 + Math.random()*0.35), true); }, k*350); } } return; }
  d = Math.floor(ms/86400000); h = Math.floor(ms%86400000/3600000); m = Math.floor(ms%3600000/60000); s = Math.floor(ms%60000/1000);
  chip.textContent = "\uD83C\uDF86 NEW YEAR IN " + (d > 0 ? d + "d " : "") + h + "h " + m + "m" + (d === 0 ? " " + s + "s" : "");
}
function off(){ cancelAnimationFrame(raf); clearInterval(tick); window.removeEventListener("resize", size); made.forEach(function(e){ if(e.parentNode) e.parentNode.removeChild(e); }); made = []; chip = null; window.__wbNY = false; }
function on(){
  try{ calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){}
  var st = add(el("style")); st.textContent = "@keyframes wbnyl{0%{background-position:0 0}100%{background-position:216px 0}}@keyframes wbnyb{0%{transform:translateY(-130%)}12%,86%{transform:translateY(0)}100%{transform:translateY(-130%)}}";
  var rib = add(el("div", "position:fixed;left:0;right:0;top:0;height:12px;z-index:99990;pointer-events:none;background:repeating-linear-gradient(90deg,#b8892e 0 36px,#ffd76a 36px 72px,#ffffff 72px 90px,#ffd76a 90px 108px);background-size:216px 12px;box-shadow:0 0 14px rgba(255,215,106,.8)" + (calm ? "" : ";animation:wbnyl 4s linear infinite"))); rib.id = "wb-ny-ribbon";
  add(el("div", "position:fixed;inset:0;z-index:99989;pointer-events:none;box-shadow:inset 0 0 90px rgba(255,215,106,.26),inset 0 -40px 90px rgba(140,90,255,.18)"));
  chip = add(el("div", "position:fixed;left:50%;transform:translateX(-50%);top:62px;z-index:99991;pointer-events:none;padding:7px 16px;border-radius:999px;background:rgba(18,12,12,.9);border:1.5px solid #ffd76a;color:#ffd76a;font:900 13px Impact,system-ui,sans-serif;letter-spacing:.08em;white-space:nowrap;box-shadow:0 0 16px rgba(255,215,106,.5)")); countdown();
  var seen = false; try{ seen = sessionStorage.getItem("wbny_seen") === "1"; sessionStorage.setItem("wbny_seen", "1"); }catch(e){}
  if(!seen){ var b = add(el("div", "position:fixed;left:12px;right:12px;top:96px;z-index:99991;pointer-events:none;text-align:center;padding:14px 12px;border-radius:16px;background:linear-gradient(135deg,#1a1030,#5a3c00);border:2px solid #ffd76a;color:#fff;font:900 17px/1.3 Impact,system-ui,sans-serif;letter-spacing:.05em;box-shadow:0 0 28px rgba(255,215,106,.6);animation:wbnyb 7s forwards", "\uD83C\uDF86 HAPPY NEW YEAR FROM WRESTLING BUZZ! \uD83C\uDF86"));
    b.appendChild(el("div", "font:600 13px system-ui;letter-spacing:0;margin-top:4px;color:#ffe9b8", "Thank you for an amazing year. 2027 is going to be even bigger!")); setTimeout(function(){ if(b.parentNode) b.parentNode.removeChild(b); }, 7200); }
  tick = setInterval(function(){ countdown(); if(Date.now() >= END) off(); }, 1000);
  if(calm) return;
  cv = add(el("canvas", "position:fixed;inset:0;width:100%;height:100%;z-index:99988;pointer-events:none")); size(); cx = cv.getContext("2d"); window.addEventListener("resize", size);
  last = performance.now(); raf = requestAnimationFrame(loop);
}
if(document.body) on(); else document.addEventListener("DOMContentLoaded", on);
})();
