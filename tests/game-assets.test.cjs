const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../dist'),manifest=JSON.parse(fs.readFileSync(path.join(root,'game-assets.json'),'utf8'));
test('发布清单的每项资源存在，大小和内容版本正确，正式入口仅加载2.5D',()=>{
 const urls=new Set(manifest.resources.map(r=>r.url));let bytes=0;
 for(const r of manifest.resources){const data=fs.readFileSync(path.join(root,r.url.split('?')[0]));assert.equal(data.length,r.bytes,r.url);assert.equal(crypto.createHash('sha256').update(data).digest('hex').slice(0,20),r.hash,r.url);bytes+=r.bytes;}
 assert.equal(bytes,manifest.totalBytes);for(const url of [...manifest.styles,...manifest.scripts])assert.ok(urls.has(url),url);
 for(const name of ['office-actor.js','office-ui.js','assets/loading-poster-v1.webp'])assert.ok([...urls].some(url=>url.split('?')[0]===name),name);
 assert.ok(![...urls].some(url=>url.includes('office-3d')));
 assert.ok([...urls].some(url=>url.split('?')[0]==='office-pixel-backdrop.js'));
 assert.ok([...urls].some(url=>url.includes('vendor/three/three.module.js')));
 assert.ok([...urls].filter(url=>url.includes('portraits')&&url.endsWith('.webp?v=0.8.6')).length>=30);assert.ok(![...urls].some(url=>url.includes('atlas-v1.png')));
});
test('正式入口先显示加载壳，游戏脚本不在资源准备前执行',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');assert.ok(html.includes('id="game-loading"'));assert.ok(html.includes('id="app" inert'));assert.ok(html.includes('role="progressbar"'));
 assert.ok(html.includes('game-loader.js'));assert.ok(!html.includes('<script src="app.js'));assert.ok(!html.includes('localStorage.clear'));
});

test('加载壳使用随内容更新的样式和脚本地址，避免新标题配上旧缓存样式',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 for(const name of ['game-loader.css','game-loader.js']){
  const hash=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex').slice(0,20);
  assert.ok(html.includes(name+'?v='+hash),name);
 }
});
