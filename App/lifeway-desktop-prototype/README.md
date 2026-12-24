# Lifeway Desktop App · Usability Prototype

Static HTML/CSS/JS. No build step, no backend. All data is fake and held in memory.

## Run locally
Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
# http://localhost:8000/        app
# http://localhost:8000/setup/  test setup links
```

## Host on GitHub Pages
1. Create a repo and push the contents of this folder to the root of `main`.
2. Repo **Settings → Pages → Build and deployment**: Source = *Deploy from a branch*, Branch = `main` / `(root)`.
3. App: `https://<user>.github.io/<repo>/`  ·  Setup page: `https://<user>.github.io/<repo>/setup/`

## Structure
```
index.html        app shell
css/app.css       styles + design tokens (from Figma variables)
js/data.js        fake study/session data + inline icons
js/app.js         state, rendering, simulated player, right pane
setup/index.html  researcher starting-state links + link builder
```

## Session list test variants
Copies of the base prototype for testing. They share `js/` and `css/` with the base and turn features on with `window.TEST` flags (the base sets none, so it's unchanged). Same URL parameters work.

```
test-session-list/shared.css     no size switcher + now-viewing dot styles (both versions)
test-session-list/v1/index.html  base session list + overlay video + no size switcher + now-viewing dot
test-session-list/v2/index.html  grouped session list (Group session / On your own · Workbook) + the same shared updates
test-session-list/v2/list.css    grouped list styles
```

Flags: `list: 'grouped'` · `floatVideo: true` (video floats over the page instead of moving to the top of the pane) · `nowDot: true` (pulsing on the playing video, steady on the item being viewed).

## Pane side test (left vs right)
Two pages built on Session list Version 3, identical except which side the tool pane is on. The bottom Next / Mark complete bar is hidden in both.

```
test-pane-side/pane-test.css     frozen copy of v3.css + stepbar hidden (both pages)
test-pane-side/right/index.html  pane on the right (Version 3 as is)
test-pane-side/left/index.html   the v2/ folder layout (left pane, breadcrumbs, docs beside the video, v2 detail page)
                                 with the same Version 3 tool pane; left/left.css keeps the pane's look matched to right/
```

Flags: `variant: 'pane-test'` (Version 3 features) · `noStepbar: true` · `paneLeft: true` (left page only: flips the drag direction, arrow keys and toggle tooltip).

## URL parameters
`item` (study|event|ebook) · `view` (detail|player|workbook|reader) · `pane` (open|closed) · `tab` (sessions|contents|notebook|resources) ·
`width` (compact|medium|wide, `normal` = medium, or an exact px value 280–720) · `session` (1–8 study, 1–11 event) · optional `t` (mm:ss watched) · optional `page` (eBook or workbook page) · `playing=1` · `docked=1` · `theater=1` · `pdf` (leader-guide, viewer-guide, devotional, memory-verse-cards, discussion-slides)

Researcher shortcut: **Shift+E** skips the video to 5 seconds before the end (Up next card).

## Fonts
Figma uses Sofia Pro (Adobe Fonts). The CSS lists `"Sofia Pro"` first and falls back to Figtree from Google Fonts.
To use the real font, add your Adobe Fonts kit `<link>` to `index.html`.
