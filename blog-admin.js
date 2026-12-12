/* WRESTLING BUZZ: Blog editor inside the Admin area.
   Adds a "Blog" panel at the top of the admin page: list, new post, edit, publish, delete.
   Needs: blog-admin.sql run once, and you signed in to the site with your admin account. */
(function () {
  "use strict";

  /* ---------- simple formatting -> HTML ---------- */
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function inline(s) {
    s = esc(s);
    s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\[([^\]]+)\]\(((?:\/|https?:\/\/|#)[^)\s]*)\)/g, function (m, t, u) { return '<a href="' + u + '">' + t + "</a>"; });
    return s;
  }
  function mdToHtml(md) {
    var lines = String(md || "").replace(/\r/g, "").split("\n"), out = [], para = [], list = null;
    function flushP() { if (para.length) { out.push("<p>" + inline(para.join(" ")) + "</p>"); para = []; } }
    function flushL() { if (list) { out.push("<" + list.t + ">" + list.items.map(function (i) { return "<li>" + inline(i) + "</li>"; }).join("") + "</" + list.t + ">"); list = null; } }
    lines.forEach(function (raw) {
      var ln = raw.trim(), m;
      if (!ln) { flushP(); flushL(); return; }
      if ((m = /^(#{2,3})\s+(.+)$/.exec(ln))) { flushP(); flushL(); var n = m[1].length; out.push("<h" + n + ">" + inline(m[2]) + "</h" + n + ">"); return; }
      if ((m = /^[-*]\s+(.+)$/.exec(ln))) { flushP(); if (!list || list.t !== "ul") { flushL(); list = { t: "ul", items: [] }; } list.items.push(m[1]); return; }
      if ((m = /^\d+[.)]\s+(.+)$/.exec(ln))) { flushP(); if (!list || list.t !== "ol") { flushL(); list = { t: "ol", items: [] }; } list.items.push(m[1]); return; }
      if ((m = /^!note\s+(.+)$/.exec(ln))) { flushP(); flushL(); out.push('<p class="note">' + inline(m[1]) + "</p>"); return; }
      if ((m = /^!(tip|key|warn)\s+(.+)$/.exec(ln))) {
        flushP(); flushL(); var parts = m[2].split("|"), t = parts.shift().trim(), body = parts.join("|").trim();
        out.push('<div class="callout ' + m[1] + '"><b>' + inline(t) + "</b><p>" + inline(body) + "</p></div>"); return;
      }
      if ((m = /^!cta\s+(.+)$/.exec(ln))) {
        flushP(); flushL(); var p = m[1].split("|").map(function (x) { return x.trim(); }), btns = "";
        p.slice(2).forEach(function (b) { var q = b.split(">"); if (q.length > 1 && /^(\/|https?:\/\/|#)/.test(q[1].trim())) btns += '<a class="btn" href="' + esc(q[1].trim()) + '">' + inline(q[0].trim()) + "</a>"; });
        out.push('<div class="cta"><h3>' + inline(p[0] || "") + "</h3><p>" + inline(p[1] || "") + "</p>" + btns + "</div>"); return;
      }
      flushL(); para.push(ln);
    });
    flushP(); flushL();
    return out.join("");
  }
  window.WBBlogMd = mdToHtml;

  /* ---------- admin panel ---------- */
  var host = document.getElementById("a-panel"), after = document.getElementById("astatus");
  if (!host || !after) return;
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function $(id) { return document.getElementById(id); }

  var box = h("details", "panel apanel"); box.id = "blog-panel";
  box.innerHTML =
    '<summary style="cursor:pointer;list-style:none"><h3 style="display:inline;margin:0">Blog posts</h3> <span class="hint" id="bl-count"></span></summary>' +
    '<p class="hint" style="margin:8px 0 10px">Write and edit your guides here. Published posts go live on the Blog page within about a minute. Type {{LAUNCH_DATE}} anywhere and it becomes the real Promoter Mode launch date, so you never edit it by hand.</p>' +
    '<div class="row" style="margin:0 0 6px"><button class="btn" type="button" id="bl-new">New post</button></div>' +
    '<p class="msg" id="bl-msg" role="status"></p><div id="bl-list"></div>' +
    '<form id="bl-form" novalidate hidden class="agrid" style="margin-top:14px">' +
    '<div><label class="f" for="bl-title">Title</label><input id="bl-title" type="text" maxlength="200"></div>' +
    '<div><label class="f" for="bl-slug">Web address (letters, numbers, dashes)</label><input id="bl-slug" type="text" maxlength="80" autocapitalize="none" autocomplete="off"><p class="hint" id="bl-url" style="margin:4px 0 0"></p></div>' +
    '<div><label class="f" for="bl-cat">Category</label><input id="bl-cat" type="text" maxlength="40" list="bl-cats" placeholder="e.g. Strategy"><datalist id="bl-cats"></datalist></div>' +
    '<div><label class="f" for="bl-color">Label colour</label><select id="bl-color"><option value="">Plain</option><option value="gold">Gold</option><option value="green">Green</option></select></div>' +
    '<div><label class="f" for="bl-icon">Emoji for the card</label><input id="bl-icon" type="text" maxlength="4" placeholder="📝"></div>' +
    '<div><label class="f" for="bl-min">Minutes to read</label><input id="bl-min" type="number" min="1" max="60" inputmode="numeric"></div>' +
    '<div><label class="f" for="bl-sum">Short summary (shown on the card and in Google)</label><textarea id="bl-sum" rows="2" maxlength="300"></textarea></div>' +
    '<div><label class="f" for="bl-lead">Intro paragraph (top of the article)</label><textarea id="bl-lead" rows="3" maxlength="500"></textarea></div>' +
    '<div><label class="f" for="bl-body">Article</label><textarea id="bl-body" rows="16" style="font-family:monospace"></textarea>' +
    '<details style="margin-top:6px"><summary class="hint" style="cursor:pointer">How to format</summary><pre class="hint" style="white-space:pre-wrap;margin:6px 0">## Big heading\n### Smaller heading\nJust type normal paragraphs. Leave a blank line between them.\n- Bullet point\n1. Numbered step\n**bold text**  and  [link text](/#promoter)\n!note A highlighted note\n!tip Pro tip | The tip text\n!warn Careful | The warning text\n!key Remember | The key point\n!cta Start now | Short line | Open Promoter Mode > /#promoter | Play the quiz > /#quiz</pre></details></div>' +
    '<label class="chk"><input type="checkbox" id="bl-pub"> Published (visible to everyone)</label>' +
    '<label class="chk"><input type="checkbox" id="bl-feat"> Show as the big featured card on the Blog page</label>' +
    '<div><label class="f" for="bl-path">"Read in this order" position (1, 2, 3... leave empty to skip)</label><input id="bl-path" type="number" min="1" max="50" inputmode="numeric"></div>' +
    '<div class="row" style="margin-top:0"><button class="btn" type="submit">Save</button> <button class="mini" type="button" id="bl-prev">Preview</button> <button class="mini" type="button" id="bl-cancel">Close</button> <button class="mini" type="button" id="bl-del" hidden>Delete</button></div>' +
    '<p class="msg" id="bl-fmsg" role="status"></p><div id="bl-preview" hidden style="border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin-top:10px"></div></form>';
  after.insertAdjacentElement("afterend", box);

  var posts = [], editingId = null, slugTouched = false, loaded = false;
  var ERR = { not_admin: "Sign in to the site with your admin account (not just the admin password), then try again.", not_signed_in: "Sign in to the site with your admin account, then try again.", slug_taken: "That web address is already used by another post.", not_found: "That post no longer exists." };
  function say(el, t, bad) { el.textContent = t; el.className = "msg" + (bad ? " err" : ""); }
  function rpc(fn, body) {
    if (typeof window.pmRpc !== "function" && typeof pmRpc !== "function") return Promise.reject(new Error("not_signed_in"));
    return (typeof pmRpc === "function" ? pmRpc : window.pmRpc)(fn, body);
  }
  function errText(e) { var m = String((e && e.code) || "") + " " + String((e && e.message) || ""); for (var k in ERR) if (m.indexOf(k) > -1) return ERR[k]; return "Something went wrong. Check the details and try again."; }
  function slugify(s) { return String(s).toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60); }
  function lagos(d) { try { return d ? new Date(String(d).slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : ""; } catch (e) { return ""; } }

  function paintList() {
    var list = $("bl-list"); list.innerHTML = "";
    $("bl-count").textContent = loaded ? "(" + posts.length + ")" : "";
    var cats = {}; posts.forEach(function (p) { cats[p.category] = 1; });
    var dl = $("bl-cats"); dl.innerHTML = ""; Object.keys(cats).forEach(function (c) { var o = document.createElement("option"); o.value = c; dl.appendChild(o); });
    if (loaded && !posts.length) list.appendChild(h("p", "hint", "No posts yet. Tap New post to write your first one."));
    posts.slice().sort(function (a, b) { return b.id - a.id; }).forEach(function (p) {
      var row = h("div", "arow"), top = h("div", "atop");
      top.appendChild(h("span", "cat", (p.published ? "Published" : "Draft") + (p.featured ? " | Featured" : "") + " | " + p.category));
      var acts = h("div", "");
      if (p.published) { var v = h("a", "mini", "View"); v.href = "/blog-" + p.slug + ".html"; v.target = "_blank"; v.rel = "noopener"; v.style.marginRight = "6px"; v.style.textDecoration = "none"; acts.appendChild(v); }
      var ed = h("button", "mini", "Edit"); ed.type = "button"; ed.addEventListener("click", function () { openEditor(p.id); });
      acts.appendChild(ed); top.appendChild(acts); row.appendChild(top);
      row.appendChild(h("div", "", p.icon + " " + p.title));
      row.appendChild(h("div", "hint", "Updated " + lagos(p.updated_on) + " | /blog-" + p.slug + ".html"));
      list.appendChild(row);
    });
  }
  function load() {
    say($("bl-msg"), "Loading posts...");
    return rpc("blog_admin_list", {}).then(function (r) { posts = r || []; loaded = true; say($("bl-msg"), ""); paintList(); })
      .catch(function (e) { say($("bl-msg"), errText(e), true); });
  }
  box.addEventListener("toggle", function () { if (box.open && !loaded) load(); });

  function fill(p) {
    $("bl-title").value = p.title || ""; $("bl-slug").value = p.slug || ""; $("bl-cat").value = p.category || "";
    $("bl-color").value = p.tag_color || ""; $("bl-icon").value = p.icon || ""; $("bl-min").value = p.read_min || "";
    $("bl-sum").value = p.summary || ""; $("bl-lead").value = p.lead || ""; $("bl-body").value = p.body_md || "";
    $("bl-pub").checked = !!p.published; $("bl-feat").checked = !!p.featured; $("bl-path").value = p.path_order || "";
    $("bl-url").textContent = p.slug ? "Page address: /blog-" + p.slug + ".html" : "";
    $("bl-del").hidden = !p.id; $("bl-preview").hidden = true; say($("bl-fmsg"), "");
  }
  function openEditor(id) {
    editingId = id || null; slugTouched = !!id;
    if (!id) { fill({ category: "Strategy", icon: "📝", read_min: 5 }); $("bl-form").hidden = false; $("bl-title").focus(); return; }
    say($("bl-fmsg"), "Loading...");
    rpc("blog_admin_get", { p_id: id }).then(function (p) { fill(p); $("bl-form").hidden = false; $("bl-form").scrollIntoView({ behavior: "smooth", block: "start" }); })
      .catch(function (e) { say($("bl-msg"), errText(e), true); });
  }
  $("bl-new").addEventListener("click", function () { openEditor(null); });
  $("bl-cancel").addEventListener("click", function () { $("bl-form").hidden = true; });
  $("bl-title").addEventListener("input", function () { if (!slugTouched) { $("bl-slug").value = slugify($("bl-title").value); $("bl-slug").dispatchEvent(new Event("input")); } });
  $("bl-slug").addEventListener("input", function (e) { if (e.isTrusted) slugTouched = true; var s = $("bl-slug").value; $("bl-url").textContent = s ? "Page address: /blog-" + s + ".html" : ""; });
  $("bl-prev").addEventListener("click", function () {
    var pv = $("bl-preview"); pv.hidden = false;
    pv.innerHTML = "<h2 style='margin:0 0 6px'>" + esc($("bl-title").value) + "</h2><p><em>" + esc($("bl-lead").value) + "</em></p>" + mdToHtml($("bl-body").value);
  });
  $("bl-del").addEventListener("click", function () {
    if (!editingId || !confirm("Delete this post for good?")) return;
    rpc("blog_admin_delete", { p_id: editingId }).then(function () { $("bl-form").hidden = true; return load(); }).catch(function (e) { say($("bl-fmsg"), errText(e), true); });
  });
  $("bl-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = $("bl-fmsg"), title = $("bl-title").value.trim(), slug = slugify($("bl-slug").value), body = $("bl-body").value;
    if (title.length < 5) { say(f, "Add a title (at least 5 letters).", true); return; }
    if (slug.length < 3) { say(f, "Add a web address, for example my-first-guide.", true); return; }
    if (!$("bl-cat").value.trim()) { say(f, "Add a category.", true); return; }
    var mins = parseInt($("bl-min").value, 10);
    if (!mins) { mins = Math.max(1, Math.round(body.split(/\s+/).length / 200)); $("bl-min").value = mins; }
    var post = { id: editingId, slug: slug, title: title, category: $("bl-cat").value.trim(), tag_color: $("bl-color").value, icon: $("bl-icon").value.trim() || "📝",
      read_min: mins, summary: $("bl-sum").value.trim(), lead: $("bl-lead").value.trim(), body_md: body, body_html: mdToHtml(body),
      featured: $("bl-feat").checked, path_order: $("bl-path").value ? parseInt($("bl-path").value, 10) : null, published: $("bl-pub").checked };
    say(f, "Saving...");
    rpc("blog_admin_save", { p: post }).then(function (r) {
      editingId = r.id; slugTouched = true; $("bl-del").hidden = false;
      say(f, post.published ? "Saved. It will be live on the Blog page within about a minute." : "Saved as a draft. Only you can see it.");
      return load();
    }).catch(function (er) { say(f, errText(er), true); });
  });
})();
