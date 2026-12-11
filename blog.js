/* WRESTLING BUZZ blog: reading progress, contents, sharing, "continue reading", saved posts, filters.
   Works on blog.html and on every blog-*.html article. Progress is kept in this browser only. */
(function(){
"use strict";
var KEY = "wb_blog_v1";
function load(){ try{ return JSON.parse(localStorage.getItem(KEY)) || {}; }catch(e){ return {}; } }
function save(d){ try{ localStorage.setItem(KEY, JSON.stringify(d)); }catch(e){} }
function slugOf(href){ var m = /blog-[a-z0-9-]+\.html/.exec(href || ""); return m ? m[0] : ""; }
function $(s, r){ return (r || document).querySelector(s); }
function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function toast(msg){
  var t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
  document.body.appendChild(t); setTimeout(function(){ t.remove(); }, 1800);
}

/* ---------- shared: decorate any post card with read / saved state ---------- */
function decorateCards(){
  var d = load();
  $$("a.card").forEach(function(c){
    var s = slugOf(c.getAttribute("href")); if(!s) return;
    var r = d[s] || {}, old = $(".pill", c); if(old) old.remove();
    var pbar = $(".pbar", c); if(pbar) pbar.remove();
    c.classList.toggle("is-read", !!r.done);
    var pill = null;
    if(r.done){ pill = ["read", "Read"]; }
    else if(r.p > 4){ pill = ["cont", "Continue"]; }
    else if(c.getAttribute("data-new") === "1"){ pill = ["new", "New"]; }
    if(r.saved && !r.done && !(r.p > 4)){ pill = ["cont", "Saved"]; }
    if(pill){ var p = document.createElement("span"); p.className = "pill " + pill[0]; p.textContent = pill[1]; c.appendChild(p); }
    if(!r.done && r.p > 4){ var b = document.createElement("div"); b.className = "pbar"; b.innerHTML = "<i style='width:" + Math.min(100, r.p) + "%'></i>"; c.appendChild(b); }
  });
}

/* ---------- article page ---------- */
function article(){
  var art = $("article"); if(!art) return;
  var slug = slugOf(location.pathname) || slugOf(location.href);
  var bar = $("#bar"), up = $("#up");

  // contents list
  var list = $("#toc-list"), hs = $$("h2", art);
  hs.forEach(function(h, i){ if(!h.id) h.id = "s" + (i + 1) + "-" + h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40); });
  if(list){
    hs.forEach(function(h){ var li = document.createElement("li"), a = document.createElement("a"); a.href = "#" + h.id; a.textContent = h.textContent; li.appendChild(a); list.appendChild(li); });
    if(window.matchMedia("(max-width:700px)").matches){ var toc = $("#toc"); if(toc) toc.removeAttribute("open"); }
  }
  var links = list ? $$("a", list) : [];

  // share buttons
  var url = location.href.split("#")[0], title = ($("h1", art) || {}).textContent || document.title;
  var wa = $("#share-wa"); if(wa) wa.href = "https://wa.me/?text=" + encodeURIComponent(title + " " + url);
  var cp = $("#share-copy");
  if(cp) cp.addEventListener("click", function(){
    function ok(){ toast("Link copied"); }
    if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(url).then(ok, function(){ toast("Copy failed. Long-press the address bar."); }); }
    else{ toast("Copy the link from your address bar"); }
  });

  // save for later
  var sh = $(".share"), sv = null;
  function paintSave(){ var d = load(), on = !!(d[slug] && d[slug].saved); if(sv){ sv.textContent = on ? "Saved for later" : "Save for later"; sv.classList.toggle("on", on); sv.setAttribute("aria-pressed", on); } }
  if(sh && slug){
    sv = document.createElement("button"); sv.type = "button"; sv.className = "btn ghost";
    sv.addEventListener("click", function(){ var d = load(); d[slug] = d[slug] || {}; d[slug].saved = !d[slug].saved; save(d); paintSave(); toast(d[slug].saved ? "Saved. Find it on the Blog page." : "Removed from saved"); });
    sh.appendChild(sv); paintSave();
  }

  // progress + remember where the reader got to
  var d0 = load(), prev = (d0[slug] && d0[slug].p) || 0, maxP = prev, ticking = false, restored = false;
  function onScroll(){
    if(ticking) return; ticking = true;
    requestAnimationFrame(function(){
      ticking = false;
      var r = art.getBoundingClientRect(), total = art.offsetHeight - window.innerHeight * 0.6;
      var pct = Math.max(0, Math.min(100, Math.round((-r.top + 80) / Math.max(total, 1) * 100)));
      if(bar) bar.style.width = pct + "%";
      if(up) up.classList.toggle("show", window.scrollY > 700);
      if(links.length){ var cur = null; hs.forEach(function(h){ if(h.getBoundingClientRect().top < 140) cur = h.id; }); links.forEach(function(a){ a.classList.toggle("cur", a.getAttribute("href") === "#" + cur); }); }
      if(pct > maxP){ maxP = pct; persist(); }
    });
  }
  var pt = null;
  function persist(){
    if(!slug) return; clearTimeout(pt);
    pt = setTimeout(function(){
      var d = load(); var r = d[slug] || {};
      r.p = Math.max(r.p || 0, maxP); r.t = Date.now(); if(r.p >= 92) r.done = true;
      d[slug] = r; d._last = slug; save(d);
    }, 400);
  }
  window.addEventListener("scroll", onScroll, {passive:true}); window.addEventListener("resize", onScroll);
  if(up) up.addEventListener("click", function(){ window.scrollTo({top:0, behavior:"smooth"}); });
  window.addEventListener("pagehide", function(){ clearTimeout(pt); if(!slug) return; var d = load(), r = d[slug] || {}; r.p = Math.max(r.p || 0, maxP); r.t = Date.now(); if(r.p >= 92) r.done = true; d[slug] = r; d._last = slug; save(d); });

  // offer to jump back to where they left off
  if(slug && prev > 8 && prev < 92 && !location.hash){
    var tgt = art.offsetTop + (art.offsetHeight - window.innerHeight * 0.6) * (prev / 100);
    var box = document.createElement("div"); box.className = "toast"; box.style.cssText = "display:flex;gap:12px;align-items:center;bottom:calc(76px + env(safe-area-inset-bottom,0px))";
    box.innerHTML = "<span>Pick up where you left off?</span>";
    var go = document.createElement("button"); go.type = "button"; go.textContent = "Resume"; go.style.cssText = "background:var(--crimson);color:#fff;border:0;border-radius:999px;padding:6px 14px;font-weight:700;cursor:pointer;min-height:36px";
    go.addEventListener("click", function(){ window.scrollTo({top:tgt, behavior:"smooth"}); box.remove(); });
    box.appendChild(go); document.body.appendChild(box); setTimeout(function(){ box.remove(); }, 8000);
  }
  // mark the posts below as read / continue
  $$(".related .card").forEach(function(c){ var s = slugOf(c.getAttribute("href")); if(s){ var b = c.getAttribute("data-cat"); c.setAttribute("data-new", "0"); } });
  decorateCards(); onScroll();
}

/* ---------- blog home ---------- */
function home(){
  var grid = $("#all"); if(!grid) return;
  var cards = $$("a.card", grid), q = $("#q"), chips = $$(".chip"), cnt = $("#count"), emp = $("#empty");
  var cat = "All", d = load();

  // "New" = published within the last 14 days
  var now = Date.now();
  cards.forEach(function(c){ var t = Date.parse(c.getAttribute("data-date")); c.setAttribute("data-new", (t && now - t < 14 * 864e5) ? "1" : "0"); });
  decorateCards();

  // resume strip: last unfinished post
  var last = d._last, r = last && d[last], res = $("#resume");
  if(res && r && !r.done && r.p > 4){
    var c = cards.filter(function(x){ return slugOf(x.getAttribute("href")) === last; })[0];
    if(c){
      res.href = "/" + last; res.querySelector(".ico").textContent = c.querySelector(".art").textContent;
      res.querySelector("b").textContent = c.querySelector("h3").textContent;
      res.querySelector("small").textContent = "Continue reading, " + Math.round(r.p) + "% done";
      res.classList.add("show");
    }
  }

  // saved filter, categories, search
  var savedN = cards.filter(function(c){ var x = d[slugOf(c.getAttribute("href"))]; return x && x.saved; }).length;
  var sb = $("#chip-saved"); if(sb){ sb.hidden = !savedN; sb.textContent = "Saved (" + savedN + ")"; }
  function apply(){
    var term = (q.value || "").trim().toLowerCase(), n = 0;
    cards.forEach(function(c){
      var s = slugOf(c.getAttribute("href")), x = d[s] || {};
      var okCat = cat === "All" || (cat === "Saved" ? !!x.saved : cat === "Unread" ? !x.done : c.getAttribute("data-cat") === cat);
      var okQ = !term || (c.getAttribute("data-search") || "").indexOf(term) > -1;
      var show = okCat && okQ; c.style.display = show ? "" : "none"; if(show) n++;
    });
    cnt.textContent = n + (n === 1 ? " guide" : " guides");
    emp.classList.toggle("show", n === 0);
  }
  chips.forEach(function(ch){ ch.addEventListener("click", function(){
    cat = ch.getAttribute("data-cat"); chips.forEach(function(o){ o.setAttribute("aria-pressed", o === ch ? "true" : "false"); }); apply();
  }); });
  q.addEventListener("input", apply);
  var rs = $("#reset"); if(rs) rs.addEventListener("click", function(){ q.value = ""; cat = "All"; chips.forEach(function(o){ o.setAttribute("aria-pressed", o.getAttribute("data-cat") === "All" ? "true" : "false"); }); apply(); });

  // start-here path ticks
  $$(".path a").forEach(function(a){ var x = d[slugOf(a.getAttribute("href"))]; if(x && x.done) a.classList.add("done"); });
  apply();
}

function init(){ article(); home(); var up = $("#up"); if(up && !$("article")){ window.addEventListener("scroll", function(){ up.classList.toggle("show", window.scrollY > 700); }, {passive:true}); up.addEventListener("click", function(){ window.scrollTo({top:0, behavior:"smooth"}); }); } }
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
