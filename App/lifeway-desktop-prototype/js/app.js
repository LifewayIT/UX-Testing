(function () {
  'use strict';

  const ITEMS = window.DATA.items;
  const V2 = window.LAYOUT === 'v2'; // alternate layout: sessions pane on the left, documents beside the video on the right
  // Test variants (test-session-list/*): opt-in flags set by the page; the base prototype sets none of these
  const TEST = window.TEST || {};
  const GROUPED = V2 || TEST.list === 'grouped';   // session list: Group session / On your own · Workbook (no session thumbnails)
  const FLOAT_VIDEO = V2 || !!TEST.floatVideo;     // video floats over the main view instead of moving to the top of the pane
  const V3 = TEST.variant === 'v3' || TEST.variant === 'pane-test'; // test-session-list/v3 (+ test-pane-side, built on it)
  const PANE_LEFT = V2 || !!TEST.paneLeft;          // tool pane + icon strip on the left of the main view
  const NO_STEPBAR = !!TEST.noStepbar;              // hide the bottom "Mark complete / Next" bar
  const DQ_SIDE = !!TEST.dqSide;                    // Discussion questions always open in a side pane, never the main view
  const isDQ = (t) => /^Discussion questions/.test(t || '');
  const NOW_DOT = !!TEST.nowDot;                  // dot on every list item: pulsing on the playing video, steady on the item being viewed
  const I = window.ICONS;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const IS_MAC = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
  const SHORTCUT = IS_MAC ? '⌘\\' : 'Ctrl+\\';

  /* Pane size ranges (content width, excluding the 56px icon strip) */
  const RANGES = {
    compact: { min: 280, max: 319, def: 280, label: 'Compact', icon: 'sizeCompact' },
    medium:  { min: 320, max: 480, def: 360, label: 'Medium',  icon: 'sizeNormal' },
    wide:    { min: 481, max: 720, def: 640, label: 'Wide',    icon: 'sizeWide' }
  };
  const PANE_MIN = 280, PANE_MAX = 720, SMALL_WINDOW = 1250;
  const rangeOf = (w) => (w < 320 ? 'compact' : w <= 480 ? 'medium' : 'wide');
  const isSmall = () => (window.__PREVIEW_W || window.innerWidth) < SMALL_WINDOW; // __PREVIEW_W: scaled preview build only
  // Very narrow windows (< 900px) cap the pane at 320 so the main view keeps room; under 1250px Wide is unavailable
  const winW = () => window.__PREVIEW_W || window.innerWidth;
  const maxW = () => (winW() < 900 ? 320 : isSmall() ? 480 : PANE_MAX);
  const clampW = (w) => Math.round(Math.min(maxW(), Math.max(PANE_MIN, w)));

  const TABS = {
    sessions:  { label: 'Sessions',  icon: 'sessions' },
    notebook:  { label: 'Notebook',  icon: 'notebook' },
    resources: { label: 'Resources', icon: 'resources' }
  };
  const NAV = [
    { id: 'all', label: 'Home', icon: 'home', view: 'home' },
    { id: 'studies', label: 'Studies', icon: 'studies', view: 'studies' },
    { id: 'books', label: 'Books', icon: 'books', view: 'books' },
    { id: 'plans', label: 'Plans', icon: 'plans' },
    { id: 'events', label: 'Events', icon: 'events', view: 'events' },
    { id: 'downloads', label: 'Downloads', icon: 'downloads' }
  ];
  const TYPE_META = {
    highlight: { label: 'Highlight', plural: 'Highlights', icon: 'highlighter' },
    note:      { label: 'Note',      plural: 'Notes',      icon: 'pen' },
    bookmark:  { label: 'Bookmark',  plural: 'Bookmarks',  icon: 'bookmark' },
    response:  { label: 'Response',  plural: 'Responses',  icon: 'bubble' },
    markup:    { label: 'Markup',    plural: 'Markups',    icon: 'squiggle' }
  };
  const COLORS = {
    yellow: { bg: 'rgba(253,181,40,.32)',  solid: '#fdb528' },
    blue:   { bg: 'rgba(124,196,245,.32)', solid: '#7cc4f5' },
    green:  { bg: 'rgba(143,209,158,.32)', solid: '#8fd19e' },
    pink:   { bg: 'rgba(242,154,160,.32)', solid: '#f29aa0' }
  };
  const PDF_IDS = { 'viewer-guide': 0, 'leader-guide': 1, devotional: 2, 'memory-verse-cards': 3, 'discussion-slides': 4 };
  const SPEEDS = [1, 1.25, 1.5, 2, 0.75];
  const DL_TOAST = 'Saved to your Downloads folder';
  const STORE_TOAST = 'This would open the Lifeway store in your browser.';
  const UPNEXT_SECS = 10;

  /* ---------- State from URL ---------- */
  const params = new URLSearchParams(window.__PREVIEW_PARAMS || location.search);
  const pick = (k, allowed, def) => (allowed.includes(params.get(k)) ? params.get(k) : def);
  const parseTime = (v) => {
    if (v == null || v === '') return null;
    if (/^\d+$/.test(v)) return parseInt(v, 10);
    const m = /^(\d+):(\d{1,2})$/.exec(v);
    return m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : null;
  };
  const tabParam = params.get('tab') === 'contents' ? 'sessions' : params.get('tab');
  const parseWidth = (v) => {
    if (v === 'normal' || v === 'medium') return RANGES.medium.def;
    if (v === 'compact') return RANGES.compact.def;
    if (v === 'wide') return RANGES.wide.def;
    if (/^\d+$/.test(v || '')) return parseInt(v, 10);
    return RANGES.medium.def;
  };

  const state = {
    item: pick('item', Object.keys(ITEMS), 'study'),
    view: pick('view', ['detail', 'player', 'workbook', 'reader', 'home', 'books', 'studies', 'events'].concat(window.TEST && params.get('doc') ? ['pdf'] : []), 'detail'),
    lib: { filter: 'all', sort: 'recent', hide: { books: true, studies: true } }, // store suggestions start hidden // All items / Books pages
    paneOpen: pick('pane', ['open', 'closed'], 'open') === 'open',
    tab: Object.keys(TABS).includes(tabParam) ? tabParam : 'sessions',
    paneW: parseWidth(params.get('width')),
    playing: false, speed: 1, cc: false, ended: false,
    mediaItem: null,       // item whose video is loaded
    clip: null,            // extra video playing
    docked: false,         // video shown at the top of the pane
    dockBar: false,        // docked video collapsed to a slim bar
    dockBarAuto: false,    // bar was collapsed automatically by a PDF
    mini: null,            // { x, y } custom position of the floating mini-player
    miniW: 320,            // mini-player width (resizable from 320 up)
    backTo: null,          // (legacy) superseded by history
    history: [],           // main-view locations for the breadcrumb back arrow
    loc: null, navBack: false,
    theater: params.get('theater') === '1',
    overlay: { open: false, tab: 'sessions' }, // Study panel over the video (theater + full screen)
    upNext: null,          // { n, left }
    wbPage: null,
    page: ITEMS.ebook.defaultPage,
    focus: null,
    pdf: null, pdfPrev: null,
    resView: null, resGroup: null,
    nb: { filter: 'all', color: null, order: 'session', density: 'cards', q: '', menuId: null, viewMenu: false, editing: null, srcCollapsed: new Set() },
    mainPdf: null, mainPdfBack: null,
    tbMenu: null,          // open toolbar menu: pages | contents
    fontStep: 1
  };
  if (isSmall() && state.paneW > 480) state.paneW = rangeOf(state.paneW) === 'wide' ? RANGES.medium.def : 480;
  state.paneW = clampW(state.paneW);

  function initProgress(item, current, t) {
    item.current = current;
    item.expanded = new Set();
    item.sessions.forEach((s) => { s.done = s.n < current; s.watched = s.done ? s.secs : 0; });
    const c = item.sessions[current - 1];
    c.watched = t != null ? Math.min(t, c.secs - 1) : current === item.defaultSession ? item.defaultWatched : 0;
  }
  Object.values(ITEMS).forEach((it) => {
    if (it.kind === 'ebook') return;
    if (it.id === state.item) {
      let n = parseInt(params.get('session'), 10);
      if (!(n >= 1 && n <= it.sessions.length)) n = it.defaultSession;
      initProgress(it, n, parseTime(params.get('t')));
    } else initProgress(it, it.defaultSession, null);
  });
  {
    const p = parseInt(params.get('page'), 10);
    if (state.item === 'ebook' && p >= 1 && p <= ITEMS.ebook.pages) state.page = p;
    if (state.item === 'study' && p >= 1 && p <= 160) state.wbPage = p;
  }
  if (['home', 'books', 'studies', 'events'].includes(state.view)) { /* library pages: any item */ }
  else if (state.item === 'ebook') state.view = 'reader';
  else if (state.view === 'reader') state.view = 'detail';

  /* ---------- Helpers ---------- */
  const IT = () => ITEMS[state.item];
  const isBook = () => IT().kind === 'ebook';
  const SESS = () => IT().sessions;
  const TOTAL = () => SESS().length;
  const cur = () => SESS()[IT().current - 1];
  const MI = () => ITEMS[state.mediaItem || state.item];
  const MCUR = () => MI().sessions[MI().current - 1];
  const sameItem = () => !state.mediaItem || state.mediaItem === state.item;
  const doneCount = () => SESS().filter((s) => s.done).length;
  const minsLeft = (s) => Math.max(1, Math.floor((s.secs - s.watched) / 60));
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (sec) => {
    sec = Math.floor(sec);
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
  };
  const isNew = () => !isBook() && doneCount() === 0 && SESS().every((s) => s.watched === 0);
  const studyProgress = () => {
    if (isBook()) return state.page / IT().pages;
    const c = cur();
    return Math.min(1, (doneCount() + (c.done ? 0 : c.watched / c.secs)) / TOTAL());
  };
  const speedLabel = () => (Number.isInteger(state.speed) ? state.speed.toFixed(1) : String(state.speed)) + '×';
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hasVideo = () => state.view === 'player' || state.docked;
  const isLoaded = (s) => hasVideo() && !state.clip && state.mediaItem === state.item && s.n === IT().current;
  const tabLabel = (t) => (t === 'sessions' && isBook() ? 'Contents' : TABS[t].label);
  // Tabs with nothing in them are hidden (e.g. the eBook has no Resources, the event has no notebook entries)
  Object.values(ITEMS).forEach((it) => { it.hasNotebook = it.notebook.length > 0; });
  const visibleTabs = () => Object.keys(TABS).filter((t) => t === 'sessions' || (t === 'notebook' ? IT().hasNotebook : !!IT().resources));
  const ensureTab = () => { if (!visibleTabs().includes(state.tab)) state.tab = 'sessions'; };
  const chapterOf = (p) => { const ch = ITEMS.ebook.chapters; let c = ch[0]; ch.forEach((x) => { if (p >= x.page) c = x; }); return c; };
  const mediaTitle = () => (state.clip ? state.clip.title : `Session ${MCUR().n} · ${MCUR().title}`);

  const wbSessionOf = (p) => { const st = ITEMS.study.workbook.starts; let n = 1; st.forEach((s, i) => { if (p >= s) n = i + 1; }); return n; };
  // Page where Day d of Session n starts (5 days per session, about 4 pages each)
  const dayPage = (n, d) => {
    const st = ITEMS.study.workbook.starts, a = st[n - 1], b = st[n] || ITEMS.study.workbook.pages;
    return Math.round(a + (d - 1) * Math.min(4, (b - a) / 5));
  };
  const wbDayOf = (p) => {
    const e = ITEMS.study.notebook.find((x) => x.src.kind === 'workbook' && x.src.page === p && x.src.day);
    if (e) return e.src.day;
    const n = wbSessionOf(p);
    let d = 1;
    for (let k = 1; k <= 5; k++) if (dayPage(n, k) <= p) d = k;
    return d;
  };
  const readingFor = (s) => s.contents.find((x) => x.kind === 'reading');
  const continuePage = () => {
    const s = ITEMS.study.sessions[ITEMS.study.current - 1];
    const r = readingFor(s);
    return r ? { page: r.page, day: r.day } : { page: ITEMS.study.workbook.starts[s.n - 1], day: 1 };
  };

  /* ---------- URL sync ---------- */
  function syncURL() {
    const p = new URLSearchParams();
    p.set('item', state.item);
    p.set('view', state.view);
    p.set('pane', state.paneOpen ? 'open' : 'closed');
    p.set('tab', isBook() && state.tab === 'sessions' ? 'contents' : state.tab);
    const r = rangeOf(state.paneW);
    p.set('width', state.paneW === RANGES[r].def ? r : String(state.paneW));
    if (isBook()) p.set('page', state.page);
    else {
      p.set('session', IT().current);
      if (state.view === 'workbook' && state.wbPage) p.set('page', state.wbPage);
      if (window.TEST) { // test variants: the link carries the real progress, so a copied link reopens exactly where you were
        const it = IT();
        p.set('prog', it.sessions.map((s) => (s.done ? 'd' : String(Math.floor(s.watched)))).join('_'));
        p.set('ck', [...v2DoneSet(it)].filter((k) => !it.sessions[+k.split('-')[1] - 1].done).join('_'));
        p.set('open', [...it.expanded].join('_'));
        // The document open in the main view (a session's PDF), so the link reopens on it rather than the detail page
        if (state.view === 'pdf' && state.mainPdf) {
          let key = state.mainPdf.key || null;
          if (!key) it.sessions.forEach((ss) => ss.contents.forEach((x, i) => { if (!key && x.kind === 'file' && x.title === state.mainPdf.title) key = `file-${ss.n}-${i}`; }));
          if (key) p.set('doc', key);
        }
      }
    }
    // Where you came into this item from (Home, Bible Studies, …), so a shared link's back button goes there
    if (!isLib()) {
      const h = state.history, li = h.map((e) => !!LIB_LABEL[e.view]).lastIndexOf(true);
      if (li >= 0) {
        p.set('from', h[li].view);
        // Only add the detail-page step if you actually passed through it on the way here
        if (state.view !== 'detail' && h.slice(li + 1).some((e) => e.view === 'detail' && e.item === state.item)) p.set('via', 'detail');
      }
    }
    if (state.playing) p.set('playing', '1');
    if (state.docked) p.set('docked', '1');
    if (state.theater && state.view === 'player') p.set('theater', '1');
    if (state.pdf && state.pdf.id) p.set('pdf', state.pdf.id);
    try { history.replaceState(null, '', `${location.pathname}?${p.toString()}`); } catch (_) { /* sandboxed preview */ }
  }

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg, action) {
    const t = $('#toast');
    t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button" class="toast-btn">${action.label}</button>` : ''}`;
    t.classList.add('show');
    t.classList.toggle('has-action', !!action);
    if (action) $('.toast-btn', t).addEventListener('click', () => { action.fn(); t.classList.remove('show'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), action ? 6000 : 2400);
  }

  /* ---------- App nav ---------- */
  function renderNav() {
    if (!$('#appnav-list')) return;
    // The logo goes to the Home tab (All items): swap the static badge for a real button once
    const logo = $('.appnav div.logo');
    if (logo) logo.outerHTML = `<button type="button" class="logo logo-btn" data-action="library" aria-label="Home" data-tip="Home" data-tip-pos="right">${logo.innerHTML}</button>`;
    $('#appnav-list').innerHTML = NAV.map((n) => {
      const lib = ['home', 'books', 'studies', 'events'].includes(state.view);
      const active = lib ? n.view === state.view : n.item === state.item || (n.id === 'books' && state.item === 'ebook') || (n.id === 'studies' && state.item === 'study') || (n.id === 'events' && state.item === 'event');
      const act = n.view ? `data-action="lib-go" data-view="${n.view}"` : n.item ? `data-action="lib-open" data-item="${n.item}"` : 'aria-disabled="true"';
      return `<li><button type="button" class="nav-item ${active ? 'is-active' : ''}" ${act} ${active ? 'aria-current="page"' : ''}>${I[n.icon]}<span>${n.label}</span></button></li>`;
    }).join('');
    $$('[data-icon]').forEach((el) => (el.innerHTML = I[el.dataset.icon]));
  }

  /* =====================================================================
     MAIN VIEWS
     ===================================================================== */
  function segBar() {
    return `<div class="segbar" aria-hidden="true">${SESS().map((s) => `<span><i style="width:${s.done ? 100 : (s.watched / s.secs) * 100}%"></i></span>`).join('')}</div>`;
  }
  function heroCTA() {
    const c = cur(), T = TOTAL(), S = SESS();
    if (doneCount() === T) return { label: 'Watch again · Session 1', sub: 'All sessions complete', progress: `All ${T} sessions complete` };
    if (c.watched > 0 && !c.done) return { label: `Resume Session ${c.n} · ${c.title}`, sub: `Picks up at ${fmt(c.watched)}`, progress: `Session ${c.n} of ${T} in progress · ${minsLeft(c)} min left` };
    if (isNew()) return { label: `Start Session 1 · ${S[0].title}`, sub: `${S[0].min} min`, progress: `${T} sessions · Not started yet` };
    return { label: `Start Session ${c.n} · ${c.title}`, sub: `${c.min} min`, progress: `${doneCount()} of ${T} sessions complete · Session ${c.n} up next` };
  }

  /* V2 study detail: the study is a group of things (video, discussion questions, workbook days),
     so progress counts every piece, and "today" is split into group time and personal study */
  function renderDetailV2() {
    const it = IT(), T = TOTAL(), c = cur(), done = v2DoneSet();
    const frac = (s) => { const st = v2Pieces(s).steps; return st.filter((x) => done.has(x.key)).length / st.length; };
    const sessDone = it.sessions.filter((s) => frac(s) === 1).length;
    const cp = v2Pieces(c);
    const inProg = c.watched > 0 && c.watched < c.secs;
    const vidDone = done.has(`video-${c.n}`) || c.watched >= c.secs;
    const day = continuePage().day, dayTitle = (DAY_TITLES[c.n] || DAY_GENERIC)[day - 1];
    const dayKey = (d) => `day-${c.n}-${d}`;
    const curDay = [1, 2, 3, 4, 5].find((d) => !done.has(dayKey(d))) || 5;
    const daysDone = [1, 2, 3, 4, 5].filter((d) => done.has(dayKey(d))).length;
    const dqKey = cp.vg >= 0 ? `file-${c.n}-${cp.vg}` : null;
    return `
      <div class="detail v2-detail">
        <header class="player-head detail-head">
          ${backBtn()}
          <nav class="crumbs" aria-label="Breadcrumb">
            <button type="button" class="crumb-link" data-action="library">My Library</button>
            <span class="crumb-sep">/</span><span class="crumb-current" aria-current="page">${it.title}</span>
          </nav>
        </header>
        <section class="hero v2d-hero" aria-labelledby="item-title">
          <button type="button" class="icon-btn hero-share" data-action="share" aria-label="Share" data-tip="Share" data-tip-pos="left">${I.share}</button>
          <div class="cover" style="background:${it.cover}" role="img" aria-label="${it.title} cover art (placeholder)"></div>
          <div class="hero-body">
            <div class="eyebrow">${it.eyebrow}</div>
            <h1 id="item-title">${it.title}</h1>
            <p class="authors">${it.byline}</p>
            <p class="meta">${it.metaLine}</p>
            <p class="desc">${it.description}</p>
            <div class="segbar v2d-segs" role="group" aria-label="Session progress">${it.sessions.map((s) => {
              const f = frac(s), st = v2Pieces(s).steps.length, k = Math.round(f * st);
              const tip = `Session ${s.n} · ${esc(s.title)} · ${f === 1 ? 'Complete' : `${k} of ${st} done`}`;
              return `<button type="button" class="v2d-seg" data-action="v2-detail-session" data-n="${s.n}" aria-label="${tip}" data-tip="${tip}" data-tip-pos="bottom"><span><i style="width:${f * 100}%"></i></span></button>`;
            }).join('')}</div>
            <p class="progress-label">${sessDone} of ${T} sessions complete</p>
          </div>
        </section>
        <div class="detail-body">
          <div class="v2d-hrow"><h2 class="v2d-h">This week · Session ${c.n}</h2><button type="button" class="v2d-link" data-action="v2-detail-session" data-n="${c.n}">View all sessions</button></div>
          <div class="v2d-grid">
            <article class="v2d-card">
              <div class="v2d-over">With your group</div>
              <h3>Session ${c.n} · ${esc(c.title)}</h3>
              <p class="v2d-sub">Watch the video together, then talk through the discussion questions.</p>
              ${inProg ? `<div class="v2d-bar"><i style="width:${(c.watched / c.secs) * 100}%"></i></div><p class="v2d-note">${I.playSm}<span>Picks up at ${fmt(c.watched)} · ${minsLeft(c)} min left</span></p>` : ''}
              <div class="v2d-actions">
                <button type="button" class="btn-primary sm" data-action="resume"><span class="btn-ico">${I.playSm}</span><span class="btn-text"><b>${vidDone ? 'Watch again' : inProg ? 'Resume video' : 'Start video'}</b></span></button>
                ${dqKey ? `<button type="button" class="btn-outline sm" data-action="v2-open" data-kind="file" data-n="${c.n}" data-i="${cp.vg}">Discussion questions</button>` : ''}
              </div>
            </article>
            ${cp.days.length ? `
            <article class="v2d-card">
              <div class="v2d-over">On your own this week</div>
              <h3>Workbook · Day ${curDay} · ${esc((DAY_TITLES[c.n] || DAY_GENERIC)[curDay - 1])}</h3>
              <p class="v2d-sub">Daily reading and reflection between group meetings. ${esc(it.book ? it.book.title : 'Workbook')}, p. ${dayPage(c.n, curDay)}.</p>
              <div class="v2d-days" role="list">${[1, 2, 3, 4, 5].map((d) => {
                const ok = done.has(dayKey(d)), now = d === curDay && !ok;
                return `<button type="button" role="listitem" class="v2d-day ${ok ? 'is-done' : ''} ${now ? 'is-now' : ''}" data-action="v2-open" data-kind="day" data-n="${c.n}" data-page="${dayPage(c.n, d)}" aria-label="Day ${d}${ok ? ', complete' : now ? ', up next' : ''}">${ok ? I.checkSm : ''}Day ${d}</button>`;
              }).join('')}</div>
              <p class="v2d-note"><span>${daysDone} of 5 days done · about 15 min a day</span></p>
              <div class="v2d-actions">
                <button type="button" class="btn-primary sm" data-action="v2-open" data-kind="day" data-n="${c.n}" data-page="${dayPage(c.n, curDay)}"><span class="btn-text"><b>${curDay === day && daysDone < 5 ? 'Continue' : 'Start'} Day ${curDay}</b></span></button>
                <button type="button" class="btn-outline sm" data-action="open-workbook" data-page="${dayPage(c.n, curDay)}">Open workbook</button>
              </div>
            </article>` : ''}
          </div>
          <div class="v2d-files">
            <div class="filerow">
              <div class="pdf-badge" aria-hidden="true">PDF</div>
              <div class="filerow-text"><b>${it.pdf.title}</b><small>${it.pdf.sub}</small></div>
              <div class="filerow-actions">
                <button type="button" class="btn-outline sm" data-action="pdf-view">View</button>
                <button type="button" class="icon-btn sm" data-action="download" aria-label="Save to computer" data-tip="Save to computer" data-tip-pos="bottom-end">${I.save}</button>
              </div>
            </div>
          </div>
          <section class="about">
            <h2>${it.aboutTitle}</h2><p>${it.about}</p>
            <div class="overline">${it.chipsLabel}</div>
            <ul class="chips">${it.chips.map((b) => `<li>${b}</li>`).join('')}</ul>
          </section>
        </div>
      </div>`;
  }
  const s2Pages = (s, i) => s.contents[i].pages || 2;

  function renderDetail() {
    if (V2 && IT().id === 'study') return renderDetailV2();
    const it = IT(), cta = heroCTA();
    const cp = it.id === 'study' ? continuePage() : null;
    return `
      <div class="detail">
        <header class="player-head detail-head">
          ${backBtn()}
          <nav class="crumbs" aria-label="Breadcrumb">
            <button type="button" class="crumb-link" data-action="library">My Library</button>
            ${it.id === 'study' || it.id === 'event' ? `<span class="crumb-sep">/</span><button type="button" class="crumb-link" data-action="lib-go" data-view="${it.id === 'study' ? 'studies' : 'events'}">${it.id === 'study' ? 'Bible Studies' : 'Events'}</button>` : ''}
            <span class="crumb-sep">/</span><span class="crumb-current" aria-current="page">${it.title}</span>
          </nav>
        </header>
        <section class="hero v2d-hero" aria-labelledby="item-title">
          <button type="button" class="icon-btn hero-share" data-action="share" aria-label="Share" data-tip="Share" data-tip-pos="left">${I.share}</button>
          <div class="cover" style="background:${it.cover}" role="img" aria-label="${it.title} cover art (placeholder)"></div>
          <div class="hero-body">
            <div class="eyebrow">${it.eyebrow}</div>
            <h1 id="item-title">${it.title}</h1>
            <p class="authors">${it.byline}</p>
            <p class="meta">${it.metaLine}</p>
            <p class="desc">${it.description}</p>
            ${segBar()}
            <p class="progress-label">${cta.progress}</p>
            <div class="hero-actions">
              <button type="button" class="btn-primary" data-action="resume"><span class="btn-ico">${I.play}</span><span class="btn-text"><b>${esc(cta.label)}</b><small>${cta.sub}</small></span></button>
            </div>
          </div>
        </section>
        <div class="detail-body">
        <div class="filerow">
          <div class="pdf-badge" aria-hidden="true">PDF</div>
          <div class="filerow-text"><b>${it.pdf.title}</b><small>${it.pdf.sub}</small></div>
          <div class="filerow-actions">
            <button type="button" class="btn-outline sm" data-action="pdf-view">View</button>
            <button type="button" class="btn-outline sm" data-action="download">Download</button>
          </div>
        </div>
        ${it.book ? `
        <div class="filerow">
          <div class="book-thumb" style="background:${it.cover}" aria-hidden="true"></div>
          <div class="filerow-text"><b>${it.book.title}</b><small>Book · pick up at p. ${cp.page} · opens in the reader</small></div>
          <div class="filerow-actions"><button type="button" class="btn-outline sm" data-action="open-workbook" data-page="${cp.page}">Open</button></div>
        </div>` : ''}
        <section class="about">
          <h2>${it.aboutTitle}</h2><p>${it.about}</p>
          <div class="overline">${it.chipsLabel}</div>
          <ul class="chips">${it.chips.map((b) => `<li>${b}</li>`).join('')}</ul>
        </section>
        </div>
      </div>`;
  }

  /* ---------- Player ---------- */
  const playerMedia = () => (state.clip ? { obj: state.clip, secs: state.clip.secs } : { obj: MCUR(), secs: MCUR().secs });

  // End-of-video overlay (main player and docked player)
  function endcardHTML() {
    const it = MI(), c = MCUR();
    if (state.clip) {
      return `<div class="overline light">Extra complete</div><b class="endcard-title">${state.clip.title}</b>
        <button type="button" class="btn-primary sm" data-action="play-session" data-n="${c.n}"><span class="btn-ico">${I.play}</span><span class="btn-text"><b>Back to Session ${c.n} video</b></span></button>`;
    }
    if (state.upNext) {
      const next = it.sessions[state.upNext.n - 1];
      const frac = state.upNext.left / UPNEXT_SECS;
      return `<div class="upnext" role="dialog" aria-label="Up next">
        <div class="upnext-top">
          <span class="upnext-ring"><svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="3"/>
            <circle data-bind="upnext-arc" cx="18" cy="18" r="15" fill="none" stroke="var(--brand)" stroke-width="3" stroke-linecap="round" stroke-dasharray="94.25" stroke-dashoffset="${94.25 * (1 - frac)}" transform="rotate(-90 18 18)"/></svg>
            <b data-bind="upnext-num">${state.upNext.left}</b></span>
          <span><span class="overline light">Up next in <span data-bind="upnext-left">${state.upNext.left}</span>s</span><b class="upnext-title">Session ${next.n} · ${next.title}</b></span>
        </div>
        <div class="upnext-actions">
          <button type="button" class="btn-primary sm" data-action="upnext-play"><span class="btn-ico">${I.playSm}</span><span class="btn-text"><b>Play now</b></span></button>
          <button type="button" class="btn-outline-light sm" data-action="upnext-cancel">Cancel</button>
        </div></div>`;
    }
    if (!it.sessions[c.n]) {
      return `<div class="overline light">All sessions complete</div><b class="endcard-title">You finished ${it.title}</b>
        <button type="button" class="btn-outline-light sm" data-action="back">Back to overview</button>`;
    }
    return ''; // cancelled: plain ended video
  }

  function renderPlayer() {
    const it = IT(), c = cur(), T = TOTAL(), clip = state.clip;
    const media = playerMedia();
    const pct = (media.obj.watched / media.secs) * 100;
    const crumb = clip ? clip.title : `Session ${c.n} of ${T}`;
    const title = clip ? clip.title : `Session ${c.n} · ${c.title}`;
    const meta = clip ? `${it.title} · ${clip.context} · ${clip.sub}` : `${it.title} · ${c.speaker || it.leadPerson} · ${c.min} min`;
    const ec = state.ended ? endcardHTML() : '';
    return `
      <div class="player-view">
        <header class="player-head">
          ${backBtn()}
          <nav class="crumbs" aria-label="Breadcrumb">
            <button type="button" class="crumb-link" data-action="back-detail">${it.title}</button>
            <span class="crumb-sep">/</span><span class="crumb-current" aria-current="page">${crumb}</span>
          </nav>
          <span class="spacer"></span>
        </header>
        <div class="video ${state.playing ? 'is-playing' : ''}" id="video" data-action="toggle-play" aria-label="Video player">
          <div class="video-bg" ${videoLook()}></div>
          <div class="video-caption" ${state.cc ? '' : 'hidden'}>[Placeholder captions]</div>
          <button type="button" class="center-btn" data-action="toggle-play" data-bind="play-btn" aria-label="${state.playing ? 'Pause' : 'Play'}">${state.playing ? I.pause : I.play}</button>
          <div class="endcard" data-bind="endcard" ${ec ? '' : 'hidden'} data-action="noop">${ec}</div>
          <div class="study-overlay" role="dialog" aria-label="Study panel" ${state.overlay.open ? '' : 'hidden'} data-action="noop">${renderOverlay()}</div>
          <div class="controls" data-action="noop">
            <div class="scrub" id="scrub" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="${media.secs}" aria-valuenow="${Math.floor(media.obj.watched)}" aria-valuetext="${fmt(media.obj.watched)} of ${fmt(media.secs)}">
              <div class="scrub-track"><div class="scrub-fill" data-bind="fill" style="width:${pct}%"></div></div>
              <div class="scrub-knob" data-bind="knob" style="left:${pct}%"></div>
            </div>
            <div class="ctrl-row">
              <button type="button" class="ctrl-btn" data-action="toggle-play" data-bind="play-btn" aria-label="${state.playing ? 'Pause' : 'Play'}">${state.playing ? I.pause : I.play}</button>
              <span class="time" data-bind="time">${fmt(media.obj.watched)} / ${fmt(media.secs)}</span>
              <span class="spacer"></span>
              <button type="button" class="sp-chip ${state.overlay.open ? 'is-on' : ''}" data-action="study-panel" aria-expanded="${state.overlay.open}" aria-label="Study panel (S)">${I.sizeNormal}<span>Study panel</span></button>
              <button type="button" class="ctrl-btn text" data-action="speed" aria-label="Playback speed">${speedLabel()}</button>
              <button type="button" class="ctrl-btn" data-action="cast" aria-label="Cast to a device" data-tip="Cast" data-tip-pos="top">${I.cast}</button>
              <button type="button" class="ctrl-btn" data-action="theater" aria-pressed="${state.theater}" aria-label="${state.theater ? 'Exit theater mode' : 'Theater mode'} (T)" data-tip="${state.theater ? 'Exit theater mode (t)' : 'Theater mode (t)'}" data-tip-pos="top">${state.theater ? I.theaterExit : I.theater}</button>
              <button type="button" class="ctrl-btn text ${state.cc ? 'is-on' : ''}" data-action="cc" aria-pressed="${state.cc}" aria-label="Closed captions">CC</button>
              <button type="button" class="ctrl-btn" data-action="fullscreen" aria-label="Full screen">${document.fullscreenElement ? I.exitFullscreen : I.fullscreen}</button>
            </div>
          </div>
        </div>
        <div class="player-meta"><h1>${title}</h1><p>${meta}${!clip && sessionInfo(c).ref ? ` · ${sessionInfo(c).ref}` : ''}</p></div>
        ${clip ? '' : renderPlayerDetails(c)}
      </div>`;
  }

  /* ---------- Under the video: actions + Overview / Transcript ---------- */
  function sessionInfo(s) {
    const it = IT();
    const S4 = it.id === 'study' && s.n === 4;
    const marks = S4
      ? [[0, 'Welcome and recap'], [252, 'Reading 1 Samuel 3'], [870, 'Four ways God speaks'], [1685, 'The Spirit as interpreter'], [2200, 'Group discussion prompt']]
      : [[0, 'Welcome and recap'], [0.1, 'Opening Scripture'], [0.35, 'Main teaching'], [0.67, 'Putting it into practice'], [0.87, 'Group discussion prompt']].map(([f, t]) => [Math.round(f * s.secs), t]);
    return {
      ref: S4 ? '1 Samuel 3' : '',
      overview: `${s.summary} Placeholder overview written for usability testing; the real session description will be added later.`,
      chapters: marks
    };
  }
  function renderPlayerDetails(c) {
    const it = IT(), info = sessionInfo(c), R = it.resources || {};
    const vgIndex = c.contents.findIndex((x) => x.kind === 'file' && /^Discussion questions/.test(x.title));
    const guide = it.id === 'study' ? { i: 1, label: 'Leader guide' } : R.files && R.files[0] ? { i: 0, label: R.files[0].title.split(' · ')[0] } : null;
    const tab = state.playerTab || 'overview';
    const chapters = info.chapters.map(([t, label]) => `<li><button type="button" class="chap" data-action="pl-seek" data-t="${t}" data-bind="chap"><span class="chap-t">${fmt(t)}</span><span>${label}</span></button></li>`).join('');
    const transcript = info.chapters.map(([t, label]) => `
      <li><button type="button" class="chap" data-action="pl-seek" data-t="${t}" data-bind="chap"><span class="chap-t">${fmt(t)}</span><span><b>${label}.</b> Placeholder transcript text for this part of the session. The real transcript will be added for testing.</span></button></li>`).join('');
    return `<div class="pl-details" id="pl-details">
      <div class="player-actions">
        ${vgIndex >= 0 ? `<button type="button" class="btn-outline sm" data-action="open-file" data-n="${c.n}" data-i="${vgIndex}">Discussion questions</button>` : ''}
        ${guide ? `<button type="button" class="btn-outline sm" data-action="res-open" data-src="file" data-i="${guide.i}">${guide.label}</button>` : ''}
        <button type="button" class="btn-outline sm" data-action="pl-note">${I.pen}<span>Add note at <span data-bind="note-time">${fmt(c.watched)}</span></span></button>
        <button type="button" class="btn-outline sm" data-action="share">Share</button>
      </div>
      <div class="player-tabs" role="tablist">
        <button type="button" role="tab" class="${tab === 'overview' ? 'is-on' : ''}" aria-selected="${tab === 'overview'}" data-action="pl-tab" data-tab="overview">Overview</button>
        <button type="button" role="tab" class="${tab === 'transcript' ? 'is-on' : ''}" aria-selected="${tab === 'transcript'}" data-action="pl-tab" data-tab="transcript">Transcript</button>
      </div>
      <div class="player-tabpanel" role="tabpanel">
        ${tab === 'overview'
          ? `<p class="pl-overview">${esc(info.overview)}</p><h3 class="pl-h">In this session</h3><ol class="chapters">${chapters}</ol>`
          : `<ol class="chapters transcript">${transcript}</ol>`}
      </div></div>`;
  }
  function highlightChapter() {
    const els = $$('[data-bind="chap"]');
    if (!els.length || state.clip) return;
    const w = MCUR().watched;
    let on = null;
    els.forEach((b) => { if (+b.dataset.t <= w) on = b.dataset.t; });
    els.forEach((b) => b.classList.toggle('is-current', b.dataset.t === on));
  }

  /* ---------- Workbook page (study) ---------- */
  function markupThumb() {
    return `<svg class="markup-thumb" viewBox="0 0 64 44" aria-hidden="true"><rect width="64" height="44" rx="4" fill="#fff" stroke="#dcdcdc"/>
      <path d="M8 10h40M8 17h46M8 24h34M8 31h42" stroke="#c9c9c9" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="25" cy="24" rx="20" ry="6" fill="none" stroke="#e09b14" stroke-width="1.6"/><path d="M8 35h28" stroke="#e09b14" stroke-width="1.6"/></svg>`;
  }
  function pageEntriesHTML(entries) {
    return entries.map((e) => {
      const focus = e.id === state.focus ? 'is-focus' : '';
      if (e.type === 'highlight') return `<div class="pg-hl ${focus}" data-entry="${e.id}" style="--hl:${COLORS[e.color].bg}"><p class="pg-quote">“${esc(e.text)}”</p>${e.note ? `<small>Your note: ${esc(e.note)}</small>` : ''}</div>`;
      if (e.type === 'response') return `<div class="pg-reflect ${focus}" data-entry="${e.id}"><b>Reflect</b><p>${esc(e.question)}</p><div class="pg-answer">${esc(e.text)}</div></div>`;
      if (e.type === 'markup') return `<div class="pg-markup ${focus}" data-entry="${e.id}">${markupThumb()}<small>Your markup · ${esc(e.text)}</small></div>`;
      if (e.type === 'bookmark') return '';
      return `<div class="pg-note ${focus}" data-entry="${e.id}">${I.pen}<span><b>Your note</b> ${esc(e.text)}</span></div>`;
    }).join('');
  }

  /* Workbook = one chapter per week (session). Day 1–5 scroll inside the week;
     the floating chevrons move between weeks. */
  const DAY_WORDS = ['One', 'Two', 'Three', 'Four', 'Five'];
  const wkLabel = (s) => (s.intro ? s.title : `Week ${s.n} · ${s.title}`);
  function wbWeekRange(n) {
    const it = ITEMS.study, st = it.workbook.starts;
    return { from: st[n - 1], to: (st[n] || it.workbook.pages + 1) - 1 };
  }
  function renderWorkbook() {
    const it = ITEMS.study;
    const p = state.wbPage || continuePage().page;
    const n = wbSessionOf(p), s = it.sessions[n - 1], week = wbWeekRange(n);
    const next = it.sessions[n], prevWeek = it.sessions[n - 2];
    const titles = (typeof DAY_TITLES !== 'undefined' && DAY_TITLES[n]) || DAY_GENERIC;
    let pages = '';
    if (s.intro) { // introduction: front matter, no days
      for (let pg = week.from; pg <= week.to; pg++) {
        const first = pg === week.from;
        pages += `
          <section class="wb-page" id="wb-p-${pg}" data-page="${pg}" data-day="0">
            ${isPageBookmarked('workbook', pg) ? RIBBON : ''}
            ${first ? '<h2 class="wb-day">How to use this workbook</h2>' : ''}
            <p>This is placeholder introduction content for page ${pg}. It explains how the group sessions and the five days of personal study fit together.</p>
            <p>A short paragraph stands in for the introduction. The real text will be added later in testing.</p>
            <div class="wb-pnum">p. ${pg}</div>
          </section>`;
      }
    }
    for (let d = 1; d <= (s.intro ? 0 : 5); d++) {
      const from = dayPage(n, d), to = d < 5 ? Math.max(from, dayPage(n, d + 1) - 1) : Math.max(from, week.to);
      for (let pg = from; pg <= to; pg++) {
        const entries = it.notebook.filter((e) => e.src.kind === 'workbook' && e.src.page === pg);
        const responses = entries.filter((e) => e.type === 'response');
        const first = pg === from;
        pages += `
          <section class="wb-page" id="wb-p-${pg}" data-page="${pg}" data-day="${d}">
            ${isPageBookmarked('workbook', pg) ? RIBBON : ''}
            ${first ? `<h2 class="wb-day">Day ${DAY_WORDS[d - 1]}</h2><div class="overline accent-text">${titles[d - 1]}</div>` : ''}
            <p>${first ? 'Placeholder reading for today. ' : ''}This is placeholder workbook content for page ${pg}. The real study text will be added later in testing.</p>
            ${pageEntriesHTML(entries.filter((e) => e.type !== 'response'))}
            ${first ? '<blockquote class="pg-verse">“A placeholder verse appears here.”</blockquote>' : '<p>A short paragraph stands in for the day’s teaching. Read slowly and note anything that stands out to you.</p>'}
            ${responses.length ? pageEntriesHTML(responses) : first ? `<div class="pg-reflect"><b>Reflect</b><p>Where have you noticed something new this week?</p><textarea rows="3" placeholder="Type your response here" aria-label="Your answer"></textarea></div>` : ''}
            <div class="wb-pnum">p. ${pg}</div>
          </section>`;
      }
    }
    return `
      <div class="player-view doc-view">
        <header class="player-head">
          ${backBtn()}
          <nav class="crumbs" aria-label="Breadcrumb">
            <button type="button" class="crumb-link" data-action="back-detail">${it.title}</button>
            <span class="crumb-sep">/</span><span class="crumb-current" aria-current="page">${it.book.title}</span>
          </nav>
          <span class="spacer"></span>${resumeChip()}
        </header>
        ${renderDocToolbar('workbook')}
        <div class="reader-wrap">
          <article class="page-card wb-week" style="--fs:${FONT_STEPS[state.fontStep]}">
            <div class="overline accent-text">${s.intro ? 'Before you begin' : `Week ${n}`}</div>
            <h1 class="page-title">${s.title}</h1>
            ${pages}
            ${next ? `<button type="button" class="pg-video" data-action="wb-watch" data-n="${next.n}"><span class="pg-video-ico">${I.playSm}</span><span><b>Watch Session ${next.n} video</b><small>${next.title} · ${next.min} min</small></span></button>` : ''}
          </article>
        </div>
        <div class="float-nav">
          <button type="button" class="float-chip" data-action="wb-week" data-dir="-1" ${prevWeek ? '' : 'disabled'} aria-label="${prevWeek ? `Previous: ${esc(wkLabel(prevWeek))}` : 'No previous week'}" data-tip="${prevWeek ? esc(wkLabel(prevWeek)) : ''}" data-tip-pos="top">${I.back}</button>
          <span class="page-pill" data-bind="wb-pill">p. ${p}</span>
          <button type="button" class="float-chip" data-action="wb-week" data-dir="1" ${next ? '' : 'disabled'} aria-label="${next ? `Next: ${esc(wkLabel(next))}` : 'No next week'}" data-tip="${next ? esc(wkLabel(next)) : ''}" data-tip-pos="top">${I.chevRight}</button>
        </div>
      </div>`;
  }
  // Scroll the week to a page (inside the same chapter)
  function scrollWbTo(page, smooth) {
    const main = $('#main'), el = $(`#wb-p-${page}`);
    if (!el) return;
    const tb = $('#doc-toolbar');
    const off = el.getBoundingClientRect().top - main.getBoundingClientRect().top - (tb ? tb.offsetHeight : 0) - 8;
    main.scrollTo({ top: main.scrollTop + off, behavior: smooth ? 'smooth' : 'auto' });
  }
  // As the reader scrolls, the current page (and day) follows along
  function onWbScroll() {
    if (state.view !== 'workbook') return;
    const main = $('#main'), top = main.getBoundingClientRect().top + 140;
    let pg = null;
    $$('.wb-page', main).forEach((el) => { if (el.getBoundingClientRect().top <= top) pg = +el.dataset.page; });
    if (pg == null) { const f = $('.wb-page', main); pg = f ? +f.dataset.page : null; }
    if (pg == null || pg === state.wbPage) return;
    const dayChanged = wbDayOf(pg) !== wbDayOf(state.wbPage || pg);
    state.wbPage = pg;
    const pill = $('[data-bind="wb-pill"]'); if (pill) pill.textContent = `p. ${pg}`;
    renderToolbar(); renderPaneFoot(); refreshBookmarks();
    if (dayChanged) { if (GROUPED) renderPaneBody(); v2RenderStepBar(); }
    if (state.loc) state.loc = locSnapshot();
    syncURL();
  }

  /* ---------- eBook reader ---------- */
  function renderReader() {
    const it = ITEMS.ebook, p = state.page, ch = chapterOf(p);
    const entries = it.notebook.filter((e) => e.src.page === p);
    const bm = entries.find((e) => e.type === 'bookmark');
    return `
      <div class="player-view doc-view">
        <header class="player-head">
          ${backBtn()}
          <nav class="crumbs" aria-label="Breadcrumb">
            <button type="button" class="crumb-link" data-action="library">My Library</button>
            <span class="crumb-sep">/</span><button type="button" class="crumb-link" data-action="lib-go" data-view="books">Books</button>
            <span class="crumb-sep">/</span><span class="crumb-current" aria-current="page">${it.title}</span>
          </nav>
          <span class="spacer"></span>${resumeChip()}
        </header>
        ${renderDocToolbar('ebook')}
        <div class="reader-wrap">
          <article class="page-card ${bm && bm.id === state.focus ? 'is-focus-page' : ''}" style="--fs:${FONT_STEPS[state.fontStep]}">
            ${bm ? RIBBON : ''}
            <div class="overline accent-text">Chapter ${ch.n} · ${ch.title}</div>
            <p class="serif">Placeholder page ${p}. This text stands in for the eBook so the reader can move between pages during testing.</p>
            ${pageEntriesHTML(entries)}
            <p class="serif">A second placeholder paragraph fills out the page. Nothing here is taken from the real book.</p>
            <p class="serif">One more short paragraph so the page has a natural length and a clear end.</p>
            <div class="page-num">${p}</div>
          </article>
        </div>
        <div class="float-nav">
          <button type="button" class="float-chip" data-action="ebook-page" data-page="${p - 1}" ${p <= 1 ? 'disabled' : ''} aria-label="Previous page" data-tip="Previous page" data-tip-pos="top">${I.back}</button>
          <span class="page-pill">p. ${p}</span>
          <button type="button" class="float-chip" data-action="ebook-page" data-page="${p + 1}" ${p >= it.pages ? 'disabled' : ''} aria-label="Next page" data-tip="Next page" data-tip-pos="top">${I.chevRight}</button>
        </div>
      </div>`;
  }

  /* ---------- Main-view history (breadcrumb back arrow) ---------- */
  const LIB_LABEL = { home: 'Home', books: 'Books', studies: 'Bible Studies', events: 'Events' };
  const homeOf = () => (state.item === 'ebook' ? 'books' : state.item === 'study' ? 'studies' : state.item === 'event' ? 'events' : 'home'); // category page for the current item
  function locSnapshot() {
    const it = IT(), v = state.view, s = { item: state.item, view: v };
    if (['home', 'books', 'studies', 'events'].includes(v)) { s.label = LIB_LABEL[v]; s.key = `lib|${v}`; return s; }
    if (v === 'player') { s.n = it.current; s.label = state.clip ? state.clip.title : `Session ${it.current} video`; }
    else if (v === 'workbook') { s.wbPage = state.wbPage || continuePage().page; s.label = `Workbook · p. ${s.wbPage}`; }
    else if (v === 'reader') { s.page = state.page; s.label = `${ITEMS.ebook.title} · p. ${state.page}`; }
    else if (v === 'pdf' && state.mainPdf) { s.pdf = state.mainPdf; s.label = state.mainPdf.title; }
    else { s.view = 'detail'; s.label = it.title; }
    s.key = [s.item, s.view, s.pdf ? s.pdf.title : ''].join('|');
    return s;
  }
  function trackLocation() {
    const now = locSnapshot();
    if (!state.navBack && state.loc && state.loc.key !== now.key) {
      state.history.push(state.loc);
      if (state.history.length > 30) state.history.shift();
    }
    state.loc = now;
  }
  function locLabel(e) {
    if (LIB_LABEL[e.view]) return LIB_LABEL[e.view];
    if (e.view === 'pdf' && e.pdf) return `${e.pdf.title} · p. ${e.pdf.page || 1}`;
    if (e.view === 'workbook') return `${ITEMS.study.book.title} · p. ${e.wbPage}`;
    if (e.view === 'reader') return `${ITEMS.ebook.title} · p. ${e.page}`;
    return e.label;
  }
  function refreshBackBtn() {
    const label = backLabel();
    $$('[data-action="nav-back"]').forEach((b) => { b.setAttribute('aria-label', label); b.dataset.tip = label; });
  }
  function backLabel() {
    const e = state.history[state.history.length - 1];
    if (e) return `Back to ${locLabel(e)}`;
    return state.view === 'detail' || isBook() ? `Back to ${LIB_LABEL[homeOf()]}` : `Back to ${IT().title}`;
  }
  const backBtn = () => `<button type="button" class="icon-btn sm" data-action="nav-back" aria-label="${esc(backLabel())}" data-tip="${esc(backLabel())}" data-tip-pos="bottom-start">${I.back}</button>`;
  function navBack() {
    let e = state.history.pop();
    if (!e) {
      if (state.view === 'detail' || isBook()) e = { item: state.item, view: homeOf() };
      else e = { item: state.item, view: 'detail' };
    }
    state.navBack = true;
    try {
      if (LIB_LABEL[e.view]) return goLibrary(e.view);
      if (e.item !== state.item) {
        closePdf(true);
        if (ITEMS[e.item].kind !== 'ebook' && !(state.docked && state.mediaItem === e.item)) stopVideo();
        state.item = e.item; ensureTab(); renderNav(); buildChrome();
      }
      state.focus = null;
      if (e.view === 'workbook') return openWorkbook(e.wbPage);
      if (e.view === 'reader') return openReader(e.page);
      if (e.view === 'pdf') { if (state.view === 'player') leavePlayerForBook(); state.mainPdf = e.pdf; return goView('pdf'); }
      if (e.view === 'player') {
        if (state.docked && state.mediaItem === state.item) return expandDocked();
        return openSession(e.n, false);
      }
      stopVideo();
      return goView('detail');
    } finally { state.navBack = false; }
  }

  /* ---------- Theater mode + Study panel overlay ---------- */
  function applyTheater() {
    if (state.view !== 'player') { state.theater = false; state.overlay.open = false; }
    $('.app').classList.toggle('is-theater', state.theater && state.view === 'player');
  }
  function renderOverlay() {
    const it = IT(), t = state.overlay.tab;
    const tabs = [['sessions', isBook() ? 'Contents' : 'Sessions'], ...(it.hasNotebook ? [['notebook', 'Notebook']] : []), ...(it.resources ? [['resources', 'Resources']] : [])];
    let body = '';
    if (t === 'sessions') {
      body = it.sessions.map((s) => {
        const isCur = s.n === it.current;
        const sub = isCur ? (rowSub(s) || `${s.min} min`) : `${s.time ? `${s.time} · ` : ''}${s.min} min`;
        return `<button type="button" class="ov-row ${isCur ? 'is-cur' : ''}" data-action="play-session" data-n="${s.n}"><span class="thumb" style="background:${s.thumb}"></span><span class="ov-text"><b>${s.title}</b><small>${sub}</small></span>${s.done ? `<span class="ov-check">${I.checkSm}</span>` : ''}</button>`;
      }).join('');
    } else if (t === 'notebook') {
      body = it.notebook.map((e) => `<div class="ov-card"><span class="ov-type">${TYPE_META[e.type].label}</span>
        ${e.type === 'highlight' ? `<p class="serif">“${esc(e.text)}”</p>` : e.type === 'response' ? `<small class="ov-q">${esc(e.question)}</small><p>${esc(e.text)}</p>` : `<p>${esc(e.text)}</p>`}
        <button type="button" class="ov-src" data-action="nb-src" data-id="${e.id}">${esc(srcLabel(e))}</button></div>`).join('') || '<p class="ov-empty">No notes yet.</p>';
    } else {
      const c = cur(), R = it.resources;
      const sess = c.contents.map((x, i) => x.kind === 'reading' ? '' : `<div class="ov-res"><span class="ov-text"><b>${x.title}</b><small>${x.sub} · ${x.meta}</small></span><button type="button" class="ov-act" data-action="${x.kind === 'extra' ? 'play-clip' : 'open-file'}" data-n="${c.n}" data-i="${i}">${x.kind === 'extra' ? 'Watch' : 'Open'}</button></div>`).join('');
      const files = (R.files || []).slice(0, 4).map((f, i) => `<div class="ov-res"><span class="ov-text"><b>${f.title}</b><small>${f.meta}</small></span><button type="button" class="ov-act" data-action="res-open" data-src="file" data-i="${i}">Open</button></div>`).join('');
      body = `${sess ? `<div class="ov-head">Session ${c.n}</div>${sess}` : ''}${files ? `<div class="ov-head">${it.id === 'event' ? 'Event files' : 'Study files'}</div>${files}` : ''}`;
    }
    return `<div class="ov-tabs">${tabs.map(([k, l]) => `<button type="button" class="${k === t ? 'is-on' : ''}" data-action="ov-tab" data-tab="${k}">${l}</button>`).join('')}
      <button type="button" class="ov-close" data-action="study-panel" aria-label="Close study panel">${I.close}</button></div><div class="ov-body">${body}</div>`;
  }
  function toggleOverlay(open) {
    state.overlay.open = open == null ? !state.overlay.open : open;
    const ov = $('.study-overlay');
    if (ov) { ov.innerHTML = renderOverlay(); ov.hidden = !state.overlay.open; }
    $$('[data-action="study-panel"].sp-chip').forEach((b) => { b.classList.toggle('is-on', state.overlay.open); b.setAttribute('aria-expanded', String(state.overlay.open)); });
  }

  function renderMain() {
    const main = $('#main');
    const v = state.view;
    $('.app').classList.toggle('is-lib', isLib());
    main.innerHTML = v === 'home' ? renderHome() : v === 'books' ? renderBooks() : v === 'studies' ? renderStudies() : v === 'events' ? renderEvents() : v === 'player' ? renderPlayer() : v === 'workbook' ? renderWorkbook() : v === 'reader' ? renderReader() : v === 'pdf' && state.mainPdf ? renderMainPdf() : renderDetail();
    main.scrollTop = 0;
    if (v === 'player') { bindScrub(); highlightChapter(); }
    syncPulses();
    if (v === 'pdf') bindPdfScroll('main');
    trackLocation();
    if (V2) v2AfterRender(); else v2RenderStepBar();
    refreshBackBtn();
    applyTheater();
    const f = $('.is-focus', main);
    if (f) requestAnimationFrame(() => f.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  }

  /* =====================================================================
     DOCKED VIDEO + MINI-PLAYER
     ===================================================================== */
  /* Placeholder video frame: every video (session or extra) gets its own crop, mirror, color and tint of the
     one still image, so moving to a different video visibly changes the picture. The tint uses the session's
     thumbnail colors so the list thumbnail and the player match. */
  const VIDEO_LOOKS = [
    // px / py: where the crop sits, from -1 (left / top edge) to 1 (right / bottom edge)
    { zoom: 1,    px: 0,    py: 0,    flip: 1,  hue: 0,   sat: 1,    bri: 1 },
    { zoom: 1.45, px: -1,   py: -.6,  flip: -1, hue: 18,  sat: 1.1,  bri: 1.05 },
    { zoom: 1.4,  px: 1,    py: .5,   flip: 1,  hue: -22, sat: .85,  bri: .95 },
    { zoom: 1.3,  px: .4,   py: -1,   flip: -1, hue: 40,  sat: 1.15, bri: 1.08 },
    { zoom: 1.5,  px: -.6,  py: 1,    flip: 1,  hue: -45, sat: .9,   bri: .9 },
    { zoom: 1.55, px: .8,   py: -.3,  flip: -1, hue: 65,  sat: 1,    bri: 1.02 },
    { zoom: 1.2,  px: -.3,  py: .4,   flip: 1,  hue: 160, sat: .7,   bri: .92 },
    { zoom: 1.6,  px: .2,   py: -.5,  flip: -1, hue: -80, sat: 1.2,  bri: 1 }
  ];
  function videoLook() {
    const m = MI();
    if (!m || !m.sessions) return '';
    const s = m.sessions[(m.current || 1) - 1];
    const seed = state.clip
      ? 3 + [...state.clip.title].reduce((a, ch) => a + ch.charCodeAt(0), 0)
      : s.n - 1 + (m.id === 'event' ? 3 : 0);
    const L = VIDEO_LOOKS[seed % VIDEO_LOOKS.length];
    // Pan only as far as the zoom allows, so the frame always stays fully covered (no gaps at the edges)
    const reach = ((L.zoom - 1) / (2 * L.zoom)) * 100;
    const tx = (L.px * reach).toFixed(2), ty = (L.py * reach).toFixed(2);
    return `style="--v-zoom:${L.zoom};--v-tx:${tx}%;--v-ty:${ty}%;--v-flip:${L.flip};--v-filter:hue-rotate(${L.hue}deg) saturate(${L.sat}) brightness(${L.bri});--v-tint:${s.thumb}"`;
  }

  function soundBars() {
    return `<span class="sound-bars ${state.playing ? 'is-on' : ''}" data-bind="bars" aria-label="${state.playing ? 'Audio playing' : 'Paused'}"><i></i><i></i><i></i><i></i></span>`;
  }

  function renderDock() {
    const dock = $('#pane-dock'), mini = $('#mini');
    const showDock = state.docked && state.paneOpen && !FLOAT_VIDEO;
    const showMini = state.docked && (!state.paneOpen || FLOAT_VIDEO); // V2 + test variants: the video always floats over the main view
    dock.hidden = !showDock;
    mini.hidden = !showMini;
    if (!state.docked) { dock.innerHTML = ''; mini.innerHTML = ''; return; }
    const m = playerMedia(), pct = (m.obj.watched / m.secs) * 100;
    const pp = `<span data-bind="play-ico">${state.playing ? I.pause : I.play}</span>`;
    const ppLabel = state.playing ? 'Pause' : 'Play';
    const ec = state.ended ? endcardHTML() : '';
    const sub = state.clip ? `${MI().title} · Extra` : `${MI().title} · <span data-bind="live">${state.playing ? 'Playing' : 'Paused'}</span>`;

    if (showDock && state.dockBar) {
      dock.className = 'pane-dock is-bar';
      dock.innerHTML = `
        <button type="button" class="dock-thumb" data-action="toggle-play" aria-label="${ppLabel}" data-bind="play-btn-wrap"><span class="dock-thumb-bg" ${videoLook()}></span>${pp}</button>
        <span class="dock-bar-text">
          <b>${esc(mediaTitle())}</b>
          <span class="dock-bar-line"><span class="mini-bar"><i data-bind="fill" style="width:${pct}%"></i></span><small data-bind="time">${fmt(m.obj.watched)} / ${fmt(m.secs)}</small></span>
        </span>
        ${soundBars()}
        <button type="button" class="icon-btn sm" data-action="toggle-play" data-bind="play-btn" aria-label="${ppLabel}">${state.playing ? I.pause : I.play}</button>
        <button type="button" class="icon-btn sm" data-action="dock-unbar" aria-label="Expand video" data-tip="Expand video" data-tip-pos="bottom">${I.chevron}</button>
        <button type="button" class="icon-btn sm" data-action="dock-close" aria-label="Close video" data-tip="Close video" data-tip-pos="bottom-end">${I.close}</button>`;
    } else if (showDock) {
      dock.className = 'pane-dock';
      dock.innerHTML = `
        <div class="dock-video ${state.playing ? 'is-playing' : ''}" data-action="toggle-play">
          <div class="video-bg" ${videoLook()}></div>
          <div class="dock-controls">
            <button type="button" class="seek-btn" data-action="seek-rel" data-d="-10" aria-label="Back 10 seconds" data-tip="Back 10 seconds" data-tip-pos="bottom">${I.back10}</button>
            <button type="button" class="center-btn sm" data-action="toggle-play" data-bind="play-btn" aria-label="${ppLabel}">${state.playing ? I.pause : I.play}</button>
            <button type="button" class="seek-btn" data-action="seek-rel" data-d="10" aria-label="Forward 10 seconds" data-tip="Forward 10 seconds" data-tip-pos="bottom">${I.fwd10}</button>
          </div>
          <span class="dock-time" data-bind="time">${fmt(m.obj.watched)} / ${fmt(m.secs)}</span>
          <span class="dock-progress"><i data-bind="fill" style="width:${pct}%"></i></span>
          <div class="endcard sm" data-bind="endcard" ${ec ? '' : 'hidden'} data-action="noop">${ec}</div>
        </div>
        <div class="dock-info">
          <span class="dock-text"><b>${esc(mediaTitle())}</b><small>${sub}</small></span>
          <span class="dock-actions">
            <button type="button" class="icon-btn sm" data-action="dock-bar" aria-label="Collapse to bar" data-tip="Collapse to bar" data-tip-pos="bottom">${I.chevUp}</button>
            <button type="button" class="icon-btn sm" data-action="dock-expand" aria-label="Open in main view" data-tip="Open in main view" data-tip-pos="bottom">${I.external}</button>
            <button type="button" class="icon-btn sm" data-action="dock-close" aria-label="Close video" data-tip="Close video" data-tip-pos="bottom-end">${I.close}</button>
          </span>
        </div>`;
    }

    if (showMini) {
      mini.innerHTML = `
        <div class="mini-video ${state.playing ? 'is-playing' : ''}">
          <div class="video-bg" ${videoLook()}></div>
          <div class="mini-grip" data-bind="mini-grip" aria-hidden="true"></div>
          <div class="mini-resize" title="Drag to resize" aria-hidden="true"></div>
          <button type="button" class="center-btn sm" data-action="toggle-play" data-bind="play-btn" aria-label="${ppLabel}">${state.playing ? I.pause : I.play}</button>
          <button type="button" class="mini-btn mini-expand" data-action="dock-expand" aria-label="Expand video" data-tip="Expand video" data-tip-pos="bottom">${I.fullscreen}</button>
          <button type="button" class="mini-btn mini-close" data-action="dock-close" aria-label="Close video" data-tip="Close video" data-tip-pos="bottom-end">${I.close}</button>
          <div class="mini-foot"><b>${esc(mediaTitle())}</b><small data-bind="time">${fmt(m.obj.watched)} / ${fmt(m.secs)}</small></div>
          <span class="dock-progress"><i data-bind="fill" style="width:${pct}%"></i></span>
          <div class="endcard sm" data-bind="endcard" ${ec ? '' : 'hidden'} data-action="noop">${ec}</div>
        </div>`;
      positionMini();
    }
    syncPulses();
  }

  function positionMini() {
    const mini = $('#mini');
    if (mini.hidden) return;
    // Layout offsets (relative to .workspace), so it also works under CSS zoom
    const m = $('#main');
    const sb = $('#v2-stepbar'); // keep the mini-player above the V2 completion bar
    const left = m.offsetLeft, right = m.offsetLeft + m.offsetWidth, bottom = m.offsetTop + m.offsetHeight - (sb ? sb.offsetHeight : 0);
    const w = state.miniW, h = mini.offsetHeight || Math.round(w * 9 / 16);
    mini.style.width = w + 'px';
    let x, y;
    if (state.mini) { x = state.mini.x; y = state.mini.y; }
    else { x = right - w - 16; y = bottom - h - 16; }
    x = Math.min(right - w - 8, Math.max(left + 8, x));
    y = Math.min(bottom - h - 8, Math.max(8, y));
    mini.style.left = x + 'px';
    mini.style.top = y + 'px';
  }

  // Drag the mini-player
  document.addEventListener('pointerdown', (e) => {
    const mini = e.target.closest('#mini');
    if (!mini || e.target.closest('button')) return;
    const grip = e.target.closest('.mini-resize');
    if (grip) { // resize from the top-left corner, keeping the bottom-right corner anchored
      e.preventDefault();
      const s0 = { x: e.clientX, w: state.miniW, l: mini.offsetLeft, t: mini.offsetTop, h: mini.offsetHeight };
      grip.setPointerCapture(e.pointerId);
      const m = $('#main');
      const maxMini = Math.min(640, m.offsetWidth - 32);
      const mv = (ev) => {
        const w = Math.round(Math.max(320, Math.min(maxMini, s0.w + (s0.x - ev.clientX))));
        const h = Math.round(w * 9 / 16) + (s0.h - Math.round(s0.w * 9 / 16));
        state.miniW = w;
        state.mini = { x: s0.l + s0.w - w, y: s0.t + s0.h - h };
        positionMini();
      };
      const upr = () => { grip.removeEventListener('pointermove', mv); grip.removeEventListener('pointerup', upr); };
      grip.addEventListener('pointermove', mv);
      grip.addEventListener('pointerup', upr);
      return;
    }
    const start = { x: e.clientX, y: e.clientY, l: mini.offsetLeft, t: mini.offsetTop };
    mini.setPointerCapture(e.pointerId);
    mini.classList.add('is-dragging');
    const move = (ev) => {
      state.mini = { x: start.l + ev.clientX - start.x, y: start.t + ev.clientY - start.y };
      positionMini();
    };
    const up = () => { mini.classList.remove('is-dragging'); mini.removeEventListener('pointermove', move); mini.removeEventListener('pointerup', up); };
    mini.addEventListener('pointermove', move);
    mini.addEventListener('pointerup', up);
  });

  /* =====================================================================
     RIGHT PANE CHROME
     ===================================================================== */
  function buildChrome() {
    $('#pane-sizes').innerHTML = Object.entries(RANGES).map(([k, r], i, arr) => `
      <button type="button" class="size-btn" data-action="pane-width" data-range="${k}" aria-label="${r.label} (${r.def}px)" data-tip="${r.label}" data-tip-pos="${i === arr.length - 1 ? 'bottom-end' : 'bottom'}">${I[r.icon]}</button>`).join('');
    $('#strip').innerHTML = `
      <button type="button" class="strip-toggle" id="pane-toggle" data-action="pane-toggle" aria-controls="pane" data-tip-pos="${PANE_LEFT ? 'right' : 'left'}"></button>
      <button type="button" class="strip-ring" id="strip-ring" data-action="pane-tab" data-tab="sessions" aria-controls="pane">
        <span class="ring-wrap">
          <svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true">
            <circle cx="18" cy="18" r="14" fill="none" stroke="var(--border)" stroke-width="3.5"/>
            <circle id="ring-arc" cx="18" cy="18" r="14" fill="none" stroke="var(--brand)" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="87.96" stroke-dashoffset="87.96" transform="rotate(-90 18 18)"/>
          </svg>
          <span class="ring-num" id="ring-num" aria-hidden="true"></span>
        </span>
        <span class="ring-label" id="ring-label"></span>
      </button>
      <div class="strip-tabs" role="tablist" aria-orientation="vertical" aria-label="Panel tabs">
        ${visibleTabs().map((k) => [k, TABS[k]]).map(([k, t]) => `
          <button type="button" class="strip-tab" role="tab" data-action="pane-tab" data-tab="${k}" aria-controls="pane">
            <span class="strip-ico">${I[t.icon]}${k === 'notebook' ? '<span class="badge" id="nb-badge"></span>' : ''}</span>
            <span class="strip-lbl">${tabLabel(k)}</span>
          </button>`).join('')}
      </div>`;
  }

  function renderPaneHead() {
    const left = $('#pane-head-left'), tools = $('#pane-tools');
    if (state.pdf) {
      left.innerHTML = `<button type="button" class="icon-btn sm" data-action="pdf-close" aria-label="Back to ${tabLabel(state.pdfPrev ? state.pdfPrev.tab : state.tab)}">${I.back}</button>
        <h2 id="pane-title" class="pdf-title">${esc(state.pdf.title)}</h2>`;
      tools.innerHTML = `
        <button type="button" class="btn-chip" data-action="open-main" aria-label="Open in main view" data-tip="Open in main view" data-tip-pos="bottom-end">${I.external}<span>Open in main view</span></button>`;
      return;
    }
    tools.innerHTML = '';
    if (state.tab === 'resources' && state.resView) {
      const titles = { files: 'Study files', extras: 'Author extras', bibles: 'Bibles', store: 'Pairs well with this study' };
      left.innerHTML = `<button type="button" class="icon-btn sm" data-action="res-back" aria-label="Back to Resources">${I.back}</button><h2 id="pane-title" class="pdf-title">${titles[state.resView]}</h2>`;
      return;
    }
    left.innerHTML = `<h2 id="pane-title">${tabLabel(state.tab)}</h2>`;
  }

  // Apply the pane width (no re-render; CSS handles reflow within a range)
  function applyWidth() {
    const pane = $('#pane');
    const r = rangeOf(state.paneW);
    pane.style.setProperty('--pw', state.paneW + 'px');
    pane.dataset.width = r;
    $$('.size-btn').forEach((b) => {
      const on = b.dataset.range === r;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
      if (b.dataset.range === 'wide') {
        const off = isSmall();
        b.setAttribute('aria-disabled', String(off));
        b.dataset.tip = off ? 'Wide needs a larger window' : 'Wide';
      }
    });
    const d = $('#pane-divider');
    d.setAttribute('aria-valuemin', PANE_MIN);
    d.setAttribute('aria-valuemax', maxW());
    d.setAttribute('aria-valuenow', state.paneW);
    d.setAttribute('aria-valuetext', `${state.paneW} pixels, ${RANGES[r].label}`);
    if (!$('#mini').hidden) positionMini();
    fitPdf('pane'); fitPdf('main'); fitPdf('doc');
  }

  // V2: when the main view + right document pane leave too little room, the left pane opens as an overlay
  function v2PaneMode() {
    if (!V2) return;
    const room = winW() - 56 - state.paneW - (state.docPdf ? (state.docW || docDefW()) : 0);
    $('.app').classList.toggle('pane-overlay', !!state.docPdf && room < 720);
  }
  function updateChrome() {
    v2PaneMode();
    const pane = $('#pane');
    pane.classList.toggle('is-open', state.paneOpen);
    pane.setAttribute('aria-hidden', String(!state.paneOpen));
    pane.inert = !state.paneOpen;
    $('#pane-divider').hidden = !state.paneOpen;
    applyWidth();
    renderPaneHead();
    renderPaneFoot();
    renderDock();
    const tog = $('#pane-toggle');
    tog.innerHTML = state.paneOpen ? I.panelClose : I.panelOpen;
    tog.dataset.tip = `${state.paneOpen ? 'Hide' : 'Show'} panel ${SHORTCUT}`;
    tog.setAttribute('aria-label', `${state.paneOpen ? 'Hide' : 'Show'} panel`);
    tog.setAttribute('aria-expanded', String(state.paneOpen));
    $$('.strip-tab').forEach((b) => { const on = state.paneOpen && b.dataset.tab === state.tab; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
    updateBadge();
    updateRing();
  }

  function updateBadge() {
    const n = IT().notebook.length, b = $('#nb-badge');
    if (!b) return;
    b.textContent = n;
    b.hidden = n === 0;
    b.setAttribute('aria-label', `${n} notebook entries`);
  }

  function updateRing() {
    const pct = studyProgress(), it = IT();
    $('#ring-arc').setAttribute('stroke-dashoffset', String(87.96 * (1 - pct)));
    if (isBook()) {
      const ch = chapterOf(state.page);
      $('#ring-num').textContent = ch.n;
      $('#ring-label').innerHTML = `Chapter ${ch.n}<br>of ${it.chapters.length}`;
      delete $('#strip-ring').dataset.tip;
      $('#strip-ring').setAttribute('aria-label', `Chapter ${ch.n} of ${it.chapters.length}. ${state.paneOpen && state.tab === 'sessions' ? 'Close' : 'Open'} Contents`);
    } else {
      // Ring shows sessions completed (number) and overall completion (arc)
      $('#ring-num').textContent = doneCount();
      $('#ring-label').innerHTML = `of ${TOTAL()}`;
      $('#strip-ring').dataset.tip = `${doneCount()} of ${TOTAL()} sessions complete · ${Math.round(pct * 100)}%`;
      $('#strip-ring').dataset.tipPos = 'right';
      $('#strip-ring').setAttribute('aria-label', `${doneCount()} of ${TOTAL()} sessions complete, ${Math.round(pct * 100)}% of the study. ${state.paneOpen && state.tab === 'sessions' ? 'Close' : 'Open'} Sessions`);
    }
  }

  /* ---------- Divider drag ---------- */
  function setPaneW(w, animate) {
    const pane = $('#pane');
    pane.classList.toggle('no-anim', !animate);
    state.paneW = clampW(w);
    applyWidth();
  }
  (function bindDivider() {
    const d = $('#pane-divider');
    d.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      d.setPointerCapture(e.pointerId);
      const startX = e.clientX, startW = state.paneW;
      document.body.classList.add('is-resizing');
      const move = (ev) => setPaneW(startW + (PANE_LEFT ? ev.clientX - startX : startX - ev.clientX), false);
      const up = () => {
        document.body.classList.remove('is-resizing');
        d.removeEventListener('pointermove', move);
        d.removeEventListener('pointerup', up);
        syncURL();
      };
      d.addEventListener('pointermove', move);
      d.addEventListener('pointerup', up);
    });
    d.addEventListener('dblclick', () => { setPaneW(RANGES[rangeOf(state.paneW)].def, true); syncURL(); });
    d.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 40 : 16;
      const grow = PANE_LEFT ? 'ArrowRight' : 'ArrowLeft', shrink = PANE_LEFT ? 'ArrowLeft' : 'ArrowRight'; // the divider moves the way the arrow points
      if (e.key === grow) { e.preventDefault(); setPaneW(state.paneW + step, true); syncURL(); }
      if (e.key === shrink) { e.preventDefault(); setPaneW(state.paneW - step, true); syncURL(); }
      if (e.key === 'Enter') { setPaneW(RANGES[rangeOf(state.paneW)].def, true); syncURL(); }
    });
  })();
  window.addEventListener('resize', () => {
    if (state.paneW > maxW()) {
      setPaneW(rangeOf(state.paneW) === 'wide' ? RANGES.medium.def : maxW(), true);
      syncURL();
    } else applyWidth();
    positionMini();
    v2PaneMode();
  });

  /* =====================================================================
     SESSIONS TAB (and eBook Contents)
     ===================================================================== */
  const liveLabel = () => (state.playing ? 'Playing' : 'Paused');
  function rowSub(s) {
    const it = IT();
    if (GROUPED) return s.n === it.current && !s.done ? (s.watched > 0 || isLoaded(s) ? 'In progress' : 'Up next') : null;
    if (s.n === it.current && !s.done) {
      if (isLoaded(s)) return `Now playing · ${minsLeft(s)} min left`;
      if (s.watched > 0) return `In progress · ${minsLeft(s)} min left`;
      return `Up next · ${s.min} min`;
    }
    if (isLoaded(s)) return `Now playing · ${s.min} min`;
    return null;
  }
  function counts(s) {
    const reading = s.contents.some((x) => x.kind === 'reading');
    const vids = 1 + s.contents.filter((x) => x.kind === 'extra').length;
    const files = s.contents.filter((x) => x.kind === 'file').length;
    return `<span class="count" aria-label="${vids} videos">${I.vidSm}${vids}</span>${reading ? `<span class="count" aria-label="5 readings">${I.bookSm}5</span>` : ''}${files ? `<span class="count" aria-label="${files} files">${I.layersSm}${files}</span>` : ''}`;
  }
  // Live "• Playing / • Paused" control on the child video row — click to pause/resume
  const liveBtn = () => `<button type="button" class="live live-btn" data-action="toggle-play" aria-label="${state.playing ? 'Pause' : 'Resume'} video"><span data-bind="live">${liveLabel()}</span></button>`;
  const MORE_AFTER = 3; // Compact + Medium show 3 items after the video, then "+N more"

  function contentRow(s, x, i, isMore) {
    const map = {
      reading: { action: 'open-workbook', data: `data-page="${x.page}"`, btn: 'Open', tile: `<span class="ci-tile reading">${I.book}</span>` },
      extra: { action: 'play-clip', data: `data-n="${s.n}" data-i="${i}"`, btn: 'Watch', tile: `<span class="ci-tile extra">${I.layers}<span class="ci-badge play">${I.playSm}</span></span>` },
      file: { action: 'open-file', data: `data-n="${s.n}" data-i="${i}"`, btn: 'Open', tile: `<span class="ci-tile extra">${I.layers}<span class="ci-badge dl">${I.dlSm}</span></span>` }
    }[x.kind];
    const playingThis = hasVideo() && state.clip && state.clip.n === s.n && state.clip.i === i;
    const btnCls = x.kind === 'reading' ? 'w-not-compact' : 'w-wide';
    const viewing = NOW_DOT && ((playingThis && state.view === 'player') || ciViewing(s, x));
    const clipFloating = FLOAT_VIDEO && !V2 && playingThis && state.docked && state.view !== 'player'; // floating extra → back to the main view
    return `<li class="ci ${isMore ? 'is-more' : ''} ${viewing ? 'is-viewing' : ''}">
      <button type="button" class="ci-main" data-action="${clipFloating ? 'dock-expand' : map.action}" ${map.data} aria-label="${clipFloating ? 'Open' : map.btn} ${esc(x.title)}${clipFloating ? ' in the main view' : ''}" ${viewing ? 'aria-current="true"' : ''}>
        ${map.tile}
        <span class="ci-text"><b>${x.title}</b><small class="w-normal">${x.sub} · ${x.meta}</small><small class="w-wide">${x.sub}</small></span>
        <span class="ci-meta w-wide">${x.meta}</span>
        ${playingThis ? '' : `<span class="ci-chev ${x.kind === 'reading' ? 'w-compact' : 'w-not-wide'}">${I.chevRight}</span>`}
      </button>
      ${playingThis ? `${liveBtn()}<span class="ci-chev w-not-wide" aria-hidden="true">${I.chevRight}</span>` : `<button type="button" class="btn-outline sm ci-btn ${btnCls}" data-action="${map.action}" ${map.data} tabindex="-1" aria-hidden="true">${map.btn}</button>`}
    </li>`;
  }
  function videoRow(s) {
    const isCur = s.n === IT().current, loaded = isLoaded(s);
    const inProg = (s.watched > 0 && s.watched < s.secs && (!s.done || isCur)) || (NOW_DOT && loaded); // test variants: loaded video always shows a ticking time
    const bar = inProg ? `<span class="mini-bar"><i ${isCur ? 'data-bind="vid-fill"' : ''} style="width:${(s.watched / s.secs) * 100}%"></i></span>` : '';
    const sub = inProg ? `<small class="accent w-not-compact" ${isCur ? 'data-bind="vid-sub"' : ''}>${fmt(s.watched)} of ${fmt(s.secs)}</small>` : `<small class="w-not-compact">${s.done ? 'Watched' : 'Not started'}</small>`;
    // Active whenever this session's video is in the main view — including a fresh load where nothing has played yet
    const viewing = NOW_DOT && state.view === 'player' && !state.clip && sameItem() && s.n === IT().current;
    // Test variants: the video is floating over another item → clicking its row brings it back to the main view
    const floatingHere = FLOAT_VIDEO && !V2 && loaded && state.docked && state.view !== 'player';
    return `<li class="ci ci-video ${loaded ? 'is-playing' : ''} ${viewing ? 'is-viewing' : ''}">
      <button type="button" class="ci-main" data-action="${floatingHere ? 'dock-expand' : loaded || viewing ? 'toggle-play' : 'play-session'}" data-n="${s.n}" aria-label="${floatingHere ? 'Open' : loaded || viewing ? (state.playing ? 'Pause' : 'Play') : 'Watch'} Session ${s.n} video${floatingHere ? ' in the main view' : ''}">
        <span class="ci-tile vid">${NOW_DOT && loaded && state.playing ? I.pause : I.playSm}</span><span class="ci-text"><b>Session video</b>${sub}${bar}</span><span class="ci-meta w-wide">${s.min} min</span>
      </button>
      ${loaded ? liveBtn() : `<button type="button" class="btn-outline sm ci-btn w-not-compact" data-action="play-session" data-n="${s.n}" tabindex="-1" aria-hidden="true">Watch</button>`}
    </li>`;
  }
  // Now-viewing dot (test variants): pulses on the playing video, steady on the item open in the main view
  const nowDot = (pulse) => `<span class="play-dot now-dot ${pulse ? '' : 'is-steady'}" role="img" aria-label="${pulse ? 'Playing' : 'Viewing'}"></span>`;
  // Is this (non-video) session item the one being viewed right now?
  function ciViewing(s, x) {
    if (x.kind === 'reading') return state.view === 'workbook' && wbSessionOf(state.wbPage || continuePage().page) === s.n;
    if (x.kind === 'file') {
      const t = state.view === 'pdf' && state.mainPdf ? state.mainPdf.title : state.pdf ? state.pdf.title : null;
      return !!t && (t === x.title || (/^Discussion questions/.test(x.title) && t === `Discussion questions · session ${s.n}`));
    }
    return false;
  }
  // Key of the session video / extra that's loaded and playing (it may be floating while a document is viewed)
  function playingKey() {
    if (!state.playing || !hasVideo() || state.mediaItem !== state.item) return null;
    return state.clip ? `extra-${state.clip.n}-${state.clip.i}` : `video-${IT().current}`;
  }
  // V2: the session whose piece is open in the main view (falls back to the current session)
  function viewingN() {
    const k = v2ActiveKey();
    if (k) return +k.split('-')[1];
    if (state.view === 'workbook') return wbSessionOf(state.wbPage || continuePage().page);
    return IT().current;
  }
  function sessionRow(s) {
    const it = IT(), isCur = s.n === it.current, expandable = s.contents.length > 0;
    const open = expandable && it.expanded.has(s.n), sub = rowSub(s);
    const status = s.done && V3 ? `<span class="sess-status done has-num" aria-label="Session ${s.n}, completed">${s.n}<span class="done-badge" aria-hidden="true">${I.check}</span></span>` // V3: completed sessions keep their number
      : s.done ? `<span class="sess-status done" aria-label="Completed">${I.check}</span>`
      : `<span class="sess-status ${isCur ? 'current' : ''}" aria-label="Session ${s.n}, ${isCur ? 'current' : 'not started'}">${s.n}</span>`;
    const nItems = 1 + s.contents.length;
    const prog = !GROUPED && sub && s.watched > 0 && s.watched < s.secs ? `<span class="mini-bar row-bar w-not-compact"><i data-bind="row-fill" style="width:${(s.watched / s.secs) * 100}%"></i></span>` : '';
    const v2Count = GROUPED && expandable ? v2CountLabel(s) : null;
    const meta = sub
      ? `<small class="accent"><span class="w-compact" ${GROUPED ? '' : 'data-bind="row-sub-c"'}>${GROUPED ? sub : s.watched > 0 && !s.done ? `${minsLeft(s)} min left` : `${s.min} min`}</span><span class="w-not-compact" data-bind="row-sub">${sub}</span></small>${prog}`
      : v2Count ? `<small><span class="w-compact">${s.min} min</span><span class="w-not-compact">${s.min} min · ${v2Count}</span></small>`
      : `<small><span class="w-compact">${s.min} min</span><span class="w-normal">${s.min} min${s.done && !expandable ? ' · Watched' : ''}${expandable ? ` · ${nItems} items` : ''}</span><span class="w-wide">${s.min} min${s.done ? ' · Watched' : ''}${counts(s)}</span></small>`;
    const text = `<span class="sess-text"><b>${s.title}</b><span class="sess-summary w-wide">${s.summary}</span>${s.time ? `<small class="sess-when">${s.time} · ${s.speaker}</small>` : ''}${meta}</span>`;
    const cls = `sess ${isCur ? 'is-current' : ''} ${open ? 'is-open' : ''} ${V2 && viewingN() === s.n ? 'is-viewing' : ''}`;
    // Grouped list: thumbnails only on video items — a session that is just a video (e.g. the Introduction) is one
    const videoOnlyThumb = GROUPED && (!V2 || V3) && !expandable ? `<span class="v2-thumb sess-vthumb w-not-compact" style="background:${s.thumb}"><span>${I.playSm}</span></span>` : '';
    const thumb = GROUPED ? videoOnlyThumb : `<span class="thumb" style="background:${s.thumb}"></span>`;
    if (!expandable) {
      return `<li class="${cls}"><button type="button" class="sess-row" data-action="${isLoaded(s) ? 'toggle-play' : 'play-session'}" data-n="${s.n}" aria-label="${isLoaded(s) ? (state.playing ? 'Pause' : 'Resume') : 'Play'} ${esc(s.title)}">${status}${thumb}${text}${isLoaded(s) ? `<span class="play-dot ${NOW_DOT && !state.playing ? 'is-steady' : ''}" aria-hidden="true"></span>` : ''}<span class="row-play" aria-hidden="true">${isLoaded(s) && state.playing ? I.pause : I.playSm}</span></button></li>`;
    }
    const more = s.contents.length - MORE_AFTER;
    const moreOpen = it.moreOpen && it.moreOpen.has(s.n);
    const hidden = more > 0 ? s.contents.slice(MORE_AFTER) : [];
    return `<li class="${cls}">
      <div class="sess-head">
        <button type="button" class="sess-row" data-action="toggle-session" data-n="${s.n}" aria-expanded="${open}" aria-controls="sess-${s.n}-items">${status}${thumb}${text}<span class="hover-slot" aria-hidden="true"></span><span class="chev" aria-hidden="true">${I.chevron}</span></button>
        ${isLoaded(s) ? `<button type="button" class="play-dot-btn ${state.playing ? '' : 'is-paused'}" data-action="toggle-play" aria-label="${state.playing ? 'Pause' : 'Resume'} ${esc(s.title)}"><span class="play-dot"></span></button>` : ''}
        ${GROUPED ? '' : !isLoaded(s) ? `<button type="button" class="hover-play" data-action="play-session" data-n="${s.n}" aria-label="Play ${esc(s.title)}">${I.playSm}</button>`
          : !state.playing ? `<button type="button" class="hover-play" data-action="toggle-play" aria-label="Resume ${esc(s.title)}">${I.playSm}</button>` : ''}
      </div>
      ${GROUPED ? `<div class="ci-list v2-items" id="sess-${s.n}-items" ${open ? '' : 'hidden'}>${renderV2Items(s)}</div></li>` : ''}
      ${GROUPED ? '' : `<ul class="ci-list ${moreOpen ? 'show-more' : ''}" id="sess-${s.n}-items" ${open ? '' : 'hidden'}>
        ${videoRow(s)}${s.contents.map((x, i) => contentRow(s, x, i, i >= MORE_AFTER)).join('')}
        ${more > 0 && !moreOpen ? `<li class="ci-more w-not-wide"><button type="button" class="link-btn more-link" data-action="ci-more" data-n="${s.n}"><span class="w-compact">+${more} more</span><span class="w-normal">+${more} more · ${hidden.map((x) => x.title).join(', ')}</span></button></li>` : ''}
      </ul></li>`}`;
  }
  function upNextCard() {
    const it = IT(), c = cur();
    const next = c.done || c.watched > 0 || isLoaded(c) ? it.sessions[c.n] : null;
    if (!next) return '';
    const reading = readingFor(c);
    return `<section class="upnext-card">
      <div class="overline">Up next · Session ${next.n}</div>
      <div class="un-row"><span class="thumb w-not-compact" style="background:${next.thumb}"></span>
        <span class="un-text"><b>${next.title}</b><small>${next.time ? `${next.time} · ` : ''}${next.min} min${reading ? ' · starts after Day 5' : ''}</small></span></div>
      <button type="button" class="btn-outline block" data-action="play-session" data-n="${next.n}">Play Session ${next.n}</button>
    </section>`;
  }
  function renderSessionsTab() {
    const it = IT(), S = it.sessions, done = doneCount();
    const list = it.days
      ? `<ol class="days">${it.days.map((d) => `<li class="day"><h3 class="day-head">${d.label}</h3><ol class="sess-list">${S.slice(d.from - 1, d.to).map(sessionRow).join('')}</ol></li>`).join('')}</ol>`
      : `<ol class="sess-list">${S.map(sessionRow).join('')}</ol>`;
    return `<div class="sess-top"><span>${S.length} sessions · ${done} complete${it.days ? ` · ${it.days.length} days` : ''}</span>
      <div class="bar" aria-hidden="true"><i style="width:${(done / S.length) * 100}%"></i></div><span class="pct">${Math.round((done / S.length) * 100)}%</span></div>${list}`; // Up next card removed for now (upNextCard() kept for later)
  }
  function renderContentsTab() {
    const it = ITEMS.ebook, cc = chapterOf(state.page);
    return `<ol class="sess-list">${it.chapters.map((c) => {
      const on = c.n === cc.n;
      return `<li class="sess ${on ? 'is-current' : ''}"><button type="button" class="sess-row" data-action="ebook-page" data-page="${c.page}" ${on ? 'aria-current="true"' : ''}>
        <span class="sess-status ${on ? 'current' : ''}">${c.n}</span><span class="sess-text"><b>${c.title}</b><small class="${on ? 'accent' : ''}">${on ? `Reading · p. ${state.page}` : `p. ${c.page}`}</small></span></button></li>`;
    }).join('')}</ol>`;
  }

  /* =====================================================================
     NOTEBOOK TAB
     ===================================================================== */
  const NB = () => state.nb;
  const nbTypes = () => (isBook() || IT().notebook.some((e) => e.type === 'bookmark') ? ['highlight', 'note', 'bookmark', 'response', 'markup'].filter((t) => isBook() ? ['highlight', 'note', 'bookmark'].includes(t) : true) : ['highlight', 'note', 'response', 'markup']);
  const nbCurrentGroup = () => (isBook() ? chapterOf(state.page).n : IT().current);
  function nbExpanded() {
    const it = IT();
    if (!it.nbExpanded) it.nbExpanded = new Set([nbCurrentGroup()]);
    return it.nbExpanded;
  }
  function srcLabel(e) {
    const s = e.src;
    if (s.kind === 'video') return `Session ${s.n} · Video ${fmt(s.t)}`;
    if (s.kind === 'workbook') return s.day ? `Session ${s.n} · Day ${s.day}` : `Workbook p. ${s.page}`;
    if (s.kind === 'bible') return s.ref;
    if (s.kind === 'pdf') return `${s.title} · p. ${s.page}`;
    const ch = chapterOf(s.page).n;
    return e.type === 'bookmark' ? `Chapter ${ch}, p. ${s.page}` : `Ch. ${ch} · p. ${s.page}`;
  }
  function srcShort(e) {
    const s = e.src;
    if (s.kind === 'video') return fmt(s.t);
    if (s.kind === 'bible') return s.ref.split(' ').pop();
    return `p. ${s.page}`;
  }
  const srcIcon = (e) => (e.src.kind === 'video' ? I.vidXs : e.src.kind === 'bible' ? I.bible : e.src.kind === 'pdf' ? I.file : I.bookXs);
  const groupTitle = (g) => (isBook() ? `Chapter ${g} · ${ITEMS.ebook.chapters[g - 1].title}` : `Session ${g} · ${IT().sessions[g - 1].title}`);

  function nbFiltered() {
    const nb = NB(), q = nb.q.trim().toLowerCase();
    return IT().notebook.filter((e) =>
      (nb.filter === 'all' || e.type === nb.filter) &&
      (nb.filter !== 'highlight' || !nb.color || e.color === nb.color) &&
      (!q || [e.text, e.note, e.question, srcLabel(e)].join(' ').toLowerCase().includes(q)));
  }
  function nbMenu(e) {
    if (NB().menuId !== e.id) return '';
    return `<div class="nb-menu" role="menu" data-action="noop">
      ${e.src.kind === 'video' ? `<button type="button" role="menuitem" data-action="nb-src" data-id="${e.id}">${I.playOutline}Play from ${fmt(e.src.t)}</button>` : ''}
      <button type="button" role="menuitem" data-action="nb-edit" data-id="${e.id}">${I.edit}Edit</button>
      <button type="button" role="menuitem" data-action="nb-copy" data-id="${e.id}">${I.copy}Copy</button>
      <hr><button type="button" role="menuitem" class="danger" data-action="nb-delete" data-id="${e.id}">${I.trash}Delete ${TYPE_META[e.type].label.toLowerCase()}</button>
    </div>`;
  }
  function nbBody(e) {
    if (NB().editing === e.id) {
      const val = e.type === 'highlight' ? e.note || '' : e.text;
      return `${e.type === 'highlight' ? `<p class="nb-quote" style="--hl:${COLORS[e.color].bg}">“${esc(e.text)}”</p>` : ''}
        ${e.type === 'response' ? `<small class="nb-q">${esc(e.question)}</small>` : ''}
        <textarea class="nb-edit" id="nb-edit" rows="3" aria-label="Edit ${TYPE_META[e.type].label.toLowerCase()}" placeholder="${e.type === 'highlight' ? 'Add a note to this highlight' : 'Write a note'}">${esc(val)}</textarea>
        <div class="nb-edit-actions"><button type="button" class="link-btn" data-action="nb-cancel" data-id="${e.id}">Cancel</button><button type="button" class="btn-save" data-action="nb-save" data-id="${e.id}">Save</button></div>`;
    }
    if (e.type === 'highlight') return `<p class="nb-quote" style="--hl:${COLORS[e.color].bg}">“${esc(e.text)}”</p>${e.note ? `<p class="nb-attached">${I.pen}${esc(e.note)}</p>` : ''}`;
    if (e.type === 'response') return `<small class="nb-q">${esc(e.question)}</small><p class="nb-text">${esc(e.text)}</p>`;
    if (e.type === 'markup') return `<div class="nb-markup">${markupThumb()}<p class="nb-text">${esc(e.text)}</p></div>`;
    return `<p class="nb-text">${esc(e.text)}</p>`;
  }
  function nbCard(e) {
    const m = TYPE_META[e.type];
    return `<article class="nb-card ${NB().menuId === e.id ? 'menu-open' : ''} ${NB().editing === e.id ? 'is-editing' : ''}" data-entry="${e.id}">
      <header><span class="nb-type">${I[m.icon]}${m.label}</span>
        <button type="button" class="nb-more" data-action="nb-menu" data-id="${e.id}" aria-label="More actions for this ${m.label.toLowerCase()}" aria-haspopup="menu" aria-expanded="${NB().menuId === e.id}">${I.more}</button>
        ${nbMenu(e)}</header>
      ${nbBody(e)}
      <button type="button" class="nb-src" data-action="nb-src" data-id="${e.id}" aria-label="${e.src.kind === 'video' ? 'Play from' : 'Open'} ${esc(srcLabel(e))}">${srcIcon(e)}<span>${esc(srcLabel(e))}</span>${I.arrowUR}</button>
    </article>`;
  }
  function nbRow(e) {
    const m = TYPE_META[e.type];
    const text = e.type === 'highlight' ? `“${e.text}”` : e.type === 'response' ? e.question : e.text;
    return `<button type="button" class="nb-row ${e.type === 'highlight' ? 'is-hl' : ''}" style="${e.color ? `--bar:${COLORS[e.color].solid}` : ''}" data-action="nb-src" data-id="${e.id}" aria-label="${m.label}: ${esc(text)}. Open ${esc(srcLabel(e))}">
      <span class="nb-row-ico">${I[m.icon]}</span><span class="nb-row-ref">${esc(srcShort(e))}</span><span class="nb-row-text ${e.type === 'highlight' ? 'serif' : ''}">${esc(text)}</span>${I.chevRight}</button>`;
  }
  const nbItems = (list) => (NB().density === 'compact' ? `<div class="nb-rows">${list.map(nbRow).join('')}</div>` : `<div class="nb-cards">${list.map(nbCard).join('')}</div>`);

  function renderNbList() {
    const host = $('#nb-list');
    if (!host) return;
    const nb = NB(), list = nbFiltered();
    if (!list.length) { host.innerHTML = `<p class="nb-none">No entries match.</p>`; return; }
    let html = '';
    if (nb.order === 'session') {
      const groups = [...new Set(list.map((e) => e.group))].sort((a, b) => b - a);
      const exp = nbExpanded();
      html = groups.map((g) => {
        const items = list.filter((e) => e.group === g), open = exp.has(g) || !!nb.q;
        return `<section class="nb-group ${open ? 'is-open' : ''}">
          <button type="button" class="nb-ghead" data-action="nb-group" data-g="${g}" aria-expanded="${open}"><span class="chev">${I.chevron}</span><span class="nb-gtitle">${esc(groupTitle(g))}</span><span class="nb-count">${items.length}</span></button>
          ${open ? nbItems(items) : ''}</section>`;
      }).join('');
    } else if (nb.order === 'source') {
      const kinds = isBook() ? [['ebook', 'eBook']] : [['video', 'Video'], ['workbook', 'Workbook'], ['pdf', 'PDFs'], ['bible', 'Bible']];
      html = kinds.map(([k, label]) => {
        const items = list.filter((e) => e.src.kind === k);
        if (!items.length) return '';
        const open = !nb.srcCollapsed.has(k) || !!nb.q;
        return `<section class="nb-group ${open ? 'is-open' : ''}">
          <button type="button" class="nb-ghead" data-action="nb-srcgroup" data-k="${k}" aria-expanded="${open}"><span class="chev">${I.chevron}</span><span class="nb-gtitle">${label}</span><span class="nb-count">${items.length}</span></button>
          ${open ? nbItems(items) : ''}</section>`;
      }).join('');
    } else {
      const sorted = list.slice().sort((a, b) => b.ts - a.ts);
      html = [['today', 'Today'], ['week', 'This week'], ['earlier', 'Earlier']].map(([k, label]) => {
        const items = sorted.filter((e) => e.added === k);
        return items.length ? `<section class="nb-group is-open"><h3 class="nb-overhead">${label}</h3>${nbItems(items)}</section>` : '';
      }).join('');
    }
    host.innerHTML = html;
    const ed = $('#nb-edit');
    if (ed) { ed.focus(); ed.setSelectionRange(ed.value.length, ed.value.length); }
  }
  function renderViewMenu() {
    const nb = NB();
    if (!nb.viewMenu) return '';
    const opt = (key, val, label) => `<button type="button" role="menuitemradio" aria-checked="${nb[key] === val}" data-action="nb-view" data-key="${key}" data-val="${val}"><span>${label}</span>${nb[key] === val ? I.checkSm : ''}</button>`;
    return `<div class="nb-menu nb-viewmenu" role="menu" data-action="noop">
      <div class="menu-label">Order</div>${opt('order', 'session', isBook() ? 'By chapter' : 'By session')}${opt('order', 'source', 'By source')}${opt('order', 'recent', 'Recently added')}
      <hr><div class="menu-label">Density</div>${opt('density', 'cards', 'Cards')}${opt('density', 'compact', 'Compact')}</div>`;
  }
  function renderNotebookTab() {
    const nb = NB(), all = IT().notebook;
    if (!all.length) return `<div class="empty"><div class="empty-ico">${I.notebook}</div><b>Nothing here yet</b><p>Notes, highlights and responses you make show up here, next to where you made them.</p></div>`;
    const count = (t) => all.filter((e) => e.type === t).length;
    const nonDefault = nb.order !== 'session' || nb.density !== 'cards';
    const chips = [['all', 'All', all.length], ...nbTypes().map((t) => [t, TYPE_META[t].plural, count(t)])].map(([k, label, n]) =>
      `<button type="button" class="chip ${nb.filter === k ? 'is-on' : ''}" data-action="nb-filter" data-f="${k}" aria-pressed="${nb.filter === k}">${label}<span>${n}</span></button>`).join('');
    const hl = all.filter((e) => e.type === 'highlight');
    const colorRow = nb.filter === 'highlight' ? `
      <div class="swatches" role="radiogroup" aria-label="Highlight color">
        <span class="menu-label">Highlight color</span>
        ${Object.entries(COLORS).map(([c, v]) => {
          const n = hl.filter((e) => e.color === c).length;
          return n ? `<button type="button" role="radio" class="swatch ${nb.color === c ? 'is-on' : ''} ${nb.color && nb.color !== c ? 'is-dim' : ''}" aria-checked="${nb.color === c}" aria-label="${c} highlights" data-action="nb-color" data-c="${c}"><i style="background:${v.solid}"></i>${n}</button>` : '';
        }).join('')}
        ${nb.color ? `<button type="button" class="link-btn clear" data-action="nb-color" data-c="">Clear</button>` : ''}
      </div>` : '';
    return `
      <div class="nb-controls">
        <div class="nb-searchrow">
          <label class="nb-search">${I.search}<input type="search" id="nb-q" placeholder="Search" aria-label="Search notebook" value="${esc(nb.q)}"></label>
          <span class="nb-viewwrap">
            <button type="button" class="icon-btn view-btn ${nonDefault ? 'has-dot' : ''}" data-action="nb-viewmenu" aria-label="View options" aria-haspopup="menu" aria-expanded="${nb.viewMenu}" data-tip="View" data-tip-pos="bottom-end">${I.sliders}</button>
            ${renderViewMenu()}
          </span>
        </div>
        <div class="chips-row">${chips}</div>
        ${colorRow}
      </div>
      <div id="nb-list"></div>`;
  }
  function newNoteContext() {
    if (state.view === 'pdf' && state.mainPdf) {
      const d = state.mainPdf, p = d.page || 1;
      return { src: { kind: 'pdf', title: d.title, page: p, pages: d.pages, sub: d.sub, id: d.id }, group: IT().current || 1, chip: `${d.title} · p. ${p}` };
    }
    if (isBook()) return { src: { kind: 'ebook', page: state.page }, group: chapterOf(state.page).n, chip: `p. ${state.page}` };
    if (state.view === 'workbook' && IT().id === 'study') {
      const p = state.wbPage || continuePage().page, n = wbSessionOf(p);
      return { src: { kind: 'workbook', n, page: p }, group: n, chip: `Workbook · p. ${p}` };
    }
    const c = cur(), t = Math.floor(c.watched);
    return { src: { kind: 'video', n: c.n, t }, group: c.n, chip: `Video ${fmt(t)}` };
  }
  function renderPaneFoot() {
    const foot = $('#pane-foot');
    const show = state.tab === 'notebook' && !state.pdf;
    foot.hidden = !show;
    if (!show) return;
    const ctx = newNoteContext();
    foot.innerHTML = `<button type="button" class="new-note" data-action="nb-new">${I.pen}<span>+ New note</span></button>
      <span class="ctx-chip" data-bind="foot-chip" title="New notes are tied to this spot">${ctx.src.kind === 'video' ? I.vidXs : I.bookXs}<span>${ctx.chip}</span></span>`;
  }

  /* =====================================================================
     RESOURCES TAB
     ===================================================================== */
  function rrow(x, opts = {}) {
    const tile = x.kind === 'video' ? `<span class="r-tile vid">${I.camera}</span>` : x.kind === 'image' ? `<span class="r-tile doc">${I.image}</span>` : `<span class="r-tile doc">${I.file}</span>`;
    const data = Object.entries(opts.data || {}).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
    const main = x.kind === 'video' ? 'res-play' : x.kind === 'pdf' ? 'res-open' : 'res-save';
    const act = x.kind === 'video'
      ? `<button type="button" class="r-act" data-action="res-play" ${data} aria-label="Play ${esc(x.title)}" data-tip="Play" data-tip-pos="left">${I.playSm}</button>`
      : `<button type="button" class="r-act" data-action="res-save" ${data} aria-label="Save ${esc(x.title)} to computer" data-tip="Save to computer" data-tip-pos="left">${I.save}</button>`;
    return `<li class="rrow"><button type="button" class="r-main" data-action="${main}" ${data}>${tile}<span class="r-text"><b>${esc(x.title)}</b><small>${esc(x.meta)}</small></span></button>${act}</li>`;
  }
  function sessionCard() {
    const it = IT(), c = cur(), R = it.resources;
    if (it.id === 'event') {
      const rows = c.contents.map((x, i) => rrow(x.kind === 'extra' ? { kind: 'video', title: x.title, meta: `Video · ${x.meta}` } : { kind: 'pdf', title: x.title, meta: x.sub }, { data: { src: 'session', n: c.n, i } })).join('');
      return `<section class="res-card"><div class="overline accent-text">This session</div><h3>Session ${c.n} · ${c.title}</h3>
        ${rows ? `<ul class="r-list res-card-list">${rows}</ul>` : '<p class="res-empty">No extras for this session.</p>'}</section>`;
    }
    const fresh = isNew(), cp = continuePage();
    let rows;
    if (fresh) {
      rows = rrow({ kind: 'video', title: 'Introduction video', meta: `Video · ${it.sessions[0].min} min` }, { data: { src: 'intro' } }) + rrow(R.files[1], { data: { src: 'file', i: 1 } });
    } else {
      // Same items as the session's dropdown in the Sessions tab (minus the video and the workbook, shown above)
      rows = c.contents.map((x, i) => (x.kind === 'reading' ? '' : rrow(x.kind === 'extra' ? { kind: 'video', title: x.title, meta: `Video · ${x.meta}` } : { kind: 'pdf', title: x.title, meta: x.sub }, { data: { src: 'session', n: c.n, i } }))).join('');
    }
    if (V3) { // V3: the workbook is a plain row with the same weight as the session's other files (no big card or Continue button)
      const wb = `<li class="rrow rrow-wb"><button type="button" class="r-main" data-action="open-workbook" data-page="${cp.page}" aria-label="Open ${esc(it.book.title)} at page ${cp.page}"><span class="r-tile doc">${I.book}</span><span class="r-text"><b>Workbook</b><small>Day ${cp.day} of 5 · p. ${cp.page}</small></span></button><span class="r-act r-act-chev" aria-hidden="true">${I.chevRight}</span></li>`;
      return `<section class="res-card">
      <div class="overline accent-text">${fresh ? 'Start here' : 'This session'}</div>
      <h3>Session ${c.n} · ${c.title}</h3>
      <ul class="r-list res-card-list">${fresh ? rows + wb : wb + rows}</ul>
    </section>`;
    }
    return `<section class="res-card">
      <div class="overline accent-text">${fresh ? 'Start here' : 'This session'}</div>
      <h3>Session ${c.n} · ${c.title}</h3>
      <div class="res-wb"><span class="book-thumb lg" style="background:${it.cover}"></span>
        <span class="res-wb-text"><b>${it.book.title}</b><small>Day ${cp.day} of 5 · p. ${cp.page}</small><span class="mini-bar wide"><i style="width:${(cp.day / 5) * 100}%"></i></span></span></div>
      <button type="button" class="btn-continue" data-action="open-workbook" data-page="${cp.page}">${fresh ? 'Start reading' : `Continue p. ${cp.page}`}</button>
      ${rows ? `<ul class="r-list res-card-list">${rows}</ul>` : ''}
    </section>`;
  }
  const navRow = (view, title, count, sub) => `<button type="button" class="res-nav" data-action="res-view" data-v="${view}"><span class="r-text"><b>${title} <span class="nb-count">${count}</span></b><small>${sub}</small></span>${I.chevRight}</button>`;
  function renderResourcesTab() {
    const it = IT();
    if (isBook()) return `<div class="empty"><div class="empty-ico">${I.resources}</div><b>No extra resources</b><p>This eBook has no additional study resources.</p></div>`;
    const R = it.resources;
    if (it.id === 'event') return `${sessionCard()}<section class="res-sec"><h3 class="res-h">Event files</h3><ul class="r-list">${R.files.map((f, i) => rrow(f, { data: { src: 'file', i } })).join('')}</ul></section>`;
    const v = state.resView;
    if (v === 'files') return `<ul class="r-list">${R.files.map((f, i) => rrow(f, { data: { src: 'file', i } })).join('')}</ul>`;
    if (v === 'extras') {
      const total = R.extras.reduce((a, g) => a + g.items.length, 0);
      const openG = state.resGroup == null ? it.current : state.resGroup;
      return `<p class="res-intro">${total} extras from ${R.author}.</p>
        <div class="acc">${R.extras.map((g) => {
          const open = g.n === openG;
          return `<section class="acc-item ${open ? 'is-open' : ''}">
            <button type="button" class="acc-head" data-action="res-group" data-g="${g.n}" aria-expanded="${open}"><b>${g.label}</b><span class="acc-count">${g.items.length} extra${g.items.length > 1 ? 's' : ''}</span>${g.n === it.current ? '<span class="here">You’re here</span>' : ''}<span class="chev">${I.chevron}</span></button>
            ${open ? `<ul class="r-list">${g.items.map((x, i) => rrow(x, { data: { src: 'extra', g: g.n, i } })).join('')}</ul>` : ''}</section>`;
        }).join('')}</div><p class="res-foot">${R.extrasNote}</p>`;
    }
    if (v === 'bibles') {
      return `<p class="res-intro">${R.bibles.length} translations included with this study.</p>
        <ul class="r-list">${R.bibles.map((b) => `<li class="rrow"><button type="button" class="r-main" data-action="res-bible" data-abbr="${b.abbr}"><span class="r-tile abbr">${b.abbr}</span><span class="r-text"><b>${b.name}</b><small>${b.follows ? '<span class="here">Follows this study</span> CSB Study Bible notes are linked to each session' : 'Read in this translation'}</small></span>${I.chevRight}</button></li>`).join('')}</ul>`;
    }
    if (v === 'store') {
      return `<p class="res-intro">From the Lifeway store. Opens in your browser.</p>
        <ul class="store">${R.store.map((p) => `<li><button type="button" class="store-row" data-action="res-store" aria-label="${esc(p.title)}, ${p.price}. Opens the Lifeway store"><span class="store-cover" style="background:${p.cover}"></span><span class="r-text"><b>${p.title}</b><small>${p.price}</small></span>${I.external}</button></li>`).join('')}</ul>`;
    }
    const total = R.extras.reduce((a, g) => a + g.items.length, 0);
    return `${sessionCard()}
      <section class="res-sec"><div class="res-h-row"><h3 class="res-h">Study files</h3><button type="button" class="link-btn" data-action="res-view" data-v="files">View all ${R.files.length} ›</button></div>
        <ul class="r-list">${R.files.slice(0, 4).map((f, i) => rrow(f, { data: { src: 'file', i } })).join('')}</ul></section>
      <div class="res-navs">
        ${navRow('extras', 'Author extras', total, `Videos and files from ${R.author}, by session`)}
        ${navRow('bibles', 'Bibles', R.bibles.length, 'CSB Study Bible follows this study')}
        ${navRow('store', 'Pairs well with this study', R.store.length, 'From the Lifeway store')}
      </div>`;
  }
  function resolveRes(el) {
    const it = IT(), R = it.resources, d = el.dataset;
    if (d.src === 'file') return { ...R.files[+d.i], id: Object.keys(PDF_IDS).find((k) => PDF_IDS[k] === +d.i) };
    if (d.src === 'extra') return R.extras.find((g) => g.n === +d.g).items[+d.i];
    if (d.src === 'intro') return { kind: 'video', intro: true, title: 'Introduction video' };
    if (d.src === 'vguide') return { kind: 'pdf', title: `Discussion questions · session ${d.n}`, meta: 'PDF · 210 KB', pages: 2 };
    if (d.src === 'session') {
      const x = it.sessions[+d.n - 1].contents[+d.i];
      return x.kind === 'extra' ? { kind: 'video', title: x.title, secs: x.secs, meta: x.meta, session: +d.n, i: +d.i } : { kind: 'pdf', title: x.title, pages: x.pages, meta: x.sub };
    }
    return null;
  }

  /* =====================================================================
     PDF VIEWER (scrollable placeholder pages)
     ===================================================================== */
  function playingBanner() {
    if (!(state.view === 'player' && state.playing && !state.docked)) return '';
    const label = state.clip ? state.clip.title : `Session ${MCUR().n} video`;
    return `<div class="still-playing" role="status">${I.vidXs}<span>${esc(label)} is still playing in the main view · <span data-bind="banner-time">${fmt(playerMedia().obj.watched)}</span></span></div>`;
  }
  const PAGE_W = 560; // PDF pages keep a fixed 8.5×11 aspect ratio and scale to fit
  function updateBanner() {
    const body = $('#pane-body');
    if (!state.pdf) return;
    const cur0 = $('.still-playing', body), html = playingBanner();
    if (cur0) { if (html) cur0.outerHTML = html; else cur0.remove(); }
    else if (html) { const bar = $('.pdf-bar', body); if (bar) bar.insertAdjacentHTML('afterend', html); else body.insertAdjacentHTML('afterbegin', html); }
  }
  /* Discussion questions (formerly "viewer guide"): structured like the real ones —
     before the video, video notes (fill in the blank), this week's study, conversation guide, pray.
     All wording is placeholder. */
  const NUM_WORDS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
  function dqPages(title) {
    const m = /^Discussion questions · session (\d+)/.exec(title || '');
    if (!m) return null;
    const n = +m[1], it = IT(), s = it.sessions[n - 1];
    if (!s) return null;
    const box = '<textarea class="dq-box" rows="2" placeholder="Type your response here" aria-label="Your response"></textarea>';
    const blank = (before, after) => `<p class="dq-blank">${before} <span class="dq-line"></span>${after ? ` ${after}` : ''}</p>${box}`;
    const q = (text) => `<p class="dq-q"><span class="dq-tri">▶</span>${text}</p>${box}`;
    const verse = n === 4 ? { text: 'Speak; for thy servant heareth.', ref: '1 Samuel 3:10 (KJV)' } : { text: 'A short placeholder memory verse for this week appears here.', ref: 'Placeholder reference' };
    return [
      `<div class="dq-band">Discussion questions | Session ${NUM_WORDS[n - 1] || n}</div>
       <h3 class="dq-title">${esc(s.title)}</h3>
       <p class="dq-intro">This past week you worked through the Session ${NUM_WORDS[n - 1] || n} personal study. If you weren’t able to, that’s okay — you can still follow along, join the discussion and watch the video. Placeholder introduction.</p>
       <h4 class="dq-h">Before the video</h4><p class="dq-em">Welcome and prayer</p>
       <h4 class="dq-h">Video notes</h4>
       ${blank('Placeholder fill-in note: God speaks to us when we learn to', '.')}
       ${blank('Placeholder: hearing God starts with a willing', '.')}
       ${blank('1. Placeholder theme: God speaks through', '.')}
       ${blank('2. Placeholder theme: what God says never contradicts', '.')}
       ${blank('3. Placeholder theme: God speaks to reveal His', '.')}
       <p class="dq-aside">If you want to review what you just watched, a written summary of this video will be available. Placeholder note.</p>
       <h4 class="dq-h">From this week’s study</h4>
       <p>As a group, review this week’s memory verse.</p>
       <p class="dq-verse">“${verse.text}”<br><span>${verse.ref}</span></p>`,
      `<h4 class="dq-h">Review Session ${NUM_WORDS[n - 1] || n} personal study</h4>
       <p class="dq-day"><b>From Day One:</b> Placeholder question about what you noticed in this week’s reading.</p>${box}
       <p class="dq-day"><b>From Day Two:</b> Placeholder question connecting a passage to your own week.</p>${box}
       <p class="dq-day"><b>From Day Three:</b> Placeholder question about how you respond when God speaks.</p>${box}
       <h4 class="dq-h">Conversation guide</h4>
       ${q('Placeholder: Why did you choose to do this study?')}
       ${q('Placeholder: How would you describe what it looks like to listen to God?')}
       ${q('Placeholder: What makes it hard to believe God is speaking to you?')}
       ${q('Placeholder: Where have you seen God at work since the group last met?')}
       <h4 class="dq-h">Pray</h4>
       <p>Take turns sharing one thing you want to hear from God about this week, then pray for each other. Placeholder prompt.</p>${box}`
    ];
  }
  function renderPdf(p = state.pdf, scope = 'pane') {
    const custom = dqPages(p.title);
    const pages = Array.from({ length: p.pages }, (_, i) => custom && custom[i] ? `
      <div class="pdf-page dq" data-page="${i + 1}">${isPageBookmarked('pdf', i + 1, p.title) ? RIBBON : ''}${custom[i]}<span class="pdf-pnum">${i + 1}</span></div>` : `
      <div class="pdf-page" data-page="${i + 1}">${isPageBookmarked('pdf', i + 1, p.title) ? RIBBON : ''}
        ${i === 0 ? `<div class="overline accent-text">${esc(p.title)}</div><h3>${esc(p.title)}</h3><p class="pdf-src">${esc(p.sub)}</p>
          <p>Placeholder content for this file. The real document will be added for testing.</p>`
        : `<div class="overline">${esc(p.title)} · Page ${i + 1}</div><p>Placeholder page ${i + 1}.</p>`}
        ${'<hr>'.repeat(i === 0 ? 8 : 10)}<span class="pdf-pnum">${i + 1}</span>
      </div>`).join('');
    const bar = scope === 'pane' ? `<div class="pdf-bar" data-scope="pane">
        <span class="pdf-bar-left"><span class="tb-anchor">
          <button type="button" class="tb-btn sm" data-action="pane-pages" aria-haspopup="menu" aria-expanded="false">${I.sessions}<span>Pages</span></button>
          <div class="tb-menu pane-pages-menu" role="menu" data-action="noop" hidden>${Array.from({ length: p.pages }, (_, i) => `<button type="button" role="menuitem" class="${(p.page || 1) === i + 1 ? 'is-on' : ''}" data-action="tb-goto-page" data-scope="pane" data-page="${i + 1}"><span class="tb-thumb"></span>Page ${i + 1}</button>`).join('')}</div>
        </span><span class="pdf-zoom">
        <button type="button" class="icon-btn xs" data-action="pdf-zoom" data-scope="pane" data-d="-10" aria-label="Zoom out">${I.minus}</button><span data-bind="pdf-zoom">${p.zoom}%</span>
        <button type="button" class="icon-btn xs" data-action="pdf-zoom" data-scope="pane" data-d="10" aria-label="Zoom in">${I.plus}</button></span></span>
        <span class="pdf-bar-right"><span class="pdf-page-count">Page <span data-bind="pdf-page">${p.page || 1}</span> of ${p.pages}</span>${bookmarkBtn('pane')}
          <button type="button" class="icon-btn sm" data-action="print" aria-label="Print" data-tip="Print" data-tip-pos="bottom">${I.print}</button>
          <button type="button" class="icon-btn sm" data-action="download" aria-label="Save to computer" data-tip="Save to computer" data-tip-pos="bottom-end">${I.save}</button></span></div>${playingBanner()}` : '';
    return `${bar}<div class="pdf-scroll" id="pdf-scroll-${scope}"><div class="pdf-pages">${pages}</div></div>`;
  }
  const pdfDoc = (scope) => (scope === 'main' ? state.mainPdf : scope === 'doc' ? state.docPdf : state.pdf);
  function fitPdf(scope) {
    const sc = $(`#pdf-scroll-${scope}`), doc = pdfDoc(scope);
    if (!sc || !doc) return;
    const fit = Math.min(1, (sc.clientWidth - 32) / PAGE_W);
    doc._z = Math.max(0.2, fit * doc.zoom / 100);
    $('.pdf-pages', sc).style.zoom = doc._z;
  }
  function scrollPdfTo(scope, page) {
    const sc = $(`#pdf-scroll-${scope}`), doc = pdfDoc(scope);
    if (!sc || !doc) return;
    const pg = $(`.pdf-page[data-page="${page}"]`, sc);
    if (pg) sc.scrollTop = pg.offsetTop * (doc._z || 1) - 12;
  }
  function bindPdfScroll(scope = 'pane') {
    const sc = $(`#pdf-scroll-${scope}`);
    if (!sc) return;
    fitPdf(scope);
    const doc = pdfDoc(scope);
    if (doc && doc.page > 1) requestAnimationFrame(() => scrollPdfTo(scope, doc.page));
    sc.addEventListener('scroll', () => {
      const d = pdfDoc(scope);
      if (!d) return;
      const top = sc.scrollTop + 40, z = d._z || 1;
      let n = 1;
      $$('.pdf-page', sc).forEach((pg) => { if (pg.offsetTop * z <= top) n = +pg.dataset.page; });
      if (n === d.page) return;
      d.page = n;
      if (scope === 'pane') { const el = $('[data-bind="pdf-page"]', sc.parentElement); if (el) el.textContent = n; }
      else if (scope === 'doc') { const el = $('[data-bind="doc-page"]'); if (el) el.textContent = n; }
      else { const el = $('[data-bind="main-pdf-page"]'); if (el) el.textContent = n; renderToolbar(); renderPaneFoot(); }
      refreshBookmarks();
    }, { passive: true });
  }

  /* ---------- Document toolbar (under the breadcrumb bar) for books and PDFs ---------- */
  const FONT_STEPS = [0.9, 1, 1.12, 1.25];
  function resumeInfo() {
    if (isBook() || !SESS().length) return null;
    if (state.docked) return { label: `${state.clip ? state.clip.title : `Session ${MCUR().n}`} · ${minsLeft(state.clip || MCUR())} min left` };
    const c = cur();
    if (c.done && !SESS()[c.n]) return null;
    const s = c.done ? SESS()[c.n] : c;
    return { label: `Session ${s.n} · ${s.watched > 0 ? `${minsLeft(s)} min left` : `${s.min} min`}`, n: s.n };
  }
  function bookmarkTarget(scope = 'main') {
    if (scope === 'pane') {
      const d = state.pdf;
      if (!d) return null;
      const p = d.page || 1;
      return { list: IT().notebook, match: (e) => e.src.kind === 'pdf' && e.src.title === d.title && e.src.page === p, make: () => ({ group: IT().current || 1, text: `${d.title} · p. ${p}`, src: { kind: 'pdf', title: d.title, page: p, pages: d.pages, sub: d.sub, id: d.id } }), label: `p. ${p}` };
    }
    if (state.view === 'workbook') { const p = state.wbPage || continuePage().page; return { list: ITEMS.study.notebook, match: (e) => e.src.kind === 'workbook' && e.src.page === p, make: () => ({ group: wbSessionOf(p), text: `Workbook p. ${p}`, src: { kind: 'workbook', n: wbSessionOf(p), page: p } }), label: `p. ${p}` }; }
    if (state.view === 'reader') { const p = state.page; return { list: ITEMS.ebook.notebook, match: (e) => e.src.kind === 'ebook' && e.src.page === p, make: () => ({ group: chapterOf(p).n, text: `Page ${p}`, src: { kind: 'ebook', page: p } }), label: `p. ${p}` }; }
    if (state.view === 'pdf' && state.mainPdf) {
      const d = state.mainPdf, p = d.page || 1;
      return { list: IT().notebook, match: (e) => e.src.kind === 'pdf' && e.src.title === d.title && e.src.page === p, make: () => ({ group: IT().current || 1, text: `${d.title} · p. ${p}`, src: { kind: 'pdf', title: d.title, page: p, pages: d.pages, sub: d.sub, id: d.id } }), label: `p. ${p}` };
    }
    return null;
  }
  function bookmarkBtn(scope) {
    const t = bookmarkTarget(scope);
    if (!t) return '';
    const bm = t.list.find((e) => e.type === 'bookmark' && t.match(e));
    const label = bm ? 'Remove bookmark' : 'Bookmark this page';
    return `<button type="button" class="icon-btn sm bm-btn ${bm ? 'is-on' : ''}" data-action="toggle-bookmark" data-scope="${scope}" data-bm="${scope}" aria-pressed="${!!bm}" aria-label="${label}" data-tip="${label}" data-tip-pos="bottom-end">${bm ? I.bookmarkFill : I.bookmarkLg}</button>`;
  }
  // Visible ribbon on bookmarked pages (workbook, eBook and PDF pages)
  function isPageBookmarked(kind, page, title) {
    const list = kind === 'ebook' ? ITEMS.ebook.notebook : kind === 'workbook' ? ITEMS.study.notebook : IT().notebook;
    return list.some((e) => e.type === 'bookmark' && e.src.kind === kind && e.src.page === page && (kind !== 'pdf' || e.src.title === title));
  }
  const RIBBON = '<span class="page-ribbon" aria-label="Bookmarked page"></span>';
  function refreshRibbons() {
    $$('#main .wb-page').forEach((pg) => {
      const on = isPageBookmarked('workbook', +pg.dataset.page), r = $('.page-ribbon', pg);
      if (on && !r) pg.insertAdjacentHTML('afterbegin', RIBBON); else if (!on && r) r.remove();
    });
    const card = state.view === 'reader' ? $('#main .page-card') : null;
    if (card) {
      const on = state.view === 'workbook' ? isPageBookmarked('workbook', state.wbPage || continuePage().page) : state.view === 'reader' ? isPageBookmarked('ebook', state.page) : false;
      const r = $('.page-ribbon', card);
      if (on && !r) card.insertAdjacentHTML('afterbegin', RIBBON); else if (!on && r) r.remove();
    }
    [['main', state.mainPdf], ['pane', state.pdf]].forEach(([scope, doc]) => {
      const sc = $(`#pdf-scroll-${scope}`);
      if (!sc || !doc) return;
      $$('.pdf-page', sc).forEach((pg) => {
        const on = isPageBookmarked('pdf', +pg.dataset.page, doc.title), r = $('.page-ribbon', pg);
        if (on && !r) pg.insertAdjacentHTML('afterbegin', RIBBON); else if (!on && r) r.remove();
      });
    });
  }
  function refreshBookmarks() {
    $$('[data-bm]').forEach((b) => { b.outerHTML = bookmarkBtn(b.dataset.bm); });
  }
  function resumeChip() {
    const r = resumeInfo();
    return r ? `<button type="button" class="btn-chip" data-action="tb-resume">${I.playSm}<span>${esc(r.label)}</span></button>` : '';
  }
  function renderDocToolbar(kind) {
    const isPdf = kind === 'pdf';
    const menuOpen = state.tbMenu;
    let title = '';
    if (isPdf) title = state.mainPdf.title;
    else if (kind === 'workbook') { const p = state.wbPage || continuePage().page, wn = wbSessionOf(p); title = ITEMS.study.sessions[wn - 1].intro ? 'Introduction' : `Session ${wn} · Day ${wbDayOf(p)}`; }
    else title = `Chapter ${chapterOf(state.page).n} · ${chapterOf(state.page).title}`;
    let menu = '';
    if (menuOpen === 'pages' && isPdf) {
      menu = `<div class="tb-menu" role="menu" data-action="noop">${Array.from({ length: state.mainPdf.pages }, (_, i) => `<button type="button" role="menuitem" class="${(state.mainPdf.page || 1) === i + 1 ? 'is-on' : ''}" data-action="tb-goto-page" data-page="${i + 1}"><span class="tb-thumb"></span>Page ${i + 1}</button>`).join('')}</div>`;
    } else if (menuOpen === 'contents') {
      const rows = kind === 'workbook'
        ? ITEMS.study.sessions.map((s, i) => { const p = ITEMS.study.workbook.starts[i]; return `<button type="button" role="menuitem" class="${wbSessionOf(state.wbPage || 59) === s.n ? 'is-on' : ''}" data-action="wb-page" data-page="${p}"><span>${wkLabel(s)}</span><small>p. ${p}</small></button>`; })
        : ITEMS.ebook.chapters.map((c) => `<button type="button" role="menuitem" class="${chapterOf(state.page).n === c.n ? 'is-on' : ''}" data-action="ebook-page" data-page="${c.page}"><span>${c.n} · ${c.title}</span><small>p. ${c.page}</small></button>`);
      menu = `<div class="tb-menu tb-menu-wide" role="menu" data-action="noop">${rows.join('')}</div>`;
    }
    return `<div class="doc-toolbar" id="doc-toolbar" data-kind="${kind}">
      <span class="tb-group tb-anchor">
        <button type="button" class="tb-btn" data-action="tb-menu" data-menu="${isPdf ? 'pages' : 'contents'}" aria-haspopup="menu" aria-expanded="${!!menuOpen}">${I.sessions}<span>${isPdf ? 'Pages' : 'Contents'}</span></button>
        ${menu}
      </span>
      ${isPdf ? `<span class="pdf-zoom"><button type="button" class="icon-btn xs" data-action="pdf-zoom" data-scope="main" data-d="-10" aria-label="Zoom out">${I.minus}</button><span data-bind="pdf-zoom">${state.mainPdf.zoom}%</span><button type="button" class="icon-btn xs" data-action="pdf-zoom" data-scope="main" data-d="10" aria-label="Zoom in">${I.plus}</button></span>` : ''}
      ${isPdf ? '' : `<span class="pdf-zoom" role="group" aria-label="Text size"><button type="button" class="icon-btn xs" data-action="font-size" data-d="-1" aria-label="Smaller text" ${state.fontStep <= 0 ? 'disabled' : ''}><small>A</small></button><button type="button" class="icon-btn xs" data-action="font-size" data-d="1" aria-label="Larger text" ${state.fontStep >= FONT_STEPS.length - 1 ? 'disabled' : ''}>A</button></span>`}
      <span class="tb-title">${esc(title)}</span>
      ${isPdf && V2 && state.docked ? `<button type="button" class="tb-btn" data-action="v2-beside" ${state.playing ? '' : 'hidden'} data-tip="Put this beside the video" data-tip-pos="bottom">${I.sizeNormal}<span>Open beside video</span></button>` : ''}
      ${isPdf ? `<span class="tb-right"><span class="head-meta">Page <span data-bind="main-pdf-page">${state.mainPdf.page || 1}</span> of ${state.mainPdf.pages}</span>${bookmarkBtn('main')}
        <button type="button" class="icon-btn sm" data-action="print" aria-label="Print" data-tip="Print" data-tip-pos="bottom">${I.print}</button>
        <button type="button" class="icon-btn sm" data-action="download" aria-label="Save to computer" data-tip="Save to computer" data-tip-pos="bottom-end">${I.save}</button></span>` : `<span class="tb-right"><span class="head-meta">Page ${kind === 'workbook' ? (state.wbPage || continuePage().page) : state.page} of ${kind === 'workbook' ? ITEMS.study.workbook.pages : ITEMS.ebook.pages}</span>${bookmarkBtn('main')}</span>`}
    </div>`;
  }
  function renderToolbar() {
    const tb = $('#doc-toolbar');
    if (tb) tb.outerHTML = renderDocToolbar(tb.dataset.kind);
  }

  /* PDF moved to the main view ("Open in main view") */
  function renderMainPdf() {
    const it = IT(), p = state.mainPdf, back = state.mainPdfBack || { view: 'detail' };
    return `
      <div class="player-view pdf-main">
        <header class="player-head">
          ${backBtn()}
          <nav class="crumbs" aria-label="Breadcrumb">
            <button type="button" class="crumb-link" data-action="back-detail">${it.title}</button>
            <span class="crumb-sep">/</span><span class="crumb-current" aria-current="page">${esc(p.title)}</span>
          </nav>
          <span class="spacer"></span>
          ${resumeChip()}
          <button type="button" class="btn-chip" data-action="pdf-to-pane">${I.sizeNormal}<span>Move to side panel</span></button>
        </header>
        ${renderDocToolbar('pdf')}
        ${renderPdf(p, 'main')}
      </div>`;
  }
  function restoreFromMainPdf(back) {
    state.mainPdf = null;
    state.mainPdfBack = null;
    state.tbMenu = null;
    if (back && back.view === 'workbook') { state.wbPage = back.wbPage; return goView('workbook'); }
    if (back && back.view === 'player') return expandDocked();
    if (back && back.view === 'reader') return goView('reader');
    return goView('detail');
  }

  function renderPaneBody() {
    const body = $('#pane-body');
    const keep = body.scrollTop;
    body.classList.toggle('is-pdf', !!state.pdf);
    let html;
    if (state.pdf) html = renderPdf();
    else if (state.tab === 'sessions') html = isBook() ? renderContentsTab() : renderSessionsTab();
    else if (state.tab === 'notebook') html = renderNotebookTab();
    else html = renderResourcesTab();
    body.innerHTML = html;
    if (state.tab === 'notebook' && !state.pdf) renderNbList();
    if (state.pdf) bindPdfScroll('pane');
    body.scrollTop = state.pdf ? 0 : keep;
    renderPaneFoot();
    syncPulses();
  }

  /* =====================================================================
     PLAYBACK
     ===================================================================== */
  function updateLive() {
    const media = playerMedia();
    const pct = (media.obj.watched / media.secs) * 100;
    $$('[data-bind="fill"]').forEach((el) => (el.style.width = pct + '%'));
    $$('[data-bind="knob"]').forEach((el) => (el.style.left = pct + '%'));
    $$('[data-bind="time"]').forEach((el) => (el.textContent = `${fmt(media.obj.watched)} / ${fmt(media.secs)}`));
    $$('[data-bind="banner-time"]').forEach((el) => (el.textContent = fmt(media.obj.watched)));
    if (!state.clip) { $$('[data-bind="note-time"]').forEach((el) => (el.textContent = fmt(media.obj.watched))); highlightChapter(); }
    const sc = $('#scrub');
    if (sc) { sc.setAttribute('aria-valuenow', Math.floor(media.obj.watched)); sc.setAttribute('aria-valuetext', `${fmt(media.obj.watched)} of ${fmt(media.secs)}`); }
    if (sameItem() && !isBook()) {
      const c = MCUR();
      const rs = rowSub(c), sub = $('[data-bind="row-sub"]');
      if (sub && rs) sub.textContent = rs;
      const rc = $('[data-bind="row-sub-c"]'); if (rc && !c.done) rc.textContent = `${minsLeft(c)} min left`;
      const rf = $('[data-bind="row-fill"]'); if (rf) rf.style.width = (c.watched / c.secs) * 100 + '%';
      const vs = $('[data-bind="vid-sub"]'); if (vs) vs.textContent = `${fmt(c.watched)} of ${fmt(c.secs)}`;
      const vf = $('[data-bind="vid-fill"]'); if (vf) vf.style.width = (c.watched / c.secs) * 100 + '%';
      if (!state.clip) { // grouped list (test variants): Session video time, bar and ring tick while it plays
        const s2 = $('[data-bind="v2-vid-sub"]'); if (s2) s2.textContent = `${fmt(c.watched)} of ${fmt(c.secs)}`;
        const f2 = $('[data-bind="v2-vid-fill"]'); if (f2) f2.style.width = (c.watched / c.secs) * 100 + '%';
        const r2 = $('[data-bind="v2-vid-ring"]'); if (r2) r2.setAttribute('stroke-dashoffset', String(37.7 * (1 - c.watched / c.secs)));
      }
      const fc = $('[data-bind="foot-chip"] span');
      if (fc && !state.clip && state.view === 'player') fc.textContent = `Video ${fmt(c.watched)}`;
      updateRing();
    }
  }
  // Keep every pulsing dot on one shared clock: each new dot gets a negative delay that lines it up with the global phase
  const PULSE_MS = 1400;
  function syncPulses(all) {
    const d = -(performance.now() % PULSE_MS);
    $$('.play-dot, .live').forEach((el) => {
      if (all || !el.dataset.ps) { el.style.setProperty('--pulse-delay', d + 'ms'); el.dataset.ps = '1'; }
    });
  }
  function renderPlayState() {
    document.body.classList.toggle('is-media-playing', state.playing); // drives the pulsing "playing" dots
    syncPulses(true);
    $$('[data-bind="live"]').forEach((el) => (el.textContent = liveLabel()));
    $$('[data-bind="bars"]').forEach((el) => { el.classList.toggle('is-on', state.playing); el.setAttribute('aria-label', state.playing ? 'Audio playing' : 'Paused'); });
    $$('[data-bind="play-ico"]').forEach((el) => (el.innerHTML = state.playing ? I.pause : I.play));
    $$('#video, .dock-video, .mini-video').forEach((v) => v.classList.toggle('is-playing', state.playing));
    $$('[data-bind="play-btn"]').forEach((b) => { b.innerHTML = state.playing ? I.pause : I.play; b.setAttribute('aria-label', state.playing ? 'Pause' : 'Play'); });
    $$('[data-bind="play-btn-wrap"]').forEach((b) => b.setAttribute('aria-label', state.playing ? 'Pause' : 'Play'));
  }
  let timer = null;
  function setPlaying(on) {
    state.playing = on;
    $$('[data-action="v2-beside"]').forEach((b) => { b.hidden = !on; }); // only offered while a video is playing
    clearInterval(timer);
    if (on) {
      if (!state.mediaItem) state.mediaItem = state.item;
      clearUpNext();
      state.ended = false;
      $$('[data-bind="endcard"]').forEach((ec) => { ec.hidden = true; ec.innerHTML = ''; });
      timer = setInterval(() => {
        const m = playerMedia();
        m.obj.watched = Math.min(m.secs, m.obj.watched + 0.25 * state.speed);
        if (m.obj.watched >= m.secs) return finishMedia();
        updateLive();
      }, 250);
    }
    renderPlayState();
    if (state.tab === 'sessions' && !state.pdf && sameItem() && !isBook()) renderPaneBody(); // refresh Playing/Paused + row icons
    updateBanner();
    syncURL();
  }

  /* Up next countdown */
  let upTimer = null;
  function clearUpNext() { clearInterval(upTimer); upTimer = null; state.upNext = null; }
  function showEndcard() {
    const html = endcardHTML();
    $$('[data-bind="endcard"]').forEach((ec) => { ec.innerHTML = html; ec.hidden = !html; });
  }
  function finishMedia() {
    setPlaying(false);
    state.ended = true;
    if (!state.clip) {
      const it = MI(), c = MCUR();
      c.done = true; c.watched = c.secs;
      if (V2) { v2DoneSet().add(`video-${c.n}`); v2RenderStepBar(); }
      if (it.sessions[c.n]) {
        state.upNext = { n: c.n + 1, left: UPNEXT_SECS };
        upTimer = setInterval(() => {
          state.upNext.left -= 1;
          if (state.upNext.left <= 0) { const n = state.upNext.n; clearUpNext(); return playNextSession(n); }
          $$('[data-bind="upnext-left"], [data-bind="upnext-num"]').forEach((el) => (el.textContent = state.upNext.left));
          $$('[data-bind="upnext-arc"]').forEach((el) => el.setAttribute('stroke-dashoffset', String(94.25 * (1 - state.upNext.left / UPNEXT_SECS))));
        }, 1000);
      }
    }
    showEndcard();
    updateLive();
    if (sameItem()) renderPaneBody();
  }
  function playNextSession(n) {
    clearUpNext();
    if (state.docked) {
      const it = MI(), s = it.sessions[n - 1];
      it.current = n;
      if (s.watched >= s.secs) s.watched = 0;
      state.ended = false;
      renderDock();
      if (sameItem()) { renderPaneBody(); updateRing(); }
      setPlaying(true);
      return;
    }
    openSession(n, true);
  }

  function goView(view) {
    state.view = view;
    state.tbMenu = null;
    if (view === 'player') state.docked = false;
    renderMain();
    renderPaneBody();
    updateChrome();
    syncURL();
  }
  function openSession(n, autoplay, at) {
    const it = IT(), s = it.sessions[n - 1];
    setPlaying(false);
    clearUpNext();
    state.clip = null;
    state.ended = false;
    state.mediaItem = state.item;
    it.current = n;
    if (at != null) s.watched = Math.min(at, s.secs - 1);
    else if (s.watched >= s.secs) s.watched = 0;
    goView('player');
    if (autoplay) setPlaying(true);
  }
  function playClip(obj, n, i, context) {
    setPlaying(false);
    clearUpNext();
    const it = IT();
    if (n) it.current = n;
    state.mediaItem = state.item;
    state.ended = false;
    state.clip = { n: it.current, i: i == null ? -1 : i, title: obj.title, sub: obj.meta || '', secs: obj.secs || 180, watched: 0, context };
    goView('player');
    setPlaying(true);
  }
  function stopVideo() {
    setPlaying(false);
    clearUpNext();
    if (document.fullscreenElement) document.exitFullscreen();
    state.docked = false; state.dockBar = false; state.dockBarAuto = false;
    state.clip = null; state.ended = false; state.mediaItem = null;
  }
  // Leaving the player for a book: dock the video if it's playing
  function leavePlayerForBook() {
    if (state.playing && (state.view === 'player' || state.docked)) {
      if (document.fullscreenElement) document.exitFullscreen();
      state.docked = true;
      state.dockBar = !!state.pdf;
      state.dockBarAuto = !!state.pdf;
      return true;
    }
    if (!state.docked) stopVideo();
    return state.docked;
  }

  function bindScrub() {
    const sc = $('#scrub');
    if (!sc) return;
    const seekTo = (clientX) => {
      const r = sc.getBoundingClientRect();
      const pct = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
      const m = playerMedia();
      m.obj.watched = Math.min(m.secs - 1, pct * m.secs);
      if (state.ended) { state.ended = false; clearUpNext(); showEndcard(); }
      updateLive();
    };
    sc.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      sc.setPointerCapture(e.pointerId);
      seekTo(e.clientX);
      const move = (ev) => seekTo(ev.clientX);
      const up = () => { sc.removeEventListener('pointermove', move); sc.removeEventListener('pointerup', up); };
      sc.addEventListener('pointermove', move);
      sc.addEventListener('pointerup', up);
    });
    sc.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      seekRel(e.key === 'ArrowRight' ? 10 : -10);
    });
  }
  function seekRel(d) {
    const m = playerMedia();
    m.obj.watched = Math.min(m.secs - 1, Math.max(0, m.obj.watched + d));
    if (state.ended) { state.ended = false; clearUpNext(); showEndcard(); }
    updateLive();
  }

  /* =====================================================================
     NAVIGATION ACTIONS
     ===================================================================== */
  function setPaneOpen(open) {
    state.paneOpen = open;
    $('#pane').classList.remove('no-anim');
    updateChrome();
    syncURL();
  }
  function closePdf(silent) {
    if (!state.pdf) return;
    const prev = state.pdfPrev;
    state.pdf = null;
    state.pdfPrev = null;
    if (prev) { state.tab = prev.tab; state.paneW = clampW(prev.w); }
    if (state.dockBarAuto) { state.dockBar = false; state.dockBarAuto = false; }
    if (!silent) { $('#pane').classList.remove('no-anim'); renderPaneBody(); updateChrome(); syncURL(); }
  }
  function openPdf(doc, context) {
    if (V2 && DQ_SIDE && isDQ(doc.title)) return v2DocSide(doc, context); // left-pane layout: the right-hand document pane
    if (V2) return v2OpenDoc(doc, context);
    if (state.theater) { state.theater = false; state.overlay.open = false; if (document.fullscreenElement) document.exitFullscreen(); renderMain(); }
    if (!state.pdfPrev) state.pdfPrev = { tab: state.tab, w: state.paneW };
    state.pdf = { id: doc.id || null, title: doc.title, sub: context, pages: doc.pages || 1, zoom: 100 };
    $('#pane').classList.remove('no-anim');
    state.paneW = clampW(isSmall() ? 480 : RANGES.wide.def);
    state.paneOpen = true;
    if (state.docked && !state.dockBar) { state.dockBar = true; state.dockBarAuto = true; }
    closeMenus(true);
    renderPaneBody(); updateChrome(); syncURL();
  }
  function selectTab(tab) {
    closeMenus(true);
    if (state.pdf) { closePdf(true); state.tab = tab; state.paneOpen = true; renderPaneBody(); updateChrome(); syncURL(); return; }
    if (state.paneOpen && state.tab === tab) return setPaneOpen(false);
    const changed = state.tab !== tab;
    state.tab = tab;
    if (changed) { state.resView = null; $('#pane-body').scrollTop = 0; renderPaneBody(); }
    setPaneOpen(true);
  }
  function openWorkbook(page, focusId) {
    if (state.item !== 'study') return;
    const sameWeek = state.view === 'workbook' && wbSessionOf(page) === wbSessionOf(state.wbPage || continuePage().page);
    state.backTo = null;
    state.focus = focusId || null;
    if (sameWeek && !focusId) {
      state.wbPage = page;
      scrollWbTo(page, true);
      const pill = $('[data-bind="wb-pill"]'); if (pill) pill.textContent = `p. ${page}`;
      renderToolbar(); renderPaneFoot(); refreshBookmarks();
      if (GROUPED || NOW_DOT) renderPaneBody(); // keep the active row in step with the day
      v2RenderStepBar();
      syncURL();
      return;
    }
    leavePlayerForBook();
    state.wbPage = page;
    const wk = wbSessionOf(page), it = ITEMS.study;
    if (!it.expanded.has(wk)) { it.expanded.clear(); if (it.sessions[wk - 1].contents.length) it.expanded.add(wk); }
    goView('workbook');
    if (!focusId) requestAnimationFrame(() => scrollWbTo(page));
    revealPaneSession(wk);
  }
  // Scroll the Sessions list so a session (and its open items) is in view
  function revealPaneSession(n) {
    if (!state.paneOpen || state.tab !== 'sessions') return;
    requestAnimationFrame(() => {
      const items = $(`#sess-${n}-items`), li = items ? items.closest('.sess') : $$('#pane-body .sess')[n - 1];
      if (li) li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  }
  function openReader(page, focusId) {
    state.page = Math.min(ITEMS.ebook.pages, Math.max(1, page));
    state.focus = focusId || null;
    goView('reader');
  }
  function backToDetail() {
    stopVideo();
    state.focus = null; state.backTo = null;
    goView('detail');
  }
  function switchItem(id) {
    const toBook = ITEMS[id].kind === 'ebook';
    if (toBook) leavePlayerForBook(); else stopVideo();
    closePdf(true);
    state.focus = null; state.resView = null; state.backTo = null;
    Object.assign(state.nb, { filter: 'all', color: null, q: '', menuId: null, editing: null, viewMenu: false });
    state.item = id;
    state.view = toBook ? 'reader' : 'detail';
    state.mainPdf = null;
    ensureTab();
    renderNav(); buildChrome(); renderMain();
    $('#pane-body').scrollTop = 0;
    renderPaneBody(); updateChrome(); syncURL();
  }
  // Move the docked/mini video back to the main view
  function expandDocked() {
    const fromWorkbook = state.view === 'workbook' ? { page: state.wbPage || continuePage().page } : null;
    if (state.mediaItem && state.mediaItem !== state.item) {
      closePdf(true);
      state.item = state.mediaItem;
      renderNav(); buildChrome();
    }
    state.docked = false; state.dockBar = false; state.dockBarAuto = false;
    state.backTo = fromWorkbook;
    goView('player');
  }

  /* ---------- Notebook actions ---------- */
  const findEntry = (id) => IT().notebook.find((e) => e.id === id);
  function closeMenus(silent) {
    const nb = NB();
    if (nb.menuId == null && !nb.viewMenu) return false;
    nb.menuId = null; nb.viewMenu = false;
    if (!silent && state.tab === 'notebook') renderPaneBody();
    return true;
  }
  function nbOpenSource(e) {
    const s = e.src;
    closeMenus(true);
    if (s.kind === 'video') { state.backTo = null; return openSession(s.n, true, s.t); }
    if (s.kind === 'workbook') return openWorkbook(s.page, e.id);
    if (s.kind === 'ebook') return openReader(s.page, e.id);
    if (s.kind === 'pdf') {
      if (DQ_SIDE && isDQ(s.title)) return openPdf({ id: s.id, title: s.title, pages: s.pages || 1 }, s.sub); // side pane
      if (state.pdf) closePdf(true);
      const back = state.view === 'pdf' ? state.mainPdfBack : { view: state.view, wbPage: state.wbPage || continuePage().page };
      if (state.view === 'player') leavePlayerForBook();
      state.mainPdf = { id: s.id, title: s.title, sub: s.sub, pages: s.pages || 1, zoom: 100, page: s.page };
      state.mainPdfBack = back;
      return goView('pdf');
    }
    toast(`${s.ref} would open in the Bible reader, which isn't part of this prototype`);
  }
  function nbDelete(e) {
    const list = IT().notebook, idx = list.indexOf(e);
    if (idx < 0) return;
    list.splice(idx, 1);
    NB().menuId = null;
    renderPaneBody(); updateBadge(); refreshRibbons(); refreshBookmarks();
    if (state.view === 'workbook' || state.view === 'reader') renderMain();
    toast(`${TYPE_META[e.type].label} deleted. Also removed from ${srcLabel(e)}.`, {
      label: 'Undo',
      fn: () => {
        list.splice(Math.min(idx, list.length), 0, e);
        renderPaneBody(); updateBadge();
        if (state.view === 'workbook' || state.view === 'reader') renderMain();
      }
    });
  }
  function nbNew() {
    const ctx = newNoteContext(), nb = NB();
    const e = { id: 'new' + Date.now(), type: 'note', group: ctx.group, text: '', src: ctx.src, added: 'today', ts: Date.now(), isNew: true };
    IT().notebook.unshift(e);
    Object.assign(nb, { filter: 'all', color: null, q: '', order: 'session', menuId: null, viewMenu: false, editing: e.id });
    nbExpanded().add(ctx.group);
    renderPaneBody(); updateBadge();
    const card = $(`.nb-card[data-entry="${e.id}"]`);
    if (card) card.scrollIntoView({ block: 'nearest' });
  }
  function nbSave(e) {
    const val = ($('#nb-edit') || {}).value || '', nb = NB();
    if (e.type === 'highlight') e.note = val.trim();
    else if (!val.trim() && e.isNew) { IT().notebook.splice(IT().notebook.indexOf(e), 1); nb.editing = null; renderPaneBody(); updateBadge(); return; }
    else e.text = val.trim() || e.text;
    const wasNew = e.isNew;
    delete e.isNew;
    nb.editing = null;
    renderPaneBody(); updateBadge();
    if (state.view === 'workbook' || state.view === 'reader') renderMain();
    toast(wasNew ? 'Note added' : 'Changes saved');
  }
  function nbCancel(e) {
    if (e.isNew) { IT().notebook.splice(IT().notebook.indexOf(e), 1); updateBadge(); }
    NB().editing = null;
    renderPaneBody();
  }
  function toggleBookmark(scope = 'main') {
    const t = bookmarkTarget(scope);
    if (!t) return;
    const bm = t.list.find((e) => e.type === 'bookmark' && t.match(e));
    if (bm) { t.list.splice(t.list.indexOf(bm), 1); toast(`Bookmark removed from ${t.label}`); }
    else { t.list.unshift({ id: 'bm' + Date.now(), type: 'bookmark', added: 'today', ts: Date.now(), ...t.make() }); toast(`Bookmarked ${t.label}`); }
    if (!IT().hasNotebook && IT().notebook.length) { IT().hasNotebook = true; buildChrome(); updateChrome(); }
    refreshBookmarks(); refreshRibbons(); renderToolbar(); if (!state.pdf) renderPaneBody(); updateBadge();
  }


  /* =====================================================================
     EVENTS
     ===================================================================== */
  document.addEventListener('click', (e) => {
    // Clicking the padding of a session item row acts like clicking the row
    if (e.target.classList && e.target.classList.contains('ci')) { const m = $('.ci-main', e.target); if (m) m.click(); return; }
    const el = e.target.closest('[data-action]');
    state.openFrom = e.target.closest('#pane') ? 'pane' : e.target.closest('#main') ? 'main' : e.target.closest('#docpane') ? 'doc' : null;
    // V2 overlay pane: clicking outside it closes it (the click still does its job)
    // (pane side test: clicks in the right-hand document pane — e.g. closing it — leave the left pane alone)
    if (V2 && state.paneOpen && $('.app').classList.contains('pane-overlay') && !e.target.closest(`#pane, #strip, #pane-divider, #tip-layer, .toast${TEST.variant === 'pane-test' ? ', #docpane' : ''}`)) setPaneOpen(false);
    if (!e.target.closest('.nb-menu') && !(el && /^nb-(menu|viewmenu)$/.test(el.dataset.action))) {
      if (closeMenus() && (!el || el.dataset.action === 'noop')) return;
    }
    { const pm = $('.pane-pages-menu'); if (pm && !pm.hidden && !e.target.closest('.pane-pages-menu') && !(el && el.dataset.action === 'pane-pages')) { pm.hidden = true; const pb = $('[data-action="pane-pages"]'); if (pb) pb.setAttribute('aria-expanded', 'false'); } }
    if (state.tbMenu && !e.target.closest('.tb-menu') && !(el && el.dataset.action === 'tb-menu')) {
      state.tbMenu = null; renderToolbar();
      if (!el || el.dataset.action === 'noop') return;
    }
    if (!el) return;
    if (el.getAttribute('aria-disabled') === 'true') return;
    const a = el.dataset.action;
    const n = el.dataset.n ? parseInt(el.dataset.n, 10) : null;
    const it = IT();
    if (a.startsWith('lib-')) return libAction(a, el);
    switch (a) {
      case 'noop': return;
      case 'nav-item': return switchItem(el.dataset.item);
      case 'back':
        if (state.backTo) { const p = state.backTo.page; state.backTo = null; return openWorkbook(p); }
        return backToDetail();
      case 'back-detail': return backToDetail();
      case 'nav-back': return navBack();
      case 'v2-open': return v2Open(el.dataset);
      case 'v2-author-extras': { // open Resources › Author extras on this session; back returns here
        state.resFrom = state.tab; state.tab = 'resources'; state.resView = 'extras'; state.resGroup = n;
        $('#pane-body').scrollTop = 0; renderPaneBody(); updateChrome(); syncURL(); return;
      }
      case 'v2-detail-session': { // detail page → open the Sessions pane on that session
        it.expanded.clear(); it.expanded.add(n); state.tab = 'sessions';
        if (!state.paneOpen) setPaneOpen(true);
        renderPaneBody(); updateChrome(); syncURL();
        const li = $(`#sess-${n}-items`); if (li) li.closest('.sess').scrollIntoView({ block: 'start', behavior: 'smooth' });
        return;
      }
      case 'v2-complete': return v2ToggleComplete(el.dataset.key);
      case 'v2-step': return v2GoKey(el.dataset.key);
      case 'v2-extras': { if (!it.v2Extras) it.v2Extras = new Set(); const k = n; if (it.v2Extras.has(k)) it.v2Extras.delete(k); else it.v2Extras.add(k); return renderPaneBody(); }
      case 'v2-doc-close': return v2CloseDoc();
      case 'v2-doc-main': return v2DocToMain();
      case 'v2-beside': return v2BesideVideo();
      case 'pl-tab': {
        state.playerTab = el.dataset.tab;
        const d = $('#pl-details');
        if (d) { d.outerHTML = renderPlayerDetails(cur()); highlightChapter(); }
        return;
      }
      case 'pl-seek': {
        if (state.clip) return;
        const c = MCUR();
        c.watched = Math.min(c.secs - 1, +el.dataset.t);
        if (state.ended) { state.ended = false; clearUpNext(); showEndcard(); }
        updateLive();
        if (!state.playing) setPlaying(true);
        return;
      }
      case 'pl-note': { // "Add note at 18:42" → Notebook tab with a new note tied to this moment
        if (!it.hasNotebook) { it.hasNotebook = true; buildChrome(); }
        if (state.theater) { state.theater = false; state.overlay.open = false; renderMain(); } // the pane needs to be visible
        if (state.pdf) closePdf(true);
        state.resView = null;
        state.tab = 'notebook';
        state.paneOpen = true;
        updateChrome();
        nbNew();
        syncURL();
        return;
      }
      case 'theater':
        state.theater = !state.theater;
        if (!state.theater) state.overlay.open = false;
        renderMain(); updateChrome(); syncURL();
        return;
      case 'study-panel': return toggleOverlay();
      case 'ov-tab': state.overlay.tab = el.dataset.tab; return toggleOverlay(true);
      case 'library': return goLibrary('home');
      case 'redeem': return toast('Redeem code isn’t part of this prototype');
      case 'resume': state.backTo = null; return openSession(doneCount() === TOTAL() ? 1 : it.current, true);
      case 'share': return toast('Link copied');
      case 'pdf-view': { // detail page "View" opens the PDF in the main view
        const d = it.id === 'study' ? { ...it.pdf, id: 'leader-guide', pages: 64 } : it.pdf;
        if (state.pdf) closePdf(true);
        state.mainPdf = { id: d.id || null, title: d.title, sub: `${it.title} · Whole ${it.id === 'event' ? 'event' : 'study'}`, pages: d.pages || 1, zoom: 100, page: 1 };
        state.mainPdfBack = { view: 'detail' };
        return goView('pdf');
      }
      case 'cast': return toast('Casting to a TV isn’t part of this prototype');
      case 'download': return toast(DL_TOAST);
      case 'print': return toast('Print isn’t part of this prototype');
      case 'open-main': { // move the pane PDF to the main view
        const doc = { ...state.pdf };
        closeMenus(true);
        closePdf(true); // pane returns to its previous tab and width
        const back = state.view === 'pdf' ? state.mainPdfBack : { view: state.view, wbPage: state.wbPage || (it.id === 'study' ? continuePage().page : null) };
        if (state.view === 'player') leavePlayerForBook();
        state.mainPdf = doc;
        state.mainPdfBack = back;
        $('#pane').classList.remove('no-anim');
        return goView('pdf');
      }
      case 'pdf-to-pane': { // "Move to side panel": main view goes back to where it was
        const doc = state.mainPdf;
        navBack();
        state.mainPdf = null;
        return openPdf(doc, doc.sub);
      }
      case 'main-pdf-back': return navBack();
      case 'pdf-close': return closePdf();
      case 'pdf-zoom': {
        const scope = el.dataset.scope, doc = pdfDoc(scope);
        doc.zoom = Math.min(200, Math.max(50, doc.zoom + parseInt(el.dataset.d, 10)));
        $$('[data-bind="pdf-zoom"]', scope === 'main' ? $('#main') : scope === 'doc' ? $('#docpane') : $('#pane')).forEach((x) => (x.textContent = doc.zoom + '%'));
        fitPdf(scope);
        return;
      }
      case 'tb-menu': state.tbMenu = state.tbMenu ? null : el.dataset.menu; return renderToolbar();
      case 'pane-pages': {
        const m = $('.pane-pages-menu'), open = m.hidden;
        m.hidden = !open; el.setAttribute('aria-expanded', String(open));
        if (open) { $$('button', m).forEach((b) => b.classList.toggle('is-on', +b.dataset.page === (state.pdf.page || 1))); const on = $('.is-on', m); if (on) on.scrollIntoView({ block: 'nearest' }); }
        return;
      }
      case 'tb-goto-page': if (el.dataset.scope === 'pane') {
        const m = $('.pane-pages-menu'); if (m) m.hidden = true;
        state.pdf.page = +el.dataset.page; scrollPdfTo('pane', +el.dataset.page);
        const pc = $('#pane [data-bind="pdf-page"]'); if (pc) pc.textContent = state.pdf.page;
        refreshBookmarks(); return;
      }
        state.tbMenu = null; state.mainPdf.page = +el.dataset.page; renderToolbar(); scrollPdfTo('main', +el.dataset.page); renderPaneFoot(); refreshBookmarks(); return;
      case 'tb-resume': {
        state.tbMenu = null;
        if (state.docked) return expandDocked();
        const r = resumeInfo();
        const back = state.view === 'workbook' ? { page: state.wbPage || continuePage().page } : null;
        state.mainPdf = null;
        openSession(r.n, true);
        if (back) { state.backTo = back; renderMain(); }
        return;
      }
      case 'font-size': state.fontStep = Math.min(FONT_STEPS.length - 1, Math.max(0, state.fontStep + parseInt(el.dataset.d, 10))); renderToolbar(); { const pc = $('.page-card'); if (pc) pc.style.setProperty('--fs', FONT_STEPS[state.fontStep]); } return;
      case 'toggle-play':
        if (state.upNext) return;
        if (state.ended) { // replay after "Cancel"
          const m = playerMedia(); m.obj.watched = 0; state.ended = false; showEndcard();
          return setPlaying(true);
        }
        return setPlaying(!state.playing);
      case 'seek-rel': return seekRel(parseInt(el.dataset.d, 10));
      case 'upnext-play': { const nn = state.upNext.n; return playNextSession(nn); }
      case 'upnext-cancel': clearUpNext(); showEndcard(); return;
      case 'speed':
        state.speed = SPEEDS[(SPEEDS.indexOf(state.speed) + 1) % SPEEDS.length];
        el.textContent = speedLabel();
        if (state.playing) setPlaying(true);
        return;
      case 'cc':
        state.cc = !state.cc;
        el.classList.toggle('is-on', state.cc);
        el.setAttribute('aria-pressed', String(state.cc));
        $('.video-caption').hidden = !state.cc;
        return;
      case 'fullscreen': {
        const v = $('#video');
        if (document.fullscreenElement) document.exitFullscreen(); else if (v.requestFullscreen) v.requestFullscreen();
        return;
      }
      case 'play-session': state.backTo = null; return openSession(n, true);
      case 'wb-watch': { // "Watch Session 5 video" on a workbook page
        const page = state.wbPage || continuePage().page;
        stopVideo();
        openSession(n, true);
        state.backTo = { page };
        renderMain();
        return;
      }
      case 'play-clip': {
        const i = parseInt(el.dataset.i, 10), x = it.sessions[n - 1].contents[i];
        state.backTo = null;
        return playClip(x, n, i, `Session ${n} extra`);
      }
      case 'ci-more': { if (!it.moreOpen) it.moreOpen = new Set(); it.moreOpen.add(n); return renderPaneBody(); }
      case 'toggle-session': {
        const li = el.closest('.sess'), open = !it.expanded.has(n);
        if (open) { // only one session open at a time
          it.expanded.clear();
          $$('.sess.is-open').forEach((o) => { if (o === li) return; o.classList.remove('is-open'); const r = $('.sess-row', o); if (r) r.setAttribute('aria-expanded', 'false'); const l = $('.ci-list', o); if (l) l.hidden = true; });
          it.expanded.add(n);
        } else it.expanded.delete(n);
        li.classList.toggle('is-open', open);
        el.setAttribute('aria-expanded', String(open));
        $('.ci-list', li).hidden = !open;
        syncURL(); // keep the link's open sessions current
        return;
      }
      case 'open-workbook': return openWorkbook(parseInt(el.dataset.page, 10));
      case 'wb-page': state.tbMenu = null; return openWorkbook(parseInt(el.dataset.page, 10));
      case 'wb-week': {
        const n0 = wbSessionOf(state.wbPage || continuePage().page), t = n0 + parseInt(el.dataset.dir, 10);
        if (t < 1 || t > ITEMS.study.sessions.length) return;
        return openWorkbook(ITEMS.study.workbook.starts[t - 1]);
      }
      case 'ebook-page': state.tbMenu = null; return openReader(parseInt(el.dataset.page, 10));
      case 'toggle-bookmark': return toggleBookmark(el.dataset.scope || 'main');
      case 'open-file': if (TEST.filesMain) { // test variant: session-list PDFs open in the main view (a playing video floats)
        const x = it.sessions[n - 1].contents[parseInt(el.dataset.i, 10)];
        if (state.pdf) closePdf(true);
        const back = state.view === 'pdf' ? state.mainPdfBack : { view: state.view, wbPage: state.wbPage || continuePage().page };
        if (state.view === 'player') leavePlayerForBook();
        state.mainPdf = { id: x.id || null, title: x.title, sub: `${it.title} · Session ${n}`, pages: x.pages || 1, zoom: 100, page: 1 };
        state.mainPdfBack = back;
        return goView('pdf');
      }
      return openPdf(it.sessions[n - 1].contents[parseInt(el.dataset.i, 10)], `${it.title} · Session ${n}`);
      case 'pane-toggle': return setPaneOpen(!state.paneOpen);
      case 'pane-tab': return selectTab(el.dataset.tab);
      case 'pane-width': setPaneW(RANGES[el.dataset.range].def, true); syncURL(); return;

      /* Docked / mini player */
      case 'dock-bar': state.dockBar = true; state.dockBarAuto = false; return renderDock();
      case 'dock-unbar': state.dockBar = false; state.dockBarAuto = false; return renderDock();
      case 'dock-expand': return expandDocked();
      case 'dock-close': stopVideo(); renderDock(); if (sameItem()) renderPaneBody(); syncURL(); return;

      /* Notebook */
      case 'nb-filter': { const nb = NB(); nb.filter = el.dataset.f; if (nb.filter !== 'highlight') nb.color = null; return renderPaneBody(); }
      case 'nb-color': NB().color = el.dataset.c || null; return renderPaneBody();
      case 'nb-viewmenu': { const nb = NB(); nb.viewMenu = !nb.viewMenu; nb.menuId = null; renderPaneBody(); const f = $('.nb-viewmenu [aria-checked="true"]'); if (f) f.focus(); return; }
      case 'nb-view': NB()[el.dataset.key] = el.dataset.val; return renderPaneBody();
      case 'nb-group': { const g = parseInt(el.dataset.g, 10), exp = nbExpanded(); if (exp.has(g)) exp.delete(g); else exp.add(g); return renderNbList(); }
      case 'nb-menu': {
        const nb = NB();
        nb.menuId = nb.menuId === el.dataset.id ? null : el.dataset.id;
        nb.viewMenu = false;
        renderNbList();
        const f = $('.nb-menu [role="menuitem"]'); if (f) f.focus();
        return;
      }
      case 'nb-srcgroup': { const k = el.dataset.k, s = NB().srcCollapsed; if (s.has(k)) s.delete(k); else s.add(k); return renderNbList(); }
      case 'nb-src': return nbOpenSource(findEntry(el.dataset.id));
      case 'nb-edit': { const nb = NB(); nb.editing = el.dataset.id; nb.menuId = null; return renderNbList(); }
      case 'nb-copy': {
        const x = findEntry(el.dataset.id);
        NB().menuId = null;
        try { navigator.clipboard && navigator.clipboard.writeText(x.text + (x.note ? `\n${x.note}` : '')).catch(() => {}); } catch (_) {}
        renderNbList();
        return toast('Copied to clipboard');
      }
      case 'nb-delete': return nbDelete(findEntry(el.dataset.id));
      case 'nb-save': return nbSave(findEntry(el.dataset.id));
      case 'nb-cancel': return nbCancel(findEntry(el.dataset.id));
      case 'nb-new': return nbNew();

      /* Resources */
      case 'res-view': state.resView = el.dataset.v; state.resGroup = null; $('#pane-body').scrollTop = 0; renderPaneBody(); renderPaneHead(); return;
      case 'res-back':
        state.resView = null;
        if (state.resFrom) { state.tab = state.resFrom; state.resFrom = null; renderPaneBody(); updateChrome(); syncURL(); return; }
        renderPaneBody(); renderPaneHead(); return;
      case 'res-group': { const g = parseInt(el.dataset.g, 10), openG = state.resGroup == null ? it.current : state.resGroup; state.resGroup = openG === g ? -1 : g; return renderPaneBody(); }
      case 'res-play': {
        const x = resolveRes(el);
        state.backTo = null;
        if (x.intro) return openSession(1, true);
        if (el.dataset.src === 'session') return playClip(x, x.session, x.i, `Session ${x.session} extra`);
        const g = el.dataset.g ? parseInt(el.dataset.g, 10) : 0;
        return playClip(x, g || null, null, g ? `Session ${g} extra` : 'Author extra');
      }
      case 'res-open': return openPdf(resolveRes(el), `${it.title} · ${el.dataset.src === 'session' || el.dataset.src === 'vguide' ? `Session ${el.dataset.n}` : el.dataset.src === 'extra' ? `Session ${el.dataset.g} extra` : it.id === 'event' ? 'Event files' : 'Study files'}`);
      case 'res-save': return toast(DL_TOAST);
      case 'res-bible': return toast(`The ${el.dataset.abbr} would open in the Bible reader, which isn't part of this prototype`);
      case 'res-store': return toast(STORE_TOAST);
    }
  });

  document.addEventListener('input', (e) => { if (e.target.id === 'nb-q') { NB().q = e.target.value; renderNbList(); } });

  document.addEventListener('fullscreenchange', () => {
    const b = $('[data-action="fullscreen"]');
    if (b) { b.innerHTML = document.fullscreenElement ? I.exitFullscreen : I.fullscreen; b.setAttribute('aria-label', document.fullscreenElement ? 'Exit full screen' : 'Full screen'); }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === '\\' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); return setPaneOpen(!state.paneOpen); }
    const tag = (e.target.tagName || '').toLowerCase();
    const typing = ['input', 'textarea', 'select'].includes(tag);
    // Researcher control (hidden): Shift+E skips to 5 seconds before the end
    if (e.shiftKey && (e.key === 'E' || e.key === 'e') && !typing && hasVideo()) {
      const m = playerMedia();
      m.obj.watched = Math.max(0, m.secs - 5);
      updateLive();
      if (!state.playing && !state.ended) setPlaying(true);
      return;
    }
    if ((e.key === 't' || e.key === 'T') && !e.metaKey && !e.ctrlKey && !e.shiftKey && !typing && state.view === 'player') {
      e.preventDefault(); state.theater = !state.theater; if (!state.theater) state.overlay.open = false; renderMain(); updateChrome(); syncURL(); return;
    }
    if ((e.key === 's' || e.key === 'S') && !e.metaKey && !e.ctrlKey && !e.shiftKey && !typing && state.view === 'player' && (state.theater || document.fullscreenElement)) { e.preventDefault(); return toggleOverlay(); }
    if (e.key === 'Escape' && state.overlay.open && !document.fullscreenElement) { toggleOverlay(false); return; }
    if (e.key === 'Escape') {
      if (closeMenus()) return;
      if (NB().editing) { const x = findEntry(NB().editing); if (x) nbCancel(x); return; }
    }
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && e.target.id === 'nb-edit') { const x = findEntry(NB().editing); if (x) nbSave(x); return; }
    if (e.key === ' ' && state.view === 'player' && !typing && tag !== 'button' && e.target.getAttribute('role') !== 'slider') {
      e.preventDefault();
      if (!state.ended) setPlaying(!state.playing);
    }
  });

  // Refit PDF pages once the pane finishes animating to a new width
  $('#pane').addEventListener('transitionend', (e) => { if (e.propertyName === 'width') { fitPdf('pane'); fitPdf('main'); fitPdf('doc'); positionMini(); } });


  /* =====================================================================
     V2 LAYOUT — sessions pane on the left; the main view shows whichever
     session piece is selected; documents opened from the video open in a
     right-hand pane (and the left pane collapses to make room)
     ===================================================================== */
  const DAY_TITLES = {
    4: ['God speaks', 'Through the Bible', 'Hearing His voice', 'Through prayer', 'Through circumstances']
  };
  const DAY_GENERIC = ['Opening the week', 'Going deeper', 'Listening well', 'Responding', 'Looking back'];
  function v2ActiveKey() {
    const v = state.view;
    if (v === 'player') return state.clip ? `extra-${state.clip.n}-${state.clip.i}` : `video-${IT().current}`;
    if (v === 'pdf' && state.mainPdf && state.mainPdf.key) return state.mainPdf.key;
    if (v === 'pdf' && state.mainPdf && GROUPED && !V2) { // opened some other way (e.g. "Open in main view"): match it to a session piece by title
      let key = null;
      (IT().sessions || []).forEach((ss) => ss.contents.forEach((x, i) => { if (!key && x.kind === 'file' && (x.title === state.mainPdf.title || (/^Discussion questions/.test(x.title) && state.mainPdf.title === `Discussion questions · session ${ss.n}`))) key = `file-${ss.n}-${i}`; }));
      if (key) return key;
    }
    if (v === 'workbook') { const p = state.wbPage || continuePage().page; return `day-${wbSessionOf(p)}-${wbDayOf(p)}`; }
    return null;
  }
  const v2St = {
    done: () => `<span class="v2-st is-done">${I.check}</span>`,
    open: () => '<span class="v2-st is-open"></span>',
    part: (f, live) => `<span class="v2-st"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="var(--border)" stroke-width="2"/><circle ${live ? 'data-bind="v2-vid-ring"' : ''} cx="8" cy="8" r="6" fill="none" stroke="var(--brand)" stroke-width="2" stroke-linecap="round" stroke-dasharray="37.7" stroke-dashoffset="${37.7 * (1 - f)}" transform="rotate(-90 8 8)"/></svg></span>`
  };
  function v2Item(o) {
    // o: { key, kind, n, d, i, page, st, title, sub, thumb, bar }
    const active = v2ActiveKey() === o.key || !!o.side;
    // Test variants: status (check / circle / ring) stays as is; the active row gets a left bar (CSS) and the playing video a pulsing dot on the right
    const pulsing = NOW_DOT && playingKey() === o.key;
    const dot = NOW_DOT ? o.st : active ? '<span class="v2-st is-now"><span class="play-dot"></span></span>' : o.st;
    // Test variants: clicking the video that's already in the main view plays / pauses it; the thumbnail shows pause while it plays
    const toggles = NOW_DOT && active && state.view === 'player' && (o.kind === 'video' || o.kind === 'extra');
    const action = toggles ? 'toggle-play' : 'v2-open';
    const label = toggles ? `aria-label="${state.playing ? 'Pause' : 'Play'} ${esc(o.title)}"` : '';
    const live = o.live ? 'data-bind' : 'data-x'; // the loaded session video updates as it plays (see updateLive)
    return `<button type="button" class="v2-item ${active ? 'is-active' : ''}" data-action="${action}" data-kind="${o.kind}" data-n="${o.n}" ${o.i != null ? `data-i="${o.i}"` : ''} ${o.page ? `data-page="${o.page}"` : ''} aria-current="${active}" ${label}>
      ${dot}
      ${o.thumb ? `<span class="v2-thumb w-not-compact" style="background:${o.thumb}"><span>${pulsing ? I.pause : I.playSm}</span></span>` : ''}
      <span class="v2-text"><b>${esc(o.title)}</b>${o.sub ? `<small ${live}="v2-vid-sub">${o.sub}</small>` : ''}${o.bar != null ? `<span class="mini-bar"><i ${live}="v2-vid-fill" style="width:${o.bar * 100}%"></i></span>` : ''}</span>
      ${pulsing ? nowDot(true) : ''}
    </button>`;
  }
  /* --- V2: what's in each session, in order (also drives the completion / continue bar) --- */
  // Pieces of a session; `it` defaults to the open item (library pages pass the study explicitly)
  function v2Pieces(s, it = IT()) {
    const R = it.resources || {};
    const vg = s.contents.findIndex((x) => x.kind === 'file' && /^Discussion questions/.test(x.title));
    const author = it.id === 'study' && R.extras ? (R.extras.find((g) => g.n === s.n) || { items: [] }).items : null;
    const authorTitles = new Set((author || []).map((x) => x.title));
    const others = s.contents.map((x, i) => ({ x, i })).filter(({ x, i }) => x.kind !== 'reading' && i !== vg && !authorTitles.has(x.title));
    const reading = it.id === 'study' && readingFor(s);
    const days = reading ? [1, 2, 3, 4, 5].map((d) => ({ d, page: dayPage(s.n, d), title: `Day ${d} · ${(DAY_TITLES[s.n] || DAY_GENERIC)[d - 1]}` })) : [];
    // Ordered steps for "continue": video → discussion questions → group files → Day 1–5
    const steps = [{ key: `video-${s.n}`, label: 'Session video' }];
    if (vg >= 0) steps.push({ key: `file-${s.n}-${vg}`, label: 'Discussion questions' });
    others.forEach(({ x, i }) => steps.push({ key: `${x.kind === 'extra' ? 'extra' : 'file'}-${s.n}-${i}`, label: x.title }));
    days.forEach((d) => steps.push({ key: `day-${s.n}-${d.d}`, label: d.title }));
    return { vg, others, author, days, steps };
  }
  function v2CountLabel(s) {
    const p = v2Pieces(s), bits = [];
    if (p.days.length) bits.push('5 workbook days');
    const docs = (p.vg >= 0 ? 1 : 0) + p.others.length;
    if (!p.days.length) bits.push(`${1 + docs} item${docs ? 's' : ''}`);
    if (p.author && p.author.length) bits.push(`${p.author.length} extra${p.author.length > 1 ? 's' : ''}`);
    return bits.join(' · ');
  }
  // Completion: done sessions are fully complete; the current session is complete up to where the reader is
  function v2DoneSet(it = IT()) {
    if (!it.v2Done) {
      it.v2Done = new Set();
      it.sessions.forEach((s) => {
        const p = v2Pieces(s, it);
        if (s.done) p.steps.forEach((st) => it.v2Done.add(st.key));
        else if (s.n === it.current && it.id === 'study') {
          const cd = continuePage().day;
          p.days.forEach((d) => { if (d.d < cd) it.v2Done.add(`day-${s.n}-${d.d}`); });
        }
      });
    }
    return it.v2Done;
  }
  const v2IsDone = (key) => v2DoneSet().has(key);
  function v2ToggleComplete(key) {
    const set = v2DoneSet(), it = IT();
    if (set.has(key)) set.delete(key); else set.add(key);
    // A session is complete when every piece is
    const n = +key.split('-')[1], s = it.sessions[n - 1];
    const all = v2Pieces(s).steps.every((st) => set.has(st.key));
    if (all && !s.done) { s.done = true; toast(`Session ${n} complete`); }
    if (!V2 && set.has(key) && v2Pieces(s).days.every((d) => set.has(`day-${n}-${d.d}`))) toast(`All 5 workbook days complete for Session ${n}`);
    renderPaneBody(); v2RenderStepBar(); updateRing();
  }
  function v2GoKey(key) {
    const [kind, n, a] = key.split('-');
    if (kind === 'video') return v2Open({ kind: 'video', n });
    if (kind === 'day') return v2Open({ kind: 'day', n, page: dayPage(+n, +a) });
    return v2Open({ kind, n, i: a });
  }
  function v2StepContext() {
    const key = v2ActiveKey();
    if (!key || IT().id !== 'study') return null;
    const n = +key.split('-')[1], it = IT();
    if (!V2) { // Version 1: workbook days only (video + discussion questions not tracked yet)
      if (state.view !== 'workbook') return null;
      const days = v2Pieces(it.sessions[n - 1]).days.map((d) => ({ key: `day-${n}-${d.d}`, label: d.title }));
      const idx = days.findIndex((st) => st.key === key);
      if (idx < 0) return null;
      let next = days[idx + 1] || null;
      const ns = it.sessions[n];
      if (!next && ns && v2Pieces(ns).days.length) next = { key: `day-${n + 1}-1`, label: `Session ${n + 1} · Day 1` };
      const doneN = days.filter((d) => v2IsDone(d.key)).length;
      return { key, n, step: days[idx], idx, total: days.length, next, prev: days[idx - 1] || null, sub: `${doneN} of ${days.length} days complete` };
    }
    const steps = v2Pieces(it.sessions[n - 1]).steps;
    const idx = steps.findIndex((st) => st.key === key);
    if (idx < 0) return null;
    let next = steps[idx + 1] || null, prev = steps[idx - 1] || null;
    if (!next && it.sessions[n]) next = { key: `video-${n + 1}`, label: `Session ${n + 1} video` };
    return { key, n, step: steps[idx], idx, total: steps.length, next, prev };
  }
  function v2RenderStepBar() {
    const main = $('#main');
    let bar = $('#v2-stepbar');
    const ctx = state.view === 'detail' || NO_STEPBAR ? null : v2StepContext();
    main.classList.toggle('has-stepbar', !!ctx);
    if (!ctx) { if (bar) bar.remove(); return; }
    const done = v2IsDone(ctx.key);
    const html = `
      <div class="v2-stepbar-in">
        <span class="sb-where"><b>Session ${ctx.n} · ${esc(ctx.step.label)}</b><small>${ctx.sub || `${ctx.idx + 1} of ${ctx.total} in this session`}</small></span>
        <button type="button" class="sb-complete ${done ? 'is-done' : ''}" data-action="v2-complete" data-key="${ctx.key}" aria-pressed="${done}">${done ? I.checkSm : '<span class="sb-ring"></span>'}<span>${done ? 'Completed' : 'Mark complete'}</span></button>
        <span class="spacer"></span>
        ${ctx.prev ? `<button type="button" class="sb-prev" data-action="v2-step" data-key="${ctx.prev.key}">${I.back}<span>${esc(ctx.prev.label)}</span></button>` : ''}
        ${ctx.next ? `<button type="button" class="btn-primary sm sb-next" data-action="v2-step" data-key="${ctx.next.key}"><span class="btn-text"><b>Next: ${esc(ctx.next.label)}</b></span>${I.chevRight}</button>` : ''}
      </div>`;
    if (!bar) { bar = document.createElement('div'); bar.id = 'v2-stepbar'; bar.className = 'v2-stepbar'; }
    bar.innerHTML = html;
    main.appendChild(bar); // last child of the scroll area → sticks to the bottom
    positionMini();
  }
  function renderV2Items(s) {
    const it = IT(), isCur = s.n === it.current;
    const p = v2Pieces(s);
    const live = NOW_DOT && isLoaded(s); // test variants: the loaded video always shows its time + bar so they can tick
    const inProg = (s.watched > 0 && s.watched < s.secs) || live;
    const doneSt = (key, fallback) => (v2IsDone(key) ? v2St.done() : fallback);
    let html = '<div class="v2-group">Group session</div>';
    html += v2Item({ key: `video-${s.n}`, kind: 'video', n: s.n, title: 'Session video', thumb: s.thumb, live,
      sub: inProg ? `${fmt(s.watched)} of ${fmt(s.secs)}` : s.done ? `${s.min} min · Watched` : `${s.min} min`,
      bar: inProg ? s.watched / s.secs : null,
      st: doneSt(`video-${s.n}`, inProg ? v2St.part(s.watched / s.secs, live) : v2St.open()) });
    const sideDoc = DQ_SIDE ? (V2 ? state.docPdf : state.pdf) : null; // dqSide: the Discussion questions open in a side pane count as active
    if (p.vg >= 0) html += v2Item({ key: `file-${s.n}-${p.vg}`, kind: 'file', n: s.n, i: p.vg, title: 'Discussion questions', side: !!sideDoc && sideDoc.title === s.contents[p.vg].title, sub: `For group time · ${s.contents[p.vg].pages || 2} pages`, st: doneSt(`file-${s.n}-${p.vg}`, v2St.open()) });
    p.others.forEach(({ x, i }) => {
      const key = `${x.kind === 'extra' ? 'extra' : 'file'}-${s.n}-${i}`;
      html += v2Item({ key, kind: x.kind, n: s.n, i, title: x.title, sub: `${x.sub} · ${x.meta}`, thumb: x.kind === 'extra' ? s.thumb : null, st: doneSt(key, v2St.open()) });
    });
    if (p.days.length) {
      const curDay = isCur ? continuePage().day : 0;
      html += '<div class="v2-group">On your own · Workbook</div>';
      p.days.forEach((d) => {
        const key = `day-${s.n}-${d.d}`;
        html += v2Item({ key, kind: 'day', n: s.n, page: d.page, title: d.title, sub: `p. ${d.page}${isCur && d.d === curDay && !v2IsDone(key) ? ' · reading now' : ''}`, st: doneSt(key, v2St.open()) });
      });
    }
    if (p.author && p.author.length) {
      html += `<button type="button" class="v2-extras-link" data-action="v2-author-extras" data-n="${s.n}">${p.author.length} author extra${p.author.length > 1 ? 's' : ''} for this session <span class="v2-chev">${I.chevRight}</span></button>`;
    }
    return html;
  }
  // Clicking a piece of a session puts it in the main view
  // Default width of the document pane beside the video: roomy, but leaves the video at least ~520px
  const docDefW = () => Math.max(320, Math.min(600, winW() - 56 - 520));
  function v2Open(d) {
    const it = IT(), n = +d.n;
    // Keep the Sessions pane in step: open this session (only) and bring it into view
    if (!it.expanded.has(n) || it.expanded.size > 1) { it.expanded.clear(); it.expanded.add(n); }
    if (d.kind !== 'day') requestAnimationFrame(() => revealPaneSession(n));
    if (d.kind === 'video') { state.backTo = null; return openSession(n, true); }
    if (d.kind === 'day') return openWorkbook(+d.page);
    const x = it.sessions[n - 1].contents[+d.i];
    if (d.kind === 'extra') return playClip(x, n, +d.i, `Session ${n} extra`);
    if (DQ_SIDE && isDQ(x.title)) return openPdf(x, `${it.title} · Session ${n}`); // side pane, not the main view
    // file → main view (if it's already open beside the video, it moves here rather than showing twice)
    if (state.view === 'player') leavePlayerForBook();
    state.docPdf = null; state.docLeftWas = null; renderDocPane();
    state.mainPdf = { id: null, key: `file-${n}-${d.i}`, title: /^Discussion questions/.test(x.title) ? `Discussion questions · session ${n}` : x.title, sub: `${it.title} · Session ${n}`, pages: x.pages || 1, zoom: 100, page: 1 };
    return goView('pdf');
  }
  // Documents opened while the video is the main item open in the right-hand pane
  function v2OpenDoc(doc, context) {
    const it = IT();
    if (state.view === 'player' && state.openFrom !== 'pane') {
      if (state.docPdf && state.docPdf.title === doc.title) return; // already open beside the video
      state.docPdf = { id: doc.id || null, title: doc.title, sub: context, pages: doc.pages || 1, zoom: 100, page: 1 };
      if (state.docLeftWas == null) state.docLeftWas = state.paneOpen;
      state.paneOpen = false; // collapse the left pane to give the document room
      updateChrome();
      renderDocPane();
      syncURL();
      return;
    }
    // Opened from the left pane (Sessions / Resources / Notebook) → it's navigation: main view.
    // A playing video floats as the mini-player; a document already open beside the video moves here instead of showing twice.
    if (state.docPdf && state.docPdf.title === doc.title) { state.docPdf = null; state.docLeftWas = null; renderDocPane(); }
    if (state.view === 'player') leavePlayerForBook();
    // If this document is one of a session's pieces, link it to that item (highlight + completion bar)
    let key = null;
    it.sessions.forEach((ss) => ss.contents.forEach((x, i) => { if (!key && x.kind === 'file' && (x.title === doc.title || (/^Discussion questions/.test(x.title) && doc.title === `Discussion questions · session ${ss.n}`))) key = `file-${ss.n}-${i}`; }));
    state.mainPdf = { id: doc.id || null, key, title: doc.title, sub: context || it.title, pages: doc.pages || 1, zoom: 100, page: 1 };
    return goView('pdf');
  }
  // "Open beside video": the PDF moves to the right pane and the floating video returns to the main view
  function v2BesideVideo() {
    const d = state.mainPdf;
    if (!d || !state.docked) return;
    state.mainPdf = null;
    expandDocked();
    state.docPdf = { ...d };
    if (state.docLeftWas == null) state.docLeftWas = state.paneOpen;
    state.paneOpen = false;
    updateChrome();
    renderDocPane();
    syncURL();
  }
  function renderDocPane() {
    const dp = $('#docpane');
    if (!dp) return;
    const d = state.docPdf;
    document.querySelector('.app').classList.toggle('has-docpane', !!d);
    v2PaneMode();
    if (!d) { dp.hidden = true; dp.innerHTML = ''; return; }
    dp.hidden = false;
    dp.style.width = (state.docW || docDefW()) + 'px';
    dp.innerHTML = `<div class="doc-divider" data-action="noop" title="Drag to resize. Double-click to reset." role="separator" aria-orientation="vertical" aria-label="Resize document pane"></div>
      <header class="docpane-head">
        <h2 class="pdf-title">${esc(d.title)}</h2>
        <button type="button" class="btn-chip" data-action="v2-doc-main" data-tip="Open in main view" data-tip-pos="bottom">${I.external}<span>Open in main view</span></button>
        <button type="button" class="icon-btn sm" data-action="v2-doc-close" aria-label="Close document" data-tip="Close" data-tip-pos="bottom-end">${I.close}</button>
      </header>
      <div class="pdf-bar"><span class="pdf-bar-left"><span class="pdf-zoom">
          <button type="button" class="icon-btn xs" data-action="pdf-zoom" data-scope="doc" data-d="-10" aria-label="Zoom out">${I.minus}</button><span data-bind="pdf-zoom">${d.zoom}%</span>
          <button type="button" class="icon-btn xs" data-action="pdf-zoom" data-scope="doc" data-d="10" aria-label="Zoom in">${I.plus}</button></span></span>
        <span class="pdf-bar-right"><span class="pdf-page-count">Page <span data-bind="doc-page">${d.page || 1}</span> of ${d.pages}</span>
          <button type="button" class="icon-btn sm" data-action="print" aria-label="Print" data-tip="Print" data-tip-pos="bottom">${I.print}</button>
          <button type="button" class="icon-btn sm" data-action="download" aria-label="Save to computer" data-tip="Save to computer" data-tip-pos="bottom-end">${I.save}</button></span></div>
      ${renderPdf(d, 'doc')}`;
    bindPdfScroll('doc');
  }
  // Drag the left edge of the document pane to resize it (320–720px)
  document.addEventListener('pointerdown', (e) => {
    const d = e.target.closest && e.target.closest('.doc-divider');
    if (!d) return;
    e.preventDefault();
    const dp = $('#docpane'), sx = e.clientX, sw = dp.offsetWidth;
    d.setPointerCapture(e.pointerId);
    document.body.classList.add('is-resizing');
    const mv = (ev) => {
      const max = Math.min(720, window.innerWidth - 480);
      state.docW = Math.round(Math.max(320, Math.min(max, sw + (sx - ev.clientX))));
      dp.style.width = state.docW + 'px';
      fitPdf('doc'); fitPdf('main'); v2PaneMode();
    };
    const up = () => { document.body.classList.remove('is-resizing'); d.removeEventListener('pointermove', mv); d.removeEventListener('pointerup', up); };
    d.addEventListener('pointermove', mv);
    d.addEventListener('pointerup', up);
  });
  document.addEventListener('dblclick', (e) => {
    if (!(e.target.closest && e.target.closest('.doc-divider'))) return;
    state.docW = docDefW(); $('#docpane').style.width = state.docW + 'px'; fitPdf('doc');
  });
  function v2CloseDoc() {
    state.docPdf = null;
    if (state.docLeftWas) state.paneOpen = true;
    state.docLeftWas = null;
    renderDocPane();
    updateChrome();
    if (DQ_SIDE) renderPaneBody(); // clear the Discussion questions row's open state
    syncURL();
  }
  // dqSide (left-pane layout): Discussion questions open in the right-hand document pane from anywhere,
  // beside whatever is in the main view; the left pane stays as it is
  function v2DocSide(doc, context) {
    if (!(state.docPdf && state.docPdf.title === doc.title)) {
      state.docPdf = { id: doc.id || null, title: doc.title, sub: context, pages: doc.pages || 1, zoom: 100, page: 1 };
    }
    renderDocPane();
    updateChrome();
    renderPaneBody();
    syncURL();
  }
  function v2DocToMain() {
    const d = state.docPdf;
    state.docPdf = null;
    state.docLeftWas = null;
    // left pane stays closed: the playing video floats as the mini-player over the main view
    renderDocPane();
    if (state.view === 'player') leavePlayerForBook();
    state.mainPdf = { ...d };
    goView('pdf');
  }
  function v2AfterRender() {
    v2RenderStepBar();
    // Breadcrumbs across the top
    const bar = $('#v2-crumbs');
    if (bar) {
      const last = state.history[state.history.length - 1];
      const lib = isLib();
      bar.innerHTML = `${last && !lib ? `<button type="button" class="back-chip" data-action="nav-back" aria-label="Back to ${esc(locLabel(last))}">${I.back}<span>${esc(locLabel(last))}</span></button><span class="crumb-divider"></span>` : ''}<nav class="crumbs" aria-label="Breadcrumb">
        ${state.view === 'home' ? `<span class="crumb-current crumb-home" aria-current="page" aria-label="Home">${I.home}</span>` : `<button type="button" class="crumb-link crumb-home" data-action="library" aria-label="Home" data-tip="Home" data-tip-pos="bottom-start">${I.home}</button>`}
        ${state.view === 'home' ? '' : '<span class="crumb-sep">/</span>'}
        ${state.view === 'books' ? '<span class="crumb-current" aria-current="page">Books</span>' : lib ? '' : `${IT().kind === 'ebook' ? '<button type="button" class="crumb-link" data-action="lib-go" data-view="books">Books</button>' : (IT().id === 'event' ? '<button type="button" class="crumb-link" data-action="lib-go" data-view="events">Events</button>' : '<button type="button" class="crumb-link" data-action="lib-go" data-view="studies">Bible Studies</button>')}<span class="crumb-sep">/</span>`}
        ${lib ? '' : state.view === 'detail' || isBook() ? `<span class="crumb-current" aria-current="page">${IT().title}</span>` : `<button type="button" class="crumb-link" data-action="back-detail">${IT().title}</button>`}
      </nav>
      <span class="spacer"></span>
      <button class="user" type="button" aria-label="Account: John"><span class="avatar">J</span><span>John</span></button>`;
    }
    // Documents beside the video only make sense while the video is the main item
    // (Discussion questions opened to the side stay open while you move around: dqSide)
    if (state.view !== 'player' && state.docPdf && !(DQ_SIDE && isDQ(state.docPdf.title))) { state.docPdf = null; state.docLeftWas = null; renderDocPane(); }
  }

  /* ---------- Tooltips: one floating layer above everything (never clipped by the pane) ---------- */
  (function tooltips() {
    const tip = document.createElement('div');
    tip.id = 'tip-layer';
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);
    let target = null, timer = null;
    const hide = () => { clearTimeout(timer); target = null; tip.classList.remove('show'); };
    function place(el) {
      const text = el.dataset.tip;
      if (!text || !document.body.contains(el)) return hide();
      tip.textContent = text;
      const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, gap = 8, pad = 8;
      let pos = el.dataset.tipPos || 'bottom', x, y;
      const calc = () => {
        if (pos === 'left') { x = r.left - w - gap; y = r.top + r.height / 2 - h / 2; }
        else if (pos === 'right') { x = r.right + gap; y = r.top + r.height / 2 - h / 2; }
        else if (pos === 'top') { x = r.left + r.width / 2 - w / 2; y = r.top - h - gap; }
        else if (pos === 'bottom-end') { x = r.right - w; y = r.bottom + gap; }
        else if (pos === 'bottom-start') { x = r.left; y = r.bottom + gap; }
        else { x = r.left + r.width / 2 - w / 2; y = r.bottom + gap; }
      };
      calc();
      if (pos === 'left' && x < pad) { pos = 'bottom'; calc(); }
      if (pos === 'top' && y < pad) { pos = 'bottom'; calc(); }
      if (y + h > window.innerHeight - pad) y = r.top - h - gap;
      x = Math.max(pad, Math.min(window.innerWidth - w - pad, x));
      y = Math.max(pad, y);
      tip.style.left = x + 'px';
      tip.style.top = y + 'px';
      tip.classList.add('show');
    }
    function arm(el, delay) {
      if (el === target) return;
      hide();
      target = el;
      timer = setTimeout(() => place(el), delay);
    }
    document.addEventListener('mouseover', (e) => {
      const el = e.target.closest('[data-tip]');
      if (el) arm(el, 350); else if (target) hide();
    });
    document.addEventListener('mouseout', (e) => {
      if (!target) return;
      const to = e.relatedTarget;
      if (!to || !to.closest || to.closest('[data-tip]') !== target) hide();
    });
    document.addEventListener('focusin', (e) => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el && el.matches(':focus-visible')) arm(el, 0); });
    document.addEventListener('focusout', hide);
    ['mousedown', 'keydown', 'wheel'].forEach((ev) => document.addEventListener(ev, hide, { passive: true, capture: true }));
    window.addEventListener('resize', hide);
  })();

  $('#main').addEventListener('scroll', onWbScroll, { passive: true });

  /* =====================================================================
     LIBRARY — All items (home) + Books category. Not tied to one item, so the
     item pane + icon strip step aside while these are showing.
     ===================================================================== */
  const LIB = window.DATA.library;
  const LIB_VIEWS = ['home', 'books', 'studies', 'events'];
  const isLib = () => LIB_VIEWS.includes(state.view);
  function itemStatus(id) {
    if (id === 'ebook') return state.page > 1 ? 'prog' : 'new';
    const it = ITEMS[id];
    if (!it || !it.sessions.length) return 'new';
    if (it.sessions.every((s) => s.done)) return 'done';
    return it.sessions.some((s) => s.done || s.watched > 0) ? 'prog' : 'new';
  }
  function libEntries() {
    return [
      { id: 'study', type: 'studies', recent: 1, title: ITEMS.study.title, status: itemStatus('study') },
      { id: 'ebook', type: 'books', recent: 2, title: ITEMS.ebook.title, status: itemStatus('ebook') },
      { id: 'event', type: 'events', recent: 3, title: ITEMS.event.title, status: itemStatus('event') },
      ...LIB.otherBooks.map((b, i) => ({ id: b.id, type: 'books', recent: 4 + i, title: b.title, status: b.status }))
    ];
  }
  const LIB_CATS = [
    { id: 'all', view: 'home', label: 'Home', icon: 'home' },
    { id: 'studies', view: 'studies', label: 'Bible Studies', icon: 'studies' },
    { id: 'books', view: 'books', label: 'Books', icon: 'books' },
    { id: 'events', view: 'events', label: 'Events', icon: 'events' },
    { id: 'downloads', label: 'Downloads', icon: 'downloads' }
  ];
  // Library + category pages: full navigation sidebar and top bar (same in both versions).
  // In V1 this is the expanded form of the icon nav, which collapses to icons inside a product.
  function libSidebar() {
    const E = libEntries(), count = (t) => (t === 'all' ? E.length : E.filter((e) => e.type === t).length);
    const on = state.view === 'home' ? 'all' : state.view;
    const s = ITEMS.study, c = s.sessions[s.current - 1];
    return `<aside class="lib-side" aria-label="Library">
      <div class="lib-brand"><span class="logo" aria-hidden="true">L</span><b>Lifeway</b></div>
      <div class="lib-side-h">Library</div>
      <ul>${LIB_CATS.map((k) => {
        const act = k.view ? `data-action="lib-go" data-view="${k.view}"` : k.item ? `data-action="lib-open" data-item="${k.item}"` : 'aria-disabled="true"';
        return `<li><button type="button" class="lib-cat ${k.id === on ? 'is-on' : ''}" ${act} ${k.id === on ? 'aria-current="page"' : ''}>${I[k.icon]}<span>${k.label}</span><small>${count(k.id)}</small></button></li>`;
      }).join('')}</ul>
      <div class="lib-side-h">Recently viewed</div>
      <button type="button" class="lib-recent" data-action="lib-play" data-item="study"><span class="lib-recent-th" style="background:${c.thumb}"></span><span><b>Session ${c.n} · ${esc(c.title)}</b><small>${esc(s.title)} · ${minsLeft(c)} min left</small></span></button>
      <button type="button" class="lib-recent" data-action="lib-open" data-item="ebook"><span class="lib-recent-th book" style="background:${ITEMS.ebook.cover}"></span><span><b>${esc(ITEMS.ebook.title)}</b><small>p. ${state.page} of ${ITEMS.ebook.pages}</small></span></button>
      <div class="lib-side-h">Tools</div>
      <button type="button" class="lib-cat" data-action="lib-bible">${I.bible}<span>CSB Bible</span></button>
      <button type="button" class="lib-store-link" data-action="lib-store">Browse the Lifeway store ${I.arrowUR}</button>
    </aside>`;
  }
  const libTopbar = () => `<header class="topbar lib-top">
      <label class="search"><span class="search-ico">${I.search}</span><span class="search-chip">My Library</span>
        <input type="search" placeholder="Search your library" aria-label="Search your library"></label>
      <div class="topbar-right">
        <button class="link-btn" type="button" data-action="redeem">Redeem code</button>
        <button class="user" type="button" aria-label="Account: John"><span class="avatar">J</span><span>John</span></button>
      </div>
    </header>`;
  const libWrap = (inner) => `<div class="lib-shell">${libSidebar()}<div class="lib-col">${libTopbar()}<div class="lib-page">${inner}</div></div></div>`;
  const statusLabel = { prog: 'In progress', new: 'Not started', done: 'Finished' };

  // Featured card: the study, with this week's workbook days
  function libFeature() {
    const it = ITEMS.study, c = it.sessions[it.current - 1], done = v2DoneSet(ITEMS.study);
    const p = v2Pieces(c, ITEMS.study), days = p.days;
    const dd = days.filter((d) => done.has(`day-${c.n}-${d.d}`)).length;
    const curDay = (days.find((d) => !done.has(`day-${c.n}-${d.d}`)) || days[days.length - 1] || { d: 1 }).d;
    const page = days.length ? dayPage(c.n, curDay) : null;
    return `<section class="lib-feature" aria-labelledby="lib-f-title">
      <div class="lib-feature-top">
        <button type="button" class="lib-thumb is-video lg" style="background:${c.thumb}" data-action="lib-play" data-item="study" aria-label="Play Session ${c.n} video"><span class="lib-play">${I.play}</span><span class="lib-thumb-bar"><i style="width:${(c.watched / c.secs) * 100}%"></i></span></button>
        <div class="lib-feature-body">
          <div class="lib-eyebrow">Bible study · ${statusLabel[itemStatus('study')]}</div>
          <h2 id="lib-f-title"><button type="button" class="lib-title-link" data-action="lib-open" data-item="study">${esc(it.title)}</button></h2>
          <p class="lib-by">${esc(it.byline)} · ${it.sessions.length} sessions · 5h 38m</p>
          <p class="lib-desc">${esc(it.description)}</p>
          <div class="lib-prog-row"><span>Session ${c.n} of ${it.sessions.length}${days.length ? ` · Day ${curDay} of 5` : ''}</span>
            <span class="lib-segs" aria-hidden="true">${it.sessions.map((s) => `<i class="${s.done ? 'is-done' : s.n === c.n ? 'is-cur' : ''}"></i>`).join('')}</span></div>
          ${days.length ? `<p class="lib-note"><span class="lib-dot"></span>You left off in the workbook · Day ${curDay}</p>` : ''}
          <div class="lib-actions">
            ${page ? `<button type="button" class="btn-primary sm" data-action="lib-wb" data-page="${page}"><span class="btn-text"><b>Continue Day ${curDay}</b></span></button>` : ''}
            <button type="button" class="btn-outline sm lib-ico-btn" data-action="lib-play" data-item="study">${I.playSm}<span>Session ${c.n} video</span></button>
            <button type="button" class="btn-outline sm" data-action="lib-leader">Leader guide</button>
          </div>
        </div>
      </div>
      ${days.length ? `<div class="lib-days-head"><span><b>Session ${c.n} workbook</b> · ${esc(c.title)}</span><small>5 days · ${dd} done</small><span class="spacer"></span><button type="button" class="lib-link" data-action="lib-open" data-item="study">All ${it.sessions.length} sessions</button></div>
      <div class="lib-days">${days.map((d) => {
        const ok = done.has(`day-${c.n}-${d.d}`), now = d.d === curDay && !ok;
        return `<button type="button" class="lib-day ${ok ? 'is-done' : ''} ${now ? 'is-now' : ''}" data-action="lib-wb" data-page="${d.page}">
          <span class="lib-day-top"><small>Day ${d.d}</small>${ok ? `<span class="lib-day-ok">${I.checkSm}</span>` : now ? '<small class="lib-here">You are here</small>' : ''}</span>
          <b>${esc((DAY_TITLES[c.n] || DAY_GENERIC)[d.d - 1])}</b><small>p. ${d.page} · about 15 min</small>
          <span class="lib-day-bar"><i style="width:${ok ? 100 : now ? 40 : 0}%"></i></span></button>`;
      }).join('')}</div>` : ''}
    </section>`;
  }
  // One row per library item
  function libRow(e) {
    if (e.id === 'event') {
      const it = ITEMS.event, c = it.sessions[it.current - 1];
      return `<article class="lib-row">
        <button type="button" class="lib-thumb is-video" style="background:${c.thumb}" data-action="lib-play" data-item="event" aria-label="Play ${esc(c.title)}"><span class="lib-play sm">${I.playSm}</span><span class="lib-thumb-bar"><i style="width:${(c.watched / c.secs) * 100}%"></i></span></button>
        <div class="lib-row-body"><div class="lib-eyebrow">Event · ${statusLabel[e.status]}</div>
          <h3><button type="button" class="lib-title-link" data-action="lib-open" data-item="event">${esc(it.title)}</button></h3>
          <p class="lib-by">${esc(it.byline)}</p><p class="lib-meta">${it.metaLine}</p>
          <p class="lib-meta strong">Session ${c.n} of ${it.sessions.length} · ${esc(c.title)} · ${minsLeft(c)} min left</p>
          <div class="lib-chips"><button type="button" class="lib-chip" data-action="lib-pdf" data-item="event">Program book · PDF</button></div></div>
        <div class="lib-access"><small>Access</small><b>On demand</b><small>Recorded live · watch any time</small></div>
        <button type="button" class="btn-primary sm lib-cta" data-action="lib-play" data-item="event"><span class="btn-ico">${I.playSm}</span><span class="btn-text"><b>Resume</b></span></button>
      </article>`;
    }
    const b = e.id === 'ebook' ? { ...ITEMS.ebook, meta: `p. ${state.page} of ${ITEMS.ebook.pages} · ${ITEMS.ebook.lastRead}` } : LIB.otherBooks.find((x) => x.id === e.id);
    const pct = e.id === 'ebook' ? state.page / ITEMS.ebook.pages : 0;
    return `<article class="lib-row">
      <button type="button" class="lib-thumb book" style="background:${b.cover}" data-action="lib-open" data-item="${e.id}" aria-label="Open ${esc(b.title)}"></button>
      <div class="lib-row-body"><div class="lib-eyebrow">Book · ${esc(b.eyebrow)} · ${statusLabel[e.status]}</div>
        <h3><button type="button" class="lib-title-link" data-action="lib-open" data-item="${e.id}">${esc(b.title)}</button></h3>
        <p class="lib-by">${esc(b.byline)}</p><p class="lib-meta">${esc(b.meta)}</p>
        ${pct ? `<span class="mini-bar lib-bar"><i style="width:${pct * 100}%"></i></span>` : ''}</div>
      <div class="lib-access"><small>Access</small><b>Yours to keep</b><small>Also on mobile</small></div>
      <button type="button" class="${e.status === 'new' ? 'btn-outline' : 'btn-primary'} sm lib-cta" data-action="lib-open" data-item="${e.id}"><span class="btn-text"><b>${e.status === 'new' ? 'Start reading' : 'Continue reading'}</b></span></button>
    </article>`;
  }
  function renderHome() {
    const E = libEntries(), f = state.lib.filter;
    const n = (st) => E.filter((e) => e.status === st).length;
    let list = E.filter((e) => f === 'all' || e.status === f);
    list = list.slice().sort(state.lib.sort === 'title' ? (a, b) => a.title.localeCompare(b.title) : (a, b) => a.recent - b.recent);
    const feature = list.find((e) => e.id === 'study');
    const rows = list.filter((e) => e.id !== 'study');
    const chip = (id, label, c) => `<button type="button" class="lib-filter ${f === id ? 'is-on' : ''}" data-action="lib-filter" data-f="${id}" aria-pressed="${f === id}">${label} · ${c}</button>`;
    return libWrap(`
      <header class="lib-head">
        <div><h1>Your library</h1><p class="lib-sub">${E.length} items · ${n('prog')} in progress</p></div>
      </header>
      <div class="lib-toolbar">
        <div class="lib-filters" role="group" aria-label="Filter">${chip('all', 'All', E.length)}${chip('prog', 'In progress', n('prog'))}${chip('new', 'Not started', n('new'))}${chip('done', 'Finished', n('done'))}</div>
        <label class="lib-sort">Sort: <select data-action="noop" id="lib-sort" aria-label="Sort"><option value="recent" ${state.lib.sort === 'recent' ? 'selected' : ''}>Recent activity</option><option value="title" ${state.lib.sort === 'title' ? 'selected' : ''}>Title A–Z</option></select></label>
      </div>
      ${feature && state.lib.sort === 'recent' ? libFeature() : ''}
      ${(feature && state.lib.sort !== 'recent' ? [feature, ...rows].sort((a, b) => a.title.localeCompare(b.title)) : rows).map((e) => (e.id === 'study' ? libFeature() : libRow(e))).join('')}
      ${list.length ? '' : '<p class="lib-empty">Nothing here yet.</p>'}
      <section class="lib-next"><div><b>Looking for your next study?</b><small>Studies, books and events you buy on lifeway.com show up here automatically.</small></div><button type="button" class="lib-link" data-action="lib-store">Browse the store ${I.arrowUR}</button></section>`);
  }
  function bookCard(id) {
    const own = id === 'ebook';
    const b = own ? ITEMS.ebook : LIB.otherBooks.find((x) => x.id === id), st = own ? itemStatus('ebook') : b.status;
    const pct = own ? state.page / ITEMS.ebook.pages : 0;
    return `<article class="book-card">
      <button type="button" class="book-cover" style="background:${b.cover}" data-action="lib-open" data-item="${id}" aria-label="Open ${esc(b.title)}">${pct ? `<span class="book-cover-bar"><i style="width:${pct * 100}%"></i></span>` : ''}</button>
      <div class="book-body">
        <span class="book-tag">${esc(b.eyebrow)}</span>
        <h3><button type="button" class="lib-title-link" data-action="lib-open" data-item="${id}">${esc(b.title)}</button></h3>
        <p class="lib-by">by ${esc(b.byline)}</p>
        <p class="lib-desc clamp">${esc(b.description)}</p>
        <p class="book-status">${st === 'new' ? '<span class="book-ring"></span><b>Not started</b><span class="sep">·</span><span>Day 1 ready</span>'
          : `<span class="book-ring part" style="--p:${pct * 100}"></span><b>p. ${state.page} of ${ITEMS.ebook.pages}</b><span class="sep">·</span><span>${esc(ITEMS.ebook.lastRead)}</span>`}</p>
        <button type="button" class="${st === 'new' ? 'btn-outline' : 'btn-primary'} sm" data-action="lib-open" data-item="${id}"><span class="btn-text"><b>${st === 'new' ? 'Start reading' : 'Continue reading'}</b></span>${I.chevRight}</button>
      </div>
    </article>`;
  }
  function renderBooks() {
    const ids = ['ebook', ...LIB.otherBooks.map((b) => b.id)];
    const reading = ids.filter((id) => (id === 'ebook' ? itemStatus('ebook') : 'new') === 'prog').length;
    return libWrap(`
      <header class="lib-head"><div><h1>Books</h1><p class="lib-sub">${ids.length} items · ${reading} reading</p></div></header>
      <div class="book-grid">${ids.map(bookCard).join('')}</div>
      <div class="lib-end"><span>That’s everything in your library · ${ids.length} of ${ids.length}</span></div>
      ${sugBox('More that fits what you’re reading', `Because you’re reading ${esc(ITEMS.ebook.title)}. These aren’t in your library yet; buy them on lifeway.com and they appear here automatically.`, 'Browse all eBooks', LIB.suggestions)}`);
  }
  // Lifeway store suggestions (Books + Bible Studies pages); hideable per page
  function sugBox(title, desc, browse, items, wide) {
    if (state.lib.hide[state.view]) return `<button type="button" class="lib-link" data-action="lib-sug" data-on="1">Show suggestions from the Lifeway store</button>`;
    return `<section class="lib-sug" aria-labelledby="sug-h">
        <div class="lib-sug-head">
          <span class="book-tag">Lifeway store</span><small>Not in your library</small><span class="spacer"></span>
          <button type="button" class="lib-link muted" data-action="lib-why">Why these?</button>
          <button type="button" class="lib-link muted" data-action="lib-sug" data-on="0">Hide suggestions ${I.close}</button>
          <button type="button" class="lib-link" data-action="lib-store">${browse} ${I.arrowUR}</button>
        </div>
        <h2 id="sug-h">${title}</h2>
        <p class="lib-desc">${desc}</p>
        <div class="sug-grid ${wide ? 'wide' : ''}">${items.map((g) => `<button type="button" class="sug-card" data-action="lib-store">
          <span class="sug-cover" style="background:${g.cover}"></span><small class="sug-kick">${esc(g.kicker)}</small><b>${esc(g.title)}</b><small>${esc(g.author)}</small>
          <small>${esc(g.price)}${g.format ? ` · ${esc(g.format)}` : g.preview ? '' : ' · eBook'}</small><span class="sug-go">${g.preview ? 'Preview' : 'View in store'} ${I.arrowUR}</span></button>`).join('')}</div>
      </section>`;
  }
  // Bible Studies category page
  function renderStudies() {
    const it = ITEMS.study, c = it.sessions[it.current - 1], done = v2DoneSet(ITEMS.study);
    const days = v2Pieces(c, ITEMS.study).days;
    const curDay = (days.find((d) => !done.has(`day-${c.n}-${d.d}`)) || days[days.length - 1] || { d: 1 }).d;
    const st = itemStatus('study');
    return libWrap(`
      <header class="lib-head"><div><h1>Bible Studies</h1><p class="lib-sub">1 study · ${st === 'prog' ? 1 : 0} in progress</p></div></header>
      <h2 class="lib-h2">Continue where you left off <small>${st === 'prog' ? '1 in progress' : ''}</small></h2>
      <article class="study-card">
        <button type="button" class="study-media" style="background:${c.thumb}" data-action="lib-play" data-item="study" aria-label="Play Session ${c.n} video">
          <span class="study-cover" style="background:${it.cover}"></span>
          <span class="lib-play">${I.play}</span>
          <span class="study-segs">${it.sessions.map((s) => `<i style="--w:${s.done ? 100 : (s.watched / s.secs) * 100}%"></i>`).join('')}</span>
        </button>
        <div class="study-body">
          <span class="book-tag">Video + workbook</span>
          <h2><button type="button" class="lib-title-link" data-action="lib-open" data-item="study">${esc(it.title)}</button></h2>
          <p class="lib-by">by ${esc(it.byline)}</p>
          <p class="study-where">Session ${c.n} of ${it.sessions.length}${days.length ? ` · Day ${curDay} of 5` : ''}</p>
          <p class="lib-meta">Last opened 2 days ago</p>
          <div class="lib-actions">
            ${days.length ? `<button type="button" class="btn-primary sm" data-action="lib-wb" data-page="${dayPage(c.n, curDay)}"><span class="btn-text"><b>Continue Day ${curDay}</b></span></button>` : ''}
            <button type="button" class="btn-outline sm lib-ico-btn" data-action="lib-play" data-item="study">${I.playSm}<span>Session ${c.n} video</span></button>
          </div>
        </div>
      </article>
      <div class="lib-end"><span>That’s everything in your library · 1 of 1</span></div>
      ${sugBox('Studies that pair with what you’re in', 'Because you’re in Experiencing God. We never suggest something you already own; these appear in your library once you buy or redeem them on lifeway.com.', 'Browse all Bible studies', LIB.studySuggestions, true)}`);
  }
  // Events category page
  function renderEvents() {
    const it = ITEMS.event, c = it.sessions[it.current - 1], st = itemStatus('event');
    const day = it.days.find((d) => c.n >= d.from && c.n <= d.to) || it.days[0];
    const watched = it.sessions.filter((x) => x.done).length;
    return libWrap(`
      <header class="lib-head"><div><h1>Events</h1><p class="lib-sub">1 event · ${st === 'prog' ? 1 : 0} in progress</p></div></header>
      <h2 class="lib-h2">Continue where you left off <small>${st === 'prog' ? '1 in progress' : ''}</small></h2>
      <article class="study-card">
        <button type="button" class="study-media" style="background:${c.thumb}" data-action="lib-play" data-item="event" aria-label="Resume ${esc(c.title)}">
          <span class="study-badge">On demand</span>
          <span class="lib-play">${I.play}</span>
          <span class="study-segs">${it.sessions.map((x) => `<i style="--w:${x.done ? 100 : (x.watched / x.secs) * 100}%"></i>`).join('')}</span>
        </button>
        <div class="study-body">
          <span class="book-tag">Live event · Recorded</span>
          <h2><button type="button" class="lib-title-link" data-action="lib-open" data-item="event">${esc(it.title)}</button></h2>
          <p class="lib-by">with ${esc(it.byline)}</p>
          <p class="study-where">Session ${c.n} of ${it.sessions.length} · ${esc(c.title)}</p>
          <p class="lib-meta">${esc(day.label)} · ${c.time} · ${minsLeft(c)} min left</p>
          <div class="lib-actions">
            <button type="button" class="btn-primary sm" data-action="lib-play" data-item="event"><span class="btn-ico">${I.playSm}</span><span class="btn-text"><b>Resume session ${c.n}</b></span></button>
            <button type="button" class="btn-outline sm" data-action="lib-pdf" data-item="event">Program book</button>
          </div>
        </div>
      </article>
      <div class="lib-days-head ev"><span><b>Schedule</b> · ${it.sessions.length} sessions over ${it.days.length} days</span><small>${watched} watched</small><span class="spacer"></span><button type="button" class="lib-link" data-action="lib-open" data-item="event">All ${it.sessions.length} sessions</button></div>
      <div class="lib-days ev-days">${it.days.map((d) => {
        const ss = it.sessions.slice(d.from - 1, d.to), dn = ss.filter((x) => x.done).length, now = c.n >= d.from && c.n <= d.to;
        return `<button type="button" class="lib-day ${dn === ss.length ? 'is-done' : ''} ${now ? 'is-now' : ''}" data-action="lib-open" data-item="event">
          <span class="lib-day-top"><small>${esc(d.label.split(' · ')[0])}</small>${dn === ss.length ? `<span class="lib-day-ok">${I.checkSm}</span>` : now ? '<small class="lib-here">You are here</small>' : ''}</span>
          <b>${esc(d.label.split(' · ')[1] || d.label)}</b><small>${ss.length} sessions · ${dn} watched</small>
          <span class="lib-day-bar"><i style="width:${(dn / ss.length) * 100}%"></i></span></button>`;
      }).join('')}</div>
      <div class="lib-end"><span>That’s everything in your library · 1 of 1</span></div>`);
  }
  // Go to a library page (leaves any item view; video stops)
  function goLibrary(view) {
    stopVideo(); closePdf(true);
    if (V2) { state.docPdf = null; state.docLeftWas = null; renderDocPane(); }
    $('#mini').hidden = true;
    state.mainPdf = null; state.focus = null;
    goView(view);
    renderNav();
  }
  // Enter an item from the library, then run `then` (which renders) or show its main page
  function enterItem(id, then) {
    if (!ITEMS[id]) return toast('This book isn’t part of the prototype yet');
    const toBook = ITEMS[id].kind === 'ebook';
    stopVideo(); closePdf(true);
    state.focus = null; state.resView = null; state.backTo = null; state.mainPdf = null;
    state.item = id;
    ensureTab(); renderNav(); buildChrome();
    if (then) then();
    else goView(toBook ? 'reader' : 'detail');
    $('#pane-body').scrollTop = 0;
    renderPaneBody(); updateChrome(); syncURL();
  }
  function libAction(a, el) {
    switch (a) {
      case 'lib-go': return goLibrary(el.dataset.view);
      case 'lib-open': return enterItem(el.dataset.item);
      case 'lib-wb': return enterItem('study', () => openWorkbook(parseInt(el.dataset.page, 10)));
      case 'lib-play': { const id = el.dataset.item; return enterItem(id, () => openSession(ITEMS[id].current, true)); }
      case 'lib-leader': case 'lib-pdf': {
        const id = el.dataset.item || 'study';
        return enterItem(id, () => {
          const it = ITEMS[id], d = id === 'study' ? { ...it.pdf, id: 'leader-guide', pages: 64 } : it.pdf;
          state.mainPdf = { id: d.id || null, title: d.title, sub: `${it.title} · Whole ${id === 'event' ? 'event' : 'study'}`, pages: d.pages || 1, zoom: 100, page: 1 };
          state.mainPdfBack = { view: 'detail' };
          goView('pdf');
        });
      }
      case 'lib-filter': state.lib.filter = el.dataset.f; renderMain(); return;
      case 'lib-sug': state.lib.hide[state.view] = el.dataset.on === '0'; renderMain(); return;
      case 'lib-bible': return toast('The CSB Bible reader isn’t part of this prototype');
      case 'lib-why': return toast('Picked from what you’re reading now');
      case 'lib-store': return toast(STORE_TOAST);
    }
    return null;
  }
  document.addEventListener('change', (e) => {
    if (e.target.id === 'lib-sort') { state.lib.sort = e.target.value; renderMain(); }
  });

  /* ---------- Init ---------- */
  const wantPlaying = params.get('playing') === '1';
  const wantDocked = params.get('docked') === '1';
  if (!isBook() && (wantPlaying || wantDocked)) state.mediaItem = state.item;
  // Shared links (test variants): reopen the session PDF that was in the main view
  if (state.view === 'pdf') {
    const m = /^file-(\d+)-(\d+)$/.exec(params.get('doc') || ''), it = IT();
    const s = m && !isBook() && it.sessions[+m[1] - 1], x = s && s.contents[+m[2]];
    if (x && x.kind === 'file') {
      state.mainPdf = { id: null, key: GROUPED ? `file-${s.n}-${m[2]}` : undefined, title: x.title, sub: `${it.title} · Session ${s.n}`, pages: x.pages || 1, zoom: 100, page: 1 };
      state.mainPdfBack = { view: 'detail' };
    } else state.view = 'detail';
  }
  if (wantDocked && !isBook() && (state.view === 'workbook' || state.view === 'detail' || state.view === 'pdf')) { state.docked = true; }
  ensureTab();
  // `from` (Home, Bible Studies, …): rebuild the back trail, so the page's back button returns there.
  // `via=detail`: you went through the item's detail page on the way (e.g. Home → study → video), so back steps there first.
  {
    const from = params.get('from');
    if (LIB_LABEL[from] && !isLib()) {
      state.history = [{ item: state.item, view: from, label: LIB_LABEL[from], key: `lib|${from}` }];
      if (params.get('via') === 'detail' && state.view !== 'detail' && !isBook()) state.history.push({ item: state.item, view: 'detail', label: IT().title, key: [state.item, 'detail', ''].join('|') });
    }
  }
  if (V2) { Object.values(ITEMS).forEach((it) => { if (it.expanded && it.current) it.expanded.add(it.current); }); params.delete('pdf'); }
  else if (GROUPED || TEST.openCurrent) Object.values(ITEMS).forEach((it) => { if (it.expanded && it.current && it.sessions[it.current - 1].contents.length) it.expanded.add(it.current); }); // open on the current session
  // Shared links (test variants): restore exact progress — which sessions are done, how far each video got,
  // which items are checked off and which sessions are open — instead of assuming everything before `session` is done
  if (!isBook() && params.get('prog') != null) {
    const it = IT();
    params.get('prog').split('_').forEach((v, i) => {
      const s = it.sessions[i];
      if (!s) return;
      if (v === 'd') { s.done = true; s.watched = s.secs; }
      else { s.done = false; s.watched = Math.max(0, Math.min(s.secs - 1, parseInt(v, 10) || 0)); }
    });
    const set = new Set();
    it.sessions.forEach((s) => { if (s.done) v2Pieces(s, it).steps.forEach((st) => set.add(st.key)); });
    (params.get('ck') || '').split('_').filter(Boolean).forEach((k) => set.add(k));
    it.v2Done = set;
    if (params.get('open') != null) {
      it.expanded = new Set(params.get('open').split('_').map(Number).filter((n) => it.sessions[n - 1] && it.sessions[n - 1].contents.length));
    }
  }
  renderNav();
  buildChrome();
  renderMain();
  {
    const pdfId = params.get('pdf');
    if (pdfId && pdfId in PDF_IDS && IT().resources && IT().resources.files[PDF_IDS[pdfId]]) {
      const f = IT().resources.files[PDF_IDS[pdfId]];
      state.pdfPrev = { tab: state.tab, w: state.paneW };
      state.pdf = { id: pdfId, title: f.title, sub: `${IT().title} · Study files`, pages: f.pages, zoom: 100 };
      state.paneW = clampW(isSmall() ? 480 : RANGES.wide.def);
      state.paneOpen = true;
      if (state.docked) { state.dockBar = true; state.dockBarAuto = true; }
    }
  }
  renderPaneBody();
  $('#pane').classList.add('no-anim');
  updateChrome();
  requestAnimationFrame(() => requestAnimationFrame(() => $('#pane').classList.remove('no-anim')));
  if (wantPlaying && !isBook() && (state.view === 'player' || state.docked)) setPlaying(true);
  // Deep links into the workbook open the week at the requested page
  if (state.view === 'workbook' && state.wbPage) requestAnimationFrame(() => scrollWbTo(state.wbPage));
  window.addEventListener('load', positionMini);
  syncURL();
})();
