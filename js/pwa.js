// Jazylam: «Установить как приложение» для владельца, менеджера и мастера.
// Ставится через браузер (PWA): без APK-файлов, поэтому Google Play Защита не ругается.
(function () {
  'use strict';
  var HIDE_KEY = 'jz_pwa_hide_until';
  var ua = navigator.userAgent || '';
  var isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /android/i.test(ua);
  var inApp = /Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Telegram|TikTok|musical_ly|; wv\)/i.test(ua);
  var isSamsung = /SamsungBrowser/i.test(ua);
  var deferred = null;

  function standalone() {
    try { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; }
  }
  function hiddenNow() {
    try { return Number(localStorage.getItem(HIDE_KEY) || 0) > Date.now(); } catch (e) { return false; }
  }
  function hideFor(days) {
    try { localStorage.setItem(HIDE_KEY, String(Date.now() + days * 86400000)); } catch (e) { /* приватный режим */ }
  }

  // Сервис-воркер: нужен браузеру, чтобы предложить установку. Данные не кэширует.
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }

  var css = '' +
    '.jz-pwa{display:flex;align-items:center;gap:10px;padding:10px 12px;padding-top:calc(10px + env(safe-area-inset-top));background:#F0DAC2;color:#4b3c37;border-bottom:1px solid #e3c7a6;font:14px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '.jz-pwa img{width:38px;height:38px;border-radius:10px;flex:none}' +
    '.jz-pwa .t{flex:1;min-width:0}.jz-pwa .t b{display:block;font-size:14px}.jz-pwa .t span{opacity:.8;font-size:12.5px}' +
    '.jz-pwa .go{flex:none;border:0;border-radius:10px;padding:9px 14px;background:#4b3c37;color:#F0DAC2;font:inherit;font-weight:700;cursor:pointer}' +
    '.jz-pwa .cl{flex:none;border:0;background:transparent;color:inherit;font-size:18px;line-height:1;padding:6px;opacity:.6;cursor:pointer}' +
    '.jz-pwa-bg{position:fixed;inset:0;z-index:1100;background:rgba(15,23,42,.5);display:flex;align-items:flex-end;justify-content:center;padding:12px}' +
    '@media(min-width:600px){.jz-pwa-bg{align-items:center}}' +
    '.jz-pwa-m{width:100%;max-width:420px;background:#fff;color:#111827;border-radius:18px;padding:20px 18px calc(16px + env(safe-area-inset-bottom));box-shadow:0 20px 50px rgba(0,0,0,.25);font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '.jz-pwa-m .hd{display:flex;align-items:center;gap:12px;margin-bottom:12px}.jz-pwa-m .hd img{width:52px;height:52px;border-radius:13px}' +
    '.jz-pwa-m h3{margin:0;font-size:18px}.jz-pwa-m ol{margin:0 0 12px;padding-left:22px}.jz-pwa-m li{margin:6px 0}' +
    '.jz-pwa-m .note{font-size:13px;color:#6b7280;margin:0 0 14px}' +
    '.jz-pwa-m .ok{width:100%;border:0;border-radius:12px;padding:13px;background:#4b3c37;color:#F0DAC2;font:inherit;font-weight:700;cursor:pointer}' +
    '.jz-pwa-m .cp{width:100%;margin-bottom:8px;border:1px solid #e5e7eb;border-radius:12px;padding:12px;background:#fff;color:#111827;font:inherit;font-weight:600;cursor:pointer}';
  var st = document.createElement('style');
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  function bar() { return document.getElementById('jzPwaBar'); }
  function hideBar() { var b = bar(); if (b) b.remove(); }
  function showBar() {
    if (standalone() || hiddenNow() || bar() || !document.body) return;
    if (!deferred && !isIOS && !isAndroid) return; // на компьютере — только если браузер умеет ставить
    var b = document.createElement('div');
    b.className = 'jz-pwa'; b.id = 'jzPwaBar';
    b.innerHTML = '<img src="icon-192.png" alt="">' +
      '<div class="t"><b>Jazylam на телефон</b><span>Открывается одним касанием</span></div>' +
      '<button class="go" type="button">Установить</button>' +
      '<button class="cl" type="button" aria-label="Скрыть">✕</button>';
    b.querySelector('.go').onclick = install;
    b.querySelector('.cl').onclick = function () { hideFor(14); hideBar(); };
    document.body.insertBefore(b, document.body.firstChild);
  }

  function help() {
    var steps, extra = '';
    if (inApp) {
      steps = ['Нажмите <b>⋮</b> или <b>…</b> вверху экрана', 'Выберите <b>«Открыть в браузере»</b> (Chrome или Safari)', 'Там нажмите кнопку <b>«Установить»</b> ещё раз'];
      extra = '<button class="cp" type="button" data-cp>📋 Скопировать ссылку</button>';
    } else if (isIOS) {
      steps = ['Нажмите <b>«Поделиться»</b> — квадрат со стрелкой ⬆️ внизу или вверху экрана', 'Прокрутите и выберите <b>«На экран „Домой“»</b>', 'Нажмите <b>«Добавить»</b> — значок Jazylam появится на экране'];
    } else if (isSamsung) {
      steps = ['Нажмите <b>≡</b> внизу экрана', 'Выберите <b>«Добавить страницу на» → «Главный экран»</b>', 'Нажмите <b>«Добавить»</b>'];
    } else if (isAndroid) {
      steps = ['Нажмите <b>⋮</b> в правом верхнем углу Chrome', 'Выберите <b>«Установить приложение»</b> или <b>«Добавить на главный экран»</b>', 'Нажмите <b>«Установить»</b>'];
    } else {
      steps = ['Откройте страницу в <b>Chrome</b> или <b>Edge</b>', 'Нажмите значок установки ⊕ справа в адресной строке', 'Нажмите <b>«Установить»</b>'];
    }
    var bg = document.createElement('div');
    bg.className = 'jz-pwa-bg';
    bg.innerHTML = '<div class="jz-pwa-m" role="dialog" aria-modal="true">' +
      '<div class="hd"><img src="icon-192.png" alt=""><h3>Установить Jazylam</h3></div>' +
      '<ol>' + steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>' +
      '<p class="note">Безопасно: приложение ставится через браузер, ничего скачивать и разрешать не нужно.</p>' +
      extra + '<button class="ok" type="button">Понятно</button></div>';
    bg.onclick = function (e) { if (e.target === bg) bg.remove(); };
    bg.querySelector('.ok').onclick = function () { bg.remove(); };
    var cp = bg.querySelector('[data-cp]');
    if (cp) cp.onclick = function () {
      var u = location.href.split('#')[0];
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(
        function () { cp.textContent = '✅ Ссылка скопирована — вставьте её в браузер'; },
        function () { window.prompt('Скопируйте ссылку:', u); });
    };
    document.body.appendChild(bg);
  }

  function install() {
    if (deferred) {
      var d = deferred; deferred = null;
      d.prompt();
      d.userChoice.then(function (r) { if (r && r.outcome === 'accepted') hideBar(); }).catch(function () {});
      return;
    }
    help();
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    showBar();
  });
  window.addEventListener('appinstalled', function () { deferred = null; hideBar(); });

  // Для пунктов меню в кабинетах
  window.jzInstall = install;
  window.jzCanInstall = function () { return !standalone(); };

  // На телефонах показываем полоску, даже если браузер сам не предложил (iPhone, Samsung и т.п.)
  function later() { setTimeout(function () { if (isIOS || isAndroid) showBar(); }, isAndroid && !inApp ? 2500 : 800); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', later); else later();
})();
