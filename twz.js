/* TWZ – The Wrestling Zone. Loaded only when someone opens #twz. All permissions are enforced by the database. */
(function(){
  var root = document.getElementById("v-twz");
  var run = 0; /* ignores replies that arrive after the visitor has moved on */
  var ERR = {not_signed_in:"Sign in first.", email_not_confirmed:"Confirm your email address first, then try again.",
    twz_not_open:"TWZ is not open yet.", not_allowed:"You do not have permission for that.", owner_only:"Only the Owner can do that.",
    reason_required:"Give a reason (at least 3 characters).", no_confirmed_account:"No confirmed account has that email.",
    cannot_change_own_role:"You cannot change your own role.", remove_role_first:"Remove their staff role first."};

  function say(e){
    var m = String((e && e.message) || "");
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
  function soon(extra, signIn){
    header("A new wrestling universe is coming to Wrestling Buzz.");
    var p = panel(); p.appendChild(el("p",null,extra));
    var row = el("div","twz-row"); p.appendChild(row);
    if(signIn) link(row,"#career","Sign in","ghost");
    link(row,"#home","Back home","ghost");
  }

  function home(me){
    header("RAW on Mondays. SmackDown on Fridays.");
    var p = panel();
    if(me.role) p.appendChild(el("p",null,"Staff preview · your role: "+me.role.replace("_"," ")+(me.launched?"":" · hidden from players")));
    if(me.suspended) p.appendChild(el("p",null,"Your TWZ membership is suspended."));
    else if(me.member) p.appendChild(el("p",null,"You are a TWZ member. Superstar registration opens in the next stage."));
    var row = el("div","twz-row"), msg = el("p","msg"); p.appendChild(row); p.appendChild(msg);
    if(!me.member){
      var b = el("button","btn","Join TWZ"); b.type = "button"; row.appendChild(b);
      b.onclick = function(){ b.disabled = true;
        pmRpc("twz_join").then(show).catch(function(e){ b.disabled = false; msg.textContent = say(e); }); };
    }
    if(me.role && me.role !== "show_manager") link(row,"#twz-admin","Admin dashboard","ghost");
  }

  function admin(me){
    var mine = run;
    if(window.TWZAdmin) return window.TWZAdmin(root, me, {header:header, panel:panel, say:say, reload:show});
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
      if(location.hash==="#twz-admin" && me.role && me.role!=="show_manager") return admin(me);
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
