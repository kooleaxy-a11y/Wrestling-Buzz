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
  function reason(){ return window.prompt("Reason (recorded in the audit log):"); }
  function act(fn, body){ pmRpc(fn, body).then(ui.reload).catch(function(e){ window.alert(ui.say(e)); }); }
  function button(p, text, fn){ var b = el("button","btn ghost",text); b.type = "button"; b.onclick = fn; p.appendChild(b); }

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
