/* Senori Adsterra clean ads (adult OFF in dashboard).
   Banner/Native units plus Popunder_1 (unit 32952832, website senori.web.app
   6293331) injected ONLY on a Download button/link click, at most once per
   5 minutes, never on page load or other clicks, and never blocking the
   APK download. Banner units use iframe srcdoc isolation because
   atOptions is a global. */
(function () {
  'use strict';
  var BANNERS = {
    '300x250': { key: '4dc3f5c2b8cfb9c4aa4e2e7b3c4c51de', w: 300, h: 250 },
    '728x90': { key: '5c24ed9fc0bcf0b8b1ffed5c2c6cccd5', w: 728, h: 90 },
    '320x50': { key: '4e9b02ebcbf9d9d7cd9b1a5a5a6d2ea9', w: 320, h: 50 }
  };
  var NATIVE_SRC = 'https://bellnewyork.org/21/582c5c61ab23e1910e3569c634083842';
  var NATIVE_ID = 'container-582c5c61ab23e1910e3569c634083842';

  function label() {
    var p = document.createElement('p');
    p.textContent = 'Advertisement';
    p.style.cssText = 'font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.55;margin:0 0 6px;text-align:center';
    return p;
  }

  function bannerFrame(u) {
    var f = document.createElement('iframe');
    f.title = 'Advertisement';
    f.width = u.w; f.height = u.h;
    f.loading = 'lazy';
    f.setAttribute('scrolling', 'no');
    f.style.cssText = 'border:0;max-width:100%;display:block;margin:0 auto;overflow:hidden;background:transparent';
    f.srcdoc = '<!DOCTYPE html><html><head><meta charset="utf-8"></head>' +
      '<body style="margin:0;padding:0;overflow:hidden;text-align:center">' +
      '<script>atOptions={\'key\':\'' + u.key + '\',\'format\':\'iframe\',\'height\':' + u.h +
      ',\'width\':' + u.w + ',\'params\':{}};<\/script>' +
      '<script src="https://bellnewyork.org/' + u.key + '/invoke.js"><\/script>' +
      '</body></html>';
    return f;
  }

  function fill(el) {
    if (el.getAttribute('data-adsterra-loaded')) return;
    el.setAttribute('data-adsterra-loaded', '1');
    var type = el.getAttribute('data-adsterra');
    el.setAttribute('aria-label', 'Advertisement');
    el.style.cssText += ';margin:24px auto;text-align:center;max-width:100%';
    el.appendChild(label());
    if (type === 'responsive') type = (window.innerWidth >= 760) ? '728x90' : '320x50';
    if (type === 'native') {
      var box = document.createElement('div');
      box.style.cssText = 'max-width:720px;margin:0 auto;overflow:hidden';
      var c = document.createElement('div');
      c.id = NATIVE_ID;
      var s = document.createElement('script');
      s.async = true;
      s.setAttribute('fetchpriority', 'high');
      s.setAttribute('data-cfasync', 'false');
      s.src = NATIVE_SRC;
      box.appendChild(s); box.appendChild(c);
      el.appendChild(box);
    } else if (BANNERS[type]) {
      el.style.minHeight = (BANNERS[type].h + 24) + 'px';
      el.appendChild(bannerFrame(BANNERS[type]));
    }
  }

  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { fill(e.target); io.unobserve(e.target); }
    });
  }, { rootMargin: '400px 0px' }) : null;

  function watch(el) { if (io) io.observe(el); else fill(el); }

  function scan(root) {
    (root || document).querySelectorAll('[data-adsterra]:not([data-adsterra-loaded])').forEach(watch);
  }

  /* Homepage SPA: insert top/middle/bottom slots into #view once per route. */
  var lastPath = null;
  function placeInSpa() {
    var view = document.getElementById('view');
    if (!view) return;
    var path = (location.pathname || '/').replace(/\/+$/, '') || '/';
    if (/^\/(admin|login|profile|developer)/.test(path)) return;
    if (path === lastPath && view.querySelector('[data-adsterra]')) return;
    if (view.querySelector('[data-adsterra]')) { lastPath = path; return; }
    var kids = Array.prototype.filter.call(view.children, function (n) {
      return n.nodeType === 1 && n.tagName !== 'NOSCRIPT' && n.offsetParent !== null;
    });
    if (kids.length < 2) return; /* view not rendered yet */
    lastPath = path;
    function slot(type, id) {
      var d = document.createElement('div');
      d.id = id; d.setAttribute('data-adsterra', type);
      return d;
    }
    var top = slot('responsive', 'adsterraTop');
    var mid = slot('native', 'adsterraNative');
    var bottom = slot('300x250', 'adsterraBottom');
    var first = kids[Math.min(1, kids.length - 1)];
    first.parentNode.insertBefore(top, first.nextSibling);
    var midRef = kids[Math.floor(kids.length / 2)];
    if (midRef && midRef !== first) midRef.parentNode.insertBefore(mid, midRef.nextSibling);
    view.appendChild(bottom);
    [top, mid, bottom].forEach(watch);
  }

  /* Download-click popunder: inject Adsterra script only when the user
     clicks a Download button/link (detail page a.dl, homepage .bigdl/.dlbtn,
     or any direct .apk link). Frequency cap: once per 5 minutes across
     pages (localStorage), once per page load. No preventDefault, so the
     APK download always proceeds; script loads async, no lag. */
  var POPUNDER_SRC = 'https://accountut.com/1/02a6b61f4cc3fc6833e31edd9fe0bfff';
  var POPUNDER_KEY = 'senori-popunder-last';
  var POPUNDER_CAP_MS = 5 * 60 * 1000;
  var popunderInjected = false;

  function popunderAllowed() {
    if (popunderInjected) return false;
    try {
      var last = parseInt(localStorage.getItem(POPUNDER_KEY) || '0', 10);
      if (last && (Date.now() - last) < POPUNDER_CAP_MS) return false;
    } catch (e) { /* storage unavailable: in-memory flag still caps */ }
    return true;
  }

  function injectPopunder() {
    if (!popunderAllowed()) return;
    popunderInjected = true;
    try { localStorage.setItem(POPUNDER_KEY, String(Date.now())); } catch (e) {}
    var s = document.createElement('script');
    s.async = true;
    s.setAttribute('data-cfasync', 'false');
    s.src = POPUNDER_SRC;
    (document.head || document.documentElement).appendChild(s);
  }

  function onDownloadClick(ev) {
    if (/^\/(admin|login|profile|developer)/.test(location.pathname || '/')) return;
    var t = ev.target;
    if (!t || !t.closest) return;
    var hit = t.closest('a.dl, .bigdl, .dlbtn, a[href$=".apk"], a[href*=".apk?"], a[href*=".apk#"]');
    if (hit) injectPopunder();
  }

  function init() {
    document.addEventListener('click', onDownloadClick, true);
    scan(document);
    placeInSpa();
    var view = document.getElementById('view');
    if (view && 'MutationObserver' in window) {
      var t = null;
      new MutationObserver(function () {
        clearTimeout(t);
        t = setTimeout(function () { scan(document); placeInSpa(); }, 600);
      }).observe(view, { childList: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
