/* TWZ staff dashboard. The database re-checks the caller's role on every request. */
window.TWZAdmin = function(root, me, ui){
  var boss = me.role==="owner" || me.role==="admin";
  ui.header("Admin dashboard");
  var back = el("a","btn ghost","Back to TWZ"); back.href = "#twz"; root.appendChild(back);

  function section(title){ var p = ui.panel(); p.appendChild(el("h2",null,title)); return p; }
  function item(p, main, small){ var d = el("div","twz-item",main); if(small) d.appendChild(el("small",null,small)); p.appendChild(d); return d; }
  function load(p, fn, render){
    pmRpc(fn).then(function(rows){ if(!rows.length) item(p,"Nothing yet."); rows.forEach(render); })
      .catch(function(e){ item(p, ui.say(e)); });
  }
  function when(t){ return new Date(t).toLocaleString(); }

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
    item(log, a.action.replace(/_/g," "), when(a.created_at)+" · "+(a.actor_email||"setup")+(a.detail.reason?" · "+a.detail.reason:""));
  });
};
