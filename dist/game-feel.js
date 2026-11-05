(function(root){
  'use strict';
  const E=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const paths=[
    'M12 3 3 8l9 5 9-5-9-5ZM5 10v7l7 4 7-4v-7M12 13v8',
    'M8 15c-6-2-3-9 1-11 2-1 5-1 7-1 0 4-1 9-5 12l-3-1ZM8 15l-3 4 4-1M13 7h.01M5 10l-3 2 4 1M13 16l-1 5-3-3',
    'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM16 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 21v-3a6 6 0 0 1 10-4M12 21v-2a5 5 0 0 1 10 0v2',
    'M4 17l5-5 4 3 7-10M15 5h5v5M4 5v16h17',
    'M12 21V10M12 15C3 15 3 6 3 6c9 0 9 9 9 9ZM12 12s0-9 9-9c0 0 0 9-9 9',
    'M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H3v2a4 4 0 0 0 4 4M17 6h4v2a4 4 0 0 1-4 4M12 14v4M8 21h8M10 18h4'
  ];
  const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let previous=null,noticeTimer=0,pointer=null;
  function crest(chapter=0){return `<span class="quest-crest" data-quest-chapter="${chapter}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[chapter]||paths[0]}"/></svg></span>`;}
  function snapshot(){
    const c=root.state?.career;if(!c)return null;
    const s=root.Spine?.summary(c),floor=document.querySelector('.office-floor-tabs .active')?.dataset.floor;
    return {career:c,day:c.day,page:root.state.page,floor,values:[0,s?.trust,s?.pressure,s?.wellbeing,c.cash]};
  }
  function flash(target,good=true){
    if(!target||reduced())return;
    target.animate([{boxShadow:'0 0 0 transparent'},{boxShadow:`0 0 24px ${good?'#7ff1cb99':'#ffa17699'}`},{boxShadow:'0 0 0 transparent'}],{duration:650});
  }
  function delta(target,value,index){
    if(!target)return;
    const chip=document.createElement('span');chip.className='game-stat-delta';
    const good=index===2?value<0:value>0;chip.dataset.good=String(good);
    chip.textContent=`${value>0?'+':''}${index===4?'¥':''}${Number(value.toFixed(1)).toLocaleString()}`;
    target.append(chip);flash(target,good);setTimeout(()=>chip.remove(),1800);
  }
  function notice(notices){
    if(!notices?.length)return;
    document.querySelector('.game-milestone')?.remove();clearTimeout(noticeTimer);
    const unlocks=notices.filter(s=>s.startsWith('已解锁')),completed=notices.filter(s=>s.startsWith('完成'));
    const title=unlocks.length?'新的玩法已解锁':completed.length>1?`${completed.length} 个目标达成`:'目标达成';
    const detail=(unlocks.length?unlocks:completed).slice(0,2).map(s=>s.replace(/^完成[主支]线：/, '')).join(' · ');
    const node=document.createElement('aside');node.className='game-milestone';node.setAttribute('role','status');
    node.innerHTML=`${crest(unlocks.length?5:0)}<div><small>${unlocks.length?'NEW CHAPTER':'QUEST COMPLETE'}</small><strong>${E(title)}</strong><p>${E(detail)}</p>${completed.length?'<span>奖励可在任务页领取</span>':''}</div><i aria-hidden="true">✦</i>`;
    (document.querySelector('.layout')||document.body).append(node);noticeTimer=setTimeout(()=>node.remove(),4800);
  }
  function mount(){
    const current=snapshot();
    if(!current){previous=null;return;}
    if(previous?.career===current.career){
      if(previous.page!==current.page)document.querySelector('.game-milestone')?.remove();
      const metrics=document.querySelectorAll('.topbar .metric');
      current.values.forEach((v,i)=>{const old=previous.values[i];if(Number.isFinite(v)&&Number.isFinite(old)&&v!==old)delta(i===4?document.querySelector('.tb-cash'):metrics[i-1],v-old,i);});
      if(current.page==='office'&&(previous.page!=='office'||previous.floor!==current.floor)){
        document.querySelector('.office-canvas')?.classList.add('game-scene-arrive');
        const heading=document.querySelector('.office-heading h1');flash(heading);
      }
    }
    previous=current;
    // Decorative feedback is disposable and never mutates career or movement state.
    if(current.page!=='office')document.querySelectorAll('.game-scene-ping').forEach(n=>n.remove());
  }
  document.addEventListener('pointerdown',e=>{pointer=e.isPrimary&&e.button===0?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;},{passive:true});
  document.addEventListener('pointerup',e=>{
    const start=pointer;pointer=null;
    if(!start||start.id!==e.pointerId||Math.hypot(e.clientX-start.x,e.clientY-start.y)>6||reduced())return;
    const canvas=e.target.closest?.('.office-canvas');
    if(!canvas||e.target.closest('button,input,select,[data-office],[data-message]')||root.OfficeDecor?.isOpen())return;
    const box=canvas.getBoundingClientRect(),ping=document.createElement('i');ping.className='game-scene-ping';ping.setAttribute('aria-hidden','true');
    ping.style.left=(e.clientX-box.left)/box.width*100+'%';ping.style.top=(e.clientY-box.top)/box.height*100+'%';canvas.append(ping);setTimeout(()=>ping.remove(),650);
  },{passive:true});
  document.addEventListener('pointercancel',()=>{pointer=null;},{passive:true});
  root.addEventListener('pagehide',()=>{clearTimeout(noticeTimer);document.querySelector('.game-milestone')?.remove();previous=null;});
  root.GameFeel={crest,mount,notice,syncCash:c=>{if(previous?.career===c)previous.values[4]=c.cash;}};
})(window);
