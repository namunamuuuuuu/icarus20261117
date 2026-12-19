(() => {
  'use strict';
  const root = document.getElementById('time-dashboard');
  if (!root) return;
  const GOAL_MINUTES = 600000;
  const format = minutes => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours.toLocaleString('ja-JP') + '時間' + (mins ? mins + '分' : '');
  };
  const safeItems = items => Array.isArray(items) ? items.filter(e =>
    e && typeof e.title === 'string' && e.title.trim() && e.title.length<=160 &&
    Number.isSafeInteger(e.minutes) && e.minutes >= 0 && e.minutes <= 100000000
  ).slice(0,10000) : [];
  const addText = (parent, tag, className, value) => {
    const el = document.createElement(tag);el.className=className;el.textContent=value;parent.append(el);return el;
  };
  function renderGroup(kind,title,items) {
    const section=document.createElement('section');section.className='tp-card';
    addText(section,'h3','tp-card-title',title);
    const total=items.reduce((a,x)=>a+x.minutes,0);
    addText(section,'div','tp-value',format(total));
    const track=document.createElement('div');track.className='tp-track';
    const bar=document.createElement('div');bar.className='tp-bar '+(kind==='earning'?'tp-bar-earning':'');
    bar.style.width=Math.min(100,total/GOAL_MINUTES*100)+'%';
    track.append(bar);section.append(track);
    const meta=document.createElement('div');meta.className='tp-row tp-meta';
    addText(meta,'span','', (total/GOAL_MINUTES*100).toFixed(2)+'% 達成');
    addText(meta,'span','','目標 10,000時間');section.append(meta);
    const breakdown=document.createElement('div');breakdown.className='tp-breakdown';
    if (!items.length)addText(breakdown,'p','tp-muted','まだ記録がありません。');
    else {
      for (const item of items.sort((a,b)=>b.minutes-a.minutes||a.title.localeCompare(b.title,'ja'))) {
        const row=document.createElement('div');row.className='tp-item';
        addText(row,'span','tp-item-name',item.title);
        addText(row,'strong','tp-item-hours',format(item.minutes));breakdown.append(row);
      }
    }
    section.append(breakdown);return {section,total};
  }
  const content=document.createElement('div');content.className='tp-wrap';
  addText(content,'div','tp-eyebrow','10,000 HOURS CHALLENGE');
  addText(content,'h2','tp-heading','積み重ねた時間');
  addText(content,'p','tp-intro','読書と収益活動。ふたつの目標に向けた記録。');
  const grid=document.createElement('div');grid.className='tp-grid';
  const combined=addText(content,'p','tp-combined','記録を読み込んでいます…');
  const status=addText(content,'p','tp-updated','');
  content.insertBefore(grid,combined);root.replaceChildren(content);
  fetch('./public-time.json',{cache:'no-store'})
    .then(resp=>{if(!resp.ok)throw new Error('公開データを取得できません');return resp.json();})
    .then(data=>{
      if (!data||data.version!==1)throw new Error('データ形式が違います');
      const reading=safeItems(data.reading),earning=safeItems(data.earning);
      const a=renderGroup('reading','読書',reading),b=renderGroup('earning','収益活動',earning);
      grid.replaceChildren(a.section,b.section);
      combined.textContent='読書＋収益活動の合計：'+format(a.total+b.total);
      if(data.updatedAt && !Number.isNaN(Date.parse(data.updatedAt))){
        status.textContent='最終更新：'+new Date(data.updatedAt).toLocaleDateString('ja-JP');
      }
    })
    .catch(error=>{console.error('時間記録の読み込み:',error);combined.textContent='時間記録を読み込めませんでした。';});
})();
