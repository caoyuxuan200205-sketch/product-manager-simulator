(function(root){
  'use strict';
  const key='pm-sidebar-pinned-v1';
  let pinned=false;
  try{pinned=root.localStorage.getItem(key)==='true';}catch{}
  const label=()=>pinned?'取消固定侧栏':'固定侧栏，保持完整显示';
  function button(){return `<button type="button" class="sidebar-pin" data-sidebar-pin aria-pressed="${pinned}" aria-label="${label()}" title="${label()}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3h8l-1 7 4 4v2H5v-2l4-4-1-7ZM12 16v6M7 3h10"/></svg><span>${pinned?'已固定':'固定侧栏'}</span></button>`;}
  document.addEventListener('click',e=>{
    const target=e.target.closest?.('[data-sidebar-pin]');if(!target)return;
    e.preventDefault();e.stopImmediatePropagation();pinned=!pinned;
    try{root.localStorage.setItem(key,String(pinned));}catch{}
    target.closest('.layout').dataset.sidebarPinned=String(pinned);
    target.setAttribute('aria-pressed',String(pinned));target.setAttribute('aria-label',label());target.title=label();target.querySelector('span').textContent=pinned?'已固定':'固定侧栏';
  });
  root.SidebarUI={button,attributes:()=>`data-sidebar-pinned="${pinned}"`};
})(window);
