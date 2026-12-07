/* ==========================================================================
   VINE 2015 — interface recreation for Trellis
   Rebuilds the vine.co chrome (40px header, icon rail, search pill, account
   menu) around the *existing* Trellis pages, and enhances the server-rendered
   feed without replacing it. Every link, form and endpoint is the original:
   this file only adds markup, classes and playback behaviour.
   ========================================================================== */
(function () {
  "use strict";

  if (window.__vineThemeLoaded) return;
  window.__vineThemeLoaded = true;

  var page = (location.pathname.split("/").pop() || "home.php").toLowerCase();
  var params = new URLSearchParams(location.search);
  var mode = (params.get("mode") || "").toLowerCase();

  /* swap the page's web icon (favicon) for the Trellis app icon */
  (function installWebIcon() {
    var scripts = document.querySelectorAll('script[src*="vine-theme"]');
    var src = document.currentScript && document.currentScript.src;
    if (!src && scripts.length) src = scripts[scripts.length - 1].src;
    if (!src) return;
    var base = src.replace(/[^\/]*$/, "");
    [
      ["icon", "image/png", "img/favicon.png"],
      ["apple-touch-icon", "", "img/apple-touch-icon.png"]
    ].forEach(function (spec) {
      var link = document.createElement("link");
      link.rel = spec[0];
      if (spec[1]) link.type = spec[1];
      link.href = base + spec[2];
      document.head.appendChild(link);
    });
  })();

  var ICONS = {
    home: "v-i-feed",
    explore: "v-i-index",
    popular: "v-i-popular",
    search: "v-i-search",
    downloads: "v-i-apple",
    faq: "v-i-comment-stroked",
    rules: "v-i-list",
    apply: "v-i-plus",
    profile: "v-i-profile",
    menu: "v-i-menu",
    activity: "v-i-heart",
    settings: "v-i-settings",
    upload: "v-i-plus"
  };

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function icon(name) {
    return '<i class="' + (ICONS[name] || "v-i-dots") + '"></i>';
  }

  function absolute(href) {
    try { return new URL(href, location.href).href; } catch (e) { return href; }
  }

  /* ---------------------------------------------------------------------
     Collect the original navigation so nothing is invented or lost
     --------------------------------------------------------------------- */
  var navLinks = [];
  var nav = document.querySelector(".navbar .nav-collapse ul.nav, .navbar ul.nav");
  if (nav) {
    Array.prototype.forEach.call(nav.querySelectorAll("li > a"), function (a) {
      var label = (a.textContent || "").replace(/\s+/g, " ").trim();
      if (!label) return;
      navLinks.push({
        href: a.getAttribute("href") || "#",
        label: label,
        active: !!a.closest("li.active")
      });
    });
  }

  var loginForm = document.querySelector(".navbar form.navbar-form");
  var loggedIn = !loginForm;

  function findLink(re) {
    for (var i = 0; i < navLinks.length; i++) {
      if (re.test(navLinks[i].label)) return navLinks[i];
    }
    return null;
  }

  var homeLink = findLink(/^home/i) || { href: "home.php", label: "Homepage" };
  var exploreLink = findLink(/^(search|explore|discover)/i) || { href: "search.php", label: "Search" };
  var otherLinks = navLinks.filter(function (l) {
    return l !== homeLink && l !== exploreLink;
  });

  /* ---------------------------------------------------------------------
     Header
     --------------------------------------------------------------------- */
  var header = el("header", "vine-header");

  var rail = el("div", "v-rail");

  var menuBtn = el("button", "v-rail-btn v-menu-btn", icon("menu"));
  menuBtn.type = "button";
  menuBtn.setAttribute("aria-label", "Menu");
  rail.appendChild(menuBtn);

  function railLink(cls, href, label, iconClass, extra) {
    var a = el("a", cls + (extra ? " " + extra : ""), '<i class="' + iconClass + '"></i>');
    a.href = href;
    a.title = label;
    a.setAttribute("aria-label", label);
    return a;
  }

  var homeRail = railLink("v-feed v-desktop-only", homeLink.href, "Feed", "v-i-feed");
  var exploreRail = railLink("v-index v-desktop-only", exploreLink.href, "Explore", "v-i-index");
  var popularRail = railLink("v-popular v-desktop-only", "home.php?mode=popular", "Popular Now", "v-i-popular");
  rail.appendChild(homeRail);
  rail.appendChild(exploreRail);
  rail.appendChild(popularRail);

  var brand = el("a", "v-brand");
  brand.href = homeLink.href;
  brand.setAttribute("aria-label", "Vine");
  brand.title = "Vine";

  var searchWrap = el("div", "v-search");
  var searchForm = el("form");
  searchForm.method = "GET";
  searchForm.action = "search.php";
  var typeField = el("input", "v-skip");
  typeField.type = "hidden";
  typeField.name = "type";
  typeField.value = "posts";
  var searchInput = el("input", "v-skip");
  searchInput.type = "search";
  searchInput.name = "q";
  searchInput.placeholder = "Search Vine";
  searchInput.setAttribute("autocomplete", "off");
  var qNow = params.get("q");
  if (qNow) searchInput.value = qNow;
  var searchBtn = el("button", "v-search-btn", '<i class="v-i-search"></i>');
  searchBtn.type = "submit";
  searchBtn.setAttribute("aria-label", "Search");
  searchForm.appendChild(typeField);
  searchForm.appendChild(searchInput);
  searchForm.appendChild(searchBtn);
  searchWrap.appendChild(searchForm);

  var account = el("div", "v-account");

  /* avatar / profile of the signed-in user, when the page exposes one */
  var ownProfile = document.querySelector('.navbar a[href*="user.php?id="]');
  if (ownProfile) {
    var av = el("a", "v-account-profile");
    av.href = ownProfile.getAttribute("href");
    var avImg = document.querySelector(".navbar img");
    if (avImg && avImg.src) {
      var im = el("img", "v-avatar");
      im.src = avImg.src;
      im.alt = "";
      av.appendChild(im);
    } else {
      av.innerHTML = '<i class="v-i-profile"></i>';
    }
    account.appendChild(av);
  }

  if (!loggedIn) {
    var loginLink = el("a", "v-login-link", "Log in");
    loginLink.href = "#login";
    account.appendChild(loginLink);
  }

  var moreBtn = el("button", "v-more", '<i class="v-i-dots-v"></i>');
  moreBtn.type = "button";
  moreBtn.setAttribute("aria-label", "More");
  account.appendChild(moreBtn);

  header.appendChild(rail);
  header.appendChild(brand);
  header.appendChild(searchWrap);
  header.appendChild(account);

  /* ---------------------------------------------------------------------
     More-menu + login panel
     --------------------------------------------------------------------- */
  var menu = el("div", "vine-menu");
  otherLinks.forEach(function (l) {
    var a = el("a", "", icon(labelIcon(l.label)) + "<span>" + escapeHtml(l.label) + "</span>");
    a.href = l.href;
    menu.appendChild(a);
  });
  if (loggedIn) {
    var settings = el("a", "", icon("settings") + "<span>Settings</span>");
    settings.href = "settings.php";
    menu.appendChild(settings);
  }

  var loginPanel = null;
  if (loginForm) {
    loginPanel = el("div", "vine-login-panel");
    var lh = el("h5", "", "Log in to Vine");
    loginPanel.appendChild(lh);
    loginPanel.appendChild(loginForm);
    var hint = el("div", "v-hint", "");
    var apply = findLink(/apply|join|register|sign/i);
    hint.innerHTML = apply
      ? 'New here? <a href="' + escapeHtml(apply.href) + '">Apply to join</a>'
      : "New here? Create an account to start looping.";
    loginPanel.appendChild(hint);
  }

  function labelIcon(label) {
    var l = label.toLowerCase();
    if (/^(home|feed)/.test(l)) return "v-i-feed";
    if (/search|explore|discover/.test(l)) return "v-i-index";
    if (/apply|join|register|sign/.test(l)) return "v-i-plus";
    if (/download|app/.test(l)) return "v-i-apple";
    if (/faq|help/.test(l)) return "v-i-comment-stroked";
    if (/rule|policy/.test(l)) return "v-i-list";
    if (/popular|trend/.test(l)) return "v-i-popular";
    if (/profile|account/.test(l)) return "v-i-profile";
    if (/setting/.test(l)) return "v-i-settings";
    return "v-i-dots";
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* mobile drawer: same links, same login form */
  var drawer = el("div", "vine-drawer");
  var drawerHead = el("div", "v-drawer-head", "Vine");
  drawer.appendChild(drawerHead);
  drawer.appendChild(buildDrawerLink(homeLink.href, "Feed", "v-i-feed"));
  drawer.appendChild(buildDrawerLink(exploreLink.href, "Explore", "v-i-index"));
  drawer.appendChild(buildDrawerLink("home.php?mode=popular", "Popular Now", "v-i-popular"));
  navLinks.forEach(function (l) {
    if (l === homeLink) return;
    if (l.href === exploreLink.href) return;
    drawer.appendChild(buildDrawerLink(l.href, l.label, labelIcon(l.label)));
  });

  function buildDrawerLink(href, label, ic) {
    var a = el("a", "", '<i class="' + ic + '"></i><span>' + escapeHtml(label) + "</span>");
    a.href = href;
    return a;
  }

  document.body.appendChild(header);
  document.body.appendChild(menu);
  if (loginPanel) document.body.appendChild(loginPanel);
  document.body.appendChild(drawer);
  document.body.classList.add("vine-has-header");

  /* ---------------------------------------------------------------------
     Page classification + shell
     --------------------------------------------------------------------- */
  var mainContents = Array.prototype.slice.call(document.querySelectorAll(".container > .main-content"));
  var container = Array.prototype.slice.call(document.querySelectorAll(".container")).filter(function (c) {
    return !c.closest(".navbar") && (c.querySelector(".main-content") || c.querySelector("footer"));
  })[0];

  var shell = null;
  if (container) {
    shell = el("div", "vine-shell");
    var kids = Array.prototype.slice.call(container.childNodes);
    kids.forEach(function (kid) {
      if (kid.nodeType === 1 && (kid.tagName === "FOOTER" || kid.classList.contains("vine-shell"))) return;
      shell.appendChild(kid);
    });
    if (container.firstChild) container.insertBefore(shell, container.firstChild);
    else container.appendChild(shell);
  }

  var isPost = page === "post.php";
  var isProfile = page === "user.php" && params.get("id");
  var isListing = /^(home|search|tag|venue|channel|explore|trend|popular)\.php$/.test(page);
  var isHomeFeed = page === "home.php" && (mode === "" || mode === "yf");

  var isContent = /^(faq|download|apply|rules)\.php$/.test(page);

  if (isPost) document.body.classList.add("vine-post");
  if (isProfile) document.body.classList.add("vine-profile");
  if (isListing) document.body.classList.add("vine-listing");
  if (isHomeFeed) document.body.classList.add("vine-feed-list");
  if (isContent) document.body.classList.add("vine-content");

  /* active rail item */
  if (page === "search.php" || page === "tag.php" || page === "venue.php") {
    exploreRail.classList.add("is-active");
  } else if (page === "home.php" && (mode === "popular" || mode === "rising")) {
    popularRail.classList.add("is-active");
  } else if (page === "home.php" || page === "post.php") {
    homeRail.classList.add("is-active");
  }

  /* site tabs: Downloads / FAQ / Rules / Apply to Join, in navbar order */
  function tabKey(href) {
    var s = String(href || "");
    var m = s.match(/#\/([a-z]+)/) || s.match(/#?\/?([a-z]+)\.php/);
    return m ? m[1] : "";
  }

  if (isContent && shell) {
    var SITE_TABS = ["download", "faq", "rules", "apply"];
    var here = page.replace(/\.php$/, "");
    var tabs = el("ul", "nav nav-pills vine-tabs");
    otherLinks.forEach(function (l) {
      var key = tabKey(l.href);
      if (SITE_TABS.indexOf(key) === -1) return;
      var li = el("li", key === here ? "active" : "");
      var a = el("a", "", escapeHtml(l.label));
      a.href = l.href;
      if (key === here) a.setAttribute("aria-current", "page");
      li.appendChild(a);
      tabs.appendChild(li);
    });
    if (tabs.children.length) shell.insertBefore(tabs, shell.firstChild);
  }

  /* ---------------------------------------------------------------------
     Profile header (avatar, name, bio, counts) from the existing markup
     --------------------------------------------------------------------- */
  if (isProfile && mainContents.length) {
    var head = mainContents[0];
    head.classList.add("vine-profile-head");

    var cover = document.createElement("div");
    cover.className = "v-cover";
    var avatarImg = head.querySelector("img");
    if (avatarImg && avatarImg.getAttribute("src")) {
      cover.style.backgroundImage = 'url("' + avatarImg.getAttribute("src") + '")';
    }
    head.insertBefore(cover, head.firstChild);

    mainContents.slice(1).forEach(function (m) { m.classList.add("vine-profile-body"); });
  }

  /* ---------------------------------------------------------------------
     Feed tiles: loop badge, play affordance, inline playback
     --------------------------------------------------------------------- */
  var videoCache = {};

  function videoFor(href) {
    if (videoCache[href]) return Promise.resolve(videoCache[href]);
    return fetch(href, { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (html) {
        var m = html.match(/<source[^>]+src=["']([^"']+\.(?:mp4|webm)[^"']*)["']/i);
        var src = m ? m[1] : null;
        videoCache[href] = src;
        return src;
      })
      .catch(function () { return null; });
  }

  Array.prototype.forEach.call(document.querySelectorAll("ul.thumbnails > li"), function (li) {
    li.classList.add("v-tile");

    var anchor = li.querySelector("a.thumbnail");
    if (!anchor) return;

    /* loop badge from the original stats row */
    var loopSpan = li.querySelector('span[title="Loops"], span[title="Loop"], span[title="loops"]');
    if (loopSpan) {
      var badge = el("span", "v-tile-loops", '<i class="v-i-loops"></i>' + escapeHtml(loopSpan.textContent.trim()));
      anchor.appendChild(badge);
    }

    anchor.appendChild(el("span", "v-tile-play", ""));

    if (isHomeFeed) return; /* timeline cards use native play */

    var hoverTimer = null;
    var playing = null;

    li.addEventListener("mouseenter", function () {
      if (window.matchMedia("(hover: none)").matches) return;
      hoverTimer = setTimeout(function () {
        videoFor(anchor.getAttribute("href")).then(function (src) {
          if (!src || !li.matches(":hover")) return;
          playing = el("video", "v-tile-video");
          playing.muted = true;
          playing.loop = true;
          playing.playsInline = true;
          playing.setAttribute("playsinline", "");
          playing.setAttribute("muted", "");
          playing.src = src;
          anchor.appendChild(playing);
          var p = playing.play();
          if (p && p.catch) p.catch(function () {});
          requestAnimationFrame(function () { playing.classList.add("is-playing"); });
        });
      }, 220);
    });

    li.addEventListener("mouseleave", function () {
      clearTimeout(hoverTimer);
      if (playing) {
        playing.pause();
        if (playing.parentNode) playing.parentNode.removeChild(playing);
        playing = null;
      }
    });
  });

  /* ---------------------------------------------------------------------
     Search pages: give the legacy inline form the Vine treatment
     --------------------------------------------------------------------- */
  var inlineSearch = document.querySelector(".main-content form.form-inline");
  if (inlineSearch) inlineSearch.classList.add("vine-search-form");

  /* ---------------------------------------------------------------------
     Mobile behaviours
     --------------------------------------------------------------------- */
  var mobileQuery = window.matchMedia("(max-width: 767px)");

  function syncViewport() {
    var mobile = mobileQuery.matches;
    document.body.classList.toggle("vine-mobile", mobile);
    if (loginPanel) {
      if (mobile && loginPanel.parentNode !== drawer) {
        drawer.appendChild(loginPanel);
      } else if (!mobile && loginPanel.parentNode === drawer) {
        document.body.appendChild(loginPanel);
      }
    }
  }
  syncViewport();
  if (mobileQuery.addEventListener) mobileQuery.addEventListener("change", syncViewport);
  else if (mobileQuery.addListener) mobileQuery.addListener(syncViewport);

  menuBtn.onclick = function () {
    drawer.classList.add("is-open");
  };
  drawer.addEventListener("click", function (e) {
    if (e.target === drawer || e.target === drawerHead) drawer.classList.remove("is-open");
    var a = e.target.closest("a");
    if (a) drawer.classList.remove("is-open");
  });

  function closeAll(except) {
    [menu, loginPanel, drawer].forEach(function (n) {
      if (n && n !== except) n.classList.remove("is-open");
    });
  }

  moreBtn.onclick = function (e) {
    e.stopPropagation();
    var open = menu.classList.contains("is-open");
    closeAll();
    if (!open) menu.classList.add("is-open");
  };

  if (loginPanel) {
    var trigger = account.querySelector(".v-login-link");
    if (trigger) {
      trigger.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        var open = loginPanel.classList.contains("is-open");
        closeAll();
        if (!open) {
          loginPanel.classList.add("is-open");
          var first = loginPanel.querySelector("input");
          if (first && !mobileQuery.matches) first.focus();
        }
      };
    }
  }

  document.addEventListener("click", function (e) {
    if (e.target.closest(".vine-header, .vine-menu, .vine-login-panel, .vine-drawer")) return;
    closeAll();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeAll();
  });

  /* mobile search: icon expands to the pill */
  searchBtn.addEventListener("click", function (e) {
    if (mobileQuery.matches && !searchWrap.classList.contains("is-open")) {
      e.preventDefault();
      searchWrap.classList.add("is-open");
      searchInput.focus();
    }
  });

  syncViewport();
})();
