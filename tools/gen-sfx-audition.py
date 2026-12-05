"""Generate a single-file SFX audition page (outputs/厂标音效试听.html).

Scans dist/assets/sfx for audio files, embeds the list as JSON, and renders:
  - recommendation cards (semantic, for the logo splash scene)
  - a searchable full file table
  - a single shared Audio player + per-file direct link copy buttons
Run from anywhere; paths in the page are absolute (/dist/assets/sfx/...),
served by the local game server (http://127.0.0.1:8765).
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SFX = ROOT / 'dist' / 'assets' / 'sfx'
OUT = ROOT / 'outputs' / '厂标音效试听.html'

REC = {
    'transition-riser-01.mp3': ('光扫上扬', '1.8s 起播，与斜向光带同步，自带「蓄力→揭示」感', 0.35),
    'feedback-success-01.mp3': ('揭示确认', 'logo 定格瞬间轻点一下，短促干净', 0.35),
    'interface/Audio/glass_002.ogg': ('清脆定格', '玻璃质感，配深色底 + 蓝色 logo 很搭', 0.4),
    'interface/Audio/confirmation_002.ogg': ('确认感', '双音上扬，适合厂标出现后的落定', 0.4),
    'interface/Audio/open_001.ogg': ('展开感', ' softly 打开，类似门户开启', 0.4),
    'interface/Audio/pluck_002.ogg': ('轻快点缀', '极短，适合作为 riser 的收尾点缀', 0.35),
}

files = []
for p in sorted(SFX.rglob('*')):
    if p.suffix.lower() in ('.ogg', '.mp3'):
        rel = p.relative_to(SFX).as_posix()
        head = open(p, 'rb').read(4)
        ok = head == b'OggS' or head[:3] == b'ID3' or head[:2] == b'\xff\xfb'
        files.append({'path': rel, 'kb': round(p.stat().st_size / 1024, 1), 'ok': bool(ok)})

cards = [{'path': k, 'label': v[0], 'desc': v[1], 'vol': v[2]} for k, v in REC.items()]

html = """<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>厂标音效试听台</title>
<style>
:root{color-scheme:dark}
html,body{margin:0;background:#0b1220;color:#dfe8f4;font-family:"Segoe UI","Microsoft YaHei",sans-serif}
main{max-width:960px;margin:0 auto;padding:34px 22px 80px}
h1{font-size:20px;letter-spacing:2px;margin:0 0 6px}
p.sub{margin:0 0 26px;color:#8c9fb8;font-size:12px;letter-spacing:1px}
h2{font-size:14px;letter-spacing:2px;color:#d7bb71;margin:30px 0 14px}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}
.card{border:1px solid #22334d;border-radius:12px;padding:16px;background:#101a2c}
.card h3{margin:0 0 8px;font-size:14px;color:#fff}
.card small{display:block;color:#8c9fb8;font-size:11px;line-height:1.7;margin-bottom:12px}
.card .row{display:flex;gap:10px;align-items:center}
button{background:#16243c;border:1px solid #2c405e;color:#cfe0f5;border-radius:8px;padding:7px 14px;font:inherit;font-size:12px;cursor:pointer}
button:hover{border-color:#4a617f;background:#1b2c48}
button.playing{border-color:#d7bb71;color:#ffe9b6}
.vol{font-size:11px;color:#7d92ad;margin-left:auto}
table{width:100%;border-collapse:collapse;font-size:12px}
th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #1b2a42}
th{color:#8c9fb8;font-weight:500;letter-spacing:1px;position:sticky;top:0;background:#0b1220}
td.path{font-family:Consolas,monospace;color:#a9bdd8;word-break:break-all}
.bad{color:#e08b7c}
input{width:100%;box-sizing:border-box;background:#101a2c;border:1px solid #22334d;border-radius:8px;color:#dfe8f4;padding:10px 14px;font:inherit;margin-bottom:4px}
.now{position:fixed;left:0;right:0;bottom:0;background:#0e1830f2;border-top:1px solid #22334d;padding:10px 18px;font-size:12px;color:#cfe0f5;display:flex;gap:14px;align-items:center;backdrop-filter:blur(6px)}
.now .name{font-family:Consolas,monospace;color:#ffe9b6}
</style>
</head>
<body>
<main>
<h1>厂标音效试听台</h1>
<p class="sub">场景：黑底厂标动画（渐显 → 光扫 → 渐隐）。点击任意播放；推荐卡片已按用途标注音量。全部 CC0 可商用。</p>

<h2>推荐候选（厂标场景）</h2>
<div class="cards" id="cards"></div>

<h2>全量素材（Kenney Interface Sounds 100 条 + sfxmint 2 条）</h2>
<input id="q" type="search" placeholder="搜索文件名，如 glass / confirm / riser">
<table><thead><tr><th style="width:52%">文件</th><th>大小</th><th>试听</th></tr></thead><tbody id="rows"></tbody></table>
</main>
<div class="now">正在播放：<span class="name" id="nowName">—</span><button id="stop" type="button">停止</button></div>
<script>
const DATA=__DATA__;
const cards=document.getElementById('cards'),rows=document.getElementById('rows'),q=document.getElementById('q');
const nowName=document.getElementById('nowName');
let audio=null,playingBtn=null;
function play(path,btn){
  if(audio&&!audio.paused){audio.pause();audio.currentTime=0;}
  if(playingBtn)playingBtn.classList.remove('playing');
  if(playingBtn===btn){playingBtn=null;nowName.textContent='—';return;}
  audio=audio||new Audio();
  audio.src='/dist/assets/sfx/'+path;audio.volume=.45;audio.play().catch(()=>{nowName.textContent='（浏览器拦截了自动播放，再点一次）'});
  btn.classList.add('playing');playingBtn=btn;nowName.textContent=path;
  audio.onended=()=>{btn.classList.remove('playing');if(playingBtn===btn)playingBtn=null;};
}
DATA.cards.forEach(c=>{
  const d=document.createElement('div');d.className='card';
  d.innerHTML='<h3>'+c.label+'</h3><small>'+c.desc+'<br>推荐音量 '+(c.vol*100)+'%</small>';
  const row=document.createElement('div');row.className='row';
  const b=document.createElement('button');b.type='button';b.textContent='▶ 播放';
  b.onclick=()=>play(c.path,b);
  const cp=document.createElement('button');cp.type='button';cp.textContent='复制路径';
  cp.onclick=()=>{navigator.clipboard.writeText(c.path);cp.textContent='已复制';setTimeout(()=>cp.textContent='复制路径',1200);};
  row.append(b,cp);const v=document.createElement('span');v.className='vol';v.textContent=c.path.split('/').pop();row.append(v);
  d.append(row);cards.append(d);
});
function render(filter){
  rows.innerHTML='';
  DATA.files.filter(f=>!filter||f.path.toLowerCase().includes(filter)).forEach(f=>{
    const tr=document.createElement('tr');
    tr.innerHTML='<td class="path">'+f.path+'</td><td>'+f.kb+' KB'+(f.ok?'':' <span class="bad">损坏</span>')+'</td>';
    const td=document.createElement('td');const b=document.createElement('button');b.type='button';b.textContent='▶';
    b.onclick=()=>play(f.path,b);td.append(b);tr.append(td);rows.append(tr);
  });
}
q.addEventListener('input',()=>render(q.value.trim().toLowerCase()));
render('');
document.getElementById('stop').onclick=()=>{if(audio){audio.pause();audio.currentTime=0;}if(playingBtn){playingBtn.classList.remove('playing');playingBtn=null;}nowName.textContent='—';};
</script>
</body>
</html>
"""
html = html.replace('__DATA__', json.dumps({'files': files, 'cards': cards}, ensure_ascii=False))
OUT.write_text(html, encoding='utf-8')
print(json.dumps({'out': str(OUT), 'files': len(files), 'broken': sum(1 for f in files if not f['ok'])}, ensure_ascii=False))
