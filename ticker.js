/* Wrestling Buzz NEWS TICKER: moving news in the header, beside the logo (the logo is never touched).
   The messages come from the database table site_news and are managed in the admin area (Story manager > News ticker).
   Run site-news.sql once in Supabase. If there is no news, the ticker hides itself. */
(function(){
"use strict";
if(typeof SUPABASE_URL === "undefined" || typeof SUPABASE_KEY === "undefined") return;
var KEY = "wb_news_v1", API = SUPABASE_URL+"/rest/v1/site_news?select=id,text,link,ends_at&active=eq.true&order=sort.asc,created_at.desc";
var host = null, view = null, track = null, row = null, items = [], rotT = 0, lastFetch = 0, SPEED = 55;
var mq = window.matchMedia ? matchMedia("(min-width: 768px)") : null;
var reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

function h(t, c, x){ var e = document.createElement(t); if(c) e.className = c; if(x != null) e.textContent = x; return e; }
function safeLink(l){ l = String(l || "").trim(); return /^(#[a-z0-9_-]+|https?:\/\/\S+)$/i.test(l) ? l : ""; }
var CSS = [
"#wb-ticker{display:flex;align-items:center;gap:8px;flex:1 1 0;min-width:0;height:34px;margin-left:6px;overflow:hidden}",
"#wb-ticker[hidden]{display:none}",
"#wb-ticker .tk-tag{flex:none;font-family:var(--display);font-size:13px;letter-spacing:.14em;background:var(--crimson);color:#fff;padding:3px 8px 2px;border-radius:4px;line-height:1.1}",
"#wb-ticker .tk-view{flex:1 1 0;min-width:0;overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 7%,#000 93%,transparent);mask-image:linear-gradient(90deg,transparent,#000 7%,#000 93%,transparent)}",
"#wb-ticker .tk-track{display:inline-flex;white-space:nowrap;will-change:transform;animation:wbtk linear infinite}",
"#wb-ticker:hover .tk-track,#wb-ticker:active .tk-track,#wb-ticker:focus-within .tk-track{animation-play-state:paused}",
"#wb-ticker .tk-set{display:inline-flex}",
"#wb-ticker .tk-i{font-size:14px;font-weight:700;color:var(--rope);text-decoration:none;padding-right:26px;line-height:34px}",
"#wb-ticker .tk-i::after{content:'\\2022';color:var(--crimson);padding-left:26px}",
"#wb-ticker a.tk-i{text-decoration:underline;text-decoration-color:rgba(255,255,255,.35);text-underline-offset:3px}",
"#wb-ticker.rot .tk-track{animation:none;transform:none}#wb-ticker.rot .tk-i{overflow:hidden;text-overflow:ellipsis;max-width:100%;display:block;padding:0}#wb-ticker.rot .tk-i::after{content:none}",
"@keyframes wbtk{from{transform:translateX(0)}to{transform:translateX(-50%)}}",
"#wb-tk-row.wrap{display:block;min-height:0;padding-top:0;padding-bottom:3px}#wb-tk-row[hidden]{display:none}#wb-tk-row #wb-ticker{margin:0;height:30px}#wb-tk-row .tk-i{line-height:30px}"
].join("\n");

function build(){
  if(host) return true;
  var wrap = document.querySelector(".bar .wrap"); if(!wrap) return false;
  var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  host = h("div"); host.id = "wb-ticker"; host.hidden = true; host.setAttribute("role", "region"); host.setAttribute("aria-label", "Latest news");
  host.appendChild(h("span", "tk-tag", "NEWS")); view = h("div", "tk-view"); track = h("div", "tk-track"); view.appendChild(track); host.appendChild(view);
  place();
  if(mq){ if(mq.addEventListener) mq.addEventListener("change", function(){ place(); layout(); }); else if(mq.addListener) mq.addListener(function(){ place(); layout(); }); }
  window.addEventListener("resize", function(){ clearTimeout(build.rt); build.rt = setTimeout(layout, 250); });
  return true;
}
/* phones: beside the logo.  Computers (the menu takes the row): a thin strip right under it. The logo and menu are never moved. */
function place(){
  var wrap = document.querySelector(".bar .wrap"); if(!wrap || !host) return;
  if(mq && mq.matches){
    if(!row){ row = h("div", "wrap"); row.id = "wb-tk-row"; wrap.parentNode.insertBefore(row, wrap.nextSibling); }
    row.appendChild(host); row.hidden = host.hidden;
  } else {
    var logo = wrap.querySelector(".logo"); wrap.insertBefore(host, logo ? logo.nextSibling : wrap.firstChild); if(row) row.hidden = true;
  }
}
function mkItem(it){
  var l = safeLink(it.link), e;
  if(l){ e = h("a", "tk-i", it.text); e.href = l; if(/^https?:/i.test(l)){ e.target = "_blank"; e.rel = "noopener noreferrer"; } }
  else e = h("span", "tk-i", it.text);
  return e;
}
function layout(){
  if(!host || host.hidden || !items.length) return;
  clearTimeout(rotT); host.classList.toggle("rot", reduce);
  while(track.firstChild) track.removeChild(track.firstChild);
  if(reduce){   /* people who ask for less motion get one message at a time */
    var i = 0, show = function(){ while(track.firstChild) track.removeChild(track.firstChild); track.appendChild(mkItem(items[i % items.length])); i++; rotT = setTimeout(show, 5000); }; show(); return;
  }
  var set = h("div", "tk-set"); items.forEach(function(it){ set.appendChild(mkItem(it)); }); track.appendChild(set);
  requestAnimationFrame(function(){
    var vw = view.clientWidth || 160, w = set.scrollWidth;
    if(w < vw+40){ set.style.minWidth = (vw+40)+"px"; w = vw+40; }
    var twin = set.cloneNode(true); twin.setAttribute("aria-hidden", "true"); Array.prototype.forEach.call(twin.querySelectorAll("a"), function(a){ a.tabIndex = -1; }); track.appendChild(twin);
    track.style.animationDuration = Math.max(10, w/SPEED)+"s";
  });
}
function render(list){
  if(!build()) return;
  var now = Date.now(); items = (list || []).filter(function(r){ return r && r.text && (!r.ends_at || new Date(r.ends_at).getTime() > now); });
  host.hidden = !items.length; if(row && mq && mq.matches) row.hidden = host.hidden; layout();
}
function refresh(){
  lastFetch = Date.now();
  return fetch(API, {headers:{apikey:SUPABASE_KEY}}).then(function(r){ return r.ok ? r.json() : Promise.reject(new Error("news")); }).then(function(rows){
    try{ localStorage.setItem(KEY, JSON.stringify({t:Date.now(), rows:rows})); }catch(e){}
    render(rows);
  }).catch(function(){ /* keep whatever is showing */ });
}
function start(){
  try{ var c = JSON.parse(localStorage.getItem(KEY) || "null"); if(c && c.rows) render(c.rows); }catch(e){}
  refresh();
  setInterval(function(){ if(!document.hidden) refresh(); }, 5*60*1000);
  document.addEventListener("visibilitychange", function(){ if(!document.hidden && Date.now()-lastFetch > 120000) refresh(); });
}
window.WBTicker = {refresh:refresh};
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
