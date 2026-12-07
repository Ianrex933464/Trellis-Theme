# Vine 2015 interface for Trellis

A skin, not a rewrite. It restyles the pages Trellis already renders and adds the
vine.co chrome around them. Nothing in the PHP, the database, accounts, sessions,
uploads or endpoints is modified or duplicated — every link, form, `action` and
querystring is the one your server already produced.

## Install

1. Upload the `vine-theme/` folder next to `web/`, so it sits at
   `/vine-theme/` (fonts and the logo mask resolve relative to `vine.css`):

   ```
   public_html/
     web/            <- existing Trellis app
     vine-theme/
       vine.css
       vine.js
       vine-player.css
       vine-player.js
       fonts/vine_actions.ttf
       img/trellis_wordmark.png     <- header wordmark (transparent mask)
       img/favicon.png              <- web icon (browser tab)
       img/apple-touch-icon.png
       img/favicon.ico
   ```

2. Add two lines to the shared page header (the file that prints
   `<!DOCTYPE html>` … `</head>`), immediately before `</head>`:

   ```html
   <link rel="stylesheet" href="../vine-theme/vine.css">
   ```

   and, immediately before `</body>`:

   ```html
   <script src="../vine-theme/vine.js" defer></script>
   ```

   If your header/footer are printed from one include (the Bootstrap navbar
   block repeats on every page, so it almost certainly is), these two lines are
   the whole change.

`vine.js` also swaps the page's web icon (favicon) for `img/favicon.png` and
adds the Apple touch icon, resolving both from the script's own path — no extra
header edit is needed for those.

That is the entire installation. Remove the two lines to go back to the old
interface; the files can stay.

## What it recreates

| Original Vine element | Source of the values |
| --- | --- |
| Green `#00bf8f`, hover `#00d9a3` | original `vine-ember.css` |
| Ink `#464646`, muted `#9b9b9b`, hairline `#e4e4e4`, canvas `#f6f5f6` | original `vine-ember.css` |
| 40px fixed white header, wordmark centred, icon rail at 20px, icons at 30% opacity rising to 100% | `header`, `header .nav-buttons` rules |
| Search pill: 170px, `#e4e4e4`, 14px radius, 12px/.029em text | `.global-search .search input` |
| Feed column 535px, sidebar 270px | `.timeline`, `.sidebar-container` |
| Post actions: 21px icons, 20px gaps, counts in 12px `.029em` | `.post-actions` |
| Avatars 38 / 26 / 24px, fully round | `.avatar`, `.user-info-new` |
| Profile header 218px colour band, circular avatar, tabbed grid | `.timeline-header` |
| Action icons | the original `vine_actions` icon font |
| Header wordmark | `img/trellis_wordmark.png`, a white-on-transparent mask painted in the header colour |
| Mobile: 45px green header, 23px menu/search icons, slide-in drawer | `#outer-wrapper.mobile header` |

Typography is Helvetica Neue → Helvetica → Arial (the web fallback vine.co itself
declared); Calibre is a commercial typeface and is not redistributed here.

## Behaviour

* Header rail — Feed, Explore, Popular Now; the rest of your original nav moves
  into the "…" menu, so no page becomes unreachable.
* Search — submits the same `search.php?type=posts&q=` request.
* Login — the existing `<form action="account.php">` is *moved*, never rebuilt,
  so POST fields, CSRF/redirect values and error handling stay untouched.
* Grid tiles — hover shows the loop count and the play affordance; hovering
  fetches the post once and plays its real `source src` muted, the way vine.co
  grids did. No video URL is invented.
* Permalinks — square video, author row, real like/revine/comment buttons and
  comments restyled in place.
* Profiles — avatar, name, bio, counts and follow button become the green
  218px header; the post grid follows underneath.
* Breakpoints — exactly the five requested: `min-width:1440px`,
  `1024–1439px`, `768–1023px`, `480–767px`, `max-width:479px`.

## Notes / limits

* `explore.php`, `activity.php`, `channels.php`, `settings.php` and
  `followers.php` do not exist on the server today (they return 404), so the skin
  cannot style pages that are not rendered. Explore maps to `search.php`,
  followers/following are the existing modals on the profile page.
* Pages behind the login (`upload.php` redirects, settings, notifications) could
  not be inspected anonymously; the skin styles them from the same tokens but
  their exact markup was not verified.
* Anywhere the site prints an inline `style="..."` (Trellis does on thumbnails
  and avatars) the skin overrides it with `!important`; nothing is edited in the
  database or templates.
