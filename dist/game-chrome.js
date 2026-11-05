/* Shared original game title control artwork. No scene or save dependencies. */
(function(root){
  const edgeFlow=(outline,kind)=>`<g class="title-edge-flow title-edge-flow-${kind}"><path class="title-edge-trail" d="${outline}" pathLength="1000"/><path class="title-edge-spark" d="${outline}" pathLength="1000"/></g>`;
  function frame(id,primary=false){
    return `<svg class="title-control-frame" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true"><defs>
      <linearGradient id="${id}-fill" x2=".2" y2="1"><stop stop-color="${primary?'#f0d79e':'#1a2c3b'}"/><stop offset=".5" stop-color="${primary?'#d9b777':'#0a1928'}"/><stop offset="1" stop-color="${primary?'#bb9454':'#0b2334'}"/></linearGradient>
      <linearGradient id="${id}-edge" x2=".7" y2="1"><stop stop-color="${primary?'#fff0bc':'#65a6c7'}"/><stop offset=".48" stop-color="${primary?'#af874d':'#285674'}"/><stop offset="1" stop-color="${primary?'#eed49a':'#6badd0'}"/></linearGradient>
      <pattern id="${id}-grain" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4 4 0" stroke="${primary?'#fff2c5':'#5b90ad'}" stroke-opacity=".08" stroke-width=".6"/></pattern>
    </defs>
    <path d="M19 1H381L399 19V81L381 99H19L1 81V19Z" fill="#081522" stroke="url(#${id}-edge)" stroke-width="1.6"/>
    <path d="M22 6H378L394 22V78L378 94H22L6 78V22Z" fill="url(#${id}-fill)" stroke="url(#${id}-edge)" stroke-width="1.2"/>
    <path d="M25 12H375L388 25V75L375 88H25L12 75V25Z" fill="url(#${id}-grain)" stroke="${primary?'#f7dfa8':'#6995a9'}" stroke-opacity=".55" stroke-width=".6"/>
    <path d="M29 7H126M278 93H368" stroke="${primary?'#fff1bf':'#7db9d2'}" stroke-opacity=".6"/>
    ${primary?edgeFlow('M19 1H381L399 19V81L381 99H19L1 81V19Z','primary'):''}
    </svg>`;
  }
  function dockFrame(){return `<svg class="title-dock-frame" viewBox="0 0 1600 154" preserveAspectRatio="none" aria-hidden="true"><defs>
    <linearGradient id="title-dock-fill" x2=".1" y2="1"><stop stop-color="#142735" stop-opacity=".97"/><stop offset=".55" stop-color="#071321" stop-opacity=".96"/><stop offset="1" stop-color="#102a3b" stop-opacity=".97"/></linearGradient>
    <linearGradient id="title-dock-edge" x2=".5" y2="1"><stop stop-color="#80b2c5"/><stop offset=".3" stop-color="#a89567"/><stop offset="1" stop-color="#d7bc80"/></linearGradient>
    <pattern id="title-dock-grain" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 12V9h3V7h2v5M8 12V3h2v9" fill="none" stroke="#578396" stroke-width=".5" opacity=".045"/></pattern>
  </defs><path d="M30 8H494L506 1H875L888 12H1567L1599 37V126L1570 153H29L1 126V37Z" fill="url(#title-dock-fill)" stroke="url(#title-dock-edge)" stroke-width="1.8"/>
  <path d="M33 15H497L509 8H872L885 19H1564L1592 40V122L1567 146H33L8 122V40Z" fill="url(#title-dock-grain)" stroke="#4e829c" stroke-width="1"/>
  <path d="M42 21H486M900 24H1559L1584 44V118L1561 140H1090M420 140H40L16 118V44" fill="none" stroke="#b6a57c" stroke-opacity=".7" stroke-width=".7"/>
  <path d="M70 8h85m1060 4h150M110 153h170m850 0h300" stroke="#efcf88" stroke-width="2" opacity=".65"/>
  ${edgeFlow('M30 8H494L506 1H875L888 12H1567L1599 37V126L1570 153H29L1 126V37Z','dock')}</svg>`;}
  root.GameChrome={frame,dockFrame};
})(window);
