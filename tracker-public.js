/* 余白 / Reading journal — public display of book totals only */
(() => {
  'use strict';
  const root = document.getElementById('time-dashboard');
  if (!root) return;
  const GOAL=600000, nf=new Intl.NumberFormat('ja-JP');
  const fmt=n=>nf.format(Math.floor(n/60))+'時間'+(n%60?n%60+'分':'');
  const pct=n=>(n/GOAL*100).toFixed(2)+'%';
  const el=(parent,tag,cls,text)=>{
    const node=document.createElement(tag);
    if(cls) node.className=cls;
    if(text!==undefined) node.textContent=text;
    parent.append(node);return node;
  };
  const clean=raw=>{
    const map=new Map();
    if(!Array.isArray(raw))return [];
    for(const entry of raw.slice(0,10000)){
      if(!entry||typeof entry.title!=='string'||!Number.isSafeInteger(entry.minutes))continue;
      const title=entry.title.trim(),minutes=entry.minutes;
      if(!title||title.length>160||minutes<0||minutes>100000000)continue;
      const key=title.normalize('NFKC').replace(/\s+/g,' ').toLocaleLowerCase('ja');
      const old=map.get(key);
      if(old)old.minutes+=minutes;else map.set(key,{title,minutes});
    }
    return [...map.values()].sort((a,b)=>b.minutes-a.minutes||a.title.localeCompare(b.title,'ja'));
  };
  const wrap=el(root,'section','tp-wrap');
  const overline=el(wrap,'div','tp-overline');
  el(overline,'span','tp-no','01 / 01');
  el(overline,'span','tp-overline-label','THE READING JOURNAL');
  const header=el(wrap,'header','tp-head');
  el(header,'p','tp-kicker','READING, A LIFELONG PRACTICE');
  el(header,'h2','tp-heading','本と過ごした時間。');
  el(header,'p','tp-intro','一冊ずつ、少しずつ。読んだ時間を積み重ねていく。');
  const hero=el(wrap,'section','tp-hero');
  hero.setAttribute('aria-label','読書時間の進捗');
  const heroTop=el(hero,'div','tp-hero-top');
  el(heroTop,'span','','TOTAL READING TIME');
  el(heroTop,'span','','01 / KNOWLEDGE');
  const number=el(hero,'div','tp-number');
  const hours=el(number,'span','tp-hours','—');
  el(number,'span','tp-hour-unit','時間');
  const minutes=el(number,'span','tp-minutes','');
  el(hero,'p','tp-motto','知ることは、少しずつ世界を広げること。');
  const progressLabel=el(hero,'div','tp-progress-label');
  el(progressLabel,'span','','目標達成までの道のり');
  const progressPct=el(progressLabel,'strong','','—');
  const track=el(hero,'div','tp-track');
  track.setAttribute('role','progressbar');
  track.setAttribute('aria-valuemin','0');
  track.setAttribute('aria-valuemax',String(GOAL));
  track.setAttribute('aria-label','読書時間の目標達成率');
  const fill=el(track,'div','tp-fill');
  const summary=el(hero,'div','tp-stats');
  const stat=(label)=>{
    const s=el(summary,'div','tp-stat');
    el(s,'span','tp-stat-label',label);
    return el(s,'strong','tp-stat-value','—');
  };
  stat('GOAL').textContent='10,000時間';
  const remaining=stat('REMAINING');
  const count=stat('BOOKS');
  const listTop=el(wrap,'div','tp-list-head');
  const title=el(listTop,'div','');
  el(title,'p','tp-list-kicker','BOOKS & HOURS');
  el(title,'h3','tp-list-title','一冊ごとの記録');
  const countLabel=el(listTop,'span','tp-list-count','');
  const list=el(wrap,'div','tp-list');
  el(list,'p','tp-loading','記録を読み込んでいます…');
  const footer=el(wrap,'div','tp-footer');
  el(footer,'span','tp-signature','Y O H A K U · R E A D I N G  L O G');
  const updated=el(footer,'span','','');

  const addRow=(parent,item,i,max)=>{
    const row=el(parent,'div','tp-book-row');
    el(row,'span','tp-rank',String(i+1).padStart(2,'0'));
    const content=el(row,'div','tp-book-info');
    el(content,'div','tp-book-name',item.title);
    const meter=el(content,'div','tp-mini-track');
    el(meter,'div','tp-mini-fill').style.width=(max?item.minutes/max*100:0)+'%';
    el(row,'strong','tp-book-hours',fmt(item.minutes));
  };
  function draw(items){
    list.replaceChildren();
    if(!items.length){
      const empty=el(list,'div','tp-empty');
      el(empty,'div','tp-empty-symbol','—');
      el(empty,'p','','読書時間を記録すると、ここに本ごとの累計が表示されます。');
      return;
    }
    const max=items[0].minutes;
    items.slice(0,7).forEach((x,i)=>addRow(list,x,i,max));
    if(items.length>7){
      const more=el(list,'details','tp-more');
      el(more,'summary','','残り '+nf.format(items.length-7)+'冊を表示');
      items.slice(7).forEach((x,i)=>addRow(more,x,i+7,max));
    }
  }
  fetch('./public-time.json',{cache:'no-store'})
    .then(response=>{if(!response.ok)throw new Error('読み込み失敗');return response.json();})
    .then(data=>{
      if(!data||data.version!==1)throw new Error('公開データの形式が不正');
      const items=clean(data.reading);
      const total=items.reduce((n,x)=>n+x.minutes,0);
      hours.textContent=nf.format(Math.floor(total/60));
      minutes.textContent=total%60?total%60+'分':'';
      progressPct.textContent=pct(total);
      fill.style.width=Math.min(100,total/GOAL*100)+'%';
      track.setAttribute('aria-valuenow',String(Math.min(GOAL,total)));
      track.setAttribute('aria-valuetext',fmt(total)+' / 10,000時間');
      remaining.textContent=total>=GOAL?'目標達成':fmt(GOAL-total);
      count.textContent=nf.format(items.length)+'冊';
      countLabel.textContent=nf.format(items.length)+'冊の記録';
      draw(items);
      updated.textContent=data.updatedAt&&!Number.isNaN(Date.parse(data.updatedAt))
        ?'更新 '+new Date(data.updatedAt).toLocaleDateString('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'})
        :'公開記録から自動集計';
    })
    .catch(error=>{
      console.error('読書時間データ:',error);
      hours.textContent='—';minutes.textContent='';
      progressPct.textContent='—';
      list.replaceChildren();el(list,'p','tp-error','読書記録を読み込めませんでした。再読み込みしてください。');
    });
})();