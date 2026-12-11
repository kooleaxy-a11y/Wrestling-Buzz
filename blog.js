/* Wrestling Buzz blog: reading bar, contents list, share buttons, filter and search. No tracking, no libraries. */
(function(){
  var bar = document.getElementById("bar"), up = document.getElementById("up");
  function onScroll(){ var h = document.documentElement, max = h.scrollHeight - h.clientHeight; if(bar) bar.style.width = (max > 0 ? Math.min(100, h.scrollTop*100/max) : 0) + "%"; if(up) up.style.display = h.scrollTop > 700 ? "block" : "none"; }
  window.addEventListener("scroll", onScroll, {passive:true}); onScroll(); if(up) up.addEventListener("click", function(){ window.scrollTo({top:0, behavior:"smooth"}); });
  /* contents list from the headings */
  var toc = document.getElementById("toc-list"), art = document.querySelector("article");
  if(toc && art){ var hs = art.querySelectorAll("h2"); if(hs.length < 3){ var box = document.getElementById("toc"); if(box) box.style.display = "none"; }
    hs.forEach(function(h, i){ if(!h.id) h.id = "s" + (i + 1); var li = document.createElement("li"), a = document.createElement("a"); a.href = "#" + h.id; a.textContent = h.textContent; li.appendChild(a); toc.appendChild(li); }); }
  /* share */
  var wa = document.getElementById("share-wa"), cp = document.getElementById("share-copy"), url = location.href.split("#")[0], title = document.title;
  if(wa) wa.href = "https://wa.me/?text=" + encodeURIComponent(title + " " + url);
  if(cp) cp.addEventListener("click", function(){ var done = function(){ cp.textContent = "Link copied!"; setTimeout(function(){ cp.textContent = "Copy link"; }, 1800); };
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, done); else { var t = document.createElement("textarea"); t.value = url; document.body.appendChild(t); t.select(); try{ document.execCommand("copy"); }catch(e){} document.body.removeChild(t); done(); } });
  /* filter and search on the blog home */
  var grid = document.getElementById("grid"); if(!grid) return;
  var cards = [].slice.call(grid.querySelectorAll(".card")), chips = [].slice.call(document.querySelectorAll(".chip")), q = document.getElementById("q"), cat = "all", empty = document.getElementById("empty");
  function apply(){ var term = q ? q.value.trim().toLowerCase() : "", shown = 0;
    cards.forEach(function(c){ var ok = (cat === "all" || c.getAttribute("data-cat") === cat) && (!term || c.textContent.toLowerCase().indexOf(term) >= 0); c.style.display = ok ? "" : "none"; if(ok) shown++; });
    if(empty) empty.style.display = shown ? "none" : "block"; }
  chips.forEach(function(ch){ ch.addEventListener("click", function(){ cat = ch.getAttribute("data-cat"); chips.forEach(function(x){ x.classList.toggle("on", x === ch); }); apply(); }); });
  if(q) q.addEventListener("input", apply);
})();
