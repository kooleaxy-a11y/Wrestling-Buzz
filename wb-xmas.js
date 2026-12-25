/* WRESTLING BUZZ: CHRISTMAS THEME for the website (home screen and every page).
   Falling snow, a blinking light garland across the top, a red and green glow on the screen edges and a Merry Christmas banner.
   Drop-in: add <script src="wb-xmas.js" defer></script> before </body>. It does not touch your page code.
   It switches itself OFF at midnight at the end of 25 December 2026 (the visitor's own clock), so nothing needs changing back.
   To turn it off by hand: set ENABLED = false below, or remove the script line. */
(function(){
"use strict";
var ENABLED = true, END = new Date(2026, 11, 26, 0, 0, 0).getTime();
if(!ENABLED || Date.now() >= END || window.__wbXmas) return; window.__wbXmas = true;
var made = [], raf = 0, flakes = [], cv = null, cx = null, W = 0, H = 0, last = 0, timer = 0;
function el(tag, css, txt){ var e = document.createElement(tag); if(css) e.style.cssText = css; if(txt != null) e.textContent = txt; return e; }
function add(e){ document.body.appendChild(e); made.push(e); return e; }
function size(){ W = cv.width = window.innerWidth; H = cv.height = window.innerHeight; }
function loop(t){
  raf = requestAnimationFrame(loop); if(document.hidden) { last = t; return; }
  var dt = Math.min(0.05, (t - last)/1000 || 0.016); last = t; cx.clearRect(0, 0, W, H); cx.fillStyle = "rgba(255,255,255,0.9)";
  for(var i = 0; i < flakes.length; i++){ var f = flakes[i]; f.y += f.v*dt; f.p += dt*f.s; f.x += Math.sin(f.p)*18*dt;
    if(f.y > H + 6){ f.y = -6; f.x = Math.random()*W; } if(f.x > W + 6) f.x = -6; if(f.x < -6) f.x = W + 6;
    cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 6.2832); cx.fill(); }
  if(Date.now() >= END) off();
}
function off(){ cancelAnimationFrame(raf); clearInterval(timer); window.removeEventListener("resize", size); made.forEach(function(e){ if(e.parentNode) e.parentNode.removeChild(e); }); made = []; window.__wbXmas = false; }
function on(){
  var calm = false; try{ calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){}
  var st = add(el("style")); st.textContent = "@keyframes wbxl{0%,100%{opacity:1}50%{opacity:.35}}@keyframes wbxb{0%{transform:translateY(-130%)}12%,86%{transform:translateY(0)}100%{transform:translateY(-130%)}}";
  if(!document.getElementById("wb-xmas-ribbon")){
    var rib = add(el("div", "position:fixed;left:0;right:0;top:0;height:12px;z-index:99990;pointer-events:none;background:repeating-linear-gradient(90deg,#e01b32 0 18px,#2fbf5a 18px 36px,#ffd76a 36px 54px,#4fa3ff 54px 72px);opacity:.95;box-shadow:0 0 14px rgba(255,215,106,.7)" + (calm ? "" : ";animation:wbxl 1.1s infinite"))); rib.id = "wb-xmas-ribbon";
    var glow = add(el("div", "position:fixed;inset:0;z-index:99989;pointer-events:none;box-shadow:inset 0 0 90px rgba(224,27,50,.28),inset 0 -40px 90px rgba(47,191,90,.16)")); glow.id = "wb-xmas-glow"; }
  var seen = false; try{ seen = sessionStorage.getItem("fwxmas_seen") === "1"; sessionStorage.setItem("fwxmas_seen", "1"); }catch(e){}
  if(!seen){ var b = add(el("div", "position:fixed;left:12px;right:12px;top:78px;z-index:99991;pointer-events:none;text-align:center;padding:14px 12px;border-radius:16px;background:linear-gradient(135deg,#8f0f22,#146b36);border:2px solid #ffd76a;color:#fff;font:900 17px/1.3 Impact,system-ui,sans-serif;letter-spacing:.05em;box-shadow:0 0 28px rgba(255,215,106,.55);animation:wbxb 7s forwards", "\uD83C\uDF84 MERRY CHRISTMAS FROM WRESTLING BUZZ! \uD83C\uDF85"));
    b.appendChild(el("div", "font:600 13px system-ui;letter-spacing:0;margin-top:4px;color:#ffe9b8", "Happy holidays, champions! Thank you for being part of the family.")); setTimeout(function(){ if(b.parentNode) b.parentNode.removeChild(b); }, 7200); }
  if(calm) return;
  cv = add(el("canvas", "position:fixed;inset:0;width:100%;height:100%;z-index:99988;pointer-events:none")); size(); cx = cv.getContext("2d"); window.addEventListener("resize", size);
  var n = Math.round(Math.min(110, Math.max(50, window.innerWidth/7))), i; for(i = 0; i < n; i++) flakes.push({x:Math.random()*W, y:Math.random()*H, r:1 + Math.random()*2.6, v:22 + Math.random()*46, p:Math.random()*6.28, s:0.6 + Math.random()*1.2});
  last = performance.now(); raf = requestAnimationFrame(loop); timer = setInterval(function(){ if(Date.now() >= END) off(); }, 20000);
}
if(document.body) on(); else document.addEventListener("DOMContentLoaded", on);
})();
