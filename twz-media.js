/* TWZ intro video and theme music. Plays when a visitor enters TWZ, stops when they leave. */
(function(){
  if(window.TWZMedia) return;
  var inside = false, visit = 0, theme = null, themeSrc = "", ctx = null, gain = null, overlay = null, bar = null, soundBtn = null,
      cfg = null, level = 0.4, duck = 1, previewing = false, stopTimer = 0, siteWasOn = false, hold = false;

  function get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  function url(path){ return SUPABASE_URL+"/storage/v1/object/public/twz-media/"+path.split("/").map(encodeURIComponent).join("/"); }
  function muted(){ return get("twz_music_off")==="1"; }

  /* While the TWZ theme is on, the rest of the site's audio may not start on top of it. */
  var realPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function(){
    if(hold && this.tagName==="AUDIO" && !this.getAttribute("data-twz")) return Promise.resolve();
    return realPlay.apply(this, arguments);
  };
  if(typeof window.musOn==="function"){ var realOn = window.musOn; window.musOn = function(){ if(!hold) realOn(); }; }

  function holdSite(){
    if(hold) return;
    siteWasOn = typeof mOn!=="undefined" && mOn;
    if(siteWasOn && typeof musOff==="function") musOff();
    hold = true;
    var b = document.getElementById("mus"); if(b) b.style.display = "none";
  }
  function releaseSite(){
    if(!hold) return;
    hold = false;
    var b = document.getElementById("mus"); if(b) b.style.display = "";
    if(siteWasOn && typeof musOn==="function") musOn();
  }

  /* iPhones ignore element volume, so fades and volume go through Web Audio where it exists */
  function makeTheme(src){
    if(!theme){
      theme = new Audio(); theme.loop = true; theme.preload = "auto"; theme.setAttribute("data-twz","1"); theme.setAttribute("playsinline","");
      var AC = window.AudioContext || window.webkitAudioContext;
      if(AC){ try{ theme.crossOrigin = "anonymous"; ctx = new AC(); gain = ctx.createGain(); gain.gain.value = 0; ctx.createMediaElementSource(theme).connect(gain); gain.connect(ctx.destination); }catch(e){ ctx = gain = null; } }
    }
    if(themeSrc!==src){ themeSrc = src; theme.src = src; }
  }
  var ramp = 0;
  function fade(to, ms){
    if(gain){ var t = ctx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(to, t+ms/1000); return; }
    clearInterval(ramp); var from = theme.volume, start = Date.now();
    ramp = setInterval(function(){ var k = Math.min(1,(Date.now()-start)/ms); theme.volume = Math.max(0,Math.min(1,from+(to-from)*k)); if(k===1) clearInterval(ramp); }, 40);
  }

  function needTap(show){
    if(!show){ if(soundBtn){ soundBtn.remove(); soundBtn = null; } return; }
    if(soundBtn) return;
    soundBtn = el("button","btn twz-sound","Tap to enable sound"); soundBtn.type = "button";
    soundBtn.onclick = function(){
      needTap(false);
      var v = overlay && overlay.querySelector("video");
      if(v && cfg.intro_sound){ v.muted = false; v.play().catch(function(){ v.muted = true; v.play().catch(function(){}); }); }
      playTheme();
    };
    document.body.appendChild(soundBtn);
  }

  function playTheme(){
    if(!inside || !cfg || !cfg.theme || muted() || previewing) return;
    makeTheme(url(cfg.theme));
    if(ctx && ctx.state!=="running") ctx.resume();
    if(!gain) theme.volume = Math.min(theme.volume, level*duck);
    var p = theme.play();
    if(p) p.then(function(){
      if(!inside || muted() || previewing) return theme.pause();
      fade(level*duck, 1500);
      setTimeout(function(){ if(inside && ctx && ctx.state!=="running") needTap(true); }, 400);
    }).catch(function(){ if(inside) needTap(true); });
  }

  function controls(){
    if(bar){ bar.remove(); bar = null; }
    if(!cfg || !cfg.theme) return;
    bar = el("div","twz-audio");
    var b = el("button",null, muted()?"Music off":"Music on"), v = el("input");
    b.type = "button"; b.setAttribute("aria-pressed", muted()?"false":"true");
    v.type = "range"; v.min = 0; v.max = 100; v.value = Math.round(level*100); v.setAttribute("aria-label","TWZ music volume");
    b.onclick = function(){
      set("twz_music_off", muted()?"0":"1"); b.textContent = muted()?"Music off":"Music on"; b.setAttribute("aria-pressed", muted()?"false":"true");
      if(muted()){ needTap(false); if(theme) theme.pause(); } else playTheme();
    };
    v.oninput = function(){ level = v.value/100; set("twz_volume", v.value); if(theme) fade(level*duck, 100); };
    bar.appendChild(b); bar.appendChild(v); document.body.appendChild(bar);
  }

  function endIntro(){
    if(!overlay) return;
    var v = overlay.querySelector("video"); v.pause(); v.removeAttribute("src"); v.load();
    overlay.remove(); overlay = null; document.body.style.overflow = "";
    duck = 1;
    if(theme && !theme.paused) fade(level, 800); else playTheme();
  }

  function playIntro(){
    var v = el("video"), skip = el("button","twz-skip","SKIP INTRO"), started = false;
    overlay = el("div","twz-intro"); overlay.setAttribute("role","dialog"); overlay.setAttribute("aria-label","TWZ intro");
    v.setAttribute("playsinline",""); v.preload = "auto"; v.src = url(cfg.intro); v.muted = !cfg.intro_sound;
    skip.type = "button"; skip.onclick = function(){ endIntro(); playTheme(); };
    overlay.appendChild(v); overlay.appendChild(skip); document.body.appendChild(overlay); document.body.style.overflow = "hidden";
    duck = cfg.intro_sound ? 0.25 : 1;   /* keep the theme quiet under the video's own sound */
    v.onplaying = function(){ started = true; };
    v.onended = endIntro; v.onerror = endIntro;
    var mine = visit;
    setTimeout(function(){ if(mine===visit && overlay && !started) endIntro(); }, 10000);  /* never trap anyone on a video that will not load */
    v.play().catch(function(){
      if(!overlay) return;
      v.muted = true; if(cfg.intro_sound) needTap(true);
      v.play().catch(endIntro);
    });
    skip.focus();
  }

  function settings(){
    return getUserToken().then(function(tok){
      return fetch(SUPABASE_URL+"/rest/v1/rpc/twz_media", {method:"POST", headers:{"apikey":SUPABASE_KEY, "Authorization":"Bearer "+(tok||SUPABASE_KEY), "Content-Type":"application/json"}, body:"{}"});
    }).then(function(r){ if(!r.ok) throw new Error("media"); return r.json(); });
  }

  function enter(){
    var mine = ++visit; clearTimeout(stopTimer);
    settings().then(function(c){
      if(mine!==visit || !inside) return;
      cfg = c;
      var saved = get("twz_volume");
      level = (saved===null ? (c.volume==null?40:c.volume) : +saved)/100;
      duck = 1;
      if(theme){ try{ theme.currentTime = 0; }catch(e){} }
      if(c.theme) holdSite(); else releaseSite();
      controls();
      if(c.intro) playIntro();
      playTheme();
    }).catch(function(){ /* no media: TWZ works without it */ });
  }

  function leave(){
    visit++; needTap(false);
    if(overlay){ var v = overlay.querySelector("video"); v.pause(); overlay.remove(); overlay = null; document.body.style.overflow = ""; }
    if(bar){ bar.remove(); bar = null; }
    if(theme && !theme.paused){ fade(0, 700); stopTimer = setTimeout(function(){ theme.pause(); releaseSite(); }, 750); }
    else releaseSite();
  }

  function sync(){
    var now = (location.hash||"").indexOf("#twz")===0;
    if(now && !inside){ inside = true; enter(); }
    else if(!now && inside){ inside = false; leave(); }
  }
  window.addEventListener("hashchange", sync);
  document.addEventListener("keydown", function(e){ if(e.key==="Escape" && overlay){ endIntro(); playTheme(); } });

  window.TWZMedia = {
    /* the dashboard pauses the theme while a file is being previewed */
    preview: function(on){ previewing = on; if(on){ if(theme) theme.pause(); } else playTheme(); },
    url: url
  };
  sync();
})();
