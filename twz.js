/* TWZ – The Wrestling Zone. Loaded only when someone opens #twz. All permissions are enforced by the database. */
(function(){
  var root = document.getElementById("v-twz");
  var run = 0; /* ignores replies that arrive after the visitor has moved on */
  var STYLES = ["Powerhouse","High Flyer","Technician","Brawler","Submission","All-Rounder"];
  var BRANDS = {raw:"RAW", smackdown:"SmackDown"};
  var KINDS = {raw:"RAW", smackdown:"SmackDown", special:"Special event"};
  var TYPES = {singles:"Singles Match", tag:"Tag Team Match", triple_threat:"Triple Threat", fatal_4way:"Fatal 4-Way", royal_rumble:"Royal Rumble", elimination_chamber:"Elimination Chamber"};
  function when(t){ return new Date(t).toLocaleString("en-GB",{timeZone:"Africa/Lagos", weekday:"short", day:"numeric", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit"})+" (Lagos)"; }
  function upcoming(s){ return Date.now() < new Date(s.starts_at).getTime() + 6*3600e3; } /* stays "upcoming" for 6 hours after it starts */
  var ERR = {not_signed_in:"Sign in first.", email_not_confirmed:"Confirm your email address first, then try again.",
    twz_not_open:"TWZ is not open yet.", not_allowed:"You do not have permission for that.", owner_only:"Only the Owner can do that.",
    reason_required:"Give a reason (at least 3 characters).", no_confirmed_account:"No confirmed account has that email.",
    cannot_change_own_role:"You cannot change your own role.", remove_role_first:"Remove their staff role first.",
    not_a_member:"Join TWZ first.", suspended:"Your TWZ membership is suspended.", already_registered:"That account already has an active superstar.",
    name_taken:"That ring name is taken.", bad_moves:"Add 1 to 3 signature moves (2 to 40 characters each).",
    bad_details:"Check the details. Ring name: 3 to 30 letters or numbers. Gimmick: 10 to 500 characters.",
    bad_picture:"That picture could not be used. Try another.", picture_changed:"That picture has changed. Reload and check it again.",
    no_superstar:"Superstar not found.", raw_monday:"RAW must be on a Monday.", smackdown_friday:"SmackDown must be on a Friday.",
    not_eligible:"A booked superstar is not on this brand, has no brand, or is unavailable.", bad_match:"Pick the right number of different superstars for this match type.",
    bad_show:"Check the title (3 to 80 characters), date and announcement.", drafts_only:"Only drafts can be deleted. Unpublish it first.",
    remove_matches_first:"Remove the matches before changing the show type.", no_show:"Show not found.", no_match:"Match not found.", bad_upload:"The picture did not upload. You may have reached the upload limit."};

  function say(e){
    var m = String((e && (e.code==="bad_upload" ? e.code : e.message)) || "");
    try{ m = JSON.parse(m).message || m; }catch(x){}
    return ERR[m] || "Something went wrong. Please try again.";
  }
  function panel(){ var p = el("div","card"); root.appendChild(p); return p; }
  function header(text){
    root.textContent = "";
    var wrap = el("div"), h = el("h1","twz-head","TWZ "); h.appendChild(el("b",null,"The Wrestling Zone"));
    wrap.appendChild(h); wrap.appendChild(el("p","twz-sub",text)); root.appendChild(wrap);
  }
  function link(parent, href, text, cls){ var a = el("a","btn "+(cls||""),text); a.href = href; parent.appendChild(a); return a; }
  function back(){ var row = el("div","twz-row"); root.appendChild(row); link(row,"#twz","Back to TWZ","ghost"); return row; }
  function soon(extra, signIn){
    header("A new wrestling universe is coming to Wrestling Buzz.");
    var p = panel(); p.appendChild(el("p",null,extra));
    var row = el("div","twz-row"); p.appendChild(row);
    if(signIn) link(row,"#career","Sign in","ghost");
    link(row,"#home","Back home","ghost");
  }

  function art(path, name){
    if(!path) return el("div","twz-art", name.charAt(0).toUpperCase());
    var i = el("img","twz-art"); i.alt = name; i.loading = "lazy";
    i.src = SUPABASE_URL+"/storage/v1/object/public/twz-art/"+path.split("/").map(encodeURIComponent).join("/");
    return i;
  }
  function tag(s){ return (BRANDS[s.brand]||"No brand yet")+" · "+(s.alignment==="face"?"Face":"Heel"); }

  /* a labelled set of superstar inputs, used for registration and staff editing */
  function fields(form, s){
    function add(label, node){ var l = el("label",null,label); node.setAttribute("aria-label",label); form.appendChild(l); form.appendChild(node); return node; }
    function input(value, max){ var i = el("input"); i.maxLength = max; i.value = value||""; return i; }
    function select(options, value){ var x = el("select"); options.forEach(function(o){ var n = el("option",null,o[1]); n.value = o[0]; x.appendChild(n); }); if(value) x.value = value; return x; }
    var f = {};
    f.name = add("Ring name", input(s.ring_name, 30));
    f.alignment = add("Alignment", select([["face","Face (good guy)"],["heel","Heel (villain)"]], s.alignment));
    f.style = add("Wrestling style", select(STYLES.map(function(x){ return [x,x]; }), s.style));
    f.gimmick = add("Gimmick (10 to 500 characters)", el("textarea")); f.gimmick.maxLength = 500; f.gimmick.value = s.gimmick||"";
    f.moves = [0,1,2].map(function(n){ return add("Signature move "+(n+1)+(n?" (optional)":""), input((s.moves||[])[n], 40)); });
    f.values = function(){ return {p_name:f.name.value, p_alignment:f.alignment.value, p_gimmick:f.gimmick.value, p_style:f.style.value,
      p_moves:f.moves.map(function(m){ return m.value; })}; };
    return f;
  }

  /* shrink to a JPG in the browser (this also strips camera location data), then upload to the player's own folder */
  function upload(file){
    return new Promise(function(ok, no){
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function(){
        var k = Math.min(1, 800/Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width*k); c.height = Math.round(img.height*k);
        var g = c.getContext("2d"); g.fillStyle = "#1A0B0F"; g.fillRect(0,0,c.width,c.height); g.drawImage(img,0,0,c.width,c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function(b){ b ? ok(b) : no(new Error("bad_picture")); }, "image/jpeg", 0.85);
      };
      img.onerror = function(){ no(new Error("bad_picture")); };
      img.src = url;
    }).then(function(blob){
      return getUserToken().then(function(tok){
        if(!tok) throw new Error("not_signed_in");
        var path = readSession().uid+"/"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10)+".jpg";
        return fetch(SUPABASE_URL+"/storage/v1/object/twz-art/"+path, {method:"POST",
          headers:{"apikey":SUPABASE_KEY, "Authorization":"Bearer "+tok, "Content-Type":"image/jpeg"}, body:blob})
          .then(function(r){ if(!r.ok){ var e = new Error("bad_upload"); e.code = "bad_upload"; throw e; } return path; });
      });
    });
  }
  function fileInput(){ var i = el("input"); i.type = "file"; i.accept = "image/*"; i.setAttribute("aria-label","Picture"); return i; }

  function home(me){
    header("RAW on Mondays. SmackDown on Fridays.");
    var p = panel();
    if(me.role) p.appendChild(el("p",null,"Staff preview · your role: "+me.role.replace("_"," ")+(me.launched?"":" · hidden from players")));
    if(me.suspended) p.appendChild(el("p",null,"Your TWZ membership is suspended."));
    else if(me.member) p.appendChild(el("p",null,"You are a TWZ member."));
    var row = el("div","twz-row"), msg = el("p","msg"); p.appendChild(row); p.appendChild(msg);
    if(!me.member){
      var b = el("button","btn","Join TWZ"); b.type = "button"; row.appendChild(b);
      b.onclick = function(){ b.disabled = true;
        pmRpc("twz_join").then(show).catch(function(e){ b.disabled = false; msg.textContent = say(e); }); };
    } else if(!me.suspended) link(row,"#twz-me","My Superstar");
    link(row,"#twz-roster","Roster","ghost");
    link(row,"#twz-shows","Shows","ghost");
    if(me.role) link(row,"#twz-admin","Admin dashboard","ghost");
    var mine = run, next = panel(); next.appendChild(el("h2",null,"Next shows"));
    pmRpc("twz_show_list").then(function(list){
      if(mine!==run) return;
      var soonest = list.filter(function(x){ return x.status==="published" && upcoming(x); }).reverse().slice(0,3);
      if(!soonest.length) next.appendChild(el("p",null,"No shows announced yet."));
      soonest.forEach(function(x){ showLink(next, x); });
    }).catch(function(e){ if(mine===run) next.appendChild(el("p",null,say(e))); });
  }

  function showLink(parent, x){
    var d = el("div","twz-item"), a = el("a",null,x.title); a.href = "#twz-show-"+x.id;
    d.appendChild(a); d.appendChild(el("small",null,KINDS[x.kind]+" · "+when(x.starts_at))); parent.appendChild(d);
  }

  function shows(mine){
    header("Shows and events"); back();
    var wait = panel(); wait.textContent = "Loading...";
    pmRpc("twz_show_list").then(function(list){
      if(mine!==run) return;
      wait.remove();
      var pub = list.filter(function(x){ return x.status==="published"; });
      [["Coming up", pub.filter(upcoming).reverse()], ["Previous shows", pub.filter(function(x){ return !upcoming(x); })]].forEach(function(g){
        var p = panel(); p.appendChild(el("h2",null,g[0]));
        if(!g[1].length) p.appendChild(el("p",null,"Nothing here yet."));
        g[1].forEach(function(x){ showLink(p, x); });
      });
    }).catch(function(e){ if(mine===run) wait.textContent = say(e); });
  }

  function matchRow(parent, m){
    var d = el("div","twz-item"); d.appendChild(el("small",null,TYPES[m.type]+(m.note?" · "+m.note:"")));
    var stars = m.stars || [];
    stars.forEach(function(w, i){
      if(i) d.appendChild(el("span","twz-vs", w.side===stars[i-1].side ? "&" : "vs"));
      var a = el("a",null,w.ring_name); a.href = "#twz-star-"+w.id; d.appendChild(a);
    });
    parent.appendChild(d);
    return d;
  }

  function showPage(mine, id){
    header("Match card"); link(back(),"#twz-shows","All shows","ghost");
    var p = panel(); p.textContent = "Loading...";
    pmRpc("twz_show_list").then(function(list){
      if(mine!==run) return;
      var x = list.filter(function(s){ return s.id===id; })[0];
      if(!x){ p.textContent = ERR.no_show; return; }
      p.textContent = ""; p.className = "card twz-"+x.kind;
      if(x.poster_path){ var i = art(x.poster_path, x.title); i.className = "twz-poster"; p.appendChild(i); }
      p.appendChild(el("h2",null,x.title)); p.appendChild(el("p","twz-sub",KINDS[x.kind]+" · "+when(x.starts_at)+(x.status==="draft"?" · DRAFT":"")));
      if(x.announcement) p.appendChild(el("p",null,x.announcement));
      if(!x.matches.length) p.appendChild(el("p",null,"The match card has not been announced yet."));
      x.matches.forEach(function(m){ matchRow(p, m); });
      if(x.matches.length) p.appendChild(el("p","twz-sub","Voting and results are not open yet."));
    }).catch(function(e){ if(mine===run) p.textContent = say(e); });
  }

  function roster(mine){
    header("Superstar roster"); back();
    var row = el("div","twz-row"), grid = el("div","twz-grid"); root.appendChild(row); root.appendChild(grid);
    grid.appendChild(el("p",null,"Loading..."));
    pmRpc("twz_roster").then(function(list){
      if(mine!==run) return;
      function draw(brand){
        grid.textContent = "";
        var shown = list.filter(function(s){ return !brand || s.brand===brand; });
        if(!shown.length) grid.appendChild(el("p",null,"No superstars here yet."));
        shown.forEach(function(s){
          var a = el("a","twz-star twz-"+(s.brand||"none")); a.href = "#twz-star-"+s.id;
          a.appendChild(art(s.art_path, s.ring_name)); a.appendChild(el("b",null,s.ring_name)); a.appendChild(el("small",null,tag(s))); grid.appendChild(a);
        });
      }
      [["","All"],["raw","RAW"],["smackdown","SmackDown"]].forEach(function(o){
        var b = el("button","btn ghost",o[1]); b.type = "button"; b.onclick = function(){ draw(o[0]); }; row.appendChild(b);
      });
      draw("");
    }).catch(function(e){ if(mine===run) grid.textContent = say(e); });
  }

  function card(s){
    var p = panel(); p.className = "card twz-"+(s.brand||"none");
    var a = art(s.art_path, s.ring_name); a.className += " twz-big"; p.appendChild(a);
    p.appendChild(el("h2",null,s.ring_name)); p.appendChild(el("p","twz-sub",tag(s)+" · "+s.style));
    p.appendChild(el("p",null,s.gimmick));
    p.appendChild(el("div","twz-item","Signature moves: "+s.moves.join(", ")));
    p.appendChild(el("div","twz-item","Matches and championships will appear here once TWZ matches start."));
  }

  function profile(mine, id){
    header("Superstar profile"); link(back(),"#twz-roster","Roster","ghost");
    pmRpc("twz_roster").then(function(list){
      if(mine!==run) return;
      var s = list.filter(function(x){ return x.id===id; })[0];
      if(s) card(s); else panel().textContent = "Superstar not found.";
    }).catch(function(e){ if(mine===run) panel().textContent = say(e); });
  }

  function myStar(mine, me){
    header("My Superstar"); back();
    if(!me.member || me.suspended){ panel().textContent = me.suspended ? ERR.suspended : ERR.not_a_member; return; }
    var wait = panel(); wait.textContent = "Loading...";
    pmRpc("twz_mine").then(function(r){
      if(mine!==run) return;
      wait.remove();
      var s = r.superstar, msg = el("p","msg");
      if(s){
        card(s);
        var p = panel(); p.appendChild(el("h2",null,"Change picture"));
        if(r.pending_art_path){ p.appendChild(el("p",null,"This picture is waiting for staff approval:")); var w = art(r.pending_art_path, s.ring_name); w.className += " twz-big"; p.appendChild(w); }
        var row = el("div","twz-row"), file = fileInput(), send = el("button","btn","Upload"); send.type = "button";
        row.appendChild(file); row.appendChild(send); p.appendChild(row); p.appendChild(msg);
        send.onclick = function(){
          if(!file.files[0]) return void (msg.textContent = "Choose a picture first.");
          send.disabled = true; msg.textContent = "Uploading...";
          upload(file.files[0]).then(function(path){ return pmRpc("twz_submit_art",{p_path:path}); }).then(show)
            .catch(function(e){ send.disabled = false; msg.textContent = say(e); });
        };
        p.appendChild(el("p","twz-sub","Ask TWZ staff if you need to change your name or other details."));
        return;
      }
      var box = panel(); box.appendChild(el("h2",null,"Create your superstar"));
      box.appendChild(el("p","twz-sub","Use an original character. Check your details: only staff can change them later. Upload only pictures you have the right to use."));
      var form = el("form","twz-row"), f = fields(form, {}), file2 = fileInput(), go = el("button","btn","Create superstar"), path = null;
      form.appendChild(el("label",null,"Picture (optional, checked by staff)")); form.appendChild(file2); form.appendChild(go);
      box.appendChild(form); box.appendChild(msg);
      file2.onchange = function(){ path = null; };
      form.onsubmit = function(ev){
        ev.preventDefault(); go.disabled = true; msg.textContent = "One moment...";
        var pic = path ? Promise.resolve(path) : file2.files[0] ? upload(file2.files[0]) : Promise.resolve(null);
        pic.then(function(x){ path = x; var v = f.values(); v.p_art = x; return pmRpc("twz_register", v); }).then(show)
          .catch(function(e){ go.disabled = false; msg.textContent = say(e); });
      };
    }).catch(function(e){ if(mine===run) wait.textContent = say(e); });
  }

  function admin(me){
    var mine = run;
    if(window.TWZAdmin) return window.TWZAdmin(root, me, {header:header, panel:panel, say:say, reload:show, art:art, fields:fields, upload:upload, matchRow:matchRow, when:when, kinds:KINDS, types:TYPES});
    var s = document.createElement("script"); s.src = "twz-admin.js?v=1";
    s.onload = function(){ if(mine===run) admin(me); };
    s.onerror = function(){ s.remove(); if(mine===run) soon("The dashboard could not load. Check your connection.", false); };
    document.head.appendChild(s);
  }

  function show(){
    var mine = ++run;
    if(!readSession()) return soon("It is not open yet. Staff can sign in to preview it.", true);
    header("Loading...");
    pmRpc("twz_me").then(function(me){
      if(mine!==run) return;
      if(!me.role && !me.launched) return soon("It is not open yet. Check back soon.", false);
      var h = (location.hash||"").slice(1);
      if(h==="twz-admin" && me.role) return admin(me);
      if(h==="twz-shows") return shows(mine);
      if(h.indexOf("twz-show-")===0) return showPage(mine, h.slice(9));
      if(h==="twz-roster") return roster(mine);
      if(h.indexOf("twz-star-")===0) return profile(mine, h.slice(9));
      if(h==="twz-me") return myStar(mine, me);
      home(me);
    }).catch(function(e){
      if(mine!==run) return;
      var signedOut = e && (e.code==="not_signed_in" || !readSession());
      soon(signedOut ? "Your session has ended. Sign in again." : "It is not open yet. Check back soon.", signedOut);
    });
  }
  window.TWZ = {show:show};
  if((location.hash||"").indexOf("#twz")===0) show();
})();
