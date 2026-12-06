/* Wrestling Buzz STORY MODE (comic series, reader, reading progress, rewards, admin manager).
   Loaded by index.html after the main script. Uses the site's own sign-in, XP, badges and admin sign-in.
   Needs story-mode.sql to be run once in Supabase. Nothing is hardcoded: all series, seasons, episodes and pages
   come from the database. */
(function(){
"use strict";
var DAY_KEY = "wb_story_prog_v1", MODE_KEY = "wb_story_mode_v1", EP_XP = 25;
var STATUS_LABEL = {draft:"Draft", published:"Published", scheduled:"Scheduled", coming_soon:"Coming soon"};
var ALIGN = {face:"Face", heel:"Heel", tweener:"Tweener"};

/* ---------- small helpers ---------- */
function h(tag, cls, text){ var e = document.createElement(tag); if(cls) e.className = cls; if(text !== undefined && text !== null) e.textContent = text; return e; }
function clear(n){ while(n.firstChild) n.removeChild(n.firstChild); return n; }
function A(n, attrs){ Object.keys(attrs).forEach(function(k){ n.setAttribute(k, attrs[k]); }); return n; }
function lget(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function lset(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
function slugify(t){ return String(t||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60); }
function dayStr(){ var d = new Date(), p = function(n){ return (n<10?"0":"")+n; }; return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate()); }
function fmtWhen(iso){ try{ return new Date(iso).toLocaleString(undefined, {weekday:"short", day:"numeric", month:"short", hour:"numeric", minute:"2-digit"}); }catch(e){ return ""; } }
function say(t){ try{ toast(t); }catch(e){} }
function signedIn(){ try{ return !!readSession(); }catch(e){ return false; } }
function isAdminTok(){ try{ return !!modToken(); }catch(e){ return false; } }

/* ---------- styles ---------- */
var CSS = [
".st-wrap{padding:14px 0 90px}",
".st-top{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:6px}",
".st-eye{font-family:var(--display);letter-spacing:.14em;color:var(--crimson);font-size:15px}",
".st-top h2{margin:0}",
".st-btns{display:flex;gap:8px;flex-wrap:wrap}",
".st-b{display:inline-flex;align-items:center;justify-content:center;gap:6px;background:var(--crimson);color:#fff;border:0;border-radius:10px;padding:10px 18px;min-height:44px;font-family:var(--display);font-size:18px;letter-spacing:.05em;cursor:pointer;text-decoration:none;text-align:center}",
".st-b:hover{background:#F0273E}.st-b:disabled{opacity:.5;cursor:not-allowed}",
".st-b.ghost{background:transparent;border:2px solid var(--line);color:var(--rope)}.st-b.ghost:hover{border-color:var(--rope);background:transparent}",
".st-b.sm{padding:6px 12px;min-height:36px;font-size:15px}.st-b.danger{background:#7a0b19}",
".st-h3{font-family:var(--display);font-weight:400;font-size:24px;letter-spacing:.03em;margin:30px 0 12px;display:flex;align-items:center;justify-content:space-between;gap:10px}",
".st-h3 small{font-family:var(--body);font-size:14px;color:var(--steel);font-weight:600}",
".st-feat{position:relative;display:grid;grid-template-columns:minmax(120px,38%) 1fr;gap:18px;background:linear-gradient(135deg,#3a1019,#1d0b10 60%);border:1px solid var(--line);border-left:4px solid var(--crimson);border-radius:16px;padding:16px;overflow:hidden;margin-top:16px}",
".st-feat .tag{font-family:var(--display);letter-spacing:.12em;color:var(--gold);font-size:14px}",
".st-feat h3{margin:4px 0 6px;font-size:clamp(28px,7vw,40px);line-height:1.05}",
".st-feat p{color:var(--steel);font-size:16px;margin-bottom:12px}",
".st-meta{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}",
".st-chip{display:inline-block;border:1px solid var(--line);background:rgba(0,0,0,.28);border-radius:999px;padding:3px 11px;font-size:13px;font-weight:700;color:var(--rope)}",
".st-chip.soon{border-color:var(--gold);color:var(--gold)}.st-chip.ok{border-color:var(--good);color:var(--good)}.st-chip.red{border-color:var(--crimson);color:#ff7080}",
".st-cover{position:relative;aspect-ratio:2/3;border-radius:10px;overflow:hidden;background:linear-gradient(160deg,#4a1220,#14090c);border:1px solid var(--line);box-shadow:0 8px 24px rgba(0,0,0,.45)}",
".st-cover img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}",
".st-cover .ph{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:10px;font-family:var(--display);font-size:20px;letter-spacing:.04em;color:var(--steel)}",
".st-cover .lock{position:absolute;left:8px;top:8px;background:rgba(0,0,0,.7);border:1px solid var(--gold);color:var(--gold);font-weight:800;font-size:12px;padding:2px 9px;border-radius:999px}",
".st-rail{display:flex;gap:12px;overflow-x:auto;padding-bottom:8px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}",
".st-rail>*{flex:none;scroll-snap-align:start}",
".st-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}",
"@media(min-width:620px){.st-grid{grid-template-columns:repeat(3,1fr)}}",
".st-card{display:block;background:var(--canvas);border:1px solid var(--line);border-radius:14px;padding:10px;text-align:left;color:inherit;text-decoration:none;cursor:pointer;width:100%;transition:transform .15s,border-color .15s}",
".st-card:hover{transform:translateY(-2px);border-color:var(--crimson)}",
".st-card b{display:block;font-family:var(--display);font-weight:400;font-size:19px;letter-spacing:.03em;margin:9px 0 2px;line-height:1.15}",
".st-card span{display:block;color:var(--steel);font-size:14px;line-height:1.35}",
".st-cont{display:flex;gap:14px;align-items:center;background:var(--canvas);border:1px solid var(--line);border-left:4px solid var(--gold);border-radius:14px;padding:12px;margin-top:12px;cursor:pointer;width:100%;text-align:left;color:inherit}",
".st-cont .st-cover{width:76px;flex:none}",
".st-cont b{font-family:var(--display);font-weight:400;font-size:21px;letter-spacing:.02em;display:block;line-height:1.15}",
".st-cont span{display:block;color:var(--steel);font-size:14px}",
".st-bar{height:7px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;margin-top:8px}",
".st-bar i{display:block;height:100%;background:linear-gradient(90deg,var(--crimson),var(--gold));border-radius:99px;transition:width .25s}",
".st-seasons{display:flex;gap:8px;overflow-x:auto;padding:4px 0 10px;-webkit-overflow-scrolling:touch}",
".st-seasons button{flex:none;background:var(--canvas);border:2px solid var(--line);border-radius:999px;color:var(--rope);padding:8px 16px;font-weight:700;cursor:pointer;min-height:42px}",
".st-seasons button[aria-pressed=true]{background:var(--crimson);border-color:var(--crimson)}",
".st-ep{display:flex;gap:12px;align-items:stretch;background:var(--canvas);border:1px solid var(--line);border-radius:14px;padding:10px;margin-bottom:10px;width:100%;text-align:left;color:inherit;cursor:pointer}",
".st-ep:hover{border-color:var(--crimson)}.st-ep.off{opacity:.62;cursor:default}.st-ep.off:hover{border-color:var(--line)}",
".st-ep .st-cover{width:72px;flex:none}",
".st-ep .st-eb{min-width:0;flex:1;display:flex;flex-direction:column;gap:3px}",
".st-ep .num{font-family:var(--display);color:var(--crimson);letter-spacing:.1em;font-size:14px}",
".st-ep b{font-family:var(--display);font-weight:400;font-size:21px;letter-spacing:.02em;line-height:1.15}",
".st-ep p{color:var(--steel);font-size:14px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
".st-note{color:var(--steel);font-size:15px;border:1px dashed var(--line);border-radius:12px;padding:12px 14px;margin:8px 0}",
".st-empty{text-align:center;color:var(--steel);padding:34px 10px}",
".st-spin{display:inline-block;width:22px;height:22px;border:3px solid var(--line);border-top-color:var(--crimson);border-radius:50%;animation:stspin .8s linear infinite;vertical-align:middle;margin-right:8px}",
"@keyframes stspin{to{transform:rotate(360deg)}}",
".st-chars{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}",
"@media(min-width:620px){.st-chars{grid-template-columns:repeat(3,1fr)}}",
".st-port{position:relative;aspect-ratio:3/4;border-radius:10px;overflow:hidden;background:linear-gradient(160deg,#4a1220,#14090c);border:1px solid var(--line)}",
".st-port img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}",
".st-port .ini{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--display);font-size:64px;color:rgba(255,255,255,.22);letter-spacing:.04em}",
".st-al{display:inline-block;font-family:var(--display);font-size:14px;letter-spacing:.1em;padding:2px 10px;border-radius:6px;border:1px solid}",
".st-al.face{color:var(--good);border-color:var(--good)}.st-al.heel{color:#ff7080;border-color:var(--crimson)}.st-al.tweener{color:var(--gold);border-color:var(--gold)}",
".st-prof{display:grid;grid-template-columns:1fr;gap:16px}",
"@media(min-width:620px){.st-prof{grid-template-columns:240px 1fr}}",
".st-dl{display:grid;grid-template-columns:110px 1fr;gap:6px 12px;margin:12px 0}.st-dl dt{color:var(--steel);font-weight:700}.st-dl dd{margin:0}",
/* reader */
"body.st-reading .bar,body.st-reading .bnav,body.st-reading footer,body.st-reading header{display:none!important}",
"body.st-reading{padding-bottom:0}",
".st-reader{position:fixed;inset:0;z-index:60;background:#0b0507;display:flex;flex-direction:column;overflow:hidden}",
".st-rh{flex:none;display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 6px) 8px 6px;background:rgba(26,11,15,.97);border-bottom:2px solid var(--crimson);z-index:3}",
".st-rh .tt{flex:1;min-width:0;text-align:center;line-height:1.15}",
".st-rh .tt b{display:block;font-family:var(--display);font-weight:400;font-size:18px;letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
".st-rh .tt span{font-size:13px;color:var(--steel);font-weight:700}",
".st-ib{flex:none;width:44px;height:44px;border-radius:10px;border:1px solid var(--line);background:rgba(0,0,0,.35);color:var(--rope);font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center}",
".st-ib:hover{border-color:var(--rope)}.st-ib[aria-pressed=true]{background:var(--crimson);border-color:var(--crimson)}",
".st-rp{flex:none;height:4px;background:rgba(255,255,255,.1)}.st-rp i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--crimson),var(--gold));transition:width .2s}",
".st-scroll{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;scroll-behavior:auto}",
".st-pages{max-width:900px;margin:0 auto}",
".st-pg{position:relative;width:100%;background:#161013;min-height:240px}",
".st-pg img{display:block;width:100%;height:auto;opacity:0;transition:opacity .3s}",
".st-pg img.in{opacity:1}",
".st-pg.ld::after{content:'';position:absolute;left:50%;top:50%;width:30px;height:30px;margin:-15px 0 0 -15px;border:3px solid #3a2a30;border-top-color:var(--crimson);border-radius:50%;animation:stspin .8s linear infinite}",
".st-pg.err::after{content:'Tap to retry';position:absolute;left:0;right:0;top:50%;text-align:center;color:var(--steel);font-weight:700}",
".st-one{flex:1;display:flex;align-items:center;justify-content:center;position:relative;min-height:0;padding:6px;touch-action:pan-y}",
".st-one img{max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain}",
".st-tap{position:absolute;top:0;bottom:0;width:28%;border:0;background:transparent;cursor:pointer;color:transparent}",
".st-tap.l{left:0}.st-tap.r{right:0}",
".st-rf{flex:none;display:flex;gap:8px;align-items:center;justify-content:center;padding:6px 8px calc(env(safe-area-inset-bottom,0px) + 6px);background:rgba(26,11,15,.97);border-top:1px solid var(--line)}",
".st-rf .st-b{flex:1;max-width:220px}",
".st-end{max-width:560px;margin:0 auto;padding:34px 18px 60px;text-align:center}",
".st-end h3{margin:0 0 8px;font-size:34px}.st-end p{color:var(--steel);margin-bottom:14px}",
".st-xp{display:inline-block;font-family:var(--display);font-size:26px;color:var(--gold);letter-spacing:.05em;margin:4px 0 14px}",
/* admin */
".st-ad label{display:block;font-weight:700;margin:12px 0 5px}",
".st-ad input[type=text],.st-ad input[type=number],.st-ad input[type=email],.st-ad input[type=password],.st-ad input[type=datetime-local],.st-ad select,.st-ad textarea{width:100%;background:var(--ring);border:2px solid var(--line);border-radius:10px;padding:10px 12px;color:var(--rope)}",
".st-ad textarea{min-height:96px;resize:vertical}",
".st-ad .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}",
".st-ad .ck{display:flex;align-items:center;gap:10px;margin-top:14px;font-weight:700}.st-ad .ck input{width:22px;height:22px}",
".st-row{display:flex;align-items:center;gap:10px;background:var(--canvas);border:1px solid var(--line);border-radius:12px;padding:10px;margin-bottom:8px}",
".st-row .st-cover{width:44px;flex:none;border-radius:6px}",
".st-row .gr{flex:1;min-width:0}.st-row .gr b{display:block;font-family:var(--display);font-weight:400;font-size:19px;line-height:1.15}",
".st-row .gr span{font-size:13px;color:var(--steel)}",
".st-row .acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}",
".st-crumbs{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:14px;color:var(--steel);margin:6px 0 10px}",
".st-crumbs button{background:none;border:0;color:var(--gold);font-weight:700;cursor:pointer;padding:4px 2px;text-decoration:underline}",
".st-drop{border:2px dashed var(--line);border-radius:14px;padding:22px 14px;text-align:center;color:var(--steel);cursor:pointer;margin:10px 0}",
".st-drop.over{border-color:var(--crimson);background:rgba(224,27,50,.08)}",
".st-thumbs{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px}",
"@media(min-width:620px){.st-thumbs{grid-template-columns:repeat(4,1fr)}}",
".st-th{position:relative;background:var(--canvas);border:1px solid var(--line);border-radius:10px;padding:5px;touch-action:manipulation}",
".st-th.drag{opacity:.4}.st-th.over{border-color:var(--crimson)}",
".st-th .im{position:relative;aspect-ratio:2/3;border-radius:6px;overflow:hidden;background:#161013}",
".st-th img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}",
".st-th .n{position:absolute;left:5px;top:5px;background:var(--crimson);color:#fff;font-family:var(--display);font-size:16px;border-radius:6px;padding:0 8px;z-index:2}",
".st-th .up{position:absolute;left:0;right:0;bottom:0;height:6px;background:rgba(0,0,0,.6);z-index:2}.st-th .up i{display:block;height:100%;width:0;background:var(--good)}",
".st-th .tb{display:flex;gap:4px;margin-top:5px}.st-th .tb button{flex:1;min-height:34px;border-radius:8px;border:1px solid var(--line);background:rgba(0,0,0,.3);color:var(--rope);cursor:pointer;font-size:16px}",
".st-th .tb button:disabled{opacity:.35}",
".st-modal{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:18px}",
".st-modal .box{background:var(--canvas);border:1px solid var(--line);border-radius:16px;padding:20px;max-width:440px;width:100%}",
".st-modal h4{font-family:var(--display);font-weight:400;font-size:26px;margin-bottom:8px}.st-modal p{color:var(--steel);margin-bottom:12px}",
".st-modal .row{margin-top:14px}",
".st-pm{position:fixed;inset:0;z-index:95;background:#0b0507;display:flex;flex-direction:column}",
".st-pmh{flex:none;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 6px) 8px 6px;background:rgba(26,11,15,.98);border-bottom:2px solid var(--crimson)}",
".st-pmh .tt{flex:1;font-family:var(--display);font-size:20px;letter-spacing:.04em}",
".st-pmb{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 10px 40px}",
".st-pmc{display:flex;justify-content:center;position:sticky;top:-10px;z-index:3;background:#0b0507;padding:8px 0}",
".st-pmc canvas{height:44vh;width:auto;max-width:100%;aspect-ratio:2/3;touch-action:none;background:#fff;border-radius:4px;box-shadow:0 6px 24px rgba(0,0,0,.5)}@media(min-width:900px){.st-pmc canvas{height:min(72vh,720px)}}",
".st-pmt{max-width:520px;margin:12px auto 0}",
".st-pmg{background:var(--canvas);border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px}",
".st-pmg b{display:block;font-family:var(--display);font-weight:400;font-size:18px;letter-spacing:.04em;margin-bottom:8px}",
".st-pmrow{display:flex;flex-wrap:wrap;gap:8px}",
".st-pmr{display:flex;align-items:center;gap:10px;margin-top:10px;font-weight:700}.st-pmr span{width:84px;flex:none}.st-pmr input{flex:1}",
".st-pmed{margin-top:12px}.st-pmed textarea,.st-pmed select{width:100%;background:var(--ring);border:2px solid var(--line);border-radius:10px;padding:10px 12px;color:var(--rope);margin-top:6px}",
".st-pmed .st-pmrow{margin-top:10px}",
"@media(max-width:480px){.st-feat{grid-template-columns:1fr}.st-feat .st-cover{width:min(220px,62%);margin:0 auto}.st-ad .two{grid-template-columns:1fr}}"
].join("\n");
function injectCss(){ if(document.getElementById("st-css")) return; var s = document.createElement("style"); s.id = "st-css"; s.textContent = CSS; document.head.appendChild(s); }

/* ---------- badges for the site's Locker Room ---------- */
function registerBadges(){
  if(typeof BADGES === "undefined") return;
  [["story_first","First Issue","Finish your first Story Mode episode."],["story_5","Page Turner","Finish 5 Story Mode episodes."],
   ["story_season","Season Finisher","Finish every episode of a Story Mode season."],["story_streak3","Story Streak","Read Story Mode 3 days in a row."],
   ["story_streak7","Never Miss an Episode","Read Story Mode 7 days in a row."]].forEach(function(b){
    if(!BADGES.some(function(x){ return x.id === b[0]; })) BADGES.push({id:b[0], name:b[1], desc:b[2]});
  });
}

/* ---------- Supabase calls ---------- */
function call(method, path, body, tok, extra){
  var hd = {"apikey":SUPABASE_KEY, "Content-Type":"application/json"};
  if(tok) hd.Authorization = "Bearer "+tok;
  if(extra) Object.keys(extra).forEach(function(k){ hd[k] = extra[k]; });
  return fetch(SUPABASE_URL+"/rest/v1/"+path, {method:method, headers:hd, body:body == null ? undefined : JSON.stringify(body)}).then(function(r){
    return r.text().then(function(t){
      var j = null; try{ j = t ? JSON.parse(t) : null; }catch(e){}
      if(!r.ok){ var er = new Error((j && (j.message || j.hint || j.code)) || ("http "+r.status)); er.status = r.status; er.code = j && j.code; throw er; }
      return j;
    });
  });
}
function userRpc(fn, body){ return getUserToken().then(function(tok){ if(!tok) throw new Error("not_signed_in"); return call("POST", "rpc/"+fn, body || {}, tok); }); }
function adminErrText(e){
  var m = String((e && e.message) || e);
  if(e && (e.status === 401 || /JWT/i.test(m))) return "Your admin sign-in has expired. Sign in again.";
  if(e && (e.status === 403 || e.code === "42501" || /row-level|not_allowed|permission/i.test(m))) return "This login isn't on the admin list. In Supabase run: insert into public.admins (email) values ('your admin email');";
  if(/episode_has_no_pages/.test(m)) return "Upload at least one page before publishing this episode.";
  if(/release_date_required/.test(m)) return "Choose a release date and time first.";
  if(/duplicate key|23505/.test(m)) return "That number or name is already used. Pick a different one.";
  if(/PGRST20|42P01|does not exist|Could not find/i.test(m)) return "The database isn't ready. Run story-mode.sql in Supabase first.";
  return "That didn't work: "+m;
}

/* ---------- catalog (what readers see) ---------- */
var CAT = null, CAT_T = 0;
function pagesOf(e){ return (e.story_pages && e.story_pages[0] && e.story_pages[0].count) || 0; }
function released(e){ return e.status === "published" || (e.status === "scheduled" && e.release_at && new Date(e.release_at) <= new Date()); }
function isLive(e){ return released(e) && pagesOf(e) > 0; }
function isUpcoming(e){ return e.status === "scheduled" && e.release_at && new Date(e.release_at) > new Date(); }
function fetchCatalog(tok){
  return Promise.all([
    call("GET", "story_series?select=*", null, tok), call("GET", "story_seasons?select=*", null, tok),
    call("GET", "story_episodes?select=id,season_id,number,title,description,cover_url,status,release_at,published_at,story_pages(count)", null, tok),
    call("GET", "story_characters?select=*", null, tok)
  ]).then(function(r){
    var c = {series:r[0]||[], seasons:r[1]||[], eps:r[2]||[], chars:r[3]||[]};
    c.series.sort(function(a, b){ return (a.sort||0)-(b.sort||0) || String(a.created_at).localeCompare(String(b.created_at)); });
    c.seasons.sort(function(a, b){ return a.number-b.number; }); c.eps.sort(function(a, b){ return a.number-b.number; });
    c.chars.sort(function(a, b){ return (a.sort||0)-(b.sort||0) || a.name.localeCompare(b.name); });
    c.epById = {}; c.eps.forEach(function(e){ c.epById[e.id] = e; });
    c.seasonById = {}; c.seasons.forEach(function(s){ c.seasonById[s.id] = s; });
    c.seriesById = {}; c.series.forEach(function(s){ c.seriesById[s.id] = s; });
    return c;
  });
}
function loadCatalog(force){
  if(!force && CAT && Date.now()-CAT_T < 45000) return Promise.resolve(CAT);
  return fetchCatalog(null).then(function(c){ CAT = c; CAT_T = Date.now(); return c; });
}
function seasonsOf(c, s){ return c.seasons.filter(function(x){ return x.series_id === s.id; }); }
function epsOfSeason(c, se){ return c.eps.filter(function(e){ return e.season_id === se.id; }); }
function orderedEps(c, s){   /* every live episode of a series in reading order */
  var out = []; seasonsOf(c, s).forEach(function(se){ epsOfSeason(c, se).forEach(function(e){ if(isLive(e)) out.push(e); }); }); return out;
}
function isAvailable(c, s){ return s.status === "published" && orderedEps(c, s).length > 0; }
function seriesOfEp(c, e){ var se = c.seasonById[e.season_id]; return se ? c.seriesById[se.series_id] : null; }
function coverEl(url, label, lock){
  var d = h("div", "st-cover");
  if(url){ var i = h("img"); i.src = url; i.alt = ""; i.loading = "lazy"; i.decoding = "async"; i.addEventListener("error", function(){ i.remove(); d.appendChild(h("div", "ph", label || "")); }); d.appendChild(i); }
  else d.appendChild(h("div", "ph", label || ""));
  if(lock) d.appendChild(h("span", "lock", lock));
  return d;
}

/* ---------- reading progress: saved on this device at once, synced to the account when signed in ---------- */
var LOCAL = (function(){ try{ var j = JSON.parse(lget(DAY_KEY) || "{}"); return (j && typeof j === "object") ? j : {}; }catch(e){ return {}; } })();
var saveT = 0, pendingEp = {}, syncSig = "", syncAt = 0;
function saveLocal(){ lset(DAY_KEY, JSON.stringify(LOCAL)); }
function progOf(id){ return LOCAL[id] || null; }
function setProgress(ep, page, total, y){
  var o = LOCAL[ep.id] || {}, done = !!o.c || page >= total;
  LOCAL[ep.id] = {p:page, t:total, c:done ? 1 : 0, u:Date.now(), r:o.r || 0, y:y || 0};
  saveLocal(); pendingEp[ep.id] = true; clearTimeout(saveT); saveT = setTimeout(flushRemote, 1800);
}
function flushRemote(){
  clearTimeout(saveT); saveT = 0;
  var ids = Object.keys(pendingEp); if(!ids.length || !signedIn()) return Promise.resolve();
  pendingEp = {};
  return Promise.all(ids.map(function(id){
    var o = LOCAL[id]; if(!o) return null;
    return userRpc("story_save_progress", {p_episode:id, p_page:o.p, p_day:dayStr()}).then(function(){ if(o.c && !o.r) return claim(id); }).catch(function(){ pendingEp[id] = true; });
  }));
}
function flushKeepalive(){
  /* last-second save when the tab is closed or hidden; the page is also kept in localStorage */
  var s = null; try{ s = readSession(); }catch(e){}
  Object.keys(pendingEp).forEach(function(id){ var o = LOCAL[id]; if(!o || !s || !s.access_token) return;
    try{ fetch(SUPABASE_URL+"/rest/v1/rpc/story_save_progress", {method:"POST", keepalive:true, headers:{apikey:SUPABASE_KEY, "Content-Type":"application/json", Authorization:"Bearer "+s.access_token}, body:JSON.stringify({p_episode:id, p_page:o.p, p_day:dayStr()})}); }catch(e){}
  });
}
function applyRewards(res){
  if(!res) return;
  var gained = res.xp|0, today = (typeof todayStr === "function") ? todayStr() : dayStr(), news = [];
  (res.claims||[]).forEach(function(c){ if(c.kind === "badge" && PROF && PROF.badges && !PROF.badges[c.ref]){ PROF.badges[c.ref] = today; news.push(c.ref); } });
  if(gained > 0){ PROF.xp += gained; }
  if(gained > 0 || news.length){
    try{ saveProfile(); }catch(e){}
    var msg = gained > 0 ? "+"+gained+" XP from Story Mode" : "";
    if(news.length){ var names = news.map(function(id){ var b = BADGES.filter(function(x){ return x.id === id; })[0]; return b ? b.name : id; }); msg += (msg ? " | " : "")+"Badge: "+names.join(", "); }
    say(msg); try{ announceUnlocks(); }catch(e){}
  }
}
var lastClaim = null;
function claim(epId){
  return userRpc("story_claim_rewards", {p_episode:epId}).then(function(res){
    if(LOCAL[epId]){ LOCAL[epId].r = 1; saveLocal(); }
    lastClaim = {ep:epId, xp:(res && res.xp)|0};
    applyRewards(res); return res;
  });
}
/* when the player is signed in: pull the account's progress, push anything newer from this device, and claim rewards for finished episodes */
function syncProgress(force){
  var s = null; try{ s = readSession(); }catch(e){} if(!s) return Promise.resolve();
  if(!force && syncSig === s.uid && Date.now()-syncAt < 60000) return Promise.resolve();
  syncSig = s.uid; syncAt = Date.now();
  return getUserToken().then(function(tok){
    if(!tok) return;
    return call("GET", "story_progress?select=episode_id,page,total,completed,updated_at", null, tok).then(function(rows){
      var push = [];
      (rows||[]).forEach(function(r){
        var ru = new Date(r.updated_at).getTime() || 0, l = LOCAL[r.episode_id];
        if(!l || ru >= (l.u||0)){ LOCAL[r.episode_id] = {p:r.page, t:r.total, c:(r.completed || (l && l.c)) ? 1 : 0, u:ru, r:(l && l.r) || 0}; }
        else { push.push({episode:r.episode_id, page:l.p, completed:!!l.c, updated:l.u}); if(r.completed) LOCAL[r.episode_id].c = 1; }
      });
      var known = {}; (rows||[]).forEach(function(r){ known[r.episode_id] = 1; });
      Object.keys(LOCAL).forEach(function(id){ if(!known[id]) push.push({episode:id, page:LOCAL[id].p, completed:!!LOCAL[id].c, updated:LOCAL[id].u}); });
      saveLocal();
      var p = push.length ? call("POST", "rpc/story_sync_progress", {p_items:push}, tok).catch(function(){}) : Promise.resolve();
      return p.then(function(){
        var todo = Object.keys(LOCAL).filter(function(id){ return LOCAL[id].c && !LOCAL[id].r; });
        return todo.reduce(function(pr, id){ return pr.then(function(){ return claim(id).catch(function(){}); }); }, Promise.resolve());
      });
    });
  }).catch(function(){ syncAt = 0; });
}

/* =====================================================================
   NAVIGATION INSIDE STORY MODE
   ===================================================================== */
var ROOT = null, S = {v:"home"}, ACAT = null, RD = null, renderSeq = 0;
function go(state, replace){
  S = state;
  try{ var st = {wbs:state}; if(replace) history.replaceState(st, "", "#story"); else history.pushState(st, "", "#story"); }catch(e){}
  render();
}
function busy(msg){ clear(ROOT); var d = h("div", "st-empty"); d.appendChild(h("span", "st-spin")); d.appendChild(document.createTextNode(msg || "Loading...")); ROOT.appendChild(d); }
function failBox(msg, retry){
  clear(ROOT); var d = h("div", "st-empty"); d.appendChild(h("p", "", msg)); var b = h("button", "st-b", "Try again"); b.type = "button"; b.addEventListener("click", retry); d.appendChild(b); ROOT.appendChild(d);
}
function button(text, cls, fn){ var b = h("button", cls || "st-b", text); b.type = "button"; if(fn) b.addEventListener("click", fn); return b; }
function topBar(eye, title, btns){
  var t = h("div", "st-top"), l = h("div"); l.appendChild(h("div", "st-eye", eye)); l.appendChild(h("h2", "", title)); t.appendChild(l);
  var b = h("div", "st-btns"); (btns||[]).forEach(function(x){ if(x) b.appendChild(x); }); t.appendChild(b); return t;
}
function crumbs(parts){
  var d = h("div", "st-crumbs"); parts.forEach(function(p, i){ if(i) d.appendChild(h("span", "", "/")); if(p.fn){ d.appendChild(button(p.t, "", p.fn)); } else d.appendChild(h("span", "", p.t)); }); return d;
}

function render(){
  if(!ROOT) return;
  if(S.v !== "reader") closeReader();
  var seq = ++renderSeq;
  if(S.v === "admin"){ renderAdmin(); window.scrollTo(0, 0); return; }
  if(S.v === "reader"){ startReader(seq); return; }
  busy("Loading Story Mode...");
  loadCatalog(S.v === "home").then(function(c){
    if(seq !== renderSeq) return;
    clear(ROOT);
    if(S.v === "series") viewSeries(c);
    else if(S.v === "chars") viewChars(c);
    else if(S.v === "char") viewChar(c);
    else viewHome(c);
    window.scrollTo(0, 0);
  }).catch(function(e){
    if(seq !== renderSeq) return;
    failBox(/PGRST20|42P01|does not exist|Could not find/i.test(String(e && e.message)) ? "Story Mode isn't switched on yet. The site owner needs to run story-mode.sql in Supabase." : "Couldn't load Story Mode. Check your connection and try again.", function(){ render(); });
  });
}
function openEpisode(ep, page, back){ go({v:"reader", ep:ep.id, page:page || 0, back:back || null}); }
function openSeries(s, seasonId){ go({v:"series", id:s.id, season:seasonId || null}); }

/* ---------- Continue Reading ---------- */
function continueList(c){
  var out = [], seen = {};
  Object.keys(LOCAL).map(function(id){ return {id:id, o:LOCAL[id]}; }).filter(function(x){ var e = c.epById[x.id]; return e && isLive(e) && !x.o.c; })
    .sort(function(a, b){ return (b.o.u||0)-(a.o.u||0); }).forEach(function(x){
      var e = c.epById[x.id], s = seriesOfEp(c, e); if(!s || seen[s.id] || out.length >= 3) return; seen[s.id] = 1;
      out.push({ep:e, series:s, page:Math.max(1, x.o.p||1), total:x.o.t || pagesOf(e), up:false});
    });
  if(!out.length){   /* nothing half-read: offer the next unread episode after the one finished most recently */
    var last = Object.keys(LOCAL).filter(function(id){ var e = c.epById[id]; return e && isLive(e) && LOCAL[id].c; }).sort(function(a, b){ return (LOCAL[b].u||0)-(LOCAL[a].u||0); })[0];
    if(last){ var e0 = c.epById[last], s0 = seriesOfEp(c, e0), list = s0 ? orderedEps(c, s0) : [], i = list.indexOf(e0);
      for(var k = i+1; k < list.length; k++){ if(!(LOCAL[list[k].id] && LOCAL[list[k].id].c)){ out.push({ep:list[k], series:s0, page:1, total:pagesOf(list[k]), up:true}); break; } } }
  }
  return out;
}
function nextUnread(c, s){   /* where "Start / Continue reading" on a series should take the reader */
  var list = orderedEps(c, s), best = null;
  list.forEach(function(e){ var o = LOCAL[e.id]; if(o && !o.c && (!best || (o.u||0) > (LOCAL[best.id].u||0))) best = e; });
  if(best) return {ep:best, page:LOCAL[best.id].p, cont:true};
  for(var i = 0; i < list.length; i++){ if(!(LOCAL[list[i].id] && LOCAL[list[i].id].c)) return {ep:list[i], page:1, cont:!!(i && LOCAL[list[i-1].id])}; }
  return list.length ? {ep:list[0], page:1, cont:false, again:true} : null;
}
function seasonLabel(c, e){ var se = c.seasonById[e.season_id]; return se ? "Season "+se.number : ""; }
function contCard(c, x){
  var b = h("button", "st-cont"); b.type = "button"; b.appendChild(coverEl(x.ep.cover_url || x.series.cover_url, x.ep.title));
  var d = h("div"); d.style.flex = "1"; d.style.minWidth = "0";
  d.appendChild(h("b", "", x.up ? "Up next: Episode "+x.ep.number : "Continue reading Episode "+x.ep.number+" \u2013 Page "+x.page));
  d.appendChild(h("span", "", x.series.title+" \u00B7 "+seasonLabel(c, x.ep)+" \u00B7 "+x.ep.title));
  var bar = h("div", "st-bar"), i = h("i"); i.style.width = (x.up ? 0 : Math.round(x.page/Math.max(1, x.total)*100))+"%"; bar.appendChild(i); d.appendChild(bar);
  d.appendChild(h("span", "", x.up ? "Ready to start" : "Page "+x.page+" of "+x.total)); b.appendChild(d);
  b.addEventListener("click", function(){ openEpisode(x.ep, x.page); }); return b;
}

/* ---------- Story Mode home ---------- */
function seriesCard(c, s, soon){
  var b = h("button", "st-card"); b.type = "button";
  b.appendChild(coverEl(s.cover_url, s.title, soon ? "COMING SOON" : null)); b.appendChild(h("b", "", s.title));
  var ns = seasonsOf(c, s).filter(function(x){ return x.status !== "draft"; }).length, live = orderedEps(c, s).length;
  b.appendChild(h("span", "", soon ? (s.planned_seasons ? s.planned_seasons+" seasons planned" : "Not released yet") : ns+" season"+(ns === 1 ? "" : "s")+" \u00B7 "+live+" episode"+(live === 1 ? "" : "s")+" available"));
  b.addEventListener("click", function(){ openSeries(s); }); return b;
}
function viewHome(c){
  var btns = [button("Characters", "st-b ghost", function(){ go({v:"chars"}); })];
  if(isAdminTok()) btns.push(button("Manage", "st-b", function(){ go({v:"admin", a:{page:"home"}}); }));
  ROOT.appendChild(topBar("WRESTLING BUZZ PRESENTS", "Story Mode", btns));
  ROOT.appendChild(h("p", "lead", "Original wrestling comics. Read the story, follow the characters and earn XP."));
  var shown = c.series.filter(function(s){ return s.status === "published" || s.status === "coming_soon"; });
  if(!shown.length){ ROOT.appendChild(h("div", "st-empty", "No stories have been published yet. Check back soon.")); return; }
  var avail = shown.filter(function(s){ return isAvailable(c, s); }), soon = shown.filter(function(s){ return !isAvailable(c, s); });
  var feat = shown.filter(function(s){ return s.featured; })[0] || avail[0] || shown[0];

  var f = h("div", "st-feat"), isA = isAvailable(c, feat);
  f.appendChild(coverEl(feat.cover_url, feat.title, isA ? null : "COMING SOON"));
  var r = h("div"); r.appendChild(h("div", "tag", "FEATURED SERIES")); r.appendChild(h("h3", "", feat.title));
  var meta = h("div", "st-meta"), fs = seasonsOf(c, feat).filter(function(x){ return x.status !== "draft"; }), live = orderedEps(c, feat);
  if(feat.company) meta.appendChild(h("span", "st-chip", feat.company));
  if(fs.length) meta.appendChild(h("span", "st-chip", fs.length+" season"+(fs.length === 1 ? "" : "s")));
  if(isA){ var cur = live[live.length-1]; meta.appendChild(h("span", "st-chip ok", "Latest: "+seasonLabel(c, cur)+", Episode "+cur.number)); } else meta.appendChild(h("span", "st-chip soon", "Not released yet"));
  r.appendChild(meta); r.appendChild(h("p", "", feat.description || feat.tagline || ""));
  var bb = h("div", "st-btns"), nu = isA ? nextUnread(c, feat) : null;
  if(nu) bb.appendChild(button(nu.again ? "Read again" : (nu.cont ? "Continue Reading" : "Start Reading"), "st-b", function(){ openEpisode(nu.ep, nu.page); }));
  bb.appendChild(button("View Series", nu ? "st-b ghost" : "st-b", function(){ openSeries(feat); })); r.appendChild(bb); f.appendChild(r); ROOT.appendChild(f);

  var cont = continueList(c);
  if(cont.length){ ROOT.appendChild(h("div", "st-h3", "Continue Reading")); cont.forEach(function(x){ ROOT.appendChild(contCard(c, x)); }); }

  if(avail.length){ ROOT.appendChild(h("div", "st-h3", "Available Series")); var g = h("div", "st-grid"); avail.forEach(function(s){ g.appendChild(seriesCard(c, s, false)); }); ROOT.appendChild(g); }

  var seasonsSoon = [], epsSoon = [];
  shown.forEach(function(s){
    seasonsOf(c, s).forEach(function(se){
      if(se.status === "coming_soon" && isAvailable(c, s)) seasonsSoon.push({s:s, se:se});
      epsOfSeason(c, se).forEach(function(e){ if(isUpcoming(e)) epsSoon.push({s:s, se:se, e:e}); });
    });
  });
  epsSoon.sort(function(a, b){ return new Date(a.e.release_at) - new Date(b.e.release_at); });
  if(soon.length || seasonsSoon.length || epsSoon.length){
    ROOT.appendChild(h("div", "st-h3", "Coming Soon"));
    if(soon.length){ var g2 = h("div", "st-grid"); soon.forEach(function(s){ g2.appendChild(seriesCard(c, s, true)); }); ROOT.appendChild(g2); }
    if(epsSoon.length){ var nb = h("div", "st-note"); nb.appendChild(h("b", "", "Next episodes")); epsSoon.slice(0, 4).forEach(function(x){ nb.appendChild(h("div", "", x.s.title+", "+seasonLabel(c, x.e)+" Episode "+x.e.number+": "+x.e.title+" \u2013 "+fmtWhen(x.e.release_at))); }); ROOT.appendChild(nb); }
    if(seasonsSoon.length){ var sb = h("div", "st-note"); sb.appendChild(h("b", "", "Upcoming seasons (not released yet)")); seasonsSoon.forEach(function(x){ sb.appendChild(h("div", "", x.s.title+" \u2013 Season "+x.se.number+": "+x.se.title)); }); ROOT.appendChild(sb); }
  }
  if(c.chars.length){
    var hh = h("div", "st-h3"); hh.appendChild(document.createTextNode("Characters")); hh.appendChild(button("See all", "st-b ghost sm", function(){ go({v:"chars"}); })); ROOT.appendChild(hh);
    var rail = h("div", "st-rail"); c.chars.slice(0, 8).forEach(function(ch){ var b = charCard(ch); b.style.width = "128px"; rail.appendChild(b); }); ROOT.appendChild(rail);
  }
  if(!signedIn()){ var n = h("div", "st-note"); n.appendChild(document.createTextNode("Your reading progress is saved on this device. ")); var a = h("a", "", "Log in"); a.href = "#career"; a.style.color = "var(--gold)"; n.appendChild(a); n.appendChild(document.createTextNode(" to keep it on every device and earn XP for finishing episodes.")); ROOT.appendChild(n); }
}

/* ---------- Series page: seasons and episodes ---------- */
function viewSeries(c){
  var s = c.seriesById[S.id];
  if(!s){ go({v:"home"}, true); return; }
  ROOT.appendChild(crumbs([{t:"\u2190 Story Mode", fn:function(){ go({v:"home"}); }}, {t:s.title}]));
  var f = h("div", "st-feat"); f.appendChild(coverEl(s.cover_url, s.title));
  var r = h("div"); r.appendChild(h("div", "tag", (s.company || "ORIGINAL SERIES").toUpperCase())); r.appendChild(h("h3", "", s.title));
  var seasons = seasonsOf(c, s).filter(function(x){ return x.status !== "draft"; }), live = orderedEps(c, s), meta = h("div", "st-meta");
  meta.appendChild(h("span", "st-chip", seasons.length+" season"+(seasons.length === 1 ? "" : "s")+(s.planned_seasons && s.planned_seasons > seasons.length ? " of "+s.planned_seasons+" planned" : "")));
  meta.appendChild(h("span", live.length ? "st-chip ok" : "st-chip soon", live.length ? live.length+" episode"+(live.length === 1 ? "" : "s")+" available" : "Not released yet"));
  r.appendChild(meta); r.appendChild(h("p", "", s.description || s.tagline || ""));
  var nu = live.length ? nextUnread(c, s) : null;
  if(nu){ var bb = h("div", "st-btns"); bb.appendChild(button(nu.again ? "Read again" : (nu.cont ? "Continue Reading" : "Start Reading"), "st-b", function(){ openEpisode(nu.ep, nu.page, {series:s.id, season:nu.ep.season_id}); })); r.appendChild(bb); }
  f.appendChild(r); ROOT.appendChild(f);
  if(!seasons.length){ ROOT.appendChild(h("div", "st-empty", "Seasons for this series haven't been announced yet.")); return; }
  var sel = S.season && c.seasonById[S.season] ? S.season : null;
  if(!sel){ var withLive = seasons.filter(function(se){ return epsOfSeason(c, se).some(isLive); }); sel = (withLive[0] || seasons[0]).id; }
  var tabs = h("div", "st-seasons"); tabs.setAttribute("role", "tablist");
  seasons.forEach(function(se){ var b = button("S"+se.number+": "+se.title, "", function(){ S.season = se.id; try{ history.replaceState({wbs:S}, "", "#story"); }catch(e){} clear(ROOT); viewSeries(c); }); b.setAttribute("aria-pressed", se.id === sel ? "true" : "false"); tabs.appendChild(b); });
  ROOT.appendChild(h("div", "st-h3", "Seasons")); ROOT.appendChild(tabs);
  var se = c.seasonById[sel], eps = epsOfSeason(c, se).filter(function(e){ return isLive(e) || isUpcoming(e); }), done = eps.filter(function(e){ return isLive(e) && LOCAL[e.id] && LOCAL[e.id].c; }).length;
  var liveN = eps.filter(isLive).length, need = se.planned_episodes || eps.length;
  var hd = h("div", "st-h3"); hd.appendChild(document.createTextNode("Season "+se.number+": "+se.title)); var sm = h("small", "", liveN+(se.planned_episodes ? " of "+se.planned_episodes : "")+" available"); hd.appendChild(sm); ROOT.appendChild(hd);
  if(se.description) ROOT.appendChild(h("p", "lead", se.description));
  if(need && done >= need && liveN >= need) ROOT.appendChild(h("div", "st-note", "\u2713 Season complete. Well done!"));
  if(se.status === "coming_soon" && !eps.length) ROOT.appendChild(h("div", "st-note", "This season hasn't been released yet."));
  eps.forEach(function(e){
    var up = !isLive(e), o = LOCAL[e.id], b = h("button", "st-ep"+(up ? " off" : "")); b.type = "button"; b.appendChild(coverEl(e.cover_url || s.cover_url, e.title));
    var d = h("div", "st-eb"); d.appendChild(h("span", "num", "EPISODE "+e.number)); d.appendChild(h("b", "", e.title)); if(e.description) d.appendChild(h("p", "", e.description));
    var tags = h("div", "st-meta"); tags.style.marginTop = "4px";
    if(up) tags.appendChild(h("span", "st-chip soon", "Releases "+fmtWhen(e.release_at)));
    else { tags.appendChild(h("span", "st-chip", pagesOf(e)+" pages")); if(o && o.c) tags.appendChild(h("span", "st-chip ok", "\u2713 Read")); else if(o) tags.appendChild(h("span", "st-chip red", "Page "+o.p+" of "+(o.t || pagesOf(e)))); else tags.appendChild(h("span", "st-chip red", "New")); }
    d.appendChild(tags); b.appendChild(d);
    if(!up) b.addEventListener("click", function(){ openEpisode(e, (o && !o.c) ? o.p : 1, {series:s.id, season:se.id}); });
    ROOT.appendChild(b);
  });
  var more = need - liveN;
  if(more > 0 && se.status !== "coming_soon"){ ROOT.appendChild(h("div", "st-note", more+" more episode"+(more === 1 ? " is" : "s are")+" on the way. New episodes arrive on Tuesdays and Fridays.")); }
}

/* ---------- characters ---------- */
function initials(n){ return String(n).split(/\s+/).map(function(w){ return w.charAt(0); }).join("").slice(0, 2).toUpperCase(); }
function portrait(ch){
  var d = h("div", "st-port");
  if(ch.portrait_url){ var i = h("img"); i.src = ch.portrait_url; i.alt = ch.name; i.loading = "lazy"; i.decoding = "async"; i.addEventListener("error", function(){ i.remove(); d.appendChild(h("div", "ini", initials(ch.name))); }); d.appendChild(i); }
  else d.appendChild(h("div", "ini", initials(ch.name)));
  return d;
}
function charCard(ch){
  var b = h("button", "st-card"); b.type = "button"; b.appendChild(portrait(ch)); b.appendChild(h("b", "", ch.name));
  var sp = h("span", "", ch.nickname ? "\u201C"+ch.nickname+"\u201D" : (ch.role || "")); b.appendChild(sp);
  if(ch.alignment){ var al = h("span", "st-al "+ch.alignment, ALIGN[ch.alignment]); al.style.marginTop = "6px"; b.appendChild(al); }
  b.addEventListener("click", function(){ go({v:"char", id:ch.id}); }); return b;
}
function viewChars(c){
  ROOT.appendChild(crumbs([{t:"\u2190 Story Mode", fn:function(){ go({v:"home"}); }}, {t:"Characters"}]));
  ROOT.appendChild(topBar("THE WWA UNIVERSE", "Characters", isAdminTok() ? [button("Add character", "st-b", function(){ go({v:"admin", a:{page:"char", id:null}}); })] : []));
  if(!c.chars.length){ ROOT.appendChild(h("div", "st-empty", "No characters have been added yet.")); return; }
  var g = h("div", "st-chars"); c.chars.forEach(function(ch){ g.appendChild(charCard(ch)); }); ROOT.appendChild(g);
}
function viewChar(c){
  var ch = c.chars.filter(function(x){ return x.id === S.id; })[0];
  if(!ch){ go({v:"chars"}, true); return; }
  ROOT.appendChild(crumbs([{t:"\u2190 Story Mode", fn:function(){ go({v:"home"}); }}, {t:"Characters", fn:function(){ go({v:"chars"}); }}, {t:ch.name}]));
  var w = h("div", "st-prof"); w.appendChild(portrait(ch));
  var r = h("div"); if(ch.alignment) r.appendChild(h("span", "st-al "+ch.alignment, ALIGN[ch.alignment]));
  var t = h("h2", "", ch.name); t.style.marginTop = "8px"; r.appendChild(t);
  if(ch.nickname) r.appendChild(h("p", "lead", "\u201C"+ch.nickname+"\u201D"));
  if(ch.bio) r.appendChild(h("p", "", ch.bio));
  var dl = h("dl", "st-dl");
  function row(k, v){ if(!v || (Array.isArray(v) && !v.length)) return; dl.appendChild(h("dt", "", k)); var dd = h("dd"); if(Array.isArray(v)) dd.appendChild(chipsFor(c, v, k === "Rivalries")); else dd.textContent = v; dl.appendChild(dd); }
  row("Role", ch.role); row("Company", ch.company); row("Attire", ch.attire); row("Personality", ch.traits); row("Style", ch.style);
  row("Championships", (ch.championships||[]).length ? ch.championships : ["None yet"]); row("Rivalries", (ch.rivalries||[]).length ? ch.rivalries : ["None yet"]);
  r.appendChild(dl);
  if(isAdminTok()) r.appendChild(button("Edit character", "st-b ghost sm", function(){ go({v:"admin", a:{page:"char", id:ch.id}}); }));
  w.appendChild(r); ROOT.appendChild(w);
}
function chipsFor(c, list, link){
  var d = h("div", "st-meta"); d.style.marginBottom = "0";
  list.forEach(function(n){
    var other = link ? c.chars.filter(function(x){ return x.name.toLowerCase() === String(n).toLowerCase(); })[0] : null;
    if(other){ var b = h("button", "st-chip red", n); b.type = "button"; b.style.cursor = "pointer"; b.style.background = "transparent"; b.addEventListener("click", function(){ go({v:"char", id:other.id}); }); d.appendChild(b); }
    else d.appendChild(h("span", "st-chip", n));
  });
  return d;
}

/* =====================================================================
   COMIC READER
   ===================================================================== */
function slowNet(){ var n = navigator.connection; return !!(n && (n.saveData || /(^|-)2g|3g/.test(n.effectiveType || ""))); }
function closeReader(){
  if(!RD) return;
  var rd = RD; RD = null;
  try{ rd.cleanup(); }catch(e){}
  document.body.classList.remove("st-reading");
  try{ if(document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); }catch(e){}
  if(rd.el && rd.el.parentNode) rd.el.parentNode.removeChild(rd.el);
  saveLocal(); flushRemote();
}
function startReader(seq){
  var cat = S.preview ? ACAT : CAT;
  var go1 = function(c){
    var ep = c.epById[S.ep]; if(!ep){ go({v:"home"}, true); return; }
    var tok = S.preview ? modToken() : null;
    call("GET", "story_pages?select=id,position,image_url,width,height&episode_id=eq."+ep.id, null, tok).then(function(rows){
      if(seq !== renderSeq) return;
      rows = (rows||[]).sort(function(a, b){ return a.position-b.position; });
      if(!rows.length){ clear(ROOT); var d = h("div", "st-empty"); d.appendChild(h("p", "", "This episode has no pages yet.")); d.appendChild(button("Back", "st-b", function(){ go({v:"home"}, true); })); ROOT.appendChild(d); return; }
      openReader(c, ep, rows);
    }).catch(function(){ if(seq !== renderSeq) return; failBox("Couldn't load this episode. Check your connection and try again.", function(){ render(); }); });
  };
  if(cat) go1(cat); else { busy("Opening episode..."); loadCatalog(false).then(function(c){ if(seq === renderSeq) go1(c); }).catch(function(){ if(seq === renderSeq) failBox("Couldn't load this episode.", function(){ render(); }); }); }
}

function openReader(c, ep, pages){
  clear(ROOT);
  var series = seriesOfEp(c, ep), n = pages.length, preview = !!S.preview, mode = lget(MODE_KEY) || (window.innerWidth < 768 ? "scroll" : "page");
  var list = (!preview && series) ? orderedEps(c, series) : [], at = list.indexOf(ep), prevEp = at > 0 ? list[at-1] : null, nextEp = at >= 0 && at < list.length-1 ? list[at+1] : null;
  var prog = progOf(ep.id), startPage = S.page || (prog && !prog.c ? prog.p : 1); startPage = Math.max(1, Math.min(n, startPage|0 || 1));
  var startY = (!S.page || (prog && S.page === prog.p)) && prog && !prog.c ? (prog.y || 0) : 0;
  var cur = startPage, reached = !!(prog && prog.c), el = h("div", "st-reader"), body, scroller, imgs = [], wraps = [], io = null, ticking = false, one = null, keyFn, visFn, endEl = null, anchorUntil = Date.now()+3500;

  /* header */
  var hd = h("div", "st-rh"), back = h("button", "st-ib", "\u2715"); back.type = "button"; A(back, {"aria-label":"Back to season"}); hd.appendChild(back);
  var tt = h("div", "tt"), tb = h("b", "", "Ep "+ep.number+": "+ep.title), ts = h("span", "", (preview ? "PREVIEW \u00B7 " : "")+"Page "+cur+" / "+n); tt.appendChild(tb); tt.appendChild(ts); hd.appendChild(tt);
  var modeB = h("button", "st-ib", mode === "scroll" ? "\u2630" : "\u25A4"); modeB.type = "button"; A(modeB, {"aria-label":"Switch reading mode", title:"Switch between scrolling and page by page"}); hd.appendChild(modeB);
  var fsB = h("button", "st-ib", "\u26F6"); fsB.type = "button"; A(fsB, {"aria-label":"Full screen"}); if(!(document.fullscreenEnabled && el.requestFullscreen)) fsB.style.display = "none"; hd.appendChild(fsB);
  var rp = h("div", "st-rp"), rpi = h("i"); rp.appendChild(rpi);
  /* footer */
  var ft = h("div", "st-rf");
  function fb(txt, label, fn, dis){ var b = h("button", "st-b ghost sm", txt); b.type = "button"; A(b, {"aria-label":label}); b.style.flex = "none"; b.style.minWidth = "52px"; b.disabled = !!dis; b.addEventListener("click", fn); ft.appendChild(b); return b; }
  var bPrevEp = fb("\u23EE", "Previous episode", function(){ if(prevEp) openEpisode(prevEp, 1, S.back); }, !prevEp);
  var bPrev = fb("\u25C0 Page", "Previous page", function(){ goPage(cur-1); }); bPrev.className = "st-b sm"; bPrev.style.flex = "1";
  var bNext = fb("Page \u25B6", "Next page", function(){ goPage(cur+1); }); bNext.className = "st-b sm"; bNext.style.flex = "1";
  var bNextEp = fb("\u23ED", "Next episode", function(){ if(nextEp) openEpisode(nextEp, 1, S.back); }, !nextEp);
  el.appendChild(hd); el.appendChild(rp); body = h("div"); body.style.cssText = "flex:1;min-height:0;display:flex;flex-direction:column"; el.appendChild(body); el.appendChild(ft);
  document.body.appendChild(el); document.body.classList.add("st-reading");

  function leave(){ var s = series; if(preview){ go({v:"admin", a:S.a || {page:"ep", id:ep.id}}, true); return; } go(s ? {v:"series", id:s.id, season:ep.season_id} : {v:"home"}, true); }
  function ui(){ ts.textContent = (preview ? "PREVIEW \u00B7 " : "")+"Page "+cur+" / "+n; rpi.style.width = Math.round(cur/n*100)+"%"; bPrev.disabled = cur <= 1; bNext.disabled = false; bNext.textContent = cur >= n ? "Finish \u2713" : "Page \u25B6"; }
  function record(y){
    if(preview) return; setProgress(ep, cur, n, y);
    if(cur >= n && !reached){ reached = true; finish(); }
  }
  function finish(){
    if(!endEl) return; var xp = endEl.querySelector(".st-xp"), info = endEl.querySelector(".st-xpinfo");
    if(!signedIn()){ info.textContent = "Log in to earn XP and keep your progress on every device."; return; }
    info.textContent = "Saving your progress...";
    flushRemote().then(function(){
      var o = progOf(ep.id);
      if(lastClaim && lastClaim.ep === ep.id && lastClaim.xp > 0){ xp.textContent = "+"+lastClaim.xp+" XP"; info.textContent = "Episode complete!"; }
      else if(o && o.r){ info.textContent = "Episode complete. XP for this episode was already earned."; }
      else info.textContent = "Progress saved.";
    });
  }
  function buildEnd(){
    var d = h("div", "st-end"); d.appendChild(h("div", "st-eye", "END OF EPISODE "+ep.number)); d.appendChild(h("h3", "", ep.title)); d.appendChild(h("div", "st-xp", ""));
    var inf = h("p", "st-xpinfo", ""); d.appendChild(inf);
    var b = h("div", "st-btns"); b.style.justifyContent = "center";
    if(nextEp) b.appendChild(button("Next episode \u25B6", "st-b", function(){ openEpisode(nextEp, 1, S.back); }));
    b.appendChild(button("Back to season", nextEp ? "st-b ghost" : "st-b", leave)); d.appendChild(b);
    if(!nextEp && !preview){ d.appendChild(h("p", "", "You're all caught up. New episodes arrive on Tuesdays and Fridays.")); d.lastChild.style.marginTop = "14px"; }
    if(!signedIn() && !preview){ var a = h("a", "st-b ghost", "Log in for XP"); a.href = "#career"; a.style.marginTop = "10px"; a.addEventListener("click", function(){ closeReader(); }); d.appendChild(a); }
    return d;
  }

  /* ---- scrolling mode: every page stacked, tall phones read it like a webcomic ---- */
  function loadImg(i){
    var w = wraps[i], im = imgs[i]; if(!w || im.dataset.s) return; im.dataset.s = "1"; w.classList.add("ld"); w.classList.remove("err");
    im.onload = function(){ w.classList.remove("ld"); im.classList.add("in"); w.style.aspectRatio = ""; w.style.minHeight = "0"; if(Date.now() < anchorUntil && i <= cur) place(startPage, startY); };
    im.onerror = function(){ w.classList.remove("ld"); w.classList.add("err"); delete im.dataset.s; im.removeAttribute("src"); };
    im.src = pages[i].image_url;
  }
  function place(pg, y){ var w = wraps[pg-1]; if(w && scroller) scroller.scrollTop = w.offsetTop + (y||0)*w.offsetHeight; }
  function curFromScroll(){
    var top = scroller.getBoundingClientRect().top, line = top + scroller.clientHeight*0.35, idx = 0;
    for(var i = 0; i < wraps.length; i++){ var r = wraps[i].getBoundingClientRect(); if(r.top <= line) idx = i; else break; }
    var r2 = wraps[idx].getBoundingClientRect(), y = r2.height ? Math.max(0, Math.min(1, (top - r2.top)/r2.height)) : 0;
    if(scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 60 && reachedLast()) idx = wraps.length-1;
    return {i:idx, y:y};
  }
  function reachedLast(){ var w = wraps[wraps.length-1], r = w.getBoundingClientRect(), sr = scroller.getBoundingClientRect(); return r.top < sr.top + sr.height*0.8; }
  function onScroll(){
    if(ticking) return; ticking = true;
    requestAnimationFrame(function(){ ticking = false; if(!scroller) return; var c2 = curFromScroll(); if(c2.i+1 !== cur){ cur = c2.i+1; ui(); } record(c2.y); });
  }
  function buildScroll(){
    clear(body); imgs = []; wraps = []; one = null;
    scroller = h("div", "st-scroll"); var box = h("div", "st-pages");
    pages.forEach(function(p, i){
      var w = h("div", "st-pg"), im = h("img"); im.alt = "Page "+(i+1); im.decoding = "async"; im.draggable = false;
      if(p.width && p.height){ w.style.aspectRatio = p.width+" / "+p.height; im.setAttribute("width", p.width); im.setAttribute("height", p.height); }
      w.addEventListener("click", function(){ if(w.classList.contains("err")) loadImg(i); });
      w.appendChild(im); box.appendChild(w); wraps.push(w); imgs.push(im);
    });
    endEl = buildEnd(); box.appendChild(endEl); scroller.appendChild(box); body.appendChild(scroller);
    var margin = slowNet() ? "700px 0px" : "1800px 0px";
    if("IntersectionObserver" in window){ io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting) loadImg(wraps.indexOf(e.target)); }); }, {root:scroller, rootMargin:margin}); wraps.forEach(function(w){ io.observe(w); }); }
    else imgs.forEach(function(x, i){ loadImg(i); });
    for(var k = Math.max(0, cur-2); k <= Math.min(n-1, cur); k++) loadImg(k);
    scroller.addEventListener("scroll", onScroll, {passive:true});
    anchorUntil = Date.now()+3500; place(cur, cur === startPage ? startY : 0); ui();
    if(reached) finish();
  }
  /* ---- page by page: one page fills the screen, tap the sides or swipe ---- */
  function showOne(){
    var im = one.querySelector("img"); im.classList.remove("in"); im.onload = function(){ im.classList.add("in"); }; im.src = pages[cur-1].image_url; im.alt = "Page "+cur;
    if(cur < n){ var pre = new Image(); pre.src = pages[cur].image_url; }
  }
  function buildOne(){
    clear(body); scroller = null; one = h("div", "st-one"); var im = h("img"); im.draggable = false; im.style.opacity = "0"; im.style.transition = "opacity .2s"; im.addEventListener("load", function(){ im.style.opacity = "1"; }); one.appendChild(im);
    var l = h("button", "st-tap l", "Previous"), r = h("button", "st-tap r", "Next"); A(l, {"aria-label":"Previous page"}); A(r, {"aria-label":"Next page"});
    l.addEventListener("click", function(){ goPage(cur-1); }); r.addEventListener("click", function(){ goPage(cur+1); }); one.appendChild(l); one.appendChild(r);
    var x0 = null, y0 = 0;
    one.addEventListener("touchstart", function(e){ x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive:true});
    one.addEventListener("touchend", function(e){ if(x0 === null) return; var dx = e.changedTouches[0].clientX-x0, dy = e.changedTouches[0].clientY-y0; x0 = null; if(Math.abs(dx) > 50 && Math.abs(dy) < 70) goPage(dx < 0 ? cur+1 : cur-1); }, {passive:true});
    body.appendChild(one); endEl = null; showOne(); ui(); record(0);
  }
  function goPage(p){
    if(p < 1) return;
    if(p > n){ showEnd(); return; }
    cur = p;
    if(scroller){ place(p, 0); loadImg(p-1); if(p < n) loadImg(p); onScroll(); }
    else { showOne(); ui(); record(0); }
  }
  function showEnd(){
    record(0);
    if(scroller){ scroller.scrollTop = scroller.scrollHeight; return; }
    endEl = buildEnd(); var wrap = h("div", "st-scroll"); wrap.appendChild(endEl); clear(body); body.appendChild(wrap); one = null; reached = true; finish();
  }
  function build(){ if(mode === "scroll") buildScroll(); else buildOne(); }

  back.addEventListener("click", leave);
  modeB.addEventListener("click", function(){ mode = mode === "scroll" ? "page" : "scroll"; lset(MODE_KEY, mode); modeB.textContent = mode === "scroll" ? "\u2630" : "\u25A4"; startPage = cur; startY = 0; if(io){ io.disconnect(); io = null; } build(); });
  fsB.addEventListener("click", function(){ try{ if(document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen(); }catch(e){} });
  keyFn = function(e){
    if(e.key === "Escape") return; if(/input|textarea|select/i.test((e.target && e.target.tagName) || "")) return;
    if(e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && !scroller)){ if(!scroller || e.key !== "PageDown"){ e.preventDefault(); goPage(cur+1); } }
    else if(e.key === "ArrowLeft" || e.key === "PageUp"){ if(!scroller || e.key !== "PageUp"){ e.preventDefault(); goPage(cur-1); } }
  };
  visFn = function(){ if(document.hidden){ saveLocal(); flushKeepalive(); flushRemote(); } };
  document.addEventListener("keydown", keyFn); document.addEventListener("visibilitychange", visFn);
  RD = {el:el, cleanup:function(){ document.removeEventListener("keydown", keyFn); document.removeEventListener("visibilitychange", visFn); if(io) io.disconnect(); if(scroller) scroller.removeEventListener("scroll", onScroll); }};
  if(!preview){ setProgress(ep, cur, n, startY); }   /* opening an episode makes it the "last opened" one */
  build();
}

/* =====================================================================
   ADMIN: STORY MANAGER (only works for logins on the public.admins list, enforced by the database)
   ===================================================================== */
var SB_STORAGE = function(){ return SUPABASE_URL+"/storage/v1/object/"; };
var NEXT_ADMIN = false, PGS = [];   /* NEXT_ADMIN: false, or the admin page to open next ("home" or "news") */

function atok(){ return modToken(); }
function aCall(method, path, body, prefer){ return call(method, path, body, atok(), prefer ? {Prefer:prefer} : null).catch(function(e){ if(e && e.status === 401){ try{ sessionStorage.removeItem(MOD_KEY); }catch(x){} } throw e; }); }
function modal(o){
  return new Promise(function(res){
    var m = h("div", "st-modal"), b = h("div", "box"); b.appendChild(h("h4", "", o.title)); if(o.text) b.appendChild(h("p", "", o.text));
    var inp = null, chk = null, ok = button(o.ok || "OK", o.danger ? "st-b danger" : "st-b");
    if(o.type){ inp = h("input"); inp.type = "text"; inp.placeholder = "Type "+o.type; inp.style.cssText = "width:100%;background:var(--ring);border:2px solid var(--line);border-radius:10px;padding:10px 12px;color:var(--rope)"; b.appendChild(inp); }
    if(o.check){ var l = h("label", "ck"); l.style.cssText = "display:flex;gap:10px;align-items:flex-start;margin-top:12px;font-weight:700"; chk = h("input"); chk.type = "checkbox"; chk.style.cssText = "width:22px;height:22px;flex:none"; l.appendChild(chk); l.appendChild(document.createTextNode(o.check)); b.appendChild(l); }
    function upd(){ ok.disabled = !!((o.type && inp.value.trim() !== o.type) || (o.check && !chk.checked)); }
    if(inp) inp.addEventListener("input", upd); if(chk) chk.addEventListener("change", upd); upd();
    var row = h("div", "st-btns row"); row.style.marginTop = "16px"; var no = button("Cancel", "st-b ghost", function(){ done(false); }); row.appendChild(ok); row.appendChild(no); b.appendChild(row); m.appendChild(b); document.body.appendChild(m);
    function done(v){ if(m.parentNode) m.parentNode.removeChild(m); res(v); }
    ok.addEventListener("click", function(){ done(true); }); m.addEventListener("click", function(e){ if(e.target === m) done(false); });
    if(inp) inp.focus();
  });
}

/* ---------- picture handling: shrink and convert on the phone before upload ---------- */
function naturalSort(a, b){ return a.name.localeCompare(b.name, undefined, {numeric:true, sensitivity:"base"}); }
function loadBitmap(file){
  if(window.createImageBitmap){ return createImageBitmap(file, {imageOrientation:"from-image"}).catch(function(){ return createImageBitmap(file); }).catch(function(){ return viaImg(file); }); }
  return viaImg(file);
}
function viaImg(file){ return new Promise(function(ok, no){ var u = URL.createObjectURL(file), i = new Image(); i.onload = function(){ ok(i); }; i.onerror = function(){ URL.revokeObjectURL(u); no(new Error("not an image")); }; i.src = u; }); }
function optimize(file, maxW, q){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)) return Promise.reject(new Error("Only JPG, PNG or WebP pictures are allowed."));
  return loadBitmap(file).then(function(bm){
    var w0 = bm.width || bm.naturalWidth, h0 = bm.height || bm.naturalHeight, k = Math.min(1, maxW/w0), w = Math.round(w0*k), hh = Math.round(h0*k);
    var cv = document.createElement("canvas"); cv.width = w; cv.height = hh; cv.getContext("2d").drawImage(bm, 0, 0, w, hh);
    if(bm.close) try{ bm.close(); }catch(e){}
    return new Promise(function(ok){
      cv.toBlob(function(b){
        if(b && b.type === "image/webp"){ ok(b.size < file.size || k < 1 ? {blob:b, w:w, h:hh, ext:"webp"} : {blob:file, w:w0, h:h0, ext:file.type === "image/png" ? "png" : (file.type === "image/webp" ? "webp" : "jpg")}); return; }
        cv.toBlob(function(j){ ok(j && (j.size < file.size || k < 1) ? {blob:j, w:w, h:hh, ext:"jpg"} : {blob:file, w:w0, h:h0, ext:file.type === "image/png" ? "png" : (file.type === "image/webp" ? "webp" : "jpg")}); }, "image/jpeg", 0.86);
      }, "image/webp", q || 0.84);
    });
  });
}
function rid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2, 8); }
function xhrUpload(path, blob, onProg){
  return new Promise(function(ok, no){
    var x = new XMLHttpRequest(); x.open("POST", SB_STORAGE()+"story/"+path);
    x.setRequestHeader("apikey", SUPABASE_KEY); x.setRequestHeader("Authorization", "Bearer "+atok()); x.setRequestHeader("Content-Type", blob.type || "image/webp"); x.setRequestHeader("x-upsert", "false");
    if(x.upload && onProg) x.upload.onprogress = function(e){ if(e.lengthComputable) onProg(e.loaded/e.total); };
    x.onload = function(){ if(x.status >= 200 && x.status < 300) ok(SB_STORAGE()+"public/story/"+path); else { var er = new Error("upload "+x.status); er.status = x.status; no(er); } };
    x.onerror = function(){ no(new Error("network")); }; x.send(blob);
  });
}
function storageDelete(urls){
  var paths = (urls||[]).map(function(u){ var i = String(u).indexOf("/public/story/"); return i >= 0 ? decodeURIComponent(String(u).slice(i+14)) : null; }).filter(Boolean);
  if(!paths.length) return Promise.resolve();
  return fetch(SB_STORAGE()+"story", {method:"DELETE", headers:{apikey:SUPABASE_KEY, Authorization:"Bearer "+atok(), "Content-Type":"application/json"}, body:JSON.stringify({prefixes:paths})}).catch(function(){});
}

/* ---------- form builder ---------- */
function buildForm(fields, vals, kind){
  var box = h("div", "st-ad"), get = {};
  fields.forEach(function(f){
    var v = vals[f.k], wrap = h("div");
    if(f.type === "check"){
      var l = h("label", "ck"), c = h("input"); c.type = "checkbox"; c.checked = !!v; l.appendChild(c); l.appendChild(document.createTextNode(f.label)); wrap.appendChild(l); get[f.k] = function(){ return c.checked; };
    } else {
      var lb = h("label", "", f.label+(f.req ? " *" : "")); wrap.appendChild(lb); var inp;
      if(f.type === "textarea"){ inp = h("textarea"); inp.value = v == null ? "" : v; }
      else if(f.type === "select"){ inp = h("select"); f.opts.forEach(function(o){ var op = h("option", "", o[1]); op.value = o[0]; if(String(v) === String(o[0])) op.selected = true; inp.appendChild(op); }); }
      else if(f.type === "image"){
        var cur = v || "", prev = coverEl(cur, "No picture yet"), st = h("div", "st-note", cur ? "Picture saved. Choose a new one to replace it." : "Choose a picture (JPG, PNG or WebP)."), fi = h("input"); fi.type = "file"; fi.accept = "image/jpeg,image/png,image/webp";
        prev.style.width = f.wide ? "150px" : "110px"; if(f.ratio) prev.style.aspectRatio = f.ratio; prev.style.marginBottom = "8px"; wrap.appendChild(prev);
        fi.addEventListener("change", function(){
          var file = fi.files && fi.files[0]; if(!file) return; st.textContent = "Optimising and uploading...";
          optimize(file, f.maxW || 1000, 0.84).then(function(o){ return xhrUpload(f.folder+"/"+kind+"-"+rid()+"."+o.ext, o.blob, function(p){ st.textContent = "Uploading "+Math.round(p*100)+"%"; }); })
            .then(function(url){ var old = cur; cur = url; st.textContent = "Picture uploaded. Save to keep it."; var np = coverEl(cur, ""); np.style.width = prev.style.width; if(f.ratio) np.style.aspectRatio = f.ratio; np.style.marginBottom = "8px"; wrap.replaceChild(np, prev); prev = np; if(old && old !== vals[f.k]) storageDelete([old]); })
            .catch(function(e){ st.textContent = adminErrText(e); });
        });
        wrap.appendChild(st); wrap.appendChild(fi); var rm = button("Remove picture", "st-b ghost sm", function(){ cur = ""; st.textContent = "Picture removed. Save to keep that."; var np = coverEl("", "No picture yet"); np.style.width = prev.style.width; wrap.replaceChild(np, prev); prev = np; }); rm.style.marginTop = "8px"; wrap.appendChild(rm);
        get[f.k] = function(){ return cur || null; }; box.appendChild(wrap); return;
      }
      else { inp = h("input"); inp.type = f.type || "text"; inp.value = v == null ? "" : v; if(f.type === "number"){ inp.inputMode = "numeric"; } if(f.ph) inp.placeholder = f.ph; }
      wrap.appendChild(inp);
      if(f.hint){ var hn = h("div", "hint", f.hint); hn.style.cssText = "color:var(--steel);font-size:13px;margin-top:4px"; wrap.appendChild(hn); }
      get[f.k] = function(){ var x = inp.value; if(f.type === "number") return x === "" ? null : parseInt(x, 10); if(f.lines) return x.split(/\n+/).map(function(s){ return s.trim(); }).filter(Boolean); return x.trim(); };
    }
    box.appendChild(wrap);
  });
  return {el:box, values:function(){ var o = {}; Object.keys(get).forEach(function(k){ o[k] = get[k](); }); return o; }};
}
function msgBox(){ var m = h("p", "msg"); m.setAttribute("role", "status"); return {el:m, set:function(t, bad){ m.className = "msg "+(bad ? "err" : "ok"); m.textContent = t; }}; }
function afterSave(){ CAT = null; CAT_T = 0; }

/* ---------- admin sign-in ---------- */
function adminLogin(){
  clear(ROOT); ROOT.appendChild(crumbs([{t:"\u2190 Story Mode", fn:function(){ go({v:"home"}); }}, {t:"Manager"}]));
  var p = h("div", "panel st-ad"); p.appendChild(h("h2", "", "Story manager")); p.appendChild(h("p", "lead", "Sign in with your admin email to manage Story Mode."));
  var f = h("form"); f.noValidate = true; var em = h("input"); em.type = "email"; em.autocomplete = "username"; em.placeholder = "Admin email"; var pw = h("input"); pw.type = "password"; pw.autocomplete = "current-password"; pw.placeholder = "Password";
  var m = msgBox(), go1 = button("Sign in", "st-b"); go1.type = "submit"; f.appendChild(em); pw.style.marginTop = "10px"; f.appendChild(pw); var r = h("div", "st-btns"); r.style.marginTop = "14px"; r.appendChild(go1); f.appendChild(r); f.appendChild(m.el);
  f.addEventListener("submit", function(e){
    e.preventDefault(); m.set("Signing in...", false);
    fetch(SUPABASE_URL+"/auth/v1/token?grant_type=password", {method:"POST", headers:{apikey:SUPABASE_KEY, "Content-Type":"application/json"}, body:JSON.stringify({email:em.value.trim(), password:pw.value})})
      .then(function(r){ return r.json(); }).then(function(j){
        if(j && j.access_token){ try{ sessionStorage.setItem(MOD_KEY, JSON.stringify({token:j.access_token, exp:Date.now()+((j.expires_in||3600)*1000)-60000})); }catch(x){} pw.value = ""; go({v:"admin", a:(S.a && S.a.page) ? S.a : {page:"home"}}, true); }
        else m.set("Wrong email or password.", true);
      }).catch(function(){ m.set("Couldn't sign in. Try again.", true); });
  });
  p.appendChild(f); ROOT.appendChild(p);
}

/* ---------- admin pages ---------- */
function renderAdmin(){
  if(!isAdminTok()){ adminLogin(); return; }
  var a = S.a || {page:"home"}, seq = renderSeq; busy("Loading the manager...");
  fetchCatalog(atok()).then(function(c){
    if(seq !== renderSeq) return; ACAT = c; clear(ROOT);
    if(a.page === "series") adSeries(c, a.id); else if(a.page === "season") adSeason(c, a.id); else if(a.page === "ep") adEpisode(c, a.id);
    else if(a.page === "chars") adChars(c); else if(a.page === "char") adChar(c, a.id); else if(a.page === "news") adNews(); else adHome(c);
  }).catch(function(e){ if(seq !== renderSeq) return; if(e && e.status === 401){ adminLogin(); return; } failBox(adminErrText(e), function(){ render(); }); });
}
function A_(page, id){ go({v:"admin", a:{page:page, id:id}}); }
function statusChip(st){ return h("span", "st-chip "+(st === "published" ? "ok" : (st === "draft" ? "red" : "soon")), STATUS_LABEL[st] || st); }
function adRow(cover, title, sub, chips, acts){
  var r = h("div", "st-row"); r.appendChild(coverEl(cover, "")); var g = h("div", "gr"); g.appendChild(h("b", "", title)); if(sub) g.appendChild(h("span", "", sub)); if(chips && chips.length){ var m = h("div", "st-meta"); m.style.margin = "6px 0 0"; chips.forEach(function(x){ m.appendChild(x); }); g.appendChild(m); }
  r.appendChild(g); var ac = h("div", "acts"); acts.forEach(function(x){ ac.appendChild(x); }); r.appendChild(ac); return r;
}
function adTop(c, parts, title, eye){
  ROOT.appendChild(crumbs(parts)); ROOT.appendChild(topBar(eye || "STORY MANAGER", title, []));
}
function adHome(c){
  ROOT.appendChild(crumbs([{t:"\u2190 Story Mode", fn:function(){ go({v:"home"}); }}, {t:"Manager"}]));
  ROOT.appendChild(topBar("STORY MANAGER", "Manage Story Mode", [button("Sign out", "st-b ghost sm", function(){ try{ sessionStorage.removeItem(MOD_KEY); }catch(e){} go({v:"home"}, true); })]));
  ROOT.appendChild(h("div", "st-note", "Release plan: a new episode every Tuesday and every Friday. Episodes only go live when you publish or schedule them, and never without pages."));
  var hd = h("div", "st-h3"); hd.appendChild(document.createTextNode("Series")); hd.appendChild(button("+ New series", "st-b sm", function(){ A_("series", null); })); ROOT.appendChild(hd);
  if(!c.series.length) ROOT.appendChild(h("div", "st-empty", "No series yet. Create your first one."));
  c.series.forEach(function(s){
    var ns = seasonsOf(c, s).length, ne = c.eps.filter(function(e){ var se = c.seasonById[e.season_id]; return se && se.series_id === s.id; }).length;
    var chips = [statusChip(s.status)]; if(s.featured) chips.push(h("span", "st-chip soon", "Featured"));
    ROOT.appendChild(adRow(s.cover_url, s.title, ns+" seasons, "+ne+" episodes", chips, [button("Open", "st-b sm", function(){ A_("series", s.id); })]));
  });
  var hn = h("div", "st-h3"); hn.appendChild(document.createTextNode("News ticker")); hn.appendChild(button("Manage", "st-b ghost sm", function(){ A_("news"); })); ROOT.appendChild(hn);
  ROOT.appendChild(h("p", "lead", "The moving news at the top of every page, beside the Wrestling Buzz logo."));
  var h2 = h("div", "st-h3"); h2.appendChild(document.createTextNode("Characters")); h2.appendChild(button("Manage", "st-b ghost sm", function(){ A_("chars"); })); ROOT.appendChild(h2);
  ROOT.appendChild(h("p", "lead", c.chars.length+" character"+(c.chars.length === 1 ? "" : "s")+" in the database."));
}
function adSeries(c, id){
  var s = id ? c.seriesById[id] : null; if(id && !s){ A_("home"); return; }
  adTop(c, [{t:"Manager", fn:function(){ A_("home"); }}, {t:s ? s.title : "New series"}], s ? s.title : "New series");
  var fm = buildForm([
    {k:"title", label:"Title", req:1}, {k:"slug", label:"Web name (lowercase, no spaces)", hint:"Leave empty to make it from the title."}, {k:"tagline", label:"Short tagline"},
    {k:"description", label:"Description", type:"textarea"}, {k:"company", label:"Wrestling company", ph:"World Wrestling Alliance (WWA)"},
    {k:"planned_seasons", label:"Planned number of seasons", type:"number"}, {k:"status", label:"Status", type:"select", opts:[["draft", "Draft (hidden)"], ["published", "Published (visible to readers)"], ["coming_soon", "Coming soon"]]},
    {k:"featured", label:"Feature this series on the Story Mode home page", type:"check"}, {k:"sort", label:"Order on the page (small numbers first)", type:"number"},
    {k:"cover_url", label:"Cover artwork", type:"image", folder:"covers", maxW:1000, ratio:"2/3"}
  ], s || {status:"draft", company:"World Wrestling Alliance (WWA)", sort:0}, "series");
  var card = h("div", "panel"); card.appendChild(fm.el); var m = msgBox(); card.appendChild(m.el);
  var row = h("div", "st-btns"); row.style.marginTop = "14px";
  row.appendChild(button(s ? "Save changes" : "Create series", "st-b", function(){
    var v = fm.values(); if(!v.title){ m.set("Give the series a title.", true); return; } v.slug = slugify(v.slug || v.title); v.sort = v.sort || 0; if(!v.company) v.company = null;
    m.set("Saving...", false);
    (s ? aCall("PATCH", "story_series?id=eq."+s.id, v, "return=representation") : aCall("POST", "story_series", v, "return=representation")).then(function(r){ afterSave(); var row0 = r && r[0]; if(!s && row0){ A_("series", row0.id); } else { m.set("Saved.", false); } }).catch(function(e){ m.set(adminErrText(e), true); });
  }));
  if(s){ row.appendChild(button("Delete series", "st-b danger", function(){
    var ne = c.eps.filter(function(e){ var se = c.seasonById[e.season_id]; return se && se.series_id === s.id; }).length;
    modal({title:"Delete "+s.title+"?", text:"This permanently deletes the series, its "+seasonsOf(c, s).length+" seasons, "+ne+" episodes and every comic page. Readers' progress for these episodes is deleted too.", type:"DELETE", ok:"Delete forever", danger:true}).then(function(ok){
      if(!ok) return; var urls = [s.cover_url]; 
      aCall("GET", "story_pages?select=image_url,episode_id", null).then(function(pg){ var ids = {}; c.eps.forEach(function(e){ var se = c.seasonById[e.season_id]; if(se && se.series_id === s.id) ids[e.id] = 1; }); (pg||[]).forEach(function(p){ if(ids[p.episode_id]) urls.push(p.image_url); }); })
        .then(function(){ return aCall("DELETE", "story_series?id=eq."+s.id); }).then(function(){ afterSave(); storageDelete(urls); say("Series deleted"); A_("home"); }).catch(function(e){ m.set(adminErrText(e), true); });
    });
  })); }
  card.appendChild(row); ROOT.appendChild(card);
  if(!s) return;
  var hd = h("div", "st-h3"); hd.appendChild(document.createTextNode("Seasons")); hd.appendChild(button("+ New season", "st-b sm", function(){ A_("season", "new:"+s.id); })); ROOT.appendChild(hd);
  var list = seasonsOf(c, s); if(!list.length) ROOT.appendChild(h("div", "st-empty", "No seasons yet."));
  list.forEach(function(se){
    var eps = epsOfSeason(c, se), liveN = eps.filter(function(e){ return e.status === "published"; }).length;
    ROOT.appendChild(adRow(se.cover_url, "Season "+se.number+": "+se.title, eps.length+" episodes, "+liveN+" published"+(se.planned_episodes ? " (planned "+se.planned_episodes+")" : ""), [statusChip(se.status)], [button("Open", "st-b sm", function(){ A_("season", se.id); })]));
  });
}
function adSeason(c, id){
  var isNew = String(id).indexOf("new:") === 0, series = isNew ? c.seriesById[id.slice(4)] : null, se = isNew ? null : c.seasonById[id];
  if(!isNew){ if(!se){ A_("home"); return; } series = c.seriesById[se.series_id]; } if(!series){ A_("home"); return; }
  var nextNum = Math.max.apply(null, [0].concat(seasonsOf(c, series).map(function(x){ return x.number; })))+1;
  adTop(c, [{t:"Manager", fn:function(){ A_("home"); }}, {t:series.title, fn:function(){ A_("series", series.id); }}, {t:se ? "Season "+se.number : "New season"}], se ? "Season "+se.number+": "+se.title : "New season");
  var fm = buildForm([
    {k:"number", label:"Season number", type:"number", req:1}, {k:"title", label:"Season title", req:1}, {k:"description", label:"Description", type:"textarea"},
    {k:"status", label:"Availability", type:"select", opts:[["draft", "Draft (hidden)"], ["published", "Published (visible to readers)"], ["coming_soon", "Coming soon"]]},
    {k:"planned_episodes", label:"Planned number of episodes", type:"number", hint:"Readers earn the season reward after finishing this many episodes."},
    {k:"cover_url", label:"Season artwork (optional)", type:"image", folder:"covers", maxW:1000, ratio:"2/3"}
  ], se || {number:nextNum, status:"draft"}, "season");
  var card = h("div", "panel"); card.appendChild(fm.el); var m = msgBox(); card.appendChild(m.el); var row = h("div", "st-btns"); row.style.marginTop = "14px";
  row.appendChild(button(se ? "Save changes" : "Create season", "st-b", function(){
    var v = fm.values(); if(!v.title || !v.number){ m.set("Add a season number and title.", true); return; } v.series_id = series.id; m.set("Saving...", false);
    (se ? aCall("PATCH", "story_seasons?id=eq."+se.id, v, "return=representation") : aCall("POST", "story_seasons", v, "return=representation")).then(function(r){ afterSave(); if(!se && r && r[0]) A_("season", r[0].id); else m.set("Saved.", false); }).catch(function(e){ m.set(adminErrText(e), true); });
  }));
  if(se){ row.appendChild(button("Delete season", "st-b danger", function(){
    var eps = epsOfSeason(c, se); modal({title:"Delete Season "+se.number+"?", text:"This permanently deletes "+eps.length+" episodes and all of their comic pages.", type:"DELETE", ok:"Delete forever", danger:true}).then(function(ok){
      if(!ok) return; var ids = eps.map(function(e){ return e.id; }), urls = [se.cover_url].concat(eps.map(function(e){ return e.cover_url; }));
      (ids.length ? aCall("GET", "story_pages?select=image_url&episode_id=in.("+ids.join(",")+")") : Promise.resolve([])).then(function(pg){ (pg||[]).forEach(function(p){ urls.push(p.image_url); }); return aCall("DELETE", "story_seasons?id=eq."+se.id); })
        .then(function(){ afterSave(); storageDelete(urls); say("Season deleted"); A_("series", series.id); }).catch(function(e){ m.set(adminErrText(e), true); });
    });
  })); }
  card.appendChild(row); ROOT.appendChild(card);
  if(!se) return;
  var hd = h("div", "st-h3"); hd.appendChild(document.createTextNode("Episodes")); hd.appendChild(button("+ New episode", "st-b sm", function(){ A_("ep", "new:"+se.id); })); ROOT.appendChild(hd);
  var eps = epsOfSeason(c, se); if(!eps.length) ROOT.appendChild(h("div", "st-empty", "No episodes yet."));
  eps.forEach(function(e){
    var chips = [statusChip(e.status), h("span", "st-chip", pagesOf(e)+" pages")]; if(e.status === "scheduled") chips.push(h("span", "st-chip soon", fmtWhen(e.release_at)));
    ROOT.appendChild(adRow(e.cover_url || se.cover_url, "Episode "+e.number+": "+e.title, null, chips, [button("Open", "st-b sm", function(){ A_("ep", e.id); })]));
  });
}

function nextDow(dow, hour){   /* next Tuesday (2) or Friday (5) at the given hour, local time */
  var d = new Date(); d.setHours(hour, 0, 0, 0); var add = (dow - d.getDay() + 7) % 7; if(add === 0 && d <= new Date()) add = 7; d.setDate(d.getDate()+add); return d;
}
function toLocalInput(d){ var p = function(n){ return (n<10?"0":"")+n; }; return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes()); }

function adEpisode(c, id){
  var isNew = String(id).indexOf("new:") === 0, se = isNew ? c.seasonById[id.slice(4)] : null, ep = isNew ? null : c.epById[id];
  if(!isNew){ if(!ep){ A_("home"); return; } se = c.seasonById[ep.season_id]; } if(!se){ A_("home"); return; }
  var series = c.seriesById[se.series_id], nextNum = Math.max.apply(null, [0].concat(epsOfSeason(c, se).map(function(x){ return x.number; })))+1;
  adTop(c, [{t:"Manager", fn:function(){ A_("home"); }}, {t:series.title, fn:function(){ A_("series", series.id); }}, {t:"Season "+se.number, fn:function(){ A_("season", se.id); }}, {t:ep ? "Episode "+ep.number : "New episode"}], ep ? "Episode "+ep.number+": "+ep.title : "New episode");
  var fm = buildForm([
    {k:"number", label:"Episode number", type:"number", req:1}, {k:"title", label:"Episode title", req:1}, {k:"description", label:"Description", type:"textarea"},
    {k:"cover_url", label:"Episode cover artwork", type:"image", folder:"covers", maxW:1000, ratio:"2/3"}
  ], ep || {number:nextNum}, "episode");
  var card = h("div", "panel"); card.appendChild(h("div", "st-h3", "Episode details")); card.lastChild.style.marginTop = "0"; card.appendChild(fm.el); var m = msgBox(); card.appendChild(m.el);
  var row = h("div", "st-btns"); row.style.marginTop = "14px";
  function save(extra){
    var v = fm.values(); if(!v.title || !v.number){ m.set("Add an episode number and title.", true); return Promise.reject(new Error("skip")); }
    v.season_id = se.id; Object.keys(extra||{}).forEach(function(k){ v[k] = extra[k]; });
    return ep ? aCall("PATCH", "story_episodes?id=eq."+ep.id, v, "return=representation") : aCall("POST", "story_episodes", v, "return=representation");
  }
  row.appendChild(button(ep ? "Save details" : "Create episode (as draft)", "st-b", function(){ m.set("Saving...", false); save().then(function(r){ afterSave(); if(!ep && r && r[0]) A_("ep", r[0].id); else m.set("Saved.", false); }).catch(function(e){ if(e.message !== "skip") m.set(adminErrText(e), true); }); }));
  if(ep){ row.appendChild(button("Delete episode", "st-b danger", function(){
    modal({title:"Delete Episode "+ep.number+"?", text:"This permanently deletes the episode and its "+pagesOf(ep)+" comic pages.", ok:"Delete", danger:true}).then(function(ok){
      if(!ok) return; aCall("GET", "story_pages?select=image_url&episode_id=eq."+ep.id).then(function(pg){ var urls = (pg||[]).map(function(p){ return p.image_url; }); urls.push(ep.cover_url); return aCall("DELETE", "story_episodes?id=eq."+ep.id).then(function(){ storageDelete(urls); }); })
        .then(function(){ afterSave(); say("Episode deleted"); A_("season", se.id); }).catch(function(e){ m.set(adminErrText(e), true); });
    });
  })); }
  card.appendChild(row); ROOT.appendChild(card);
  if(!ep){ ROOT.appendChild(h("div", "st-note", "Create the episode first. Then you can upload its comic pages and publish it.")); return; }

  /* ----- publishing ----- */
  var pub = h("div", "panel st-ad"); pub.style.marginTop = "16px"; pub.appendChild(h("div", "st-h3", "Publishing")); pub.lastChild.style.marginTop = "0";
  var stLine = h("p", ""); stLine.appendChild(document.createTextNode("Status: ")); stLine.appendChild(statusChip(ep.status)); if(ep.status === "scheduled") stLine.appendChild(document.createTextNode("  \u00B7 goes live "+fmtWhen(ep.release_at)));
  if(ep.status === "published") stLine.appendChild(document.createTextNode("  \u00B7 live for readers")); pub.appendChild(stLine);
  var pm = msgBox();
  function patchStatus(body, okMsg){ pm.set("Working...", false); return aCall("PATCH", "story_episodes?id=eq."+ep.id, body, "return=representation").then(function(){ afterSave(); say(okMsg); A_("ep", ep.id); }).catch(function(e){ pm.set(adminErrText(e), true); }); }
  function nP(){ return PGS.filter(function(p){ return p.id; }).length; }   /* live count: pages uploaded on this screen count straight away */
  var lb = h("label", "", "Release date and time"); var dt = h("input"); dt.type = "datetime-local"; if(ep.release_at) dt.value = toLocalInput(new Date(ep.release_at));
  var q = h("div", "st-btns"); q.style.margin = "8px 0"; q.appendChild(button("Next Tuesday 6 pm", "st-b ghost sm", function(){ dt.value = toLocalInput(nextDow(2, 18)); })); q.appendChild(button("Next Friday 6 pm", "st-b ghost sm", function(){ dt.value = toLocalInput(nextDow(5, 18)); }));
  pub.appendChild(lb); pub.appendChild(dt); pub.appendChild(q);
  var pr = h("div", "st-btns"); pr.style.marginTop = "10px";
  pr.appendChild(button("Schedule release", "st-b ghost", function(){
    if(!dt.value){ pm.set("Choose a release date and time first.", true); return; } var when = new Date(dt.value); if(!(when > new Date())){ pm.set("Pick a time in the future, or use Publish now.", true); return; }
    if(!nP()){ pm.set("Upload at least one page before scheduling.", true); return; }
    modal({title:"Schedule Episode "+ep.number+"?", text:"It will appear for readers automatically on "+when.toLocaleString()+". Nothing is shown before then.", ok:"Schedule", check:"I have checked the pages and their order."}).then(function(ok){ if(ok) save({status:"scheduled", release_at:when.toISOString()}).then(function(){ afterSave(); say("Scheduled"); A_("ep", ep.id); }).catch(function(e){ if(e.message !== "skip") pm.set(adminErrText(e), true); }); });
  }));
  pr.appendChild(button("Publish now", "st-b", function(){
    if(!nP()){ pm.set("Upload at least one page before publishing.", true); return; }
    modal({title:"Publish Episode "+ep.number+" now?", text:"All readers will see it right away ("+nP()+" pages).", ok:"Publish", check:"I have checked the pages and their order."}).then(function(ok){ if(ok) save({status:"published", release_at:new Date().toISOString()}).then(function(){ afterSave(); say("Published"); A_("ep", ep.id); }).catch(function(e){ if(e.message !== "skip") pm.set(adminErrText(e), true); }); });
  }));
  if(ep.status !== "draft") pr.appendChild(button("Unpublish (back to draft)", "st-b ghost", function(){ modal({title:"Unpublish this episode?", text:"Readers will no longer see it. Their progress is kept.", ok:"Unpublish"}).then(function(ok){ if(ok) patchStatus({status:"draft"}, "Back to draft"); }); }));
  pr.appendChild(button("Preview", "st-b ghost", function(){ if(!nP()){ pm.set("Upload a page to preview.", true); return; } go({v:"reader", ep:ep.id, preview:true, a:{page:"ep", id:ep.id}}); }));
  pub.appendChild(pr); pub.appendChild(pm.el); ROOT.appendChild(pub);

  /* ----- comic pages ----- */
  var pgBox = h("div", "panel st-ad"); pgBox.style.marginTop = "16px"; pgBox.appendChild(h("div", "st-h3", "Comic pages")); pgBox.lastChild.style.marginTop = "0";
  pgBox.appendChild(h("p", "lead", "Select several pictures at once (or drag them here). They are numbered in file-name order, so name them page1, page2, page3... Then rearrange before publishing."));
  var drop = h("div", "st-drop", "Tap to choose pages, or drop images here"), fi = h("input"); fi.type = "file"; fi.multiple = true; fi.accept = "image/jpeg,image/png,image/webp"; fi.style.display = "none";
  drop.appendChild(fi); drop.addEventListener("click", function(){ fi.click(); });
  var mk = button("\u270E Make a page with speech bubbles", "st-b", function(){ openPageMaker(function(file){ addFiles([file]); }); }); mk.style.margin = "4px 0 8px"; pgBox.appendChild(mk);
  ["dragenter", "dragover"].forEach(function(t){ drop.addEventListener(t, function(e){ e.preventDefault(); drop.classList.add("over"); }); });
  ["dragleave", "drop"].forEach(function(t){ drop.addEventListener(t, function(e){ e.preventDefault(); drop.classList.remove("over"); }); });
  drop.addEventListener("drop", function(e){ var fl = e.dataTransfer && e.dataTransfer.files; if(fl && fl.length) addFiles(Array.prototype.slice.call(fl)); });
  fi.addEventListener("change", function(){ var fl = Array.prototype.slice.call(fi.files || []); fi.value = ""; if(fl.length) addFiles(fl); });
  var gm = msgBox(), grid = h("div", "st-thumbs"); pgBox.appendChild(drop); pgBox.appendChild(gm.el); pgBox.appendChild(grid); ROOT.appendChild(pgBox);
  PGS = []; var queue = [], active = 0, uploading = 0;

  function numbers(){ PGS.forEach(function(p, i){ if(p.numEl) p.numEl.textContent = i+1; }); }
  function persistOrder(){
    var ids = PGS.filter(function(p){ return p.id; }).map(function(p){ return p.id; });
    return aCall("POST", "rpc/story_reorder_pages", {p_episode:ep.id, p_ids:ids}).then(function(){ afterSave(); }).catch(function(e){ gm.set(adminErrText(e), true); });
  }
  function move(p, dir){ var i = PGS.indexOf(p), j = i+dir; if(j < 0 || j >= PGS.length) return; PGS.splice(i, 1); PGS.splice(j, 0, p); draw(); persistOrder(); }
  function remove(p){
    modal({title:"Delete page "+(PGS.indexOf(p)+1)+"?", text:"This removes the picture from the episode.", ok:"Delete", danger:true}).then(function(ok){
      if(!ok) return; var del = p.id ? aCall("DELETE", "story_pages?id=eq."+p.id) : Promise.resolve();
      del.then(function(){ storageDelete([p.url]); PGS.splice(PGS.indexOf(p), 1); draw(); afterSave(); return persistOrder(); }).catch(function(e){ gm.set(adminErrText(e), true); });
    });
  }
  function thumb(p){
    var t = h("div", "st-th"); t.draggable = !!p.id; var im = h("div", "im"), img = h("img"); img.src = p.url || p.local || ""; img.alt = ""; img.loading = "lazy"; im.appendChild(img);
    var nm = h("span", "n", ""); im.appendChild(nm); p.numEl = nm; var up = h("div", "up"), ui2 = h("i"); up.appendChild(ui2); p.barEl = ui2; if(p.id) up.style.display = "none"; im.appendChild(up); t.appendChild(im);
    if(p.err){ var er = h("div", "hint", p.err); er.style.cssText = "color:#ff7080;font-size:12px;margin-top:4px"; t.appendChild(er); t.appendChild(button("Retry", "st-b sm", function(){ p.err = null; draw(); enqueue(p); })); }
    var tb = h("div", "tb"), l = h("button", "", "\u25C0"), r = h("button", "", "\u25B6"), x = h("button", "", "\uD83D\uDDD1"); [l, r, x].forEach(function(b){ b.type = "button"; }); A(l, {"aria-label":"Move earlier"}); A(r, {"aria-label":"Move later"}); A(x, {"aria-label":"Delete page"});
    var locked = !p.id; l.disabled = locked || PGS.indexOf(p) === 0; r.disabled = locked || PGS.indexOf(p) === PGS.length-1; x.disabled = locked && !p.err;
    l.addEventListener("click", function(){ move(p, -1); }); r.addEventListener("click", function(){ move(p, 1); }); x.addEventListener("click", function(){ if(p.err && !p.id){ PGS.splice(PGS.indexOf(p), 1); draw(); } else remove(p); });
    tb.appendChild(l); tb.appendChild(r); tb.appendChild(x); t.appendChild(tb);
    t.addEventListener("dragstart", function(e){ dragP = p; t.classList.add("drag"); try{ e.dataTransfer.setData("text/plain", "p"); e.dataTransfer.effectAllowed = "move"; }catch(x2){} });
    t.addEventListener("dragend", function(){ t.classList.remove("drag"); dragP = null; });
    t.addEventListener("dragover", function(e){ if(dragP && p.id){ e.preventDefault(); t.classList.add("over"); } });
    t.addEventListener("dragleave", function(){ t.classList.remove("over"); });
    t.addEventListener("drop", function(e){ e.preventDefault(); t.classList.remove("over"); if(!dragP || dragP === p || !p.id) return; var i = PGS.indexOf(dragP), j = PGS.indexOf(p); PGS.splice(i, 1); PGS.splice(j, 0, dragP); dragP = null; draw(); persistOrder(); });
    return t;
  }
  var dragP = null;
  function draw(){
    clear(grid); PGS.forEach(function(p){ grid.appendChild(thumb(p)); }); numbers();
    if(!PGS.length) grid.appendChild(h("div", "st-empty", "No pages yet.")); 
    var done = PGS.filter(function(p){ return p.id; }).length; if(uploading === 0 && PGS.length) gm.set(done+" page"+(done === 1 ? "" : "s")+" saved as a draft. Pages are numbered 1 to "+done+".", false);
  }
  function enqueue(p){ queue.push(p); pump(); }
  function pump(){
    while(active < 2 && queue.length){ (function(p){ active++; uploading++; run(p).then(function(){}, function(){}).then(function(){ active--; uploading--; if(!queue.length && !active){ draw(); } pump(); }); })(queue.shift()); }
  }
  function run(p){
    return optimize(p.file, 1600, 0.82).then(function(o){
      p.w = o.w; p.h = o.h; var path = ep.id+"/"+rid()+"."+o.ext;
      return xhrUpload(path, o.blob, function(f){ if(p.barEl) p.barEl.style.width = Math.round(f*100)+"%"; }).then(function(url){
        return aCall("POST", "story_pages", {episode_id:ep.id, position:p.pos, image_url:url, storage_path:path, width:o.w, height:o.h}, "return=representation").then(function(r){
          p.id = r[0].id; p.url = url; p.file = null; if(p.local){ try{ URL.revokeObjectURL(p.local); }catch(e){} p.local = null; } afterSave(); draw();
        }).catch(function(e){ storageDelete([url]); throw e; });
      });
    }).catch(function(e){ p.err = (e && e.message === "network") ? "Network problem" : adminErrText(e); draw(); throw e; });
  }
  function addFiles(files){
    var imgs = files.filter(function(f){ return /^image\/(jpeg|png|webp)$/.test(f.type); }), bad = files.length-imgs.length;
    if(bad) gm.set(bad+" file"+(bad === 1 ? " was" : "s were")+" skipped. Only JPG, PNG and WebP pictures work.", true);
    imgs.sort(naturalSort); var base = PGS.length;
    imgs.forEach(function(f, i){ var p = {file:f, pos:base+i+1, local:URL.createObjectURL(f)}; PGS.push(p); });
    draw(); PGS.slice(base).forEach(enqueue);
  }
  aCall("GET", "story_pages?select=id,position,image_url,storage_path,width,height&episode_id=eq."+ep.id).then(function(rows){
    PGS = (rows||[]).sort(function(a, b){ return a.position-b.position; }).map(function(r){ return {id:r.id, url:r.image_url, pos:r.position}; }); draw();
  }).catch(function(e){ gm.set(adminErrText(e), true); });
}


/* ---------- news ticker (the moving news in the header) ---------- */
function adNews(){
  ROOT.appendChild(crumbs([{t:"Manager", fn:function(){ A_("home"); }}, {t:"News ticker"}]));
  ROOT.appendChild(topBar("SITE NEWS", "News ticker", []));
  ROOT.appendChild(h("div", "st-note", "These short messages scroll across the top of every page, next to the Wrestling Buzz logo. Keep each one short. Tap-able if you add a link."));
  var list = [], edit = null, m = msgBox();
  var card = h("div", "panel st-ad"), lbl = h("div", "st-h3", "Add a message"); lbl.style.marginTop = "0"; card.appendChild(lbl);
  var fm = buildForm([
    {k:"text", label:"Message (up to 140 letters)", req:1, ph:"Story Mode Episode 2 is out now!"},
    {k:"link", label:"Link when tapped (optional)", ph:"#story", hint:"Use #story, #promoter, #quiz, #ranks, or a full web address starting with https://"},
    {k:"ends_at", label:"Stop showing on (optional)", type:"datetime-local"}
  ], {}, "news");
  card.appendChild(fm.el);
  var inputs = fm.el.querySelectorAll("input");   /* text, link, date */
  var quick = h("div", "st-btns"); quick.style.margin = "8px 0"; [["Story Mode", "#story"], ["Promoter", "#promoter"], ["Quiz", "#quiz"], ["Ranks", "#ranks"]].forEach(function(q){ quick.appendChild(button(q[0], "st-b ghost sm", function(){ inputs[1].value = q[1]; })); }); card.appendChild(quick);
  card.appendChild(m.el);
  var row = h("div", "st-btns"); row.style.marginTop = "10px"; var saveB = button("Add message", "st-b", function(){ save(); }), cancelB = button("Cancel edit", "st-b ghost", function(){ reset(); }); cancelB.style.display = "none"; row.appendChild(saveB); row.appendChild(cancelB); card.appendChild(row); ROOT.appendChild(card);
  var box = h("div"); ROOT.appendChild(h("div", "st-h3", "Messages")); ROOT.appendChild(box);
  function reset(){ edit = null; inputs[0].value = ""; inputs[1].value = ""; inputs[2].value = ""; saveB.textContent = "Add message"; cancelB.style.display = "none"; }
  function done(msg){ if(window.WBTicker) window.WBTicker.refresh(); m.set(msg, false); load(); }
  function save(){
    var v = fm.values(); if(!v.text){ m.set("Type the message first.", true); return; } if(v.text.length > 140){ m.set("That's too long. Keep it under 140 letters.", true); return; }
    var link = v.link || null; if(link && !/^(#[a-zA-Z0-9_-]+|https?:\/\/\S+)$/.test(link)){ m.set("The link must start with # (like #story) or https://", true); return; }
    var body = {text:v.text, link:link, ends_at:v.ends_at ? new Date(v.ends_at).toISOString() : null}; m.set("Saving...", false);
    var p = edit ? aCall("PATCH", "site_news?id=eq."+edit.id, body) : aCall("POST", "site_news", Object.assign(body, {sort:Math.max.apply(null, [0].concat(list.map(function(x){ return x.sort || 0; })))+1, active:true}));
    p.then(function(){ var was = !!edit; reset(); done(was ? "Saved." : "Added. It is now scrolling in the header."); }).catch(function(e){ m.set(adminErrText(e), true); });
  }
  function swap(a, b){ if(!b) return; Promise.all([aCall("PATCH", "site_news?id=eq."+a.id, {sort:b.sort}), aCall("PATCH", "site_news?id=eq."+b.id, {sort:a.sort})]).then(function(){ done("Order changed."); }).catch(function(e){ m.set(adminErrText(e), true); }); }
  function draw(){
    clear(box); if(!list.length){ box.appendChild(h("div", "st-empty", "No messages yet. The ticker stays hidden until you add one.")); return; }
    list.forEach(function(n, i){
      var expired = n.ends_at && new Date(n.ends_at) <= new Date(), chips = [h("span", "st-chip "+(n.active && !expired ? "ok" : "red"), expired ? "Expired" : (n.active ? "Showing" : "Hidden"))];
      if(n.link) chips.push(h("span", "st-chip", n.link)); if(n.ends_at && !expired) chips.push(h("span", "st-chip soon", "Until "+fmtWhen(n.ends_at)));
      var r = h("div", "st-row"), g = h("div", "gr"); g.appendChild(h("b", "", n.text)); var mm = h("div", "st-meta"); mm.style.margin = "6px 0 0"; chips.forEach(function(c){ mm.appendChild(c); }); g.appendChild(mm); r.appendChild(g);
      var ac = h("div", "acts");
      var up = button("\u25B2", "st-b ghost sm", function(){ swap(n, list[i-1]); }), dn = button("\u25BC", "st-b ghost sm", function(){ swap(n, list[i+1]); }); up.disabled = i === 0; dn.disabled = i === list.length-1; A(up, {"aria-label":"Move up"}); A(dn, {"aria-label":"Move down"});
      ac.appendChild(up); ac.appendChild(dn);
      ac.appendChild(button(n.active ? "Hide" : "Show", "st-b ghost sm", function(){ aCall("PATCH", "site_news?id=eq."+n.id, {active:!n.active}).then(function(){ done(n.active ? "Hidden." : "Showing again."); }).catch(function(e){ m.set(adminErrText(e), true); }); }));
      ac.appendChild(button("Edit", "st-b ghost sm", function(){ edit = n; inputs[0].value = n.text; inputs[1].value = n.link || ""; inputs[2].value = n.ends_at ? toLocalInput(new Date(n.ends_at)) : ""; saveB.textContent = "Save changes"; cancelB.style.display = ""; window.scrollTo(0, 0); }));
      ac.appendChild(button("Delete", "st-b danger sm", function(){ modal({title:"Delete this message?", text:n.text, ok:"Delete", danger:true}).then(function(ok){ if(ok) aCall("DELETE", "site_news?id=eq."+n.id).then(function(){ if(edit && edit.id === n.id) reset(); done("Deleted."); }).catch(function(e){ m.set(adminErrText(e), true); }); }); }));
      r.appendChild(ac); box.appendChild(r);
    });
  }
  function load(){ aCall("GET", "site_news?select=*&order=sort.asc,created_at.desc").then(function(rows){ list = rows || []; draw(); }).catch(function(e){ m.set(adminErrText(e), true); }); }
  load();
}

/* ---------- characters ---------- */
function adChars(c){
  ROOT.appendChild(crumbs([{t:"Manager", fn:function(){ A_("home"); }}, {t:"Characters"}]));
  ROOT.appendChild(topBar("STORY MANAGER", "Characters", [button("+ Add character", "st-b sm", function(){ A_("char", null); })]));
  if(!c.chars.length) ROOT.appendChild(h("div", "st-empty", "No characters yet."));
  c.chars.forEach(function(ch){ ROOT.appendChild(adRow(ch.portrait_url, ch.name, ch.nickname ? "\u201C"+ch.nickname+"\u201D" : (ch.role || ""), ch.alignment ? [h("span", "st-al "+ch.alignment, ALIGN[ch.alignment])] : [], [button("Edit", "st-b sm", function(){ A_("char", ch.id); })])); });
}
function adChar(c, id){
  var ch = id ? c.chars.filter(function(x){ return x.id === id; })[0] : null; if(id && !ch){ A_("chars"); return; }
  ROOT.appendChild(crumbs([{t:"Manager", fn:function(){ A_("home"); }}, {t:"Characters", fn:function(){ A_("chars"); }}, {t:ch ? ch.name : "New character"}]));
  var seriesOpts = [["", "(not linked to a series)"]].concat(c.series.map(function(s){ return [s.id, s.title]; }));
  var fm = buildForm([
    {k:"name", label:"Name", req:1}, {k:"nickname", label:"Nickname"}, {k:"role", label:"Role in the story"}, {k:"alignment", label:"Alignment", type:"select", opts:[["", "(none)"], ["face", "Face (hero)"], ["heel", "Heel (villain)"], ["tweener", "Tweener (in between)"]]},
    {k:"style", label:"Wrestling style"}, {k:"attire", label:"Attire"}, {k:"traits", label:"Personality"}, {k:"bio", label:"Biography", type:"textarea"},
    {k:"championships", label:"Championships (one per line)", type:"textarea", lines:1}, {k:"rivalries", label:"Rivalries (one name per line)", type:"textarea", lines:1},
    {k:"company", label:"Wrestling company", ph:"World Wrestling Alliance (WWA)"}, {k:"series_id", label:"Series", type:"select", opts:seriesOpts}, {k:"sort", label:"Order (small numbers first)", type:"number"},
    {k:"portrait_url", label:"Portrait", type:"image", folder:"characters", maxW:800, ratio:"3/4"}
  ], ch ? Object.assign({}, ch, {championships:(ch.championships||[]).join("\n"), rivalries:(ch.rivalries||[]).join("\n"), series_id:ch.series_id || ""}) : {sort:0, company:"World Wrestling Alliance (WWA)"}, "character");
  var card = h("div", "panel"); card.appendChild(fm.el); var m = msgBox(); card.appendChild(m.el); var row = h("div", "st-btns"); row.style.marginTop = "14px";
  row.appendChild(button(ch ? "Save changes" : "Add character", "st-b", function(){
    var v = fm.values(); if(!v.name){ m.set("Give the character a name.", true); return; }
    v.slug = slugify(ch ? ch.slug : v.name) || rid(); if(!v.series_id) v.series_id = null; if(!v.alignment) v.alignment = null; v.sort = v.sort || 0; ["nickname", "role", "style", "attire", "traits", "bio", "company"].forEach(function(k){ if(!v[k]) v[k] = null; });
    m.set("Saving...", false);
    (ch ? aCall("PATCH", "story_characters?id=eq."+ch.id, v, "return=representation") : aCall("POST", "story_characters", v, "return=representation")).then(function(){ afterSave(); say("Saved"); A_("chars"); }).catch(function(e){ m.set(adminErrText(e), true); });
  }));
  if(ch) row.appendChild(button("Delete", "st-b danger", function(){ modal({title:"Delete "+ch.name+"?", text:"This removes the character profile.", ok:"Delete", danger:true}).then(function(ok){ if(ok) aCall("DELETE", "story_characters?id=eq."+ch.id).then(function(){ afterSave(); storageDelete([ch.portrait_url]); say("Deleted"); A_("chars"); }).catch(function(e){ m.set(adminErrText(e), true); }); }); }));
  card.appendChild(row); ROOT.appendChild(card);
}


/* =====================================================================
   PAGE MAKER: turn plain pictures into finished comic pages (panels, speech bubbles, captions, sound effects)
   ===================================================================== */
var PW = 1200, PH = 1800;
var F_SPEECH = "'Comic Neue','Comic Sans MS','Chalkboard SE','Segoe UI',sans-serif", F_SHOUT = "Bangers,Anton,Impact,'Arial Black',sans-serif";
function loadFonts(){
  if(!document.getElementById("st-fonts")){ var l = document.createElement("link"); l.id = "st-fonts"; l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Bangers&family=Comic+Neue:wght@700&display=swap"; document.head.appendChild(l); }
  if(!document.fonts || !document.fonts.load) return Promise.resolve();
  return Promise.race([Promise.all([document.fonts.load("700 40px 'Comic Neue'"), document.fonts.load("40px Bangers")]), new Promise(function(r){ setTimeout(r, 2500); })]).catch(function(){});
}
function layoutRects(kind){
  var m = 40, g = 24, W = PW-2*m, H = PH-2*m;
  if(kind === "full") return [{x:0, y:0, w:PW, h:PH}];
  if(kind === "2"){ var a = (H-g)/2; return [{x:m, y:m, w:W, h:a}, {x:m, y:m+a+g, w:W, h:a}]; }
  if(kind === "3"){ var b = (H-2*g)/3; return [0, 1, 2].map(function(i){ return {x:m, y:m+i*(b+g), w:W, h:b}; }); }
  var cw = (W-g)/2, ch = (H-g)/2; return [0, 1, 2, 3].map(function(i){ return {x:m+(i%2)*(cw+g), y:m+Math.floor(i/2)*(ch+g), w:cw, h:ch}; });
}
function wrapText(ctx, text, maxW){
  var out = [];
  String(text || "").split("\n").forEach(function(par){
    var words = par.split(/\s+/).filter(Boolean), line = "";
    if(!words.length){ out.push(""); return; }
    words.forEach(function(w){ var t = line ? line+" "+w : w; if(line && ctx.measureText(t).width > maxW){ out.push(line); line = w; } else line = t; });
    out.push(line);
  });
  return out.length ? out : [""];
}
function itemFont(it){ return it.type === "shout" ? "400 "+Math.round(it.fs*1.2)+"px "+F_SHOUT : (it.type === "sfx" ? "400 "+Math.round(it.fs*1.9)+"px "+F_SHOUT : "700 "+it.fs+"px "+F_SPEECH); }
function drawPanelImg(ctx, r, p){
  if(!p.src) return false;
  var iw = p.src.width, ih = p.src.height, s = Math.max(r.w/iw, r.h/ih)*p.zoom, dw = iw*s, dh = ih*s;
  var mx = (dw-r.w)/2, my = (dh-r.h)/2; p.ox = Math.max(-mx, Math.min(mx, p.ox)); p.oy = Math.max(-my, Math.min(my, p.oy));
  ctx.drawImage(p.src, r.x+(r.w-dw)/2+p.ox, r.y+(r.h-dh)/2+p.oy, dw, dh); return true;
}
function drawItem(ctx, it, ui, sel){
  ctx.save(); ctx.font = itemFont(it); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  var txt = (it.type === "caption" ? it.text : String(it.text || "").toUpperCase()), lh = it.fs*(it.type === "sfx" ? 1.9 : (it.type === "shout" ? 1.2 : 1))*1.15;
  var lines = wrapText(ctx, txt, it.w), tw = 0; lines.forEach(function(l){ tw = Math.max(tw, ctx.measureText(l).width); }); var th = lines.length*lh;
  var cx = it.x, cy = it.y, hw, hh;
  function words(col){ ctx.fillStyle = col || "#111"; lines.forEach(function(l, i){ ctx.fillText(l, cx, cy-th/2+lh*(i+0.5)); }); }
  if(it.type === "sfx"){
    hw = tw/2+16; hh = th/2+10; ctx.translate(cx, cy); ctx.rotate(-0.1); ctx.translate(-cx, -cy);
    ctx.lineWidth = Math.max(8, it.fs*0.32); ctx.strokeStyle = "#111"; ctx.fillStyle = it.color || "#E01B32";
    lines.forEach(function(l, i){ var y = cy-th/2+lh*(i+0.5); ctx.strokeText(l, cx, y); ctx.fillText(l, cx, y); });
  } else if(it.type === "caption"){
    hw = tw/2+26; hh = th/2+20; ctx.fillStyle = "#F7D54A"; ctx.strokeStyle = "#111"; ctx.lineWidth = 5; ctx.fillRect(cx-hw, cy-hh, hw*2, hh*2); ctx.strokeRect(cx-hw, cy-hh, hw*2, hh*2); words("#111");
  } else if(it.type === "shout"){
    hw = tw/2*1.3+50; hh = th/2*1.3+44; var n = 16, pts = [];
    for(var i = 0; i < n*2; i++){ var a = i/(n*2)*Math.PI*2, k = i%2 ? 0.8 : 1.16; pts.push([cx+Math.cos(a)*hw*k, cy+Math.sin(a)*hh*k]); }
    ctx.beginPath(); pts.forEach(function(p, i){ if(i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fillStyle = "#FFF1A8"; ctx.strokeStyle = "#111"; ctx.lineWidth = 7; ctx.fill(); ctx.stroke(); words("#B00F22");
    hw *= 1.16; hh *= 1.16;
  } else {
    hw = Math.max(tw/2*1.36+30, 70); hh = Math.max(th/2*1.36+26, 52);
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "#111"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(cx, cy, hw, hh, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    var tx = it.tx, ty = it.ty;
    if(it.type === "thought"){
      var dx = tx-cx, dy = ty-cy, d = Math.sqrt(dx*dx+dy*dy) || 1, ux = dx/d, uy = dy/d, ex = cx+ux*hw*0.9, ey = cy+uy*hh*0.9, dist = Math.max(30, d-Math.min(hw, hh)*0.9);
      [[0.22, 22], [0.55, 15], [0.9, 9]].forEach(function(c){ ctx.beginPath(); ctx.arc(ex+ux*dist*c[0], ey+uy*dist*c[0], c[1], 0, Math.PI*2); ctx.fill(); ctx.stroke(); });
    } else {
      var th0 = Math.atan2((ty-cy)/hh, (tx-cx)/hw), sp = 0.3, b1 = [cx+Math.cos(th0-sp)*hw, cy+Math.sin(th0-sp)*hh], b2 = [cx+Math.cos(th0+sp)*hw, cy+Math.sin(th0+sp)*hh], i1 = [cx+Math.cos(th0-sp)*hw*0.86, cy+Math.sin(th0-sp)*hh*0.86], i2 = [cx+Math.cos(th0+sp)*hw*0.86, cy+Math.sin(th0+sp)*hh*0.86];
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(i1[0], i1[1]); ctx.lineTo(b1[0], b1[1]); ctx.lineTo(tx, ty); ctx.lineTo(b2[0], b2[1]); ctx.lineTo(i2[0], i2[1]); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(b1[0], b1[1]); ctx.lineTo(tx, ty); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
    }
    words("#111");
  }
  ctx.restore();
  it._b = {cx:cx, cy:cy, hw:hw, hh:hh};
  if(ui && sel){
    ctx.save(); ctx.strokeStyle = "#2f9bff"; ctx.lineWidth = 4; ctx.setLineDash([14, 10]); ctx.strokeRect(cx-hw-8, cy-hh-8, hw*2+16, hh*2+16);
    if(it.type === "speech" || it.type === "thought"){ ctx.setLineDash([]); ctx.fillStyle = "#E01B32"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(it.tx, it.ty, 22, 0, Math.PI*2); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
}
function drawPage(ctx, k, st, ui){
  ctx.save(); ctx.scale(k, k); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, PW, PH);
  var rects = layoutRects(st.layout);
  rects.forEach(function(r, i){
    var p = st.panels[i]; ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    var drew = drawPanelImg(ctx, r, p);
    if(!drew){ ctx.fillStyle = ui ? "#3a2a30" : "#ddd"; ctx.fillRect(r.x, r.y, r.w, r.h); if(ui){ ctx.fillStyle = "#b9a9ae"; ctx.font = "700 44px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("Panel "+(i+1)+": add a picture", r.x+r.w/2, r.y+r.h/2); } }
    ctx.restore();
    if(st.layout !== "full"){ ctx.strokeStyle = (ui && st.sel === "p"+i) ? "#2f9bff" : "#111"; ctx.lineWidth = (ui && st.sel === "p"+i) ? 10 : 8; ctx.strokeRect(r.x, r.y, r.w, r.h); }
  });
  st.items.forEach(function(it){ drawItem(ctx, it, ui, ui && st.sel === it.id); });
  ctx.restore();
}
function downscale(bm, max){
  var w = bm.width || bm.naturalWidth, h = bm.height || bm.naturalHeight, k = Math.min(1, max/Math.max(w, h)), cv = document.createElement("canvas");
  cv.width = Math.round(w*k); cv.height = Math.round(h*k); cv.getContext("2d").drawImage(bm, 0, 0, cv.width, cv.height); if(bm.close) try{ bm.close(); }catch(e){} return cv;
}

function openPageMaker(onDone){
  var st = {layout:"full", panels:[{src:null, zoom:1, ox:0, oy:0}], items:[], sel:null}, nid = 1;
  var ov = h("div", "st-pm"), hd = h("div", "st-pmh"), x = h("button", "st-ib", "\u2715"); x.type = "button"; A(x, {"aria-label":"Close page maker"});
  var ttl = h("div", "tt", "Page Maker"), done = button("Add to episode", "st-b sm", null); hd.appendChild(x); hd.appendChild(ttl); hd.appendChild(done);
  var body = h("div", "st-pmb"), cwrap = h("div", "st-pmc"), cv = h("canvas"); cv.width = 600; cv.height = 900; cwrap.appendChild(cv);
  var ctl = h("div", "st-pmt"); body.appendChild(cwrap); body.appendChild(ctl); ov.appendChild(hd); ov.appendChild(body); document.body.appendChild(ov);
  var ctx = cv.getContext("2d"), raf = 0;
  function redraw(){ if(raf) return; raf = requestAnimationFrame(function(){ raf = 0; drawPage(ctx, cv.width/PW, st, true); }); }
  function close(){ if(raf) cancelAnimationFrame(raf); if(ov.parentNode) ov.parentNode.removeChild(ov); }
  x.addEventListener("click", function(){ if(!st.items.length && !st.panels.some(function(p){ return p.src; })) { close(); return; } modal({title:"Close without saving?", text:"Your page hasn't been added to the episode yet.", ok:"Close"}).then(function(ok){ if(ok) close(); }); });

  function sel(){ var it = null; st.items.forEach(function(i){ if(i.id === st.sel) it = i; }); return it; }
  function selPanel(){ return /^p\d+$/.test(st.sel || "") ? st.panels[+st.sel.slice(1)] : null; }
  function sliderRow(label, min, max, val, on){
    var w = h("label", "st-pmr"); w.appendChild(h("span", "", label)); var r = h("input"); r.type = "range"; r.min = min; r.max = max; r.value = val; r.addEventListener("input", function(){ on(+r.value); redraw(); }); w.appendChild(r); return w;
  }
  function pickImage(i){
    var f = h("input"); f.type = "file"; f.accept = "image/jpeg,image/png,image/webp";
    f.addEventListener("change", function(){
      var file = f.files && f.files[0]; if(!file) return;
      loadBitmap(file).then(function(bm){ st.panels[i].src = downscale(bm, 2200); st.panels[i].zoom = 1; st.panels[i].ox = 0; st.panels[i].oy = 0; st.sel = "p"+i; controls(); redraw(); }).catch(function(){ say("That picture couldn't be opened."); });
    }); f.click();
  }
  function setLayout(kind){
    var n = layoutRects(kind).length; while(st.panels.length < n) st.panels.push({src:null, zoom:1, ox:0, oy:0}); st.panels.length = Math.max(n, st.panels.filter(function(p){ return p.src; }).length > n ? n : n);
    st.layout = kind; st.sel = null; controls(); redraw();
  }
  function addItem(type){
    if(st.items.length >= 14){ say("That's plenty for one page."); return; }
    var rects = layoutRects(st.layout), r = rects[0], it = {id:nid++, type:type, text:type === "sfx" ? "BOOM!" : (type === "caption" ? "Meanwhile, backstage..." : (type === "shout" ? "NO WAY!" : "Type your words here")),
      x:PW/2+((st.items.length%2) ? 140 : -140), y:260+(st.items.length%5)*330, w:type === "sfx" ? 700 : (type === "caption" ? 620 : 420), fs:type === "sfx" ? 56 : (type === "shout" ? 54 : 46), color:"#E01B32"};
    it.tx = it.x-90; it.ty = Math.min(it.y+230, PH-70); st.items.push(it); st.sel = it.id; controls(); redraw();
  }
  function controls(){
    clear(ctl);
    var lay = h("div", "st-pmg"); lay.appendChild(h("b", "", "1. Layout"));
    var lr = h("div", "st-pmrow"); [["full", "Full page"], ["2", "2 panels"], ["3", "3 panels"], ["4", "4 panels"]].forEach(function(o){ var b = button(o[1], "st-b sm"+(st.layout === o[0] ? "" : " ghost"), function(){ setLayout(o[0]); }); lr.appendChild(b); }); lay.appendChild(lr); ctl.appendChild(lay);
    var pg = h("div", "st-pmg"); pg.appendChild(h("b", "", "2. Pictures")); var pr = h("div", "st-pmrow");
    st.panels.slice(0, layoutRects(st.layout).length).forEach(function(p, i){ var b = button((st.layout === "full" ? "" : "Panel "+(i+1)+": ")+(p.src ? "Change picture" : "Add picture"), "st-b sm"+(p.src ? " ghost" : ""), function(){ pickImage(i); }); pr.appendChild(b); }); pg.appendChild(pr);
    var sp = selPanel(); if(sp && sp.src){ pg.appendChild(sliderRow("Zoom", 100, 300, Math.round(sp.zoom*100), function(v){ sp.zoom = v/100; })); pg.appendChild(h("p", "hint", "Drag the picture on the page to move it inside its panel.")); pg.lastChild.style.cssText = "color:var(--steel);font-size:13px;margin:4px 0 0"; }
    ctl.appendChild(pg);
    var ad = h("div", "st-pmg"); ad.appendChild(h("b", "", "3. Add words")); var ar = h("div", "st-pmrow");
    [["speech", "+ Speech"], ["thought", "+ Thought"], ["shout", "+ Shout"], ["caption", "+ Caption"], ["sfx", "+ Sound FX"]].forEach(function(o){ ar.appendChild(button(o[1], "st-b sm ghost", function(){ addItem(o[0]); })); }); ad.appendChild(ar);
    var it = sel();
    if(it){
      var ed = h("div", "st-pmed"); var ta = h("textarea"); ta.value = it.text; ta.rows = 3; ta.addEventListener("input", function(){ it.text = ta.value; redraw(); }); ed.appendChild(ta);
      ed.appendChild(sliderRow("Box width", 180, 1000, it.w, function(v){ it.w = v; })); ed.appendChild(sliderRow("Text size", 26, 110, it.fs, function(v){ it.fs = v; }));
      if(it.type === "sfx"){ var cs = h("select"); [["#E01B32", "Red"], ["#FFD23F", "Yellow"], ["#FFFFFF", "White"], ["#35C27A", "Green"], ["#2f9bff", "Blue"]].forEach(function(c){ var o = h("option", "", c[1]); o.value = c[0]; if(it.color === c[0]) o.selected = true; cs.appendChild(o); }); cs.addEventListener("change", function(){ it.color = cs.value; redraw(); }); ed.appendChild(cs); }
      if(it.type === "speech" || it.type === "thought") ed.appendChild(h("p", "", "Drag the red dot to point the tail at who is talking.")), ed.lastChild.style.cssText = "color:var(--steel);font-size:13px;margin:4px 0";
      var rr = h("div", "st-pmrow"); rr.appendChild(button("Duplicate", "st-b sm ghost", function(){ var c = JSON.parse(JSON.stringify(it)); c.id = nid++; c.x += 40; c.y += 40; c.tx += 40; c.ty += 40; st.items.push(c); st.sel = c.id; controls(); redraw(); }));
      rr.appendChild(button("Delete", "st-b sm danger", function(){ st.items = st.items.filter(function(i){ return i !== it; }); st.sel = null; controls(); redraw(); })); ed.appendChild(rr); ad.appendChild(ed);
    } else ad.appendChild(h("p", "", "Tap a bubble on the page to edit it. Drag it to move it.")), ad.lastChild.style.cssText = "color:var(--steel);font-size:13px;margin:8px 0 0";
    ctl.appendChild(ad);
  }
  /* ----- dragging on the page: bubbles and tails move, anything else pans the picture in the panel under the finger ----- */
  var drag = null;
  function pt(e){ var r = cv.getBoundingClientRect(); return {x:(e.clientX-r.left)/r.width*PW, y:(e.clientY-r.top)/r.height*PH}; }
  function hitItem(p){ for(var i = st.items.length-1; i >= 0; i--){ var b = st.items[i]._b; if(b && Math.abs(p.x-b.cx) <= b.hw && Math.abs(p.y-b.cy) <= b.hh) return st.items[i]; } return null; }
  cv.addEventListener("pointerdown", function(e){
    var p = pt(e), s = sel(); try{ cv.setPointerCapture(e.pointerId); }catch(x1){}
    if(s && (s.type === "speech" || s.type === "thought") && Math.abs(p.x-s.tx) < 50 && Math.abs(p.y-s.ty) < 50){ drag = {k:"tail", it:s}; return; }
    var it = hitItem(p);
    if(it){ st.sel = it.id; drag = {k:"item", it:it, dx:p.x-it.x, dy:p.y-it.y}; controls(); redraw(); return; }
    var rects = layoutRects(st.layout), hit = -1; rects.forEach(function(r, i){ if(p.x >= r.x && p.x <= r.x+r.w && p.y >= r.y && p.y <= r.y+r.h) hit = i; });
    if(hit >= 0){ st.sel = "p"+hit; var pn = st.panels[hit]; drag = pn.src ? {k:"pan", pn:pn, sx:p.x, sy:p.y, ox:pn.ox, oy:pn.oy} : null; controls(); redraw(); if(!pn.src) pickImage(hit); }
    else { st.sel = null; controls(); redraw(); }
  });
  cv.addEventListener("pointermove", function(e){
    if(!drag) return; var p = pt(e);
    if(drag.k === "item"){ var it = drag.it, nx = p.x-drag.dx, ny = p.y-drag.dy; it.tx += nx-it.x; it.ty += ny-it.y; it.x = nx; it.y = ny; }
    else if(drag.k === "tail"){ drag.it.tx = p.x; drag.it.ty = p.y; }
    else if(drag.k === "pan"){ drag.pn.ox = drag.ox+(p.x-drag.sx); drag.pn.oy = drag.oy+(p.y-drag.sy); }
    redraw();
  });
  function up(){ drag = null; }
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);

  done.addEventListener("click", function(){
    if(!st.panels.slice(0, layoutRects(st.layout).length).some(function(p){ return p.src; })){ say("Add at least one picture first."); return; }
    done.disabled = true; done.textContent = "Making page...";
    loadFonts().then(function(){
      var ex = document.createElement("canvas"); ex.width = PW; ex.height = PH; var save = st.sel; st.sel = null; drawPage(ex.getContext("2d"), 1, st, false); st.sel = save;
      ex.toBlob(function(b){
        var finish = function(blob){ var name = "page-maker-"+Date.now()+(blob.type === "image/webp" ? ".webp" : ".jpg"); close(); onDone(new File([blob], name, {type:blob.type})); };
        if(b && b.type === "image/webp") finish(b); else ex.toBlob(function(j){ if(j) finish(j); else { done.disabled = false; done.textContent = "Add to episode"; say("Couldn't make the page. Try again."); } }, "image/jpeg", 0.92);
      }, "image/webp", 0.92);
    });
  });
  loadFonts().then(redraw); controls(); redraw();
}

/* =====================================================================
   START UP
   ===================================================================== */
function ensureRoot(){
  var v = document.getElementById("v-story"); if(!v) return false;
  if(!ROOT){ ROOT = document.createElement("div"); ROOT.id = "st-root"; ROOT.className = "st-wrap"; v.appendChild(ROOT); }
  return true;
}
function show(){
  injectCss(); registerBadges(); if(!ensureRoot()) return;
  var st = null; try{ st = history.state && history.state.wbs; }catch(e){}
  if(NEXT_ADMIN){ S = {v:"admin", a:{page:NEXT_ADMIN === "news" ? "news" : "home"}}; NEXT_ADMIN = false; try{ history.replaceState({wbs:S}, "", "#story"); }catch(e){} }
  else S = (st && st.v) ? st : {v:"home"};
  syncProgress(false).then(function(){ if(S.v === "home" && document.getElementById("v-story").classList.contains("on") && !RD) render(); });
  render();
}
window.addEventListener("popstate", function(e){
  if(!/^#story/.test(location.hash) || !ROOT) return;
  var v = document.getElementById("v-story"); if(!v || !v.classList.contains("on")) return;
  S = (e.state && e.state.wbs) || {v:"home"}; render();
});
window.addEventListener("hashchange", function(){ if(!/^#story/.test(location.hash)){ closeReader(); } });
window.addEventListener("pagehide", function(){ saveLocal(); flushKeepalive(); });
document.addEventListener("click", function(e){
  var a = e.target.closest && e.target.closest("#st-admin-link, #st-news-link"); if(!a) return;
  e.preventDefault(); NEXT_ADMIN = a.id === "st-news-link" ? "news" : "home"; if(location.hash === "#story") show(); else location.hash = "#story";
});
window.WBStory = {show:show, openAdmin:function(page){ NEXT_ADMIN = page || "home"; if(location.hash === "#story") show(); else location.hash = "#story"; }};
registerBadges();
if(/^#story/.test(location.hash)) show();
})();
