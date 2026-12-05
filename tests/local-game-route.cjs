// Serve checked-in assets through Playwright interception when loopback is unavailable.
// No socket, external network or modification of the application is required.
const fs=require('node:fs/promises'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg'};
module.exports=async page=>{
 await page.route('http://127.0.0.1:8765/**',async route=>{
  const url=new URL(route.request().url());
  const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
  if(!file.startsWith(root+path.sep))return route.fulfill({status:403,body:''});
  try{await route.fulfill({status:200,contentType:types[path.extname(file)]||'application/octet-stream',body:await fs.readFile(file)});}
  catch{await route.fulfill({status:404,body:'Not found'});}
 });
};
