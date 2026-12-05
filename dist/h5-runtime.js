/* H5 运行时守卫：移动端拦截 + 桌面端进入前置。
 * 本脚本必须早于 game-loader.js 执行（在 <head> 中同步加载）。
 * 移动端命中时设置 window.__PM_MOBILE 并渲染拦截页，game-loader.js 据此跳过资源加载。
 */
(function () {
  'use strict';

  function isMobile() {
    var ua = navigator.userAgent || '';
    if (/Android|iPhone|iPod|iPad|Mobile|Windows Phone|BlackBerry|Opera Mini|IEMobile/i.test(ua)) return true;
    var coarse = false;
    try { coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) {}
    var small = Math.min(window.screen.width, window.screen.height) <= 1024;
    return coarse && small;
  }

  if (!isMobile()) return;
  window.__PM_MOBILE = true;

  function copyUrl() {
    var tip = document.getElementById('pm-copy-tip');
    var done = function (ok) {
      if (tip) tip.textContent = ok ? '已复制，请发送到电脑后打开' : '复制失败，请手动复制浏览器地址栏链接';
    };
    var fallback = function () {
      var ta = document.createElement('textarea');
      ta.value = location.href;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try { done(document.execCommand('copy')); } catch (e) { done(false); }
      document.body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(location.href).then(function () { done(true); }, fallback);
    } else {
      fallback();
    }
  }

  function build() {
    var host = document.createElement('div');
    host.id = 'pm-mobile-block';
    host.innerHTML =
      '<div class="pm-mobile-card">' +
        '<div class="pm-mobile-mark">PM</div>' +
        '<h1>请在电脑上打开</h1>' +
        '<p>《燃烧吧！产品经理》是为电脑键盘与鼠标设计的职场模拟游戏，暂不支持手机与平板访问。</p>' +
        '<button type="button" id="pm-copy-link">复制本页链接</button>' +
        '<span id="pm-copy-tip"></span>' +
      '</div>';
    var style = document.createElement('style');
    style.textContent =
      '#pm-mobile-block{position:fixed;inset:0;display:grid;place-items:center;background:#07101d;color:#edf3fb;' +
      'font-family:"Segoe UI","Microsoft YaHei",sans-serif;padding:24px;z-index:2147483647}' +
      '.pm-mobile-card{max-width:420px;text-align:center}' +
      '.pm-mobile-mark{width:56px;height:56px;margin:0 auto 22px;display:grid;place-items:center;border:1px solid #d7bb7155;' +
      'border-radius:14px;background:#09192a99;color:#e6cc8e;font:700 22px Georgia,serif}' +
      '.pm-mobile-card h1{margin:0 0 14px;font-size:22px;font-weight:650;letter-spacing:.01em}' +
      '.pm-mobile-card p{margin:0 0 24px;font-size:14px;line-height:1.9;color:#9cafc6}' +
      '#pm-copy-link{background:linear-gradient(110deg,#efd593,#d4af63);border:1px solid #f1dca8;border-radius:8px;' +
      'color:#473614;padding:11px 22px;font:600 14px inherit;cursor:pointer}' +
      '#pm-copy-link:hover{filter:brightness(1.05)}' +
      '#pm-copy-tip{display:block;margin-top:14px;font-size:12px;color:#c0cbd7}';
    document.body.innerHTML = '';
    document.body.appendChild(style);
    document.body.appendChild(host);
    document.getElementById('pm-copy-link').addEventListener('click', copyUrl);
  }

  if (document.body) build();
  else document.addEventListener('DOMContentLoaded', build);
})();
