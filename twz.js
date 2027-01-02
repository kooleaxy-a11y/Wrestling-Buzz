/* TWZ – The Wrestling Zone. Loaded only when someone opens #twz. All permissions are enforced by the database. */
(function(){
  var root = document.getElementById("v-twz");
  var run = 0; /* ignores replies that arrive after the visitor has moved on */
  var viewer = null; /* the last twz_me reply */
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
    remove_matches_first:"Remove the matches before changing the show type.", no_show:"Show not found.", no_match:"Match not found.", bad_media:"That file could not be used. Upload it again.", bad_role:"That role cannot be given to this account.", bad_value:"Check what you entered and try again.", wrong_title_type:"The tag title needs a tag match; other titles need a non-tag match.",
    title_already_booked:"That title already has a match waiting for a result.", not_a_team:"Both sides of a tag title match must be registered tag teams.",
    champion_missing:"The current champion must be in this match.", no_champion:"That title is already vacant.", bad_team:"Pick two different superstars and a name of 3 to 40 characters.",
    team_taken:"That team name is taken, or a superstar is already in a team.", later_title_match:"This title has moved on, so the vote cannot be re-run. You can void it.", account_too_new:"Your account must be 24 hours old before you can vote.",
    voting_closed:"Voting has closed.", own_match:"You cannot vote in your own match.", already_voted:"You have already voted in this match.",
    voting_started:"Voting has started, so this can no longer be changed.", deadline_passed:"The voting deadline must be in the future.", bad_upload:"The picture did not upload. You may have reached the upload limit."};

  function say(e){
    var m = String((e && (e.code==="bad_upload" ? e.code : e.message)) || "");
    try{ m = JSON.parse(m).message || m; }catch(x){}
    return ERR[m] || "Something went wrong. Please try again.";
  }
  function panel(){ var p = el("div","card"); root.appendChild(p); return p; }
  function header(text){
    root.textContent = "";
    var wrap = el("div","twz-hero"), h = el("h1","twz-head"); h.appendChild(el("span","twz-logo","TWZ")); h.appendChild(document.createTextNode(" ")); h.appendChild(el("b",null,"The Wrestling Zone"));
    wrap.appendChild(h); wrap.appendChild(el("p","twz-sub",text)); root.appendChild(wrap);
  }
  function link(parent, href, text, cls){ var a = el("a","btn "+(cls||""),text); a.href = href; parent.appendChild(a); return a; }
  function back(){ var row = el("div","twz-row"); root.appendChild(row); link(row,"#twz","Back to TWZ","ghost"); return row; }
  function soon(extra, signIn){
    header("The wrestling universe inside Wrestling Buzz.");
    var p = panel(); p.appendChild(el("p",null,extra));
    var row = el("div","twz-row"); p.appendChild(row);
    link(row,"#twz-how","How to play");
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
    root.firstChild.classList.add("twz-main");
    sparks(root.firstChild);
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
    var tiles = el("div","twz-tiles"); root.appendChild(tiles);
    function tile(href, name, sub, cls){ var a = el("a","twz-tile "+(cls||"")); a.href = href; a.appendChild(el("b",null,name)); a.appendChild(el("small",null,sub)); tiles.appendChild(a); }
    tile("#twz-how","How to play","New here? Learn it in a minute","twz-guide");
    tile("#twz-matches","Match Centre","Vote and decide who wins","twz-hot");
    tile("#twz-roster","Roster","Meet the superstars");
    tile("#twz-shows","Shows","RAW, SmackDown and events");
    tile("#twz-titles","Championships","Who holds the gold","twz-belt");
    tile("#twz-rankings","Rankings","Climb to number one");
    if(me.role) tile("#twz-admin","Admin dashboard","Run the show");
    var mine = run, forYou = panel(); forYou.hidden = true;
    var champs = panel(); champs.appendChild(el("h2",null,"Champions")); var belts = el("div","twz-belts"); champs.appendChild(belts);
    pmRpc("twz_titles_state").then(function(list){
      if(mine!==run) return;
      list.forEach(function(t){ var d = el("div","twz-item twz-plate"+(t.champion?"":" twz-vacant"),t.champion ? holders(t.champion.holders) : "Vacant"); d.appendChild(el("small",null,t.name)); if(t.art_path){ var pic = art(t.art_path, t.name); pic.className = "twz-belt-art"; d.insertBefore(pic, d.firstChild); } belts.appendChild(d); });
    }).catch(function(e){ if(mine===run) champs.appendChild(el("p",null,say(e))); });
    var next = panel(); next.appendChild(el("h2",null,"Next shows"));
    pmRpc("twz_show_list").then(function(list){
      if(mine!==run) return;
      if(me.member && !me.suspended){
        var waiting = 0, own = [];
        list.forEach(function(x){ if(x.status==="published") x.matches.forEach(function(m){
          if(!m.open) return; m.show_id = x.id;
          if(m.mine) own.push(m); else if(!m.my_vote) waiting++;
        }); });
        if(waiting || own.length){
          forYou.hidden = false; forYou.appendChild(el("h2",null,"Waiting for you"));
          if(waiting){ forYou.appendChild(el("p",null,waiting+(waiting===1?" match needs your vote.":" matches need your vote."))); var vr = el("div","twz-row"); forYou.appendChild(vr); link(vr,"#twz-matches","Vote now"); }
          own.forEach(function(m){ matchRow(forYou, m, true); });
        }
      }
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

  function sideName(m, side){ return m.stars.filter(function(w){ return w.side===side; }).map(function(w){ return w.ring_name; }).join(" & "); }

  /* vote=true shows voting buttons and results; the dashboard passes nothing and gets the card plus status */
  /* opens WhatsApp with a ready message; the link goes to this match card */
  function share(parent, m, sideName){
    var show_ = m.show_id, names = m.stars.map(function(w){ return w.side; }).filter(function(x,i,all){ return all.indexOf(x)===i; })
      .map(function(x){ return sideName(m,x); }).join(" vs ");
    var text = (m.mine ? "I have a TWZ match! Vote for me: " : "Who wins? ")+names+(m.title_name?" for the "+m.title_name:"")
      +". Voting closes "+when(m.closes_at)+". "+location.origin+location.pathname+"#twz-show-"+show_
      +" (free account needed; new accounts can vote after 24 hours)";
    var row = el("div","twz-row"), a = el("a","btn wa", m.mine ? "Vote for my match" : "Share match");
    a.href = "https://wa.me/?text="+encodeURIComponent(text); a.target = "_blank"; a.rel = "noopener"; row.appendChild(a); parent.appendChild(row);
  }

  function matchRow(parent, m, vote){
    var d = el("div","twz-item twz-match"+(m.title_name?" twz-title-match":"")); if(m.title_name) d.appendChild(el("p","twz-win",m.title_name)); d.appendChild(el("small",null,TYPES[m.type]+(m.note?" · "+m.note:"")));
    var stars = m.stars || [], face = el("div","twz-faceoff"); d.appendChild(face);
    stars.forEach(function(w, i){
      if(i) face.appendChild(el("span","twz-vs", w.side===stars[i-1].side ? "&" : "vs"));
      var a = el("a",null,w.ring_name); a.href = "#twz-star-"+w.id; face.appendChild(a);
    });
    var sides = stars.map(function(w){ return w.side; }).filter(function(x,i,all){ return all.indexOf(x)===i; });
    if(m.open) d.appendChild(el("small",null,"Voting closes "+when(m.closes_at)));
    if(m.result==="win") d.appendChild(el("p","twz-win","Winner: "+sideName(m, m.winner_side)));
    if(m.result==="no_contest") d.appendChild(el("p","twz-win","No contest (a tie, or fewer than 5 votes)"));
    if(m.result==="void") d.appendChild(el("p","twz-win","Voided"));
    if(m.tally){
      var total = sides.reduce(function(n,x){ return n+(m.tally[x]||0); }, 0);
      sides.forEach(function(x){
        var pct = total ? Math.round(100*(m.tally[x]||0)/total) : 0, bar = el("div","twz-bar"), fill = el("i");
        d.appendChild(el("small",null,sideName(m,x)+": "+pct+"%")); fill.style.width = pct+"%"; bar.appendChild(fill); d.appendChild(bar);
      });
      d.appendChild(el("small",null,total+(total===1?" vote":" votes")));
    }
    (m.corrections||[]).forEach(function(c){ d.appendChild(el("small",null,(c.action==="void"?"Voided":"Re-run")+" by staff, "+when(c.at)+": "+c.reason)); });
    if(vote && m.open && viewer && viewer.launched) share(d, m, sideName);
    if(vote && m.open && viewer && !viewer.member){
      var jr = el("div","twz-row"), jb = el("button","btn","Join TWZ to vote"); jb.type = "button"; jr.appendChild(jb); d.appendChild(jr);
      jb.onclick = function(){ jb.disabled = true; pmRpc("twz_join").then(show).catch(function(e){ jb.disabled = false; window.alert(say(e)); }); };
    } else if(vote && m.open){
      if(m.my_vote) d.appendChild(el("p",null,"You voted for "+sideName(m, m.my_vote)+". Results show when voting closes."));
      else if(m.mine) d.appendChild(el("p",null,"This is your match, so you cannot vote in it."));
      else {
        var row = el("div","twz-row"), msg = el("p","msg");
        sides.forEach(function(x){
          var b = el("button","btn ghost","Vote: "+sideName(m,x)); b.type = "button"; row.appendChild(b);
          b.onclick = function(){
            if(!window.confirm("Vote for "+sideName(m,x)+"? You cannot change it.")) return;
            var all = row.querySelectorAll("button"); all.forEach(function(n){ n.disabled = true; });
            pmRpc("twz_vote",{p_match:m.id, p_side:x}).then(show)
              .catch(function(e){ msg.textContent = say(e); all.forEach(function(n){ n.disabled = false; }); });
          };
        });
        d.appendChild(row); d.appendChild(msg);
      }
    }
    parent.appendChild(d);
    return d;
  }

  function holders(list){ return list.map(function(w){ return w.ring_name; }).join(" & "); }
  function day(t){ return new Date(t).toLocaleDateString("en-GB",{timeZone:"Africa/Lagos", day:"numeric", month:"short", year:"numeric"}); }

  function titles(mine){
    header("Championships"); back();
    var wait = panel(); wait.textContent = "Loading...";
    pmRpc("twz_titles_state").then(function(list){
      if(mine!==run) return;
      wait.remove();
      list.forEach(function(t){
        var p = panel(), c = t.champion;
        if(t.art_path){ var i = art(t.art_path, t.name); i.className = "twz-poster"; p.appendChild(i); }
        p.appendChild(el("h2",null,t.name));
        p.appendChild(el("p","twz-win", c ? "Champion: "+holders(c.holders) : "Vacant"));
        if(c) p.appendChild(el("p","twz-sub","Since "+day(c.since)+" · "+c.defences+(c.defences===1?" successful defence":" successful defences")));
        if(t.next){ var n = el("div","twz-item",(c?"Challenger: ":"Competing for the title: ")+holders(t.next.challengers)); var a = el("a",null,t.next.title); a.href = "#twz-show-"+t.next.show_id; var sm = el("small"); sm.appendChild(a); n.appendChild(sm); p.appendChild(n); }
        t.history.forEach(function(r){
          var d = el("div","twz-item",holders(r.holders));
          d.appendChild(el("small",null,day(r.won_at)+" to "+(r.lost_at ? day(r.lost_at)+(r.ended==="vacated"?" (vacated)":"") : "now")+" · defences: "+r.defences)); p.appendChild(d);
        });
        t.vacancies.forEach(function(v){ p.appendChild(el("small","twz-sub","Vacated by staff on "+day(v.at)+": "+v.reason)); });
      });
    }).catch(function(e){ if(mine===run) wait.textContent = say(e); });
  }

  function rankings(mine){
    header("Rankings"); back();
    var row = el("div","twz-row"), p = panel(); root.insertBefore(row, p); p.textContent = "Loading...";
    pmRpc("twz_rankings").then(function(r){
      if(mine!==run) return;
      function draw(which){
        p.textContent = "";
        var list = which==="teams" ? r.teams : r.stars.filter(function(x){
          return which==="overall" || (which==="contenders" ? !x.champion : x.brand===which); });
        if(!list.length) p.appendChild(el("p",null,"No ranked results yet."));
        list.forEach(function(x, i){
          var d = el("div","twz-item"), a = el(x.id?"a":"span",null,(i+1)+". "+(x.ring_name||x.name)); if(x.id) a.href = "#twz-star-"+x.id;
          d.appendChild(a); d.appendChild(el("small",null,x.points+" points · "+x.wins+(x.wins===1?" win":" wins")+(x.champion?" · Champion":""))); p.appendChild(d);
        });
        p.appendChild(el("p","twz-sub","Win 3 · title win 10 · title defence 5 · each active week 1. Vote totals don't count."));
      }
      [["overall","Overall"],["raw","RAW"],["smackdown","SmackDown"],["contenders","Contenders"],["teams","Tag teams"]].forEach(function(o){
        var b = el("button","btn ghost",o[1]); b.type = "button"; b.onclick = function(){ draw(o[0]); }; row.appendChild(b);
      });
      draw("overall");
    }).catch(function(e){ if(mine===run) p.textContent = say(e); });
  }

  function matchCentre(mine){
    header("Match Centre"); back();
    var wait = panel(); wait.textContent = "Loading...";
    pmRpc("twz_show_list").then(function(list){
      if(mine!==run) return;
      wait.remove();
      var open = [], done = [];
      list.filter(function(x){ return x.status==="published"; }).forEach(function(x){
        x.matches.forEach(function(m){ if(m.open) open.push([x,m]); else if(m.result) done.push([x,m]); });
      });
      open.sort(function(a,b){ return new Date(a[1].closes_at)-new Date(b[1].closes_at); });
      [["Open for voting", open, "No matches are open for voting."], ["Latest results", done.slice(0,10), "No results yet."]].forEach(function(g){
        var p = panel(); p.appendChild(el("h2",null,g[0]));
        if(!g[1].length) p.appendChild(el("p",null,g[2]));
        g[1].forEach(function(pair){ showLink(p, pair[0]); pair[1].show_id = pair[0].id; matchRow(p, pair[1], true); });
      });
    }).catch(function(e){ if(mine===run) wait.textContent = say(e); });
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
      x.matches.forEach(function(m){ m.show_id = x.id; matchRow(p, m, x.status==="published"); });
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
    var mine = run, box = el("div","twz-item","Loading record..."); p.appendChild(box);
    pmRpc("twz_record",{p_id:s.id}).then(function(r){
      if(mine!==run) return;
      box.textContent = "Record: "+r.wins+(r.wins===1?" win, ":" wins, ")+r.losses+(r.losses===1?" loss":" losses");
      if(!r.history.length) box.appendChild(el("small",null,"No results yet."));
      r.history.forEach(function(h){ var a = el("a",null,h.outcome+" · "+TYPES[h.type]+" · "+h.title); a.href = "#twz-show-"+h.show_id; var line = el("small"); line.appendChild(a); box.appendChild(line); });
    }).catch(function(e){ if(mine===run) box.textContent = say(e); });
  }

  function profile(mine, id){
    header("Superstar profile"); link(back(),"#twz-roster","Roster","ghost");
    pmRpc("twz_roster").then(function(list){
      if(mine!==run) return;
      var s = list.filter(function(x){ return x.id===id; })[0];
      if(!s) return void (panel().textContent = "Superstar not found.");
      card(s);
      var p = panel(); p.appendChild(el("h2",null,"Championships"));
      pmRpc("twz_titles_state").then(function(all){
        if(mine!==run) return;
        var any = false;
        all.forEach(function(t){ t.history.forEach(function(r){
          if(!r.holders.some(function(w){ return w.id===id; })) return;
          any = true; var d = el("div","twz-item",t.name); d.appendChild(el("small",null,(r.lost_at ? "Former champion, from " : "Current champion, since ")+day(r.won_at)+" · defences: "+r.defences)); p.appendChild(d);
        }); });
        if(!any) p.appendChild(el("p",null,"No championships yet."));
      }).catch(function(e){ if(mine===run) p.appendChild(el("p",null,say(e))); });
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

  /* the tutorial: anyone can read it, signed in or not */
  function howTo(){
    header("How to play"); back();
    function card(title){ var p = panel(); p.appendChild(el("h2",null,title)); return p; }
    function lines(p, list){ var u = el("ul","twz-list"); list.forEach(function(x){ u.appendChild(el("li",null,x)); }); p.appendChild(u); }
    var why = card("Why play?");
    lines(why, ["Create your own wrestler, with your name, style and signature moves.",
      "Real players decide who wins by voting. Nothing is scripted by a computer.",
      "Win matches, climb the rankings and fight to become champion.",
      "Share your match on WhatsApp and call your friends to back you."]);
    [["Join TWZ","Sign in to Wrestling Buzz with a confirmed email (More, then Profile / Locker Room). Open TWZ and tap Join TWZ."],
     ["Create your superstar","Tap My Superstar. Choose a ring name, Face (good guy) or Heel (villain), a wrestling style, a gimmick and up to 3 signature moves. You can add a picture, which staff approve before others see it."],
     ["Get drafted","Staff put your superstar on RAW or SmackDown. You need a brand before you can be booked."],
     ["Get booked","Staff build the shows and match cards. RAW is on Mondays and SmackDown on Fridays. Check Shows to see when you fight."],
     ["Vote","Open Match Centre, pick a side before the deadline and confirm."],
     ["See who won","When voting closes, the result and percentages appear."]
    ].forEach(function(x, i){ var p = card((i+1)+". "+x[0]); p.classList.add("twz-step"); p.appendChild(el("p",null,x[1])); });
    lines(card("Voting rules"), ["Your account must be at least 24 hours old.",
      "One vote per match, and you cannot change it.",
      "You cannot vote in your own match.",
      "Vote counts stay hidden until voting closes.",
      "A tie, or fewer than 5 votes, means no contest. The champion keeps the title."]);
    lines(card("Titles and rankings"), ["There are 5 titles: World Heavyweight, Universal Heavyweight, Intercontinental, Free Television and Tag Team.",
      "Points: win 3, title win 10, title defence 5, each active week 1.",
      "More votes don't give more points. Winning does."]);
    var go = el("div","twz-row"); root.appendChild(go); link(go,"#twz","Start playing");
  }

  /* gold sparks rising behind the TWZ logo */
  function sparks(box){
    for(var i=0;i<16;i++){
      var s = el("i","twz-spark"); s.setAttribute("aria-hidden","true");
      s.style.left = (3+Math.random()*94)+"%"; s.style.animationDuration = (2.2+Math.random()*2.6)+"s"; s.style.animationDelay = (-Math.random()*4)+"s";
      box.appendChild(s);
    }
  }

  function signedOut(mine){
    var closed = function(){ if(mine===run) soon("It is not open yet. Staff can sign in to preview it.", true); };
    fetch(SUPABASE_URL+"/rest/v1/rpc/twz_is_open", {method:"POST", headers:{"apikey":SUPABASE_KEY, "Content-Type":"application/json"}, body:"{}"})
      .then(function(r){ return r.ok ? r.json() : false; })
      .then(function(open){
        if(open!==true) return closed();
        if(mine===run) soon("Sign in or create a free account to play and vote. New accounts can vote after 24 hours. Then open this link again.", true);
      }).catch(closed);
  }

  /* what players see until the drop */
  function countdown(d){
    header("Something big is coming.");
    var p = panel(); p.classList.add("twz-soon"); p.appendChild(el("h2",null,"TWZ drops in"));
    var row = el("div","twz-clock"); p.appendChild(row);
    p.appendChild(el("p",null,"The Wrestling Zone opens "+TWZDrop.when(d)+" (Lagos). Create your superstar, vote and fight for gold."));
    var go = el("div","twz-row"); p.appendChild(go); link(go,"#twz-how","How to play");
    if(!readSession()) link(go,"#career","Sign in","ghost");
    var wa = el("a","btn wa","Tell your friends"); wa.target = "_blank"; wa.rel = "noopener";
    wa.href = "https://wa.me/?text="+encodeURIComponent("TWZ, The Wrestling Zone, drops "+TWZDrop.when(d)+". Get ready: "+location.origin+location.pathname+"#twz");
    go.appendChild(wa);
    var mine = run; TWZDrop.clock(row, d, function(){ if(mine===run) show(); });
  }

  function withDrop(done){
    if(window.TWZDrop) return done();
    var s = document.createElement("script"); s.src = "twz-drop.js?v=1"; s.onload = done; s.onerror = done; document.head.appendChild(s);
    if(!document.querySelector('link[href^="twz-drop.css"]')){ var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "twz-drop.css?v=1"; document.head.appendChild(l); }
  }

  function show(){
    var mine = ++run;
    root.classList.toggle("twz-fx", location.hash!=="#twz-admin");   /* the dashboard stays still */
    if(location.hash==="#twz-how") return howTo();
    header("Loading...");
    withDrop(function(){
      (window.TWZDrop ? TWZDrop.get() : Promise.resolve(null)).then(function(d){
        if(mine!==run) return;
        var waiting = window.TWZDrop && TWZDrop.counting(d);
        if(!readSession()) return waiting ? countdown(d) : signedOut(mine);
        open(mine, waiting ? d : null);
      });
    });
  }

  function open(mine, d){
    pmRpc("twz_me").then(function(me){
      if(mine!==run) return;
      viewer = me;
      if(!me.role && !me.launched && d) return countdown(d);
      if(!me.role && !me.launched) return soon("It is not open yet. Check back soon.", false);
      var h = (location.hash||"").slice(1);
      if(h==="twz-admin" && me.role) return admin(me);
      if(h==="twz-shows") return shows(mine);
      if(h==="twz-matches") return matchCentre(mine);
      if(h==="twz-titles") return titles(mine);
      if(h==="twz-rankings") return rankings(mine);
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
  var media = document.createElement("script"); media.src = "twz-media.js?v=1"; document.head.appendChild(media);
  if((location.hash||"").indexOf("#twz")===0) show();
})();
