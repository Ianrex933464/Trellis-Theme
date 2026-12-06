#!/usr/bin/env python3
"""Build vine.html - a single, self-contained HTML file of the Vine 2015 skin.

It takes the live Trellis pages (already downloaded into ./_live), keeps their
real markup (posts, users, videos, navigation), inlines the Vine stylesheet,
icon font and chrome script, and adds a tiny hash router so Feed, Popular,
Explore/Search, Profile and Post can be opened from one file.
"""
import base64
import pathlib
import re
import subprocess
from urllib.parse import quote

ROOT = pathlib.Path(__file__).resolve().parent
LIVE = ROOT / "_live"
THEME = ROOT / "vine-theme"
SITE = "http://trellis.consciousb.one/web/"
MEDIA = "http://trellis.consciousb.one/dynamic/"
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")


def read(p):
    return (LIVE / p).read_text(encoding="utf-8", errors="replace")


def body_of(html):
    i = html.lower().find("<body")
    i = html.find(">", i) + 1
    j = html.lower().rfind("</body>")
    return html[i:j]


def strip_scripts(s, keep_inline=False):
    """Drop the site's scripts; pages that need their own inline behaviour
    (the application form's verification picker) can keep it."""
    def repl(m):
        tag = m.group(0)
        attrs = m.group(1) or ""
        if keep_inline and "src=" not in attrs and "__CF$cv$params" not in tag:
            return tag
        return ""
    s = re.sub(r"<script\b([^>]*)>.*?</script>", repl, s, flags=re.S | re.I)
    s = re.sub(r"<noscript\b[^>]*>.*?</noscript>", "", s, flags=re.S | re.I)
    return s


def trim_spam(s):
    # one Bee-Movie comment is 11 MB of the same letter; scripts and styles
    # are code, not text, so they are never trimmed
    parts = re.split(r"(<(?:script|style)\b[^>]*>.*?</(?:script|style)>)", s,
                     flags=re.S | re.I)
    for i, part in enumerate(parts):
        if i % 2:
            continue
        part = re.sub(r"([A-Za-z0-9])\1{199,}",
                      lambda m: m.group(1) * 200 + "\u2026", part)
        parts[i] = re.sub(r">([^<>]{1200,})<",
                          lambda m: ">" + m.group(1)[:1200] + "\u2026<", part)
    return "".join(parts)


def relink(s):
    def repl(m):
        attr, url = m.group(1), m.group(2)
        if url.startswith("#") or url.startswith("/") or re.match(r"^(https?:)?//", url):
            return m.group(0)
        if re.match(r"home\.php", url):
            if re.search(r"mode=(popular|rising|recent)", url):
                return '%s="#/popular"' % attr
            return '%s="#/feed"' % attr
        if re.match(r"user\.php", url):
            return '%s="#/profile"' % attr
        if re.match(r"post\.php", url):
            return '%s="#/post"' % attr
        if re.match(r"search\.php", url):
            return '%s="#/search"' % attr
        if re.match(r"faq\.php", url):
            return '%s="#/faq"' % attr
        if re.match(r"download\.php", url):
            return '%s="#/download"' % attr
        if re.match(r"apply\.php", url):
            return '%s="#/apply"' % attr
        if re.match(r"rules\.php", url):
            return '%s="#/rules"' % attr
        return '%s="%s%s"' % (attr, SITE, url)
    return re.sub(r'\b(href|action)=["\']([^"\']+)["\']', repl, s)


VIDEOS = {}


def has_video(pid):
    if pid in VIDEOS:
        return VIDEOS[pid]
    url = MEDIA + "videos/" + pid + ".mp4"
    try:
        code = subprocess.run(
            ["curl", "-s", "-I", "-o", "/dev/null", "-w", "%{http_code}", "-A", UA,
             url], capture_output=True, text=True, timeout=25
        ).stdout.strip()
    except Exception:
        code = "000"
    VIDEOS[pid] = code in ("200", "206")
    return VIDEOS[pid]


def add_video_attrs(s):
    def repl(m):
        head, pid = m.group(1), m.group(2)
        if not has_video(pid):
            return m.group(0)
        return '%s data-video="%svideos/%s.mp4"' % (head, MEDIA, pid)
    return re.sub(r'(<a class="thumbnail" href="post\.php\?id=(\d+)")', repl, s)


POST_VIDEO_ID = "1652785593467277313"


def post_video_data_uri():
    """The permalink video is embedded so it plays from disk and over https."""
    cache = LIVE / ("post_%s.mp4" % POST_VIDEO_ID)
    if not cache.exists():
        subprocess.run(
            ["curl", "-s", "-A", UA, "-o", str(cache),
             MEDIA + "videos/%s.mp4" % POST_VIDEO_ID],
            check=True, timeout=120,
        )
    return "data:video/mp4;base64," + base64.b64encode(cache.read_bytes()).decode()


def secure_media(s):
    """Thumbnails/avatars exist over https; videos, pages and downloads under
    /web/ only answer over http (https returns a 403)."""
    s = s.replace("http://trellis.consciousb.one/", "https://trellis.consciousb.one/")
    s = s.replace("https://trellis.consciousb.one/web/",
                  "http://trellis.consciousb.one/web/")
    s = s.replace("http://trls.uk/", "https://trls.uk/")
    s = s.replace("https://trellis.consciousb.one/dynamic/videos/",
                  "http://trellis.consciousb.one/dynamic/videos/")
    return s


def clean(s, keep_inline_scripts=False):
    s = strip_scripts(s, keep_inline_scripts)
    s = trim_spam(s)
    s = add_video_attrs(s)
    s = relink(s)
    s = secure_media(s)
    return s


def absolutize(s):
    """The download page links to files by relative path; the single file is
    not served from /web/, so point every one of them at the real site."""
    def repl(m):
        attr, url = m.group(1), m.group(2).strip()
        if not url or url.startswith("#") or url.startswith("//"):
            return m.group(0)
        if re.match(r"^[a-z][a-z0-9+.\-]*:", url, re.I):
            return m.group(0)
        # /web/ pages and files answer over http only (https gives a 403)
        if url.startswith("/web/"):
            url = url[len("/web/"):]
            base = "http://trellis.consciousb.one/web/"
        elif url.startswith("/"):
            return '%s="http://trellis.consciousb.one%s"' % (attr, url)
        else:
            base = "http://trellis.consciousb.one/web/"
        return '%s="%s%s"' % (attr, base, quote(url, safe="/:@?&=#%+,;!$'()*[]~"))
    return re.sub(r'\b(href|src)=["\']([^"\']+)["\']', repl, s)


APPLY_URL = "http://trellis.consciousb.one/web/apply.php"


def live_apply(markup):
    """The application form posts to itself; on a static file that would be a
    dead end, so send it to the real endpoint instead."""
    markup = re.sub(r"<form(?![^>]*\baction=)",
                    '<form action="%s"' % APPLY_URL, markup)
    # run the verification picker on every render, not on DOMContentLoaded
    markup = markup.replace(
        "document.addEventListener('DOMContentLoaded', function () {",
        "(function () {", 1)
    markup = markup.replace("});\n</script>", "})();\n</script>", 1)
    return markup


def head_style():
    css = []
    css.append(read("bootstrap.min.css"))
    css.append(read("bootstrap-responsive.min.css"))
    page_css = re.search(r"<style>(.*?)</style>", read("home_php_mode_popular"), re.S)
    if page_css:
        css.append(page_css.group(1))
    vine = (THEME / "vine.css").read_text(encoding="utf-8")
    font = base64.b64encode((THEME / "fonts" / "vine_actions.ttf").read_bytes()).decode()
    vine = vine.replace(
        'url("fonts/vine_actions.ttf") format("truetype")',
        'url("data:font/ttf;base64,%s") format("truetype")' % font,
    )
    mark = base64.b64encode((THEME / "img" / "trellis_wordmark.png").read_bytes()).decode()
    vine = vine.replace(
        'url("img/trellis_wordmark.png")',
        'url("data:image/png;base64,%s")' % mark,
    )
    css.append(vine)
    css.append((THEME / "vine-player.css").read_text(encoding="utf-8"))
    return "\n".join(css)


def head_icons():
    """The Trellis app icon, inlined as the page's web icon."""
    out = []
    for rel, name, typ in (
        ("icon", "favicon.png", "image/png"),
        ("apple-touch-icon", "apple-touch-icon.png", ""),
    ):
        data = base64.b64encode((THEME / "img" / name).read_bytes()).decode()
        t = ' type="%s"' % typ if typ else ""
        out.append('<link rel="%s"%s href="data:image/png;base64,%s">' % (rel, t, data))
    return "\n".join(out)


def app_css():
    return """
/* --- single-file shell ------------------------------------------------ */
html, body { min-height: 100%; }
#app { display: block; }
.vine-view-enter { animation: vine-fade .18s ease both; }
@keyframes vine-fade { from { opacity: 0 } to { opacity: 1 } }
@media (prefers-reduced-motion: reduce) { .vine-view-enter { animation: none } }
"""


APP_JS = r"""
/* ---------------------------------------------------------------------
   Single-file router: Feed / Popular / Search / Profile / Post
   --------------------------------------------------------------------- */
(function () {
  "use strict";

  var ROUTES = {
    feed:     { page: "home.php", mode: "",        query: "",   title: "Home" },
    popular:  { page: "home.php", mode: "popular", query: "",   title: "Popular" },
    search:   { page: "search.php", mode: "",      query: "",   title: "Search" },
    profile:  { page: "user.php", mode: "",        query: "id=1", title: "Profile" },
    post:     { page: "post.php", mode: "",        query: "",   title: "Post" },
    faq:      { page: "faq.php", mode: "",         query: "",   title: "FAQ" },
    download: { page: "download.php", mode: "",    query: "",   title: "Downloads" },
    apply:    { page: "apply.php", mode: "",       query: "",   title: "Apply to Join" },
    rules:    { page: "rules.php", mode: "",       query: "",   title: "Rules" }
  };

  var app = document.getElementById("app");
  var current = null;

  function cleanup() {
    Array.prototype.forEach.call(
      document.querySelectorAll(".vine-header, .vine-menu, .vine-login-panel, .vine-drawer"),
      function (n) { n.parentNode && n.parentNode.removeChild(n); }
    );
    document.body.className = "";
  }

  function render(name) {
    var route = ROUTES[name] || ROUTES.feed;
    var tpl = document.getElementById("tpl-" + name);
    if (!tpl) return;
    cleanup();
    app.innerHTML = tpl.innerHTML;
    /* scripts inside a template are inert once injected; re-create them so
       page behaviour (the application form's verification picker) runs */
    Array.prototype.forEach.call(app.querySelectorAll("script"), function (old) {
      var s = document.createElement("script");
      s.textContent = old.textContent;
      old.parentNode.replaceChild(s, old);
    });
    app.classList.remove("vine-view-enter");
    void app.offsetWidth;
    app.classList.add("vine-view-enter");
    document.title = route.title + " \u00b7 Vine";
    current = name;
    window.applyVine({ page: route.page, mode: route.mode, query: route.query });
    if (window.vinePlayer) window.vinePlayer.enhance(app);
    if (location.hash !== "#/" + name) {
      history.replaceState(null, "", "#/" + name);
    }
    window.scrollTo(0, 0);
  }

  function routeFromHash() {
    var h = (location.hash || "").replace(/^#\/?/, "").split("?")[0];
    return ROUTES[h] ? h : "feed";
  }

  window.addEventListener("hashchange", function () {
    var name = routeFromHash();
    if (name !== current) render(name);
  });

  /* the search field works: it filters nothing locally, it opens the
     search view, which is the page the real form posts to */
  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (!form || !form.getAttribute) return;
    if ((form.getAttribute("action") || "").indexOf("#/search") === 0) {
      e.preventDefault();
      var q = form.querySelector('input[name="q"]');
      try { sessionStorage.setItem("vine:q", (q && q.value) || ""); } catch (err) {}
      if (current === "search") {
        var local = document.querySelector(".vine-search-form input[name='q']");
        if (local && q) local.value = q.value;
        window.applyVine({ page: "search.php", mode: "", query: "" });
      } else {
        render("search");
      }
    }
  }, true);

  function boot() {
    render(routeFromHash());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
"""


def theme_js():
    js = (THEME / "vine.js").read_text(encoding="utf-8")
    old_head = '''(function () {
  "use strict";

  if (window.__vineThemeLoaded) return;
  window.__vineThemeLoaded = true;

  var page = (location.pathname.split("/").pop() || "home.php").toLowerCase();
  var params = new URLSearchParams(location.search);
  var mode = (params.get("mode") || "").toLowerCase();'''
    new_head = '''window.applyVine = function (ctx) {
  "use strict";

  var page = (ctx && ctx.page) || "home.php";
  var params = new URLSearchParams((ctx && ctx.query) || "");
  var mode = ((ctx && ctx.mode) || "").toLowerCase();'''
    assert old_head in js, "vine.js head changed"
    js = js.replace(old_head, new_head)

    old_tail = "\n  syncViewport();\n})();"
    assert old_tail in js, "vine.js tail changed"
    js = js.replace(old_tail, "\n  syncViewport();\n};")

    # the rail/drawer links point at the single-file routes
    js = js.replace('"home.php?mode=popular"', '"#/popular"')

    # hover previews come from the data-video attribute (no page fetch needed)
    js = js.replace(
        '  function videoFor(href) {\n',
        '  function videoFor(href, tile) {\n'
        '    if (tile && tile.getAttribute("data-video")) '
        'return Promise.resolve(tile.getAttribute("data-video"));\n'
    )
    js = js.replace(
        'videoFor(anchor.getAttribute("href")).then',
        'videoFor(anchor.getAttribute("href"), anchor).then'
    )

    # close menus by querying the live DOM, so re-rendering never leaves a
    # stale closure in charge
    old_close = '''  function closeAll(except) {
    [menu, loginPanel, drawer].forEach(function (n) {
      if (n && n !== except) n.classList.remove("is-open");
    });
  }'''
    new_close = '''  function closeAll(except) {
    Array.prototype.forEach.call(
      document.querySelectorAll(".vine-menu.is-open, .vine-login-panel.is-open, .vine-drawer.is-open"),
      function (n) { if (n !== except) n.classList.remove("is-open"); }
    );
  }'''
    assert old_close in js, "closeAll changed"
    js = js.replace(old_close, new_close)

    # document listeners must only be attached once
    js = js.replace(
        '  document.addEventListener("click", function (e) {',
        '  if (!window.__vineDocBound) {\n  window.__vineDocBound = true;\n  document.addEventListener("click", function (e) {'
    )
    js = js.replace(
        '''  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeAll();
  });''',
        '''  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeAll();
  });
  }'''
    )
    return js


def main():
    pages = {
        "feed": "home_php",
        "popular": "home_php_mode_popular",
        "profile": "user_php_id_1",
        "post": "post_php_id_1652785593467277313",
        "search": "search_php_type_posts_q_vine",
        "faq": "faq",
        "download": "download",
        "apply": "apply",
        "rules": "rules",
    }
    templates = []
    for name, f in pages.items():
        markup = clean(body_of(read(f)), keep_inline_scripts=(name == "apply"))
        if name == "download":
            markup = absolutize(markup)
        if name == "apply":
            markup = live_apply(markup)
        if name == "post":
            # hand the permalink video to our own player chrome, not the
            # browser's native control bar
            markup = re.sub(
                r'<video\s+controls\s+loop\s+playsinline',
                '<video data-v-player muted loop playsinline preload="metadata"',
                markup,
            )
            data_uri = post_video_data_uri()
            markup = re.sub(
                r'(<source src=")https?://[^"]+/videos/%s\.mp4(")' % POST_VIDEO_ID,
                lambda m: m.group(1) + data_uri + m.group(2),
                markup,
            )
        templates.append(
            '<template id="tpl-%s">\n%s\n</template>' % (name, markup)
        )

    html = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Home &middot; Vine</title>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="description" content="Vine - the 6 second looping video app.">
<style>
%s
</style>
%s
</head>
<body>
<div id="app"></div>
%s
<script>
%s
</script>
<script>
%s
</script>
<script>
%s
</script>
</body>
</html>
""" % (
        head_style() + app_css(),
        head_icons(),
        "\n".join(templates),
        theme_js(),
        (THEME / "vine-player.js").read_text(encoding="utf-8"),
        APP_JS,
    )

    (ROOT / "vine.html").write_text(html, encoding="utf-8")
    kb = len(html.encode()) / 1024
    print("wrote vine.html  %.0f KB  (%d views)" % (kb, len(templates)))
    print("videos found:", sorted(k for k, v in VIDEOS.items() if v))


if __name__ == "__main__":
    main()
