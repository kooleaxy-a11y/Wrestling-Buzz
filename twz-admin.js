/* TWZ staff dashboard. The database re-checks the caller's role on every request. */
window.TWZAdmin = function(root, me, ui){
  var boss = me.role==="owner" || me.role==="admin";
  var manager = boss || me.role==="show_manager", mod = boss || me.role==="moderator";
  var TITLES = [["world","World Heavyweight","single"],["universal","Universal Heavyweight","single"],["intercontinental","Intercontinental","single"],["tag","Tag Team","tag"],["television","Free Television","single"]];
  ui.header("Admin dashboard");
  var back = el("a","btn ghost","Back to TWZ"); back.href = "#twz"; root.appendChild(back);

  function section(title){ var p = ui.panel(); p.appendChild(el("h2",null,title)); return p; }
  function item(p, main, small){ var d = el("div","twz-item",main); if(small) d.appendChild(el("small",null,small)); p.appendChild(d); return d; }
  function load(p, fn, render){
    pmRpc(fn).then(function(rows){ if(!rows.length) item(p,"Nothing yet."); rows.forEach(render); })
      .catch(function(e){ item(p, ui.say(e)); });
  }
  function when(t){ return new Date(t).toLocaleString(); }
  function reason(){ return window.prompt("Reason (recorded in the audit log):"); }
  function act(fn, body){ pmRpc(fn, body).then(ui.reload).catch(function(e){ window.alert(ui.say(e)); }); }
  function button(p, text, fn){ var b = el("button","btn ghost",text); b.type = "button"; b.onclick = fn; p.appendChild(b); }

  guide();
  if(me.role==="owner") opening();
  if(manager) shows();
  if(boss){ mediaSettings(); titlesAndTeams(); }
  if(mod) pictures();

  /* staff tutorial: each person sees only the topics for the jobs their role can do */
  function guide(){
    var box = section("Staff guide");
    box.appendChild(el("p",null,"Tap a topic to open it."));
    function topic(allowed, title, lines){
      if(!allowed) return;
      var d = el("details","twz-help"), list = el("ol","twz-list");
      d.appendChild(el("summary",null,title)); lines.forEach(function(x){ list.appendChild(el("li",null,x)); }); d.appendChild(list); box.appendChild(d);
    }
    topic(true, "Start here: your role", [
      "Owner: everything, including opening TWZ and appointing administrators.",
      "Administrator: everything except opening or closing TWZ and appointing administrators.",
      "Show manager: shows and match cards.",
      "Moderator: superstar pictures and members.",
      "When the dashboard asks for a reason, write at least 3 characters. Staff actions are recorded in the audit log."]);
    topic(manager, "Weekly routine", [
      "Create the RAW show (a Monday) and the SmackDown show (a Friday). Times are Lagos time.",
      "Book the matches while each show is still a draft.",
      "Check title matches and voting deadlines, then publish well before the show starts. Publishing opens voting.",
      "Share matches on WhatsApp so people vote.",
      "After voting closes, open TWZ and check the results."]);
    topic(manager, "Create and publish a show", [
      "Under Shows, tap New show. Choose the type, title, date and time. The announcement and poster are optional.",
      "Tap Save draft. Players cannot see drafts.",
      "Tap Book a match for each match, then tap Publish.",
      "Only a draft can be deleted. A show cannot be unpublished once anyone has voted."]);
    topic(manager, "Book matches", [
      "Only superstars with a brand can be booked. RAW and SmackDown take their own brand; special events take both.",
      "Choose the match type and a different superstar in every box, then tap Add match.",
      "Tag matches: the first two are one team and the last two the other.",
      "Royal Rumble takes 3 to 30 entrants. Elimination Chamber takes exactly 6.",
      "Voting closes when the show starts, unless you tap Set deadline. A match cannot be removed or its deadline changed once it has votes."]);
    topic(manager, "Title matches", [
      "Choose the title on the match card before anyone votes.",
      "If the title has a champion, the champion must be in the match.",
      "A title can have only one match waiting for a result.",
      "The Tag Team title needs a tag match between two registered tag teams."]);
    topic(manager, "Results", [
      "Results are counted automatically. Nobody types in a winner.",
      "A tie or fewer than 5 votes is a no contest, and the champion keeps the title."]);
    topic(boss, "Fix a wrong result", [
      "Void cancels the match result. Re-run vote opens a new round with a new deadline.",
      "Both need a reason, and players can see that staff made a correction.",
      "A title match cannot be re-run after a later match for that title has been booked or decided."]);
    topic(boss, "Superstars, titles and tag teams", [
      "Give every new superstar a brand under Superstars, or they cannot be booked.",
      "Edit fixes a name or details. Retire removes a superstar from action; Restore brings them back.",
      "Under Championships, choose a file to add belt artwork. Vacate title removes the current champion.",
      "Under Tag teams, name the team, pick two superstars and tap Create team."]);
    topic(mod, "Pictures and members", [
      "Check each waiting picture. Approve it, or Reject it with a reason. Refuse anything rude, sexual or stolen.",
      "Suspend stops a member from playing. Restore lets them back.",
      "To suspend a staff member, their role has to be removed first."]);
    topic(boss, "Intro video and theme music", [
      "Choose a file, preview it, then tap Save.",
      "Video: MP4 up to 50 MB. Music: MP3 or M4A up to 15 MB.",
      "Untick enabled and Save to switch one off without deleting it.",
      "Only upload video and music you have the right to use."]);
    topic(boss, "Add or remove staff", [
      "The person needs a Wrestling Buzz account with a confirmed email. Ask them to join TWZ too.",
      "Under Staff, enter their email, pick a role, give a reason and tap Save role.",
      "Pick Remove role to take access away. Only the owner can add or remove administrators."]);
    topic(me.role==="owner", "Open or close TWZ", [
      "Under Players, open TWZ when you are ready. Closing it hides TWZ from players; staff can still get in."]);
  }

  function opening(){
    var box = section("Players");
    box.appendChild(el("p",null, me.launched ? "TWZ is open to players." : "TWZ is hidden from players."));
    button(box, me.launched ? "Close TWZ to players" : "Open TWZ to players", function(){
      if(window.confirm(me.launched ? "Close TWZ to players?" : "Open TWZ to every signed-in player?")) act("twz_set_open",{p_open:!me.launched});
    });
    countdownTools(box);
  }

  function countdownTools(box){
    if(!window.TWZDrop) return;
    TWZDrop.get().then(function(d){
      if(!d) return;
      if(TWZDrop.counting(d)){
        box.appendChild(el("p",null,"Countdown running: TWZ opens "+TWZDrop.when(d)+" (Lagos)."));
        button(box,"Cancel countdown",function(){ if(window.confirm("Cancel the countdown? TWZ stays hidden until you open it.")) act("twz_set_launch",{p_at:null}); });
      }
      button(box, TWZDrop.counting(d)?"Change time":"Start a countdown", function(){
        askDate(box, "TWZ opens at (Lagos)", function(t){ if(window.confirm("TWZ will be hidden from players until then. Continue?")) act("twz_set_launch",{p_at:t}); });
      });
    });
  }

  /* intro video and theme music */
  function mediaSettings(){
    var intro = section("TWZ Intro"), music = section("TWZ Theme Music");
    pmRpc("twz_media_admin").then(function(s){ mediaForm(intro, music, s); }).catch(function(e){ item(intro, ui.say(e)); item(music, ui.say(e)); });
  }

  /* checks type and size, then sends the file straight to storage with a progress figure */
  function send(file, kind, progress){
    var ext = (file.name.split(".").pop()||"").toLowerCase(), video = kind==="intro";
    var types = video ? {mp4:"video/mp4"} : {mp3:"audio/mpeg", m4a:"audio/mp4"}, max = video ? 50 : 15;
    if(!types[ext]) return Promise.reject(new Error(video ? "Use an MP4 video." : "Use an MP3 or M4A file."));
    if(file.size > max*1048576) return Promise.reject(new Error("That file is over "+max+" MB."));
    return getUserToken().then(function(tok){
      return new Promise(function(ok, no){
        var path = readSession().uid+"/"+kind+"-"+Date.now().toString(36)+"."+ext, x = new XMLHttpRequest();
        x.open("POST", SUPABASE_URL+"/storage/v1/object/twz-media/"+path);
        x.setRequestHeader("apikey", SUPABASE_KEY); x.setRequestHeader("Authorization","Bearer "+tok);
        x.setRequestHeader("Content-Type", types[ext]); x.setRequestHeader("cache-control","max-age=31536000");
        x.upload.onprogress = function(e){ if(e.lengthComputable) progress(Math.round(100*e.loaded/e.total)); };
        x.onload = function(){ x.status<300 ? ok(path) : no(new Error("The upload was refused (error "+x.status+"). Check the file size limit in Supabase Storage.")); };
        x.onerror = function(){ no(new Error("The upload failed. Check your connection.")); };
        x.send(file);
      });
    });
  }

  function remove(path){
    return getUserToken().then(function(tok){ return fetch(SUPABASE_URL+"/storage/v1/object/twz-media/"+path, {method:"DELETE", headers:{"apikey":SUPABASE_KEY, "Authorization":"Bearer "+tok}}); }).catch(function(){});
  }

  function mediaForm(intro, music, s){
    function build(box, kind){
      var path = s[kind+"_path"], form = el("form","twz-row"), file = el("input"), on = el("input"), save = el("button","btn","Save"), msg = el("p","msg");
      var player = el(kind==="intro"?"video":"audio","twz-preview"); player.controls = true; player.preload = "metadata"; player.setAttribute("playsinline",""); player.setAttribute("data-twz","1");
      player.onplay = function(){ if(window.TWZMedia) window.TWZMedia.preview(true); };
      player.onpause = player.onended = function(){ if(window.TWZMedia) window.TWZMedia.preview(false); };
      item(box, path ? "Current file: "+path.split("/").pop()+(s[kind+"_on"]?" (ON)":" (OFF)") : "No file uploaded yet.");
      if(path) player.src = window.TWZMedia.url(path); else player.hidden = true;
      box.appendChild(player);
      file.type = "file"; file.accept = kind==="intro" ? "video/mp4,.mp4" : "audio/mpeg,audio/mp4,.mp3,.m4a";
      file.onchange = function(){ if(file.files[0]){ player.src = URL.createObjectURL(file.files[0]); player.hidden = false; } };
      form.appendChild(el("label",null, (path?"Replace ":"Upload ")+(kind==="intro"?"video (MP4, up to 50 MB)":"music (MP3 or M4A, up to 15 MB)"))); form.appendChild(file);
      function check(box2, text, value){ var l = el("label"); box2.type = "checkbox"; box2.checked = value; box2.style.flex = "0 0 auto"; l.appendChild(box2); l.appendChild(document.createTextNode(" "+text)); form.appendChild(l); }
      check(on, kind==="intro" ? "Intro enabled" : "Theme music enabled", path ? s[kind+"_on"] : true);
      var extra = el("input");
      if(kind==="intro") check(extra, "Play the video's own sound", s.intro_sound);
      else { extra.type = "range"; extra.min = 0; extra.max = 100; extra.value = s.theme_volume; form.appendChild(el("label",null,"Starting volume")); form.appendChild(extra); extra.setAttribute("aria-label","Starting volume");
        extra.oninput = function(){ player.volume = extra.value/100; }; player.volume = extra.value/100; }
      form.appendChild(save); form.appendChild(msg); box.appendChild(form);
      form.onsubmit = function(ev){
        ev.preventDefault(); save.disabled = true; msg.textContent = "Saving...";
        var f = file.files[0], old = s[kind+"_path"];
        (f ? send(f, kind, function(p){ msg.textContent = "Uploading "+p+"%"; }) : Promise.resolve(old)).then(function(p){
          var n = {p_intro:s.intro_path, p_intro_on:s.intro_on, p_intro_sound:s.intro_sound, p_theme:s.theme_path, p_theme_on:s.theme_on, p_volume:s.theme_volume};
          n["p_"+kind] = p; n["p_"+kind+"_on"] = on.checked;
          if(kind==="intro") n.p_intro_sound = extra.checked; else n.p_volume = +extra.value;
          return pmRpc("twz_save_media", n).then(function(){ if(old && old!==p) remove(old); });
        }).then(function(){ player.pause(); ui.reload(); })
          .catch(function(e){ save.disabled = false; msg.textContent = /^(Use|That file is|The upload)/.test(e.message) ? e.message : ui.say(e); });
      };
    }
    build(intro, "intro"); build(music, "theme");
  }

  function pictures(){
    var queue = section("Pictures waiting for approval");
    load(queue, "twz_art_queue", function(q){
      var d = item(queue, q.ring_name), pic = ui.art(q.path, q.ring_name); pic.className += " twz-big"; d.appendChild(pic);
      var btns = el("div","twz-row"); d.appendChild(btns);
      [["Approve",true],["Reject",false]].forEach(function(o){
        var b = el("button","btn ghost",o[0]); b.type = "button"; btns.appendChild(b);
        b.onclick = function(){
          var why = o[1] ? "" : window.prompt("Why are you rejecting it?"); if(why===null) return;
          act("twz_review_art",{p_id:q.id, p_path:q.path, p_approve:o[1], p_reason:why});
        };
      });
    });
  }

  if(boss){
    var stars = section("Superstars");
    load(stars, "twz_all_superstars", function(s){
      var d = item(stars, s.ring_name, s.style+" · "+s.alignment+(s.status==="retired"?" · RETIRED":""));
      var row = el("div","twz-row"), brand = el("select"); row.appendChild(brand); d.appendChild(row);
      brand.setAttribute("aria-label","Brand for "+s.ring_name);
      [["","No brand"],["raw","RAW"],["smackdown","SmackDown"]].forEach(function(o){ var x = el("option",null,o[1]); x.value = o[0]; brand.appendChild(x); });
      brand.value = s.brand||"";
      brand.onchange = function(){ var why = reason(); if(why===null){ brand.value = s.brand||""; return; } act("twz_set_brand",{p_id:s.id, p_brand:brand.value, p_reason:why}); };
      button(row, "Edit", function(){
        if(d.querySelector("form")) return;
        var form = el("form","twz-row"), f = ui.fields(form, s), why = el("input"), save = el("button","btn","Save changes");
        why.placeholder = "Reason"; why.required = true; form.appendChild(why); form.appendChild(save); d.appendChild(form);
        form.onsubmit = function(ev){ ev.preventDefault(); var v = f.values(); v.p_id = s.id; v.p_reason = why.value; act("twz_edit_superstar", v); };
      });
      button(row, s.status==="retired"?"Restore":"Retire", function(){
        var why = reason(); if(why!==null) act("twz_set_superstar_status",{p_id:s.id, p_status:s.status==="retired"?"active":"retired", p_reason:why});
      });
    });
  }

  if(!mod) return;
  var members = section("Members (latest 200)");
  load(members, "twz_members_list", function(m){
    var d = item(members, m.email, "Joined "+when(m.joined_at)+(m.role?" · "+m.role:"")+(m.suspended?" · SUSPENDED":""));
    if(m.role) return;
    var b = el("button","btn ghost", m.suspended?"Restore":"Suspend"); b.type = "button"; d.appendChild(b);
    b.onclick = function(){
      var why = window.prompt("Reason (recorded in the audit log):"); if(why===null) return;
      pmRpc("twz_set_suspended",{p_user:m.user_id, p_suspended:!m.suspended, p_reason:why})
        .then(ui.reload).catch(function(e){ window.alert(ui.say(e)); });
    };
  });

  if(!boss) return;
  var staff = section("Staff");
  var form = el("form","twz-row"), email = el("input"), role = el("select"), why = el("input"), go = el("button","btn","Save role"), msg = el("p","msg");
  email.type = "email"; email.placeholder = "Account email"; email.required = true;
  why.placeholder = "Reason"; why.required = true;
  [["moderator","Moderator"],["show_manager","Show manager"]].concat(me.role==="owner"?[["admin","Administrator"]]:[]).concat([["","Remove role"]])
    .forEach(function(o){ var x = el("option",null,o[1]); x.value = o[0]; role.appendChild(x); });
  [email,role,why,go].forEach(function(n){ form.appendChild(n); });
  form.onsubmit = function(ev){
    ev.preventDefault(); go.disabled = true;
    pmRpc("twz_set_role",{p_email:email.value, p_role:role.value, p_reason:why.value})
      .then(ui.reload).catch(function(e){ go.disabled = false; msg.textContent = ui.say(e); });
  };
  staff.appendChild(form); staff.appendChild(msg);
  load(staff, "twz_staff_list", function(s){ item(staff, s.email, s.role.replace("_"," ")); });

  var log = section("Audit log (latest 100)");
  load(log, "twz_audit_list", function(a){
    item(log, a.action.replace(/_/g," "), when(a.created_at)+" · "+(a.actor_email||"system")+(a.detail.reason?" · "+a.detail.reason:""));
  });

  /* shows and match cards */
  function shows(){
    var box = section("Shows");
    button(box, "New show", function(){ if(!box.querySelector("form[data-new]")) showForm(box, null).setAttribute("data-new",""); });
    Promise.all([pmRpc("twz_show_list"), pmRpc("twz_roster")]).then(function(r){
      if(!r[0].length) item(box,"No shows yet.");
      r[0].forEach(function(x){ showItem(box, x, r[1]); });
    }).catch(function(e){ item(box, ui.say(e)); });
  }

  function choice(options, label){
    var x = el("select"); x.setAttribute("aria-label", label);
    options.forEach(function(o){ var n = el("option",null,o[1]); n.value = o[0]; x.appendChild(n); });
    return x;
  }
  function pairs(map){ return Object.keys(map).map(function(k){ return [k, map[k]]; }); }
  /* Lagos is always UTC+1 */
  function toLagos(t){ return new Date(new Date(t).getTime()+3600e3).toISOString().slice(0,16); }

  function showForm(parent, x){
    var form = el("form","twz-row");
    function add(label, node){ form.appendChild(el("label",null,label)); node.setAttribute("aria-label",label); form.appendChild(node); return node; }
    var kind = add("Show type", choice(pairs(ui.kinds), "Show type")), title = add("Title", el("input")), date = add("Date and time (Lagos)", el("input")),
        news = add("Announcement", el("textarea")), poster = add("Poster (optional)", el("input")), save = el("button","btn", x?"Save show":"Save draft"), msg = el("p","msg");
    title.maxLength = 80; title.required = true; date.type = "datetime-local"; date.required = true; news.maxLength = 1000; poster.type = "file"; poster.accept = "image/*";
    var path = x ? x.poster_path : null;
    if(x){ kind.value = x.kind; title.value = x.title; date.value = toLagos(x.starts_at); news.value = x.announcement; }
    form.appendChild(save); form.appendChild(msg); parent.appendChild(form);
    form.onsubmit = function(ev){
      ev.preventDefault(); save.disabled = true; msg.textContent = "Saving...";
      var pic = poster.files[0] ? ui.upload(poster.files[0]) : Promise.resolve(path);
      pic.then(function(p){ return pmRpc("twz_save_show",{p_id:x?x.id:null, p_kind:kind.value, p_title:title.value, p_starts:date.value+":00+01:00", p_announcement:news.value, p_poster:p}); })
        .then(ui.reload).catch(function(e){ save.disabled = false; msg.textContent = ui.say(e); });
    };
    return form;
  }

  function matchForm(parent, x, roster){
    var pool = roster.filter(function(s){ return s.brand && (x.kind==="special" || s.brand===x.kind); });
    var form = el("form","twz-row"), type = choice(pairs(ui.types), "Match type"), picks = el("div","twz-row"), note = el("input"), save = el("button","btn","Add match");
    var need = {singles:2, tag:4, triple_threat:3, fatal_4way:4, royal_rumble:3, elimination_chamber:6};
    picks.style.flexBasis = "100%"; note.placeholder = "Note (optional)"; note.maxLength = 200;
    function pick(){
      var s = choice([["","Choose superstar"]].concat(pool.map(function(w){ return [w.id, w.ring_name]; })), "Competitor "+(picks.querySelectorAll("select").length+1));
      picks.appendChild(s);
    }
    function reset(){
      picks.textContent = "";
      for(var i=0;i<need[type.value];i++) pick();
      if(type.value==="tag") picks.appendChild(el("p","twz-sub","The first two are one team, the last two the other."));
      if(type.value==="royal_rumble") button(picks, "Add entrant", function(){ if(picks.querySelectorAll("select").length<30) pick(); });
    }
    type.onchange = reset; reset();
    [type, picks, note, save].forEach(function(n){ form.appendChild(n); }); parent.appendChild(form);
    form.onsubmit = function(ev){
      ev.preventDefault();
      var ids = [].map.call(picks.querySelectorAll("select"), function(s){ return s.value; }).filter(Boolean);
      act("twz_add_match",{p_show:x.id, p_type:type.value, p_stars:ids, p_note:note.value});
    };
  }

  /* asks for a Lagos date and time, then calls done with it */
  function askDate(parent, label, done){
    if(parent.querySelector("form")) return;
    var form = el("form","twz-row"), date = el("input"), save = el("button","btn","Save");
    date.type = "datetime-local"; date.required = true; date.setAttribute("aria-label",label);
    form.appendChild(el("label",null,label)); form.appendChild(date); form.appendChild(save); parent.appendChild(form);
    form.onsubmit = function(ev){ ev.preventDefault(); done(date.value+":00+01:00"); };
  }


  function titlesAndTeams(){
    var box = section("Championships");
    load(box, "twz_titles_state", function(t){
      var d = item(box, t.name, t.champion ? "Champion: "+t.champion.holders.map(function(w){ return w.ring_name; }).join(" & ") : "Vacant");
      var row = el("div","twz-row"), file = el("input"); file.type = "file"; file.accept = "image/*"; file.setAttribute("aria-label","Artwork for "+t.name);
      row.appendChild(el("label",null,"Belt artwork")); row.appendChild(file); d.appendChild(row);
      file.onchange = function(){ if(!file.files[0]) return; ui.upload(file.files[0]).then(function(p){ act("twz_set_title_art",{p_title:t.id, p_path:p}); }).catch(function(e){ window.alert(ui.say(e)); }); };
      if(t.champion) button(row, "Vacate title", function(){ var why = reason(); if(why!==null) act("twz_vacate_title",{p_title:t.id, p_reason:why}); });
    });
    var teams = section("Tag teams"), form = el("form","twz-row"), name = el("input"), a = choice([["","First superstar"]],"First superstar"), b = choice([["","Second superstar"]],"Second superstar"), save = el("button","btn","Create team");
    name.placeholder = "Team name"; name.maxLength = 40; name.required = true;
    [name,a,b,save].forEach(function(n){ form.appendChild(n); }); teams.appendChild(form);
    pmRpc("twz_roster").then(function(list){ list.forEach(function(w){ [a,b].forEach(function(s){ var o = el("option",null,w.ring_name); o.value = w.id; s.appendChild(o); }); }); })
      .catch(function(e){ item(teams, ui.say(e)); });
    form.onsubmit = function(ev){ ev.preventDefault(); act("twz_create_team",{p_name:name.value, p_a:a.value||null, p_b:b.value||null}); };
    load(teams, "twz_team_list", function(x){
      var d = item(teams, x.name, x.members.map(function(w){ return w.ring_name; }).join(" & "));
      button(d, "Disband", function(){ var why = reason(); if(why!==null) act("twz_disband_team",{p_id:x.id, p_reason:why}); });
    });
  }

  function matchTools(d, x, m){
    var row = el("div","twz-row"); d.appendChild(row);
    if(!m.result){
      var t = choice([["","Not a title match"]].concat(TITLES.filter(function(o){ return (o[2]==="tag")===(m.type==="tag"); })), "Championship");
      t.value = m.title_id||""; row.appendChild(t);
      t.onchange = function(){ pmRpc("twz_set_match_title",{p_match:m.id, p_title:t.value}).then(ui.reload).catch(function(e){ t.value = m.title_id||""; window.alert(ui.say(e)); }); };
      button(row, "Set deadline", function(){ askDate(d, "Voting closes (Lagos)", function(t){ act("twz_set_deadline",{p_match:m.id, p_closes:t}); }); });
      button(row, "Remove match", function(){ if(window.confirm("Remove this match?")) act("twz_remove_match",{p_id:m.id}); });
    }
    if(!boss || x.status!=="published") return;
    if(m.result!=="void") button(row, "Void", function(){ var why = reason(); if(why!==null) act("twz_correct_result",{p_match:m.id, p_action:"void", p_reason:why}); });
    if(m.result) button(row, "Re-run vote", function(){
      askDate(d, "New voting deadline (Lagos)", function(t){ var why = reason(); if(why!==null) act("twz_correct_result",{p_match:m.id, p_action:"rerun", p_reason:why, p_closes:t}); });
    });
  }

  function showItem(box, x, roster){
    var d = item(box, x.title, ui.kinds[x.kind]+" · "+ui.when(x.starts_at)+" · "+(x.status==="draft"?"DRAFT":"Published"));
    x.matches.forEach(function(m){ matchTools(ui.matchRow(d, m), x, m); });
    var row = el("div","twz-row"); d.appendChild(row);
    button(row, x.status==="draft"?"Publish":"Unpublish", function(){ act("twz_publish_show",{p_id:x.id, p_publish:x.status==="draft"}); });
    button(row, "Edit show", function(){ if(!d.querySelector("form[data-edit]")) showForm(d, x).setAttribute("data-edit",""); });
    button(row, "Book a match", function(){ if(!d.querySelector("form[data-match]")){ matchForm(d, x, roster); d.lastChild.setAttribute("data-match",""); } });
    if(x.status==="draft") button(row, "Delete draft", function(){ if(window.confirm("Delete this draft?")) act("twz_delete_show",{p_id:x.id}); });
  }
};
