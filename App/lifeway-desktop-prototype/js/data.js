/* Fake, in-memory data for the prototype. All descriptive copy is placeholder text.
   contents = what's in a session besides its main video:
     reading → workbook day (Open → reader)
     extra   → media that plays in the app (Watch, "play" badge)
     file    → document (Open → PDF viewer, "download" badge) */
const VG = (n) => ({ kind: 'file', title: `Discussion questions · session ${n}`, sub: 'PDF · 210 KB', meta: '2 pages', pages: 2 });
const WB = (day, sub, page) => ({ kind: 'reading', title: `Workbook · Day ${day}`, sub, meta: `p. ${page}`, page, day });

window.DATA = {
  items: {
    study: {
      id: 'study',
      nav: 'studies',
      eyebrow: 'Video Bible Study',
      title: 'Experiencing God',
      byline: 'Henry T. Blackaby, Richard Blackaby, Claude V. King',
      leadPerson: 'Henry T. Blackaby',
      metaLine: '8 sessions · 5h 38m · Lifeway Press',
      description: 'A video Bible study about noticing where God is already at work and joining Him there. Placeholder description written for usability testing.',
      aboutTitle: 'About this study',
      about: 'Each session pairs a short video teaching with a workbook day, a few discussion questions and Scripture to read. Work through it on your own or with a small group. This is placeholder copy written for the prototype.',
      chipsLabel: 'Scripture in this study',
      chips: ['Genesis', 'Exodus', '1 Samuel', 'Isaiah', 'Luke', 'John', 'Hebrews', 'James'],
      cover: 'linear-gradient(160deg,#334036 0%,#6f6a45 45%,#c9a35b 100%)',
      pdf: { title: 'Leader guide · whole study', sub: 'Schedules, tips and discussion questions for all 8 sessions · PDF', pages: 24 },
      book: { title: 'Experiencing God Workbook', sub: 'Book · pick up at p. 59 · opens in the reader' },
      defaultSession: 4,
      defaultWatched: 1122, // 18:42
      sessions: [
        { n: 1, intro: true, title: 'Introduction to Experiencing God', min: 14, secs: 845, summary: 'An overview of the study and how each week works.', thumb: 'linear-gradient(148deg,#2f3e56 14%,#d8b27a 86%)', contents: [] },
        { n: 2, title: 'God Pursues a Love Relationship', min: 38, secs: 2290, summary: 'God pursues a continuing love relationship with you.', thumb: 'linear-gradient(148deg,#5a3b2e 14%,#e2b56b 86%)',
          contents: [WB(1, 'Opening the week', 18), VG(2)] },
        { n: 3, title: 'Love and God’s Invitation', min: 45, secs: 2702, summary: 'God invites you to join Him in His work.', thumb: 'linear-gradient(148deg,#24323a 14%,#8fb3b0 86%)',
          contents: [WB(1, 'Opening the week', 32), VG(3)] },
        { n: 4, title: 'God Speaks, Part 1', min: 42, secs: 2530, summary: 'How God speaks through Scripture, prayer, circumstances and the church.', thumb: 'linear-gradient(148deg,#2a3a3a 14%,#9fb3a0 86%)',
          contents: [
            WB(3, 'Hearing His voice', 59),
            VG(4),
            { kind: 'extra', title: 'Memory verse video', sub: 'Opening spread', meta: '2 min', secs: 120 },
            { kind: 'file', title: 'Scripture prayers · 1 Samuel 3', sub: 'PDF · 180 KB', meta: '2 pages', pages: 2 }
          ] },
        { n: 5, title: 'God Speaks, Part 2', min: 44, secs: 2648, summary: 'Recognizing God’s voice in everyday life.', thumb: 'linear-gradient(148deg,#283552 14%,#d9b070 86%)',
          contents: [WB(1, 'Opening the week', 72), VG(5)] },
        { n: 6, title: 'The Crisis of Belief', min: 39, secs: 2345, summary: 'Faith and action when God invites you to join Him.', thumb: 'linear-gradient(148deg,#3d2a1f 14%,#e4b062 86%)',
          contents: [
            WB(1, 'Opening the week', 92),
            VG(6)
          ] },
        { n: 7, title: 'Adjusting Your Life to God', min: 41, secs: 2476, summary: 'What it costs to follow where God is working.', thumb: 'linear-gradient(148deg,#1f3236 14%,#a6c6b5 86%)',
          contents: [
            WB(1, 'Opening the week', 112),
            VG(7),
            { kind: 'file', title: 'Life adjustments worksheet', sub: 'PDF · 120 KB', meta: '1 page', pages: 1 }
          ] },
        { n: 8, title: 'Experiencing God Through Obedience', min: 47, secs: 2826, summary: 'Obedience as the path to knowing God.', thumb: 'linear-gradient(148deg,#2c3a2c 14%,#c5ad6a 86%)',
          contents: [WB(1, 'Opening the week', 132), VG(8)] }
      ]
    },

    event: {
      id: 'event',
      nav: 'events',
      eyebrow: 'Live event · On demand',
      title: 'Lifeway Women Live 2026',
      byline: 'Rachel Moore, Grace Holloway, Priya Shah and Dana Ellis',
      leadPerson: 'Lifeway Women',
      metaLine: '3 days · 11 sessions · Mar 12–14, 2026',
      description: 'Three days of worship and teaching, recorded live. Placeholder description written for usability testing.',
      aboutTitle: 'About this event',
      about: 'Watch every main session and breakout from the weekend, grouped by day. Session notes and extras sit with the session they belong to. This is placeholder copy written for the prototype.',
      chipsLabel: 'Speakers',
      chips: ['Rachel Moore', 'Grace Holloway', 'Priya Shah', 'Dana Ellis', 'Lifeway Worship'],
      cover: 'linear-gradient(160deg,#5b3f2c 0%,#a7834f 50%,#e3be78 100%)',
      pdf: { title: 'Program book · whole event', sub: 'Schedule, speaker bios and notes for all 3 days · PDF', pages: 16 },
      days: [
        { label: 'Day 1 · Thu, Mar 12', from: 1, to: 4 },
        { label: 'Day 2 · Fri, Mar 13', from: 5, to: 8 },
        { label: 'Day 3 · Sat, Mar 14', from: 9, to: 11 }
      ],
      defaultSession: 6,
      defaultWatched: 640, // 10:40
      sessions: [
        { n: 1, title: 'Welcome and Worship', time: '9:00 AM', speaker: 'Lifeway Worship', min: 35, secs: 2110, summary: 'An opening hour of worship to begin the weekend.', thumb: 'linear-gradient(148deg,#3a4030 14%,#c9a96a 86%)', contents: [] },
        { n: 2, title: 'Rooted: Finding Your Footing', time: '10:15 AM', speaker: 'Rachel Moore', min: 48, secs: 2890, summary: 'Placeholder teaching on staying grounded.', thumb: 'linear-gradient(148deg,#2e3b52 14%,#d6ad66 86%)',
          contents: [{ kind: 'file', title: 'Session notes', sub: 'PDF · 140 KB', meta: '2 pages', pages: 2 }] },
        { n: 3, title: 'Breakout: Prayer That Listens', time: '1:30 PM', speaker: 'Dana Ellis', min: 40, secs: 2405, summary: 'A smaller session on quiet, attentive prayer.', thumb: 'linear-gradient(148deg,#22323a 14%,#a9c2b6 86%)', contents: [] },
        { n: 4, title: 'Evening Session: Steady Hope', time: '7:00 PM', speaker: 'Priya Shah', min: 52, secs: 3130, summary: 'Placeholder evening message on hope.', thumb: 'linear-gradient(148deg,#4a3424 14%,#e0b46a 86%)', contents: [] },
        { n: 5, title: 'Morning Worship', time: '9:00 AM', speaker: 'Lifeway Worship', min: 30, secs: 1810, summary: 'Worship to start the second day.', thumb: 'linear-gradient(148deg,#3a4030 14%,#c5ad6a 86%)', contents: [] },
        { n: 6, title: 'Known by Name', time: '10:15 AM', speaker: 'Grace Holloway', min: 46, secs: 2785, summary: 'Placeholder teaching on being fully known.', thumb: 'linear-gradient(148deg,#2a3a3a 14%,#9fb3a0 86%)',
          contents: [
            { kind: 'extra', title: 'Speaker conversation', sub: 'With Grace Holloway', meta: '12 min', secs: 725 },
            { kind: 'file', title: 'Session notes', sub: 'PDF · 140 KB', meta: '2 pages', pages: 2 },
            { kind: 'file', title: 'Reflection prompts', sub: 'PDF · 90 KB', meta: '1 page', pages: 1 }
          ] },
        { n: 7, title: 'Panel: Faith at Work', time: '1:30 PM', speaker: 'Moore, Ellis and Shah', min: 55, secs: 3310, summary: 'A conversation about faith on ordinary workdays.', thumb: 'linear-gradient(148deg,#283552 14%,#d9b070 86%)', contents: [] },
        { n: 8, title: 'Evening Session: Room to Grow', time: '7:00 PM', speaker: 'Rachel Moore', min: 50, secs: 3010, summary: 'Placeholder evening message on growth.', thumb: 'linear-gradient(148deg,#3d2a1f 14%,#e4b062 86%)',
          contents: [{ kind: 'file', title: 'Session notes', sub: 'PDF · 140 KB', meta: '2 pages', pages: 2 }] },
        { n: 9, title: 'Worship and Communion', time: '9:00 AM', speaker: 'Lifeway Worship', min: 38, secs: 2290, summary: 'A closing morning of worship together.', thumb: 'linear-gradient(148deg,#1f3236 14%,#a6c6b5 86%)', contents: [] },
        { n: 10, title: 'Sent Out', time: '10:15 AM', speaker: 'Priya Shah', min: 44, secs: 2650, summary: 'Placeholder teaching on going home changed.', thumb: 'linear-gradient(148deg,#2c3a2c 14%,#c5ad6a 86%)', contents: [] },
        { n: 11, title: 'Closing Charge', time: '11:45 AM', speaker: 'Grace Holloway', min: 25, secs: 1505, summary: 'A short send-off to end the event.', thumb: 'linear-gradient(148deg,#5a3b2e 14%,#e2b56b 86%)', contents: [] }
      ]
    }
  }
};

/* ---------- eBook ---------- */
window.DATA.items.ebook = {
  id: 'ebook',
  kind: 'ebook',
  nav: 'books',
  title: 'Experiencing God Day by Day',
  eyebrow: 'Devotional',
  byline: 'Henry & Richard Blackaby',
  description: 'A year of daily readings drawn from Experiencing God. Placeholder description written for usability testing.',
  lastRead: 'Last read yesterday',
  pages: 160,
  defaultPage: 44,
  cover: 'linear-gradient(160deg,#334036 0%,#6f6a45 45%,#c9a35b 100%)',
  chapters: [
    { n: 1, title: 'Looking Around First', page: 1 },
    { n: 2, title: 'Where the Story Turns', page: 21 },
    { n: 3, title: 'An Invitation to Join', page: 41 },
    { n: 4, title: 'Learning to Listen', page: 61 },
    { n: 5, title: 'Hearing in Everyday Life', page: 81 },
    { n: 6, title: 'When Faith Feels Big', page: 101 },
    { n: 7, title: 'Making Room', page: 121 },
    { n: 8, title: 'Walking It Out', page: 141 }
  ],
  sessions: []
};

/* ---------- Study workbook (page → session mapping) ---------- */
window.DATA.items.study.workbook = { pages: 160, starts: [9, 18, 32, 51, 72, 92, 112, 132] };

/* ---------- Notebook entries ----------
   src.kind: video {n,t} · workbook {n,page,day?} · bible {ref} · ebook {page}
   added: today | week | earlier (for "Recently added") */
window.DATA.items.study.notebook = [
  { id: 'n1',  type: 'note',      group: 4, text: 'Watch for where God is already moving. Write down three places this week.', src: { kind: 'video', n: 4, t: 760 }, added: 'today', ts: 12 },
  { id: 'n2',  type: 'highlight', group: 4, color: 'yellow', text: 'God is already at work in the ordinary parts of your week.', note: 'Compare with John 5:17.', src: { kind: 'workbook', n: 4, page: 59, day: 3 }, added: 'today', ts: 11 },
  { id: 'n3',  type: 'highlight', group: 4, color: 'blue', text: 'Speak, for your servant is listening.', src: { kind: 'bible', ref: '1 Samuel 3:10' }, added: 'today', ts: 10 },
  { id: 'n4',  type: 'markup',    group: 4, text: 'Circled question 3 and wrote “ask Sam first.”', src: { kind: 'workbook', n: 4, page: 56, day: 2 }, added: 'week', ts: 9 },
  { id: 'n5',  type: 'response',  group: 4, question: 'Who has helped you hear God more clearly?', text: 'My small group leader helped me see that the quiet nudge to call my brother mattered.', src: { kind: 'workbook', n: 4, page: 61 }, added: 'week', ts: 8 },
  { id: 'n6',  type: 'note',      group: 3, text: 'Ask the group what an invitation from God has looked like for them.', src: { kind: 'workbook', n: 3, page: 41 }, added: 'week', ts: 7 },
  { id: 'n7',  type: 'highlight', group: 3, color: 'yellow', text: 'Love comes first. The invitation grows out of it.', src: { kind: 'workbook', n: 3, page: 36, day: 2 }, added: 'week', ts: 6 },
  { id: 'n8',  type: 'response',  group: 3, question: 'Where do you sense an invitation right now?', text: 'Helping at the food pantry on Saturdays. I keep putting it off.', src: { kind: 'workbook', n: 3, page: 44, day: 4 }, added: 'week', ts: 5 },
  { id: 'n9',  type: 'note',      group: 2, text: 'Rewatch this part with Sarah before group.', src: { kind: 'video', n: 2, t: 760 }, added: 'earlier', ts: 4 },
  { id: 'n10', type: 'highlight', group: 2, color: 'yellow', text: 'A relationship, not a checklist.', src: { kind: 'workbook', n: 2, page: 18, day: 1 }, added: 'earlier', ts: 3 },
  { id: 'n11', type: 'highlight', group: 2, color: 'pink', text: 'You will seek me and find me when you seek me with all your heart.', src: { kind: 'bible', ref: 'Jeremiah 29:13' }, added: 'earlier', ts: 2 },
  { id: 'n12', type: 'highlight', group: 2, color: 'green', text: 'Look around before you look ahead.', src: { kind: 'workbook', n: 2, page: 26, day: 3 }, added: 'earlier', ts: 1 }
];
window.DATA.items.event.notebook = [];
window.DATA.items.ebook.notebook = [
  { id: 'b1', type: 'bookmark',  group: 5, text: 'Start of the listening exercise', src: { kind: 'ebook', page: 88 }, added: 'week', ts: 8 },
  { id: 'b2', type: 'note',      group: 3, text: 'A standalone note the reader wrote at this spot in the chapter.', src: { kind: 'ebook', page: 43 }, added: 'today', ts: 7 },
  { id: 'b3', type: 'highlight', group: 3, color: 'green', text: 'Another passage, highlighted in green.', src: { kind: 'ebook', page: 47 }, added: 'today', ts: 6 },
  { id: 'b4', type: 'highlight', group: 3, color: 'yellow', text: 'Placeholder passage the reader highlighted in yellow.', note: 'A note attached to this highlight.', src: { kind: 'ebook', page: 41 }, added: 'week', ts: 5 },
  { id: 'b5', type: 'bookmark',  group: 3, text: 'End of chapter questions', src: { kind: 'ebook', page: 52 }, added: 'week', ts: 4 },
  { id: 'b6', type: 'bookmark',  group: 2, text: 'Where the story turns', src: { kind: 'ebook', page: 24 }, added: 'earlier', ts: 3 },
  { id: 'b7', type: 'highlight', group: 1, color: 'blue', text: 'A passage from chapter 1, highlighted in blue.', src: { kind: 'ebook', page: 12 }, added: 'earlier', ts: 2 },
  { id: 'b8', type: 'note',      group: 1, text: 'Start here with the group next week.', src: { kind: 'ebook', page: 8 }, added: 'earlier', ts: 1 }
];

/* ---------- Resources ---------- */
const V = (title, min, extra) => ({ kind: 'video', title, meta: `Video · ${min} min${extra || ''}`, secs: min * 60 + 5 });
window.DATA.items.study.resources = {
  files: [
    { kind: 'pdf', title: 'Discussion questions · all sessions', meta: 'PDF · 1.1 MB', pages: 48 },
    { kind: 'pdf', title: 'Leader guide', meta: 'PDF · For leaders · 2.8 MB', pages: 64 },
    { kind: 'pdf', title: 'Full devotional · Weeks 1–12', meta: 'PDF · 2.4 MB', pages: 96 },
    { kind: 'pdf', title: 'Scripture memory cards', meta: 'PDF · 480 KB', pages: 8 },
    { kind: 'pdf', title: 'Group discussion slides', meta: 'PDF · 3.2 MB', pages: 40 },
    { kind: 'pdf', title: 'Tattoos', meta: 'PDF · 180 KB', pages: 1 }
  ],
  author: 'Henry Blackaby',
  extras: [
    { label: 'Session 2', n: 2, items: [V('Opening prayer', 2), V('Author interview: A love relationship', 7)] },
    { label: 'Session 3', n: 3, items: [V('Bonus teaching: Responding to God', 6)] },
    { label: 'Session 4', n: 4, items: [V('Memory verse video', 2), { kind: 'pdf', title: 'Scripture prayers · 1 Samuel 3', meta: 'PDF · 180 KB', pages: 2 }] },
    { label: 'Session 6', n: 6, items: [V('Author Q&A: The crisis of belief', 9), V('Bonus teaching: Faith that acts', 5)] },
    { label: 'Session 8', n: 8, items: [V('A closing word from Henry Blackaby', 4)] },
    { label: 'Whole study', n: 0, items: [V('Welcome from the authors', 4)] }
  ],
  extrasNote: 'Sessions 1, 5 and 7 have no extras.',
  bibles: [
    { abbr: 'CSB', name: 'Christian Standard Bible', follows: true },
    { abbr: 'KJV', name: 'King James Version' },
    { abbr: 'NIV', name: 'New International Version' },
    { abbr: 'ESV', name: 'English Standard Version' },
    { abbr: 'NKJV', name: 'New King James Version' },
    { abbr: 'NASB', name: 'New American Standard Bible' },
    { abbr: 'NLT', name: 'New Living Translation' },
    { abbr: 'AMP', name: 'Amplified Bible' },
    { abbr: 'NET', name: 'New English Translation' },
    { abbr: 'LSB', name: 'Legacy Standard Bible' },
    { abbr: 'MSG', name: 'The Message' }
  ],
  store: [
    { title: 'Experiencing God Workbook', price: '$17.99', cover: 'linear-gradient(160deg,#334036,#c9a35b)' },
    { title: 'Experiencing God Leader Guide', price: '$24.99', cover: 'linear-gradient(160deg,#4a3424,#e0b46a)' },
    { title: 'CSB Study Bible', price: '$39.99', cover: 'linear-gradient(160deg,#22323a,#a9c2b6)' },
    { title: 'Experiencing God Devotional Journal', price: '$16.99', cover: 'linear-gradient(160deg,#2e3b52,#d6ad66)' }
  ]
};
window.DATA.items.event.resources = {
  files: [{ kind: 'pdf', title: 'Program book · whole event', meta: 'PDF · 1.6 MB', pages: 16 }]
};

/* Inline SVG icons (24×24, stroke = currentColor) */
window.ICONS = (function () {
  // Size/stroke overrides in `extra` replace the defaults (duplicate attributes would be ignored)
  const s = (d, extra = '') => {
    const get = (k, def) => { const m = new RegExp(`(?:^|\\s)${k}="([^"]+)"`).exec(extra); return m ? m[1] : def; };
    const rest = extra.replace(/(^|\s)(width|height|stroke-width)="[^"]*"/g, '');
    return `<svg viewBox="0 0 24 24" width="${get('width', 20)}" height="${get('height', 20)}" fill="none" stroke="currentColor" stroke-width="${get('stroke-width', 1.75)}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${rest}>${d}</svg>`;
  };
  return {
    theater: s('<rect x="2.5" y="6" width="19" height="12" rx="2"/>', 'width="18" height="18"'),
    theaterExit: s('<rect x="5" y="7.5" width="14" height="9" rx="1.5"/>', 'width="18" height="18"'),
    cast: s('<path d="M3 8V6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-6"/><path d="M3 12a7 7 0 0 1 7 7M3 16a3 3 0 0 1 3 3"/><circle cx="3.5" cy="19" r=".6" fill="currentColor"/>', 'width="18" height="18"'),
    grid: s('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'),
    studies: s('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.5v5l4.2-2.5z" fill="currentColor"/>'),
    books: s('<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/>'),
    plans: s('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
    events: s('<path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
    downloads: s('<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>'),
    search: s('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>', 'width="18" height="18"'),
    back: s('<path d="m14.5 6-6 6 6 6"/>', 'width="18" height="18"'),
    chevron: s('<path d="m6 9 6 6 6-6"/>', 'width="16" height="16"'),
    play: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 4.8v14.4a.8.8 0 0 0 1.2.7l11.5-7.2a.8.8 0 0 0 0-1.4L8.2 4.1A.8.8 0 0 0 7 4.8z" fill="currentColor"/></svg>',
    playSm: '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M7 4.8v14.4a.8.8 0 0 0 1.2.7l11.5-7.2a.8.8 0 0 0 0-1.4L8.2 4.1A.8.8 0 0 0 7 4.8z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/></svg>',
    check: s('<path d="m6.5 12.5 3.5 3.5 7.5-8"/>', 'width="13" height="13" stroke-width="2.75"'),
    book: s('<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/>', 'width="16" height="16"'),
    layers: s('<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>', 'width="16" height="16"'),
    dl: s('<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>', 'width="16" height="16"'),
    dlSm: s('<path d="M12 5v10M7.5 11l4.5 4.5 4.5-4.5M6 20h12"/>', 'width="9" height="9" stroke-width="3"'),
    print: s('<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v6H7z"/>', 'width="16" height="16"'),
    external: s('<path d="M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', 'width="14" height="14"'),
    minus: s('<path d="M6 12h12"/>', 'width="14" height="14"'),
    plus: s('<path d="M12 6v12M6 12h12"/>', 'width="14" height="14"'),
    vidSm: '<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path d="M7 4.8v14.4a.8.8 0 0 0 1.2.7l11.5-7.2a.8.8 0 0 0 0-1.4L8.2 4.1A.8.8 0 0 0 7 4.8z" fill="currentColor"/></svg>',
    bookSm: s('<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/>', 'width="11" height="11" stroke-width="2.5"'),
    layersSm: s('<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>', 'width="11" height="11" stroke-width="2.5"'),
    highlighter: s('<path d="m9 11-5 5v3h3l5-5"/><path d="m14 6 4 4-6 6-4-4z"/><path d="M14 20h6"/>', 'width="13" height="13"'),
    pen: s('<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/>', 'width="13" height="13"'),
    bubble: s('<path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4 3v-3H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>', 'width="13" height="13"'),
    squiggle: s('<path d="M3 17c3-6 5 4 8-2s5 3 7-1"/><path d="M15 4l4 4-7 7H8v-4z"/>', 'width="13" height="13"'),
    bookmark: s('<path d="M7 4h10v16l-5-4-5 4z"/>', 'width="13" height="13"'),
    bookmarkLg: s('<path d="M7 4h10v16l-5-4-5 4z"/>', 'width="18" height="18"'),
    bookmarkFill: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 4h10v16l-5-4-5 4z" fill="currentColor"/></svg>',
    more: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/></svg>',
    copy: s('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', 'width="15" height="15"'),
    trash: s('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', 'width="15" height="15"'),
    edit: s('<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/>', 'width="15" height="15"'),
    playOutline: s('<path d="M8 5v14l11-7z"/>', 'width="15" height="15"'),
    sliders: s('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>', 'width="16" height="16"'),
    arrowUR: s('<path d="M8 16 16 8M10 8h6v6"/>', 'width="10" height="10" stroke-width="2.25"'),
    save: s('<path d="M12 4v10M8 10l4 4 4-4"/><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>', 'width="16" height="16"'),
    camera: s('<rect x="3" y="7" width="13" height="10" rx="2"/><path d="m16 11 5-3v8l-5-3"/>', 'width="16" height="16"'),
    image: s('<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m20 16-5-5-9 8"/>', 'width="16" height="16"'),
    file: s('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>', 'width="16" height="16"'),
    chevRight: s('<path d="m9 6 6 6-6 6"/>', 'width="16" height="16"'),
    bible: s('<path d="M6 3h12v18H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M12 7v6M9.5 9.5h5"/>', 'width="13" height="13"'),
    bookXs: s('<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/>', 'width="12" height="12"'),
    vidXs: '<svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true"><path d="M7 4.8v14.4a.8.8 0 0 0 1.2.7l11.5-7.2a.8.8 0 0 0 0-1.4L8.2 4.1A.8.8 0 0 0 7 4.8z" fill="currentColor"/></svg>',
    close: s('<path d="M6 6l12 12M18 6 6 18"/>', 'width="16" height="16"'),
    chevUp: s('<path d="m6 15 6-6 6 6"/>', 'width="16" height="16"'),
    back10: s('<path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v4h4"/>', 'width="16" height="16"'),
    fwd10: s('<path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 4v4h-4"/>', 'width="16" height="16"'),
    checkSm: s('<path d="m6.5 12.5 3.5 3.5 7.5-8"/>', 'width="14" height="14" stroke-width="2.25"'),
    fullscreen: s('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', 'width="18" height="18"'),
    exitFullscreen: s('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>', 'width="18" height="18"'),
    panelClose: s('<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M15 3v18M8 9l3 3-3 3"/>'),
    panelOpen: s('<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M15 3v18M10 9l-3 3 3 3"/>'),
    sessions: s('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>'),
    home: s('<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>'),
    share: s('<path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>'),
    notebook: s('<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M14.5 7.5l2 2M12 20h8"/>'),
    resources: s('<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/>'),
    sizeCompact: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><rect x="15.5" y="7.5" width="3" height="9" rx="1" fill="currentColor" stroke="none"/></svg>',
    sizeNormal: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><rect x="12.5" y="7.5" width="6" height="9" rx="1" fill="currentColor" stroke="none"/></svg>',
    sizeWide: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><rect x="9" y="7.5" width="9.5" height="9" rx="1" fill="currentColor" stroke="none"/></svg>'
  };
})();

/* ---------- Library (All items + Books) ----------
   Library-only entries that aren't wired into the prototype yet (open = a toast) */
window.DATA.library = {
  otherBooks: [
    { id: 'rr', title: 'Remember and Rehearse', eyebrow: 'Devotional', byline: 'J.T. English', description: 'A 40-day devotional on remembering what God has done. Placeholder description.', cover: 'linear-gradient(160deg,#3b3a52 0%,#8a7aa6 55%,#d9c9a3 100%)', status: 'new', meta: '40 days · Not started' }
  ],
  // Study suggestions on the Bible Studies page (not in the library; open = store)
  studySuggestions: [
    { kicker: 'Next step after Experiencing God', title: 'The Mind of Christ', author: 'T.W. Hunt', price: '$59.99', format: 'Video + workbook', cover: 'linear-gradient(148deg,#2b3a4a 14%,#c6a66e 86%)' },
    { kicker: 'Popular with men’s groups', title: 'Gospel Above All', author: 'J.D. Greear', price: '$49.99', format: 'Video', cover: 'linear-gradient(148deg,#3a2c24 14%,#d39b62 86%)' },
    { kicker: 'Same authors', title: 'Hearing God’s Voice', author: 'Henry & Richard Blackaby', price: '$14.99', format: 'Book only', cover: 'linear-gradient(148deg,#283a33 14%,#a8c4a4 86%)' },
    { kicker: 'Shorter study', title: 'Seeking Him', author: 'Nancy DeMoss Wolgemuth', price: '$39.99', format: 'Video + workbook', cover: 'linear-gradient(148deg,#3d3350 14%,#c3b0d6 86%)' }
  ],
  // eBook suggestions on the Books page (not in the library; open = store)
  suggestions: [
    { kicker: 'Short daily read', title: '100 Days in the Psalms', author: 'Lifeway', price: '$9.99', cover: 'linear-gradient(160deg,#28424a,#9cc3b8)' },
    { kicker: 'For the season', title: 'Christmas Devotions', author: 'Lifeway', price: '$9.99', cover: 'linear-gradient(160deg,#4a2a2a,#d79c7a)' },
    { kicker: 'Study Bible', title: 'CSB Study Bible', author: 'Holman Bibles', price: '$24.99', cover: 'linear-gradient(160deg,#22323a,#a9c2b6)' },
    { kicker: 'Next after Experiencing God', title: 'Seeing Jesus', author: 'Lifeway', price: '$12.99', cover: 'linear-gradient(160deg,#3a3326,#d6b778)' },
    { kicker: 'Free sample', title: 'Read the first chapter', author: 'Seeking Him', price: 'Free preview', cover: 'linear-gradient(160deg,#2d3a4f,#b7c4d9)', preview: true }
  ]
};
