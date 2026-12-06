# Vine 2015 interface for Trellis

An unofficial recreation of the 2014–2015 [Vine](https://en.wikipedia.org/wiki/Vine_(service)) web interface, built as a **skin** for an existing [Trellis](https://trellis.consciousb.one) instance — plus a **single self-contained HTML file** that shows the whole interface with the site's real posts, users and videos.

This is not a modern reinterpretation and not a rebuild of the backend. It restores the original Vine chrome — wordmark, icon font, colours, typography, spacing, navigation and page furniture — around markup the server already produces. Accounts, sessions, uploads, endpoints and every link, form `action` and querystring are untouched.

> **Unofficial fan project.** Not affiliated with, endorsed by, or supported by Vine, Twitter/X, or Trellis. See [Rights and disclaimer](#rights-and-disclaimer).

---

## Two ways to use it

### A. Single file — `vine.html`

One 1.6 MB file with everything inlined: stylesheet, Vine icon font, logo mask, chrome script, a custom video player, and nine views behind a hash router. It is built from real pages captured from the live site, so the feed, profiles and posts are genuine content.

```
open vine.html          # or drag it into a browser, or serve it with any static server
```

| Route | View |
| --- | --- |
| `#/feed` | Home feed (default) |
| `#/popular` | Popular |
| `#/search` | Explore / search results |
| `#/profile` | Profile with header band and post grid |
| `#/post` | Single post permalink with a working video |
| `#/download` | Downloads (iOS, Android, Windows) |
| `#/faq` | FAQ |
| `#/rules` | Rules |
| `#/apply` | Apply to Join |

The four content pages carry the original Vine pill tab strip, and are also reachable from the **•••** menu and the mobile drawer in the navbar's original order.

### B. Skin — `vine-theme/`

Drop the folder next to your Trellis `web/` directory and add two lines to the shared page header/footer. That is the whole installation; removing the two lines restores the old interface. Full steps, plus the table of original values each rule was derived from, are in [`vine-theme/INSTALL.md`](vine-theme/INSTALL.md).

```
public_html/
  web/              <- existing Trellis app
  vine-theme/
    vine.css        <- the skin (5 breakpoints)
    vine.js         <- header, drawer, menus, login popover, content tabs
    vine-player.css
    vine-player.js  <- custom video player
    fonts/vine_actions.ttf
    img/trellis_wordmark.png    <- header wordmark, transparent mask
    img/favicon.png            <- web icon (browser tab)
    img/apple-touch-icon.png
    img/favicon.ico
```

---

## Features

- **Original Vine chrome** — 40px fixed white header, centred wordmark, icon rail at 20%→100% opacity, `#00bf8f` green, 535px feed column, 270px sidebar, 38/26/24px round avatars.
- **Real icon font** — the original `vine_actions` glyphs for loop, like, revine, comment, search, feed, explore and popular.
- **Trellis branding** — the header wordmark is a white-on-transparent mask painted in the header colour (`img/trellis_wordmark.png`), and the Trellis app icon is used as the web icon (`img/favicon.png`, `apple-touch-icon.png`, `favicon.ico`).
- **Original type scale** — Helvetica Neue → Helvetica → Arial (the web fallback vine.co itself declared). Calibre is a commercial typeface and is not redistributed here.
- **Own video player** — `vine-player.js` replaces the native control bar with Vine-style play/pause, mute and progress behaviour, keeping autoplay/loop/muted semantics.
- **Desktop and mobile** — designed at 1920, 1600, 1440, 1366, 1280, 1024, 768, 390 and 375 widths; breakpoints at 1440+, 1024–1439, 768–1023, 480–767 and ≤479; no horizontal scrolling.
- **Real backend** — no demo data. The skin styles what the server sends; the single file uses captured markup from the live instance.

## Rebuilding `vine.html`

`build_vine_html.py` stitches the single file together from the theme plus a folder of pages saved from the live site:

```
_live/
  home_php, home_php_mode_popular, user_php_id_1,
  post_php_id_1652785593467277313, search_php_type_posts_q_vine,
  faq, download, apply, rules, post_1652785593467277313.mp4
```

```bash
python3 build_vine_html.py     # writes vine.html
```

`_live/` is scratch input and is not required to use the finished file. The script inlines CSS and JS, base64-embeds the permalink video, rewrites the four content pages to hash routes, keeps the application form pointing at the live `apply.php` (including its verification-picker script), and routes every `/web/` link over http.

## Known limitations

- **Login, settings, upload, notifications** views are not in the single file — they require the server's PHP output, which is not part of this repository. The skin, however, styles those pages when they are served by the app.
- **Videos and downloads are served over http** by the origin. Chrome upgrades downloads to the site's https endpoint and they complete (verified: iPA 5.3 MB, APK 19.4 MB, Windows ZIP 9.4 MB). Browsers that refuse insecure downloads instead of upgrading may need the files opened over http, or the links changed to https.
- The Downloads page's `.deb` link 404s on the origin itself — that is a dead link on the live site, reproduced as-is.
- Verified in Chromium only, at the widths listed above. Fullscreen entry and audio output could not be verified in the test environment.

## Rights and disclaimer

This is an unofficial, non-commercial recreation made for preservation and study. "Vine", its logo and its icon set belong to their respective owners; Trellis, its users and their videos belong to them. No licence is granted to redistribute that material — the CSS/JS here only restyles pages served by an instance you already have access to. If you publish this repository, consider keeping it private, and remove any content you do not have rights to.

Design references: archived vine.co (2014–2015), the Web Design Museum's iPhone captures, and Big Human's Vine case study.
