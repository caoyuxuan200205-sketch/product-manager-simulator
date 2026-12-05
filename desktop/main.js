const { app, BrowserWindow, shell } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

// 游戏加载页即同步播放封面 BGM，放开自动播放策略，避免被 Chromium 拦截。
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// 桌面壳用自己的 Node 静态服务器伺服 dist，不依赖 Python，
// 也绕开 Service Worker / ES Module 无法在 file:// 下运行的限制。
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.ico': 'image/x-icon',
  '.map': 'application/json'
};

// 资源根目录：开发时是项目根（负载 /dist/...），打包后是 resources/game（extraResources 拷贝了 dist）。
function resourceRoot() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'game')
    : path.join(__dirname, '..');
}

function handle(req, res, root) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    res.end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }
  if (pathname.includes('\0')) {
    res.writeHead(400);
    res.end();
    return;
  }

  const segments = pathname.split('/').filter(Boolean);
  const filePath = path.join(root, ...segments);

  // 防目录穿越：解析后的绝对路径必须仍位于 root 内。
  const normalizedRoot = path.resolve(root);
  const resolved = path.resolve(filePath);
  if (resolved !== normalizedRoot && !resolved.startsWith(normalizedRoot + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(resolved, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }

    const mime = MIME[path.extname(resolved).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range;

    // 音频播放需要 Range 支持（HTMLAudioElement 会发字节区间请求）。
    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      if (m) {
        const start = m[1] ? parseInt(m[1], 10) : 0;
        const end = m[2] ? parseInt(m[2], 10) : stat.size - 1;
        if (start <= end && start < stat.size) {
          const chunkEnd = Math.min(end, stat.size - 1);
          res.writeHead(206, {
            'Content-Range': `bytes ${start}-${chunkEnd}/${stat.size}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunkEnd - start + 1,
            'Content-Type': mime,
            'Cache-Control': 'no-cache'
          });
          if (req.method === 'HEAD') {
            res.end();
            return;
          }
          fs.createReadStream(resolved, { start, end: chunkEnd }).pipe(res);
          return;
        }
      }
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
      res.end();
      return;
    }

    // 不做 gzip、Content-Length 精确等于文件大小，满足 loader 的字节数校验。
    res.writeHead(200, {
      'Content-Type': mime,
      'Content-Length': stat.size,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-cache'
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(resolved).pipe(res);
  });
}

let server = null;
let currentUrl = null;

// 固定端口，保证每次启动的 origin 一致，localStorage 存档才不会丢。
// 端口被占用时退回随机端口，此时本次会话的存档空间会与往常不同。
const PREFERRED_PORT = 18765;

function createWindow(url) {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: '#0f1115',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js')
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
  win.loadURL(url);
}

function start() {
  const root = resourceRoot();
  server = http.createServer((req, res) => handle(req, res, root));
  const onListening = () => {
    currentUrl = `http://127.0.0.1:${server.address().port}/dist/index.html`;
    createWindow(currentUrl);
  };
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      server.listen(0, '127.0.0.1', onListening);
      return;
    }
    throw err;
  });
  server.listen(PREFERRED_PORT, '127.0.0.1', onListening);
}

app.whenReady().then(start);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    if (server) server.close();
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0 && currentUrl) {
    createWindow(currentUrl);
  }
});