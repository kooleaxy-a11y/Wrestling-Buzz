/* Wrestling Buzz: replaces the letter badges (Q, P, S, V, #, N, B, C) on the home "Jump in" cards with icons.
   Drop-in: add <script src="wb-icons.js" defer></script> before </body>. It finds each badge by the card title next to it,
   so it needs no changes to your existing code, and it keeps working when the page redraws. */
(function(){
"use strict";
function svg(inner){ return '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;margin:auto">' + inner + '</svg>'; }
var ICONS = {
  "wwe quiz":      svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.6 2.4c-.8.4-1.1.9-1.1 1.8"/><circle cx="12" cy="17" r=".6" fill="#fff"/>'),
  "promoter mode": svg('<path d="M4 21V8l8-5 8 5v13"/><path d="M2 21h20"/><path d="M9 21v-6h6v6"/><path d="M9 10h.01M12 10h.01M15 10h.01"/>'),
  "story mode":    svg('<path d="M2 5.5C4.5 4 8.5 4 12 6c3.5-2 7.5-2 10-.5V19c-2.5-1.5-6.5-1.5-10 .5-3.5-2-7.5-2-10-.5z"/><path d="M12 6v13.5"/>'),
  "predictions":   svg('<circle cx="12" cy="10" r="7"/><path d="M8 10.5c1-2 3-3 5-2.5"/><path d="M6 21c1-2.5 3-3.5 6-3.5s5 1 6 3.5z"/>'),
  "leaderboard":   svg('<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4c0 3 1 4.5 3 5M17 6h3c0 3-1 4.5-3 5"/><path d="M12 14v4M8 21h8M9.5 18h5"/>'),
  "wwe news":      svg('<path d="M4 4h13a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2z"/><path d="M19 8h2v10a2 2 0 0 1-2 2"/><path d="M8 8h7M8 12h7M8 16h4"/>'),
  "blog":          svg('<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14 7l3 3"/><path d="M4 20h4"/>'),
  "community":     svg('<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>')
};
var LETTERS = {"Q":1, "P":1, "S":1, "V":1, "#":1, "N":1, "B":1, "C":1};
function titleFor(el){
  var up = el.parentElement, depth = 0, t, k, txt;
  while(up && depth < 4){ txt = (up.textContent || "").toLowerCase();
    for(k in ICONS){ if(txt.indexOf(k) >= 0){ t = k; break; } }
    if(t){
      /* make sure this ancestor is one card (it must not hold several titles) */
      var n = 0; for(k in ICONS){ if(txt.indexOf(k) >= 0) n++; }
      if(n === 1) return t;
      return null;
    }
    up = up.parentElement; depth++; }
  return null;
}
function run(){
  var all = document.querySelectorAll("*"), i, el, tx, t;
  for(i = 0; i < all.length; i++){ el = all[i];
    if(el.children.length || el.getAttribute("data-wbicon")) continue;
    tx = (el.textContent || "").trim();
    if(tx.length !== 1 || !LETTERS[tx]) continue;
    t = titleFor(el); if(!t) continue;
    el.innerHTML = ICONS[t]; el.setAttribute("data-wbicon", "1"); el.style.display = "flex"; el.style.alignItems = "center"; el.style.justifyContent = "center"; }
}
var timer = null;
function soon(){ clearTimeout(timer); timer = setTimeout(run, 60); }
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
try{ new MutationObserver(soon).observe(document.body || document.documentElement, {childList:true, subtree:true}); }catch(e){}
})();
