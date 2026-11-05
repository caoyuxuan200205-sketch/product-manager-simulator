/* Two-screen career creation with live rules, layered dossier frames and selectable portraits. */
(function(root){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const art={startup:'assets/setup-startup-v1.webp',unicorn:'assets/setup-unicorn-v1.webp',bigtech:'assets/setup-bigtech-v1.webp'};
 const paths={spark:'M12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9Z',code:'m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18',design:'m4 16 12-12 4 4-12 12H4v-4Zm9-9 4 4M3 22h18',globe:'M2 12h20M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 0c-6 7-6 13 0 20 6-7 6-13 0-20',grow:'M12 22V10M12 16C3 17 2 10 3 5c6 0 10 2 9 11Zm0-5c0-6 4-9 9-9 0 5-2 9-9 9',arrow:'M4 12h16m-6-6 6 6-6 6',check:'m4 12 5 5L20 6',building:'M3 22V6h11v16M14 11h7v11M6 10h5M6 14h5M6 18h5M1 22h22',back:'M20 12H4m6-6-6 6 6 6'};
 const icon=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[n]||paths.spark}"/></svg>`;
 const originIcons={top985:'code',key211:'design',overseas:'globe',cross_grassroots:'grow'};
 Object.assign(paths,{edit:'m15 4 5 5M4 20l5-1L21 7l-4-4L5 15l-1 5ZM12 4H3v18h18v-9',school:'M2 9 12 2l10 7M4 10h16v12H4V10Zm4 2h8v10M1 22h22',gear:'m9 3 1-2h4l1 2 3 1 2-1 2 4-2 2v4l2 2-2 4-2-1-3 1-1 3h-4l-1-3-3-1-2 1-2-4 2-2V9L2 7l2-4 2 1 3-1Zm3 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z'});
 const compoundSurnames=new Set('欧阳 歐陽 太史 端木 上官 司马 司馬 东方 東方 独孤 獨孤 南宫 南宮 万俟 萬俟 闻人 聞人 夏侯 诸葛 諸葛 尉迟 尉遲 公羊 赫连 赫連 澹台 皇甫 宗政 濮阳 濮陽 公冶 太叔 申屠 公孙 公孫 慕容 仲孙 仲孫 钟离 鍾離 长孙 長孫 宇文 司徒 鲜于 鮮于 司空 闾丘 閭丘 子车 子車 亓官 司寇 巫马 巫馬 公西 颛孙 顓孫 壤驷 壤駟 公良 漆雕 乐正 樂正 宰父 谷梁 拓跋 夹谷 夾谷 轩辕 軒轅 令狐 段干 百里 呼延 东郭 東郭 南门 南門 羊舌 微生 左丘 东门 東門 西门 西門'.split(' '));
 const capitalize=word=>word.charAt(0).toUpperCase()+word.slice(1);
 function signature(name){
   return (String(name||'').trim().match(/\p{Script=Han}+|[^\p{Script=Han}]+/gu)||[]).map((part,index)=>{
     if(!/\p{Script=Han}/u.test(part))return part;
     const syllables=root.pinyinPro.pinyin(part,{toneType:'none',type:'array',surname:index===0?'head':'off',traditional:true});
     if(index!==0)return capitalize(syllables.join(''));
     const surnameLength=compoundSurnames.has([...part].slice(0,2).join(''))?2:1;
     return [syllables.slice(0,surnameLength).join(''),syllables.slice(surnameLength).join('')].filter(Boolean).map(capitalize).join(' ');
   }).join(' ').replace(/\s+/g,' ').trim()||'Your Story';
 }
 const signatureStyle=name=>`--signature-scale:${Math.min(1,12/signature(name).length)}`;
 function compass(id){return `<svg class="creation-compass" viewBox="0 0 120 180" aria-hidden="true"><defs><linearGradient id="${id}-star" x2="1" y2="1"><stop stop-color="#fff1bf"/><stop offset=".5" stop-color="#be9554"/><stop offset="1" stop-color="#806138"/></linearGradient></defs><g fill="none" stroke="#b99b61" stroke-width=".65"><circle cx="60" cy="90" r="35"/><circle cx="60" cy="90" r="40" stroke-dasharray="65 5 8 5"/><circle cx="60" cy="90" r="25" opacity=".45"/><path d="M60 4v172M8 90h104M26 56l68 68M26 124l68-68"/><path d="M54 49h12M54 131h12M19 84v12M101 84v12" stroke-width="1.4"/></g><path d="m60 39 7 43 35 8-35 8-7 43-7-43-35-8 35-8Z" fill="url(#${id}-star)"/><path d="m60 55 0 35 27 0-27 8 0 26-7-34Z" fill="#fff2cb" opacity=".72"/><circle cx="60" cy="90" r="3" fill="#fff5d2"/></svg>`;}
 function panelFrame(id,w=940){const h=640;return `<svg class="creation-panel-frame" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs>
 <linearGradient id="${id}-metal" x2=".8" y2="1"><stop stop-color="#def1ff"/><stop offset=".08" stop-color="#617f9c"/><stop offset=".2" stop-color="#b29d76"/><stop offset=".36" stop-color="#3d4857"/><stop offset=".65" stop-color="#d2a767"/><stop offset=".85" stop-color="#61798a"/><stop offset="1" stop-color="#edcd93"/></linearGradient>
 <linearGradient id="${id}-navy" x2=".3" y2="1"><stop stop-color="#10273c" stop-opacity=".95"/><stop offset=".34" stop-color="#041221" stop-opacity=".96"/><stop offset="1" stop-color="#081a2b" stop-opacity=".96"/></linearGradient>
 <pattern id="${id}-texture" width="147" height="193" patternUnits="userSpaceOnUse"><path d="m0 36 34-34h36L0 72m147-20L12 187h39l96-96M7 93l54-54h26" stroke="#6393b8" stroke-width=".45" opacity=".045" fill="none"/><path d="m24 193 123-123M0 53l29-29" stroke="#c29655" stroke-width=".55" opacity=".065"/></pattern>
 </defs><path d="M40 2H${w-30}L${w-2} 30V${h-32}L${w-34} ${h-2}H24L2 ${h-24}V42Z" fill="url(#${id}-navy)" stroke="url(#${id}-metal)" stroke-width="3"/>
 <path d="M43 8H${w-33}L${w-8} 33V${h-35}L${w-37} ${h-8}H27L8 ${h-27}V45Z" fill="url(#${id}-texture)" stroke="#a58a60" stroke-width=".8"/>
 <path d="M49 16H${w-45}L${w-17} 44V${h-43}L${w-46} ${h-16}H34L17 ${h-34}V49Z" fill="none" stroke="#416883" stroke-width="1"/>
 <path d="M49 4 7 46v106l7-8V50l40-40h120l8-6ZM${w-7} ${h-148}v109l-32 32H${w-146}l9-6h94l30-30V${h-139}Z" fill="url(#${id}-metal)" opacity=".75"/>
 <path d="M20 109V53l39-34h58l12-6M25 132V58l37-29h45l10-8M${w-19} ${h-116}v62l-33 34h-67l-11 7M${w-27} ${h-107}v49l-29 28h-58M${w-239} 13h64l16 12h97l34 33" fill="none" stroke="#a78d60" stroke-width=".6" opacity=".8"/>
 <path d="M4 54v84M59 2h109M${w-4} ${h-133}v87M${w-179} ${h-3}h123" stroke="#f2d5a2" stroke-width="1.5"/>
 <path d="M21 ${h-70}v28l17 15h83M${w-30} 104V52l-20-20h-89" fill="none" stroke="#7cb3d9" stroke-width=".7" opacity=".65"/>
 <g fill="#ddbc83"><circle cx="12" cy="176" r="1.6"/><circle cx="${w-12}" cy="${h-168}" r="1.6"/><circle cx="${w-48}" cy="17" r="1.3"/></g></svg>`;}
 function primaryFrame(){return `<svg class="creation-button-frame" viewBox="0 0 400 80" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="creation-gold" x2=".25" y2="1"><stop stop-color="#fff0bb"/><stop offset=".28" stop-color="#d5b475"/><stop offset=".65" stop-color="#efd398"/><stop offset="1" stop-color="#b58d4c"/></linearGradient><pattern id="creation-brush" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4 4 0" stroke="#fff7ce" stroke-opacity=".15" stroke-width=".6"/></pattern></defs><path d="M30 2H370l28 38-28 38H30L2 40Z" fill="#07121e" stroke="#c7ad7d" stroke-width="1.2"/><path d="M33 7H367l24 33-24 33H33L9 40Z" fill="url(#creation-gold)" stroke="#f7e4b3"/><path d="M37 13H363l20 27-20 27H37L17 40Z" fill="url(#creation-brush)" stroke="#866638" stroke-width=".6"/><path d="M54 10h72m150 60h70M20 40h14m332 0h14" stroke="#fff1bf" stroke-width="1"/></svg>`;}
 function companyCard(c,selected,index){return `<button class="creation-company ${selected?'is-selected':''}" data-action="setup-company" data-company-tier="${esc(c.id)}" aria-pressed="${selected}">
   <span class="creation-company-art"><img src="${art[c.id]||art.unicorn}" alt="" draggable="false"><span class="creation-route">路线 / 0${index+1}</span><span class="creation-choice-mark">${selected?icon('check'):'◇'}</span><span class="creation-company-title"><span>${esc(c.tierName)}</span><strong>${esc(c.name)}</strong></span></span>
   <span class="creation-company-body"><span class="creation-company-desc">${esc(c.desc)}</span><span class="creation-flavor"><b>${esc(c.prestigeLabel||c.badge)}</b><span>${esc(c.prestigeFlavor||'每一个决定，都会改变你的职业旅程。')}</span></span>
   <span class="creation-stats"><span><small>初始资金</small><b>¥${c.cash.toLocaleString()}</b></span><span><small>日薪预算</small><b>¥${c.dailyCap}</b></span><span><small>T0 名校占比</small><b>${Math.round((c.schoolWeights?.T0||0)*100)}%</b></span><span><small>初始声望</small><b>${c.initialPrestige||0}<em>加分 ×${c.prestigeMultiplier||1}</em></b></span></span>
   <span class="creation-company-select">${selected?'已选择此起点':'选择此起点'} ${icon(selected?'check':'arrow')}</span></span>
 </button>`;}
 function characterPanel(s,c,b){const look=root.PlayerLooks.ensure(s);return `<aside class="creation-character-shell" aria-label="角色预览">${panelFrame('dossier',440)}<div class="creation-character">
   <div class="creation-character-scene" style="background-image:url('${art[c.id]||art.unicorn}')"></div><span class="creation-dossier-label">PERSONNEL FILE <i>01</i></span>
   <div class="creation-appearance" data-appearance-gallery role="group" aria-label="切换角色形象，可使用左右方向键" tabindex="0"><span class="creation-dossier-stamp" aria-hidden="true">LIGHTECH<br>TALENT DOSSIER</span>${compass('portrait-compass')}
     <button class="creation-look-arrow" data-action="setup-look-prev" aria-label="上一个形象" title="上一个形象"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></button>
     <div class="creation-portrait" data-appearance-frame>${root.avatar({isPlayer:true,gender:s.gender,name:s.name,appearanceId:look.id})}</div>
     <button class="creation-look-arrow" data-action="setup-look-next" aria-label="下一个形象" title="下一个形象"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg></button>
     <span class="creation-signature" data-creation-signature style="${signatureStyle(s.name)}" aria-hidden="true">${esc(signature(s.name))}</span>
   </div>
   <div class="creation-appearance-caption" role="status" aria-live="polite" aria-atomic="true"><span data-look-label>${look.label}</span><span><b data-look-number>${String(look.index+1).padStart(2,'0')}</b><i>/</i>06</span></div>
   <div class="creation-character-copy"><small>产品经理 / 新的篇章</small><h2 data-creation-name>${esc(s.name||'未命名角色')}</h2><span class="creation-character-company">${icon('building')}${esc(c.name)}</span></div>
   <div class="creation-trait-preview"><span class="creation-trait-emblem">${icon(originIcons[b.id])}</span><div><small>初始特质</small><strong>${esc(b.traitTitle)}</strong></div><p>${esc(b.traitDesc)}</p></div>
 </div></aside>`;}
 function characterForm(s,backgrounds){const selected=backgrounds.find(b=>b.id===s.backgroundId)||backgrounds[0];return `<div class="creation-form-shell">${panelFrame('identity')}<div class="creation-form creation-scroll" tabindex="0" aria-label="角色设定选项">
   <div class="creation-section-title"><span>01</span><h2>你将以谁的身份出发？</h2><em>IDENTITY SELECTION</em></div>
   <div class="creation-identity-row"><div><span class="creation-label">角色形象</span><div class="creation-genders">${['男','女'].map(g=>`<button data-action="setup-gender" data-gender="${g}" aria-pressed="${s.gender===g}" class="${s.gender===g?'is-selected':''}">${root.avatar({isPlayer:true,gender:g,appearanceId:s.appearanceByGender?.[g]||root.PlayerLooks.list(g)[0].id},'creation-mini-avatar')}<span>${g==='男'?'男性角色':'女性角色'}</span>${s.gender===g?icon('check'):''}</button>`).join('')}</div></div><label class="creation-name-field"><span class="creation-label">角色姓名</span><input id="wizard-name-input" maxlength="10" value="${esc(s.name)}" placeholder="输入你的姓名" autocomplete="off"></label></div>
   <div class="creation-section-title"><span>02</span><h2>选择你的来时路</h2><em>BACKGROUND SELECTION</em><small>＊ 履历决定初始特质</small></div>
   <div class="creation-origins" role="group" aria-label="履历背景">${backgrounds.map(b=>`<button class="creation-origin ${s.backgroundId===b.id?'is-selected':''}" data-action="setup-bg" data-bg-id="${esc(b.id)}" aria-pressed="${s.backgroundId===b.id}"><span class="creation-origin-emblem">${icon(originIcons[b.id])}</span><span class="creation-origin-copy"><small>${esc(b.badge)}</small><strong>${esc(b.name)}</strong><span>${esc(b.traitTitle)}</span></span><span class="creation-origin-check">${s.backgroundId===b.id?'✓':'◇'}</span></button>`).join('')}</div>
   <p class="creation-origin-detail"><b>${esc(selected.traitTitle)}</b> · ${esc(selected.traitDesc)}</p>
   <div class="creation-education"><label><span class="creation-label">毕业院校</span><input id="wizard-school-input" maxlength="20" value="${esc(s.school)}" placeholder="输入毕业院校"></label><label><span class="creation-label">所学专业</span><input id="wizard-major-input" maxlength="20" value="${esc(s.major)}" placeholder="输入所学专业"></label></div>
   <p class="creation-form-note">身份已准备就绪。接下来，去认识你的团队。</p>
 </div></div>`.replace('autocomplete="off">',`autocomplete="off"><span class="creation-field-icon creation-edit-icon">${icon('edit')}</span>`).replace('placeholder="输入毕业院校">',`placeholder="输入毕业院校"><span class="creation-field-icon">${icon('school')}</span>`).replace('placeholder="输入所学专业">',`placeholder="输入所学专业"><span class="creation-field-icon">${icon('gear')}</span>`);}
 root.CareerSetup={panelFrame,compass,primaryFrame,render(s,companies,backgrounds){
   root.PlayerLooks.ensure(s);
   const step=s.step===2?2:1,c=companies.find(c=>c.id===s.companyTier)||companies[0],b=backgrounds.find(b=>b.id===s.backgroundId)||backgrounds[0];
   return `<main class="career-creation" data-creation-step="${step}" aria-label="创建职业生涯">
    <div class="creation-ambient"></div><div class="creation-world-brand" aria-hidden="true">LIGHTECH<small>A BRIGHTER<br>CAREER<br>A LARGER YOU</small></div>
    <div class="creation-shell"><header class="creation-header">${compass('heading-compass')}<div class="creation-heading"><p>LIGHTECH <span>/</span> CAREER ORIGIN</p><h1 tabindex="-1">${step===1?'选择你的职业起点':'写下你的第一章'}</h1><span>${step===1?'每一种起点，都有属于它的机会与挑战。':'带着你的经历与特质，走进新的团队。'}</span></div><nav class="creation-steps" aria-label="建档进度"><span class="${step===1?'is-current':'is-complete'}" ${step===1?'aria-current="step"':''}><b>${step===2?'✓':'01'}</b>选择公司</span><i></i><span class="${step===2?'is-current':''}" ${step===2?'aria-current="step"':''}><b>02</b>创建角色</span></nav></header>
    ${step===1?`<section class="creation-companies creation-scroll" aria-label="选择入职公司" tabindex="0">${companies.map((item,i)=>companyCard(item,item.id===c.id,i)).join('')}</section>`:`<section class="creation-character-layout">${characterPanel(s,c,b)}${characterForm(s,backgrounds)}</section>`}
    <footer class="creation-footer"><button class="creation-back" data-action="${step===1?'setup-cancel':'setup-prev'}">${icon('back')}${step===1?'返回首页':'上一步'}</button><div class="creation-selection" aria-live="polite"><small>${step===1?'已选起点':'即将入职'}</small><strong>${esc(c.name)}</strong><span>${step===1?esc(c.tierName):esc(b.traitTitle)}</span></div><button class="creation-continue" data-action="${step===1?'setup-next':'setup-confirm'}">${primaryFrame()}<span>${step===1?'下一步 · 创建角色':'确认档案 · 开启生涯'}</span>${icon('arrow')}</button></footer>
   </div></main>`;
 },cycleAppearance(s,direction){
   const frame=document.querySelector('[data-appearance-frame]');if(!frame)return;
   const look=root.PlayerLooks.cycle(s,direction);
   // Finish an interrupted transition at its latest target; rapid input never queues a backlog.
   const layers=[...frame.children];const current=layers.at(-1);
   layers.forEach(el=>{el.getAnimations().forEach(a=>a.cancel());if(el!==current)el.remove();});
   const template=document.createElement('template');template.innerHTML=root.avatar({isPlayer:true,gender:s.gender,name:s.name,appearanceId:look.id});
   const next=template.content.firstElementChild;
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   if(reduced||!current||typeof next.animate!=='function'){frame.replaceChildren(next);}
   else{
     current.setAttribute('aria-hidden','true');frame.append(next);
     const easing='cubic-bezier(.22,1,.36,1)';
     current.animate([{opacity:1,transform:'translateX(0) scale(1)'},{opacity:0,transform:`translateX(${-direction*14}px) scale(.985)`}],{duration:300,easing,fill:'forwards'}).onfinish=()=>current.remove();
     next.animate([{opacity:0,transform:`translateX(${direction*18}px) scale(1.015)`},{opacity:1,transform:'translateX(0) scale(1)'}],{duration:440,easing});
   }
   document.querySelector('[data-look-label]').textContent=look.label;
   document.querySelector('[data-look-number]').textContent=String(look.index+1).padStart(2,'0');
   const thumb=document.querySelector(`.creation-genders [data-gender="${s.gender}"] .avatar`);
   if(thumb)thumb.outerHTML=root.avatar({isPlayer:true,gender:s.gender,appearanceId:look.id},'creation-mini-avatar');
 },syncPreview(s){const name=document.querySelector('[data-creation-name]');if(name)name.textContent=s.name||'未命名角色';const autograph=document.querySelector('[data-creation-signature]');if(autograph){autograph.textContent=signature(s.name);autograph.style.cssText=signatureStyle(s.name);}},redraw(render,focusSelector){
   const selectors=['.creation-companies','.creation-form','.creation-character-layout','.creation-character'];
   const positions=selectors.map(selector=>({selector,top:document.querySelector(selector)?.scrollTop||0}));
   render();
   positions.forEach(({selector,top})=>{const el=document.querySelector(selector);if(el)el.scrollTop=top;});
   document.querySelector(focusSelector)?.focus({preventScroll:true});
 }};
 document.addEventListener('keydown',e=>{
   if(!e.target.closest('[data-appearance-gallery]')||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();root.CareerSetup.cycleAppearance(root.state.setup,e.key==='ArrowLeft'?-1:1);
 });
})(window);
