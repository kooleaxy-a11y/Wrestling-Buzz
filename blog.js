/* WRESTLING BUZZ blog server. Builds /blog.html and every /blog-<slug>.html from the posts you edit in Admin > Blog.
   Pages are real HTML (good for Google) and refresh within about a minute of an edit.
   Optional: set SUPABASE_URL and SUPABASE_KEY in Vercel > Settings > Environment Variables to override the defaults below. */
const SB = process.env.SUPABASE_URL || "https://sheoflmhrduorwwkpfup.supabase.co";
const KEY = process.env.SUPABASE_KEY || "sb_publishable_is9jpm6XhpDuOlwwPFqU7A_CvSuhdLj";
const SITE = "https://lwrestlingbuzz.vercel.app";

async function rpc(fn, body) {
  const r = await fetch(SB + "/rest/v1/rpc/" + fn, {
    method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(body || {})
  });
  if (!r.ok) throw new Error(fn + " " + r.status);
  return r.json();
}
const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const longDate = (d) => { try { return new Date(String(d).slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" }); } catch (e) { return ""; } };

/* {{LAUNCH_DATE}} in any post becomes the real Promoter Mode date, so you never edit it by hand again. */
let launchCache = { at: 0, text: "" };
async function launchText() {
  if (launchCache.text && Date.now() - launchCache.at < 300000) return launchCache.text;
  try {
    const st = await rpc("promoter_status", {});
    const t = new Date(st.launch_at).toLocaleDateString("en-US", { timeZone: "Africa/Lagos", month: "long", day: "numeric", year: "numeric" });
    launchCache = { at: Date.now(), text: t }; return t;
  } catch (e) { return launchCache.text || "launch day"; }
}
const fill = (s, launch) => String(s == null ? "" : s).split("{{LAUNCH_DATE}}").join(launch);

const TAG = (p) => '<span class="tag ' + (p.tag_color || "") + '">' + esc(p.category) + "</span>";
const cardHtml = (p, launch, full) => '<a class="card" href="/blog-' + esc(p.slug) + '.html" data-cat="' + esc(p.category) + '"' +
  (full ? ' data-date="' + esc(String(p.published_on || p.updated_on || "").slice(0, 10)) + '" data-search="' +
    esc((fill(p.title, launch) + " " + fill(p.summary, launch) + " " + p.category).toLowerCase()) + '"' : "") + '>' +
  '<div class="art" aria-hidden="true">' + esc(p.icon) + '</div><div class="body"><div class="meta">' + TAG(p) + "<span>" + p.read_min +
  " min read</span></div><h3>" + esc(fill(p.title, launch)) + "</h3><p>" + esc(fill(p.summary, launch)) + "</p></div></a>";

const HEAD_FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Anton&family=Barlow:wght@400;500;600;700;800&display=swap" rel="stylesheet"><link rel="stylesheet" href="/blog.css">';
const NAV = (on) => '<header class="top"><div class="in"><a class="logo" href="/">WRESTLING <b>BUZZ</b></a><nav aria-label="Main"><a href="/">Home</a><a href="/blog.html" class="on"' + (on ? ' aria-current="page"' : "") + '>Blog</a><a href="/#promoter">Promoter</a><a href="/#freeworld">Free World</a><a href="/#quiz">Quiz</a></nav></div></header>';
const FOOTER = '<footer>© Wrestling Buzz. A fan community. Not affiliated with WWE. BUZZ CASH is fictional in-game money with no real-world value.<br><a href="/">Home</a> · <a href="/blog.html">Blog</a> · <a href="/#contact">Contact us</a></footer>';
const TOTOP = '<button class="to-top" id="up" type="button" aria-label="Back to top">↑</button>';

function indexPage(list, launch) {
  const posts = list || [];
  const feat = posts.find((p) => p.featured) || posts[0];
  const cats = []; posts.forEach((p) => { if (cats.indexOf(p.category) < 0) cats.push(p.category); });
  const path = posts.filter((p) => p.path_order != null).sort((a, b) => a.path_order - b.path_order);
  const title = "Blog: guides for Promoter Mode, BUZZ CASH and Free World | Wrestling Buzz";
  const desc = "Free guides to Wrestling Buzz: Promoter Mode, weekly shows, BUZZ CASH, Free World businesses and houses. Start with the beginner path and keep reading.";
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>' + esc(title) + '</title><meta name="description" content="' + esc(desc) + '"><link rel="canonical" href="' + SITE + '/blog.html"><meta name="theme-color" content="#1A0B0F"><link rel="icon" type="image/png" href="/icon-192.png"><link rel="manifest" href="/manifest.webmanifest"><meta property="og:type" content="website"><meta property="og:title" content="Wrestling Buzz Blog: guides and strategy"><meta property="og:description" content="' + esc(desc) + '"><meta property="og:url" content="' + SITE + '/blog.html"><meta property="og:image" content="' + SITE + '/icon-512.png"><meta name="twitter:card" content="summary">' + HEAD_FONTS + "</head>\n<body>\n" + NAV(true) +
    '\n<main class="shell">\n<section class="bh-hero"><h1>THE BUZZ <span>BLOG</span></h1><p>Plain guides to earn more BUZZ CASH, book better shows and build your life in Free World. New guides land here, so check back.</p></section>\n' +
    '<a class="resume" id="resume" href="#"><span class="ico" aria-hidden="true"></span><span class="tx"><small></small><b></b></span><span class="go">Resume</span></a>\n' +
    (feat ? '<a class="feat" href="/blog-' + esc(feat.slug) + '.html"><div class="stage" aria-hidden="true"><em>MAIN EVENT</em>' + esc(feat.icon) + '</div><div class="tx"><div class="meta" style="margin:0">' + TAG(feat) + "<span>" + feat.read_min + ' min read</span></div><h2>' + esc(fill(feat.title, launch)) + "</h2><p>" + esc(fill(feat.summary, launch)) + '</p><span class="btn">Read the guide</span></div></a>\n' : "") +
    '<div class="tools"><label class="sr" for="q" style="position:absolute;left:-9999px">Search the blog</label><input class="search" id="q" type="search" placeholder="Search guides, e.g. energy, house, PPV" autocomplete="off"><div class="chips" role="group" aria-label="Filter by topic"><button class="chip" type="button" data-cat="All" aria-pressed="true">All</button>' +
    cats.map((c) => '<button class="chip" type="button" data-cat="' + esc(c) + '" aria-pressed="false">' + esc(c) + "</button>").join("") +
    '<button class="chip" type="button" data-cat="Unread" aria-pressed="false">Unread</button><button class="chip" type="button" id="chip-saved" data-cat="Saved" aria-pressed="false" hidden>Saved</button></div></div>\n<p class="count" id="count" aria-live="polite"></p>\n' +
    '<div class="grid" id="all">' + posts.map((p) => cardHtml(p, launch, true)).join("") + "</div>\n" +
    '<div class="empty" id="empty"><p>No guides match that. Try a shorter word or clear the filters.</p><button class="btn ghost" id="reset" type="button">Show all guides</button></div>\n' +
    (path.length ? '<section class="path" aria-labelledby="ph"><h2 class="sec-h" id="ph">New here? Read in this order</h2><ol>' + path.map((p) => '<li><a href="/blog-' + esc(p.slug) + '.html">' + esc(fill(p.title, launch)) + "<small>" + p.read_min + " min read</small></a></li>").join("") + "</ol></section>\n" : "") +
    '<section class="join"><h2>Ready to put it to work?</h2><p>Reading is the warm-up. Run a show, collect your cash and see your name on the leaderboard.</p><a class="btn" href="/#promoter">Open Promoter Mode</a><a class="btn ghost" href="/#quiz">Play the quiz</a></section>\n</main>\n' +
    FOOTER + "\n" + TOTOP + '\n<script src="/site-sound.js"></script><script src="/blog.js"></script></body></html>\n';
}

function articlePage(post, list, launch) {
  const title = fill(post.title, launch), lead = fill(post.lead, launch), summary = fill(post.summary, launch);
  const url = SITE + "/blog-" + post.slug + ".html";
  const rel = (list || []).filter((p) => p.slug !== post.slug)
    .sort((a, b) => (b.category === post.category) - (a.category === post.category)).slice(0, 3);
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: title, description: summary,
    datePublished: String(post.published_on || post.updated_on).slice(0, 10), dateModified: String(post.updated_on).slice(0, 10), mainEntityOfPage: url,
    author: { "@type": "Organization", name: "Wrestling Buzz" },
    publisher: { "@type": "Organization", name: "Wrestling Buzz", logo: { "@type": "ImageObject", url: SITE + "/icon-512.png" } } };
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title) + ' | Wrestling Buzz</title><meta name="description" content="' + esc(summary) + '"><link rel="canonical" href="' + url + '"><meta name="theme-color" content="#1A0B0F"><link rel="icon" type="image/png" href="/icon-192.png"><link rel="manifest" href="/manifest.webmanifest"><meta property="og:type" content="article"><meta property="og:title" content="' + esc(title) + ' | Wrestling Buzz"><meta property="og:description" content="' + esc(summary) + '"><meta property="og:url" content="' + url + '"><meta property="og:image" content="' + SITE + '/icon-512.png"><meta name="twitter:card" content="summary">' + HEAD_FONTS +
    '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + "</script></head><body><div id=\"bar\"></div>" + NAV(false) +
    '<article><div class="crumbs"><a href="/">Home</a> › <a href="/blog.html">Blog</a> › ' + esc(post.category) + '</div><div class="meta">' + TAG(post) + "<span>" + post.read_min + " min read</span><span>Updated " + longDate(post.updated_on) + "</span></div><h1>" + esc(title) + '</h1><p class="lead">' + esc(lead) + '</p><details class="toc" id="toc" open><summary>In this guide</summary><ol id="toc-list"></ol></details>' +
    fill(post.body_html, launch) +
    '<div class="share"><a class="btn ghost" id="share-wa" href="#" target="_blank" rel="noopener">Share on WhatsApp</a><button class="btn ghost" id="share-copy" type="button">Copy link</button></div></article>' +
    (rel.length ? '<section class="related"><h2>Keep reading</h2><div class="grid">' + rel.map((p) => cardHtml(p, launch, false)).join("") + "</div></section>" : "") +
    FOOTER + TOTOP + '<script src="/blog.js"></script></body></html>\n';
}

function notFound() {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Guide not found | Wrestling Buzz</title><meta name="robots" content="noindex">' + HEAD_FONTS + "</head><body>" + NAV(false) +
    '<main class="shell"><section class="bh-hero"><h1>GUIDE <span>NOT FOUND</span></h1><p>That guide may have moved or is not published yet.</p><a class="btn" href="/blog.html">See all guides</a></section></main>' + FOOTER + "</body></html>";
}

module.exports = async (req, res) => {
  try {
    const slug = String((req.query && req.query.slug) || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
    const launch = await launchText();
    let html, status = 200;
    if (slug) {
      const post = await rpc("blog_public_get", { p_slug: slug });
      if (!post) { html = notFound(); status = 404; }
      else { const list = await rpc("blog_public_list", {}); html = articlePage(post, list, launch); }
    } else {
      html = indexPage(await rpc("blog_public_list", {}), launch);
    }
    res.statusCode = status;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", status === 200 ? "public, max-age=0, s-maxage=60, stale-while-revalidate=600" : "public, max-age=0, s-maxage=30");
    res.end(html);
  } catch (e) {
    res.statusCode = 502; res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end("<!doctype html><title>Blog is busy</title><p style='font-family:sans-serif;padding:24px'>The blog could not load. Please try again in a minute.</p>");
  }
};
