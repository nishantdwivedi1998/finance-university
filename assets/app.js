/* Finance University
   Plain JavaScript, no libraries. Pages are drawn from window.FU_DATA (assets/data.js),
   which build.py makes from the files in content/.
   My progress, notes, bookmarks and quiz scores are kept in this browser (localStorage). */
(() => {
  'use strict';

  const D = window.FU_DATA;
  const app = document.getElementById('main');
  if (!D || !app) return;

  /* ---------- data ---------- */
  const lessons = D.lessons.slice().sort((a, b) => a.day - b.day || a.order - b.order);
  const byId = {};
  lessons.forEach((l, i) => { l.index = i; byId[l.id] = l; });
  const modules = D.modules;
  const modById = {};
  modules.forEach(m => { modById[m.id] = m; m.topics = m.chapters.flatMap(c => c.topics); });
  const coverMap = {};
  lessons.forEach(l => { coverMap[l.module + '|' + l.covers] = l; });
  const topicLesson = (m, t) => coverMap[m.id + '|' + t] || null;
  const lessonsIn = id => lessons.filter(l => l.module === id);

  /* ---------- saved state ---------- */
  const KEY = 'finance-university:v1';
  const blank = () => ({
    progress: {}, notes: {}, bookmarks: [], later: [], quiz: {}, time: {}, days: [],
    revision: {}, journal: '', calc: {}, settings: { theme: 'dark', schedule: [1, 3, 7, 15, 30] }
  });
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY)) || {};
      const s = Object.assign(blank(), saved);
      s.settings = Object.assign(blank().settings, saved.settings || {});
      return s;
    } catch (e) { return blank(); }
  }
  let S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } }

  /* ---------- small helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const isoDay = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => isoDay(new Date());
  const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); const dt = new Date(y, m - 1, d); dt.setDate(dt.getDate() + n); return isoDay(dt); };
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const niceDate = iso => { if (!iso) return ''; const [y, m, d] = iso.split('-').map(Number); return d + ' ' + MONTHS[m - 1] + ' ' + y; };
  const inr = n => (n < 0 ? '−₹' : '₹') + Math.round(Math.abs(n)).toLocaleString('en-IN');
  const one = x => String(Math.round(x * 10) / 10);
  const inrShort = n => {
    const a = Math.abs(n), sign = n < 0 ? '−' : '';
    if (a >= 1e7) return sign + '₹' + one(a / 1e7) + ' Cr';
    if (a >= 1e5) return sign + '₹' + one(a / 1e5) + ' L';
    if (a >= 1e3) return sign + '₹' + one(a / 1e3) + 'K';
    return sign + '₹' + Math.round(a);
  };
  const num = v => { const x = parseFloat(String(v).replace(/,/g, '')); return isFinite(x) ? x : 0; };
  const fmtTime = sec => { const m = Math.round(sec / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const uid = () => Math.random().toString(36).slice(2, 8);

  /* ---------- icons ---------- */
  const ICONS = {
    home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    calendar: 'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4',
    calc: 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',
    note: 'M5 3h10l4 4v14H5zM14 3v5h5M9 13h6M9 17h6',
    bookmark: 'M6 3h12v18l-6-4-6 4z',
    quiz: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01',
    chart: 'M4 20V10M10 20V4M16 20v-7M2 20h20',
    book: 'M4 5a2 2 0 0 1 2-2h6v18H6a2 2 0 0 1-2-2zM12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6',
    github: 'M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21',
    linkedin: 'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4V9h4v1.5A4 4 0 0 1 16 8zM6 9H2v12h4zM4 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
    gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z',
    search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
    menu: 'M3 6h18M3 12h18M3 18h18',
    moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
    sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
    check: 'M20 6L9 17l-5-5',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
    flame: 'M12 3c.5 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5.5 1.5 1 2.5 2.5 2.5 4.5 1-2 1.2-5.5.5-9.5z',
    arrowL: 'M15 18l-6-6 6-6',
    arrowR: 'M9 18l6-6-6-6',
    lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
    refresh: 'M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5',
    'personal-finance': 'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-4v4M17 14h.01',
    'stock-market': 'M3 17l6-6 4 4 8-8M15 7h6v6',
    'corporate-finance': 'M4 21V5l8-3v19M12 9h8v12M8 8h.01M8 12h.01M8 16h.01M16 13h.01M16 17h.01M2 21h20',
    accounting: 'M5 3h14v18H5zM9 7h6M9 11h6M9 15h3',
    'economics-banking': 'M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 21h18',
    'advanced-finance': 'M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z'
  };
  const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name] || ''}"/></svg>`;

  /* ---------- progress logic ---------- */
  const statusOf = id => (S.progress[id] && S.progress[id].status) || 'new';
  const isDone = id => statusOf(id) === 'done';
  function markDay() { const t = today(); if (!S.days.includes(t)) S.days.push(t); }
  function setStatus(id, status) {
    const p = S.progress[id] || {};
    p.status = status;
    if (!p.started) p.started = today();
    if (status === 'done') {
      p.done = today();
      if (!S.revision[id]) S.revision[id] = { stage: 0, due: addDays(today(), S.settings.schedule[0] || 1) };
    } else {
      delete p.done;
      delete S.revision[id];
    }
    S.progress[id] = p;
    markDay();
    save();
  }
  function toggleList(name, id) {
    const list = S[name], i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1); else list.push(id);
    save();
  }
  function streak() {
    const set = new Set(S.days);
    let d = today(), n = 0;
    if (!set.has(d)) d = addDays(d, -1);
    while (set.has(d)) { n++; d = addDays(d, -1); }
    return n;
  }
  const totalTime = () => Object.values(S.time).reduce((a, b) => a + b, 0);
  const revisionDue = () => Object.keys(S.revision).filter(id => byId[id] && S.revision[id].due && S.revision[id].due <= today());
  function markRevised(id) {
    const r = S.revision[id];
    if (!r) return;
    const sch = S.settings.schedule;
    r.stage += 1;
    r.last = today();
    r.due = r.stage < sch.length ? addDays(today(), sch[r.stage]) : null;
    markDay();
    save();
  }
  function upcomingTopics(n) {
    const out = [];
    for (const m of modules) for (const t of m.topics) {
      if (!topicLesson(m, t)) out.push({ module: m, topic: t });
      if (out.length >= n) return out;
    }
    return out;
  }
  function quizPct(id) { const q = S.quiz[id]; return q ? Math.round(q.best / q.total * 100) : null; }

  /* ---------- theme ---------- */
  function applyTheme() {
    const t = S.settings.theme;
    const dark = t === 'dark' || (t === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    $('#theme-btn').innerHTML = icon(dark ? 'sun' : 'moon');
  }

  /* ---------- shared bits of UI ---------- */
  const bar = pct => `<div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${Math.max(0, Math.min(100, pct))}%"></span></div>`;
  function ring(pct, size = 120) {
    const r = 50, c = 2 * Math.PI * r, len = c * pct / 100;
    return `<svg class="ring" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="${pct} percent done"><circle cx="60" cy="60" r="${r}" class="ring-bg"/>${pct > 0 ? '<circle cx="60" cy="60" r="' + r + '" class="ring-fg" stroke-dasharray="' + len + ' ' + c + '" transform="rotate(-90 60 60)"/>' : ''}<text x="60" y="66" text-anchor="middle">${pct}%</text></svg>`;
  }
  function chip(id) {
    const st = statusOf(id);
    if (st === 'done') return `<span class="chip chip-done">${icon('check')}Done</span>`;
    if (st === 'progress') return '<span class="chip chip-prog">In progress</span>';
    return '<span class="chip">New</span>';
  }
  function lessonCard(l) {
    return `<a class="lcard ${modClass(l.module)}" href="#/lesson/${l.id}">
      <div class="lcard-top"><span class="lcard-day">Day ${l.day} · Lesson ${l.order}</span>${chip(l.id)}</div>
      <h3>${esc(l.title)}</h3><p>${esc(l.summary)}</p>
      <div class="lcard-meta"><span>${l.level}</span><span>${l.minutes} min</span><span>${l.quiz.length} quiz questions</span></div></a>`;
  }
  function lessonRow(l, extra = '') {
    return `<li class="row"><a href="#/lesson/${l.id}"><span class="row-title">${esc(l.title)}</span><span class="row-sub">Day ${l.day} · ${esc(modById[l.module].short)}</span></a>${extra || chip(l.id)}</li>`;
  }
  // each module gets its own accent colour (defined in style.css)
  const modClass = id => 'mod-' + (modById[id] ? id : 'personal-finance');

  // short lines of my own, one shown each day
  const THOUGHTS = [
    'Money is easier to handle when every rupee has a job.',
    'A small amount saved every month beats a big amount saved someday.',
    'If I can explain it in simple words, I really understand it.',
    'Know what comes in, know what goes out, then decide where the rest goes.',
    'Save first, spend what is left. Not the other way round.',
    'Small habits, repeated for years, do more than one big decision.',
    'Before buying something, ask: is this a need, or a want?'
  ];
  const dayNumber = () => { const [y, m, d] = today().split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); };

  function moduleCard(m) {
    const ls = lessonsIn(m.id), done = ls.filter(l => isDone(l.id)).length;
    const pct = m.topics.length ? Math.round(done / m.topics.length * 100) : 0;
    return `<a class="mcard ${modClass(m.id)}" href="#/module/${m.id}">
      <div class="mcard-icon">${icon(m.id)}</div>
      <div class="mcard-body"><h3>${esc(m.title)}</h3><p>${esc(m.description)}</p>
      <div class="mcard-meta"><span>${ls.length} of ${m.topics.length} topics published</span><span>${done} done</span></div>${bar(pct)}</div></a>`;
  }
  const emptyState = (title, text) => `<div class="empty"><b>${title}</b><p>${text}</p></div>`;
  function bindNote(el, onSave) {
    let t;
    el.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        onSave(el.value);
        save();
        const msg = el.parentElement.querySelector('.saved-msg');
        if (msg) { msg.textContent = 'Saved ✓'; setTimeout(() => { msg.textContent = 'Saved in this browser'; }, 1500); }
      }, 400);
    });
  }

  /* ---------- charts (hand-made SVG) ---------- */
  function donut(parts) {
    const total = parts.reduce((a, p) => a + Math.max(p.value, 0), 0) || 1;
    const r = 70, c = 2 * Math.PI * r;
    let off = 0;
    const arcs = parts.map(p => {
      const len = Math.max(p.value, 0) / total * c;
      const s = `<circle r="${r}" cx="90" cy="90" fill="none" style="stroke:${p.color}" stroke-width="28" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}" transform="rotate(-90 90 90)"><title>${esc(p.label)}</title></circle>`;
      off += len;
      return s;
    }).join('');
    return `<div class="donut-wrap"><svg viewBox="0 0 180 180" class="donut" role="img" aria-label="Split chart"><circle r="70" cx="90" cy="90" fill="none" stroke-width="28" class="donut-bg"/>${arcs}</svg>
      <ul class="legend">${parts.map(p => `<li><i style="background:${p.color}"></i><span>${esc(p.label)}</span><b>${inr(p.value)}</b><em>${Math.round(Math.max(p.value, 0) / total * 100)}%</em></li>`).join('')}</ul></div>`;
  }
  function lineChart(series, labels, opts = {}) {
    const W = 600, H = 260, L = 64, Rp = 16, T = 14, B = 34;
    const all = series.flatMap(s => s.data);
    const max = Math.max(...all, 1) * 1.08, min = 0;
    const fmt = opts.fmt || inrShort;
    const x = i => L + (labels.length <= 1 ? 0 : i * (W - L - Rp) / (labels.length - 1));
    const y = v => T + (H - T - B) * (1 - (v - min) / ((max - min) || 1));
    let grid = '';
    for (let k = 0; k <= 4; k++) {
      const v = min + (max - min) * k / 4;
      grid += `<line x1="${L}" x2="${W - Rp}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" class="axis">${fmt(v)}</text>`;
    }
    const step = Math.max(1, Math.ceil(labels.length / 8));
    const xl = labels.map((lab, i) => (i % step === 0 || i === labels.length - 1) ? `<text x="${x(i)}" y="${H - 12}" text-anchor="middle" class="axis">${esc(lab)}</text>` : '').join('');
    const lines = series.map(s => {
      const d = s.data.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(v).toFixed(1)).join('');
      const last = s.data.length - 1;
      return `<path d="${d}" fill="none" style="stroke:${s.color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" ${opts.animate ? 'pathLength="1" class="draw"' : ''}/><circle cx="${x(last)}" cy="${y(s.data[last])}" r="4.5" style="fill:${s.color}"/>`;
    }).join('');
    return `<figure class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.label || 'Line chart')}">${grid}${xl}${lines}</svg>
      <figcaption class="legend inline">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}${opts.caption ? '<span class="muted">' + esc(opts.caption) + '</span>' : ''}</figcaption></figure>`;
  }
  function hbars(rows) {
    const max = Math.max(...rows.map(r => Math.abs(r.value)), 1);
    return `<div class="hbars">${rows.map(r => `<div class="hbar"><span class="hbar-label">${esc(r.label)}</span><div class="hbar-track"><span style="width:${Math.abs(r.value) / max * 100}%;background:${r.color}"></span></div><b>${inr(r.value)}</b></div>`).join('')}</div>`;
  }

  /* ---------- calculators ---------- */
  function simpleCalc(el, key, fields, compute) {
    const saved = S.calc[key] || {};
    const field = f => {
      const val = saved[f.k] != null ? saved[f.k] : f.def;
      if (f.options) return `<label class="field"><span>${f.label}</span><select name="${f.k}">${f.options.map(o => `<option value="${o[0]}" ${String(o[0]) === String(val) ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>`;
      return `<label class="field"><span>${f.label}</span><div class="input-wrap">${f.pre ? '<i>' + f.pre + '</i>' : ''}<input type="number" inputmode="decimal" min="${f.min != null ? f.min : 0}" ${f.max != null ? 'max="' + f.max + '"' : ''} step="${f.step || 1}" name="${f.k}" value="${val}">${f.post ? '<i>' + f.post + '</i>' : ''}</div></label>`;
    };
    el.innerHTML = `<div class="calc"><div class="calc-form">${fields.map(field).join('')}<button type="button" class="link-btn calc-reset">${icon('refresh')}Reset to example</button></div><div class="calc-out" aria-live="polite"></div></div>`;
    const out = $('.calc-out', el);
    const run = () => {
      const v = {};
      fields.forEach(f => { const inp = el.querySelector('[name="' + f.k + '"]'); v[f.k] = f.options ? inp.value : num(inp.value); });
      S.calc[key] = v;
      save();
      out.innerHTML = compute(v);
    };
    el.addEventListener('input', run);
    el.addEventListener('change', run);
    $('.calc-reset', el).addEventListener('click', () => {
      fields.forEach(f => { el.querySelector('[name="' + f.k + '"]').value = f.def; });
      run();
    });
    run();
  }
  const statBox = (label, value, cls = '') => `<div class="stat-box ${cls}"><span>${label}</span><b>${value}</b></div>`;

  const emiOf = (P, rate, n) => { const i = rate / 1200; return i ? P * i * Math.pow(1 + i, n) / (Math.pow(1 + i, n) - 1) : P / n; };

  const CALCS = {
    'ppf': {
      title: 'PPF Calculator',
      blurb: 'Estimate how a yearly PPF deposit may grow if the interest rate stays the same.',
      lesson: 'epf-ppf-and-nps',
      render: el => simpleCalc(el, 'ppf', [
        { k: 'amt', label: 'Deposit at the start of each year', def: 60000, pre: '₹', step: 5000, min: 500, max: 150000 },
        { k: 'rate', label: 'Interest per year (kept unchanged for illustration)', def: 7.1, post: '%', step: 0.1, max: 15 },
        { k: 'y', label: 'Years', def: 15, post: 'years', step: 1, min: 1, max: 50 }
      ], v => {
        const amt = Math.max(0, v.amt), rate = Math.min(Math.max(v.rate, 0), 15), years = Math.round(Math.min(Math.max(v.y, 0), 50));
        if (amt < 500 || amt > 150000 || amt % 50 !== 0) return '<p class="muted">Enter a yearly deposit from ₹500 to ₹1,50,000, in multiples of ₹50 (limits as of 29 Dec 2026).</p>';
        if (years <= 0) return '<p class="muted">Enter a number of years to begin.</p>';
        const labels = ['Start'], dep = [0], vals = [0];
        let bal = 0;
        for (let k = 1; k <= years; k++) {
          bal = (bal + amt) * (1 + rate / 100);
          labels.push('Yr ' + k); dep.push(amt * k); vals.push(bal);
        }
        const total = amt * years;
        return '<div class="stat-row">' + statBox('Total deposited', inr(total)) + statBox('Interest', inr(bal - total)) + statBox('Estimated final balance', inr(bal), 'accent') + '</div>' +
          lineChart([{ name: 'Balance with interest', color: 'var(--c1)', data: vals }, { name: 'Total deposited', color: 'var(--c4)', data: dep }], labels, { label: 'PPF balance over the years' }) +
          '<div class="formula-mini">Each year: closing balance = (opening balance + yearly deposit) × (1 + ' + rate + '%)<br>Total deposited = ' + inr(amt) + ' × ' + years + ' = ' + inr(total) + '</div>' +
          '<p class="small muted">As of 29 Dec 2026, the PPF rate is 7.1% for October to December 2026. The rate can change every quarter. Assumes one deposit by 5 April each year. Years beyond 15 assume the account is extended; the opening financial year may add a few extra months.</p>';
      })
    },
    'emi': {
      title: 'EMI Calculator',
      blurb: 'Enter a loan amount, rate and tenure. See the monthly EMI, the total interest and how the balance falls.',
      lesson: 'loans-and-emis',
      render: el => simpleCalc(el, 'emi', [
        { k: 'p', label: 'Loan amount', def: 500000, pre: '₹', step: 10000 },
        { k: 'r', label: 'Interest rate per year (example)', def: 11, post: '%', step: 0.1, max: 60 },
        { k: 'y', label: 'Tenure', def: 5, post: 'years', step: 1, min: 1, max: 40 }
      ], v => {
        const P = Math.max(v.p, 0), rate = Math.min(Math.max(v.r, 0), 60), n = Math.round(Math.min(Math.max(v.y, 0), 40) * 12);
        if (P <= 0 || n <= 0) return '<p class="muted">Enter a loan amount and a tenure to begin.</p>';
        const i = rate / 1200, E = emiOf(P, rate, n);
        let bal = P;
        const left = [P], labels = ['Start'];
        for (let m = 1; m <= n; m++) {
          bal = Math.max(bal + bal * i - E, 0);
          if (m % 12 === 0 || m === n) { left.push(bal); labels.push('Yr ' + Math.ceil(m / 12)); }
        }
        return '<div class="stat-row">' + statBox('Monthly EMI', inr(E), 'accent') + statBox('Total interest', inr(E * n - P)) + statBox('Total paid', inr(E * n)) + '</div>' +
          lineChart([{ name: 'Balance still owed', color: 'var(--c1)', data: left }], labels, { label: 'Loan balance over the years' }) +
          '<div class="formula-mini">EMI = P × r × (1 + r)<sup>n</sup> ÷ ((1 + r)<sup>n</sup> − 1), with P = ' + inr(P) + ', r = ' + rate + ' ÷ 1200, n = ' + n + ' months<br>First month: interest ' + inr(P * i) + ', principal ' + inr(E - P * i) + '</div>';
      })
    },
    'loan-interest': {
      title: 'Loan Interest',
      blurb: 'Compare a flat rate with a reducing rate, and see what a one-time part-payment can save.',
      lesson: 'loans-and-emis',
      render: el => simpleCalc(el, 'loan-interest', [
        { k: 'p', label: 'Loan amount', def: 500000, pre: '₹', step: 10000 },
        { k: 'r', label: 'Interest rate per year (example)', def: 11, post: '%', step: 0.1, max: 60 },
        { k: 'n', label: 'Tenure', def: 60, post: 'months', step: 1, min: 1, max: 480 },
        { k: 'extra', label: 'One-time part-payment', def: 50000, pre: '₹', step: 5000 },
        { k: 'at', label: 'Paid after month', def: 12, step: 1, min: 1, max: 480 }
      ], v => {
        const P = Math.max(v.p, 0), rate = Math.min(Math.max(v.r, 0), 60), n = Math.round(Math.min(Math.max(v.n, 0), 480));
        if (P <= 0 || n <= 0) return '<p class="muted">Enter a loan amount and a tenure to begin.</p>';
        const i = rate / 1200, E = emiOf(P, rate, n), red = E * n - P, flat = P * rate / 100 * n / 12;
        const at = Math.max(Math.round(v.at), 1), extra = Math.max(v.extra, 0);
        let bal = P, months = 0, paidInt = 0;
        while (bal > 0.5 && months < n) {
          months++;
          const it = bal * i;
          paidInt += it;
          bal = Math.max(bal + it - E, 0);
          if (months === at) bal = Math.max(bal - extra, 0);
        }
        return '<div class="stat-row">' + statBox('Interest, reducing balance', inr(red), 'accent') + statBox('Interest, same rate charged flat', inr(flat), 'bad') + '</div>' +
          '<div class="stat-row">' + statBox('Months with part-payment', months + ' of ' + n) + statBox('Interest with part-payment', inr(paidInt)) + statBox('Interest saved', inr(Math.max(red - paidInt, 0)), 'accent') + '</div>' +
          '<div class="formula-mini">Flat interest = ' + inr(P) + ' × ' + rate + '% × ' + n + ' ÷ 12 = <b>' + inr(flat) + '</b><br>The part-payment case keeps the same EMI (' + inr(E) + ') and finishes earlier. Any pre-payment charge is not included.</div>';
      })
    },
    'budget': {
      title: 'Monthly Budget (50/30/20)',
      blurb: 'Enter what comes in and what goes out in a month. See how it splits into needs, wants and savings, and compare it with the 50/30/20 guideline.',
      lesson: 'income-expenses-savings-investments',
      render: el => simpleCalc(el, 'budget', [
        { k: 'income', label: 'Monthly in-hand income', def: 60000, pre: '₹', step: 500 },
        { k: 'needs', label: 'Needs (rent, groceries, bills, EMIs)', def: 28000, pre: '₹', step: 500 },
        { k: 'wants', label: 'Wants (eating out, shopping, trips)', def: 12000, pre: '₹', step: 500 }
      ], v => {
        if (v.income <= 0) return '<p class="muted">Enter a monthly income to begin.</p>';
        const sav = v.income - v.needs - v.wants;
        const p = x => Math.round(x / v.income * 100);
        let msg;
        if (sav < 0) msg = `<p class="msg bad">Spending is <b>${inr(-sav)}</b> more than income. That gap usually ends up on a credit card or a loan. Cut wants first.</p>`;
        else if (p(sav) >= 20) msg = `<p class="msg good"><b>${p(sav)}%</b> of income is saved. That meets the 20% guideline.</p>`;
        else msg = `<p class="msg warn"><b>${p(sav)}%</b> is saved. To reach 20% you need to save <b>${inr(v.income * 0.2 - sav)}</b> more each month.</p>`;
        const rows = [['Needs', v.needs, 50], ['Wants', v.wants, 30], ['Savings', Math.max(sav, 0), 20]];
        return donut([
          { label: 'Needs', value: v.needs, color: 'var(--c1)' },
          { label: 'Wants', value: v.wants, color: 'var(--c2)' },
          { label: 'Savings', value: Math.max(sav, 0), color: 'var(--c3)' }
        ]) + msg + `<div class="table-wrap"><table><thead><tr><th></th><th>Mine</th><th>Share</th><th>50/30/20 guide</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r[0]}</td><td>${inr(r[1])}</td><td>${p(r[1])}%</td><td>${r[0] === 'Savings' ? 'at least ' : 'up to '}${inr(v.income * r[2] / 100)} (${r[2]}%)</td></tr>`).join('')}</tbody></table></div>
        <div class="formula-mini">Savings = Income − Needs − Wants = ${inr(v.income)} − ${inr(v.needs)} − ${inr(v.wants)} = <b>${inr(sav)}</b><br>Savings rate = Savings ÷ Income × 100 = <b>${p(sav)}%</b></div>`;
      })
    },
    'savings-goal': {
      title: 'Savings Goal',
      blurb: 'How long will it take to save for something, and how much should I put aside each month to get there on time?',
      lesson: 'introduction-to-financial-planning',
      render: el => simpleCalc(el, 'savings-goal', [
        { k: 'goal', label: 'Goal amount', def: 120000, pre: '₹', step: 1000 },
        { k: 'saved', label: 'Already saved', def: 20000, pre: '₹', step: 1000 },
        { k: 'monthly', label: 'I can save each month', def: 5000, pre: '₹', step: 500 },
        { k: 'months', label: 'I want it in', def: 18, post: 'months', step: 1, min: 1 }
      ], v => {
        const left = Math.max(v.goal - v.saved, 0);
        const pct = v.goal > 0 ? Math.min(100, Math.round(v.saved / v.goal * 100)) : 0;
        const months = v.monthly > 0 ? Math.ceil(left / v.monthly) : null;
        const need = v.months > 0 ? left / v.months : 0;
        const yrs = m => m >= 12 ? Math.floor(m / 12) + ' yr ' + (m % 12) + ' mo' : m + ' months';
        return `<div class="stat-row">${statBox('Still to save', inr(left))}${statBox('Time at my pace', months == null ? '—' : yrs(months), 'accent')}${statBox('Needed per month for my date', inr(need))}</div>
          <p class="small muted">Already saved: ${pct}% of the goal</p>${bar(pct)}
          ${left === 0 ? '<p class="msg good">Goal already reached. Nice.</p>' : months != null && months <= v.months ? `<p class="msg good">At ${inr(v.monthly)} a month I reach the goal in ${yrs(months)}, which is within my ${v.months}-month target.</p>` : `<p class="msg warn">At ${inr(v.monthly)} a month it takes longer than ${v.months} months. I would need ${inr(need)} a month, or a later date, or a smaller goal.</p>`}
          <div class="formula-mini">Months needed = (Goal − Already saved) ÷ Monthly saving = ${inr(left)} ÷ ${inr(v.monthly)} = <b>${months == null ? '—' : months}</b> (rounded up)<br>Monthly saving needed = ${inr(left)} ÷ ${v.months} = <b>${inr(need)}</b></div>
          <p class="small muted">This ignores interest. If the money earns interest while I save, I get there a little sooner.</p>`;
      })
    },
    'interest': {
      title: 'Simple vs Compound Interest',
      blurb: 'Put in an amount, a yearly rate and a number of years. See how simple interest and compound interest grow differently over time.',
      lesson: 'income-expenses-savings-investments',
      render: el => simpleCalc(el, 'interest', [
        { k: 'p', label: 'Amount (principal)', def: 100000, pre: '₹', step: 1000 },
        { k: 'r', label: 'Interest rate per year', def: 8, post: '%', step: 0.1, max: 50 },
        { k: 't', label: 'Time', def: 10, post: 'years', step: 1, min: 1, max: 50 },
        { k: 'n', label: 'Compounding', def: '1', options: [['1', 'Once a year'], ['2', 'Every 6 months'], ['4', 'Every 3 months'], ['12', 'Every month']] }
      ], v => {
        const P = Math.max(v.p, 0), r = Math.max(v.r, 0) / 100, t = Math.min(Math.max(Math.round(v.t), 1), 50), n = Number(v.n) || 1;
        const si = y => P + P * r * y;
        const ci = y => P * Math.pow(1 + r / n, n * y);
        const years = Array.from({ length: t + 1 }, (_, i) => i);
        const SI = si(t), CI = ci(t);
        const nLabel = { 1: 'once a year', 2: 'twice a year', 4: '4 times a year', 12: '12 times a year' }[n];
        return `<div class="stat-row">${statBox('Simple interest total', inr(SI))}${statBox('Compound interest total', inr(CI), 'accent')}${statBox('Extra from compounding', inr(CI - SI))}</div>
          ${lineChart([{ name: 'Compound interest', color: 'var(--c1)', data: years.map(ci) }, { name: 'Simple interest', color: 'var(--c2)', data: years.map(si) }], years.map(y => 'Yr ' + y), { label: 'Growth over the years' })}
          <div class="formula-mini"><b>Simple interest:</b> Interest = P × R × T ÷ 100 = ${inr(P)} × ${v.r} × ${t} ÷ 100 = ${inr(SI - P)}. Total = <b>${inr(SI)}</b><br>
          <b>Compound interest:</b> A = P × (1 + R/n)<sup>n×T</sup> = ${inr(P)} × (1 + ${v.r}% ÷ ${n})<sup>${n}×${t}</sup> = <b>${inr(CI)}</b> (interest added ${nLabel})</div>
          <details class="yearly"><summary>Year-by-year table</summary><div class="table-wrap"><table><thead><tr><th>Year</th><th>Simple</th><th>Compound</th><th>Gap</th></tr></thead><tbody>${years.map(y => `<tr><td>${y}</td><td>${inr(si(y))}</td><td>${inr(ci(y))}</td><td>${inr(ci(y) - si(y))}</td></tr>`).join('')}</tbody></table></div></details>
          <p class="small muted">The rate is just an example. Real rates change over time and depend on the product.</p>`;
      })
    },
    'net-worth': {
      title: 'Net Worth',
      blurb: 'List what I own and what I owe. Net worth is simply the difference.',
      lesson: 'assets-vs-liabilities',
      render: el => {
        const def = {
          assets: [['Bank savings', 150000], ['Fixed deposit', 200000], ['Mutual funds', 120000], ['Gold', 80000], ['Car (value today)', 400000]],
          liabs: [['Car loan left to pay', 250000], ['Credit card bill', 30000], ['Education loan left', 170000]]
        };
        let st = S.calc['net-worth'] && S.calc['net-worth'].assets ? S.calc['net-worth'] : JSON.parse(JSON.stringify(def));
        const list = (kind, title) => `<div class="nw-list"><h4>${title}</h4>${st[kind].map((r, i) => `<div class="nw-row"><input type="text" aria-label="Name" data-k="${kind}" data-i="${i}" data-f="0" value="${esc(r[0])}"><div class="input-wrap"><i>₹</i><input type="number" inputmode="decimal" min="0" step="1000" aria-label="Amount" data-k="${kind}" data-i="${i}" data-f="1" value="${r[1]}"></div><button type="button" class="icon-btn sm" data-del="${kind}" data-i="${i}" aria-label="Remove">×</button></div>`).join('')}<button type="button" class="link-btn" data-add="${kind}">+ Add a row</button></div>`;
        const draw = () => {
          el.innerHTML = `<div class="calc"><div class="calc-form nw">${list('assets', 'What I own (assets)')}${list('liabs', 'What I owe (liabilities)')}<button type="button" class="link-btn calc-reset">${icon('refresh')}Reset to example</button></div><div class="calc-out" aria-live="polite"></div></div>`;
          out();
        };
        const out = () => {
          const A = st.assets.reduce((a, r) => a + num(r[1]), 0), L = st.liabs.reduce((a, r) => a + num(r[1]), 0), NW = A - L;
          S.calc['net-worth'] = st;
          save();
          $('.calc-out', el).innerHTML = `<div class="stat-row">${statBox('Total assets', inr(A))}${statBox('Total liabilities', inr(L))}${statBox('Net worth', inr(NW), NW >= 0 ? 'accent' : 'bad')}</div>
            ${hbars([{ label: 'Assets', value: A, color: 'var(--c1)' }, { label: 'Liabilities', value: L, color: 'var(--c4)' }, { label: 'Net worth', value: NW, color: 'var(--c3)' }])}
            <div class="formula-mini">Net worth = Assets − Liabilities = ${inr(A)} − ${inr(L)} = <b>${inr(NW)}</b>${A > 0 ? '<br>Debt-to-asset ratio = Liabilities ÷ Assets = <b>' + Math.round(L / A * 100) + '%</b> (lower is safer)' : ''}</div>
            <p class="small muted">Value things at what they would sell for today, not what I paid for them.</p>`;
        };
        el.addEventListener('input', e => {
          const t = e.target;
          if (!t.dataset.k) return;
          st[t.dataset.k][+t.dataset.i][+t.dataset.f] = t.dataset.f === '1' ? num(t.value) : t.value;
          out();
        });
        el.addEventListener('click', e => {
          const add = e.target.closest('[data-add]'), del = e.target.closest('[data-del]');
          if (add) { st[add.dataset.add].push(['', 0]); draw(); }
          else if (del) { st[del.dataset.del].splice(+del.dataset.i, 1); draw(); }
          else if (e.target.closest('.calc-reset')) { st = JSON.parse(JSON.stringify(def)); draw(); }
        });
        draw();
      }
    }
,
    'emergency-fund': {
      title: 'Emergency Fund',
      blurb: 'Calculate how big my cash safety net should be based on essential monthly expenses, see how many months are covered today, and plan how fast to build it.',
      lesson: 'emergency-funds',
      render: el => simpleCalc(el, 'emergency-fund', [
        { k: 'essentials', label: 'Monthly essential expenses (Needs)', def: 35000, pre: '₹', step: 1000 },
        { k: 'months', label: 'Target months of cover', def: 6, post: 'months', step: 1, min: 1 },
        { k: 'saved', label: 'Already saved for emergencies', def: 50000, pre: '₹', step: 1000 },
        { k: 'monthly', label: 'I can set aside each month', def: 15000, pre: '₹', step: 500 }
      ], v => {
        if (v.essentials <= 0) return '<p class="muted">Enter monthly essential expenses (rent, groceries, bills, EMIs) to calculate your target.</p>';
        const targetMonths = Math.max(1, v.months);
        const target = v.essentials * targetMonths;
        const saved = Math.max(0, v.saved);
        const left = Math.max(target - saved, 0);
        const pct = target > 0 ? Math.min(100, Math.round(saved / target * 100)) : 0;
        const coveredNow = (saved / v.essentials).toFixed(1);
        const monthsToGo = left === 0 ? 0 : (v.monthly > 0 ? Math.ceil(left / v.monthly) : null);
        const yrs = m => m === 0 ? 'Funded!' : (m >= 12 ? Math.floor(m / 12) + ' yr ' + (m % 12) + ' mo' : m + ' months');
        const tier1Months = Math.min(targetMonths, targetMonths >= 6 ? 2 : 1);
        const tier1 = Math.round(v.essentials * tier1Months);
        const tier2 = Math.max(0, target - tier1);
        const msg = left === 0
          ? '<p class="msg good">My emergency fund is <b>fully funded</b> at ' + coveredNow + ' months of essential expenses. Keep it safe, liquid, and separate from daily spending.</p>'
          : '<p class="msg warn">I have <b>' + coveredNow + ' months</b> covered today and need <b>' + inr(left) + '</b> more to reach my ' + targetMonths + '-month target.' + (monthsToGo != null ? ' At ' + inr(v.monthly) + '/month, I will get there in <b>' + yrs(monthsToGo) + '</b>.' : '') + '</p>';
        return '<div class="stat-row">' +
          statBox('Target Fund', inr(target), 'accent') +
          statBox('Still to Build', inr(left)) +
          statBox('Covered Today', coveredNow + ' mo') +
          statBox('Time to Target', monthsToGo == null ? '—' : yrs(monthsToGo)) +
          '</div>' + msg +
          '<p class="small muted">Funded: ' + pct + '% of target</p>' + bar(pct) +
          '<div class="table-wrap" style="margin-top:1rem"><table><thead><tr><th>Parking Tier</th><th>Suggested Share</th><th>Target Amount</th><th>Where to Keep It</th></tr></thead><tbody>' +
          '<tr><td>Tier 1 (Instant)</td><td>' + tier1Months + ' month' + (tier1Months > 1 ? 's' : '') + '</td><td>' + inr(tier1) + '</td><td>Dedicated savings account + small home cash</td></tr>' +
          '<tr><td>Tier 2 (Fast)</td><td>' + Math.max(0, targetMonths - tier1Months) + ' months</td><td>' + inr(tier2) + '</td><td>Sweep-in / breakable FD or liquid mutual fund</td></tr>' +
          '</tbody></table></div>' +
          '<div class="formula-mini">Target = Essentials (' + inr(v.essentials) + ') × ' + targetMonths + ' months = <b>' + inr(target) + '</b><br>Current cover = ' + inr(saved) + ' ÷ ' + inr(v.essentials) + ' = <b>' + coveredNow + ' months</b></div>';
      })
    }
,
    'fd-rd': {
      title: 'FD & RD Calculator',
      blurb: 'Calculate Fixed Deposit (lump sum) and Recurring Deposit (monthly) maturity values with Indian quarterly compounding, plus post-tax interest at my tax slab.',
      lesson: 'fixed-deposits',
      render: el => {
        const def = { mode: 'fd', amount: 200000, rate: 7, months: 36, tax: 20 };
        let st = Object.assign({}, def, S.calc['fd-rd'] || {});
        const draw = () => {
          const isFd = st.mode === 'fd';
          el.innerHTML = '<div class="dg-row" style="margin-bottom:.8rem">' +
            '<button type="button" class="dg-node' + (isFd ? ' active' : '') + '" data-pick="fd">Fixed Deposit (FD)</button>' +
            '<button type="button" class="dg-node' + (!isFd ? ' active' : '') + '" data-pick="rd">Recurring Deposit (RD)</button>' +
            '</div>' +
            '<div class="dg-controls">' +
            '<label class="field"><span>' + (isFd ? 'Lump-sum deposit (₹)' : 'Monthly deposit (₹)') + '</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="' + (isFd ? 10000 : 500) + '" name="amount" value="' + st.amount + '"></div></label>' +
            '<label class="field"><span>Annual interest rate (%)</span><div class="input-wrap"><input type="number" min="0" max="20" step="0.25" name="rate" value="' + st.rate + '"><i>%</i></div></label>' +
            '<label class="field"><span>Tenure (months)</span><div class="input-wrap"><input type="number" min="1" max="120" step="3" name="months" value="' + st.months + '"><i>mo</i></div></label>' +
            '<label class="field"><span>My income tax slab (%)</span><div class="input-wrap"><input type="number" min="0" max="30" step="5" name="tax" value="' + st.tax + '"><i>%</i></div></label>' +
            '</div><div class="calc-out" aria-live="polite"></div>' +
            '<p class="small muted">Uses standard Indian bank quarterly compounding. Interest rates shown are examples.</p>';
          out();
        };
        const out = () => {
          S.calc['fd-rd'] = st; save();
          const amt = Math.max(0, num(st.amount));
          const r = Math.max(0, num(st.rate)) / 100;
          const m = Math.max(1, Math.round(num(st.months) || 1));
          const taxPct = Math.min(40, Math.max(0, num(st.tax)));
          if (amt <= 0) { $('.calc-out', el).innerHTML = '<p class="muted">Enter a deposit amount above ₹0 to calculate maturity value.</p>'; return; }
          let invested = 0, maturity = 0;
          if (st.mode === 'fd') {
            invested = amt;
            maturity = amt * Math.pow(1 + r / 4, (m / 12) * 4);
          } else {
            invested = amt * m;
            for (let i = 1; i <= m; i++) {
              const rem = m - i + 1;
              maturity += amt * Math.pow(1 + r / 4, rem / 3);
            }
          }
          const grossInt = Math.max(0, maturity - invested);
          const taxAmt = grossInt * (taxPct / 100);
          const netInt = grossInt - taxAmt;
          const netMat = invested + netInt;
          const effYield = (Math.pow(1 + r / 4, 4) - 1) * 100;
          const postTaxYield = effYield * (1 - taxPct / 100);
          const intShare = maturity > 0 ? Math.round(grossInt / maturity * 100) : 0;
          $('.calc-out', el).innerHTML = '<div class="stat-row">' +
            statBox('Total Deposited', inr(Math.round(invested))) +
            statBox('Gross Interest', inr(Math.round(grossInt))) +
            statBox('Maturity Value', inr(Math.round(maturity)), 'accent') +
            statBox('After ' + taxPct + '% Tax', inr(Math.round(netMat))) +
            '</div>' +
            donut([
              { label: 'Total Deposited', value: Math.round(invested), color: 'var(--c1)' },
              { label: 'Post-Tax Interest', value: Math.round(netInt), color: 'var(--c2)' },
              ...(taxAmt > 0 ? [{ label: 'Estimated Tax (' + taxPct + '%)', value: Math.round(taxAmt), color: 'var(--c3)' }] : [])
            ]) +
            '<p class="small muted">Effective annual yield (quarterly compounding): <b>' + effYield.toFixed(2) + '%</b> · Post-tax effective yield: <b>' + postTaxYield.toFixed(2) + '%</b> · Interest is <b>' + intShare + '%</b> of maturity value.</p>';
        };
        el.addEventListener('click', e => {
          const b = e.target.closest('[data-pick]');
          if (!b) return;
          const nextMode = b.dataset.pick;
          if (nextMode !== st.mode) {
            st.mode = nextMode;
            st.amount = nextMode === 'fd' ? 200000 : 5000;
            st.months = nextMode === 'fd' ? 36 : 12;
            draw();
          }
        });
        el.addEventListener('input', e => {
          const t = e.target;
          if (!t.name) return;
          st[t.name] = num(t.value);
          out();
        });
        draw();
      }
    },
    'inflation': {
      title: 'Inflation Calculator',
      blurb: 'See what something that costs a certain amount today may cost in future, how much buying power idle money loses, and the real return on savings after inflation.',
      lesson: 'inflation-and-purchasing-power',
      render: el => simpleCalc(el, 'inflation', [
        { k: 'amt', label: 'Amount or cost today', def: 50000, pre: '₹', step: 1000 },
        { k: 'inf', label: 'Inflation per year (example)', def: 6, post: '%', step: 0.1, max: 30 },
        { k: 'y', label: 'Years from now', def: 10, post: 'years', step: 1, min: 1, max: 60 },
        { k: 'ret', label: 'Return my savings earn per year (example, optional)', def: 7, post: '%', step: 0.1, max: 40 }
      ], v => {
        const amt = Math.max(v.amt, 0), inf = Math.min(Math.max(v.inf, 0), 30), years = Math.round(Math.min(Math.max(v.y, 0), 60));
        if (amt <= 0 || years <= 0) return '<p class="muted">Enter an amount and a number of years to begin.</p>';
        const f = Math.pow(1 + inf / 100, years);
        const future = amt * f, power = amt / f, lost = amt - power;
        const ret = Math.min(Math.max(v.ret, 0), 40);
        const real = ((1 + ret / 100) / (1 + inf / 100) - 1) * 100;
        const grown = amt * Math.pow(1 + ret / 100, years);
        const grownToday = grown / f;
        const labels = [], cost = [], buy = [];
        for (let k = 0; k <= years; k++) { labels.push('Yr ' + k); cost.push(amt * Math.pow(1 + inf / 100, k)); buy.push(amt / Math.pow(1 + inf / 100, k)); }
        const dbl = inf > 0 ? Math.log(2) / Math.log(1 + inf / 100) : null;
        return '<div class="stat-row">' + statBox('Cost in ' + years + (years === 1 ? ' year' : ' years'), inr(future), 'accent') + statBox('Buying power of ' + inr(amt) + ' then', inr(power), 'bad') + statBox('Buying power lost', inr(lost) + ' (' + (lost / amt * 100).toFixed(1) + '%)') + '</div>' +
          lineChart([{ name: 'Future cost of the same things', color: 'var(--c4)', data: cost }, { name: 'What the amount can buy, in today’s value', color: 'var(--c1)', data: buy }], labels, { label: 'Cost and buying power over the years' }) +
          '<div class="stat-row">' + statBox('Real return at ' + ret + '%', real.toFixed(2) + '%', real >= 0 ? 'accent' : 'bad') + statBox(inr(amt) + ' grown at ' + ret + '%', inr(grown)) + statBox('That growth in today’s value', inr(grownToday)) + '</div>' +
          '<div class="formula-mini">Future cost = ' + inr(amt) + ' × (1 + ' + inf + '%)<sup>' + years + '</sup> = ' + inr(amt) + ' × ' + f.toFixed(4) + ' = <b>' + inr(future) + '</b><br>' +
          'Buying power = ' + inr(amt) + ' ÷ ' + f.toFixed(4) + ' = <b>' + inr(power) + '</b><br>' +
          'Real return = (1 + ' + ret + '%) ÷ (1 + ' + inf + '%) − 1 = <b>' + real.toFixed(2) + '%</b> (before tax)' +
          (dbl ? '<br>Rule of 72: prices double in about ' + (72 / inf).toFixed(1) + ' years at ' + inf + '% (exact: ' + dbl.toFixed(1) + ' years).' : '') + '</div>' +
          '<p class="small muted">Example rates only. Actual inflation changes from month to month.</p>';
      })
    },
    'retirement': {
      title: 'Retirement Calculator',
      blurb: 'Estimate the retirement corpus I may need, allowing for inflation, and the monthly saving needed to reach it.',
      lesson: 'retirement-planning',
      render: el => simpleCalc(el, 'retirement', [
        { k: 'age', label: 'Current age', def: 30, post: 'years', step: 1, min: 18, max: 80 },
        { k: 'ret', label: 'Retirement age', def: 60, post: 'years', step: 1, min: 19, max: 85 },
        { k: 'life', label: 'Plan the money to last until age', def: 85, post: 'years', step: 1, min: 20, max: 110 },
        { k: 'exp', label: 'Monthly retirement expenses in today’s prices', def: 40000, pre: '₹', step: 1000 },
        { k: 'inf', label: 'Inflation per year (example)', def: 6, post: '%', step: 0.1, max: 20 },
        { k: 'pre', label: 'Return per year before retirement (example)', def: 10, post: '%', step: 0.1, max: 30 },
        { k: 'post', label: 'Return per year during retirement (example)', def: 7, post: '%', step: 0.1, max: 30 },
        { k: 'saved', label: 'Already saved for retirement', def: 200000, pre: '₹', step: 10000 }
      ], v => {
        const age = Math.round(v.age), retAge = Math.round(v.ret), life = Math.round(v.life);
        const exp = Math.max(v.exp, 0);
        if (retAge <= age) return '<p class="muted">The retirement age must be higher than the current age.</p>';
        if (life <= retAge) return '<p class="muted">The age the money should last until must be higher than the retirement age.</p>';
        if (exp <= 0) return '<p class="muted">Enter the monthly expenses to begin.</p>';
        const n = retAge - age, m = life - retAge;
        const inf = Math.min(Math.max(v.inf, 0), 20) / 100, pre = Math.min(Math.max(v.pre, 0), 30) / 100, post = Math.min(Math.max(v.post, 0), 30) / 100;
        const f = Math.pow(1 + inf, n);
        const monthlyRet = exp * f, W = monthlyRet * 12;
        const q = (1 + inf) / (1 + post);
        const factor = Math.abs(q - 1) < 1e-12 ? m : (1 - Math.pow(q, m)) / (1 - q);
        const corpus = W * factor;
        const saved = Math.max(v.saved, 0);
        const fvSaved = saved * Math.pow(1 + pre, n);
        const gap = Math.max(corpus - fvSaved, 0);
        const r = pre / 12, months = n * 12;
        const monthly = r ? gap * r / (Math.pow(1 + r, months) - 1) : gap / months;
        const labels = ['Age ' + age], built = [saved], target = [corpus];
        for (let k = 1; k <= n; k++) {
          labels.push('Age ' + (age + k));
          const kk = k * 12;
          const fvS = saved * Math.pow(1 + pre, k);
          const fvM = r ? monthly * (Math.pow(1 + r, kk) - 1) / r : monthly * kk;
          built.push(fvS + fvM);
        }
        return '<div class="stat-row">' + statBox('Monthly expense at ' + retAge, inr(monthlyRet)) + statBox('Corpus needed at ' + retAge, inr(corpus), 'accent') + statBox('Save each month', gap > 0 ? inr(monthly) : '₹0', 'accent') + '</div>' +
          '<div class="stat-row">' + statBox('Years to save', n) + statBox('Years in retirement', m) + statBox('Current savings at ' + retAge, inr(fvSaved)) + statBox('Gap to fill', inr(gap)) + '</div>' +
          (gap === 0 ? '<p class="msg good">My current retirement savings, grown at the chosen rate, already reach the estimated corpus.</p>' : '') +
          lineChart([{ name: 'Retirement savings built up', color: 'var(--c1)', data: built }, { name: 'Corpus needed', color: 'var(--c4)', data: labels.map(() => corpus) }], labels, { label: 'Retirement savings growing towards the corpus' }) +
          '<div class="formula-mini">Expense at retirement = ' + inr(exp) + ' × (1 + ' + (inf * 100).toFixed(1) + '%)<sup>' + n + '</sup> = <b>' + inr(monthlyRet) + '</b> a month, ' + inr(W) + ' a year<br>' +
          'Corpus = first year expense × (1 − q<sup>m</sup>) ÷ (1 − q), with q = (1 + inflation) ÷ (1 + return during retirement) = ' + q.toFixed(4) + ', m = ' + m + ' → factor ' + factor.toFixed(3) + ' → <b>' + inr(corpus) + '</b><br>' +
          'Simple estimate (no growth, no rise during retirement) = ' + inr(W) + ' × ' + m + ' = ' + inr(W * m) + '<br>' +
          'Monthly saving = gap × r ÷ ((1 + r)<sup>n</sup> − 1), with r = monthly return, n = ' + months + ' months, each saving at month end.</div>' +
          '<p class="small muted">Example rates only, not a forecast or a promise. Tax on returns is left out. Each year’s retirement expenses are assumed to be withdrawn at the start of the year.</p>';
      })
    }
  };
  const COMING_CALCS = ['SIP', 'Lumpsum', 'CAGR', 'Investment Return'];

  /* ---------- diagrams ---------- */
  function pickList(el, items, render) {
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-pick]');
      if (!b) return;
      $$('[data-pick]', el).forEach(x => x.classList.toggle('active', x === b));
      render(items[+b.dataset.pick]);
    });
    const first = $('[data-pick]', el);
    if (first) { first.classList.add('active'); render(items[0]); }
  }

  const DIAGRAMS = {
    'ownership-groups': el => {
      const items = [
        ['Promoter family', 550000, '#0f7b5f', 'The Patel family started Godavari Textiles. With 55% of the shares, the family can usually decide ordinary votes.'],
        ['Indian institutions', 200000, '#3667cf', 'Indian mutual funds and insurance companies hold these shares for their investors and policyholders. They can vote at shareholder meetings.'],
        ['Foreign investors', 100000, '#8a4fbf', 'Foreign portfolio investors are based outside India. They own the same class of shares and receive the same dividend per share.'],
        ['Individuals and others', 150000, '#c0562b', 'Many individual investors and other shareholders share this group. Asha is one of them, with 2,000 shares. Together they are minority shareholders.']
      ];
      el.innerHTML = '<div class="dg-tree"><div class="dg-root"><b>Who owns Godavari Textiles?</b><small>10,00,000 shares in all</small></div>' +
        '<div style="display:flex;height:30px;border-radius:8px;overflow:hidden;margin:1rem 0;color:#fff;font-size:.8rem;font-weight:600" role="img" aria-label="Promoter family 55%, Indian institutions 20%, foreign investors 10%, individuals and others 15%">' +
        items.map(it => '<div style="width:' + (it[1] / 10000) + '%;background:' + it[2] + ';display:flex;align-items:center;justify-content:center">' + (it[1] / 10000) + '%</div>').join('') + '</div>' +
        '<div class="dg-branches">' + items.map((it, i) => '<button type="button" class="dg-node" data-pick="' + i + '"><b><span aria-hidden="true" style="display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;background:' + it[2] + '"></span>' + it[0] + '</b><span>' + it[1].toLocaleString('en-IN') + ' shares</span></button>').join('') + '</div>' +
        '<div class="dg-detail" aria-live="polite"></div><p class="dg-stem"></p><div class="dg-root"><b>Board of directors</b><small>elected mainly by shareholders; oversees</small></div><div class="dg-stem"></div><div class="dg-root"><b>Management</b><small>runs the daily business</small></div>' +
        '<p class="dg-hint">Tap an owner group. Imaginary company; example dividend of ₹8 per share.</p></div>';
      pickList(el, items, it => {
        $('.dg-detail', el).innerHTML = '<b>' + it[0] + '</b><p>' + it[3] + '</p><p style="margin-top:.6rem"><b>Ownership:</b> ' + it[1].toLocaleString('en-IN') + ' ÷ 10,00,000 × 100 = ' + (it[1] / 10000) +
          '%<br><b>Dividend:</b> ' + it[1].toLocaleString('en-IN') + ' × ₹8 = ' + inr(it[1] * 8) + '</p>';
      });
    },

    'nse-bse-compare': el => {
      const items = [
        { name: 'Buy 10 shares', sub: 'Compare purchase costs', text: 'Both exchanges have enough shares at the best ask price. The lower total cost decides which exchange is cheaper for this purchase.', a: ['NSE', 10 * 500 + 30, '10 × ₹500 + ₹30 charges'], b: ['BSE', 10 * 502 + 20, '10 × ₹502 + ₹20 charges'], sell: false },
        { name: 'Buy 100 shares', sub: 'Check available quantity', text: 'NSE offers only 20 shares at ₹500; the other 80 cost ₹506 each. BSE offers all 100 at ₹502. The whole order costs less on BSE.', a: ['NSE', 20 * 500 + 80 * 506 + 100, '20 × ₹500 + 80 × ₹506 + ₹100 charges'], b: ['BSE', 100 * 502 + 100, '100 × ₹502 + ₹100 charges'], sell: false },
        { name: 'Sell 50 shares', sub: 'Compare bids', text: 'When selling, I compare the bids. Buyers offer ₹498 on NSE and ₹499 on BSE. The exchange that gives me more money after charges is better for this sale.', a: ['NSE', 50 * 498 - 50, '50 × ₹498 − ₹50 charges'], b: ['BSE', 50 * 499 - 50, '50 × ₹499 − ₹50 charges'], sell: true },
        { name: 'Buy on NSE, sell later', sub: 'Same shares on both', text: 'I buy 20 shares on NSE at ₹500. Later, the best bid is higher on BSE at ₹520, and I sell the same shares there. Charges are ₹40 for each trade.', a: ['Paid on NSE', 20 * 500 + 40, '20 × ₹500 + ₹40 charges'], b: ['Received from BSE', 20 * 520 - 40, '20 × ₹520 − ₹40 charges'], cross: true }
      ];
      el.innerHTML = '<div class="dg-tree"><div class="dg-root"><b>One company, two exchanges</b><small>same shares, same ISIN, same ownership rights</small></div><div class="dg-stem"></div>' +
        '<div class="dg-branches">' + items.map((it, i) => '<button type="button" class="dg-node" data-pick="' + i + '"><b>' + it.name + '</b><span>' + it.sub + '</span></button>').join('') + '</div>' +
        '<div class="dg-detail" aria-live="polite"></div><p class="dg-hint">Tap a situation. Example prices and charges only.</p></div>';
      pickList(el, items, it => {
        const max = Math.max(it.a[1], it.b[1]);
        const row = (r, c) => '<div style="margin:.6rem 0"><b>' + r[0] + ': ' + inr(r[1]) + '</b><div>' + r[2] + '</div><div style="height:14px;border-radius:6px;background:' + c + ';width:' + (r[1] / max * 100) + '%;transition:width .4s"></div></div>';
        let result;
        if (it.cross) result = '<b>Gain after charges:</b> ' + inr(it.b[1]) + ' − ' + inr(it.a[1]) + ' = ' + inr(it.b[1] - it.a[1]);
        else {
          const aBetter = it.sell ? it.a[1] > it.b[1] : it.a[1] < it.b[1];
          result = '<b>Result:</b> ' + (aBetter ? 'NSE' : 'BSE') + ' is better by ' + inr(Math.abs(it.a[1] - it.b[1])) + (it.sell ? ', because the seller receives more.' : ', because the buyer pays less.');
        }
        $('.dg-detail', el).innerHTML = '<b>' + it.name + '</b><p>' + it.text + '</p>' + row(it.a, '#0f7b5f') + row(it.b, '#3667cf') + '<p>' + result + '</p>';
      });
    },

    'nifty-weights': el => {
      const base = [['A: Bank', 600, '#0f7b5f'], ['B: Technology', 300, '#3667cf'], ['C: Energy', 300, '#c0562b']];
      const items = [
        ['Start', 'Index at 1,000', [0, 0, 0], 'The three imaginary companies have a total free-float value of ₹1,200 crore. A starts with half of the index weight.'],
        ['A rises, B falls', 'The lesson example', [10, -4, 0], 'A rises 10% and B falls 4%. Because A has the largest weight, the index rises 4%.'],
        ['Large company falls', 'A falls 10%', [-10, 4, 4], 'Two of the three companies rise, but the fall in the heavily weighted A pulls the whole index down.'],
        ['Only C rises', 'C rises 20%', [0, 0, 20], 'C is the largest company by full market value, but only a small part of its shares is free float. Its 20% rise adds 5% to the index.'],
        ['All fall', 'Each falls 10%', [-10, -10, -10], 'All three companies fall by 10%, so the index also falls by 10%. Holding several companies does not prevent a market-wide fall.']
      ];
      el.innerHTML = '<div class="dg-tree"><div class="dg-root"><b>A small weighted index</b><small>three companies instead of fifty</small></div><div class="dg-stem"></div>' +
        '<div class="dg-branches">' + items.map((it, i) => '<button type="button" class="dg-node" data-pick="' + i + '"><b>' + it[0] + '</b><span>' + it[1] + '</span></button>').join('') + '</div>' +
        '<div class="dg-detail" aria-live="polite"></div><p class="dg-hint">Tap a situation. Each starts from the original index. Example figures only.</p></div>';
      const num = n => (Math.round(n * 100) / 100).toLocaleString('en-IN');
      const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n));
      pickList(el, items, it => {
        const ch = it[2];
        const vals = base.map((b, i) => b[1] * (1 + ch[i] / 100));
        const total = vals.reduce((s, v) => s + v, 0);
        const idx = total / 1200 * 1000;
        $('.dg-detail', el).innerHTML = '<b>' + it[0] + '</b><p>' + it[3] + '</p>' +
          base.map((b, i) => '<div style="margin:.6rem 0"><b>' + b[0] + '</b>: ' + signed(ch[i]) + '% · contribution ' + num(b[1] / 1200 * 100) + '% × ' + (ch[i] < 0 ? '(' + signed(ch[i]) + '%)' : signed(ch[i]) + '%') + ' = ' + signed(b[1] / 1200 * ch[i]) + '%' +
            '<div style="height:14px;border-radius:6px;background:' + b[2] + ';width:' + (vals[i] / 720 * 100) + '%;transition:width .4s"></div><small>Free-float value: ₹' + num(vals[i]) + ' crore · weight now ' + num(vals[i] / total * 100) + '%</small><div style="height:10px"></div></div>').join('') +
          '<p><b>Index:</b> ₹' + num(total) + ' crore ÷ ₹1,200 crore × 1,000 = <b>' + num(idx) + '</b> (' + signed(idx / 10 - 100) + '%)</p>';
      });
    },

    'stock-trade-journey': el => {
      const items = [
        ['Company issues shares', 'Primary market', 'Kaveri Foods issues 1,00,000 new shares at ₹100 each. Investors pay ₹1,00,00,000 in total, and this money goes to the company. Meena receives 20 shares for ₹2,000.', 'Kaveri Foods', 'Investors → company', '1,00,000 new shares are created'],
        ['Placing an order', 'Arjun and his broker', 'A year later, Arjun uses his trading account to send an order through his SEBI-registered broker: buy 20 shares of Kaveri Foods at up to ₹120 each. Meena has placed an order to sell her 20 shares.', 'Nobody yet', 'No money moves', 'No shares move'],
        ['Exchange matches', 'NSE or BSE', 'The exchange finds that Arjun\'s buy order and Meena\'s sell order can match at ₹120. A trade is agreed: 20 × ₹120 = ₹2,400.', 'Nobody yet', 'Trade agreed, not yet settled', '20 shares agreed for sale'],
        ['Clearing', 'Clearing corporation', 'The clearing corporation stands between the two sides. It makes sure the buyer\'s side pays and the seller\'s side delivers, so Arjun and Meena do not need to know each other.', 'Nobody yet', 'Settlement is arranged', 'Settlement is arranged'],
        ['Settlement', 'Demat and bank accounts', 'Arjun pays ₹2,400 before charges, and the money reaches Meena through her broker. Meena\'s 20 demat shares move to Arjun\'s demat account. Kaveri Foods receives nothing from this second sale.', 'Meena', 'Arjun → Meena: ₹2,400', 'Meena → Arjun: 20 existing shares']
      ];
      el.innerHTML = '<div class="dg-tree"><div class="dg-root"><b>The journey of a share</b><small>from a new issue to a later sale</small></div><div class="dg-stem"></div>' +
        '<div class="dg-branches">' + items.map((it, i) => '<button type="button" class="dg-node" data-pick="' + i + '"><b>' + (i + 1) + '. ' + it[0] + '</b><span>' + it[1] + '</span></button>').join('') + '</div>' +
        '<div class="dg-detail" aria-live="polite"></div><p class="dg-hint">Tap each step. Imaginary company and example prices; charges are left out.</p></div>';
      pickList(el, items, it => {
        $('.dg-detail', el).innerHTML = '<b>' + it[0] + '</b><p>' + it[2] + '</p><p><b>Receives the money:</b> ' + it[3] + '<br><b>Money:</b> ' + it[4] + '<br><b>Shares:</b> ' + it[5] + '</p>';
      });
    },

    'share-issue-choices': el => {
      const items = [
        { name: 'New shares at ₹100', sub: '20,000 new shares', founders: 80000, total: 100000, money: 2000000, text: 'The bakery creates 20,000 new shares and sells them at ₹100 each. It receives ₹20,00,000, with no fixed interest or repayment date.' },
        { name: 'New shares at ₹25', sub: '80,000 new shares', founders: 80000, total: 160000, money: 2000000, text: 'Suppose investors will pay only ₹25 per share. The bakery needs to create 80,000 shares to raise the same ₹20,00,000. A lower issue price means giving away more ownership.' },
        { name: 'Take a loan', sub: 'Borrow ₹20,00,000', founders: 80000, total: 80000, money: 2000000, text: 'The bakery borrows ₹20,00,000. The founders keep 100% ownership, but at an example interest rate of 10% the bakery owes ₹2,00,000 interest in a year and must repay the loan.' },
        { name: 'Founders sell shares', sub: '20,000 existing shares', founders: 60000, total: 80000, money: 0, text: 'The founders sell 20,000 of their own 80,000 shares to investors at ₹100 each. The founders receive ₹20,00,000 personally. The bakery receives nothing, and the total number of shares stays the same.' }
      ];
      el.innerHTML = '<div class="dg-tree"><div class="dg-root"><b>Sahyadri Bakes</b><small>the founders start with all 80,000 shares</small></div><div class="dg-stem"></div>' +
        '<div class="dg-branches">' + items.map((it, i) => '<button type="button" class="dg-node" data-pick="' + i + '"><b>' + it.name + '</b><span>' + it.sub + '</span></button>').join('') + '</div>' +
        '<div class="dg-detail" aria-live="polite"></div><p class="dg-hint">Tap an option. Example numbers only.</p></div>';
      pickList(el, items, it => {
        const others = it.total - it.founders;
        const fp = it.founders / it.total * 100, op = others / it.total * 100;
        $('.dg-detail', el).innerHTML = '<b>' + it.name + '</b><p>' + it.text + '</p>' +
          '<div style="display:flex;height:28px;border-radius:8px;overflow:hidden;margin:.8rem 0 .5rem;color:#fff;font-size:.8rem;font-weight:600" role="img" aria-label="Founders ' + fp + '%, other investors ' + op + '%">' +
          '<div style="width:' + fp + '%;background:#0f7b5f;display:flex;align-items:center;justify-content:center;transition:width .4s">' + fp + '%</div>' +
          (op > 0 ? '<div style="width:' + op + '%;background:#3667cf;display:flex;align-items:center;justify-content:center;transition:width .4s">' + op + '%</div>' : '') + '</div>' +
          '<p><b>Founders (green):</b> ' + it.founders.toLocaleString('en-IN') + ' shares (' + fp + '%)<br><b>Other investors (blue):</b> ' + others.toLocaleString('en-IN') + ' shares (' + op + '%)</p>' +
          '<p><b>Total shares:</b> ' + it.total.toLocaleString('en-IN') + ' · <b>Money received by the bakery:</b> ' + inr(it.money) + '</p>';
      });
    },

    'share-pieces': el => {
      const items = [
        ['Start', '10 shares in all', 10, 2, 1000, 10, 'An imaginary company has 10 equal shares. I own 2 of them, shown in green. Each share has a market price of ₹1,000.'],
        ['Share split', 'Each share becomes 2', 20, 4, 500, 5, 'Every share is split into 2. I now own 4 out of 20 shares. Each share is worth half as much, so my total value and ownership stay the same.'],
        ['Bonus issue', 'Start again: 1 extra for 1', 20, 4, 500, 10, 'Starting again from the original 10 shares, the company gives one bonus share for every share held. I own 4 out of 20. The face value stays ₹10, while the market price adjusts downwards.'],
        ['Price rises', 'Original shares at ₹1,200', 10, 2, 1200, 10, 'Starting again from the original 10 shares, the market price rises to ₹1,200. My holding gains ₹400 in value. This gain is unrealised until I sell.'],
        ['Price falls', 'Original shares at ₹700', 10, 2, 700, 10, 'Starting again from the original 10 shares, the market price falls to ₹700. My ownership percentage is unchanged, but my holding is worth ₹600 less.'],
        ['New shares issued', '5 more shares to others', 15, 2, 1000, 10, 'Starting again from the original 10 shares, the company issues 5 new shares to other investors at ₹1,000. The company receives ₹5,000. I still own 2 shares, but now out of 15, so my ownership falls. For simplicity, the price is shown unchanged.']
      ];
      el.innerHTML = '<div class="dg-tree"><div class="dg-root"><b>One company, divided into shares</b><small>green pieces are mine</small></div><div class="dg-stem"></div>' +
        '<div class="dg-branches">' + items.map((it, i) => '<button type="button" class="dg-node" data-pick="' + i + '"><b>' + it[0] + '</b><span>' + it[1] + '</span></button>').join('') + '</div>' +
        '<div class="share-grid" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:1rem" aria-hidden="true"></div>' +
        '<div class="dg-detail" aria-live="polite"></div><p class="dg-hint">Tap a situation. Each one starts from the original company. Example numbers only.</p></div>';
      pickList(el, items, it => {
        const total = Number(it[2]), mine = Number(it[3]), price = Number(it[4]), face = Number(it[5]);
        $('.share-grid', el).innerHTML = Array.from({ length: total }, (_, i) =>
          '<div style="padding:.45rem 0;border-radius:6px;font-size:.8rem;background:' + (i < mine ? '#0f7b5f' : 'var(--surface-2)') + ';color:' + (i < mine ? '#fff' : 'inherit') + ';border:1px solid var(--line)">' + (i < mine ? 'Mine' : (i + 1)) + '</div>').join('');
        const pctOwn = (mine / total * 100);
        $('.dg-detail', el).innerHTML = '<b>' + it[0] + '</b><p>' + it[6] + '</p><p style="margin-top:.6rem"><b>My shares:</b> ' + mine + ' of ' + total +
          ' · <b>Ownership:</b> ' + (Math.round(pctOwn * 100) / 100) + '%<br><b>Market price:</b> ' + inr(price) +
          ' · <b>Face value:</b> ' + inr(face) + ' · <b>My holding:</b> ' + mine + ' × ' + inr(price) + ' = ' + inr(mine * price) + '</p>';
      });
    },

    'independence-crossover': el => {
      const def = { start: 1000000, saving: 360000, exp: 30000 };
      const saved = Object.assign({}, def, S.calc['independence-crossover'] || {});
      const fields = [
        ['start', 'Investments at the start'],
        ['saving', 'Saving in the first year'],
        ['exp', 'Monthly expenses today']
      ];
      el.innerHTML = '<div class="dg-controls three">' + fields.map(f =>
        '<label class="field"><span>' + f[1] + '</span><div class="input-wrap"><i>₹</i><input type="number" min="0" max="1000000000" step="1000" name="' + f[0] + '" value="' + Number(saved[f[0]] || 0) + '"></div></label>'
      ).join('') + '</div>' +
        '<div class="dg-out" aria-live="polite"></div>' +
        '<p class="dg-hint">Example only: investments grow 10% a year, expenses and yearly saving rise 5% a year, and the amount available is 4% a year of investments, divided by 12. Saving is added at the end of each year. Taxes and costs are left out. Returns are not guaranteed.</p>';
      const run = () => {
        const v = {};
        fields.forEach(f => { v[f[0]] = Math.min(1000000000, Math.max(0, num($('[name=' + f[0] + ']', el).value))); });
        S.calc['independence-crossover'] = v;
        save();
        const years = [], income = [], expenses = [], corpus = [];
        let c = v.start, cross = null;
        for (let y = 0; y <= 30; y++) {
          const inc = c * 0.04 / 12;
          const ex = v.exp * Math.pow(1.05, y);
          years.push(y); corpus.push(c); income.push(inc); expenses.push(ex);
          if (cross === null && (inc > 0 || ex === 0) && inc + 1e-6 >= ex) cross = y;
          c = c * 1.10 + v.saving * Math.pow(1.05, y);
        }
        let result;
        if (v.start === 0 && v.saving === 0 && v.exp === 0) { $('.dg-out', el).innerHTML = '<p class="muted">Enter amounts to begin.</p>'; return; }
        else if (cross === 0) result = 'The example investments already cover expenses at the start.';
        else if (cross !== null) result = 'Crossover: <b>end of year ' + cross + '</b>. Investments could provide ' + inr(income[cross]) + ' a month, and expenses would be ' + inr(expenses[cross]) + ' a month.';
        else result = 'No crossover within 30 years with these example amounts.';
        const coverage = v.exp > 0 ? (income[0] / v.exp * 100).toFixed(1) + '%' : '—';
        const rows = years.map(y => '<tr><td>' + y + '</td><td>' + inr(corpus[y]) + '</td><td>' + inr(income[y]) + '</td><td>' + inr(expenses[y]) + '</td></tr>').join('');
        $('.dg-out', el).innerHTML =
          '<div class="stat-row">' + statBox('Today\'s expenses covered', coverage) +
          statBox('Target in today\'s prices', inr(v.exp * 12 / 0.04)) +
          statBox('Crossover', cross === null ? 'Not in 30 years' : (cross === 0 ? 'At the start' : 'Year ' + cross), 'accent') + '</div>' +
          lineChart([
            { name: 'Monthly amount from investments', color: 'var(--c1)', data: income },
            { name: 'Monthly expenses', color: 'var(--c4)', data: expenses }
          ], years.map(y => 'Yr ' + y), { label: 'Monthly amount from investments compared with monthly expenses' }) +
          '<div class="formula-mini">' + result + '</div>' +
          '<details class="yearly"><summary>Year-by-year table</summary><div class="table-wrap"><table><thead><tr><th>Year</th><th>Investments</th><th>Monthly amount from investments</th><th>Monthly expenses</th></tr></thead><tbody>' + rows + '</tbody></table></div></details>';
      };
      el.addEventListener('input', run);
      run();
    },

    'fire-savings-rate': el => {
      const def = { income: 100000, exp: 60000, start: 0 };
      const saved = Object.assign({}, def, S.calc['fire-savings-rate'] || {});
      const fields = [
        ['income', 'Monthly in-hand income'],
        ['exp', 'Monthly expenses'],
        ['start', 'Investments I already have']
      ];
      el.innerHTML = '<div class="dg-controls three">' + fields.map(f =>
        '<label class="field"><span>' + f[1] + '</span><div class="input-wrap"><i>₹</i><input type="number" min="0" max="1000000000" step="1000" name="' + f[0] + '" value="' + Number(saved[f[0]] || 0) + '"></div></label>'
      ).join('') + '</div>' +
        '<div class="dg-out" aria-live="polite"></div>' +
        '<p class="dg-hint">Example only, in today\'s prices: investments grow 5% a year after inflation, saving is added at the end of each year, and the target is 25 times yearly expenses (an example 4% withdrawal rate). Taxes and costs are left out. Returns are not guaranteed.</p>';
      const yearsTo = (start, saving, target) => {
        let c = start, n = 0;
        while (c + 1e-6 < target && n < 60) { c = c * 1.05 + saving; n++; }
        return c + 1e-6 >= target ? n : null;
      };
      const run = () => {
        const v = {};
        fields.forEach(f => { v[f[0]] = Math.min(1000000000, Math.max(0, num($('[name=' + f[0] + ']', el).value))); });
        S.calc['fire-savings-rate'] = v;
        save();
        if (v.income <= 0) { $('.dg-out', el).innerHTML = '<p class="muted">Enter a monthly income to begin.</p>'; return; }
        const saving = Math.max(0, v.income - v.exp) * 12;
        const rate = saving / (v.income * 12) * 100;
        const target = v.exp * 12 * 25;
        const n = yearsTo(v.start, saving, target);
        const rates = [10, 20, 30, 40, 50, 60, 70, 80];
        const ys = rates.map(r => yearsTo(0, v.income * 12 * r / 100, v.income * 12 * (100 - r) / 100 * 25) || 60);
        let msg;
        if (n === 0) msg = 'The investments already reach the example target.';
        else if (n !== null) msg = 'Saving ' + inr(saving) + ' a year, the example target of ' + inr(target) + ' is reached in about <b>' + n + ' years</b>.';
        else if (saving === 0) msg = 'Expenses use up all the income, so nothing is being saved. The target cannot be reached this way.';
        else msg = 'The example target is not reached within 60 years.';
        $('.dg-out', el).innerHTML =
          '<div class="stat-row">' + statBox('Savings rate', rate.toFixed(1) + '%') +
          statBox('Example target', inr(target)) +
          statBox('Years to target', n === null ? 'Over 60' : (n === 0 ? 'Already there' : n + ' years'), 'accent') + '</div>' +
          '<div class="formula-mini">' + msg + '</div>' +
          lineChart([{ name: 'Years to reach the target, starting from zero', color: 'var(--c1)', data: ys }], rates.map(r => r + '%'), { label: 'Years needed at different savings rates', fmt: x => Math.round(x) + ' yrs' }) +
          '<p class="dg-hint">The chart starts from zero investments for every savings rate. The years depend on the savings rate, not on the size of the income.</p>';
      };
      el.addEventListener('input', run);
      run();
    },

    'life-stages': el => {
      const items = [
        ['Starting out', 'Study and first job', 'Build the habits: a budget, an emergency fund, health insurance, and no costly debt. Learn how salary, tax and PF work. Start saving even a small amount every month.', 'Spending the whole first salary, buying gadgets on EMI, or ignoring health cover because I feel young.'],
        ['Early career', 'Single, earning', 'Raise the savings rate with every hike. Begin long-term investing for retirement. Keep the emergency fund full. Support parents if needed, with a clear monthly amount.', 'Letting lifestyle grow as fast as income, and mixing up money for different goals.'],
        ['Partnership', 'Marriage or living together', 'Talk openly about income, debts and goals. Decide how shared costs are split. Update nominees. Review health cover for both partners.', 'Hiding loans from each other, or spending heavily on a wedding with borrowed money.'],
        ['Young family', 'Children at home', 'Term life insurance if someone depends on my income. Health cover for the whole family. Separate goals for children\'s education. A will.', 'Using retirement savings for every child expense, or being under-insured.'],
        ['Mid-career', 'Peak earning and peak costs', 'Pay down the home loan where it makes sense, keep investing for retirement, and plan for children\'s higher studies and parents\' health. Review insurance and nominees.', 'Stopping retirement saving to pay for everything else, or taking big risks to catch up.'],
        ['Before retirement', 'The last 5 to 10 working years', 'Work out the expenses I will have after work. Slowly reduce risk in money needed soon. Clear loans. Check pension, EPF, PPF and NPS rules and dates. Plan health cover for later years.', 'Moving into risky investments late, or retiring with a large loan still running.'],
        ['Retirement', 'Living on savings and pension', 'Keep a few years of expenses in safer, easy-to-reach places, and let the rest stay invested for later years. Withdraw at a steady rate. Keep the will and nominees updated.', 'Withdrawing too much in the early years, falling for "high return" schemes, or lending savings without a plan.']
      ];
      el.innerHTML = '<div class="dg-tree"><div class="dg-root"><b>My money through life</b><small>the goals change, the basics stay</small></div><div class="dg-stem"></div>' +
        '<div class="dg-branches">' + items.map((it, i) => '<button type="button" class="dg-node" data-pick="' + i + '"><b>' + (i + 1) + '. ' + it[0] + '</b><span>' + it[1] + '</span></button>').join('') + '</div>' +
        '<div class="dg-detail" aria-live="polite"></div><p class="dg-hint">Tap a stage. Ages differ for everyone, so the stages matter more than the exact age.</p></div>';
      pickList(el, items, it => { $('.dg-detail', el).innerHTML = '<b>' + it[0] + ':</b> ' + it[2] + '<p><b>Watch out for:</b> ' + it[3] + '</p>'; });
    },

    'epf-split': el => {
      const saved = S.calc['epf-split'] || { wage: 20000 };
      el.innerHTML = '<div class="dg-controls"><label class="field"><span>Monthly wages used for PF (up to ₹20,000 in this illustration)</span><div class="input-wrap"><i>₹</i><input type="number" min="0" max="20000" step="1000" name="wage" value="' + Number(saved.wage || 0) + '"></div></label></div>' +
        '<div class="dg-out" aria-live="polite"></div>' +
        '<p class="dg-hint">As of 29 Dec 2026: standard 12% from employee and 12% from employer, with 8.33% of the employer share going to EPS. Assumes an EPS member. This illustration is limited to ₹20,000, below the ₹25,000 coverage ceiling. Insurance, government pension contribution and charges are left out.</p>';
      const run = () => {
        const wage = Math.min(20000, Math.max(0, num($('[name=wage]', el).value)));
        S.calc['epf-split'] = { wage };
        save();
        const emp = wage * 0.12, eps = wage * 0.0833, rest = emp - eps, epf = emp + rest;
        const ex = n => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
        $('.dg-out', el).innerHTML =
          '<div class="stat-row">' + statBox('Goes to EPF account', ex(epf), 'accent') + statBox('Goes to EPS pension', ex(eps)) + statBox('Total each month', ex(emp * 2)) + '</div>' +
          hbars([{ label: 'Employee → EPF', value: emp, color: 'var(--c1)' }, { label: 'Employer → EPF', value: rest, color: 'var(--c1)' }, { label: 'Employer → EPS', value: eps, color: 'var(--c4)' }]) +
          '<div class="formula-mini">Employee → EPF = ' + ex(wage) + ' × 12% = ' + ex(emp) + '<br>' +
          'Employer total = ' + ex(wage) + ' × 12% = ' + ex(emp) + '<br>' +
          'Employer → EPS = ' + ex(wage) + ' × 8.33% = ' + ex(eps) + '<br>' +
          'Employer → EPF = ' + ex(emp) + ' − ' + ex(eps) + ' = ' + ex(rest) + '<br>' +
          'EPF account = ' + ex(emp) + ' + ' + ex(rest) + ' = <b>' + ex(epf) + '</b></div>';
      };
      el.addEventListener('input', run);
      run();
    },

    'portfolio-rebalance': el => {
      const saved = S.calc['portfolio-rebalance'] || { e: 720000, d: 321000, g: 100000 };
      const assets = [['e', 'Equity', 0.6, 'var(--c1)'], ['d', 'Debt', 0.3, 'var(--c4)'], ['g', 'Gold', 0.1, 'var(--c2, #b8860b)']];
      el.innerHTML = '<div class="dg-controls three">' + assets.map(a => '<label class="field"><span>' + a[1] + ' today</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="10000" name="' + a[0] + '" value="' + Number(saved[a[0]] || 0) + '"></div></label>').join('') + '</div>' +
        '<div class="dg-out" aria-live="polite"></div>' +
        '<p class="dg-hint">Example portfolio and example target only: 60% equity, 30% debt and 10% gold. This is not a recommended mix. Taxes and charges are left out.</p>';
      const run = () => {
        const v = {};
        assets.forEach(a => { v[a[0]] = Math.max(0, num($('[name=' + a[0] + ']', el).value)); });
        S.calc['portfolio-rebalance'] = v;
        save();
        const total = v.e + v.d + v.g;
        if (total <= 0) { $('.dg-out', el).innerHTML = '<p class="muted">Enter at least one amount to begin.</p>'; return; }
        const bars = assets.map(a => '<div style="width:' + (v[a[0]] / total * 100) + '%;background:' + a[3] + '" title="' + a[1] + '"></div>').join('');
        const rows = assets.map(a => {
          const target = total * a[2], diff = target - v[a[0]];
          const move = Math.abs(diff) < 1 ? 'No change' : (diff > 0 ? 'Add ' + inr(diff) : 'Move out ' + inr(-diff));
          return '<tr><td>' + a[1] + '</td><td>' + (v[a[0]] / total * 100).toFixed(1) + '%</td><td>' + Math.round(a[2] * 100) + '%</td><td>' + inr(target) + '</td><td>' + move + '</td></tr>';
        }).join('');
        $('.dg-out', el).innerHTML =
          '<div style="display:flex;height:28px;border-radius:10px;overflow:hidden;margin:.6rem 0" role="img" aria-label="Current portfolio mix">' + bars + '</div>' +
          '<div class="stat-row">' + statBox('Total portfolio', inr(total), 'accent') + '</div>' +
          '<div class="table-wrap"><table><thead><tr><th>Asset</th><th>Now</th><th>Target</th><th>Target amount</th><th>Change</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
      };
      el.addEventListener('input', run);
      run();
    },
    'tax-year-plan': el => {
      const steps = [
        ['April', 'Estimate the year', 'List expected salary and other income, compare both regimes and tell my employer my choice.'],
        ['April to December', 'Save month by month', 'Make planned investments for real goals and file each proof as it arrives.'],
        ['January to March', 'Submit proofs', 'Give proofs to my employer and check TDS. Anything to count for this year must be paid by 31 March.'],
        ['By 31 July', 'File the return', 'Match TDS and other income with official records and file for the year that ended on 31 March.']
      ];
      el.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:.5rem">' +
        steps.map((s, i) => '<button type="button" class="btn" data-pick="' + i + '">' + (i + 1) + '. ' + s[0] + '</button>').join('') +
        '</div><div class="dg-out" aria-live="polite" style="margin-top:.8rem"></div>';
      const show = i => {
        el.querySelectorAll('[data-pick]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.pick === i)));
        $('.dg-out', el).innerHTML = '<p><b>' + steps[i][0] + ': ' + steps[i][1] + '</b><br>' + steps[i][2] + '</p>';
      };
      el.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) show(+b.dataset.pick); });
      show(0);
    },

    'regime-compare': el => {
      const saved = S.calc['regime-compare'] || { salary: 1575000, ded: 175000 };
      const field = (name, label, val) => '<label class="field"><span>' + label + '</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="5000" name="' + name + '" value="' + val + '"></div></label>';
      el.innerHTML = '<div class="dg-controls">' + field('salary', 'Yearly salary', saved.salary) + field('ded', 'Old regime deductions', saved.ded) + '</div>' +
        '<div class="dg-out" aria-live="polite"></div>' +
        '<p class="dg-hint">Tax year 2026-27, rates as of 27 December 2026. For a resident below 60 with salary income only, up to ₹50 lakh. Enter deductions other than the standard deduction, only those that really qualify. Surcharge and special-rate income are left out.</p>';
      const slabs = (income, bands) => {
        let low = 0, tax = 0;
        bands.forEach(([high, rate]) => { tax += Math.max(0, Math.min(income, high) - low) * rate / 100; low = high; });
        return tax;
      };
      const run = () => {
        const salary = Math.min(5000000, Math.max(0, num($('[name=salary]', el).value)));
        const ded = Math.max(0, num($('[name=ded]', el).value));
        S.calc['regime-compare'] = { salary, ded };
        save();
        const ni = Math.max(0, salary - 75000);
        const nt = slabs(ni, [[400000, 0], [800000, 5], [1200000, 10], [1600000, 15], [2000000, 20], [2400000, 25], [Infinity, 30]]);
        const newTax = (ni <= 1200000 ? Math.max(0, nt - 60000) : Math.min(nt, ni - 1200000)) * 1.04;
        const oi = Math.max(0, salary - 50000 - ded);
        const ot = slabs(oi, [[250000, 0], [500000, 5], [1000000, 20], [Infinity, 30]]);
        const oldTax = (oi <= 500000 ? Math.max(0, ot - 12500) : ot) * 1.04;
        const gap = Math.abs(oldTax - newTax);
        $('.dg-out', el).innerHTML = '<div class="stat-row">' + statBox('New regime tax', inr(newTax), 'accent') + statBox('Old regime tax', inr(oldTax), '') + '</div>' +
          '<p>' + (gap < 1 ? 'Both give the same tax.' : 'The <b>' + (newTax < oldTax ? 'new' : 'old') + ' regime</b> is lower by ' + inr(gap) + '.') + '</p>';
      };
      el.addEventListener('input', run);
      run();
    },

    'goal-planner': el => {
      const saved = S.calc['goal-planner'] || { cost: 300000, years: 3, infl: 6, rate: 6 };
      const field = (name, label, val) => '<label class="field"><span>' + label + '</span><div class="input-wrap"><input type="number" min="0" name="' + name + '" value="' + val + '"></div></label>';
      el.innerHTML = '<div class="dg-controls">' + field('cost', 'Cost today (₹)', saved.cost) + field('years', 'Years left', saved.years) +
        field('infl', 'Price rise a year (%)', saved.infl) + field('rate', 'Return on savings a year (%)', saved.rate) + '</div>' +
        '<div class="dg-out" aria-live="polite"></div>' +
        '<p class="dg-hint">Example rates only, not a forecast or a promise. Monthly saving at the end of each month; tax on returns is left out.</p>';
      const run = () => {
        const get = (name, max) => Math.min(max, Math.max(0, num($('[name=' + name + ']', el).value)));
        const cost = get('cost', 1e9), years = get('years', 40), infl = get('infl', 30), rate = get('rate', 30);
        S.calc['goal-planner'] = { cost, years, infl, rate };
        save();
        const months = Math.max(1, Math.round(years * 12));
        const future = cost * Math.pow(1 + infl / 100, months / 12);
        const r = rate / 1200;
        const monthly = r ? future * r / (Math.pow(1 + r, months) - 1) : future / months;
        $('.dg-out', el).innerHTML = '<div class="stat-row">' + statBox('Cost on the goal date', inr(future), '') + statBox('Save each month', inr(monthly), 'accent') + '</div>' +
          '<p class="small muted">Over ' + months + ' months.</p>';
      };
      el.addEventListener('input', run);
      run();
    },

    'new-regime-tax': el => {
      const saved = S.calc['new-regime-tax'] || { salary: 1575000 };
      el.innerHTML = '<div class="dg-controls"><label class="field"><span>Yearly salary</span><div class="input-wrap"><i>₹</i><input type="number" min="0" max="5000000" step="5000" name="salary" value="' + saved.salary + '"></div></label></div>' +
        '<div class="dg-out" aria-live="polite"></div>' +
        '<p class="dg-hint">New regime, tax year 2026-27, rates as of 26 December 2026. For a resident with salary income only, up to ₹50 lakh. It leaves out surcharge, special-rate income and other deductions.</p>';
      const run = () => {
        const salary = Math.min(5000000, Math.max(0, num($('[name=salary]', el).value)));
        S.calc['new-regime-tax'] = { salary };
        save();
        const std = Math.min(75000, salary);
        const income = salary - std;
        const bands = [[400000, 0], [800000, 5], [1200000, 10], [1600000, 15], [2000000, 20], [2400000, 25], [Infinity, 30]];
        let low = 0, slabTax = 0, rows = '';
        bands.forEach(([high, rate]) => {
          const part = Math.max(0, Math.min(income, high) - low);
          const tax = part * rate / 100;
          slabTax += tax;
          if (part > 0) rows += '<tr><td>' + inr(part) + ' at ' + rate + '%</td><td>' + inr(tax) + '</td></tr>';
          low = high;
        });
        const after = income <= 1200000 ? Math.max(0, slabTax - 60000) : Math.min(slabTax, income - 1200000);
        const relief = slabTax - after;
        const cess = after * 0.04;
        const total = after + cess;
        $('.dg-out', el).innerHTML =
          '<p class="small muted">Total income after standard deduction of ' + inr(std) + ': <b>' + inr(income) + '</b></p>' +
          '<div class="table-wrap"><table><thead><tr><th>Step</th><th>Amount</th></tr></thead><tbody>' + rows +
          (relief > 0 ? '<tr><td>Less ' + (income <= 1200000 ? 'rebate' : 'marginal relief') + '</td><td>−' + inr(relief) + '</td></tr>' : '') +
          '<tr><td>Cess at 4%</td><td>' + inr(cess) + '</td></tr>' +
          '</tbody></table></div>' +
          '<div class="stat-row" style="margin-top:1rem">' +
          statBox('Tax for the year', inr(total), 'accent') +
          statBox('Per month', inr(total / 12), '') +
          '</div>';
      };
      el.addEventListener('input', run);
      run();
    },

    'health-claim-split': el => {
      const saved = S.calc['health-claim-split'] || { bill: 200000, si: 500000, ded: 10000, copay: 10 };
      const money = (name, label, val) => '<label class="field"><span>' + label + '</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="1000" name="' + name + '" value="' + val + '"></div></label>';
      el.innerHTML = '<div class="dg-controls">' +
        money('bill', 'Hospital bill', saved.bill) +
        money('si', 'Sum insured', saved.si) +
        money('ded', 'Deductible', saved.ded) +
        '<label class="field"><span>Co-pay</span><div class="input-wrap"><input type="number" min="0" max="100" step="5" name="copay" value="' + saved.copay + '"><i>%</i></div></label>' +
        '</div><div class="dg-out" aria-live="polite"></div>' +
        '<p class="dg-hint">Example only. It assumes the deductible is taken off first and the co-pay applies to the rest. It leaves out room-rent limits and other sub-limits. Real policies can work differently.</p>';
      const run = () => {
        const bill = Math.max(0, num($('[name=bill]', el).value));
        const si = Math.max(0, num($('[name=si]', el).value));
        const ded = Math.max(0, num($('[name=ded]', el).value));
        const copay = Math.min(100, Math.max(0, num($('[name=copay]', el).value)));
        S.calc['health-claim-split'] = { bill, si, ded, copay };
        save();
        const eligible = Math.min(bill, si);
        const above = bill - eligible;
        const dedUsed = Math.min(ded, eligible);
        const afterDed = eligible - dedUsed;
        const copayAmt = afterDed * copay / 100;
        const insurer = afterDed - copayAmt;
        const me = bill - insurer;
        const pct = bill > 0 ? Math.round(insurer / bill * 100) : 0;
        $('.dg-out', el).innerHTML =
          '<div class="bar" title="Insurer pays ' + pct + '%" style="display:flex;height:26px;border-radius:6px;overflow:hidden;margin:.6rem 0">' +
            '<span style="width:' + pct + '%;background:var(--accent)"></span><span style="width:' + (100 - pct) + '%;background:var(--bad, #d97706);opacity:.7"></span></div>' +
          '<div class="small muted" style="margin-bottom:.6rem">Insurer pays ' + pct + '% of the bill · I pay ' + (bill > 0 ? 100 - pct : 0) + '%</div>' +
          '<div class="table-wrap"><table><thead><tr><th>Step</th><th>Amount</th></tr></thead><tbody>' +
          '<tr><td>Hospital bill</td><td>' + inr(bill) + '</td></tr>' +
          '<tr><td>Covered within sum insured</td><td>' + inr(eligible) + '</td></tr>' +
          (above > 0 ? '<tr><td>Above sum insured (paid by me)</td><td>' + inr(above) + '</td></tr>' : '') +
          '<tr><td>Less deductible</td><td>−' + inr(dedUsed) + '</td></tr>' +
          '<tr><td>Amount after deductible</td><td>' + inr(afterDed) + '</td></tr>' +
          '<tr><td>Less co-pay (' + copay + '%)</td><td>−' + inr(copayAmt) + '</td></tr>' +
          '</tbody></table></div>' +
          '<div class="stat-row" style="margin-top:1rem">' +
          statBox('Insurer pays', inr(insurer), 'accent') +
          statBox('I pay', inr(me), me > 0 ? 'bad' : '') +
          '</div>' +
          '<div class="formula-mini">Check: ' + inr(insurer) + ' + ' + inr(me) + ' = <b>' + inr(bill) + '</b></div>';
      };
      el.addEventListener('input', run);
      run();
    },

    'term-cover-need': el => {
      const saved = S.calc['term-cover-need'] || { exp: 600000, years: 20, loans: 2500000, goals: 2000000, savings: 1500000, cover: 500000 };
      const money = (name, label, val) => '<label class="field"><span>' + label + '</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="50000" name="' + name + '" value="' + val + '"></div></label>';
      el.innerHTML = '<div class="dg-controls three">' +
        money('exp', 'Family expenses per year', saved.exp) +
        '<label class="field"><span>Years of income to replace</span><div class="input-wrap"><input type="number" min="0" max="60" step="1" name="years" value="' + saved.years + '"></div></label>' +
        money('loans', 'Outstanding loans', saved.loans) +
        money('goals', 'Future goals', saved.goals) +
        money('savings', 'Existing savings and investments', saved.savings) +
        money('cover', 'Existing life cover', saved.cover) +
        '</div><div class="dg-out" aria-live="polite"></div>' +
        '<p class="dg-hint">A simple needs estimate. It ignores inflation and the returns a lump sum could earn.</p>';
      const run = () => {
        const v = {};
        ['exp', 'years', 'loans', 'goals', 'savings', 'cover'].forEach(k => { v[k] = Math.max(0, num($('[name=' + k + ']', el).value)); });
        S.calc['term-cover-need'] = v;
        save();
        const income = v.exp * v.years;
        const need = income + v.loans + v.goals;
        const have = v.savings + v.cover;
        const gap = Math.max(0, need - have);
        const rows = [
          ['Income replacement', inr(v.exp) + ' × ' + v.years + ' years', income],
          ['Outstanding loans', '', v.loans],
          ['Future goals', '', v.goals],
          ['Total needed', '', need],
          ['Less existing savings and investments', '', -v.savings],
          ['Less existing life cover', '', -v.cover]
        ];
        const maxV = Math.max(need, 1);
        const seg = (val, color, label) => val > 0 ? '<div title="' + label + ' ' + inr(val) + '" style="flex:' + val + ';background:' + color + ';height:24px"></div>' : '';
        $('.dg-out', el).innerHTML =
          '<div style="display:flex;border-radius:6px;overflow:hidden;margin:.6rem 0 .3rem;background:var(--line)">' +
            seg(Math.min(have, need), 'var(--good, #16a34a)', 'Already covered') + seg(gap, 'var(--accent)', 'Cover needed') +
            (need > maxV ? '' : '') + '</div>' +
          '<div class="small muted" style="margin-bottom:.6rem">Green: already covered by savings and existing cover · Blue: cover still needed</div>' +
          '<div class="table-wrap"><table><thead><tr><th>Item</th><th>Working</th><th>Amount</th></tr></thead><tbody>' +
          rows.map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + (r[2] < 0 ? '−' + inr(-r[2]) : inr(r[2])) + '</td></tr>').join('') +
          '</tbody></table></div>' +
          '<div class="stat-row" style="margin-top:1rem">' + statBox('Cover needed', inr(gap), 'accent') + statBox('Already covered', inr(have)) + '</div>' +
          (have > need ? '<p class="msg good">Savings and existing cover already meet this estimate, with ' + inr(have - need) + ' spare.</p>' : '');
      };
      el.addEventListener('input', run);
      run();
    },

    'motor-layers': el => {
      const items = [
        ['Section I: Third-party liability', 'Mandatory', 'Pays for injury, death or property damage my vehicle causes to other people. Required by Section 146 of the Motor Vehicles Act, 1988. It never pays for damage to my own vehicle.'],
        ['Section II: Occupants or pillion rider', 'Optional', 'Covers legal liability for accidental injury or death of occupants or a pillion rider, including employees of the insured. I choose it on the option form.'],
        ['Section III (i): Owner-driver PA', 'Mandatory', 'Personal accident cover for the owner-insured: a fixed benefit on death or certain permanent disabilities. It does not apply in some cases, such as when the owner has no valid driving licence or the vehicle belongs to a company.'],
        ['Section III (ii): PA for others', 'Optional', 'Personal accident cover for occupants, a pillion rider and any driver other than the owner-driver. It must be chosen separately.'],
        ['Section IV: Own damage', 'Optional', 'Pays for loss of or damage to my own vehicle, for example from an accident, fire, flood or theft, as per the policy. The claim is linked to the IDV.']
      ];
      el.innerHTML = '<div class="dg-controls three">' + items.map((x, k) => '<button type="button" class="btn" data-pick="' + k + '">' + x[0] + '</button>').join('') + '</div><div class="dg-out" aria-live="polite"></div><p class="dg-hint">Four-layer structure for private cars and two-wheelers, for policies issued from 15 December 2026 (IRDAI circular dated 2 November 2026).</p>';
      pickList(el, items, x => { $('.dg-out', el).innerHTML = '<p><b>' + x[1] + '.</b> ' + x[2] + '</p>'; });
    },

    'debt-check': el => {
      const items = [
        ['Home loan', 'Can help, if the EMI is comfortable', 'It buys an asset I can live in for years. It turns harmful when the EMI leaves no room for saving or emergencies.'],
        ['Education loan', 'Can help, if the course pays back', 'Check fees, completion and job outcomes before assuming a higher salary.'],
        ['Vehicle loan', 'Depends on use', 'Useful if the vehicle helps me earn or commute sensibly. A costlier model than needed is mostly a cost.'],
        ['Gadget on EMI', 'Usually harmful', 'The item loses value while I am still paying. Saving first is often cheaper.'],
        ['Unpaid card balance', 'Very harmful', 'It is among the costliest forms of borrowing. Clear it first.']
      ];
      el.innerHTML = '<div class="dg-controls three">' + items.map((x, k) => '<button type="button" class="btn" data-pick="' + k + '">' + x[0] + '</button>').join('') + '</div><div class="dg-out" aria-live="polite"></div>';
      pickList(el, items, x => { $('.dg-out', el).innerHTML = '<p><b>' + x[1] + '.</b> ' + x[2] + '</p>'; });
    },
    'payoff-order': el => {
      const saved = S.calc['payoff-order'] || { budget: 15000 };
      el.innerHTML = '<div class="dg-controls"><label class="field"><span>Monthly debt budget</span><div class="input-wrap"><i>₹</i><input type="number" name="budget" min="10000" step="500" value="' + saved.budget + '"></div></label></div><div class="dg-out" aria-live="polite"></div><p class="dg-hint">Uses the three example debts in this lesson. No new spending or fees.</p>';
      const sim = (method, budget) => {
        const d = [['Card', 60000, 42, 3000], ['Phone loan', 20000, 16, 1800], ['Personal loan', 150000, 14, 5200]].map(a => ({ name: a[0], bal: a[1], rate: a[2], min: a[3], done: 0 }));
        const order = d.slice().sort((a, b) => method === 'avalanche' ? b.rate - a.rate : a.bal - b.bal);
        let months = 0, interest = 0;
        while (d.some(x => x.bal > 0.5) && months < 600) {
          months++;
          let cash = budget;
          d.forEach(x => { const it = x.bal * x.rate / 1200; interest += it; x.bal += it; });
          d.forEach(x => { const p = Math.min(x.min, x.bal, cash); x.bal -= p; cash -= p; });
          order.forEach(x => { const p = Math.min(cash, x.bal); x.bal -= p; cash -= p; });
          d.forEach(x => { if (x.bal <= 0.5 && !x.done) x.done = months; });
        }
        return { months, interest, first: Math.min(...d.map(x => x.done || months)) };
      };
      const run = () => {
        const budget = num($('[name=budget]', el).value);
        S.calc['payoff-order'] = { budget };
        save();
        if (budget < 10000) { $('.dg-out', el).innerHTML = '<p class="msg warn">The minimums add up to ₹10,000, so the budget needs to be at least that.</p>'; return; }
        $('.dg-out', el).innerHTML = '<div class="table-wrap"><table><thead><tr><th>Method</th><th>First debt cleared</th><th>Debt free in</th><th>Total interest</th></tr></thead><tbody>' +
          [['Avalanche', 'avalanche'], ['Snowball', 'snowball']].map(m => { const r = sim(m[1], budget); return '<tr><td>' + m[0] + '</td><td>Month ' + r.first + '</td><td>' + r.months + ' months</td><td>' + inr(r.interest) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      };
      el.addEventListener('input', run);
      run();
    },
    'card-cycle': el => {
      el.innerHTML = '<div class="dg-controls"><label class="field"><span>Day I buy (bill made on the 5th, due on the 25th)</span><input type="range" name="day" min="1" max="30" value="6"></label></div><div class="dg-out" aria-live="polite"></div><p class="dg-hint">Example dates, using 30-day months to keep it simple.</p>';
      const run = () => {
        const d = +$('[name=day]', el).value;
        const toBill = d <= 5 ? 5 - d : 35 - d;
        $('.dg-out', el).innerHTML = '<div class="stat-row">' + statBox('Bought on day', d) + statBox('Days until bill', toBill) + statBox('Interest-free days', toBill + 20, 'accent') + '</div><p class="msg good">Free only if the total due is paid by the due date.</p>';
      };
      el.addEventListener('input', run);
      run();
    },

    'card-payoff': el => {
      el.innerHTML = '<div class="dg-controls three"><label class="field"><span>Card balance</span><div class="input-wrap"><i>₹</i><input type="number" name="bal" min="0" step="1000" value="30000"></div></label><label class="field"><span>Fixed payment each month</span><div class="input-wrap"><i>₹</i><input type="number" name="pay" min="0" step="500" value="3000"></div></label><label class="field"><span>Example interest per month</span><div class="input-wrap"><input type="number" name="rate" min="0" step="0.25" value="3.5"><i>%</i></div></label></div><div class="dg-out" aria-live="polite"></div><p class="dg-hint">No new spending, fees or GST.</p>';
      const run = () => {
        const start = Math.max(0, num($('[name=bal]', el).value));
        const pay = Math.max(0, num($('[name=pay]', el).value));
        const r = Math.max(0, num($('[name=rate]', el).value)) / 100;
        let bal = start, months = 0, interest = 0;
        while (bal > 0.005 && months < 600 && pay > bal * r) {
          const i = bal * r;
          interest += i;
          bal = Math.max(0, bal + i - pay);
          months++;
        }
        $('.dg-out', el).innerHTML = bal > 0.005
          ? '<p class="msg warn">At this payment the balance is not cleared in any reasonable time. The payment needs to be well above the monthly interest.</p>'
          : '<div class="stat-row">' + statBox('Months to clear', months) + statBox('Total interest', inr(Math.round(interest)), 'bad') + statBox('Total paid', inr(Math.round(start + interest)), 'accent') + '</div>';
      };
      el.addEventListener('input', run);
      run();
    },

    'score-factors': el => {
      const items = [
        ['Payment history', 'Do I pay on time?', 'Every EMI and card bill paid on time builds trust. Late or missed payments pull the score down.'],
        ['Utilisation', 'How much of my limit do I use?', 'Cards that are always near the limit suggest I depend heavily on borrowed money.'],
        ['Credit mix and age', 'What kind, and for how long?', 'A long history with a sensible mix of secured loans (like a home loan) and unsecured credit (like a card) generally helps.'],
        ['New enquiries', 'How often do I apply?', 'Many loan or card applications close together can look like a need for money.']
      ];
      el.innerHTML = '<div class="dg-tree"><div class="dg-root"><b>Credit score</b><small>built from my credit history</small></div><div class="dg-stem"></div><div class="dg-branches">' + items.map((it, i) => '<button type="button" class="dg-node" data-pick="' + i + '"><b>' + it[0] + '</b><span>' + it[1] + '</span></button>').join('') + '</div><div class="dg-detail" aria-live="polite"></div><p class="dg-hint">Tap a factor.</p></div>';
      pickList(el, items, it => { $('.dg-detail', el).innerHTML = '<b>' + it[0] + ':</b> ' + it[2]; });
    },

    'utilisation': el => {
      el.innerHTML = '<div class="dg-controls"><label class="field"><span>Total card limit</span><div class="input-wrap"><i>₹</i><input type="number" name="limit" min="1" step="10000" value="150000"></div></label><label class="field"><span>Amount used</span><div class="input-wrap"><i>₹</i><input type="number" name="used" min="0" step="5000" value="60000"></div></label></div><div class="dg-out" aria-live="polite"></div>';
      const run = () => {
        const limit = Math.max(1, num($('[name=limit]', el).value));
        const used = Math.max(0, num($('[name=used]', el).value));
        const u = used / limit * 100;
        $('.dg-out', el).innerHTML = '<div class="stat-row">' + statBox('Utilisation', u.toFixed(1) + '%', u > 30 ? 'bad' : 'accent') + statBox('30% of my limit', inr(Math.round(limit * 0.3))) + '</div><p class="msg ' + (u > 30 ? 'warn' : 'good') + '">' + (u > 30 ? 'Above the 30% rough guide.' : 'Within the 30% rough guide.') + '</p>';
      };
      el.addEventListener('input', run);
      run();
    },

    'finance-branches': el => {
      const items = [
        ['Personal finance', 'Me and my family', 'Getting a salary, paying rent, saving for a bike, buying health insurance, investing for retirement. Every money decision a person or a household makes.'],
        ['Corporate finance', 'Companies', 'A company like Tata Motors deciding whether to build a new plant, and whether to pay for it with a bank loan, with profits it already kept, or by selling new shares.'],
        ['Public finance', 'Governments', 'The government collecting taxes like GST and income tax, and spending on roads, railways, schools, hospitals and defence. Also borrowing when taxes are not enough.']
      ];
      el.innerHTML = `<div class="dg-tree"><div class="dg-root"><b>Finance</b><small>how money is earned, kept, grown, borrowed and spent</small></div><div class="dg-stem"></div>
        <div class="dg-branches">${items.map((it, i) => `<button type="button" class="dg-node" data-pick="${i}"><b>${it[0]}</b><span>${it[1]}</span></button>`).join('')}</div>
        <div class="dg-detail" aria-live="polite"></div><p class="dg-hint">Tap a branch to see an example.</p></div>`;
      pickList(el, items, it => { $('.dg-detail', el).innerHTML = `<b>${it[0]}:</b> ${it[2]}`; });
    },

    'barter-vs-money': el => {
      const views = {
        barter: [['Ramesh grows rice and needs shoes.', ''], ['He goes to Suresh, the cobbler.', ''], ['But Suresh does not want rice. He wants milk.', 'bad'], ['Ramesh has to find someone who has milk and wants rice. The trade may never happen.', 'bad']],
        money: [['Ramesh sells his rice to Geeta for ₹2,000.', 'good'], ['He walks to Suresh and pays ₹800 for shoes.', 'good'], ['Suresh uses the ₹800 to buy milk from Geeta.', 'good'], ['Everyone gets what they need. Money did the matching.', 'good']]
      };
      el.innerHTML = `<div class="dg-switch"><div class="seg" role="tablist"><button type="button" class="active" data-v="barter">Barter (no money)</button><button type="button" data-v="money">With money</button></div><ol class="dg-steps"></ol></div>`;
      const show = v => {
        $$('.seg button', el).forEach(b => b.classList.toggle('active', b.dataset.v === v));
        $('.dg-steps', el).innerHTML = views[v].map((s, i) => `<li class="${s[1]}" style="animation-delay:${i * 0.12}s"><span class="dg-num">${s[1] === 'bad' ? '✗' : s[1] === 'good' ? '✓' : i + 1}</span>${s[0]}</li>`).join('');
      };
      el.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) show(b.dataset.v); });
      show('barter');
    },

    'money-functions': el => {
      const items = [
        ['Medium of exchange', 'I give money and get things. No need to swap rice for shoes.', 'Paying ₹40 for a cup of tea by UPI.'],
        ['Unit of account', 'Everything gets a price in the same unit, so I can compare.', 'A phone at ₹15,000 and a bicycle at ₹7,500. I instantly know the phone costs twice as much.'],
        ['Store of value', 'I can keep money today and use it later.', 'Saving ₹2,000 this month to spend during Diwali.'],
        ['Standard of deferred payment', 'Money lets people agree on payments in the future.', 'Taking a loan today and paying it back as a fixed EMI every month.']
      ];
      el.innerHTML = `<div class="flip-grid">${items.map(it => `<button type="button" class="flip"><span class="flip-front"><b>${it[0]}</b><small>Tap to see what it means</small></span><span class="flip-back"><b>${it[0]}</b>${it[1]}<em>Example: ${it[2]}</em></span></button>`).join('')}</div>`;
      el.addEventListener('click', e => { const f = e.target.closest('.flip'); if (f) f.classList.toggle('flipped'); });
    },

    'value-over-time': el => {
      const saved = S.calc['value-over-time'] || { years: 10, rate: 6 };
      el.innerHTML = `<div class="dg-controls"><label class="field"><span>Years from now: <b class="yv">${saved.years}</b></span><input type="range" min="0" max="30" value="${saved.years}" name="years"></label>
        <label class="field"><span>Price rise per year (example)</span><div class="input-wrap"><input type="number" min="0" max="20" step="0.5" value="${saved.rate}" name="rate"><i>%</i></div></label></div><div class="dg-out" aria-live="polite"></div>`;
      const run = () => {
        const years = +$('[name=years]', el).value, rate = Math.max(0, num($('[name=rate]', el).value));
        S.calc['value-over-time'] = { years, rate };
        save();
        $('.yv', el).textContent = years;
        const f = Math.pow(1 + rate / 100, years);
        const ys = Array.from({ length: years + 1 }, (_, i) => i);
        $('.dg-out', el).innerHTML = `<div class="stat-row">${statBox('Things that cost ₹100 today will cost', inr(100 * f), 'accent')}${statBox('₹100 kept in a drawer will buy only', inr(100 / f) + ' of today’s things', 'bad')}</div>
          ${years > 0 ? lineChart([{ name: 'Price of a ₹100 basket', color: 'var(--c4)', data: ys.map(y => 100 * Math.pow(1 + rate / 100, y)) }, { name: 'What ₹100 can buy', color: 'var(--c1)', data: ys.map(y => 100 / Math.pow(1 + rate / 100, y)) }], ys.map(y => 'Yr ' + y), { fmt: v => '₹' + Math.round(v) }) : ''}
          <div class="formula-mini">Future price = ₹100 × (1 + ${rate}%)<sup>${years}</sup> = <b>${inr(100 * f)}</b><br>Buying power = ₹100 ÷ (1 + ${rate}%)<sup>${years}</sup> = <b>${inr(100 / f)}</b></div>`;
      };
      el.addEventListener('input', run);
      run();
    },

    'pf-pillars': el => {
      const items = [
        ['Earn', 'Bring money in.', 'Salary, a side business, freelancing, rent, interest. Growing skills is the biggest lever early in life.'],
        ['Spend', 'Spend on purpose.', 'Know where every rupee goes. Needs first, wants within a limit.'],
        ['Save', 'Keep some aside.', 'Save first, then spend the rest. Build an emergency fund before anything else.'],
        ['Invest', 'Make savings grow.', 'Put money in things that can grow faster than prices rise, like FDs, PPF, mutual funds or shares, each with its own risk.'],
        ['Protect', 'Guard against shocks.', 'Health insurance, term life insurance if someone depends on me, and an emergency fund. One hospital bill should not wipe out years of savings.'],
        ['Plan', 'Point it all at goals.', 'Decide what the money is for: a bike, a house, parents’ care, retirement. Then work backwards.']
      ];
      el.innerHTML = `<div class="pillars">${items.map((it, i) => `<button type="button" class="pillar" data-pick="${i}"><span class="pillar-n">${i + 1}</span><b>${it[0]}</b><small>${it[1]}</small></button>`).join('')}</div><div class="dg-detail" aria-live="polite"></div>`;
      pickList(el, items, it => { $('.dg-detail', el).innerHTML = `<b>${it[0]}:</b> ${it[2]}`; });
    },

    'money-flow': el => {
      const id = uid();
      const saved = S.calc['money-flow'] || { income: 60000, exp: 60, sav: 15 };
      el.innerHTML = `<div class="flow">
        <svg viewBox="0 0 520 300" class="flow-svg" role="img" aria-label="Income flowing into expenses, savings and investments">
          <defs>${['a', 'b', 'c'].map((k, i) => `<path id="fp-${id}-${k}" d="M170,150 C300,150 300,${50 + i * 100} 360,${50 + i * 100}"/>`).join('')}</defs>
          ${['a', 'b', 'c'].map((k, i) => `<use href="#fp-${id}-${k}" class="flow-pipe p${i}"/>`).join('')}
          <g class="flow-dots"></g>
          <rect x="20" y="110" width="150" height="80" rx="14" class="flow-box src"/><text x="95" y="143" text-anchor="middle" class="flow-t">Income</text><text x="95" y="167" text-anchor="middle" class="flow-v" data-o="inc"></text>
          ${['Expenses', 'Savings', 'Investments'].map((t, i) => `<rect x="360" y="${15 + i * 100}" width="145" height="70" rx="14" class="flow-box b${i}"/><text x="432" y="${44 + i * 100}" text-anchor="middle" class="flow-t">${t}</text><text x="432" y="${67 + i * 100}" text-anchor="middle" class="flow-v" data-o="${i}"></text>`).join('')}
        </svg>
        <div class="dg-controls three">
          <label class="field"><span>Monthly income</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="1000" name="income" value="${saved.income}"></div></label>
          <label class="field"><span>Spent: <b class="ev"></b>%</span><input type="range" min="0" max="100" name="exp" value="${saved.exp}"></label>
          <label class="field"><span>Kept as savings: <b class="sv"></b>%</span><input type="range" min="0" max="100" name="sav" value="${saved.sav}"></label>
        </div><p class="small muted flow-note"></p></div>`;
      const dots = $('.flow-dots', el);
      const run = () => {
        const income = Math.max(0, num($('[name=income]', el).value));
        let exp = +$('[name=exp]', el).value, sav = +$('[name=sav]', el).value;
        if (exp + sav > 100) { sav = 100 - exp; $('[name=sav]', el).value = sav; }
        const inv = 100 - exp - sav;
        S.calc['money-flow'] = { income, exp, sav };
        save();
        $('.ev', el).textContent = exp;
        $('.sv', el).textContent = sav;
        $('[data-o=inc]', el).textContent = inr(income);
        [exp, sav, inv].forEach((p, i) => { $('[data-o="' + i + '"]', el).textContent = inr(income * p / 100) + ' · ' + p + '%'; $('.flow-pipe.p' + i, el).style.strokeWidth = 2 + p / 4; });
        let html = '';
        ['a', 'b', 'c'].forEach((k, i) => {
          const p = [exp, sav, inv][i], count = Math.round(p / 12.5);
          for (let j = 0; j < count; j++) html += `<circle r="4" class="flow-dot d${i}"><animateMotion dur="2.4s" begin="${(j * 2.4 / Math.max(count, 1)).toFixed(2)}s" repeatCount="indefinite"><mpath href="#fp-${id}-${k}"/></animateMotion></circle>`;
        });
        dots.innerHTML = html;
        $('.flow-note', el).textContent = 'Investments get whatever is left: ' + inv + '%. Move the sliders to see the money take a different path.';
      };
      el.addEventListener('input', run);
      run();
    },

    'asset-sorter': el => {
      const items = [
        ['Money in my savings account', 'asset', 'It is money I own and can use any time.'],
        ['Home loan I am paying back', 'liability', 'It is money I owe the bank. Each EMI reduces it.'],
        ['Mutual fund units I hold', 'asset', 'I own them and can sell them for money.'],
        ['Credit card bill due this month', 'liability', 'It is money I owe and must pay soon.'],
        ['Gold jewellery at home', 'asset', 'It has value and can be sold, though selling may not be quick.'],
        ['₹5,000 a friend borrowed from me', 'asset', 'Someone owes it to me, so for me it is an asset (as long as they pay back).'],
        ['Education loan', 'liability', 'Money owed to the bank. It may be a useful loan, but it is still a liability.'],
        ['A fixed deposit', 'asset', 'Money I own that is locked for a time and earns interest.']
      ];
      let answers = {};
      const draw = () => {
        const done = Object.keys(answers).length, right = items.filter((it, i) => answers[i] === it[1]).length;
        el.innerHTML = `<div class="sorter"><p class="dg-hint">Is each one an asset or a liability for me? Tap to answer.</p>${items.map((it, i) => {
          const a = answers[i], ok = a === it[1];
          return `<div class="sort-row ${a ? (ok ? 'right' : 'wrong') : ''}"><span class="sort-item">${esc(it[0])}</span><div class="sort-btns"><button type="button" data-i="${i}" data-a="asset" ${a ? 'disabled' : ''} class="${a === 'asset' ? 'picked' : ''}">Asset</button><button type="button" data-i="${i}" data-a="liability" ${a ? 'disabled' : ''} class="${a === 'liability' ? 'picked' : ''}">Liability</button></div>${a ? `<p class="sort-why">${ok ? '✓ Right.' : '✗ It is a ' + it[1] + '.'} ${esc(it[2])}</p>` : ''}</div>`;
        }).join('')}
        ${done === items.length ? `<div class="quiz-result">I got <b>${right}/${items.length}</b> right. <button type="button" class="btn sm" data-reset>Try again</button></div>` : `<p class="small muted">${done}/${items.length} sorted</p>`}</div>`;
      };
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-a]');
        if (b) { answers[b.dataset.i] = b.dataset.a; draw(); }
        else if (e.target.closest('[data-reset]')) { answers = {}; draw(); }
      });
      draw();
    },

    'income-types': el => {
      const items = [
        ['Salary', 'From a job', 'Active', 'Salaries', 'Monthly pay from an employer, plus things like bonus and allowances. Example: ₹50,000 a month credited on the 1st.'],
        ['Business', 'From running a business', 'Active (mostly)', 'Profits and gains of business or profession', 'Profit from a shop, a factory or an online store. Example: a kirana shop sells goods worth ₹3,00,000 in a month, spends ₹2,60,000, and keeps ₹40,000 as profit.'],
        ['Profession / freelance', 'From skills, billed per job', 'Active', 'Profits and gains of business or profession', 'Fees earned by doctors, lawyers, designers, tutors and freelancers. Example: a freelance designer bills ₹15,000 for a logo project.'],
        ['Rent', 'From property I own', 'Passive (mostly)', 'Income from house property', 'Rent from a flat, a house or a shop I own. Example: a flat let out for ₹18,000 a month.'],
        ['Interest', 'From lending money', 'Passive', 'Income from other sources', 'Interest from a savings account, a fixed deposit or bonds. Example: ₹2,00,000 in an FD at an example rate of 7% earns ₹14,000 in a year.'],
        ['Dividends', 'From owning shares', 'Passive', 'Income from other sources', 'A part of a company’s profit paid to its shareholders. Example: 100 shares × ₹10 dividend per share = ₹1,000.'],
        ['Capital gains', 'From selling at a profit', 'Passive (one-time)', 'Capital gains', 'Profit when I sell something like shares, mutual fund units, gold or land for more than I paid. Example: bought units for ₹50,000, sold for ₹65,000, gain = ₹15,000.']
      ];
      el.innerHTML = `<div class="dg-tree"><div class="dg-root"><b>My income</b><small>every rupee that comes in, from any source</small></div><div class="dg-stem"></div>
        <div class="dg-branches">${items.map((it, i) => `<button type="button" class="dg-node" data-pick="${i}"><b>${it[0]}</b><span>${it[1]}</span></button>`).join('')}</div>
        <div class="dg-detail" aria-live="polite"></div><p class="dg-hint">Tap a source to see an example, whether it is active or passive, and which tax head it falls under.</p></div>`;
      pickList(el, items, it => { $('.dg-detail', el).innerHTML = `<b>${it[0]}:</b> ${it[4]}<p><b>Active or passive:</b> ${it[2]} · <b>Tax head:</b> ${it[3]}</p>`; });
    },

    'active-passive': el => {
      const saved = S.calc['active-passive'] || { corpus: 1000000, rate: 7, expenses: 30000 };
      el.innerHTML = `<div class="dg-controls three">
          <label class="field"><span>Money invested</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="10000" name="corpus" value="${saved.corpus}"></div></label>
          <label class="field"><span>Yearly income it pays (example rate)</span><div class="input-wrap"><input type="number" min="0" max="20" step="0.5" name="rate" value="${saved.rate}"><i>%</i></div></label>
          <label class="field"><span>My monthly expenses</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="1000" name="expenses" value="${saved.expenses}"></div></label>
        </div><div class="dg-out" aria-live="polite"></div>`;
      const run = () => {
        const corpus = Math.max(0, num($('[name=corpus]', el).value)), rate = Math.max(0, num($('[name=rate]', el).value)), expenses = Math.max(0, num($('[name=expenses]', el).value));
        S.calc['active-passive'] = { corpus, rate, expenses };
        save();
        const yearly = corpus * rate / 100, monthly = yearly / 12;
        const cover = expenses > 0 ? Math.min(100, Math.round(monthly / expenses * 100)) : 0;
        const needed = rate > 0 ? expenses * 12 / (rate / 100) : 0;
        $('.dg-out', el).innerHTML = `<div class="stat-row">${statBox('Passive income a year', inr(yearly), 'accent')}${statBox('Passive income a month', inr(monthly))}${statBox('Share of my expenses it covers', cover + '%')}</div>
          <div class="bar" role="img" aria-label="Share of expenses covered"><span style="width:${cover}%"></span></div>
          <div class="formula-mini">Yearly income = ${inr(corpus)} × ${rate}% = <b>${inr(yearly)}</b><br>Monthly = ${inr(yearly)} ÷ 12 = <b>${inr(monthly)}</b><br>${rate > 0 ? `To cover all ${inr(expenses)} a month at ${rate}%: ${inr(expenses * 12)} ÷ ${rate}% = <b>${inr(needed)}</b> invested` : 'Enter a rate above 0 to see how much would be needed.'}</div>
          <p class="small muted">The rate is only an example to show the maths. Real income from investments changes over time and is not guaranteed for most products.</p>`;
      };
      el.addEventListener('input', run);
      run();
    },

    'ctc-split': el => {
      const saved = S.calc['ctc-split'] || { ctc: 900000, variable: 10, basic: 40, hra: 50, grat: 4.8 };
      el.innerHTML = `<div class="dg-controls">
          <label class="field"><span>CTC per year</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="10000" name="ctc" value="${saved.ctc}"></div></label>
          <label class="field"><span>Variable pay: <b class="vv"></b>% of CTC</span><input type="range" min="0" max="30" name="variable" value="${saved.variable}"></label>
          <label class="field"><span>Basic: <b class="bv"></b>% of CTC</span><input type="range" min="20" max="60" name="basic" value="${saved.basic}"></label>
          <label class="field"><span>HRA: <b class="hv"></b>% of basic (company policy, example)</span><input type="range" min="0" max="60" step="5" name="hra" value="${saved.hra}"></label>
          <label class="field"><span>Gratuity provision (example % of basic)</span><div class="input-wrap"><input type="number" min="0" max="10" step="0.1" name="grat" value="${saved.grat}"><i>%</i></div></label>
        </div><div class="dg-out" aria-live="polite"></div>`;
      const run = () => {
        const ctc = Math.max(0, num($('[name=ctc]', el).value));
        const variable = +$('[name=variable]', el).value, basicP = +$('[name=basic]', el).value, hraP = +$('[name=hra]', el).value;
        const gratP = Math.max(0, num($('[name=grat]', el).value));
        S.calc['ctc-split'] = { ctc, variable, basic: basicP, hra: hraP, grat: gratP };
        save();
        $('.vv', el).textContent = variable; $('.bv', el).textContent = basicP; $('.hv', el).textContent = hraP;
        if (ctc <= 0) { $('.dg-out', el).innerHTML = '<p class="muted">Enter a CTC to begin.</p>'; return; }
        const vpay = ctc * variable / 100, fixed = ctc - vpay;
        const basic = ctc * basicP / 100, hra = basic * hraP / 100, pf = basic * 0.12, grat = basic * gratP / 100;
        const special = fixed - basic - hra - pf - grat;
        const rows = [['Basic salary', basic, 'var(--c1)'], ['HRA', hra, 'var(--c3)'], ['Special allowance', Math.max(special, 0), 'var(--c2)'], ['Employer PF (12% of basic)', pf, 'var(--c4)'], ['Gratuity provision', grat, 'var(--muted)'], ['Variable pay', vpay, 'var(--accent)']];
        const grossM = (basic + hra + Math.max(special, 0)) / 12, empPfM = pf / 12;
        $('.dg-out', el).innerHTML = (special < 0 ? `<p class="msg bad">These percentages add up to more than the fixed pay. Lower the basic or HRA share.</p>` : '') +
          donut(rows.map(r => ({ label: r[0], value: r[1], color: r[2] }))) +
          `<div class="stat-row" style="margin-top:1rem">${statBox('Fixed pay a year', inr(fixed))}${statBox('Monthly gross (before deductions)', inr(grossM), 'accent')}${statBox('My own PF cut a month (12% of basic)', inr(empPfM))}</div>
          <div class="table-wrap"><table><thead><tr><th>Part</th><th>Per year</th><th>Per month</th><th>Comes to me monthly?</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r[0]}</td><td>${inr(r[1])}</td><td>${inr(r[1] / 12)}</td><td>${['Basic salary', 'HRA', 'Special allowance'].includes(r[0]) ? 'Yes, in salary' : r[0] === 'Variable pay' ? 'Only if paid, usually later' : 'No, set aside for later'}</td></tr>`).join('')}</tbody></table></div>
          <div class="formula-mini">Fixed pay = CTC − Variable = ${inr(ctc)} − ${inr(vpay)} = <b>${inr(fixed)}</b><br>Special allowance = Fixed − Basic − HRA − Employer PF − Gratuity = <b>${inr(special)}</b><br>Monthly gross = (Basic + HRA + Special) ÷ 12 = <b>${inr(grossM)}</b></div>
          <p class="small muted">Example only. Real offers split pay in their own way, PF may be worked out on a capped wage, and tax and other deductions come out of the monthly gross before money reaches the bank.</p>`;
      };
      el.addEventListener('input', run);
      run();
    },

    'gross-vs-net': el => {
      const saved = S.calc['gross-net'] || { gross: 65000, basic: 30000, pfMode: 'full', pt: 200, tds: 2500 };
      el.innerHTML = `<div class="dg-controls">
          <label class="field"><span>Monthly Gross Salary</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="1000" name="gross" value="${saved.gross}"></div></label>
          <label class="field"><span>Monthly Basic Salary</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="1000" name="basic" value="${saved.basic}"></div></label>
          <label class="field"><span>Employee EPF rule</span><select name="pfMode"><option value="full" ${saved.pfMode === 'full' ? 'selected' : ''}>12% of Basic</option><option value="capped" ${saved.pfMode === 'capped' ? 'selected' : ''}>Capped at ₹15,000 ceiling (₹1,800)</option><option value="none" ${saved.pfMode === 'none' ? 'selected' : ''}>No EPF (₹0)</option></select></label>
          <label class="field"><span>Professional Tax (₹0–₹200/mo)</span><div class="input-wrap"><i>₹</i><input type="number" min="0" max="300" step="50" name="pt" value="${saved.pt}"></div></label>
          <label class="field"><span>Example Monthly TDS (income tax)</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="500" name="tds" value="${saved.tds}"></div></label>
        </div><div class="dg-out" aria-live="polite"></div>`;
      const run = () => {
        const gross = Math.max(0, num($('[name=gross]', el).value));
        const basic = Math.min(gross, Math.max(0, num($('[name=basic]', el).value)));
        const pfMode = $('[name=pfMode]', el).value;
        const pt = Math.max(0, num($('[name=pt]', el).value));
        const tds = Math.max(0, num($('[name=tds]', el).value));
        S.calc['gross-net'] = { gross, basic, pfMode, pt, tds };
        save();
        if (gross <= 0) { $('.dg-out', el).innerHTML = '<p class="muted">Enter a monthly gross salary to begin.</p>'; return; }
        const epf = pfMode === 'full' ? Math.round(basic * 0.12) : pfMode === 'capped' ? Math.round(Math.min(basic, 15000) * 0.12) : 0;
        const ded = epf + pt + tds;
        const net = Math.max(0, gross - ded);
        const keepPct = (net / gross * 100).toFixed(1);
        const rows = [['Net Salary (reaches bank)', net, 'var(--c1)'], ['Employee EPF (saved for future)', epf, 'var(--c2)'], ['Income Tax TDS (example)', tds, 'var(--c4)'], ['Professional Tax', pt, 'var(--c3)']];
        $('.dg-out', el).innerHTML = (ded > gross ? '<p class="msg bad">Deductions exceed monthly gross salary. Lower the example TDS or deductions.</p>' : '') +
          donut(rows.map(r => ({ label: r[0], value: r[1], color: r[2] }))) +
          `<div class="stat-row" style="margin-top:1rem">${statBox('Monthly Gross', inr(gross))}${statBox('Total Deductions', inr(ded))}${statBox('Monthly Net Salary', inr(net), 'accent')}${statBox('Share kept', keepPct + '%')}</div>
          <div class="formula-mini">Net Salary = Gross − (EPF + PT + TDS) = ${inr(gross)} − (${inr(epf)} + ${inr(pt)} + ${inr(tds)}) = <b>${inr(net)}</b> a month (<b>${inr(net * 12)}</b> a year)</div>
          <p class="small muted">EPF rate (12% of Basic, ₹15,000 statutory ceiling) and PT cap (₹2,500/year) reflect rules as of 18 Dec 2026; TDS shown is an example number.</p>`;
      };
      el.addEventListener('input', run);
      el.addEventListener('change', run);
      run();
    },

    'payslip-explorer': el => {
      const items = [
        ['Basic Salary', '+₹32,000', 'Earning · Steady', 'The core fixed part of pay. EPF and HRA percentages are usually calculated from Basic.'],
        ['HRA (House Rent Allowance)', '+₹16,000', 'Earning · Steady', 'Allowance meant to help with house rent. Tax exemption rules apply under the old tax regime if I pay rent.'],
        ['Special Allowance', '+₹18,000', 'Earning · Steady', 'The balancing fixed allowance that completes monthly Gross Salary. Fully taxable.'],
        ['Broadband Reimbursement', '+₹1,200', 'Earning · Changes', 'Paid only in months when I submit an approved bill. Raises that month’s bank credit.'],
        ['Employee EPF (12% of Basic)', '−₹3,840', 'Deduction · Steady', 'Cut from Gross, but deposited into my own EPF account for retirement — not lost money.'],
        ['Professional Tax', '−₹200', 'Deduction · Mostly steady', 'State tax on salaried income (not levied in every state; capped at ₹2,500/year across India as of 18 Dec 2026).'],
        ['Income Tax (TDS)', '−₹2,800', 'Deduction · Can change', 'Estimated monthly income tax deposited against my PAN. Can jump in bonus months or Jan–Mar if proofs are missed.'],
        ['Meal Card & Office Cab', '−₹3,200', 'Facility · Steady', '₹2,200 loaded onto a meal card (usable for food/groceries) + ₹1,000 cab fee. Reduces bank cash, though the meal card still has value.']
      ];
      el.innerHTML = `<div class="dg-tree"><div class="dg-root"><b>Sample Indian Payslip</b><small>Gross ₹67,200 − Deductions ₹10,040 = <b>In-Hand ₹57,160</b></small></div><div class="dg-stem"></div>
        <div class="dg-branches">${items.map((it, i) => `<button type="button" class="dg-node" data-pick="${i}"><b>${it[0]}</b><span>${it[1]}</span></button>`).join('')}</div>
        <div class="dg-detail" aria-live="polite"></div><p class="dg-hint">Tap any line on the payslip to see how it affects the final in-hand bank credit.</p></div>`;
      const show = i => {
        $$('.dg-node', el).forEach((b, j) => b.classList.toggle('active', j === i));
        const it = items[i];
        $('.dg-detail', el).innerHTML = `<b>${it[0]} (${it[1]})</b> <span class="badge">${it[2]}</span><p>${it[3]}</p>`;
      };
      el.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) show(+b.dataset.pick); });
      show(0);
    },

    'budget-buckets': el => {
      const saved = S.calc['budget-buckets'] || { income: 60000, fixed: 21500, variable: 11500, yearly: 36000, wants: 9000, savings: 15000 };
      el.innerHTML = `<div class="dg-controls">
          <label class="field"><span>Baseline Monthly In-Hand</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="1000" name="income" value="${saved.income}"></div></label>
          <label class="field"><span>Fixed Needs (rent, bills, EMIs)</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="500" name="fixed" value="${saved.fixed}"></div></label>
          <label class="field"><span>Variable Needs (groceries, commute)</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="500" name="variable" value="${saved.variable}"></div></label>
          <label class="field"><span>Yearly Irregular Costs (divided by 12)</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="1000" name="yearly" value="${saved.yearly}"></div></label>
          <label class="field"><span>Wants (dining, hobbies, OTT)</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="500" name="wants" value="${saved.wants}"></div></label>
          <label class="field"><span>Savings & Investments (Pay Yourself First)</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="500" name="savings" value="${saved.savings}"></div></label>
        </div><div class="dg-out" aria-live="polite"></div>`;
      const run = () => {
        const income = Math.max(0, num($('[name=income]', el).value));
        const fixed = Math.max(0, num($('[name=fixed]', el).value));
        const variable = Math.max(0, num($('[name=variable]', el).value));
        const yearly = Math.max(0, num($('[name=yearly]', el).value));
        const wants = Math.max(0, num($('[name=wants]', el).value));
        const savings = Math.max(0, num($('[name=savings]', el).value));
        S.calc['budget-buckets'] = { income, fixed, variable, yearly, wants, savings };
        save();
        if (income <= 0) { $('.dg-out', el).innerHTML = '<p class="muted">Enter a monthly in-hand salary to build your plan.</p>'; return; }
        const sinking = Math.round(yearly / 12);
        const total = fixed + variable + sinking + wants + savings;
        const diff = income - total;
        const savPct = (savings / income * 100).toFixed(1);
        const rows = [['Fixed Needs', fixed, 'var(--c1)'], ['Variable Needs', variable, 'var(--c3)'], ['Sinking Fund (yearly ÷ 12)', sinking, 'var(--muted)'], ['Wants', wants, 'var(--c4)'], ['Savings & Investments', savings, 'var(--c2)']];
        const statusMsg = diff === 0
          ? '<p class="msg ok">Zero-based balance! Every rupee of in-hand income has a clear job.</p>'
          : diff > 0
            ? `<p class="msg ok">You have <b>${inr(diff)}</b> unassigned — you can add it to Savings or your Sinking Fund.</p>`
            : `<p class="msg bad">Your plan is over budget by <b>${inr(-diff)}</b>. Trim Wants or Variable Needs to bring it back within In-Hand.</p>`;
        $('.dg-out', el).innerHTML = statusMsg +
          donut(rows.map(r => ({ label: r[0], value: r[1], color: r[2] }))) +
          `<div class="stat-row" style="margin-top:1rem">${statBox('Monthly Sinking Fund', inr(sinking))}${statBox('Total Planned', inr(total))}${statBox(diff >= 0 ? 'Unassigned' : 'Over budget', inr(Math.abs(diff)), diff < 0 ? '' : 'accent')}${statBox('Savings rate', savPct + '%')}</div>
          <div class="formula-mini">Monthly Sinking Fund = ${inr(yearly)} ÷ 12 = <b>${inr(sinking)}</b><br>Remaining = In-Hand (${inr(income)}) − Planned (${inr(total)}) = <b>${inr(diff)}</b></div>`;
      };
      el.addEventListener('input', run);
      run();
    },

    'rule-variants': el => {
      const presets = [
        { name: 'Classic 50/30/20', n: 50, w: 30, s: 20, note: 'Balanced starting point for independent earners in moderate-rent cities.' },
        { name: 'High-Rent Metro (60/20/20)', n: 60, w: 20, s: 20, note: 'Realistic for Mumbai, Bengaluru, NCR or supporting parents — protects the 20% savings floor by trimming Wants.' },
        { name: 'Living with Parents (30/25/45)', n: 30, w: 25, s: 45, note: 'Turns low fixed costs into a huge early head start on emergency funds and long-term investments.' },
        { name: 'Debt Payoff Sprint (50/15/35)', n: 50, w: 15, s: 35, note: 'Directs 35% into clearing costly loans faster while keeping 15% Wants so the plan stays sustainable.' }
      ];
      const saved = S.calc['rule-variants'] || { income: 60000, idx: 0 };
      let idx = Math.min(presets.length - 1, Math.max(0, Number(saved.idx) || 0));
      el.innerHTML = '<div class="dg-controls">' +
        '<label class="field"><span>Baseline Monthly In-Hand Salary</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="1000" name="income" value="' + saved.income + '"></div></label>' +
        '</div><div class="dg-branches" style="margin-bottom:1rem">' +
        presets.map((p, i) => '<button type="button" class="dg-node" data-pick="' + i + '"><b>' + p.name + '</b><span>' + p.n + '% / ' + p.w + '% / ' + p.s + '%</span></button>').join('') +
        '</div><div class="dg-out" aria-live="polite"></div>';
      const run = () => {
        const income = Math.max(0, num($('[name=income]', el).value));
        S.calc['rule-variants'] = { income, idx };
        save();
        $$('.dg-node', el).forEach((b, j) => b.classList.toggle('active', j === idx));
        const p = presets[idx];
        if (income <= 0) { $('.dg-out', el).innerHTML = '<p class="muted">Enter a monthly in-hand salary to compare splits.</p>'; return; }
        const needs = Math.round(income * p.n / 100);
        const wants = Math.round(income * p.w / 100);
        const savings = income - needs - wants;
        $('.dg-out', el).innerHTML = '<p class="msg ok"><b>' + p.name + ':</b> ' + p.note + '</p>' +
          donut([
            { label: 'Needs (' + p.n + '%)', value: needs, color: 'var(--c1)' },
            { label: 'Wants (' + p.w + '%)', value: wants, color: 'var(--c4)' },
            { label: 'Savings & Extra Debt (' + p.s + '%)', value: savings, color: 'var(--c2)' }
          ]) +
          '<div class="stat-row" style="margin-top:1rem">' + statBox('Needs (' + p.n + '%)', inr(needs)) + statBox('Wants (' + p.w + '%)', inr(wants)) + statBox('Savings (' + p.s + '%)', inr(savings), 'accent') + statBox('Yearly Savings', inr(savings * 12)) + '</div>' +
          '<div class="formula-mini">Monthly Savings = ' + inr(income) + ' × ' + p.s + '% = <b>' + inr(savings) + '</b> · Over 12 months = <b>' + inr(savings * 12) + '</b></div>';
      };
      el.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { idx = +b.dataset.pick; run(); } });
      el.addEventListener('input', run);
      run();
    },

    'expense-leaks': el => {
      const saved = S.calc['expense-leaks'] || { income: 55000, coffee: 100, delivery: 1800, quick: 1500, subs: 1200, cabs: 1200 };
      el.innerHTML = '<div class="dg-controls">' +
        '<label class="field"><span>Monthly In-Hand Salary</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="1000" name="income" value="' + saved.income + '"></div></label>' +
        '<label class="field"><span>Daily chai / coffee / snacks (× 22 workdays)</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="10" name="coffee" value="' + saved.coffee + '"></div></label>' +
        '<label class="field"><span>Food delivery fees & cravings / month</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="100" name="delivery" value="' + saved.delivery + '"></div></label>' +
        '<label class="field"><span>Impulse UPI & quick-commerce add-ons / month</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="100" name="quick" value="' + saved.quick + '"></div></label>' +
        '<label class="field"><span>Unused OTT / app / gym subscriptions / month</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="100" name="subs" value="' + saved.subs + '"></div></label>' +
        '<label class="field"><span>Extra cab / auto upgrades / month</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="100" name="cabs" value="' + saved.cabs + '"></div></label>' +
        '</div><div class="dg-out" aria-live="polite"></div>';
      const run = () => {
        const income = Math.max(0, num($('[name=income]', el).value));
        const coffee = Math.max(0, num($('[name=coffee]', el).value));
        const delivery = Math.max(0, num($('[name=delivery]', el).value));
        const quick = Math.max(0, num($('[name=quick]', el).value));
        const subs = Math.max(0, num($('[name=subs]', el).value));
        const cabs = Math.max(0, num($('[name=cabs]', el).value));
        S.calc['expense-leaks'] = { income, coffee, delivery, quick, subs, cabs };
        save();
        const coffeeM = coffee * 22;
        const rows = [
          ['Chai / coffee / snacks (22 days)', coffeeM, 'var(--c1)'],
          ['Food delivery fees & cravings', delivery, 'var(--c4)'],
          ['Impulse UPI & quick-commerce', quick, 'var(--c3)'],
          ['Unused subscriptions', subs, 'var(--muted)'],
          ['Extra cab / auto upgrades', cabs, 'var(--c2)']
        ];
        const monthly = rows.reduce((a, r) => a + r[1], 0);
        const yearly = monthly * 12;
        const cutHalf = Math.round(yearly / 2);
        const pct = income > 0 ? (monthly / income * 100).toFixed(1) : '0.0';
        const statusMsg = monthly === 0
          ? '<p class="msg ok">Zero leaks entered — enter your real numbers above to see their yearly total.</p>'
          : '<p class="msg warn">These small habits add up to <b>' + inr(monthly) + '/month</b> (' + pct + '% of in-hand) — that is <b>' + inr(yearly) + '</b> every year. Cutting just half saves <b>' + inr(cutHalf) + '/year</b>.</p>';
        $('.dg-out', el).innerHTML = statusMsg +
          donut(rows.map(r => ({ label: r[0], value: r[1], color: r[2] }))) +
          '<div class="stat-row" style="margin-top:1rem">' + statBox('Monthly Leak', inr(monthly)) + statBox('Yearly Leak (× 12)', inr(yearly), 'accent') + statBox('Share of In-Hand', pct + '%') + statBox('Saved if cut by 50%', inr(cutHalf)) + '</div>' +
          '<div class="table-wrap"><table><thead><tr><th>Habit</th><th>Per Month</th><th>Per Year (× 12)</th></tr></thead><tbody>' +
          rows.map(r => '<tr><td>' + r[0] + '</td><td>' + inr(r[1]) + '</td><td>' + inr(r[1] * 12) + '</td></tr>').join('') +
          '<tr><td><b>Total</b></td><td><b>' + inr(monthly) + '</b></td><td><b>' + inr(yearly) + '</b></td></tr></tbody></table></div>';
      };
      el.addEventListener('input', run);
      run();
    },

    'planning-cycle': el => {
      const steps = [
        ['Know where I stand', 'Write down income, monthly expenses, savings, loans and net worth. A plan needs a starting point.'],
        ['Set clear goals', 'Each goal gets an amount and a date. “Save ₹1,20,000 for a bike by March 2028” is a goal. “Save more” is not.'],
        ['Make a budget', 'Decide how income splits into needs, wants and savings every month.'],
        ['Build safety first', 'Emergency fund, health insurance, and term life insurance if someone depends on me. Clear costly debt like credit card dues.'],
        ['Save and invest', 'Match each goal with a suitable place for the money. Short-term goals need safety. Long-term goals can take more risk for more growth.'],
        ['Review and adjust', 'Check once every few months and after big life events like a new job, marriage or a child. Then go round the cycle again.']
      ];
      const cx = 160, cy = 160, R = 118;
      const pos = i => { const a = -Math.PI / 2 + i * 2 * Math.PI / steps.length; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; };
      el.innerHTML = `<div class="cycle"><svg viewBox="0 0 320 320" class="cycle-svg" role="img" aria-label="Financial planning cycle"><circle cx="${cx}" cy="${cy}" r="${R}" class="cycle-ring"/>
        <text x="${cx}" y="${cy - 4}" text-anchor="middle" class="cycle-c">Financial</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" class="cycle-c">planning</text>
        ${steps.map((s, i) => { const [x, y] = pos(i); return `<g class="cycle-node" data-pick="${i}" tabindex="0" role="button" aria-label="${esc(s[0])}"><circle cx="${x}" cy="${y}" r="24"/><text x="${x}" y="${y + 6}" text-anchor="middle">${i + 1}</text></g>`; }).join('')}</svg>
        <div class="cycle-side"><div class="dg-detail" aria-live="polite"></div><p class="dg-hint">Tap a number, or watch it go round.</p></div></div>`;
      let cur = 0, auto = true;
      const show = i => {
        cur = i;
        $$('.cycle-node', el).forEach((n, j) => n.classList.toggle('active', j === i));
        $('.dg-detail', el).innerHTML = `<span class="step-no">Step ${i + 1} of ${steps.length}</span><b>${steps[i][0]}</b><p>${steps[i][1]}</p>`;
      };
      el.addEventListener('click', e => { const n = e.target.closest('.cycle-node'); if (n) { auto = false; show(+n.dataset.pick); } });
      el.addEventListener('keydown', e => { const n = e.target.closest('.cycle-node'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); auto = false; show(+n.dataset.pick); } });
      show(0);
      const timer = setInterval(() => { if (auto) show((cur + 1) % steps.length); }, 3500);
      cleanups.push(() => clearInterval(timer));
    },

    'saving-strategies': el => {
      const presets = [
        { name: "Save What's Left (6%)", start: 6, step: 0, note: 'Typical leftover result when all salary stays in one daily UPI account.' },
        { name: 'Pay Yourself First (20%)', start: 20, step: 0, note: 'Automating 20% on salary day immediately triples total cash saved.' },
        { name: 'PYF + Yearly Step-Up (20%, +3%/yr)', start: 20, step: 3, note: 'Saving part of every annual hike lifts your savings rate without squeezing lifestyle.' },
        { name: 'High Early Saver (35%, +3%/yr)', start: 35, step: 3, note: 'Ideal when living with parents or keeping fixed rent low in early career.' }
      ];
      const saved = S.calc['saving-strategies'] || { salary: 60000, hike: 8, idx: 2 };
      let idx = Math.min(presets.length - 1, Math.max(0, Number(saved.idx) || 0));
      el.innerHTML = '<div class="dg-controls">' +
        '<label class="field"><span>Starting Monthly In-Hand Salary</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="1000" name="salary" value="' + saved.salary + '"></div></label>' +
        '<label class="field"><span>Example Annual Salary Hike</span><div class="input-wrap"><input type="number" min="0" max="50" step="1" name="hike" value="' + saved.hike + '"><i>%</i></div></label>' +
        '</div><div class="dg-branches" style="margin-bottom:1rem">' +
        presets.map((p, i) => '<button type="button" class="dg-node" data-pick="' + i + '"><b>' + p.name + '</b><span>' + p.start + '% start' + (p.step ? ' · +' + p.step + '%/yr' : ' · flat') + '</span></button>').join('') +
        '</div><div class="dg-out" aria-live="polite"></div>';
      const run = () => {
        const salary = Math.max(0, num($('[name=salary]', el).value));
        const hike = Math.min(50, Math.max(0, num($('[name=hike]', el).value)));
        S.calc['saving-strategies'] = { salary, hike, idx };
        save();
        $$('.dg-node', el).forEach((b, j) => b.classList.toggle('active', j === idx));
        if (salary <= 0) { $('.dg-out', el).innerHTML = '<p class="muted">Enter a starting monthly in-hand salary to compare 5-year savings.</p>'; return; }
        const p = presets[idx];
        const rows = [];
        let total = 0, baseline = 0;
        for (let y = 0; y < 5; y++) {
          const sal = Math.round(salary * Math.pow(1 + hike / 100, y));
          const rate = Math.min(80, p.start + p.step * y);
          const mSav = Math.round(sal * rate / 100);
          const ySav = mSav * 12;
          total += ySav;
          baseline += Math.round(sal * 0.06) * 12;
          rows.push({ yr: y + 1, sal, rate, mSav, ySav, mSpend: sal - mSav });
        }
        const extra = total - baseline;
        $('.dg-out', el).innerHTML = '<p class="msg ok"><b>' + p.name + ':</b> ' + p.note + '</p>' +
          '<div class="stat-row">' +
          statBox('5-Year Total Saved', inr(total), 'accent') +
          statBox('Vs 6% Leftover Baseline', (extra >= 0 ? '+' : '−') + inr(Math.abs(extra))) +
          statBox('Year 5 Monthly Saved', inr(rows[4].mSav)) +
          statBox('Year 5 Spendable / mo', inr(rows[4].mSpend)) +
          '</div>' +
          '<div class="table-wrap" style="margin-top:1rem"><table><thead><tr><th>Year</th><th>Monthly In-Hand</th><th>Savings %</th><th>Saved / Month</th><th>Saved / Year</th></tr></thead><tbody>' +
          rows.map(r => '<tr><td>Year ' + r.yr + '</td><td>' + inr(r.sal) + '</td><td>' + r.rate + '%</td><td>' + inr(r.mSav) + '</td><td>' + inr(r.ySav) + '</td></tr>').join('') +
          '</tbody></table></div>' +
          '<div class="formula-mini">Shows pure principal saved over 5 years before any bank interest or investment returns (example hike: ' + hike + '%/yr).</div>';
      };
      el.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { idx = +b.dataset.pick; run(); } });
      el.addEventListener('input', run);
      run();
    },

    'emergency-tiers': el => {
      const profiles = [
        { name: 'Single, Stable Salaried', months: 6, t1: 1.5, note: 'A 6-month buffer covers job-switch gaps comfortably without touching long-term investments.' },
        { name: 'Dual-Income Household', months: 4, t1: 1, note: 'Two independent salaries in different industries lower single-job risk; 3–6 months is usually enough.' },
        { name: 'Single Earner + Dependents', months: 9, t1: 2, note: 'When parents, a spouse or children rely on one paycheque, a 6–9 month cushion protects the whole family.' },
        { name: 'Freelancer / Variable Income', months: 12, t1: 2, note: 'Irregular client cycles and dry spells call for 9–12 months of essential expenses parked safely.' }
      ];
      const saved = S.calc['emergency-tiers'] || { essentials: 35000, idx: 0 };
      let idx = Math.min(profiles.length - 1, Math.max(0, Number(saved.idx) || 0));
      el.innerHTML = '<div class="dg-controls">' +
        '<label class="field"><span>Monthly Essential Expenses (Needs)</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="1000" name="essentials" value="' + saved.essentials + '"></div></label>' +
        '</div><div class="dg-branches" style="margin-bottom:1rem">' +
        profiles.map((p, i) => '<button type="button" class="dg-node" data-pick="' + i + '"><b>' + p.name + '</b><span>' + p.months + ' months target</span></button>').join('') +
        '</div><div class="dg-out" aria-live="polite"></div>';
      const run = () => {
        const ess = Math.max(0, num($('[name=essentials]', el).value));
        S.calc['emergency-tiers'] = { essentials: ess, idx };
        save();
        $$('.dg-node', el).forEach((b, j) => b.classList.toggle('active', j === idx));
        const p = profiles[idx];
        if (ess <= 0) { $('.dg-out', el).innerHTML = '<p class="muted">Enter monthly essential expenses to size your two-tier emergency fund.</p>'; return; }
        const target = Math.round(ess * p.months);
        const tier1 = Math.round(ess * p.t1);
        const tier2 = target - tier1;
        $('.dg-out', el).innerHTML = '<p class="msg ok"><b>' + p.name + ' (' + p.months + ' months):</b> ' + p.note + '</p>' +
          donut([
            { label: 'Tier 1: Instant Savings Account (' + p.t1 + ' mo)', value: tier1, color: 'var(--c1)' },
            { label: 'Tier 2: Sweep-in FD / Liquid Fund (' + (p.months - p.t1) + ' mo)', value: tier2, color: 'var(--c2)' }
          ]) +
          '<div class="stat-row" style="margin-top:1rem">' +
          statBox('Recommended Target', inr(target), 'accent') +
          statBox('Tier 1 (Instant)', inr(tier1)) +
          statBox('Tier 2 (Fast Access)', inr(tier2)) +
          '</div>' +
          '<div class="formula-mini">Target = ' + inr(ess) + ' × ' + p.months + ' months = <b>' + inr(target) + '</b> (Tier 1: ' + inr(tier1) + ' + Tier 2: ' + inr(tier2) + ')</div>';
      };
      el.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { idx = +b.dataset.pick; run(); } });
      el.addEventListener('input', run);
      run();
    },
    'dicgc-coverage': el => {
      const LIMIT = 500000;
      const saved = S.calc['dicgc-coverage'] || { a1: 500000, a2: 300000, b: 250000 };
      const field = (name, label, val) => '<label class="field"><span>' + label + '</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="10000" name="' + name + '" value="' + val + '"></div></label>';
      el.innerHTML = '<div class="dg-controls three">' +
        field('a1', 'Bank A — Branch 1 (savings)', saved.a1) +
        field('a2', 'Bank A — Branch 2 (FD / RD)', saved.a2) +
        field('b', 'Bank B — savings', saved.b) +
        '</div><div class="dg-out" aria-live="polite"></div>' +
        '<p class="dg-hint">Balances include interest. DICGC cover: up to ₹5,00,000 per depositor per bank, principal and interest together (as of 21 December 2026).</p>';
      const bar = (label, total, insured) => {
        const pct = total > 0 ? Math.round(insured / total * 100) : 0;
        return '<div style="margin:.6rem 0"><div style="display:flex;justify-content:space-between;font-size:.88rem"><span>' + label + '</span><span>' + inr(total) + '</span></div>' +
          '<div class="bar" title="Insured ' + pct + '%"><span style="width:' + pct + '%;background:var(--good, var(--accent))"></span></div>' +
          '<div class="small muted">Insured ' + inr(insured) + ' · Not covered ' + inr(total - insured) + '</div></div>';
      };
      const run = () => {
        const a1 = Math.max(0, num($('[name=a1]', el).value));
        const a2 = Math.max(0, num($('[name=a2]', el).value));
        const b = Math.max(0, num($('[name=b]', el).value));
        S.calc['dicgc-coverage'] = { a1, a2, b };
        save();
        const bankA = a1 + a2;
        const insA = Math.min(LIMIT, bankA);
        const insB = Math.min(LIMIT, b);
        const total = bankA + b;
        const insured = insA + insB;
        const gap = total - insured;
        $('.dg-out', el).innerHTML = '<div class="stat-row">' +
          statBox('Total Deposits', inr(total)) +
          statBox('Total Insured', inr(insured), 'accent') +
          statBox('Not Covered', inr(gap), gap > 0 ? 'bad' : '') +
          '</div>' +
          bar('Bank A (both branches added: ' + inr(a1) + ' + ' + inr(a2) + ')', bankA, insA) +
          bar('Bank B', b, insB) +
          '<div class="table-wrap" style="margin-top:.8rem"><table><thead><tr><th>Bank</th><th>Total in bank</th><th>Insured</th><th>Not covered</th></tr></thead><tbody>' +
          '<tr><td>Bank A</td><td>' + inr(bankA) + '</td><td>' + inr(insA) + '</td><td>' + inr(bankA - insA) + '</td></tr>' +
          '<tr><td>Bank B</td><td>' + inr(b) + '</td><td>' + inr(insB) + '</td><td>' + inr(b - insB) + '</td></tr>' +
          '<tr><td><b>Total</b></td><td><b>' + inr(total) + '</b></td><td><b>' + inr(insured) + '</b></td><td><b>' + inr(gap) + '</b></td></tr>' +
          '</tbody></table></div>' +
          '<p class="msg ' + (gap > 0 ? 'warn' : 'good') + '">' + (gap > 0
            ? 'Two branches of the same bank do <b>not</b> double the cover. ' + inr(gap) + ' is above the ₹5,00,000 limit for its bank. Spreading deposits so that no single bank holds more than ₹5,00,000 keeps everything insured.'
            : 'Every rupee is within the ₹5,00,000 limit of its own bank, so the full ' + inr(total) + ' is insured.') + '</p>';
      };
      el.addEventListener('input', run);
      run();
    },

    'savings-daily-balance': el => {
      const saved = S.calc['savings-daily-balance'] || { b1: 40000, d1: 20, b2: 10000, rate: 3, days: 30, amb: 10000 };
      const money = (name, label, val) => '<label class="field"><span>' + label + '</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="1000" name="' + name + '" value="' + val + '"></div></label>';
      const plain = (name, label, val, extra) => '<label class="field"><span>' + label + '</span><div class="input-wrap"><input type="number" min="0" step="1" name="' + name + '" value="' + val + '">' + (extra || '') + '</div></label>';
      el.innerHTML = '<div class="dg-controls three">' +
        plain('days', 'Days in the month', saved.days) +
        money('b1', 'Closing balance in the first part', saved.b1) +
        plain('d1', 'Days at that balance', saved.d1) +
        money('b2', 'Closing balance in the rest of the month', saved.b2) +
        '<label class="field"><span>Example interest rate (per year)</span><div class="input-wrap"><input type="number" min="0" max="15" step="0.25" name="rate" value="' + saved.rate + '"><i>%</i></div></label>' +
        money('amb', 'Required Average Monthly Balance', saved.amb) +
        '</div><div class="dg-out" aria-live="polite"></div>' +
        '<p class="dg-hint">Example only: interest = daily product × rate ÷ 365. Real bank rates and day-count rules can differ.</p>';
      const run = () => {
        const days = Math.min(31, Math.max(28, Math.round(num($('[name=days]', el).value)) || 30));
        const b1 = Math.max(0, num($('[name=b1]', el).value));
        const d1 = Math.min(days, Math.max(0, Math.round(num($('[name=d1]', el).value))));
        const b2 = Math.max(0, num($('[name=b2]', el).value));
        const d2 = days - d1;
        const rate = Math.min(15, Math.max(0, num($('[name=rate]', el).value)));
        const req = Math.max(0, num($('[name=amb]', el).value));
        S.calc['savings-daily-balance'] = { b1, d1, b2, rate, days, amb: req };
        save();
        const p1 = b1 * d1, p2 = b2 * d2;
        const product = p1 + p2;
        const interest = product * rate / 100 / 365;
        const avg = product / days;
        const short = Math.max(0, req - avg);
        const rs = n => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const maxB = Math.max(b1, b2, 1);
        const seg = (b, d) => d > 0 ? '<div title="' + d + ' days at ' + inr(b) + '" style="flex:' + d + ';display:flex;align-items:flex-end;padding:0 1px"><div style="width:100%;height:' + Math.max(4, Math.round(b / maxB * 90)) + 'px;background:var(--accent);border-radius:4px 4px 0 0;opacity:' + (b === maxB ? 1 : 0.6) + '"></div></div>' : '';
        $('.dg-out', el).innerHTML =
          '<div style="display:flex;align-items:flex-end;height:100px;border-bottom:2px solid var(--line);margin:.5rem 0 .3rem">' + seg(b1, d1) + seg(b2, d2) + '</div>' +
          '<div class="small muted" style="margin-bottom:.8rem">' + (d1 ? 'Days 1–' + d1 + ': ' + inr(b1) : '') + (d1 && d2 ? ' · ' : '') + (d2 ? 'Days ' + (d1 + 1) + '–' + days + ': ' + inr(b2) : '') + '</div>' +
          '<div class="table-wrap"><table><thead><tr><th>Period</th><th>Closing balance</th><th>Days</th><th>Balance × Days</th></tr></thead><tbody>' +
          '<tr><td>First part</td><td>' + inr(b1) + '</td><td>' + d1 + '</td><td>' + inr(p1) + '</td></tr>' +
          '<tr><td>Rest of month</td><td>' + inr(b2) + '</td><td>' + d2 + '</td><td>' + inr(p2) + '</td></tr>' +
          '<tr><td><b>Daily product</b></td><td></td><td>' + days + '</td><td><b>' + inr(product) + '</b></td></tr>' +
          '</tbody></table></div>' +
          '<div class="stat-row" style="margin-top:1rem">' +
          statBox('Interest for the month', rs(interest), 'accent') +
          statBox('Average Monthly Balance', rs(avg)) +
          statBox(short > 0 ? 'AMB Shortfall' : 'AMB Status', short > 0 ? rs(short) + ' below' : 'Met', short > 0 ? 'bad' : '') +
          '</div>' +
          '<div class="formula-mini">Interest = ' + inr(product) + ' × ' + rate + '% ÷ 365 = <b>' + rs(interest) + '</b> · AMB = ' + inr(product) + ' ÷ ' + days + ' = <b>' + rs(avg) + '</b>' + (req > 0 ? ' (required ' + inr(req) + ')' : '') + '</div>';
      };
      el.addEventListener('input', run);
      run();
    }
,

    'fd-ladder': el => {
      const saved = S.calc['fd-ladder'] || { total: 300000, rate: 7, tax: 20, infl: 5.5 };
      const field = (name, label, val, pre, post, step) => '<label class="field"><span>' + label + '</span><div class="input-wrap">' + (pre ? '<i>' + pre + '</i>' : '') + '<input type="number" min="0" step="' + step + '" name="' + name + '" value="' + val + '">' + (post ? '<i>' + post + '</i>' : '') + '</div></label>';
      el.innerHTML = '<div class="dg-controls">' +
        field('total', 'Total lump sum to ladder', saved.total, '₹', '', 30000) +
        field('rate', 'Example FD rate (% p.a.)', saved.rate, '', '%', 0.25) +
        field('tax', 'My tax slab (%)', saved.tax, '', '%', 5) +
        field('infl', 'Example inflation (% p.a.)', saved.infl, '', '%', 0.5) +
        '</div><div class="dg-out" aria-live="polite"></div>' +
        '<p class="dg-hint">Splits the lump sum into three equal FDs maturing in Year 1, Year 2 and Year 3 (quarterly compounding, example rates).</p>';
      const run = () => {
        const total = Math.max(0, num($('[name=total]', el).value));
        const rate = Math.max(0, num($('[name=rate]', el).value));
        const tax = Math.min(40, Math.max(0, num($('[name=tax]', el).value)));
        const infl = Math.max(0, num($('[name=infl]', el).value));
        S.calc['fd-ladder'] = { total, rate, tax, infl }; save();
        const rung = total / 3;
        const r = rate / 100;
        const rows = [1, 2, 3].map(y => {
          const mat = rung * Math.pow(1 + r / 4, 4 * y);
          return { y, mat, int: mat - rung };
        });
        const eff = (Math.pow(1 + r / 4, 4) - 1) * 100;
        const postTax = eff * (1 - tax / 100);
        const realRet = postTax - infl;
        $('.dg-out', el).innerHTML = '<div class="stat-row">' +
          statBox('Each Ladder Rung', inr(Math.round(rung))) +
          statBox('Effective Yield', eff.toFixed(2) + '%') +
          statBox('Post-Tax Yield', postTax.toFixed(2) + '%', 'accent') +
          statBox('Real Return', (realRet >= 0 ? '+' : '') + realRet.toFixed(2) + '%', realRet < 0 ? 'bad' : '') +
          '</div>' +
          '<div class="table-wrap" style="margin-top:.8rem"><table><thead><tr><th>Ladder Rung</th><th>Deposit</th><th>Matures in</th><th>Maturity Value</th><th>Gross Interest</th></tr></thead><tbody>' +
          rows.map(x => '<tr><td>Rung ' + x.y + '</td><td>' + inr(Math.round(rung)) + '</td><td>' + x.y + ' year' + (x.y > 1 ? 's' : '') + '</td><td><b>' + inr(Math.round(x.mat)) + '</b></td><td>' + inr(Math.round(x.int)) + '</td></tr>').join('') +
          '</tbody></table></div>' +
          '<p class="msg ' + (realRet >= 0 ? 'good' : 'warn') + '">' + (realRet >= 0
            ? 'After ' + tax + '% tax, this FD beats ' + infl.toFixed(1) + '% example inflation by <b>+' + realRet.toFixed(2) + '%</b> per year — and one rung matures every year for liquidity.'
            : 'After ' + tax + '% tax, this FD trails ' + infl.toFixed(1) + '% example inflation by <b>' + realRet.toFixed(2) + '%</b> per year. Great for safety and short-term liquidity, not for 15-year wealth building.') + '</p>';
      };
      el.addEventListener('input', run);
      run();
    },

    'rd-vs-fd': el => {
      const saved = S.calc['rd-vs-fd'] || { monthly: 5000, months: 12, rate: 7 };
      const field = (name, label, val, pre, post, step) => '<label class="field"><span>' + label + '</span><div class="input-wrap">' + (pre ? '<i>' + pre + '</i>' : '') + '<input type="number" min="1" step="' + step + '" name="' + name + '" value="' + val + '">' + (post ? '<i>' + post + '</i>' : '') + '</div></label>';
      el.innerHTML = '<div class="dg-controls three">' +
        field('monthly', 'Monthly RD deposit', saved.monthly, '₹', '', 500) +
        field('months', 'Tenure (months)', saved.months, '', 'mo', 3) +
        field('rate', 'Example rate (% p.a.)', saved.rate, '', '%', 0.25) +
        '</div><div class="dg-out" aria-live="polite"></div>' +
        '<p class="dg-hint">Compares saving a fixed monthly amount in an RD against investing the exact same total as an FD on Day 1 (quarterly compounding).</p>';
      const run = () => {
        const M = Math.max(100, num($('[name=monthly]', el).value));
        const n = Math.min(120, Math.max(3, Math.round(num($('[name=months]', el).value) || 12)));
        const rate = Math.max(0, num($('[name=rate]', el).value));
        S.calc['rd-vs-fd'] = { monthly: M, months: n, rate }; save();
        const r = rate / 100;
        const totalDep = M * n;
        let rdMat = 0;
        for (let i = 1; i <= n; i++) rdMat += M * Math.pow(1 + r / 4, (n - i + 1) / 3);
        const rdInt = Math.max(0, rdMat - totalDep);
        const fdMat = totalDep * Math.pow(1 + r / 4, (n / 12) * 4);
        const fdInt = Math.max(0, fdMat - totalDep);
        const avgMo = (n + 1) / 2;
        const ratio = fdInt > 0 ? Math.round(rdInt / fdInt * 100) : 0;
        const firstInt = M * (Math.pow(1 + r / 4, n / 3) - 1);
        const lastInt = M * (Math.pow(1 + r / 4, 1 / 3) - 1);
        $('.dg-out', el).innerHTML = '<div class="stat-row">' +
          statBox('Same Total Deposited', inr(Math.round(totalDep))) +
          statBox('RD Interest', inr(Math.round(rdInt)), 'accent') +
          statBox('Equal-Total FD Interest', inr(Math.round(fdInt))) +
          statBox('RD ÷ FD Interest', ratio + '%') +
          '</div>' +
          '<div class="table-wrap" style="margin-top:.8rem"><table><thead><tr><th>Option</th><th>How money enters</th><th>Avg. time invested</th><th>Total Interest</th><th>Maturity Value</th></tr></thead><tbody>' +
          '<tr><td><b>Recurring Deposit</b></td><td>' + inr(M) + ' × ' + n + ' months</td><td>' + avgMo.toFixed(1) + ' months</td><td><b>' + inr(Math.round(rdInt)) + '</b></td><td>' + inr(Math.round(rdMat)) + '</td></tr>' +
          '<tr><td><b>Lump-Sum FD</b></td><td>' + inr(Math.round(totalDep)) + ' on Day 1</td><td>' + n + '.0 months</td><td><b>' + inr(Math.round(fdInt)) + '</b></td><td>' + inr(Math.round(fdMat)) + '</td></tr>' +
          '</tbody></table></div>' +
          '<p class="small muted">In this ' + n + '-month RD, Month 1\x27s ' + inr(M) + ' earns about <b>' + inr(Math.round(firstInt)) + '</b> (stays ' + n + ' months), while Month ' + n + '\x27s ' + inr(M) + ' earns only about <b>' + inr(Math.round(lastInt)) + '</b> (stays 1 month).</p>';
      };
      el.addEventListener('input', run);
      run();
    },
    'inflation-basket': el => {
      const groups = [
        ['All items (CPI)', 100, 6.17],
        ['Food and beverages', 36.75, 8.64],
        ['Housing, water, electricity, gas and other fuels', 17.66, 3.22],
        ['Transport', 8.80, 5.98],
        ['Clothing and footwear', 6.38, 5.70],
        ['Health', 6.10, 2.47],
        ['Personal care and miscellaneous', 5.04, 6.87],
        ['Education services', 3.33, 3.86],
        ['Restaurants and accommodation services', 3.35, 10.73]
      ];
      const saved = S.calc['inflation-basket'] || { spend: 10000, idx: 0 };
      let idx = Math.min(groups.length - 1, Math.max(0, Number(saved.idx) || 0));
      el.innerHTML = '<div class="dg-controls"><label class="field"><span>Monthly spend on this group</span><div class="input-wrap"><i>₹</i><input type="number" min="0" step="500" name="spend" value="' + saved.spend + '"></div></label></div>' +
        '<div class="dg-branches" style="margin-bottom:1rem">' + groups.map((g, i) => '<button type="button" class="dg-node" data-pick="' + i + '"><b>' + g[0] + '</b><span>' + g[2].toFixed(2) + '%</span></button>').join('') + '</div>' +
        '<div class="dg-out" aria-live="polite"></div>' +
        '<p class="dg-hint">Year-on-year inflation for November 2026 (provisional), all India, from the MoSPI CPI press release of 14 December 2026, as of 28 December 2026. The "a year later" cost assumes the same rate continues for one year, which is only an illustration.</p>';
      const run = () => {
        const spend = Math.max(0, num($('[name=spend]', el).value));
        S.calc['inflation-basket'] = { spend, idx };
        save();
        $$('.dg-node', el).forEach((b, j) => b.classList.toggle('active', j === idx));
        const g = groups[idx], rate = g[2], later = spend * (1 + rate / 100);
        const diff = rate - 6.17;
        $('.dg-out', el).innerHTML = '<div class="stat-row">' + statBox(g[0] + ' inflation', rate.toFixed(2) + '%', 'accent') + statBox('Overall CPI inflation', '6.17%') + (idx ? statBox('Weight in CPI', g[1].toFixed(2)) : '') + '</div>' +
          '<div class="hbars">' + [[g[0], rate, 'var(--c4)'], ['All items (CPI)', 6.17, 'var(--c1)']].map(b => '<div class="hbar"><span class="hbar-label">' + b[0] + '</span><div class="hbar-track"><span style="width:' + (b[1] / 12 * 100) + '%;background:' + b[2] + '"></span></div><b>' + b[1].toFixed(2) + '%</b></div>').join('') + '</div>' +
          '<p>' + (idx === 0 ? 'This is the overall rate for the full basket.' : 'This group rose <b>' + Math.abs(diff).toFixed(2) + ' percentage points ' + (diff >= 0 ? 'faster' : 'slower') + '</b> than the overall basket.') + '</p>' +
          '<div class="formula-mini">Cost a year later = ' + inr(spend) + ' × (1 + ' + rate.toFixed(2) + '%) = <b>' + inr(later) + '</b>, which is ' + inr(later - spend) + ' more a month.</div>';
      };
      el.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { idx = +b.dataset.pick; run(); } });
      el.addEventListener('input', run);
      run();
    },

    'retirement-timeline': el => {
      const saved = S.calc['retirement-timeline'] || { age: 30, ret: 60, life: 85 };
      const field = (name, label, val) => '<label class="field"><span>' + label + '</span><div class="input-wrap"><input type="number" min="0" max="110" step="1" name="' + name + '" value="' + val + '"><i>yrs</i></div></label>';
      el.innerHTML = '<div class="dg-controls three">' + field('age', 'Current age', saved.age) + field('ret', 'Retirement age', saved.ret) + field('life', 'Plan until age', saved.life) + '</div>' +
        '<div class="dg-out" aria-live="polite"></div>' +
        '<p class="dg-hint">Accumulation phase: the working years when the corpus is built. Withdrawal phase: the retirement years when the corpus pays the bills.</p>';
      const run = () => {
        const get = name => Math.min(110, Math.max(0, Math.round(num($('[name=' + name + ']', el).value))));
        const age = get('age'), ret = get('ret'), life = get('life');
        S.calc['retirement-timeline'] = { age, ret, life };
        save();
        if (ret <= age || life <= ret) { $('.dg-out', el).innerHTML = '<p class="muted">Use a retirement age above the current age, and a "plan until" age above the retirement age.</p>'; return; }
        const n = ret - age, m = life - ret, total = n + m;
        $('.dg-out', el).innerHTML = '<div style="display:flex;height:46px;border-radius:10px;overflow:hidden;margin:.6rem 0;font-size:.85rem;font-weight:600">' +
          '<div style="width:' + (n / total * 100) + '%;background:var(--c1);color:#fff;display:flex;align-items:center;justify-content:center">Save: ' + n + ' yrs</div>' +
          '<div style="width:' + (m / total * 100) + '%;background:var(--c4);color:#fff;display:flex;align-items:center;justify-content:center">Spend: ' + m + ' yrs</div></div>' +
          '<div style="display:flex;justify-content:space-between" class="small muted"><span>Age ' + age + '</span><span>Retire at ' + ret + '</span><span>Age ' + life + '</span></div>' +
          '<div class="stat-row" style="margin-top:.8rem">' + statBox('Years to build the corpus', n, 'accent') + statBox('Years the corpus must last', m) + '</div>' +
          '<p>' + (n < m ? 'There are fewer saving years than retirement years, so each saving year has to do more work.' : 'There are at least as many saving years as retirement years, which gives compounding more time.') + '</p>';
      };
      el.addEventListener('input', run);
      run();
    }
  };

  /* ---------- quiz ---------- */
  function mountQuiz(el, lesson) {
    const qs = lesson.quiz;
    let answers = qs.map(() => null);
    const L = i => String.fromCharCode(65 + i);
    const draw = () => {
      const answered = answers.filter(a => a !== null).length;
      const score = answers.filter((a, i) => a === qs[i].answer).length;
      const rec = S.quiz[lesson.id];
      el.innerHTML = `<div class="quiz"><div class="quiz-head"><b>${icon('quiz')}Quiz · ${qs.length} questions</b><span class="muted">${rec ? 'My best: ' + rec.best + '/' + rec.total : 'Not taken yet'}</span></div>
        ${qs.map((q, i) => {
          const a = answers[i];
          return `<div class="q ${a === null ? '' : a === q.answer ? 'right' : 'wrong'}"><p class="q-text"><b>Q${i + 1}.</b> ${q.q}</p><div class="opts">${q.options.map((o, j) => {
            let cls = '';
            if (a !== null) { if (j === q.answer) cls = 'is-right'; else if (j === a) cls = 'is-wrong'; }
            return `<button type="button" class="opt ${cls}" data-q="${i}" data-o="${j}" ${a !== null ? 'disabled' : ''}><span class="opt-l">${L(j)}</span><span>${o}</span></button>`;
          }).join('')}</div>${a !== null ? `<p class="why">${a === q.answer ? '<b>Correct.</b>' : '<b>Not quite.</b> The answer is ' + L(q.answer) + '.'} ${q.why}</p>` : ''}</div>`;
        }).join('')}
        ${answered === qs.length ? `<div class="quiz-result">I scored <b>${score}/${qs.length}</b> (${Math.round(score / qs.length * 100)}%). ${score / qs.length >= 0.7 ? 'Good, this one is clear.' : 'Worth reading the lesson once more.'} <button type="button" class="btn sm" data-retake>Retake quiz</button></div>` : `<p class="small muted">${answered}/${qs.length} answered</p>`}</div>`;
    };
    el.addEventListener('click', e => {
      const b = e.target.closest('.opt');
      if (b) {
        const i = +b.dataset.q;
        if (answers[i] !== null) return;
        answers[i] = +b.dataset.o;
        if (answers.every(a => a !== null)) {
          const score = answers.filter((a, k) => a === qs[k].answer).length;
          const rec = S.quiz[lesson.id] || { best: 0, attempts: 0 };
          rec.last = score; rec.total = qs.length; rec.best = Math.max(rec.best, score); rec.attempts += 1; rec.date = today();
          S.quiz[lesson.id] = rec;
          markDay();
          save();
        }
        draw();
      } else if (e.target.closest('[data-retake]')) {
        answers = qs.map(() => null);
        draw();
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    draw();
  }

  function mountWidgets(root, lesson) {
    $$('.widget', root).forEach(el => {
      const kind = el.dataset.widget, name = el.dataset.name;
      try {
        if (kind === 'quiz') mountQuiz(el, lesson);
        else if (kind === 'diagram' && DIAGRAMS[name]) { el.classList.add('diagram'); DIAGRAMS[name](el); }
        else if (kind === 'calc' && CALCS[name]) {
          el.classList.add('calc-embed');
          el.innerHTML = `<div class="calc-embed-head">${icon('calc')}<b>${CALCS[name].title}</b><a href="#/calculators/${name}">Open full page</a></div><div class="calc-host"></div>`;
          CALCS[name].render($('.calc-host', el));
        } else el.innerHTML = '<p class="muted">This part could not load.</p>';
      } catch (err) {
        console.error(err);
        el.innerHTML = '<p class="muted">This part could not load.</p>';
      }
    });
  }

  /* ---------- pages ---------- */
  function pageDashboard() {
    const done = lessons.filter(l => isDone(l.id)).length;
    const pct = lessons.length ? Math.round(done / lessons.length * 100) : 0;
    const totalTopics = modules.reduce((a, m) => a + m.topics.length, 0);
    const lastDay = lessons.length ? lessons[lessons.length - 1].day : 0;
    const todays = lessons.filter(l => l.day === lastDay);
    const next = lessons.find(l => !isDone(l.id));
    const due = revisionDue();
    const recent = lessons.slice().sort((a, b) => b.added.localeCompare(a.added) || b.day - a.day || b.order - a.order).slice(0, 5);
    const st = streak();
    const thought = THOUGHTS[dayNumber() % THOUGHTS.length];
    const html = `
      <section class="hero intro">
        <div class="intro-deco" aria-hidden="true"><span class="coin c-a">₹</span><span class="coin c-b">₹</span><span class="coin c-c">₹</span></div>
        <div class="hero-text intro-main">
          <div class="intro-id">
            <div class="avatar" aria-hidden="true">ND</div>
            <div class="intro-id-text"><p class="eyebrow">My finance notebook</p><h1>Hi, I’m Nishant<span class="name-full"> Dwivedi</span>.</h1><p class="tagline">Learning money, one topic a day.</p></div>
          </div>
          <p class="intro-copy">I work in semiconductor quality and reliability, mainly SSD and NAND reliability and qualification, and I want to grow into an industry expert in VLSI and reliability. Now I’m also learning finance, starting from the very basics. Whatever I learn, I write down here in simple words as my own notes, so that I understand it well, and so that anyone reading can understand it too.</p>
          <div class="intro-links">
            <a class="social" href="https://github.com/nishantdwivedi1998" target="_blank" rel="noopener">${icon('github')}GitHub</a>
            <a class="social" href="https://www.linkedin.com/in/nishant-dwivedi-4a2036184" target="_blank" rel="noopener">${icon('linkedin')}LinkedIn</a>
            <span class="intro-date">${icon('calendar')}${niceDate(today())}</span>
          </div>
          <div class="hero-actions">${next ? `<a class="btn btn-primary" href="#/lesson/${next.id}">${statusOf(next.id) === 'progress' ? 'Continue' : 'Start'}: ${esc(next.title)}${icon('arrowR')}</a>` : '<span class="pill pill-accent">All caught up. New lessons come every day.</span>'}<a class="btn" href="#/daily">${icon('calendar')}Daily learning</a></div>
        </div>
        <aside class="intro-side">
          <div class="hero-ring">${ring(pct)}<span>Overall progress<br><b>${done} of ${lessons.length}</b> published lessons done</span></div>
          <blockquote class="thought"><span class="thought-label">Thought for today</span><p>“${thought}”</p></blockquote>
        </aside>
      </section>
      <section class="stats">
        <div class="stat">${icon('flame')}<b>${plural(st, 'day')}</b><span>Study streak</span></div>
        <div class="stat">${icon('check')}<b>${done}</b><span>Lessons completed</span></div>
        <div class="stat">${icon('clock')}<b>${fmtTime(totalTime())}</b><span>Study time</span></div>
        <div class="stat">${icon('book')}<b>${lessons.length} / ${totalTopics}</b><span>Topics published so far</span></div>
      </section>
      ${due.length ? `<section class="section revise"><div class="section-head"><h2>Due for revision</h2><a href="#/progress">Revision plan</a></div><ul class="list">${due.map(id => lessonRow(byId[id], `<button type="button" class="btn sm" data-revise="${id}">Mark revised</button>`)).join('')}</ul></section>` : ''}
      <section class="section"><div class="section-head"><h2>Today’s lessons <small>Day ${lastDay}${todays[0] ? ' · ' + niceDate(todays[0].added) : ''}</small></h2><a href="#/daily">All days</a></div><div class="grid cards">${todays.map(lessonCard).join('')}</div></section>
      <section class="section"><div class="section-head"><h2>My finance roadmap</h2><span class="muted small">6 modules · ${totalTopics} topics</span></div><div class="grid modules">${modules.map(moduleCard).join('')}</div></section>
      <div class="two-col">
        <section class="section"><div class="section-head"><h2>Recently added</h2><a href="#/updates">What’s new</a></div><ul class="list">${recent.map(l => lessonRow(l)).join('')}</ul></section>
        <section class="section"><div class="section-head"><h2>Coming up next</h2></div><ul class="list">${upcomingTopics(5).map(u => `<li class="row soon"><span><span class="row-title">${esc(u.topic)}</span><span class="row-sub">${esc(u.module.short)}</span></span><span class="chip">${icon('lock')}Coming soon</span></li>`).join('')}</ul></section>
      </div>
      <div class="two-col">
        <section class="section"><div class="section-head"><h2>Calculators</h2><a href="#/calculators">All calculators</a></div><div class="quick-calcs">${Object.keys(CALCS).map(k => `<a class="qc" href="#/calculators/${k}">${icon('calc')}<span>${CALCS[k].title}</span></a>`).join('')}</div></section>
        <section class="section"><div class="section-head"><h2>Quick note</h2><a href="#/notes">All notes</a></div><textarea class="note-area" id="journal" placeholder="Anything I want to remember...">${esc(S.journal)}</textarea><small class="muted saved-msg">Saved in this browser</small></section>
      </div>`;
    return { title: 'Dashboard', html, mount() { bindNote($('#journal'), v => { S.journal = v; }); } };
  }

  function pageDaily() {
    const days = [...new Set(lessons.map(l => l.day))].sort((a, b) => b - a);
    const html = `<header class="page-head"><h1>Daily Learning</h1><p class="lead">A few lessons are added every day, in order, each one building on the last. Newest day first.</p></header>
      ${days.map(d => {
        const ls = lessons.filter(l => l.day === d), done = ls.filter(l => isDone(l.id)).length;
        return `<section class="section day"><div class="section-head"><h2>Day ${d} <small>${niceDate(ls[0].added)} · ${plural(ls.length, 'lesson')}</small></h2><span class="muted small">${done}/${ls.length} done</span></div>${bar(Math.round(done / ls.length * 100))}<div class="grid cards">${ls.map(lessonCard).join('')}</div></section>`;
      }).join('')}
      <section class="section"><div class="section-head"><h2>Next in line</h2></div><p class="muted">These topics come next in the course order.</p><ul class="list">${upcomingTopics(6).map(u => `<li class="row soon"><span><span class="row-title">${esc(u.topic)}</span><span class="row-sub">${esc(u.module.short)}</span></span><span class="chip">Coming soon</span></li>`).join('')}</ul></section>`;
    return { title: 'Daily Learning', html };
  }

  function pageModule(id) {
    const m = modById[id];
    if (!m) return pageNotFound();
    const ls = lessonsIn(id), done = ls.filter(l => isDone(l.id)).length;
    let n = 0;
    const html = `<nav class="crumbs"><a href="#/">Dashboard</a><span>/</span><span>${esc(m.title)}</span></nav>
      <header class="page-head module-head"><div class="mcard-icon big">${icon(m.id)}</div><div><h1>${esc(m.title)}</h1><p class="lead">${esc(m.description)}</p>
      <div class="pills"><span class="pill">${m.topics.length} topics</span><span class="pill">${ls.length} published</span><span class="pill">${done} done</span></div></div></header>
      ${bar(m.topics.length ? Math.round(done / m.topics.length * 100) : 0)}
      ${ls.length === 0 ? '<p class="msg">Lessons for this module start after the earlier modules are covered. The full topic list is below so I can see where this is going.</p>' : ''}
      ${m.chapters.map(c => `<section class="section chapter"><h2>${esc(c.title)}</h2><ol class="topics">${c.topics.map(t => {
        n++;
        const l = topicLesson(m, t);
        return l ? `<li class="topic live"><span class="topic-n">${n}</span><a href="#/lesson/${l.id}"><b>${esc(l.title)}</b><small>Day ${l.day} · ${l.level} · ${l.minutes} min</small></a>${chip(l.id)}</li>`
                 : `<li class="topic soon"><span class="topic-n">${n}</span><span><b>${esc(t)}</b><small>Not published yet</small></span><span class="chip">${icon('lock')}Coming soon</span></li>`;
      }).join('')}</ol></section>`).join('')}`;
    return { title: m.title, html, mod: m.id };
  }

  function pageLesson(id, params) {
    const l = byId[id];
    if (!l) return pageNotFound();
    const m = modById[l.module];
    if (statusOf(id) === 'new') setStatus(id, 'progress'); else { markDay(); save(); }
    const prev = lessons[l.index - 1], next = lessons[l.index + 1];
    const html = `<article class="lesson">
      <nav class="crumbs"><a href="#/">Dashboard</a><span>/</span><a href="#/module/${m.id}">${esc(m.title)}</a><span>/</span><a href="#/daily">Day ${l.day}</a></nav>
      <header class="lesson-head">
        <div class="pills"><span class="pill pill-accent">Day ${l.day} · Lesson ${l.order}</span><span class="pill lvl-${l.level.toLowerCase()}">${l.level}</span><span class="pill">${icon('clock')}${l.minutes} min read</span><span class="pill">Added ${niceDate(l.added)}</span></div>
        <h1>${esc(l.title)}</h1><p class="lead">${esc(l.summary)}</p>
        <div class="actions" id="lesson-actions"></div>
      </header>
      ${l.objectives.length ? `<div class="box box-objectives"><div class="box-title">What I will learn</div><div class="box-body"><ul>${l.objectives.map(o => '<li>' + esc(o) + '</li>').join('')}</ul></div></div>` : ''}
      <details class="toc"><summary>On this page</summary><ol>${l.toc.map(t => `<li><a href="#" data-scroll="${t.id}">${esc(t.title)}</a></li>`).join('')}</ol></details>
      <div class="lesson-body">${l.html}</div>
      <section class="my-notes"><h2>My notes</h2><textarea class="note-area" id="lesson-note" placeholder="What I understood, my doubts, examples from my own life...">${esc(S.notes[id] || '')}</textarea><small class="muted saved-msg">Saved in this browser</small></section>
      <div class="finish" id="finish"></div>
      <nav class="pager">${prev ? `<a class="pager-link" href="#/lesson/${prev.id}">${icon('arrowL')}<span><small>Previous</small>${esc(prev.title)}</span></a>` : '<span></span>'}${next ? `<a class="pager-link next" href="#/lesson/${next.id}"><span><small>Next</small>${esc(next.title)}</span>${icon('arrowR')}</a>` : `<div class="pager-link next is-muted"><span><small>Next</small>New lessons are added daily</span></div>`}</nav>
    </article>`;
    return {
      title: l.title, mod: l.module,
      html,
      mount() {
        const art = $('.lesson', app);
        const drawActions = () => {
          const done = isDone(id), bm = S.bookmarks.includes(id), later = S.later.includes(id);
          $('#lesson-actions').innerHTML = `<button type="button" class="btn ${done ? 'btn-done' : 'btn-primary'}" data-act="done">${icon('check')}${done ? 'Completed' : 'Mark as complete'}</button><button type="button" class="btn ${bm ? 'is-on' : ''}" data-act="bm" aria-pressed="${bm}">${icon('bookmark')}${bm ? 'Bookmarked' : 'Bookmark'}</button><button type="button" class="btn ${later ? 'is-on' : ''}" data-act="later" aria-pressed="${later}">${icon('clock')}${later ? 'Saved for later' : 'Save for later'}</button>`;
          const r = S.revision[id];
          $('#finish').innerHTML = done
            ? `<p>${icon('check')} Completed on ${niceDate(S.progress[id].done)}.${r && r.due ? ' Next revision on ' + niceDate(r.due) + '.' : ''} <button type="button" class="link-btn" data-act="done">Undo</button></p>`
            : `<p>Read it all and tried the quiz?</p><button type="button" class="btn btn-primary" data-act="done">${icon('check')}Mark as complete</button>`;
        };
        art.addEventListener('click', e => {
          const b = e.target.closest('[data-act]');
          if (!b) return;
          const act = b.dataset.act;
          if (act === 'done') setStatus(id, isDone(id) ? 'progress' : 'done');
          else if (act === 'bm') toggleList('bookmarks', id);
          else if (act === 'later') toggleList('later', id);
          drawActions();
        });
        drawActions();
        mountWidgets(art, l);
        bindNote($('#lesson-note'), v => { if (v.trim()) S.notes[id] = v; else delete S.notes[id]; });
        const timer = setInterval(() => { if (document.visibilityState === 'visible') { S.time[id] = (S.time[id] || 0) + 15; save(); } }, 15000);
        cleanups.push(() => clearInterval(timer));
      }
    };
  }

  function pageCalcs() {
    const html = `<header class="page-head"><h1>Calculators</h1><p class="lead">Every calculator shows the formula and the working, so I can follow the maths. A new calculator arrives with the lesson that explains it.</p></header>
      <div class="grid calcs">${Object.keys(CALCS).map(k => { const c = CALCS[k]; return `<a class="ccard" href="#/calculators/${k}">${icon('calc')}<h3>${c.title}</h3><p>${c.blurb}</p><span class="link">Open ${icon('arrowR')}</span></a>`; }).join('')}
      ${COMING_CALCS.map(t => `<div class="ccard soon">${icon('lock')}<h3>${t} Calculator</h3><p>Coming with its lesson.</p></div>`).join('')}</div>`;
    return { title: 'Calculators', html };
  }

  function pageCalc(key) {
    const c = CALCS[key];
    if (!c) return pageNotFound();
    const l = byId[c.lesson];
    const html = `<nav class="crumbs"><a href="#/calculators">Calculators</a><span>/</span><span>${esc(c.title)}</span></nav>
      <header class="page-head"><h1>${esc(c.title)}</h1><p class="lead">${esc(c.blurb)}</p>${l ? `<p class="small">Explained in the lesson <a href="#/lesson/${l.id}">${esc(l.title)}</a>.</p>` : ''}</header>
      <div class="panel" id="calc-host"></div>`;
    return { title: c.title, html, mount() { c.render($('#calc-host')); } };
  }

  function pageNotes() {
    const ids = lessons.filter(l => S.notes[l.id]).map(l => l.id);
    const html = `<header class="page-head"><h1>My Notes</h1><p class="lead">Notes I write inside lessons, plus a free scratchpad. All of it stays in this browser. I can download a copy any time.</p>
      <div class="hero-actions"><button type="button" class="btn" id="dl-notes">Download notes as text</button></div></header>
      <section class="section"><h2>Scratchpad</h2><textarea class="note-area tall" id="journal" placeholder="Anything I want to remember...">${esc(S.journal)}</textarea><small class="muted saved-msg">Saved in this browser</small></section>
      <section class="section"><h2>Lesson notes</h2>${ids.length ? ids.map(id => `<div class="note-card"><a href="#/lesson/${id}?s=my-notes-h"><b>${esc(byId[id].title)}</b><small>Day ${byId[id].day}</small></a><p>${esc(S.notes[id]).replace(/\n/g, '<br>')}</p></div>`).join('') : emptyState('No lesson notes yet', 'Open any lesson and write in the “My notes” box at the bottom.')}</section>`;
    return {
      title: 'My Notes', html,
      mount() {
        bindNote($('#journal'), v => { S.journal = v; });
        $('#dl-notes').addEventListener('click', () => {
          let txt = 'My finance notes (' + niceDate(today()) + ')\n\nScratchpad\n----------\n' + (S.journal || '(empty)') + '\n';
          ids.forEach(id => { txt += '\n' + byId[id].title + '\n' + '-'.repeat(byId[id].title.length) + '\n' + S.notes[id] + '\n'; });
          download('finance-notes-' + today() + '.txt', txt, 'text/plain');
        });
      }
    };
  }

  function pageBookmarks() {
    const bm = S.bookmarks.filter(id => byId[id]), later = S.later.filter(id => byId[id]);
    const rm = (list, id) => `<button type="button" class="link-btn" data-rm="${list}" data-id="${id}">Remove</button>`;
    const html = `<header class="page-head"><h1>Bookmarks</h1><p class="lead">Lessons I bookmarked as important, and ones I saved to read later.</p></header>
      <section class="section"><h2>Bookmarked</h2>${bm.length ? '<ul class="list">' + bm.map(id => lessonRow(byId[id], rm('bookmarks', id))).join('') + '</ul>' : emptyState('Nothing bookmarked yet', 'Use the Bookmark button at the top of any lesson.')}</section>
      <section class="section"><h2>Saved for later</h2>${later.length ? '<ul class="list">' + later.map(id => lessonRow(byId[id], rm('later', id))).join('') + '</ul>' : emptyState('Nothing saved for later', 'Use “Save for later” on a lesson I want to come back to.')}</section>`;
    return {
      title: 'Bookmarks', html,
      mount() { app.addEventListener('click', onRemove); cleanups.push(() => app.removeEventListener('click', onRemove)); }
    };
    function onRemove(e) { const b = e.target.closest('[data-rm]'); if (b) { toggleList(b.dataset.rm, b.dataset.id); render(true); } }
  }

  function pageQuizzes() {
    const withQ = lessons.filter(l => l.quiz.length);
    const taken = withQ.filter(l => S.quiz[l.id]);
    const avg = taken.length ? Math.round(taken.reduce((a, l) => a + quizPct(l.id), 0) / taken.length) : null;
    const weak = taken.filter(l => quizPct(l.id) < 70);
    const html = `<header class="page-head"><h1>Quizzes</h1><p class="lead">Every lesson ends with a short quiz. My best score is saved so I can spot weak topics.</p></header>
      <section class="stats"><div class="stat">${icon('quiz')}<b>${taken.length}/${withQ.length}</b><span>Quizzes taken</span></div><div class="stat">${icon('chart')}<b>${avg == null ? '—' : avg + '%'}</b><span>Average best score</span></div><div class="stat">${icon('refresh')}<b>${weak.length}</b><span>Weak topics (below 70%)</span></div></section>
      ${weak.length ? `<section class="section"><h2>Weak topics to revisit</h2><ul class="list">${weak.map(l => lessonRow(l, '<span class="chip chip-bad">' + quizPct(l.id) + '%</span>')).join('')}</ul></section>` : ''}
      <section class="section"><h2>All quizzes</h2><div class="table-wrap"><table class="clean"><thead><tr><th>Lesson</th><th>Questions</th><th>Best</th><th>Last</th><th>Tries</th><th></th></tr></thead><tbody>
      ${withQ.map(l => { const q = S.quiz[l.id]; return `<tr><td><a href="#/lesson/${l.id}">${esc(l.title)}</a><br><small class="muted">Day ${l.day}</small></td><td>${l.quiz.length}</td><td>${q ? q.best + '/' + q.total : '—'}</td><td>${q ? q.last + '/' + q.total : '—'}</td><td>${q ? q.attempts : 0}</td><td><a class="btn sm" href="#/lesson/${l.id}?s=quiz">${q ? 'Retake' : 'Take quiz'}</a></td></tr>`; }).join('')}</tbody></table></div></section>`;
    return { title: 'Quizzes', html };
  }

  function pageProgress() {
    const done = lessons.filter(l => isDone(l.id));
    const inProg = lessons.filter(l => statusOf(l.id) === 'progress');
    const pending = lessons.filter(l => statusOf(l.id) === 'new');
    const due = revisionDue();
    const upcoming = Object.keys(S.revision).filter(id => byId[id] && S.revision[id].due && S.revision[id].due > today()).sort((a, b) => S.revision[a].due.localeCompare(S.revision[b].due));
    const set = new Set(S.days);
    const cal = Array.from({ length: 35 }, (_, i) => addDays(today(), i - 34));
    const sch = S.settings.schedule;
    const html = `<header class="page-head"><h1>Progress Tracker</h1><p class="lead">Where I am in the course, what to revise, and how regularly I study.</p></header>
      <section class="stats"><div class="stat">${icon('check')}<b>${done.length}/${lessons.length}</b><span>Published lessons done</span></div><div class="stat">${icon('flame')}<b>${plural(streak(), 'day')}</b><span>Current streak</span></div><div class="stat">${icon('calendar')}<b>${S.days.length}</b><span>Days studied</span></div><div class="stat">${icon('clock')}<b>${fmtTime(totalTime())}</b><span>Study time</span></div></section>
      <section class="section"><h2>By module</h2><div class="mod-progress">${modules.map(m => { const ls = lessonsIn(m.id), d = ls.filter(l => isDone(l.id)).length; return `<a href="#/module/${m.id}" class="mp"><span>${esc(m.title)}</span><small>${d} done · ${ls.length} published · ${m.topics.length} topics</small>${bar(m.topics.length ? Math.round(d / m.topics.length * 100) : 0)}</a>`; }).join('')}</div></section>
      <section class="section"><h2>Last 5 weeks</h2><div class="cal">${cal.map(d => `<span class="cal-d ${set.has(d) ? 'on' : ''} ${d === today() ? 'today' : ''}" title="${niceDate(d)}${set.has(d) ? ' · studied' : ''}"></span>`).join('')}</div><p class="small muted">Each square is a day. Green means I opened or finished a lesson that day.</p></section>
      <section class="section"><div class="section-head"><h2>Revision</h2><a href="#/settings">Change schedule</a></div><p class="muted small">After I complete a lesson, it comes back for revision after ${sch.join(', ')} days.</p>
        ${due.length ? `<h3>Due now</h3><ul class="list">${due.map(id => lessonRow(byId[id], `<button type="button" class="btn sm" data-revise="${id}">Mark revised</button>`)).join('')}</ul>` : '<p class="msg good">Nothing due for revision right now.</p>'}
        ${upcoming.length ? `<h3>Coming up</h3><ul class="list">${upcoming.map(id => lessonRow(byId[id], '<span class="chip">' + niceDate(S.revision[id].due) + '</span>')).join('')}</ul>` : ''}</section>
      <div class="two-col">
        <section class="section"><h2>In progress</h2>${inProg.length ? '<ul class="list">' + inProg.map(l => lessonRow(l)).join('') + '</ul>' : emptyState('None', 'Lessons I open but have not finished show up here.')}</section>
        <section class="section"><h2>Not started</h2>${pending.length ? '<ul class="list">' + pending.map(l => lessonRow(l)).join('') + '</ul>' : emptyState('All opened', 'Every published lesson has been opened at least once.')}</section>
      </div>
      <section class="section"><h2>Completed</h2>${done.length ? '<ul class="list">' + done.map(l => lessonRow(l, '<span class="chip chip-done">' + niceDate(S.progress[l.id].done) + '</span>')).join('') + '</ul>' : emptyState('Nothing completed yet', 'Finish a lesson and press “Mark as complete”.')}</section>`;
    return { title: 'Progress', html };
  }

  function pageGlossary() {
    const html = `<header class="page-head"><h1>Glossary</h1><p class="lead">Every important term from the lessons, in plain words. It grows as new lessons are added.</p></header>
      <input type="search" class="filter" id="g-filter" placeholder="Filter terms..." aria-label="Filter terms">
      <dl class="terms glossary">${D.glossary.map(g => `<div data-t="${esc(g.term.toLowerCase())}"><dt>${esc(g.term)}</dt><dd>${g.meaning} <a class="small" href="#/lesson/${g.lesson}">From: ${esc(byId[g.lesson] ? byId[g.lesson].title : '')}</a></dd></div>`).join('')}</dl>`;
    return {
      title: 'Glossary', html,
      mount() {
        $('#g-filter').addEventListener('input', e => {
          const q = e.target.value.trim().toLowerCase();
          $$('.glossary > div').forEach(d => { d.hidden = q && !d.textContent.toLowerCase().includes(q); });
        });
      }
    };
  }

  function pageUpdates() {
    const html = `<header class="page-head"><h1>What’s New</h1><p class="lead">What I added to my notes, and when.</p></header>
      <ol class="timeline">${D.updates.map(u => `<li><span class="tl-date">${niceDate(u.date)}</span><div class="tl-body"><b>${esc(u.title)}</b><p>${u.text}</p></div></li>`).join('')}</ol>`;
    return { title: 'What’s New', html };
  }

  function pageSearch(q) {
    const query = (q || '').trim();
    const ql = query.toLowerCase();
    let html = `<header class="page-head"><h1>Search</h1>${query ? `<p class="lead">Results for “${esc(query)}”</p>` : '<p class="lead">Type in the search box above.</p>'}</header>`;
    if (ql) {
      const hits = lessons.filter(l => (l.title + ' ' + l.summary + ' ' + l.text).toLowerCase().includes(ql));
      const terms = D.glossary.filter(g => g.term.toLowerCase().includes(ql));
      const soon = [];
      modules.forEach(m => m.topics.forEach(t => { if (!topicLesson(m, t) && t.toLowerCase().includes(ql)) soon.push({ m, t }); }));
      const snip = l => {
        const i = l.text.toLowerCase().indexOf(ql);
        if (i < 0) return esc(l.summary);
        const s = Math.max(0, i - 70), e = Math.min(l.text.length, i + ql.length + 90);
        return (s ? '…' : '') + esc(l.text.slice(s, i)) + '<mark>' + esc(l.text.slice(i, i + ql.length)) + '</mark>' + esc(l.text.slice(i + ql.length, e)) + (e < l.text.length ? '…' : '');
      };
      html += `<section class="section"><h2>Lessons <small>${hits.length}</small></h2>${hits.length ? hits.map(l => `<a class="result" href="#/lesson/${l.id}"><b>${esc(l.title)}</b><small>Day ${l.day} · ${esc(modById[l.module].short)}</small><p>${snip(l)}</p></a>`).join('') : '<p class="muted">No lessons match.</p>'}</section>
        ${terms.length ? `<section class="section"><h2>Terms <small>${terms.length}</small></h2><dl class="terms">${terms.map(g => `<div><dt>${esc(g.term)}</dt><dd>${g.meaning} <a class="small" href="#/lesson/${g.lesson}">Open lesson</a></dd></div>`).join('')}</dl></section>` : ''}
        ${soon.length ? `<section class="section"><h2>Coming soon <small>${soon.length}</small></h2><ul class="list">${soon.slice(0, 12).map(s => `<li class="row soon"><span><span class="row-title">${esc(s.t)}</span><span class="row-sub">${esc(s.m.short)}</span></span><span class="chip">Coming soon</span></li>`).join('')}</ul></section>` : ''}`;
    }
    return { title: 'Search', html };
  }

  function pageSettings() {
    const t = S.settings.theme;
    const html = `<header class="page-head"><h1>Settings</h1><p class="lead">Everything here is saved in this browser only.</p></header>
      <section class="section panel"><h2>Appearance</h2><div class="seg" id="theme-seg">${[['auto', 'Match my device'], ['light', 'Light'], ['dark', 'Dark']].map(o => `<button type="button" data-theme-set="${o[0]}" class="${t === o[0] ? 'active' : ''}">${o[1]}</button>`).join('')}</div></section>
      <section class="section panel"><h2>Revision schedule</h2><p class="muted small">Days after completing a lesson when it should come back for revision. Separate with commas.</p>
        <div class="inline-form"><input type="text" id="sched" value="${S.settings.schedule.join(', ')}" aria-label="Revision days"><button type="button" class="btn" id="sched-save">Save</button></div><p class="small" id="sched-msg"></p></section>
      <section class="section panel"><h2>Backup</h2><p class="muted small">My progress, notes, bookmarks and quiz scores live only in this browser. Export a backup file now and then, and import it on another device.</p>
        <div class="hero-actions"><button type="button" class="btn" id="export">Export backup</button><label class="btn">Import backup<input type="file" id="import" accept="application/json,.json" hidden></label></div><p class="small" id="io-msg"></p></section>
      <section class="section panel danger"><h2>Start fresh</h2><p class="muted small">Clears all progress, notes, bookmarks and quiz scores from this browser. Lessons are not affected.</p><button type="button" class="btn btn-danger" id="reset">Clear my data</button></section>`;
    return {
      title: 'Settings', html,
      mount() {
        $('#theme-seg').addEventListener('click', e => {
          const b = e.target.closest('[data-theme-set]');
          if (!b) return;
          S.settings.theme = b.dataset.themeSet; save(); applyTheme();
          $$('#theme-seg button').forEach(x => x.classList.toggle('active', x === b));
        });
        $('#sched-save').addEventListener('click', () => {
          const vals = $('#sched').value.split(',').map(x => parseInt(x, 10)).filter(x => x > 0 && x < 1000);
          if (!vals.length) { $('#sched-msg').textContent = 'Please enter numbers like 1, 3, 7, 15, 30.'; return; }
          S.settings.schedule = vals.sort((a, b) => a - b);
          save();
          $('#sched').value = S.settings.schedule.join(', ');
          $('#sched-msg').textContent = 'Saved. New completions will follow this schedule.';
        });
        $('#export').addEventListener('click', () => download('finance-university-backup-' + today() + '.json', JSON.stringify(S, null, 2), 'application/json'));
        $('#import').addEventListener('change', e => {
          const f = e.target.files[0];
          if (!f) return;
          const rd = new FileReader();
          rd.onload = () => {
            try {
              const data = JSON.parse(rd.result);
              if (typeof data !== 'object' || !data || !data.progress) throw new Error('bad file');
              localStorage.setItem(KEY, JSON.stringify(data));
              S = load(); applyTheme();
              $('#io-msg').textContent = 'Backup imported.';
            } catch (err) { $('#io-msg').textContent = 'That file does not look like a backup from this site.'; }
          };
          rd.readAsText(f);
        });
        $('#reset').addEventListener('click', () => {
          if (!confirm('Clear all my progress, notes, bookmarks and quiz scores from this browser?')) return;
          S = blank(); save(); applyTheme(); render();
        });
      }
    };
  }

  function pageNotFound() {
    return { title: 'Not found', html: `<div class="empty big"><b>Page not found</b><p>This page does not exist, or the lesson is not published yet.</p><a class="btn btn-primary" href="#/">Go to dashboard</a></div>` };
  }

  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ---------- sidebar, router ---------- */
  const NAV = [
    ['', 'Dashboard', 'home'], ['daily', 'Daily Learning', 'calendar'],
    'Modules',
    ...modules.map(m => ['module/' + m.id, m.short, m.id]),
    'My study',
    ['calculators', 'Calculators', 'calc'], ['notes', 'My Notes', 'note'], ['bookmarks', 'Bookmarks', 'bookmark'], ['quizzes', 'Quizzes', 'quiz'], ['progress', 'Progress Tracker', 'chart'], ['glossary', 'Glossary', 'book'],
    'More',
    ['updates', 'What’s New', 'spark'], ['settings', 'Settings', 'gear']
  ];
  function drawNav() {
    $('#nav').innerHTML = NAV.map(n => typeof n === 'string' ? `<p class="nav-label">${n}</p>` : `<a href="#/${n[0]}" data-nav="${n[0]}">${icon(n[2])}<span>${esc(n[1])}</span></a>`).join('');
  }
  function setActiveNav(key) { $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.nav === key)); }

  let cleanups = [];
  function render(keepScroll) {
    cleanups.forEach(f => { try { f(); } catch (e) { /* ignore */ } });
    cleanups = [];
    const raw = location.hash.replace(/^#\/?/, '');
    const qi = raw.indexOf('?');
    const path = qi >= 0 ? raw.slice(0, qi) : raw;
    const params = new URLSearchParams(qi >= 0 ? raw.slice(qi + 1) : '');
    let parts;
    try { parts = path.split('/').filter(Boolean).map(decodeURIComponent); } catch (e) { parts = []; }
    let page, navKey = parts[0] || '';
    switch (parts[0] || '') {
      case '': page = pageDashboard(); break;
      case 'daily': page = pageDaily(); break;
      case 'module': page = pageModule(parts[1]); navKey = 'module/' + parts[1]; break;
      case 'lesson': page = pageLesson(parts[1], params); navKey = byId[parts[1]] ? 'module/' + byId[parts[1]].module : ''; break;
      case 'calculators': page = parts[1] ? pageCalc(parts[1]) : pageCalcs(); break;
      case 'notes': page = pageNotes(); break;
      case 'bookmarks': page = pageBookmarks(); break;
      case 'quizzes': page = pageQuizzes(); break;
      case 'progress': page = pageProgress(); break;
      case 'glossary': page = pageGlossary(); break;
      case 'updates': page = pageUpdates(); break;
      case 'settings': page = pageSettings(); break;
      case 'search': page = pageSearch(params.get('q')); $('#search-input').value = params.get('q') || ''; break;
      default: page = pageNotFound();
    }
    const y = window.scrollY;
    app.innerHTML = page.html;
    app.className = page.mod ? modClass(page.mod) : '';
    document.title = page.title + ' · ' + D.site.title;
    if (page.mount) page.mount();
    setActiveNav(navKey);
    document.body.classList.remove('nav-open');
    const target = params.get('s');
    if (keepScroll) window.scrollTo(0, y);
    else if (target) {
      const el = document.getElementById(target === 'my-notes-h' ? 'lesson-note' : target);
      if (el) setTimeout(() => el.scrollIntoView({ block: 'start' }), 30); else window.scrollTo(0, 0);
    } else window.scrollTo(0, 0);
  }

  app.addEventListener('click', e => {
    const rv = e.target.closest('[data-revise]');
    if (rv) { markRevised(rv.dataset.revise); render(true); return; }
    const sc = e.target.closest('[data-scroll]');
    if (sc) { e.preventDefault(); const t = document.getElementById(sc.dataset.scroll); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });

  /* ---------- start ---------- */
  drawNav();
  $('#menu-btn').innerHTML = icon('menu');
  $('#menu-btn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
  $('#scrim').addEventListener('click', () => document.body.classList.remove('nav-open'));
  $('#theme-btn').addEventListener('click', () => {
    S.settings.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    save(); applyTheme();
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  $('#search-form').addEventListener('submit', e => {
    e.preventDefault();
    const q = $('#search-input').value.trim();
    location.hash = '#/search?q=' + encodeURIComponent(q);
  });
  $('#footer').innerHTML = `<p>${esc(D.site.disclaimer)}</p><p>Last updated ${niceDate(D.updates[0] ? D.updates[0].date : D.built)} · <a href="#/updates">What’s new</a> · <a href="https://github.com/nishantdwivedi1998/finance-university" target="_blank" rel="noopener">Source</a></p>`;
  window.addEventListener('hashchange', () => render());
  applyTheme();
  render();
})();
