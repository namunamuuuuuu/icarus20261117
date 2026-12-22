/* Yohaku weekly reading dashboard v5: date-based stacked sessions, Japan time. */
(() => {
  'use strict';
  const root = document.getElementById('time-dashboard');
  if (!root) return;
  const GOAL_MINUTES = 600000;
  const WEEK = ['月', '火', '水', '木', '金', '土', '日'];
  const COLORS = ['#4e6b55', '#789379', '#a0b69b', '#c0d0ba', '#d8e3d2', '#e8eee4'];
  const nf = new Intl.NumberFormat('ja-JP');
  const make = (parent, tag, cls, value) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (value !== undefined) n.textContent = value;
    if (parent) parent.append(n);
    return n;
  };
  const duration = mins => {
    const h = Math.floor(mins / 60), m = mins % 60;
    return (h ? nf.format(h) + '時間' : '') + (m || !h ? m + '分' : '');
  };
  const percent = mins => (mins / GOAL_MINUTES * 100).toFixed(2) + '%';
  const ymd = date => [date.getUTCFullYear(), String(date.getUTCMonth() + 1).padStart(2, '0'), String(date.getUTCDate()).padStart(2, '0')].join('-');
  const addDays = (key, days) => {
    const d = new Date(key + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + days);
    return ymd(d);
  };
  function todayInJapan() {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date());
    const v = type => parts.find(p => p.type === type).value;
    return v('year') + '-' + v('month') + '-' + v('day');
  }
  function thisWeek() {
    const today = todayInJapan();
    const dow = new Date(today + 'T00:00:00Z').getUTCDay();
    const monday = addDays(today, -(dow === 0 ? 6 : dow - 1));
    return { today, days: WEEK.map((_, i) => addDays(monday, i)) };
  }
  const md = key => Number(key.slice(5, 7)) + '/' + Number(key.slice(8, 10));
  const cleanBooks = raw => {
    if (!Array.isArray(raw)) return [];
    const grouped = new Map();
    for (const e of raw.slice(0, 10000)) {
      if (!e || typeof e.title !== 'string' || !Number.isSafeInteger(e.minutes) || e.minutes < 0 || e.minutes > 100000000) continue;
      const title = e.title.trim();
      if (!title || title.length > 160) continue;
      const key = title.normalize('NFKC').replace(/\s+/g, ' ').toLocaleLowerCase('ja');
      const item = grouped.get(key);
      if (item) item.minutes += e.minutes;
      else grouped.set(key, {title, minutes: e.minutes});
    }
    return [...grouped.values()].sort((a, b) => b.minutes - a.minutes || a.title.localeCompare(b.title, 'ja'));
  };
  const cleanSessions = raw => {
    if (!Array.isArray(raw)) return null;
    const sessions = [];
    for (const e of raw.slice(0, 100000)) {
      if (!e || typeof e.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.date) || !Number.isSafeInteger(e.minutes) || e.minutes <= 0 || e.minutes > 1440) continue;
      const d = new Date(e.date + 'T00:00:00Z');
      if (Number.isNaN(d.getTime()) || ymd(d) !== e.date) continue;
      sessions.push({date:e.date, minutes:e.minutes});
    }
    return sessions;
  };
  root.replaceChildren();
  const main = make(root, 'section', 'wr-shell');
  make(main, 'p', 'wr-kicker', 'READING DASHBOARD');
  make(main, 'h2', 'wr-heading', '読書ダッシュボード');

  const metrics = make(main, 'div', 'wr-metrics');
  const metric = (icon, label) => {
    const card = make(metrics, 'div', 'wr-metric');
    make(card, 'span', 'wr-metric-icon', icon);
    const contents = make(card, 'div', 'wr-metric-content');
    make(contents, 'p', 'wr-metric-name', label);
    return make(contents, 'strong', 'wr-metric-value', '—');
  };
  const todayValue = metric('▤', '今日の読書時間');
  const weekValue = metric('▦', '今週の合計');
  const averageValue = metric('◷', '1日あたりの平均');

  const panel = make(main, 'section', 'wr-week-panel');
  const panelHead = make(panel, 'div', 'wr-panel-header');
  const panelTitle = make(panelHead, 'div', 'wr-panel-title');
  make(panelTitle, 'h3', '', '今週の読書時間');
  const range = make(panelTitle, 'span', 'wr-date-range', '—');
  const weekPill = make(panelHead, 'div', 'wr-week-pill');
  make(weekPill, 'span', '', '今週の合計');
  const pillValue = make(weekPill, 'strong', '', '—');
  const chart = make(panel, 'div', 'wr-chart');
  chart.setAttribute('role', 'img');
  chart.setAttribute('aria-label', '月曜日から日曜日までの読書時間の積み上げ棒グラフ');
  const axis = make(chart, 'div', 'wr-axis');
  const plot = make(chart, 'div', 'wr-plot');
  const grid = make(plot, 'div', 'wr-grid');
  const columns = make(plot, 'div', 'wr-columns');
  const chartStatus = make(panel, 'p', 'wr-chart-status', '');
  chartStatus.hidden = true;

  const progress = make(main, 'section', 'wr-progress-panel');
  const progressLeft = make(progress, 'div', 'wr-progress-left');
  make(progressLeft, 'span', 'wr-caption', '長期の目標');
  make(progressLeft, 'h3', '', '10,000時間の読書');
  const progressRight = make(progress, 'div', 'wr-progress-right');
  const meta = make(progressRight, 'div', 'wr-progress-meta');
  make(meta, 'span', '', '現在の累計');
  const allValue = make(meta, 'strong', '', '—');
  const track = make(progressRight, 'div', 'wr-progress-track');
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-valuemin', '0');
  track.setAttribute('aria-valuemax', String(GOAL_MINUTES));
  track.setAttribute('aria-label', '読書10,000時間目標の進捗');
  const progressFill = make(track, 'div', 'wr-progress-fill');
  const progressRate = make(progress, 'strong', 'wr-progress-rate', '0%');

  const bookPanel = make(main, 'section', 'wr-books');
  const bookHeader = make(bookPanel, 'div', 'wr-books-header');
  make(bookHeader, 'h3', '', '一冊ごとの記録');
  const bookCount = make(bookHeader, 'span', '', '');
  const bookList = make(bookPanel, 'div', 'wr-book-list');
  const footer = make(main, 'div', 'wr-footer');
  make(footer, 'span', '', 'Y O H A K U  /  R E A D I N G  J O U R N A L');
  const updated = make(footer, 'span', '', '');

  let cached = null;
  let renderedWeek = null;
  let fetching = false;
  async function refresh() {
    if (fetching) return;
    fetching = true;
    try {
      const res = await fetch('./public-time.json', {cache:'no-store'});
      if (!res.ok) throw new Error('読書データを取得できません');
      const data = await res.json();
      if (!data || data.version !== 1) throw new Error('読書データの形式が不正です');
      cached = data;
      render(data);
    } catch (error) {
      console.error('読書ダッシュボード:', error);
      chartStatus.hidden = false;
      chartStatus.textContent = '読書記録を読み込めませんでした。ページを再読み込みしてください。';
    } finally {fetching = false;}
  }
  function rows(list) {
    bookList.replaceChildren();
    if (!list.length) {
      make(bookList, 'p', 'wr-empty', 'まだ読書時間の記録がありません。');
      return;
    }
    const max = list[0].minutes;
    const appendRow = (parent, item, i) => {
      const row = make(parent, 'div', 'wr-book-row');
      make(row, 'span', 'wr-book-index', String(i + 1).padStart(2, '0'));
      const text = make(row, 'div', 'wr-book-info');
      make(text, 'div', 'wr-book-name', item.title);
      const track = make(text, 'div', 'wr-book-track');
      make(track, 'div', 'wr-book-fill').style.width = (max ? item.minutes / max * 100 : 0) + '%';
      make(row, 'strong', 'wr-book-duration', duration(item.minutes));
    };
    list.slice(0, 7).forEach((item, i) => appendRow(bookList, item, i));
    if (list.length > 7) {
      const rest = make(bookList, 'details', 'wr-more');
      make(rest, 'summary', '', '残り' + nf.format(list.length - 7) + '冊を表示');
      list.slice(7).forEach((item, i) => appendRow(rest, item, i + 7));
    }
  }
  function render(data) {
    const books = cleanBooks(data.reading);
    const all = books.reduce((sum, e) => sum + e.minutes, 0);
    const sessions = cleanSessions(data.readingSessions);
    const {today, days} = thisWeek();
    renderedWeek = days[0];
    const daily = days.map(date => sessions ? sessions.filter(e => e.date === date) : []);
    const totals = daily.map(list => list.reduce((sum, e) => sum + e.minutes, 0));
    const thisWeekTotal = totals.reduce((sum, n) => sum + n, 0);
    const todayTotal = daily[days.indexOf(today)]?.reduce((sum, e) => sum + e.minutes, 0) || 0;
    todayValue.textContent = duration(todayTotal);
    weekValue.textContent = duration(thisWeekTotal);
    averageValue.textContent = duration(Math.round(thisWeekTotal / 7));
    range.textContent = md(days[0]) + '–' + md(days[6]);
    pillValue.textContent = duration(thisWeekTotal);
    allValue.textContent = duration(all);
    progressFill.style.width = Math.min(100, all / GOAL_MINUTES * 100) + '%';
    progressRate.textContent = percent(all);
    track.setAttribute('aria-valuenow', String(Math.min(GOAL_MINUTES, all)));
    track.setAttribute('aria-valuetext', duration(all) + ' / 10,000時間');
    bookCount.textContent = nf.format(books.length) + '冊';
    rows(books);
    updated.textContent = data.updatedAt && !Number.isNaN(Date.parse(data.updatedAt))
      ? '更新 ' + new Date(data.updatedAt).toLocaleDateString('ja-JP', {timeZone:'Asia/Tokyo', year:'numeric', month:'2-digit', day:'2-digit'})
      : '読書記録から自動集計';
    chartStatus.hidden = sessions !== null;
    chartStatus.textContent = sessions === null ? '日別記録は未公開です。Mac編集画面から公開用JSONを書き出すと表示されます。' : '';
    drawChart(days, daily, totals);
  }
  function drawChart(days, daily, totals) {
    axis.replaceChildren();grid.replaceChildren();columns.replaceChildren();
    const top = Math.max(120, Math.ceil(Math.max(...totals, 0) / 30) * 30);
    const step = top > 360 ? 120 : top > 180 ? 60 : 30;
    const h = 272;
    for (let minutes = 0; minutes <= top; minutes += step) {
      const bottom = minutes / top * h;
      const tick = make(axis, 'div', 'wr-tick', duration(minutes));
      tick.style.bottom = (bottom + 40) + 'px';
      const line = make(grid, 'div', 'wr-gridline');
      line.style.bottom = bottom + 'px';
    }
    if (top % step !== 0) {
      const tick = make(axis, 'div', 'wr-tick', duration(top));
      tick.style.bottom = (h + 40) + 'px';
      const line = make(grid, 'div', 'wr-gridline');
      line.style.bottom = h + 'px';
    }
    days.forEach((day, i) => {
      const col = make(columns, 'div', 'wr-day');
      col.style.setProperty('--wr-col-height', (totals[i] / top * h) + 'px');
      make(col, 'strong', 'wr-day-total', totals[i] ? duration(totals[i]) : '');
      const column = make(col, 'div', 'wr-column');
      column.setAttribute('aria-label', md(day) + ': ' + duration(totals[i]));
      for (const [j, session] of daily[i].entries()) {
        const seg = make(column, 'div', 'wr-segment');
        seg.style.height = (session.minutes / top * h) + 'px';
        seg.style.backgroundColor = COLORS[j % COLORS.length];
        seg.title = duration(session.minutes) + ' の読書記録';
      }
      make(col, 'span', 'wr-day-name', WEEK[i]);
      if (day === todayInJapan()) col.classList.add('wr-today');
    });
  }
  refresh();
  // Re-render on the Japan calendar week rollover and refresh while the page stays open.
  window.setInterval(() => {
    if (cached && thisWeek().days[0] !== renderedWeek) render(cached);
    refresh();
  }, 120000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
})();
