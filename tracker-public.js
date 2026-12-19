(() => {
  'use strict';
  const root = document.getElementById('time-dashboard');
  if (!root) return;

  const GOAL_MINUTES = 10000 * 60;
  const nf = new Intl.NumberFormat('ja-JP');
  const pctFormatter = new Intl.NumberFormat('ja-JP', {minimumFractionDigits:2,maximumFractionDigits:2});
  const hours = minutes => Math.floor(minutes / 60);
  const remainder = minutes => minutes % 60;
  const duration = minutes => nf.format(hours(minutes)) + '時間' + (remainder(minutes) ? remainder(minutes) + '分' : '');
  const percent = minutes => minutes / GOAL_MINUTES * 100;
  const make = (parent, tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    parent.append(el);
    return el;
  };
  const minutesDisplay = (parent, minutes, type) => {
    const wrapper = make(parent,'div',type === 'total' ? 'tp-duration' : 'tp-duration tp-goal-duration');
    make(wrapper,'span',type === 'total' ? 'tp-total-number' : 'tp-goal-number',nf.format(hours(minutes)));
    make(wrapper,'span',type === 'total' ? 'tp-total-unit' : 'tp-goal-unit','時間');
    if (remainder(minutes)) {
      make(wrapper,'span',type === 'total' ? 'tp-total-min' : 'tp-goal-min',remainder(minutes) + '分');
    }
    return wrapper;
  };
  const safeItems = input => {
    const grouped = new Map();
    if (!Array.isArray(input)) return [];
    for (const entry of input.slice(0,10000)) {
      if (!entry || typeof entry.title !== 'string' || !Number.isSafeInteger(entry.minutes)) continue;
      const title = entry.title.trim();
      if (!title || title.length > 160 || entry.minutes < 0 || entry.minutes > 100000000) continue;
      grouped.set(title,(grouped.get(title) || 0) + entry.minutes);
    }
    return [...grouped].map(([title,minutes]) => ({title,minutes}))
      .sort((a,b) => b.minutes-a.minutes || a.title.localeCompare(b.title,'ja'));
  };
  const totalMinutes = items => items.reduce((sum,item)=>sum+item.minutes,0);

  const shell = make(root,'div','tp-shell');
  make(shell,'p','tp-kicker','THE LONG PRACTICE · 10,000 HOURS');
  const header = make(shell,'header','tp-head');
  const intro = make(header,'div','');
  make(intro,'h2','tp-heading','積み重ねた、時間。');
  make(intro,'p','tp-intro','読む時間と、つくる時間。日々の積み重ねを、それぞれの目標へ。');
  make(header,'p','tp-head-aside','A QUIET RECORD OF PROGRESS');

  const totalPanel = make(shell,'section','tp-total');
  totalPanel.setAttribute('aria-label','累計の活動時間');
  const totalLeft = make(totalPanel,'div','tp-total-left');
  make(totalLeft,'p','tp-total-eyebrow','TOTAL TIME INVESTED');
  const totalNumber = make(totalLeft,'div','tp-total-placeholder');
  make(totalNumber,'p','tp-loading','記録を読み込んでいます…');
  make(totalLeft,'p','tp-total-caption','積み重ねたすべての時間');
  const mini = make(totalPanel,'div','tp-total-right');
  const miniReading = make(mini,'div','');
  make(miniReading,'p','tp-mini-label','01 / 読書');
  const miniReadingValue = make(miniReading,'p','tp-mini-value','—');
  make(mini,'div','tp-mini-divider');
  const miniEarning = make(mini,'div','');
  make(miniEarning,'p','tp-mini-label','02 / 収益活動');
  const miniEarningValue = make(miniEarning,'p','tp-mini-value','—');

  const goalGrid = make(shell,'div','tp-goals');
  const sectionHeader = make(shell,'div','tp-section-head');
  make(sectionHeader,'h3','tp-section-title','時間の内訳');
  make(sectionHeader,'span','tp-section-note','CATEGORY RECORDS');
  const breakdownGrid = make(shell,'div','tp-breakdowns');
  const footer = make(shell,'div','tp-footer');
  make(footer,'span','tp-footer-mark','Y O H A K U   /   TIME JOURNAL');
  const updated = make(footer,'span','','');

  function makeGoal(kind,heading,index,total) {
    const card = make(goalGrid,'section','tp-goal tp-goal-'+kind);
    card.setAttribute('aria-label',heading+'の累計と目標');
    const top=make(card,'div','tp-goal-head');
    make(top,'span','tp-goal-tag',kind==='reading'?'READING':'CREATIVE WORK');
    make(top,'span','tp-goal-index',index+' / 02');
    make(card,'h3','',heading);
    minutesDisplay(card,total,'goal');
    const meta=make(card,'div','tp-progress-top');
    make(meta,'span','','目標への到達度');
    make(meta,'span','tp-progress-percent',pctFormatter.format(percent(total))+'%');
    const track=make(card,'div','tp-track');
    track.setAttribute('role','progressbar');
    track.setAttribute('aria-label',heading+'の達成度');
    track.setAttribute('aria-valuemin','0');
    track.setAttribute('aria-valuemax',String(GOAL_MINUTES));
    track.setAttribute('aria-valuenow',String(Math.min(GOAL_MINUTES,total)));
    track.setAttribute('aria-valuetext',duration(total)+' / 10,000時間');
    make(track,'div','tp-track-fill').style.width=Math.min(100,percent(total))+'%';
    const bottom=make(card,'div','tp-goal-bottom');
    make(bottom,'span','','GOAL  /  10,000時間');
    const remaining=Math.max(0,GOAL_MINUTES-total);
    const status=make(bottom,'strong','',remaining===0?'目標達成':'残り '+duration(remaining));
    if(remaining===0)status.setAttribute('aria-label',heading+'の目標を達成しました');
  }

  function makeEntry(parent,item,rank,max) {
    const row=make(parent,'div','tp-entry');
    const line=make(row,'div','tp-entry-line');
    make(line,'span','tp-entry-rank',String(rank).padStart(2,'0'));
    make(line,'span','tp-entry-title',item.title);
    make(line,'span','tp-entry-time',duration(item.minutes));
    const track=make(row,'div','tp-entry-track');
    make(track,'div','tp-entry-fill').style.width=(max>0?item.minutes/max*100:0)+'%';
  }

  function makeBreakdown(kind,title,items) {
    const card=make(breakdownGrid,'section','tp-breakdown-card tp-breakdown-'+kind);
    const top=make(card,'div','tp-breakdown-top');
    make(top,'h4','tp-breakdown-title',title);
    make(top,'span','tp-breakdown-meta',nf.format(items.length)+(kind==='reading'?'冊':'項目'));
    if(!items.length) {
      make(card,'p','tp-empty',kind==='reading'?'まだ本の記録はありません。':'まだ作業の記録はありません。');
      return;
    }
    const visible=make(card,'div','tp-entry-list');
    const maximum=items[0].minutes;
    items.slice(0,5).forEach((item,i)=>makeEntry(visible,item,i+1,maximum));
    if(items.length>5) {
      const more=make(card,'details','tp-more');
      make(more,'summary','','残り '+nf.format(items.length-5)+'件を表示');
      const additional=make(more,'div','tp-entry-list');
      items.slice(5).forEach((item,i)=>makeEntry(additional,item,i+6,maximum));
    }
  }

  fetch('./public-time.json',{cache:'no-store'})
    .then(response=>{if(!response.ok)throw new Error('公開データの読み込みに失敗');return response.json();})
    .then(data=>{
      if(!data || data.version!==1)throw new Error('データ形式が違います');
      const reading=safeItems(data.reading);
      const earning=safeItems(data.earning);
      const a=totalMinutes(reading), b=totalMinutes(earning);
      totalNumber.replaceChildren();
      minutesDisplay(totalNumber,a+b,'total');
      miniReadingValue.textContent=duration(a);
      miniEarningValue.textContent=duration(b);
      goalGrid.replaceChildren();
      breakdownGrid.replaceChildren();
      makeGoal('reading','読書','01',a);
      makeGoal('earning','収益活動','02',b);
      makeBreakdown('reading','読んだ本',reading);
      makeBreakdown('earning','取り組んだ作業',earning);
      if(data.updatedAt && !Number.isNaN(Date.parse(data.updatedAt))) {
        updated.textContent='更新 '+new Date(data.updatedAt).toLocaleDateString('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'});
      } else {
        updated.textContent='公開記録から自動集計';
      }
    })
    .catch(error=>{
      console.error('時間記録の読み込み:',error);
      totalNumber.replaceChildren();
      make(totalNumber,'p','tp-error','時間の記録を読み込めませんでした。再読み込みしてください。');
      miniReadingValue.textContent='—';
      miniEarningValue.textContent='—';
      updated.textContent='データを取得できませんでした';
    });
})();
